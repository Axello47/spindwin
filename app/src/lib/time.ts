import { addDays, addMonths, addWeeks, addYears, differenceInCalendarDays, format, isSameDay, startOfDay } from 'date-fns';
import type { Cycle } from './types';

export const MIN = 60_000;
export const HOUR = 60 * MIN;
export const DAY = 24 * HOUR;

export const iso = (d: Date) => d.toISOString();
export const nowIso = () => new Date().toISOString();
export const ymd = (d: Date) => format(d, 'yyyy-MM-dd');

/** Parse 'yyyy-MM-dd' as a local date (not UTC). */
export function parseYmd(s: string): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

/** 'HH:MM' or 'HH:MM:SS' on a given day. */
export function atTime(day: Date, hhmm: string): Date {
  const [h, m] = hhmm.split(':').map(Number);
  const d = new Date(day);
  d.setHours(h || 0, m || 0, 0, 0);
  return d;
}

export const hhmm = (d: Date) => format(d, 'HH:mm');

export function fmtDur(ms: number, opts: { zero?: string } = {}): string {
  const total = Math.max(0, Math.round(ms / MIN));
  if (total === 0) return opts.zero ?? '0m';
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (h && m) return `${h}h ${m}m`;
  if (h) return `${h}h`;
  return `${m}m`;
}

export function fmtClock(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return [h, m, sec].map((n) => String(n).padStart(2, '0')).join(':');
}

export function fmtMinutes(min: number): string {
  return fmtDur(min * MIN);
}

export function fmtRange(start: Date, end: Date): string {
  return `${hhmm(start)}–${hhmm(end)}`;
}

/** "in 48 min", "in 2h 10m", "now", "12 min ago". */
export function fmtUntil(target: Date, now = new Date()): string {
  const diff = target.getTime() - now.getTime();
  if (Math.abs(diff) < MIN) return 'now';
  return diff > 0 ? `in ${fmtDur(diff)}` : `${fmtDur(-diff)} ago`;
}

/** "today", "tomorrow", "in 3 days", "Dec 12". */
export function fmtDayRel(d: Date, now = new Date()): string {
  const n = differenceInCalendarDays(d, now);
  if (n === 0) return 'today';
  if (n === 1) return 'tomorrow';
  if (n === -1) return 'yesterday';
  if (n > 1 && n < 7) return `in ${n} days`;
  if (n < -1 && n > -7) return `${-n} days ago`;
  return format(d, 'MMM d');
}

export function greeting(now = new Date()): string {
  const h = now.getHours();
  if (h < 5) return 'Still up';
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

export function fmtMoney(amount: number, currency = 'USD'): string {
  try {
    return new Intl.NumberFormat(undefined, { style: 'currency', currency, maximumFractionDigits: 2 }).format(amount);
  } catch {
    return `${amount.toFixed(2)} ${currency}`;
  }
}

export function addCycle(d: Date, cycle: Cycle, n = 1): Date {
  switch (cycle) {
    case 'weekly': return addWeeks(d, n);
    case 'monthly': return addMonths(d, n);
    case 'quarterly': return addMonths(d, 3 * n);
    case 'yearly': return addYears(d, n);
  }
}

/** Next renewal on or after today (rolls auto-renewing subscriptions forward). */
export function nextRenewal(dateStr: string, cycle: Cycle, autoRenew: boolean, now = new Date()): Date {
  let d = parseYmd(dateStr);
  const today = startOfDay(now);
  if (!autoRenew) return d;
  let guard = 0;
  while (d < today && guard++ < 520) d = addCycle(d, cycle);
  return d;
}

export function monthlyCost(price: number, cycle: Cycle): number {
  switch (cycle) {
    case 'weekly': return (price * 52) / 12;
    case 'monthly': return price;
    case 'quarterly': return price / 3;
    case 'yearly': return price / 12;
  }
}

export const cycleLabel: Record<Cycle, string> = { weekly: 'week', monthly: 'month', quarterly: 'quarter', yearly: 'year' };

/** Milliseconds of [a,b) that fall within [from,to). */
export function overlapMs(a: Date, b: Date, from: Date, to: Date): number {
  return Math.max(0, Math.min(b.getTime(), to.getTime()) - Math.max(a.getTime(), from.getTime()));
}

export { addDays, isSameDay, startOfDay };
