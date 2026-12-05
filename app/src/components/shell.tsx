import {
  Bell, CalendarDays, CalendarPlus, CreditCard, House, ListChecks, LogOut, Maximize2, Minus, Moon, Play, Plus,
  Search, Settings, Square, Sun, Timer, WandSparkles, X,
} from 'lucide-react';
import { useRef, useState } from 'react';
import { isDesktopTauri } from '../lib/platform';
import { themeReveal } from '../lib/motion';
import { signOut } from '../lib/auth';
import type { View } from '../lib/types';
import { useActiveEntry, useData } from '../store/data';
import { useSession } from '../store/session';
import { applyTheme, resolvedTheme, useUI } from '../store/ui';
import { Avatar, IconButton, Mark, Popover, useClipPill } from './ui';
import { format } from 'date-fns';

export const NAV: { view: View; label: string; icon: typeof House }[] = [
  { view: 'today', label: 'Today', icon: House },
  { view: 'calendar', label: 'Calendar', icon: CalendarDays },
  { view: 'tasks', label: 'Tasks', icon: ListChecks },
  { view: 'time', label: 'Time', icon: Timer },
  { view: 'subscriptions', label: 'Subscriptions', icon: CreditCard },
];
/** Phone bar: 3 tabs | + | 3 tabs, icons only. Notifications lives here instead of the top bar. */
const NAV_MOBILE: typeof NAV = [...NAV, { view: 'notifications', label: 'Notifications', icon: Bell }];

function PillNav({ mobile = false }: { mobile?: boolean }) {
  const view = useUI((s) => s.view);
  const go = useUI((s) => s.go);
  const listRef = useRef<HTMLDivElement>(null);
  const layerRef = useRef<HTMLDivElement>(null);
  const items = mobile ? NAV_MOBILE : NAV;
  const idx = items.findIndex((n) => n.view === view);
  useClipPill(listRef, layerRef, idx);
  return (
    <nav className="pillnav" aria-label="Main">
      <div className="pillnav-list" ref={listRef} style={{ position: 'relative' }}>
        {items.map((n) => (
          <button key={n.view} type="button" aria-label={mobile ? n.label : undefined} aria-current={view === n.view ? 'page' : undefined} onClick={() => go(n.view)}>
            {mobile ? <n.icon aria-hidden="true" /> : n.label}
          </button>
        ))}
      </div>
      <div className="pillnav-active" ref={layerRef} aria-hidden="true">
        {items.map((n) => (
          <button key={n.view} type="button" tabIndex={-1}>
            {mobile ? <n.icon /> : n.label}
          </button>
        ))}
      </div>
    </nav>
  );
}

function WindowControls() {
  const call = async (what: 'min' | 'max' | 'close') => {
    const { getCurrentWindow } = await import('@tauri-apps/api/window');
    const w = getCurrentWindow();
    if (what === 'min') await w.minimize();
    else if (what === 'max') await w.toggleMaximize();
    else await w.close();
  };
  return (
    <div className="winctl">
      <button type="button" aria-label="Minimise" onClick={() => call('min')}><Minus /></button>
      <button type="button" aria-label="Maximise" onClick={() => call('max')}><Maximize2 /></button>
      <button type="button" className="close" aria-label="Close to tray" onClick={() => call('close')}><X /></button>
    </div>
  );
}

export function ThemeButton() {
  const theme = useUI((s) => s.theme);
  const setTheme = useUI((s) => s.setTheme);
  const isDark = resolvedTheme(theme) === 'dark';
  return (
    <IconButton
      className="theme-btn"
      label={isDark ? 'Light mode' : 'Dark mode'}
      onClick={(e) => {
        const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
        const next = isDark ? 'light' : 'dark';
        themeReveal(r.left + r.width / 2, r.top + r.height / 2, () => {
          setTheme(next);
          applyTheme(next);
        });
      }}
    >
      {isDark ? <Sun /> : <Moon />}
    </IconButton>
  );
}

function BellButton() {
  const fired = useUI((s) => s.fired);
  const [open, setOpen] = useState(false);
  const [seen, setSeen] = useState(0);
  const ref = useRef<HTMLButtonElement>(null);
  const unread = fired.length > seen;
  const go = useUI((s) => s.go);
  const view = useUI((s) => s.view);
  const phone = () => window.matchMedia('(max-width: 767px)').matches;
  return (
    <>
      <IconButton ref={ref} label="Notifications" dot={unread} aria-pressed={view === 'notifications' || undefined} onClick={() => {
        setSeen(fired.length);
        if (phone()) { go(view === 'notifications' ? 'today' : 'notifications'); return; }
        setOpen((o) => !o);
      }}>
        <Bell />
      </IconButton>
      <Popover anchor={ref} open={open} onClose={() => setOpen(false)}>
        <div className="menu-label">Recent check-ins and reminders</div>
        <div className="bell-list">
          {fired.length === 0 && <p className="muted" style={{ padding: '6px 10px 10px', fontSize: 13 }}>Nothing yet. Your morning check-in shows up here too.</p>}
          {fired.map((f) => (
            <div key={f.id} className="bell-item">
              <span className="when tnum">{format(f.at, 'HH:mm')}</span>
              <span className="t">{f.title}</span>
              <span className="b">{f.body}</span>
            </div>
          ))}
        </div>
      </Popover>
    </>
  );
}

