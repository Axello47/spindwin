import { MIN, atTime } from './time';

export interface PlanTask { id: string; title: string; estimate: number }
export interface Interval { start: Date; end: Date }
export interface Block { taskId: string; title: string; start: Date; end: Date; part?: string }

export interface PlanInput {
  day: Date;
  from: string; // HH:MM
  to: string; // HH:MM
  tasks: PlanTask[]; // already in the order to place them
  breakMin: number;
  split: boolean;
  busy: Interval[];
  now?: Date;
}

const MIN_CHUNK = 25;

export function freeSlots(range: Interval, busy: Interval[]): Interval[] {
  const sorted = busy
    .filter((b) => b.end > range.start && b.start < range.end)
    .sort((a, b) => a.start.getTime() - b.start.getTime());
  const merged: Interval[] = [];
  for (const b of sorted) {
    const last = merged[merged.length - 1];
    if (last && b.start <= last.end) last.end = b.end > last.end ? b.end : last.end;
    else merged.push({ start: new Date(b.start), end: new Date(b.end) });
  }
  const free: Interval[] = [];
  let cursor = range.start;
  for (const b of merged) {
    if (b.start > cursor) free.push({ start: cursor, end: b.start < range.end ? b.start : range.end });
    if (b.end > cursor) cursor = b.end;
  }
  if (cursor < range.end) free.push({ start: cursor, end: range.end });
  return free.filter((f) => f.end.getTime() - f.start.getTime() >= 5 * MIN);
}

/** Greedy fit: each task goes into the earliest slot that holds it; long tasks can split into chunks. */
export function planRange(input: PlanInput): { blocks: Block[]; unplaced: PlanTask[]; freeMinutes: number } {
  const now = input.now ?? new Date();
  let start = atTime(input.day, input.from);
  const end = atTime(input.day, input.to);
  if (start < now && end > now) {
    start = new Date(Math.ceil(now.getTime() / (5 * MIN)) * 5 * MIN);
  }
  const slots = start < end ? freeSlots({ start, end }, input.busy) : [];
  const freeMinutes = Math.round(slots.reduce((s, f) => s + (f.end.getTime() - f.start.getTime()), 0) / MIN);
  const blocks: Block[] = [];
  const unplaced: PlanTask[] = [];
  const gap = input.breakMin * MIN;

  for (const t of input.tasks) {
    const need = Math.max(5, t.estimate) * MIN;
    const slot = slots.find((s) => s.end.getTime() - s.start.getTime() >= need);
    if (slot) {
      const b = { taskId: t.id, title: t.title, start: new Date(slot.start), end: new Date(slot.start.getTime() + need) };
      blocks.push(b);
      slot.start = new Date(b.end.getTime() + gap);
      continue;
    }
    if (input.split) {
      let left = need;
      const parts: Block[] = [];
      for (const s of slots) {
        const len = s.end.getTime() - s.start.getTime();
        if (len < MIN_CHUNK * MIN || left <= 0) continue;
        const take = Math.min(left, len);
        if (left - take > 0 && left - take < MIN_CHUNK * MIN) continue; // don't leave a crumb
        parts.push({ taskId: t.id, title: t.title, start: new Date(s.start), end: new Date(s.start.getTime() + take) });
        s.start = new Date(s.start.getTime() + take + gap);
        left -= take;
      }
      if (left <= 0 && parts.length) {
        parts.forEach((p, i) => blocks.push({ ...p, part: `${i + 1}/${parts.length}` }));
        continue;
      }
      // roll back the partial placement
      for (const p of parts) {
        const s = slots.find((x) => Math.abs(x.start.getTime() - (p.end.getTime() + gap)) < 1000);
        if (s) s.start = p.start;
      }
    }
    unplaced.push(t);
  }
  blocks.sort((a, b) => a.start.getTime() - b.start.getTime());
  return { blocks, unplaced, freeMinutes };
}
