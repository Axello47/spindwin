import { addDays, addMonths, differenceInCalendarMonths, endOfDay, format } from 'date-fns';
import { DAY, parseYmd } from './time';
import type { EventRow, Occurrence } from './types';

const MAX_STEPS = 2000;

/** Expand events (including repeating ones) into occurrences overlapping [from, to). */
export function occurrences(events: EventRow[], from: Date, to: Date): Occurrence[] {
  const out: Occurrence[] = [];
  for (const ev of events) {
    if (ev.deleted_at) continue;
    const start = new Date(ev.starts_at);
    const end = new Date(ev.ends_at);
    const dur = Math.max(0, end.getTime() - start.getTime());
    const push = (s: Date) => {
      if (ev.recurrence && ev.skip_dates?.includes(format(s, 'yyyy-MM-dd'))) return;
      const e = new Date(s.getTime() + dur);
      if (e > from && s < to) out.push({ event: ev, start: s, end: e, key: `${ev.id}:${s.toISOString()}` });
    };
    if (!ev.recurrence) {
      push(start);
      continue;
    }
    const until = ev.recurrence_until ? endOfDay(parseYmd(ev.recurrence_until)) : addDays(start, 730);
    const limit = until < to ? until : to;
    let cur: Date;
    let step: (d: Date, i: number) => Date;
    const lead = from.getTime() - dur - start.getTime();
    switch (ev.recurrence) {
      case 'daily':
      case 'weekdays': {
        const n = Math.max(0, Math.floor(lead / DAY) - 1);
        cur = addDays(start, n);
        step = (d) => addDays(d, 1);
        break;
      }
      case 'weekly': {
        const n = Math.max(0, Math.floor(lead / (7 * DAY)) - 1);
        cur = addDays(start, n * 7);
        step = (d) => addDays(d, 7);
        break;
      }
      case 'monthly': {
        const n = Math.max(0, differenceInCalendarMonths(from, start) - 1);
        cur = addMonths(start, n);
        let k = n;
        step = () => addMonths(start, ++k);
        break;
      }
    }
    let i = 0;
    while (cur <= limit && i++ < MAX_STEPS) {
      if (cur >= start) {
        const dow = cur.getDay();
        if (ev.recurrence !== 'weekdays' || (dow !== 0 && dow !== 6)) push(cur);
      }
      cur = step(cur, i);
    }
  }
  return out.sort((a, b) => a.start.getTime() - b.start.getTime());
}

export const recurrenceLabel: Record<string, string> = {
  none: 'Does not repeat',
  daily: 'Every day',
  weekdays: 'Every weekday',
  weekly: 'Every week',
  monthly: 'Every month',
};
