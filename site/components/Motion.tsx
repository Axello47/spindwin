'use client';
import { useEffect } from 'react';
import { animate, stagger } from 'animejs';

/**
 * One client island that wires every page motion (anime.js v4).
 * Content is visible by default; JS only hides what it is about to animate,
 * so a headless render or a script failure never ships a blank section.
 *  - [data-rise] .line > span   hero lines rise out of a mask on load
 *  - [data-reveal] > *          children stagger in when the group scrolls into view
 *  - [data-kinetic] .w          words go ink-3 → ink as the paragraph scrolls past
 *  - [data-ticks] line          hour ticks draw in around the final ring
 */
export function Motion() {
  useEffect(() => {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const cleanups: (() => void)[] = [];

    // Hero mask rise
    const lines = document.querySelectorAll<HTMLElement>('[data-rise] .line > span');
    if (lines.length && !reduced) {
      animate(lines, { translateY: ['105%', '0%'], duration: 900, delay: stagger(90, { start: 80 }), ease: 'outExpo' });
      const after = document.querySelectorAll<HTMLElement>('[data-rise-after]');
      animate(after, { opacity: [0, 1], translateY: [12, 0], duration: 700, delay: stagger(70, { start: 380 }), ease: 'outQuart' });
    }

    // Scroll reveals
    const groups = document.querySelectorAll<HTMLElement>('[data-reveal]');
    if (!reduced && 'IntersectionObserver' in window) {
      const io = new IntersectionObserver((entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          io.unobserve(e.target);
          const kids = Array.from(e.target.children) as HTMLElement[];
          animate(kids, { opacity: [0, 1], translateY: [16, 0], filter: ['blur(6px)', 'blur(0px)'], duration: 650, delay: stagger(70), ease: 'outQuart' });
        }
      }, { rootMargin: '0px 0px -12% 0px' });
      groups.forEach((g) => {
        const r = g.getBoundingClientRect();
        if (r.top < innerHeight * 0.9) return; // already on screen: leave it be
        (Array.from(g.children) as HTMLElement[]).forEach((c) => { c.style.opacity = '0'; });
        io.observe(g);
      });
      cleanups.push(() => io.disconnect());
    }

    // Kinetic paragraph
    const kin = document.querySelector<HTMLElement>('[data-kinetic]');
    if (kin) {
      const words = Array.from(kin.querySelectorAll<HTMLElement>('.w'));
      if (reduced) words.forEach((w) => w.classList.add('on'));
      else {
        const onScroll = () => {
          const r = kin.getBoundingClientRect();
          const p = Math.min(1, Math.max(0, (innerHeight * 0.85 - r.top) / (r.height + innerHeight * 0.35)));
          const n = Math.round(p * words.length);
          words.forEach((w, i) => w.classList.toggle('on', i < n));
        };
        onScroll();
        addEventListener('scroll', onScroll, { passive: true });
        cleanups.push(() => removeEventListener('scroll', onScroll));
      }
    }

    // Tick ring
    const ring = document.querySelector<SVGSVGElement>('[data-ticks]');
    if (ring && !reduced && 'IntersectionObserver' in window) {
      const ticks = ring.querySelectorAll<SVGLineElement>('line');
      const io = new IntersectionObserver(([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        animate(ticks, { opacity: [0, 1], scale: [0.6, 1], duration: 500, delay: stagger(28), ease: 'outQuart' });
      }, { threshold: 0.3 });
      io.observe(ring);
      cleanups.push(() => io.disconnect());
    }

    return () => cleanups.forEach((c) => c());
  }, []);
  return null;
}
