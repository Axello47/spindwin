import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { CommandPalette } from './components/CommandPalette';
import { BottomNav, SideRail, TopBar } from './components/shell';
import { Mark, Toasts } from './components/ui';
import { initAuthLinks } from './lib/auth';
import { askNotifications, deliverReminders, notificationsAllowed } from './lib/notify';
import { HeadsUpStack } from './components/HeadsUp';
import { alertUser, kindOf, snooze } from './lib/alert';
import { viewFor } from './PopupApp';
import { getOS, isDesktopTauri, isTauri } from './lib/platform';
import { computeReminders, type ReminderItem } from './lib/reminders';
import { occurrences } from './lib/recurrence';
import { initTapSounds } from './lib/sound';
import { updateWidget } from './lib/widget';
import { live, useData } from './store/data';
import { supabase } from './lib/supabase';
import type { Profile } from './lib/types';
import { initSession, useSession } from './store/session';
import { applyTheme, useUI } from './store/ui';
import Auth from './views/Auth';
import BetaGate from './views/BetaGate';
import { UpdateBanner } from './components/UpdateBanner';
import Calendar from './views/Calendar';
import Onboarding, { onboardedKey } from './views/Onboarding';
import { Panels } from './views/Panels';
import Notifications from './views/Notifications';
import Settings from './views/Settings';
import Subscriptions from './views/Subscriptions';
import Tasks from './views/Tasks';
import Time from './views/Time';
import Today from './views/Today';

function useReminderPipeline(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;
    let t: number | undefined;
    const run = () => {
      const s = useData.getState();
      const items = computeReminders({ events: live(s.events), tasks: live(s.tasks), subs: live(s.subscriptions), profile: s.profile });
      updateWidget(live(s.events), live(s.tasks));
      void deliverReminders(items).catch((e) => console.warn('[reminders]', e));
    };
    run();
    window.addEventListener('spindwin:tone', run); // reschedule on the new Android channel
    const unsub = useData.subscribe((s, p) => {
      if (s.events === p.events && s.tasks === p.tasks && s.subscriptions === p.subscriptions && s.profile === p.profile) return;
      window.clearTimeout(t);
      t = window.setTimeout(run, 2000);
    });
    const hourly = window.setInterval(run, 60 * 60_000); // keep the 48h desktop window rolling
    return () => { unsub(); window.removeEventListener('spindwin:tone', run); window.clearTimeout(t); window.clearInterval(hourly); };
  }, [enabled]);
}

/**
 * Alarms while the app is open: a timed task running past its estimate (everywhere), and event
 * ends on Android/web (desktop gets those from the native reminder loop, Android also from the OS).
 */
function useEndAlarms(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;
    const rung = new Set<string>();
    let last = Date.now();
    const desktop = isDesktopTauri();
    const tick = () => {
      const now = Date.now();
      const s = useData.getState();
      const from = new Date(last - 1000);
      if (!desktop) {
        for (const o of occurrences(live(s.events), new Date(now - 36 * 3600_000), new Date(now + 60_000))) {
          if (o.event.all_day || o.end.getTime() - o.start.getTime() < 10 * 60_000) continue;
          const end = o.end.getTime();
          const key = `end:${o.key}`;
          if (end > from.getTime() && end <= now && !rung.has(key)) {
            rung.add(key);
            alertUser({ id: key, title: `${o.event.title} just ended`, body: 'Time is up for this block.' }, 'alarm');
          }
        }
      }
      const active = s.activeEntryId ? s.time_entries[s.activeEntryId] : null;
      const task = active?.task_id ? s.tasks[active.task_id] : null;
      if (active && task?.estimate_minutes) {
        const due = new Date(active.started_at).getTime() + task.estimate_minutes * 60_000;
        const key = `est:${active.id}`;
        if (due <= now && due > from.getTime() && !rung.has(key)) {
          rung.add(key);
          alertUser({ id: key, title: `Time's up: ${task.title}`, body: `You planned ${task.estimate_minutes} min. Wrap up, or keep going and stop the timer when done.` }, 'alarm');
        }
      }
      last = now;
    };
    const id = window.setInterval(tick, 5000);
    return () => window.clearInterval(id);
  }, [enabled]);
}

/** Android 13+: notifications are off until the app asks. Ask once after setup; Today shows a nudge if still off. */
function useAndroidNotifPermission(enabled: boolean) {
  useEffect(() => {
    if (!enabled || !isTauri) return;
    void getOS().then(async (os) => {
      if (os !== 'android') return;
      if (await notificationsAllowed()) return;
      if (localStorage.getItem('spindwin:notif-asked') === '1') return;
      localStorage.setItem('spindwin:notif-asked', '1');
      const ok = await askNotifications();
      if (ok) useUI.getState().toast('Notifications on. Reminders will pop up on time.', { icon: 'check' });
    });
  }, [enabled]);
}

