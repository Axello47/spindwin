import { brandLogo, monogram } from '../lib/presets';
import { useBackClose } from '../lib/back';
import { Check as CheckIcon, Info, Undo2, Bell, X } from 'lucide-react';
import {
  forwardRef, useCallback, useEffect, useLayoutEffect, useRef, useState,
  type ButtonHTMLAttributes, type ReactNode, type RefObject,
} from 'react';
import { createPortal } from 'react-dom';
import { countTo, movePill, type PillState } from '../lib/motion';
import { useUI } from '../store/ui';

/* ---------------- Logo (mark A, "wound day") ---------------- */
export function Mark({ size = 32, squircle = true }: { size?: number; squircle?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 1024 1024" aria-hidden="true">
      {squircle && <rect width="1024" height="1024" rx="232" fill="var(--ink)" />}
      <g style={{ color: squircle ? 'var(--surface)' : 'var(--ink)' }}>
        <path d="M 772.8 442.1 A 270 270 0 1 1 581.9 251.2" fill="none" stroke="currentColor" strokeWidth="112" strokeLinecap="round" />
        <circle cx="702.9" cy="321.1" r="44" fill="currentColor" />
      </g>
    </svg>
  );
}

/* ---------------- Buttons ---------------- */
type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'hero' | 'hero-ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  icon?: ReactNode;
  loading?: boolean;
  block?: boolean;
};
export const Button = forwardRef<HTMLButtonElement, BtnProps>(function Button(
  { variant = 'primary', size = 'md', icon, loading, block, className = '', children, type = 'button', ...rest }, ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={`btn btn-${variant} ${size !== 'md' ? `btn-${size}` : ''} ${block ? 'btn-block' : ''} ${className}`}
      data-loading={loading || undefined}
      aria-busy={loading || undefined}
      {...rest}
    >
      {icon}
      {children && <span className="lbl">{children}</span>}
    </button>
  );
});

type IconBtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { label: string; tip?: boolean; dot?: boolean; size?: 'sm' | 'md'; tone?: 'default' | 'plain' | 'on-hero' };
export const IconButton = forwardRef<HTMLButtonElement, IconBtnProps>(function IconButton(
  { label, tip = true, dot, size = 'md', tone = 'default', className = '', children, type = 'button', ...rest }, ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      aria-label={label}
      data-tip={tip ? label : undefined}
      className={`icon-btn ${size === 'sm' ? 'sm' : ''} ${tone !== 'default' ? tone : ''} ${className}`}
      {...rest}
    >
      {children}
      {dot && <span className="dot" />}
    </button>
  );
});

/* ---------------- Clip-path pill (shared by Segmented and the nav) ---------------- */
export function useClipPill(listRef: RefObject<HTMLElement | null>, layerRef: RefObject<HTMLElement | null>, active: number, key?: unknown) {
  const state = useRef<PillState>({ l: 0, r: 0, w: 0 });
  const first = useRef(true);
  useLayoutEffect(() => {
    const list = listRef.current;
    const layer = layerRef.current;
    if (!list || !layer) return;
    const measure = (instant: boolean) => {
      const btn = list.children[active] as HTMLElement | undefined;
      state.current.w = layer.offsetWidth;
      if (!btn) { layer.style.clipPath = 'inset(0 100% 0 0)'; return; }
      movePill(layer, state.current, { l: btn.offsetLeft, r: btn.offsetLeft + btn.offsetWidth }, instant);
    };
    measure(first.current);
    first.current = false;
    const ro = new ResizeObserver(() => measure(true));
    ro.observe(list);
    return () => ro.disconnect();
  }, [active, key, listRef, layerRef]);
}

export function Segmented<T extends string>({
  value, options, onChange, label, block, tone, disabled,
}: {
  value: T; options: { value: T; label: ReactNode }[]; onChange: (v: T) => void; label: string; block?: boolean; tone?: 'on-hero'; disabled?: boolean;
}) {
  const listRef = useRef<HTMLDivElement>(null);
  const layerRef = useRef<HTMLDivElement>(null);
  const idx = options.findIndex((o) => o.value === value);
  useClipPill(listRef, layerRef, idx, options.length);
  return (
    <div className={`seg ${block ? 'block' : ''} ${tone ?? ''}`} role="radiogroup" aria-label={label} aria-disabled={disabled || undefined}>
      <div className="seg-list" ref={listRef} style={{ position: 'relative', width: block ? '100%' : undefined }}>
        {options.map((o) => (
          <button key={o.value} type="button" role="radio" aria-checked={o.value === value} onClick={() => onChange(o.value)}>{o.label}</button>
        ))}
      </div>
      <div className="seg-active" ref={layerRef} aria-hidden="true">
        {options.map((o) => <button key={o.value} type="button" tabIndex={-1} style={{ flex: block ? 1 : undefined }}>{o.label}</button>)}
      </div>
    </div>
  );
}

/* ---------------- Round check ---------------- */
export function Check({ checked, onChange, label, size = 'md' }: { checked: boolean; onChange: () => void; label: string; size?: 'sm' | 'md' }) {
  return (
    <button type="button" role="checkbox" aria-checked={checked} aria-label={label} className={`check ${size === 'sm' ? 'sm' : ''}`} onClick={(e) => { e.stopPropagation(); onChange(); }}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
    </button>
  );
}

