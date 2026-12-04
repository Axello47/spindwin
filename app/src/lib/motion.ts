// Motion helpers. anime.js v4 syntax only (pinned animejs@4.5).
// Curves come from the animate skill: strong ease-out for entrances, strong ease-in-out for on-screen moves.
import { animate, cubicBezier, stagger, svg, utils } from 'animejs';

export const easeOut = cubicBezier(0.23, 1, 0.32, 1);
export const easeInOut = cubicBezier(0.77, 0, 0.175, 1);

export const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * View entrance: titles rise out of a mask, then marked items fade up with a short stagger.
 * Content is visible by default; we only set the start state right before animating.
 */
export function enterView(root: HTMLElement | null) {
  if (!root) return;
  const rises = root.querySelectorAll<HTMLElement>('[data-rise]');
  const items = root.querySelectorAll<HTMLElement>('[data-enter]');
  if (reduced()) {
    if (items.length) animate(items, { opacity: [0, 1], duration: 120, ease: 'linear' });
    return;
  }
  if (rises.length) animate(rises, { translateY: ['105%', '0%'], duration: 300, delay: stagger(40), ease: easeOut });
  if (items.length) {
    utils.set(items, { opacity: 0, translateY: 8 });
    animate(items, {
      opacity: [0, 1],
      translateY: [8, 0],
      filter: ['blur(4px)', 'blur(0px)'],
      duration: 280,
      delay: stagger(35, { start: 40 }),
      ease: easeOut,
      onComplete: () => utils.set(items, { filter: 'none' }),
    });
  }
}

/** Count a number from `from` to `to`, writing formatted text into `el`. */
export function countTo(el: HTMLElement, from: number, to: number, format: (n: number) => string) {
  utils.remove(el);
  if (reduced() || from === to) { el.textContent = format(to); return; }
  const o = { v: from };
  animate(o, { v: to, duration: 600, ease: easeOut, onUpdate: () => { el.textContent = format(o.v); } });
}

/** Draw an SVG path from nothing (charts, sparklines, the hour ring). */
export function drawPath(path: SVGGeometryElement | null, duration = 650) {
  if (!path || reduced()) return;
  const [d] = svg.createDrawable(path);
  animate(d, { draw: ['0 0', '0 1'], duration, ease: easeOut });
}

/** Bars grow from their baseline with a stagger. */
export function growBars(els: NodeListOf<HTMLElement> | HTMLElement[], axis: 'y' | 'x' = 'y') {
  if (!els.length || reduced()) return;
  animate(els, { [axis === 'y' ? 'scaleY' : 'scaleX']: [0, 1], duration: 420, delay: stagger(30), ease: easeOut });
}

/**
 * Active-pill indicator: a duplicated list clipped to the active item. The edge in the
 * direction of travel leads, the other follows 50ms later (Clivo's stretch, no bounce).
 */
export interface PillState { l: number; r: number; w: number }
export function movePill(layer: HTMLElement, state: PillState, to: { l: number; r: number }, instant = false) {
  const apply = () => { layer.style.clipPath = `inset(0 ${Math.max(0, state.w - state.r)}px 0 ${Math.max(0, state.l)}px round 999px)`; };
  utils.remove(state);
  if (instant || reduced()) { state.l = to.l; state.r = to.r; apply(); return; }
  const forward = to.l >= state.l;
  const lead = forward ? 'r' : 'l';
  const trail = forward ? 'l' : 'r';
  animate(state, { [lead]: to[lead], duration: 240, ease: easeInOut, onUpdate: apply });
  animate(state, { [trail]: to[trail], duration: 300, delay: 50, ease: easeInOut, onUpdate: apply });
}

/** Circular theme reveal from a point (View Transitions + WAAPI on the pseudo-element). */
export function themeReveal(x: number, y: number, apply: () => void) {
  const doc = document as Document & { startViewTransition?: (cb: () => void) => { ready: Promise<void> } };
  if (!doc.startViewTransition || reduced()) { apply(); return; }
  const r = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
  const t = doc.startViewTransition(apply);
  t.ready.then(() => {
    document.documentElement.animate(
      { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
      { duration: 520, easing: 'cubic-bezier(0.23, 1, 0.32, 1)', pseudoElement: '::view-transition-new(root)' },
    );
  }).catch(() => {});
}

/** Small press-feedback for the check: a quick scale settle on the row. */
export function settleRow(el: HTMLElement | null) {
  if (!el || reduced()) return;
  animate(el, { scale: [0.985, 1], duration: 200, ease: easeOut });
}
