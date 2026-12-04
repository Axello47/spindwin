'use client';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { animate } from 'animejs';

const TABS = [
  { id: 'today', label: 'Today', shot: '/shots/today.png', title: 'One screen for the whole day', body: 'Type what you want to settle in plain words ("study 2h at 4pm"). The timeline, your next event and the tasks left all sit on one page.' },
  { id: 'calendar', label: 'Calendar', shot: '/shots/calendar.png', title: 'A calendar that fits the week', body: 'Day, week and month views. Drag across the grid to create an event, and set classes or shifts to repeat.' },
  { id: 'tasks', label: 'Tasks & timers', shot: '/shots/tasks.png', title: 'Break big work into small steps', body: 'Split an essay into steps, or into 25-minute chunks. Every task has its own timer, so you see where the hours went.' },
  { id: 'time', label: 'Study & shifts', shot: '/shots/time.png', title: 'Study blocks and shifts, counted', body: 'One tap starts a study, shift or focus timer. Weekly bars show the balance, and shifts show estimated earnings.' },
  { id: 'subs', label: 'Subscriptions', shot: '/shots/subs.png', title: 'Every renewal, before it happens', body: 'Netflix, Spotify, ChatGPT and 12 more are one tap away. Spindwin reminds you days ahead, so you can cancel in time.' },
  { id: 'checkins', label: 'Check-ins', shot: '/shots/settings.png', title: 'Check-ins on your schedule', body: 'Pick your morning and evening times. The morning check-in asks what to settle and the evening wrap shows how the day went.' },
] as const;

export function FeatureTabs() {
  const [active, setActive] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);
  const pillRef = useRef<HTMLSpanElement>(null);
  const first = useRef(true);

  const place = (animated: boolean) => {
    const list = listRef.current, pill = pillRef.current;
    if (!list || !pill) return;
    const btn = list.querySelectorAll<HTMLButtonElement>('button')[active];
    if (!btn) return;
    const x = btn.offsetLeft, w = btn.offsetWidth;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!animated || reduced) { pill.style.transform = `translateX(${x}px)`; pill.style.width = `${w}px`; return; }
    animate(pill, { translateX: x, width: w, duration: 340, ease: 'outExpo' });
    btn.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
  };

  useLayoutEffect(() => { place(!first.current); first.current = false; }, [active]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const on = () => place(false);
    addEventListener('resize', on);
    return () => removeEventListener('resize', on);
  }); // eslint-disable-line react-hooks/exhaustive-deps

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const n = (active + (e.key === 'ArrowRight' ? 1 : TABS.length - 1)) % TABS.length;
    setActive(n);
    listRef.current?.querySelectorAll<HTMLButtonElement>('button')[n]?.focus();
  };

  const t = TABS[active];
  return (
    <div className="ftabs">
      <div className="ftabs-list" role="tablist" aria-label="Spindwin features" ref={listRef} onKeyDown={onKey}>
        <span className="ftabs-pill" ref={pillRef} aria-hidden="true" />
        {TABS.map((x, i) => (
          <button key={x.id} role="tab" id={`tab-${x.id}`} aria-selected={i === active} aria-controls="ftab-panel" tabIndex={i === active ? 0 : -1} onClick={() => setActive(i)}>
            {x.label}
          </button>
        ))}
      </div>
      <div className="ftabs-panel" id="ftab-panel" role="tabpanel" aria-labelledby={`tab-${t.id}`}>
        <div className="ftabs-copy" key={t.id}>
          <h3>{t.title}</h3>
          <p>{t.body}</p>
        </div>
        <div className="shot-frame">
          {TABS.map((x, i) => (
            <Image key={x.id} src={x.shot} alt={`Spindwin ${x.label} screen`} width={1440} height={900} className="shot" data-on={i === active} sizes="(max-width: 1200px) 100vw, 1100px" />
          ))}
        </div>
      </div>
    </div>
  );
}
