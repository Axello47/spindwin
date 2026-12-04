'use client';
import { useEffect, useState } from 'react';
import FluxLines from './FluxLines';

type Theme = 'light' | 'dark';
const current = (): Theme => (document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');

/** Tracks the theme set on <html data-theme> by the inline boot script and the toggle. */
export function useTheme(): Theme | null {
  const [t, setT] = useState<Theme | null>(null);
  useEffect(() => {
    setT(current());
    const mo = new MutationObserver(() => setT(current()));
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => mo.disconnect();
  }, []);
  return t;
}

export function ThemeToggle() {
  const theme = useTheme();
  const toggle = (e: React.MouseEvent<HTMLButtonElement>) => {
    const next: Theme = current() === 'dark' ? 'light' : 'dark';
    const apply = () => {
      document.documentElement.dataset.theme = next;
      try { localStorage.setItem('spindwin:site-theme', next); } catch {}
    };
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const doc = document as Document & { startViewTransition?: (cb: () => void) => { ready: Promise<void> } };
    if (reduced || !doc.startViewTransition) { apply(); return; }
    // Circular reveal from the button. WAAPI here: anime.js can't target the ::view-transition pseudo-element.
    const r = e.currentTarget.getBoundingClientRect();
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    doc.startViewTransition(apply).ready.then(() => {
      document.documentElement.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration: 550, easing: 'cubic-bezier(0.23, 1, 0.32, 1)', pseudoElement: '::view-transition-new(root)' },
      );
    });
  };
  return (
    <button type="button" className="icon-link theme-btn" onClick={toggle} aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}>
      {theme === 'dark' ? (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>
      ) : (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401" /></svg>
      )}
    </button>
  );
}

/** Monochrome Flux Lines behind the hero; ink lines on light, white lines on dark. */
export function HeroFlux() {
  const theme = useTheme();
  if (!theme) return null;
  const dark = theme === 'dark';
  return (
    <div className="hero-bg" aria-hidden="true">
      <FluxLines
        key={theme}
        colors={dark ? ['#ffffff', '#bdbdbd', '#ffffff'] : ['#101010', '#4a4a4a', '#101010']}
        lightMode={!dark}
        transparent
        speed={0.35}
        opacity={dark ? 0.55 : 0.45}
        mouseInteraction
        mouseStrength={0.6}
        clickSwirl={false}
      />
    </div>
  );
}
