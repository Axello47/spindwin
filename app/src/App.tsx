import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { CommandPalette } from './components/CommandPalette';
import { BottomNav, SideRail, TopBar } from './components/shell';
import { Mark, Toasts } from './components/ui';
import { initAuthLinks } from './lib/auth';
import { deliverReminders } from './lib/notify';
import { getOS, isDesktopTauri, isTauri } from './lib/platform';
import { computeReminders, type ReminderItem } from './lib/reminders';
import { live, useData } from './store/data';
import { initSession, useSession } from './store/session';
import { applyTheme, useUI } from './store/ui';
import Auth from './views/Auth';
import Calendar from './views/Calendar';
import Onboarding, { onboardedKey } from './views/Onboarding';
import { Panels } from './views/Panels';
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
      void deliverReminders(items).catch((e) => console.warn('[reminders]', e));
    };
    run();
    const unsub = useData.subscribe((s, p) => {
      if (s.events === p.events && s.tasks === p.tasks && s.subscriptions === p.subscriptions && s.profile === p.profile) return;
      window.clearTimeout(t);
      t = window.setTimeout(run, 2000);
    });
    const hourly = window.setInterval(run, 60 * 60_000); // keep the 48h desktop window rolling
    return () => { unsub(); window.clearTimeout(t); window.clearInterval(hourly); };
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
        if (document.visibilityState === 'visible') useUI.getState().toast(e.payload.title, { icon: 'bell' });
      }));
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
    </main>
  );
}

export default function App() {
  const ready = useSession((s) => s.ready);
  const session = useSession((s) => s.session);
  const guest = useSession((s) => s.guest);
  const owner = useData((s) => s.owner);
  const theme = useUI((s) => s.theme);
  const go = useUI((s) => s.go);
  const open = useUI((s) => s.open);
  const toast = useUI((s) => s.toast);
  const [onboarded, setOnboarded] = useState(true);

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
    setOnboarded(localStorage.getItem(onboardedKey(owner)) === '1');
  }, [owner]);

  const inApp = ready && (!!session || guest) && !!owner;
  useReminderPipeline(inApp && onboarded);
  useNativeEvents();

  if (!ready) return <div className="boot" aria-label="Loading Spindwin"><Mark size={56} /></div>;
  if (!session && !guest) return <><Auth /><Toasts /></>;
  if (!owner) return <div className="boot"><Mark size={56} /></div>;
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
      <Toasts />
    </div>
  );
}
