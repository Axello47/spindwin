import { addDays, endOfDay, isSameDay, startOfDay } from 'date-fns';
import { occurrences } from './recurrence';
import type { EventRow, Task } from './types';

type Bridge = { update(json: string): void };

/** Hand the next 7 days to the Android home screen widgets. Does nothing elsewhere. */
export function updateWidget(events: EventRow[], tasks: Task[]) {
  const bridge = (window as unknown as { SpindwinWidget?: Bridge }).SpindwinWidget;
  if (!bridge) return;
  const now = new Date();
  const from = startOfDay(now);
  const end = endOfDay(now);
  const top = tasks.filter((t) => !t.parent_id);
  const today = top.filter((t) => t.status === 'done'
    ? !!t.completed_at && isSameDay(new Date(t.completed_at), now)
    : t.status === 'doing' || (!!t.due_at && new Date(t.due_at) <= end));
  bridge.update(JSON.stringify({
    events: occurrences(events, from, addDays(from, 7)).slice(0, 80).map((o) => ({ t: o.event.title, s: o.start.getTime(), e: o.end.getTime(), all: o.event.all_day })),
    tasks: top.filter((t) => t.status !== 'done' && (t.due_at || t.status === 'doing'))
      .sort((a, b) => a.priority - b.priority)
      .map((t) => ({ t: t.title, d: t.due_at ? new Date(t.due_at).getTime() : 0, p: t.priority })),
    done: today.filter((t) => t.status === 'done').length,
    total: today.length,
    day: from.getTime(),
  }));
}
