import { BookOpen, Briefcase, CalendarDays, Target, User } from 'lucide-react';
import { useLayoutEffect, useMemo, useRef } from 'react';
import { drawPath, growBars } from '../lib/motion';
import { HOUR, fmtDur, fmtRange, hhmm } from '../lib/time';
import type { Kind, Occurrence } from '../lib/types';

export const KIND_ICON: Record<Kind, typeof BookOpen> = { study: BookOpen, shift: Briefcase, event: CalendarDays, task: Target, personal: User };

/* ---------------- Sparkline ---------------- */
export function Sparkline({ values, className = 'spark', label }: { values: number[]; className?: string; label: string }) {
  const ref = useRef<SVGPathElement>(null);
  const d = useMemo(() => {
    const max = Math.max(1, ...values);
    const w = 96, h = 34, step = values.length > 1 ? w / (values.length - 1) : w;
    return values.map((v, i) => `${i ? 'L' : 'M'}${(i * step).toFixed(1)} ${(h - 3 - (v / max) * (h - 6)).toFixed(1)}`).join(' ');
  }, [values]);
  useLayoutEffect(() => { drawPath(ref.current, 700); }, [d]);
  const last = values.length ? values[values.length - 1] : 0;
  const max = Math.max(1, ...values);
  return (
    <svg className={className} viewBox="0 0 96 34" role="img" aria-label={label}>
      <path ref={ref} d={d} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={96} cy={34 - 3 - (last / max) * 28} r="3" fill="currentColor" />
    </svg>
  );
}

/* ---------------- Day timeline (hours as space, live now-line) ---------------- */
function lanes(items: Occurrence[]): { occ: Occurrence; lane: number }[] {
  const ends: number[] = [];
  return items.map((occ) => {
    let lane = ends.findIndex((e) => e <= occ.start.getTime());
    if (lane === -1) { lane = ends.length; ends.push(0); }
    ends[lane] = occ.end.getTime();
    return { occ, lane };
  });
}

export function DayTimeline({ day, items, now, onOpen, fromHour = 6, toHour = 24 }: {
  day: Date; items: Occurrence[]; now: Date; onOpen: (o: Occurrence) => void; fromHour?: number; toHour?: number;
}) {
  const timed = items.filter((o) => !o.event.all_day);
  const earliest = timed.reduce((m, o) => Math.min(m, o.start.getHours()), fromHour);
  const start = new Date(day); start.setHours(Math.max(0, Math.min(earliest, fromHour)), 0, 0, 0);
  const end = new Date(day); end.setHours(0, 0, 0, 0); end.setTime(end.getTime() + toHour * HOUR);
  const span = end.getTime() - start.getTime();
  const pct = (d: Date) => Math.min(100, Math.max(0, ((d.getTime() - start.getTime()) / span) * 100));
  const laid = lanes(timed);
  const laneCount = Math.max(1, ...laid.map((l) => l.lane + 1));
  const hours: number[] = [];
  for (let h = start.getHours(); h <= toHour; h += 2) hours.push(h);
  const showNow = now >= start && now <= end;
  const trackRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const hourCount = span / HOUR;
  useLayoutEffect(() => {
    growBars(trackRef.current?.querySelectorAll<HTMLElement>('.dtl-pill') ?? [], 'x');
    const sc = scrollRef.current;
    if (sc && sc.scrollWidth > sc.clientWidth) {
      const focus = showNow ? now : timed[0]?.start ?? start;
      sc.scrollLeft = Math.max(0, (pct(focus) / 100) * sc.scrollWidth - sc.clientWidth * 0.3);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [day.toDateString()]);
  return (
    <div className="dtl-scroll" ref={scrollRef}>
    <div className="dtl" style={{ ['--lanes' as string]: laneCount, ['--hours' as string]: hourCount }}>
      <div className="dtl-track" ref={trackRef}>
        {hours.map((h) => (
          <span key={h} className="dtl-grid" style={{ left: `${((h - start.getHours()) * HOUR / span) * 100}%` }} />
        ))}
        {laid.map(({ occ, lane }) => {
          const Icon = KIND_ICON[occ.event.kind] ?? CalendarDays;
          const w = pct(occ.end) - pct(occ.start);
          return (
            <button
              key={occ.key}
              type="button"
              className={`dtl-pill k-${occ.event.kind}`}
              style={{ left: `${pct(occ.start)}%`, width: `max(${w}%, 34px)`, top: `calc(${lane} * (var(--pill-h) + 8px))` }}
              onClick={() => onOpen(occ)}
              title={`${occ.event.title} · ${fmtRange(occ.start, occ.end)}`}
            >
              <Icon aria-hidden="true" />
              <span className="t">{occ.event.title}</span>
              <span className="m tnum">{fmtRange(occ.start, occ.end)}</span>
            </button>
          );
        })}
        {showNow && (
          <span className="dtl-now" style={{ left: `${pct(now)}%` }}>
            <span className="tnum">{hhmm(now)}</span>
          </span>
        )}
      </div>
      <div className="dtl-axis" aria-hidden="true">
        {hours.map((h) => (
          <span key={h} style={{ left: `${((h - start.getHours()) * HOUR / span) * 100}%` }}>{String(h % 24).padStart(2, '0')}:00</span>
        ))}
      </div>
    </div>
    </div>
  );
}

/* ---------------- Week bars (stacked by kind) ---------------- */
export function WeekBars({ days, todayIndex }: { days: { label: string; study: number; shift: number; other: number }[]; todayIndex: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const max = Math.max(HOUR, ...days.map((d) => d.study + d.shift + d.other));
  useLayoutEffect(() => { growBars(ref.current?.querySelectorAll<HTMLElement>('.wb-stack') ?? []); }, []);
  return (
    <div className="wb" ref={ref}>
      {days.map((d, i) => {
        const total = d.study + d.shift + d.other;
        return (
          <div key={d.label} className={`wb-col ${i === todayIndex ? 'today' : ''}`}>
            <span className="wb-total tnum">{total ? fmtDur(total) : ''}</span>
            <div className="wb-bar" title={`${d.label}: ${fmtDur(total)}`}>
              <div className="wb-stack" style={{ height: `${(total / max) * 100}%` }}>
                {d.other > 0 && <span className="seg-other" style={{ flexGrow: d.other }} />}
                {d.shift > 0 && <span className="seg-shift" style={{ flexGrow: d.shift }} />}
                {d.study > 0 && <span className="seg-study" style={{ flexGrow: d.study }} />}
              </div>
            </div>
            <span className="wb-label">{d.label}</span>
          </div>
        );
      })}
    </div>
  );
}
