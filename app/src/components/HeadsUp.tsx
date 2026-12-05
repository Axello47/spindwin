import { format } from 'date-fns';
import { AlarmClock, Bell, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useUI, type Popup } from '../store/ui';

const AUTO_HIDE_MS = 9000;

/**
 * Heads-up cards for reminders and alarms.
 * Phone: slides down from the top like a system banner. Desktop: slides in at the bottom-right.
 * Reminders hide themselves after a few seconds (a thin bar shows the time left, hover pauses it);
 * alarms stay until you dismiss them. Swipe sideways to dismiss on touch.
 */
export function HeadsUpStack({ mode = 'app', onAction }: { mode?: 'app' | 'window'; onAction?: (p: Popup, a: 'open' | 'snooze') => void }) {
  const popups = useUI((s) => s.popups);
  return (
    <div className="headsup-stack" data-mode={mode} role="region" aria-label="Notifications" aria-live="assertive">
      {popups.map((p) => <Card key={p.id} p={p} onAction={onAction} />)}
    </div>
  );
}

function Card({ p, onAction }: { p: Popup; onAction?: (p: Popup, a: 'open' | 'snooze') => void }) {
  const close = useUI((s) => s.closePopup);
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);
  const [paused, setPaused] = useState(false);
  const drag = useRef<{ x: number; dx: number } | null>(null);

  useEffect(() => {
    const r = requestAnimationFrame(() => requestAnimationFrame(() => setShown(true)));
    return () => cancelAnimationFrame(r);
  }, []);

  // Auto-hide reminders; the countdown bar is a CSS animation so pausing it pauses the timer too.
  useEffect(() => {
    if (p.kind !== 'reminder' || paused) return;
    const el = ref.current?.querySelector('.hu-bar') as HTMLElement | null;
    const left = el ? AUTO_HIDE_MS * (1 - progressOf(el)) : AUTO_HIDE_MS;
    const t = window.setTimeout(() => close(p.id), left);
    return () => window.clearTimeout(t);
  }, [p.kind, p.id, paused, close]);

  const onDown = (e: React.PointerEvent) => {
    if ((e.target as Element).closest('button')) return;
    drag.current = { x: e.clientX, dx: 0 };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onMove = (e: React.PointerEvent) => {
    if (!drag.current || !ref.current) return;
    drag.current.dx = e.clientX - drag.current.x;
    ref.current.style.transition = 'none';
    ref.current.style.transform = `translateX(${drag.current.dx}px)`;
    ref.current.style.opacity = String(Math.max(0, 1 - Math.abs(drag.current.dx) / 260));
  };
  const onUp = () => {
    const d = drag.current; drag.current = null;
    const el = ref.current;
    if (!d || !el) return;
    el.style.transition = '';
    if (Math.abs(d.dx) > 90) {
      el.style.transform = `translateX(${Math.sign(d.dx) * 120}%)`;
      el.style.opacity = '0';
      window.setTimeout(() => close(p.id), 200);
    } else {
      el.style.transform = '';
      el.style.opacity = '';
    }
  };

  const Icon = p.kind === 'alarm' ? AlarmClock : Bell;
  return (
    <div
      ref={ref}
      className="headsup"
      data-kind={p.kind}
      data-shown={shown && !p.leaving}
      data-paused={paused || undefined}
      role={p.kind === 'alarm' ? 'alertdialog' : 'status'}
      aria-label={p.title}
      onPointerEnter={(e) => { if (e.pointerType === 'mouse') setPaused(true); }}
      onPointerLeave={(e) => { if (e.pointerType === 'mouse') setPaused(false); }}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
    >
      <span className="hu-ic" aria-hidden="true"><Icon /></span>
      <div className="hu-text">
        <div className="hu-top"><b>{p.title}</b><span className="hu-when tnum">{format(p.at, 'HH:mm')}</span></div>
        {p.body && <p>{p.body}</p>}
        <div className="hu-actions">
          {p.kind === 'alarm' && <button type="button" className="hu-btn" onClick={() => { onAction?.(p, 'snooze'); close(p.id); }}>Snooze 5 min</button>}
          <button type="button" className="hu-btn" onClick={() => { onAction?.(p, 'open'); close(p.id); }}>Open</button>
          <button type="button" className="hu-btn primary" onClick={() => close(p.id)}>{p.kind === 'alarm' ? 'Stop' : 'Got it'}</button>
        </div>
      </div>
      <button type="button" className="hu-x" aria-label="Dismiss" onClick={() => close(p.id)}><X /></button>
      {p.kind === 'reminder' && <span className="hu-bar" style={{ animationDuration: `${AUTO_HIDE_MS}ms` }} />}
    </div>
  );
}

function progressOf(el: HTMLElement): number {
  const a = el.getAnimations()[0];
  if (!a || !a.effect) return 0;
  const t = a.effect.getComputedTiming().progress;
  return typeof t === 'number' ? t : 0;
}
