import {
  addDays, addMonths, addWeeks, endOfMonth, endOfWeek, format, isSameDay, isSameMonth, startOfDay, startOfMonth, startOfWeek,
} from 'date-fns';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { KIND_ICON } from '../components/charts';
import { Button, IconButton, Segmented, useNow } from '../components/ui';
import { enterView } from '../lib/motion';
import { occurrences } from '../lib/recurrence';
import { useEvents } from '../lib/selectors';
import { fmtRange, hhmm } from '../lib/time';
import type { Occurrence } from '../lib/types';
import { useData } from '../store/data';
import { useUI, type CalMode } from '../store/ui';

const HOUR_H = 52;
const SNAP = 15;

function useIsPhone() {
  const [phone, setPhone] = useState(() => window.innerWidth < 768);
  useEffect(() => {
    const on = () => setPhone(window.innerWidth < 768);
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  return phone;
}

function layoutDay(items: Occurrence[]) {
  const ends: number[] = [];
  const placed = items.map((o) => {
    let lane = ends.findIndex((e) => e <= o.start.getTime());
    if (lane === -1) { lane = ends.length; ends.push(0); }
    ends[lane] = o.end.getTime();
    return { o, lane };
  });
  const count = Math.max(1, ends.length);
  return placed.map((p) => ({ ...p, count }));
}

function TimeGrid({ days, items, now }: { days: Date[]; items: Occurrence[]; now: Date }) {
  const open = useUI((s) => s.open);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<{ day: number; a: number; b: number } | null>(null);
  const dragRef = useRef(drag);
  dragRef.current = drag;

  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = Math.max(0, (Math.min(now.getHours(), 17) - 1.5) * HOUR_H);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const minuteAt = (e: React.PointerEvent, col: HTMLElement) => {
    const r = col.getBoundingClientRect();
    const m = ((e.clientY - r.top) / HOUR_H) * 60;
    return Math.max(0, Math.min(24 * 60, Math.round(m / SNAP) * SNAP));
  };

  const finish = (dayIdx: number) => {
    const d = dragRef.current;
    setDrag(null);
    if (!d) return;
    let a = Math.min(d.a, d.b);
    let b = Math.max(d.a, d.b);
    if (b - a < SNAP) b = Math.min(24 * 60, a + 60);
    if (b - a < SNAP) a = b - 60;
    const base = startOfDay(days[dayIdx]);
    open({ type: 'event', draft: { starts_at: new Date(base.getTime() + a * 60_000).toISOString(), ends_at: new Date(base.getTime() + b * 60_000).toISOString() } });
  };

  const allDay = items.filter((o) => o.event.all_day);
  return (
    <div className="cal-grid" style={{ ['--cols' as string]: days.length }}>
      <div className="cal-head">
        <span />
        {days.map((d) => (
          <div key={d.toISOString()} className={`cal-dh ${isSameDay(d, now) ? 'today' : ''}`}>
            <span className="dow">{format(d, 'EEE')}</span>
            <span className="dn tnum">{format(d, 'd')}</span>
          </div>
        ))}
      </div>
      {allDay.length > 0 && (
        <div className="cal-allday">
          <span className="lbl">All day</span>
          {days.map((d) => (
            <div key={d.toISOString()} className="cell">
              {allDay.filter((o) => isSameDay(o.start, d)).map((o) => (
                <button key={o.key} type="button" className={`ev-chip k-${o.event.kind}`} onClick={() => open({ type: 'event', id: o.event.id, on: o.start })}>{o.event.title}</button>
              ))}
            </div>
          ))}
        </div>
      )}
      <div className="cal-scroll" ref={scrollRef}>
        <div className="cal-body" style={{ height: 24 * HOUR_H }}>
          <div className="cal-hours" aria-hidden="true">
            {Array.from({ length: 24 }, (_, h) => <span key={h} style={{ top: h * HOUR_H }}>{h === 0 ? '' : `${String(h).padStart(2, '0')}:00`}</span>)}
          </div>
          {days.map((d, di) => {
            const dayItems = layoutDay(items.filter((o) => !o.event.all_day && isSameDay(o.start, d)));
            const isToday = isSameDay(d, now);
            const nowTop = ((now.getHours() * 60 + now.getMinutes()) / 60) * HOUR_H;
            return (
              <div
                key={d.toISOString()}
                className={`cal-col ${isToday ? 'today' : ''}`}
                onPointerDown={(e) => {
                  if ((e.target as HTMLElement).closest('.ev-block') || e.button !== 0) return;
                  const m = minuteAt(e, e.currentTarget);
                  (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
                  setDrag({ day: di, a: m, b: m });
                }}
                onPointerMove={(e) => { if (drag && drag.day === di) setDrag({ ...drag, b: minuteAt(e, e.currentTarget) }); }}
                onPointerUp={() => { if (drag && drag.day === di) finish(di); }}
                onPointerCancel={() => setDrag(null)}
              >
                {Array.from({ length: 24 }, (_, h) => <span key={h} className="hl" style={{ top: h * HOUR_H }} />)}
                {dayItems.map(({ o, lane, count }) => {
                  const top = ((o.start.getHours() * 60 + o.start.getMinutes()) / 60) * HOUR_H;
                  const endMin = isSameDay(o.end, o.start) ? o.end.getHours() * 60 + o.end.getMinutes() : 24 * 60;
                  const h = Math.max(24, ((endMin - (o.start.getHours() * 60 + o.start.getMinutes())) / 60) * HOUR_H - 3);
                  const Icon = KIND_ICON[o.event.kind];
                  return (
                    <button
                      key={o.key}
                      type="button"
                      className={`ev-block k-${o.event.kind} ${h < 40 ? 'short' : ''}`}
                      style={{ top, height: h, left: `calc(${(lane / count) * 100}% + 3px)`, width: `calc(${100 / count}% - 6px)` }}
                      onClick={() => open({ type: 'event', id: o.event.id, on: o.start })}
                    >
                      <span className="t"><Icon aria-hidden="true" />{o.event.title}</span>
                      <span className="m tnum">{fmtRange(o.start, o.end)}</span>
                    </button>
                  );
                })}
                {drag && drag.day === di && (
                  <span className="ev-draft" style={{ top: (Math.min(drag.a, drag.b) / 60) * HOUR_H, height: Math.max(SNAP, Math.abs(drag.b - drag.a)) / 60 * HOUR_H }}>
                    New event
                  </span>
                )}
                {isToday && <span className="cal-now" style={{ top: nowTop }}><span className="tnum">{hhmm(now)}</span></span>}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function MonthGrid({ focus, items, now, weekStartsOn }: { focus: Date; items: Occurrence[]; now: Date; weekStartsOn: 0 | 1 }) {
  const setCal = useUI((s) => s.setCal);
  const open = useUI((s) => s.open);
  const start = startOfWeek(startOfMonth(focus), { weekStartsOn });
  const end = endOfWeek(endOfMonth(focus), { weekStartsOn });
  const days: Date[] = [];
  for (let d = start; d <= end; d = addDays(d, 1)) days.push(d);
  return (
    <div className="month">
      <div className="month-dow">{days.slice(0, 7).map((d) => <span key={d.toISOString()}>{format(d, 'EEE')}</span>)}</div>
      <div className="month-cells">
        {days.map((d) => {
          const its = items.filter((o) => isSameDay(o.start, d));
          return (
            <div key={d.toISOString()} className={`mcell ${isSameMonth(d, focus) ? '' : 'out'} ${isSameDay(d, now) ? 'today' : ''}`}>
              <button type="button" className="mday tnum" onClick={() => setCal('day', d)} aria-label={format(d, 'EEEE d MMMM')}>{format(d, 'd')}</button>
              <div className="mlist">
                {its.slice(0, 3).map((o) => (
                  <button key={o.key} type="button" className={`ev-chip k-${o.event.kind}`} onClick={() => open({ type: 'event', id: o.event.id, on: o.start })}>
                    {!o.event.all_day && <span className="tnum">{format(o.start, 'HH:mm')}</span>} {o.event.title}
                  </button>
                ))}
                {its.length > 3 && <button type="button" className="more" onClick={() => setCal('day', d)}>+{its.length - 3} more</button>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function Calendar() {
  const rootRef = useRef<HTMLDivElement>(null);
  const now = useNow(60_000);
  const events = useEvents();
  const mode = useUI((s) => s.calMode);
  const calDate = useUI((s) => s.calDate);
  const setCal = useUI((s) => s.setCal);
  const open = useUI((s) => s.open);
  const weekStartsOn = (useData((s) => s.profile?.week_starts_on) === 0 ? 0 : 1) as 0 | 1;
  const phone = useIsPhone();
  const focus = new Date(calDate);
  const eff: CalMode = phone && mode === 'week' ? 'day' : mode;

  useLayoutEffect(() => { enterView(rootRef.current); }, []);

  const range = useMemo(() => {
    if (eff === 'day') { const s = startOfDay(focus); return { from: s, to: addDays(s, 1), days: [s] }; }
    if (eff === 'week') {
      const s = startOfWeek(focus, { weekStartsOn });
      return { from: s, to: addDays(s, 7), days: Array.from({ length: 7 }, (_, i) => addDays(s, i)) };
    }
    const s = startOfWeek(startOfMonth(focus), { weekStartsOn });
    return { from: s, to: addDays(endOfWeek(endOfMonth(focus), { weekStartsOn }), 1), days: [] };
  }, [eff, calDate, weekStartsOn]);

  const items = useMemo(() => occurrences(events, range.from, range.to), [events, range]);

  const shift = (dir: 1 | -1) => {
    const next = eff === 'day' ? addDays(focus, dir) : eff === 'week' ? addWeeks(focus, dir) : addMonths(focus, dir);
    setCal(undefined, next);
  };

  const title = eff === 'day' ? format(focus, 'EEEE, MMMM d') : format(focus, 'MMMM yyyy');
  const weekLabel = eff === 'week' ? `${format(range.from, 'd MMM')} – ${format(addDays(range.from, 6), 'd MMM')} · ` : '';
  const modes = phone ? [{ value: 'day' as CalMode, label: 'Day' }, { value: 'month' as CalMode, label: 'Month' }] : [
    { value: 'day' as CalMode, label: 'Day' }, { value: 'week' as CalMode, label: 'Week' }, { value: 'month' as CalMode, label: 'Month' },
  ];

  return (
    <div className="page calendar" ref={rootRef}>
      <header className="page-head">
        <div className="titles">
          <p className="eyebrow">{weekLabel}{items.length} item{items.length === 1 ? '' : 's'} in view</p>
          <h1 className="page-title"><span data-rise-wrap><span data-rise>{title}</span></span></h1>
        </div>
        <div className="head-actions" data-enter>
          <Segmented label="Calendar view" value={eff} options={modes} onChange={(m) => setCal(m)} />
          <div className="hstack" style={{ gap: 6 }}>
            <IconButton label="Previous" onClick={() => shift(-1)}><ChevronLeft /></IconButton>
            <Button variant="secondary" onClick={() => setCal(undefined, new Date())}>Today</Button>
            <IconButton label="Next" onClick={() => shift(1)}><ChevronRight /></IconButton>
          </div>
          <Button icon={<Plus />} onClick={() => open({ type: 'event', draft: {} })}>New event</Button>
        </div>
      </header>
      <section className="card cal-card" data-enter>
        {eff === 'month'
          ? <MonthGrid focus={focus} items={items} now={now} weekStartsOn={weekStartsOn} />
          : <TimeGrid days={range.days} items={items} now={now} />}
      </section>
      {eff !== 'month' && <p className="muted cal-tip">Tip: drag on the grid to block out time.</p>}
    </div>
  );
}