/* ---------------- Count-up number ---------------- */
export function CountUp({ value, format }: { value: number; format: (n: number) => string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const prev = useRef<number | null>(null);
  const fmt = useRef(format);
  fmt.current = format;
  useLayoutEffect(() => {
    if (ref.current) countTo(ref.current, prev.current ?? 0, value, (n) => fmt.current(n));
    prev.current = value;
  }, [value]);
  return <span ref={ref} className="tnum">{format(value)}</span>;
}

/* ---------------- Panel (side sheet / bottom sheet) ---------------- */
export function Sheet({ open, onClose, title, children, footer, labelledBy }: {
  open: boolean; onClose: () => void; title: ReactNode; children: ReactNode; footer?: ReactNode; labelledBy?: string;
}) {
  const [mounted, setMounted] = useState(open);
  const [shown, setShown] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (open) {
      setMounted(true);
      const r = requestAnimationFrame(() => requestAnimationFrame(() => setShown(true)));
      return () => cancelAnimationFrame(r);
    }
    setShown(false);
    const t = window.setTimeout(() => setMounted(false), 340);
    return () => window.clearTimeout(t);
  }, [open]);
  useEffect(() => {
    if (!shown) return;
    const el = ref.current?.querySelector<HTMLElement>('[data-autofocus], input, textarea, select, button');
    el?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [shown, onClose]);
  useBackClose(open, onClose);
  if (!mounted) return null;
  return createPortal(
    <>
      <div className="scrim" data-open={shown} onClick={onClose} />
      <div className="panel" data-open={shown} role="dialog" aria-modal="true" aria-labelledby={labelledBy ?? 'panel-title'} ref={ref}>
        <div className="panel-head">
          <h2 id={labelledBy ?? 'panel-title'}>{title}</h2>
          <IconButton label="Close" size="sm" tone="plain" onClick={onClose} tip={false}><X /></IconButton>
        </div>
        <div className="panel-body">{children}</div>
        {footer && <div className="panel-foot">{footer}</div>}
      </div>
    </>,
    document.body,
  );
}

/* ---------------- Toasts ---------------- */
export function Toasts() {
  const toasts = useUI((s) => s.toasts);
  const dismiss = useUI((s) => s.dismiss);
  return (
    <div className="toasts" role="status" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className="toast" data-leaving={t.leaving || undefined}>
          {t.icon === 'check' && <CheckIcon />}
          {t.icon === 'info' && <Info />}
          {t.icon === 'bell' && <Bell />}
          {t.icon === 'undo' && <Undo2 />}
          <span className="toast-msg">{t.message}</span>
          {t.action && <button type="button" onClick={() => { t.action!.run(); dismiss(t.id); }}>{t.action.label}</button>}
        </div>
      ))}
    </div>
  );
}

/* ---------------- Popover menu ---------------- */
export function Popover({ anchor, open, onClose, children, align = 'end', width }: {
  anchor: RefObject<HTMLElement | null>; open: boolean; onClose: () => void; children: ReactNode; align?: 'start' | 'end'; width?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ top: number; left?: number; right?: number } | null>(null);
  const place = useCallback(() => {
    const a = anchor.current?.getBoundingClientRect();
    if (!a) return;
    const top = Math.min(a.bottom + 8, window.innerHeight - 80);
    setPos(align === 'end' ? { top, right: Math.max(8, window.innerWidth - a.right) } : { top, left: Math.max(8, a.left) });
  }, [anchor, align]);
  useLayoutEffect(() => { if (open) place(); }, [open, place]);
  useBackClose(open, onClose);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (ref.current?.contains(e.target as Node) || anchor.current?.contains(e.target as Node)) return;
      onClose();
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('pointerdown', onDown);
    window.addEventListener('keydown', onKey);
    window.addEventListener('resize', place);
    return () => { window.removeEventListener('pointerdown', onDown); window.removeEventListener('keydown', onKey); window.removeEventListener('resize', place); };
  }, [open, onClose, anchor, place]);
  if (!open || !pos) return null;
  return createPortal(
    <div ref={ref} className="menu" role="menu" style={{ top: pos.top, left: pos.left, right: pos.right, width, ['--origin' as string]: align === 'end' ? 'top right' : 'top left' }}>
      {children}
    </div>,
    document.body,
  );
}

/* ---------------- Avatar ---------------- */
export function Avatar({ name, url, size = 'md' }: { name: string; url?: string | null; size?: 'sm' | 'md' }) {
  const [broken, setBroken] = useState(false);
  const initials = name.trim().split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase() || 'S';
  return (
    <span className={`avatar ${size === 'sm' ? 'sm' : ''}`} aria-hidden="true">
      {url && !broken ? <img src={url} alt="" referrerPolicy="no-referrer" onError={() => setBroken(true)} /> : initials}
    </span>
  );
}

/* ---------------- Field ---------------- */
export function Field({ label, hint, error, children, htmlFor }: { label: string; hint?: ReactNode; error?: string | null; children: ReactNode; htmlFor?: string }) {
  return (
    <div className="field">
      <label htmlFor={htmlFor}>{label}</label>
      {children}
      {error ? <span className="error" role="alert">{error}</span> : hint ? <span className="hint">{hint}</span> : null}
    </div>
  );
}

/* ---------------- Live clock hook (re-render every second / minute) ---------------- */
export function useNow(intervalMs = 30_000) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs]);
  return now;
}

/* ---------------- Subscription tile: real logo for presets, monogram otherwise ---------------- */
export function SubTile({ name, serviceKey, small }: { name: string; serviceKey?: string | null; small?: boolean }) {
  const logo = brandLogo(serviceKey);
  return (
    <span className={`tile${small ? ' sm' : ''}${logo ? ' logo' : ''}`} aria-hidden="true">
      {logo ? <img src={logo} alt="" draggable={false} /> : monogram(name, serviceKey)}
    </span>
  );
}
