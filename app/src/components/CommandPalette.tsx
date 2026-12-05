import { useBackClose } from '../lib/back';
import { CalendarPlus, CreditCard, House, ListChecks, Play, Search, Settings, Timer, WandSparkles, CalendarDays, Moon } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useEvents, useSubs, useTasks } from '../lib/selectors';
import type { View } from '../lib/types';
import { useData } from '../store/data';
import { applyTheme, resolvedTheme, useUI } from '../store/ui';

interface Item { id: string; group: string; label: string; meta?: string; icon: typeof Search; run: () => void }

// Opened by keyboard many times a day, so it appears instantly (no animation).
export function CommandPalette() {
  const openPal = useUI((s) => s.palette);
  useBackClose(openPal, () => setPalette(false));
  const setPalette = useUI((s) => s.setPalette);
  const go = useUI((s) => s.go);
  const open = useUI((s) => s.open);
  const theme = useUI((s) => s.theme);
  const setTheme = useUI((s) => s.setTheme);
  const start = useData((s) => s.startTimer);
  const tasks = useTasks();
  const events = useEvents();
  const subs = useSubs();
  const [q, setQ] = useState('');
  const [sel, setSel] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setPalette(!useUI.getState().palette); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [setPalette]);
  useEffect(() => { if (openPal) { setQ(''); setSel(0); requestAnimationFrame(() => inputRef.current?.focus()); } }, [openPal]);

  const items = useMemo<Item[]>(() => {
    const close = () => setPalette(false);
    const nav = (v: View, label: string, icon: typeof Search): Item => ({ id: `go-${v}`, group: 'Go to', label, icon, run: () => { go(v); close(); } });
    const actions: Item[] = [
      { id: 'new-task', group: 'Actions', label: 'New task', icon: ListChecks, run: () => { go('tasks'); close(); setTimeout(() => document.getElementById('task-add')?.focus(), 80); } },
      { id: 'new-event', group: 'Actions', label: 'New event', icon: CalendarPlus, run: () => { close(); open({ type: 'event', draft: {} }); } },
      { id: 'study', group: 'Actions', label: 'Start a study timer', icon: Play, run: () => { close(); start({ kind: 'study', label: null }); go('time'); } },
      { id: 'plan', group: 'Actions', label: 'Plan a range', icon: WandSparkles, run: () => { close(); open({ type: 'planner' }); } },
      { id: 'sub', group: 'Actions', label: 'Add a subscription', icon: CreditCard, run: () => { close(); open({ type: 'sub' }); } },
      { id: 'theme', group: 'Actions', label: `Switch to ${resolvedTheme(theme) === 'dark' ? 'light' : 'dark'} mode`, icon: Moon, run: () => { const t = resolvedTheme(theme) === 'dark' ? 'light' : 'dark'; setTheme(t); applyTheme(t); close(); } },
      nav('today', 'Today', House), nav('calendar', 'Calendar', CalendarDays), nav('tasks', 'Tasks', ListChecks), nav('time', 'Time', Timer), nav('subscriptions', 'Subscriptions', CreditCard), nav('settings', 'Settings', Settings),
    ];
    const needle = q.trim().toLowerCase();
    if (!needle) return actions;
    const hit = (s: string) => s.toLowerCase().includes(needle);
    const found: Item[] = [
      ...tasks.filter((t) => hit(t.title)).slice(0, 6).map((t) => ({ id: `t-${t.id}`, group: 'Tasks', label: t.title, meta: t.status === 'done' ? 'Done' : t.tag ?? '', icon: ListChecks, run: () => { close(); open({ type: 'task', id: t.id }); } })),
      ...events.filter((e) => hit(e.title)).slice(0, 6).map((e) => ({ id: `e-${e.id}`, group: 'Calendar', label: e.title, meta: new Date(e.starts_at).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' }), icon: CalendarDays, run: () => { close(); open({ type: 'event', id: e.id }); } })),
      ...subs.filter((s) => hit(s.name)).slice(0, 4).map((s) => ({ id: `s-${s.id}`, group: 'Subscriptions', label: s.name, icon: CreditCard, run: () => { close(); open({ type: 'sub', id: s.id }); } })),
    ];
    return [...actions.filter((a) => hit(a.label)), ...found];
  }, [q, tasks, events, subs, theme, go, open, start, setPalette, setTheme]);

  if (!openPal) return null;
  let lastGroup = '';
  return (
    <div className="palette-wrap" onMouseDown={(e) => { if (e.target === e.currentTarget) setPalette(false); }}>
      <div className="palette" role="dialog" aria-modal="true" aria-label="Search and commands">
        <div className="palette-input">
          <Search aria-hidden="true" />
          <input
            ref={inputRef}
            value={q}
            placeholder="Search tasks, events, subscriptions, or type a command"
            onChange={(e) => { setQ(e.target.value); setSel(0); }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') setPalette(false);
              else if (e.key === 'ArrowDown') { e.preventDefault(); setSel((s) => Math.min(items.length - 1, s + 1)); }
              else if (e.key === 'ArrowUp') { e.preventDefault(); setSel((s) => Math.max(0, s - 1)); }
              else if (e.key === 'Enter') { e.preventDefault(); items[sel]?.run(); }
            }}
            aria-activedescendant={items[sel] ? `pi-${items[sel].id}` : undefined}
            role="combobox"
            aria-expanded="true"
            aria-controls="palette-list"
          />
          <span className="kbd">Esc</span>
        </div>
        <div className="palette-list" id="palette-list" role="listbox">
          {items.length === 0 && <p className="muted" style={{ padding: 16 }}>Nothing matches "{q}".</p>}
          {items.map((it, i) => {
            const head = it.group !== lastGroup ? <div className="palette-group" key={`g-${it.group}`}>{it.group}</div> : null;
            lastGroup = it.group;
            return [
              head,
              <button key={it.id} id={`pi-${it.id}`} type="button" role="option" aria-selected={i === sel} className="palette-item" onMouseEnter={() => setSel(i)} onClick={it.run}>
                <it.icon aria-hidden="true" />{it.label}{it.meta && <span className="meta">{it.meta}</span>}
              </button>,
            ];
          })}
        </div>
      </div>
    </div>
  );
}