function useNativeEvents() {
  useEffect(() => {
    if (!isTauri) return;
    const offs: (() => void)[] = [];
    (async () => {
      const { listen } = await import('@tauri-apps/api/event');
      offs.push(await listen<ReminderItem>('reminder-fired', (e) => {
        useUI.getState().pushFired(e.payload);
        alertUser(e.payload, kindOf(e.payload.id));
      }));
      offs.push(await listen<{ id: string; title: string; body: string }>('popup-snooze', (e) => snooze(e.payload)));
      offs.push(await listen<string>('navigate', (e) => useUI.getState().go(e.payload as never)));
      offs.push(await listen<string>('tray-action', (e) => {
        if (e.payload === 'settle') { useUI.getState().go('today'); setTimeout(() => document.getElementById('settle-input')?.focus(), 120); }
        if (e.payload === 'focus') { useData.getState().startTimer({ kind: 'focus', label: null }); useUI.getState().go('time'); }
      }));
      if (isDesktopTauri()) {
        const { invoke } = await import('@tauri-apps/api/core');
        await invoke('set_close_to_tray', { enabled: localStorage.getItem('spindwin:close-to-tray') !== '0' });
      }
    })();
    return () => offs.forEach((f) => f());
  }, []);
}

function Main() {
  const view = useUI((s) => s.view);
  const ref = useRef<HTMLElement>(null);
  useLayoutEffect(() => { ref.current?.scrollTo({ top: 0 }); }, [view]);
  return (
    <main className="main" ref={ref} id="main">
      {view === 'today' && <Today key="today" />}
      {view === 'calendar' && <Calendar key="calendar" />}
      {view === 'tasks' && <Tasks key="tasks" />}
      {view === 'time' && <Time key="time" />}
      {view === 'subscriptions' && <Subscriptions key="subscriptions" />}
      {view === 'settings' && <Settings key="settings" />}
      {view === 'notifications' && <Notifications key="notifications" />}
    </main>
  );
}

export default function App() {
  const ready = useSession((s) => s.ready);
  const session = useSession((s) => s.session);
  const beta = useSession((s) => s.beta);
  const owner = useData((s) => s.owner);
  const theme = useUI((s) => s.theme);
  const go = useUI((s) => s.go);
  const open = useUI((s) => s.open);
  const toast = useUI((s) => s.toast);
  const [onboarded, setOnboarded] = useState<boolean | null>(true);

  useLayoutEffect(() => { applyTheme(theme); }, [theme]);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const on = () => { if (useUI.getState().theme === 'system') applyTheme('system'); };
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);

  useEffect(() => {
    void getOS().then((os) => { document.documentElement.dataset.os = os; });
    void initSession();
    void initAuthLinks(
      (msg) => toast(msg, { icon: 'info' }),
      () => toast("You're signed in", { icon: 'check' }),
    );
  }, [toast]);

  useEffect(() => {
    if (!owner) return;
    if (localStorage.getItem(onboardedKey(owner)) === '1') { setOnboarded(true); return; }
    if (owner === 'guest') { setOnboarded(false); return; }
    // Signed in on a new device or after a reinstall: the account may already be set up.
    let alive = true;
    setOnboarded(null);
    void supabase.from('profiles').select('*').eq('id', owner).maybeSingle().then(({ data }) => {
      if (!alive) return;
      const p = data as Profile | null;
      if (p && !useData.getState().profileDirty) useData.getState().setProfile(p);
      const done = !!p?.username && !!p.accepted_terms_at;
      if (done) localStorage.setItem(onboardedKey(owner), '1');
      setOnboarded(done);
    }, () => { if (alive) setOnboarded(false); });
    return () => { alive = false; };
  }, [owner]);

  const inApp = ready && !!session && beta === true && !!owner;
  useReminderPipeline(inApp && onboarded === true);
  useNativeEvents();
  useEndAlarms(inApp && onboarded === true);
  useAndroidNotifPermission(inApp && onboarded === true);
  useEffect(() => initTapSounds(), []);

  if (!ready) return <div className="boot" aria-label="Loading Spindwin"><Mark size={56} /></div>;
  if (!session) return <><Auth /><Toasts /></>;
  if (beta === null) return <div className="boot" aria-label="Checking access"><Mark size={56} /></div>;
  if (!beta) return <><BetaGate /><UpdateBanner /><Toasts /></>;
  if (!owner || onboarded === null) return <div className="boot"><Mark size={56} /></div>;
  if (!onboarded) {
    return (
      <>
        <Onboarding onDone={() => { localStorage.setItem(onboardedKey(owner), '1'); setOnboarded(true); go('today'); }} />
        <Toasts />
      </>
    );
  }

  const quickAdd = () => { go('today'); setTimeout(() => document.getElementById('settle-input')?.focus(), 120); };
  return (
    <div className="app">
      <a href="#main" className="sr-only">Skip to content</a>
      <TopBar />
      <Main />
      <SideRail
        onQuickAdd={quickAdd}
        onStartTimer={() => go('time')}
        onNewEvent={() => open({ type: 'event', draft: {} })}
        onPlan={() => open({ type: 'planner' })}
        onAddSub={() => open({ type: 'sub' })}
      />
      <BottomNav onQuickAdd={quickAdd} />
      <Panels />
      <CommandPalette />
      <HeadsUpStack onAction={(p, a) => { if (a === 'open') go(viewFor(p.id) as never); else snooze(p); }} />
      <UpdateBanner />
      <Toasts />
    </div>
  );
}
