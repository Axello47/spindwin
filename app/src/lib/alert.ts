import { isDesktopTauri } from './platform';
import { sfx } from './sound';
import { useUI } from '../store/ui';

/** One way to alert: a sound, then an in-app card, or the desktop popup window when Spindwin isn't in front. */
export function alertUser(item: { id: string; title: string; body: string }, kind: 'reminder' | 'alarm') {
  if (kind === 'alarm') sfx.alarm(); else sfx.chime();
  const popup = { ...item, kind, at: Date.now() };
  if (isDesktopTauri() && (!document.hasFocus() || document.visibilityState !== 'visible')) {
    void import('@tauri-apps/api/core').then(({ invoke }) => invoke('show_popup', { popup }));
  } else {
    useUI.getState().pushPopup(popup);
  }
}
export const kindOf = (id: string) => (id.startsWith('end:') ? 'alarm' : 'reminder') as 'reminder' | 'alarm';
const SNOOZE_MS = 5 * 60_000;
export function snooze(p: { id: string; title: string; body: string }) {
  window.setTimeout(() => alertUser({ ...p, id: `${p.id.split('~')[0]}~${Date.now()}` }, 'alarm'), SNOOZE_MS);
  useUI.getState().toast('Snoozed for 5 minutes', { icon: 'bell' });
}

