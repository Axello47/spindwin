import { invoke } from '@tauri-apps/api/core';
import { emitTo, listen } from '@tauri-apps/api/event';
import { useEffect, useLayoutEffect, useRef } from 'react';
import { HeadsUpStack } from './components/HeadsUp';
import { applyTheme, useUI, type Popup, type ThemePref } from './store/ui';

/** The desktop popup window: shows cards sent by the main window, then hides itself when empty. */
export default function PopupApp() {
  const popups = useUI((s) => s.popups);
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    document.documentElement.classList.add('popup-window');
    applyTheme((localStorage.getItem('spindwin:theme') as ThemePref | null) ?? 'system');
  }, []);

  useEffect(() => {
    const pull = async () => {
      const items = await invoke<Popup[]>('take_popups');
      for (const p of items) useUI.getState().pushPopup(p);
    };
    void pull();
    const off = listen('popup-poke', () => void pull());
    return () => { void off.then((f) => f()); };
  }, []);

  // Size the window to the cards (plus room for the shadow); hide it when the last card leaves.
  useEffect(() => {
    const el = ref.current?.querySelector('.headsup-stack') as HTMLElement | null;
    if (!el) return;
    const fit = () => {
      const live = useUI.getState().popups.length;
      void invoke('fit_popup', { height: live ? Math.ceil(el.getBoundingClientRect().height) + 24 : 0 });
    };
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    fit();
    return () => ro.disconnect();
  }, [popups.length]);

  const onAction = (p: Popup, a: 'open' | 'snooze') => {
    if (a === 'open') void invoke('open_main', { view: viewFor(p.id) });
    else void emitTo('main', 'popup-snooze', p);
  };

  return <div ref={ref}><HeadsUpStack mode="window" onAction={onAction} /></div>;
}

export function viewFor(id: string): string {
  if (id.startsWith('sub:') || id.startsWith('trial:')) return 'subscriptions';
  if (id.startsWith('task:') || id.startsWith('est:')) return 'tasks';
  if (id.startsWith('ev:') || id.startsWith('end:')) return 'calendar';
  return 'today';
}
