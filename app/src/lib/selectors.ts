import { useMemo } from 'react';
import { live, useData } from '../store/data';
import { overlapMs } from './time';
import type { EntryKind, EventRow, Subscription, Task, TimeEntry } from './types';

export function useTasks(): Task[] {
  const m = useData((s) => s.tasks);
  return useMemo(() => live(m).sort((a, b) => a.position - b.position), [m]);
}
export function useEvents(): EventRow[] {
  const m = useData((s) => s.events);
  return useMemo(() => live(m), [m]);
}
export function useEntries(): TimeEntry[] {
  const m = useData((s) => s.time_entries);
  return useMemo(() => live(m).sort((a, b) => b.started_at.localeCompare(a.started_at)), [m]);
}
export function useSubs(): Subscription[] {
  const m = useData((s) => s.subscriptions);
  return useMemo(() => live(m), [m]);
}

export function entryMs(e: TimeEntry, now = new Date()): number {
  const end = e.ended_at ? new Date(e.ended_at) : now;
  return Math.max(0, end.getTime() - new Date(e.started_at).getTime());
}

export function trackedIn(entries: TimeEntry[], from: Date, to: Date, now = new Date()) {
  const byKind: Record<EntryKind, number> = { task: 0, study: 0, shift: 0, focus: 0 };
  let total = 0;
  for (const e of entries) {
    const ms = overlapMs(new Date(e.started_at), e.ended_at ? new Date(e.ended_at) : now, from, to);
    if (!ms) continue;
    byKind[e.kind] += ms;
    total += ms;
  }
  return { total, byKind };
}

/** Time tracked on a task, including its subtasks. */
export function taskTrackedMs(taskId: string, tasks: Task[], entries: TimeEntry[], now = new Date()): number {
  const ids = new Set([taskId, ...tasks.filter((t) => t.parent_id === taskId).map((t) => t.id)]);
  return entries.filter((e) => e.task_id && ids.has(e.task_id)).reduce((s, e) => s + entryMs(e, now), 0);
}

export const kindLabel: Record<string, string> = { event: 'Event', study: 'Study', shift: 'Shift', task: 'Focus block', personal: 'Personal', focus: 'Focus' };
