import { create } from 'zustand';
import { pushBack } from '../lib/back';
import type { EventRow, View } from '../lib/types';

export type Panel =
  | { type: 'event'; id?: string; draft?: Partial<EventRow>; on?: Date }
  | { type: 'task'; id: string }
  | { type: 'sub'; id?: string }
  | { type: 'planner'; date?: string };

export interface Toast {
  id: number;
  message: string;
  icon?: 'check' | 'bell' | 'info' | 'undo';
  action?: { label: string; run: () => void };
  leaving?: boolean;
}

export interface FiredReminder { id: string; title: string; body: string; at: number }
/** A heads-up card: reminders auto-hide, alarms stay until dismissed. */
export interface Popup { id: string; title: string; body: string; kind: 'reminder' | 'alarm'; at: number; leaving?: boolean }

export type ThemePref = 'system' | 'light' | 'dark';
export type CalMode = 'day' | 'week' | 'month';

interface UIState {
  view: View;
  prevView: View | null;
  theme: ThemePref;
  panel: Panel | null;
  toasts: Toast[];
  palette: boolean;
  calMode: CalMode;
  calDate: string; // ISO date the calendar is focused on
  fired: FiredReminder[];
  popups: Popup[];
  pushPopup(p: Omit<Popup, 'at'> & { at?: number }): void;
  closePopup(id: string): void;
  go(v: View): void;
  setTheme(t: ThemePref): void;
  open(p: Panel): void;
  close(): void;
  toast(message: string, opts?: Omit<Toast, 'id' | 'message'>): number;
  dismiss(id: number): void;
  setPalette(open: boolean): void;
  setCal(mode?: CalMode, date?: Date): void;
  pushFired(r: FiredReminder): void;
}

let seq = 1;
let releaseView: (() => void) | null = null;
const savedTheme = (localStorage.getItem('spindwin:theme') as ThemePref | null) ?? 'system';
const savedView = (localStorage.getItem('spindwin:view') as View | null) ?? 'today';

export const useUI = create<UIState>((set, get) => ({
  view: savedView === 'settings' || savedView === 'notifications' ? 'today' : savedView,
  prevView: null,
  theme: savedTheme,
  panel: null,
  toasts: [],
  palette: false,
  calMode: window.innerWidth < 768 ? 'day' : 'week',
  calDate: new Date().toISOString(),
  fired: [],
  popups: [],

  go(v) {
    if (v === get().view) return;
    localStorage.setItem('spindwin:view', v);
    // Back from any other tab returns to Today; Back on Today leaves the app.
    if (v !== 'today' && !releaseView) {
      releaseView = pushBack(backToToday);
    } else if (v === 'today' && releaseView) {
      const r = releaseView; releaseView = null; r();
    }
    set({ prevView: get().view, view: v });
  },
  setTheme(t) {
    localStorage.setItem('spindwin:theme', t);
    set({ theme: t });
  },
  open(p) { set({ panel: p }); },
  close() { set({ panel: null }); },
  toast(message, opts = {}) {
    const id = seq++;
    set((s) => ({ toasts: [...s.toasts.slice(-2), { id, message, ...opts }] }));
    window.setTimeout(() => get().dismiss(id), opts.action ? 6000 : 4000);
    return id;
  },
  dismiss(id) {
    if (!get().toasts.some((t) => t.id === id)) return;
    set((s) => ({ toasts: s.toasts.map((t) => (t.id === id ? { ...t, leaving: true } : t)) }));
    window.setTimeout(() => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })), 320);
  },
  setPalette(open) { set({ palette: open }); },
  setCal(mode, date) {
    set((s) => ({ calMode: mode ?? s.calMode, calDate: date ? date.toISOString() : s.calDate }));
  },
  pushPopup(p) {
    set((s) => ({ popups: [...s.popups.filter((x) => x.id !== p.id).slice(-2), { at: Date.now(), ...p }] }));
  },
  closePopup(id) {
    if (!get().popups.some((p) => p.id === id && !p.leaving)) return;
    set((s) => ({ popups: s.popups.map((p) => (p.id === id ? { ...p, leaving: true } : p)) }));
    window.setTimeout(() => set((s) => ({ popups: s.popups.filter((p) => p.id !== id) })), 260);
  },
  pushFired(r) {
    set((s) => ({ fired: [r, ...s.fired.filter((f) => f.id !== r.id)].slice(0, 30) }));
  },
}));

function backToToday() {
  releaseView = null;
  localStorage.setItem('spindwin:view', 'today');
  useUI.setState((s) => ({ prevView: s.view, view: 'today' }));
}
if (useUI.getState().view !== 'today') releaseView = pushBack(backToToday);

/** Resolve the effective theme and apply it to <html>. */
export function resolvedTheme(pref: ThemePref): 'light' | 'dark' {
  if (pref !== 'system') return pref;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function applyTheme(pref: ThemePref) {
  document.documentElement.dataset.theme = resolvedTheme(pref);
}