function AccountButton() {
  const profile = useData((s) => s.profile);
  const session = useSession((s) => s.session);
  const go = useUI((s) => s.go);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLButtonElement>(null);
  const name = profile?.display_name || session?.user.email?.split('@')[0] || 'You';
  return (
    <>
      <button ref={ref} type="button" aria-label="Account" onClick={() => setOpen((o) => !o)} style={{ borderRadius: '50%' }}>
        <Avatar name={name} url={profile?.avatar_url} />
      </button>
      <Popover anchor={ref} open={open} onClose={() => setOpen(false)} width={240}>
        <div className="menu-label">{profile?.username ? `@${profile.username}` : session ? session.user.email : 'On this device only'}</div>
        <button className="menu-item" type="button" onClick={() => { setOpen(false); go('settings'); }}><Settings />Settings</button>
        <div className="menu-sep" />
        <button className="menu-item" type="button" onClick={() => { setOpen(false); void signOut().then(() => { localStorage.removeItem('spindwin:guest'); location.reload(); }); }}>
          <LogOut />{session ? 'Sign out' : 'Leave guest mode'}
        </button>
      </Popover>
    </>
  );
}

export function TopBar() {
  const setPalette = useUI((s) => s.setPalette);
  const go = useUI((s) => s.go);
  const desktop = isDesktopTauri();
  return (
    <header className="topbar" data-tauri-drag-region>
      <div className="left" data-tauri-drag-region>
        <button type="button" className="brand" onClick={() => go('today')} aria-label="Spindwin, go to Today">
          <Mark size={32} />
          <span className="word">spindwin</span>
          <span className="beta-tag">Beta</span>
        </button>
        <div className="drag-fill" data-tauri-drag-region />
      </div>
      <div className="center"><PillNav /></div>
      <div className="right" data-tauri-drag-region>
        <div className="drag-fill" data-tauri-drag-region />
        <button type="button" className="searchbtn" onClick={() => setPalette(true)} aria-label="Search and commands">
          <Search /><span className="label">Search</span><span className="kbd">Ctrl K</span>
        </button>
        <ThemeButton />
        <span className="desk-only"><BellButton /></span>
        <AccountButton />
        {desktop && <WindowControls />}
      </div>
    </header>
  );
}

export function SideRail({ onQuickAdd, onStartTimer, onNewEvent, onPlan, onAddSub }: {
  onQuickAdd: () => void; onStartTimer: () => void; onNewEvent: () => void; onPlan: () => void; onAddSub: () => void;
}) {
  const active = useActiveEntry();
  const go = useUI((s) => s.go);
  const stop = useData((s) => s.stopTimer);
  return (
    <aside className="rail" aria-label="Quick actions">
      <button type="button" data-tip="Quick add" data-tip-side="right" aria-label="Quick add" onClick={onQuickAdd}><Plus /></button>
      {active ? (
        <button type="button" data-live="true" data-tip="Stop timer" data-tip-side="right" aria-label="Stop timer" onClick={stop}><Square /></button>
      ) : (
        <button type="button" data-tip="Start a timer" data-tip-side="right" aria-label="Start a timer" onClick={onStartTimer}><Play /></button>
      )}
      <button type="button" data-tip="New event" data-tip-side="right" aria-label="New event" onClick={onNewEvent}><CalendarPlus /></button>
      <button type="button" data-tip="Plan a range" data-tip-side="right" aria-label="Plan a range" onClick={onPlan}><WandSparkles /></button>
      <button type="button" data-tip="Add subscription" data-tip-side="right" aria-label="Add subscription" onClick={onAddSub}><CreditCard /></button>
      <span className="spacer" />
      <span className="sep" />
      <button type="button" data-tip="Settings" data-tip-side="right" aria-label="Settings" onClick={() => go('settings')}><Settings /></button>
    </aside>
  );
}

export function BottomNav({ onQuickAdd }: { onQuickAdd: () => void }) {
  return (
    <div className="bottomnav">
      <PillNav mobile />
      <button type="button" className="fab" aria-label="Quick add" onClick={onQuickAdd}><Plus /></button>
    </div>
  );
}
