import { addDays, differenceInCalendarDays, format, isSameDay, startOfDay } from 'date-fns';
import { occurrences } from './recurrence';
import { DAY, MIN, atTime, fmtMoney, fmtRange, nextRenewal, parseYmd } from './time';
import type { EventRow, Profile, Subscription, Task } from './types';

export interface ReminderItem { id: string; title: string; body: string; at: number }

const MORNING_TITLES = [
  'Hey, what do you wanna settle for today?',
  'Morning. Pick three things to settle.',
  "Your day's a blank page. What goes first?",
  'Two minutes now saves the afternoon.',
  'What would make today feel done?',
];

const EVENING_TITLES = ["How'd today go?", 'Wrapping up?', 'Before you switch off'];

const END_BODY: Record<string, string> = {
  study: 'Nice work. Take a short break before the next block.',
  shift: 'Shift done. Your hours are on the Time page.',
  task: 'Time is up for this block. Wrap up or push it.',
  personal: 'Time is up.',
};

const kindLead: Record<string, string> = { study: 'Study block', shift: 'Shift', task: 'Focus block', personal: 'Reminder', event: 'Coming up' };

export function computeReminders(input: {
  events: EventRow[];
  tasks: Task[];
  subs: Subscription[];
  profile: Profile | null;
  now?: Date;
  horizonDays?: number;
}): ReminderItem[] {
  const now = input.now ?? new Date();
  const horizon = new Date(now.getTime() + (input.horizonDays ?? 7) * DAY);
  const out: ReminderItem[] = [];
  const add = (r: ReminderItem) => { if (r.at > now.getTime() && r.at <= horizon.getTime()) out.push(r); };

  // Events
  const occ = occurrences(input.events, now, new Date(horizon.getTime() + DAY));
  for (const o of occ) {
    const m = o.event.remind_minutes;
    if (m === null || m === undefined || o.event.all_day) continue;
    const lead = kindLead[o.event.kind] ?? 'Coming up';
    add({
      id: `ev:${o.key}`,
      at: o.start.getTime() - m * MIN,
      title: m === 0 ? `${o.event.title} starts now` : `${lead} in ${m < 60 ? `${m} min` : `${Math.round(m / 60)}h`}: ${o.event.title}`,
      body: [fmtRange(o.start, o.end), o.event.location].filter(Boolean).join(' · '),
    });
  }
  // Event ends: the alarm that says a block is over (rings in the app, pops up on the OS).
  for (const o of occ) {
    if (o.event.all_day || o.end.getTime() - o.start.getTime() < 10 * MIN) continue;
    add({ id: `end:${o.key}`, at: o.end.getTime(), title: `${o.event.title} just ended`, body: END_BODY[o.event.kind] ?? 'On to the next thing.' });
  }

  // Tasks with a due time
  for (const t of input.tasks) {
    if (t.deleted_at || t.status === 'done' || !t.due_at || t.parent_id) continue;
    const due = new Date(t.due_at);
    if (due.getHours() === 23 && due.getMinutes() === 59) continue; // date-only task: the morning check-in covers it
    add({ id: `task:${t.id}:${t.due_at}`, at: due.getTime() - 30 * MIN, title: `Due in 30 min: ${t.title}`, body: 'Finish it, push it, or split it into smaller steps.' });
  }

  // One extra nudge at 17:00 for High-priority tasks due that day and still open.
  const high = new Map<string, Task[]>();
  for (const t of input.tasks) {
    if (t.deleted_at || t.status === 'done' || t.priority !== 1 || !t.due_at || t.parent_id) continue;
    const day = format(new Date(t.due_at), 'yyyy-MM-dd');
    high.set(day, [...(high.get(day) ?? []), t]);
  }
  for (const [day, list] of high) {
    add({
      id: `high:${day}`,
      at: atTime(parseYmd(day), '17:00').getTime(),
      title: list.length === 1 ? `Still open: ${list[0].title}` : `${list.length} high-priority tasks still open`,
      body: list.length === 1 ? 'High priority and due today.' : `Due today: ${list.map((t) => t.title).join(', ')}`,
    });
  }

  // Subscriptions
  for (const s of input.subs) {
    if (s.deleted_at || s.status === 'cancelled' || s.status === 'paused') continue;
    const renew = nextRenewal(s.next_renewal, s.cycle, s.auto_renew, now);
    const remindDay = addDays(renew, -Math.max(0, s.remind_days));
    const n = differenceInCalendarDays(renew, remindDay);
    const when = n === 0 ? 'today' : n === 1 ? 'tomorrow' : `in ${n} days`;
    add({
      id: `sub:${s.id}:${format(renew, 'yyyy-MM-dd')}`,
      at: atTime(remindDay, '09:00').getTime(),
      title: s.auto_renew ? `${s.name} renews ${when}` : `${s.name} ends ${when}`,
      body: s.auto_renew
        ? `${fmtMoney(s.price, s.currency)} on ${format(renew, 'EEE d MMM')}. Cancel before then if you don't need it.`
        : `Renew it before ${format(renew, 'd MMM')} if you still want it.`,
    });
    if (s.trial_ends) {
      const te = parseYmd(s.trial_ends);
      add({
        id: `trial:${s.id}:${s.trial_ends}`,
        at: atTime(addDays(te, -1), '09:00').getTime(),
        title: `Your ${s.name} trial ends tomorrow`,
        body: `After that you'll be charged ${fmtMoney(s.price, s.currency)}. Cancel today if you don't want it.`,
      });
    }
  }

  // Daily check-ins: the reason to come back even with nothing planned.
  const p = input.profile;
  const morning = p?.nudge_morning ?? '08:30';
  const evening = p?.nudge_evening ?? '20:30';
  const enabled = p?.nudges_enabled ?? true;
  for (let i = 0; i < (input.horizonDays ?? 7); i++) {
    const day = addDays(startOfDay(now), i);
    const dayIdx = Math.floor(day.getTime() / DAY);
    const dayEvents = occ.filter((o) => isSameDay(o.start, day));
    const dayTasks = input.tasks.filter((t) => !t.deleted_at && !t.parent_id && t.due_at && isSameDay(new Date(t.due_at), day));
    const total = dayEvents.length + dayTasks.length;
    if (enabled) {
      const first = dayEvents[0];
      add({
        id: `nudge-am:${format(day, 'yyyy-MM-dd')}`,
        at: atTime(day, morning).getTime(),
        title: MORNING_TITLES[dayIdx % MORNING_TITLES.length],
        body: total === 0
          ? 'Nothing planned yet. Open Spindwin and settle one thing.'
          : `${total} thing${total === 1 ? '' : 's'} today.${first ? ` First up: ${first.event.title} at ${format(first.start, 'HH:mm')}.` : ''}`,
      });
      const isToday = i === 0;
      const done = dayTasks.filter((t) => t.status === 'done').length;
      add({
        id: `nudge-pm:${format(day, 'yyyy-MM-dd')}`,
        at: atTime(day, evening).getTime(),
        title: EVENING_TITLES[dayIdx % EVENING_TITLES.length],
        body: isToday && dayTasks.length
          ? `${done} of ${dayTasks.length} settled. Plan tomorrow in a minute?`
          : 'Take a minute to set up tomorrow.',
      });
    }
  }
  if (!enabled) {
    const day = addDays(startOfDay(now), 3);
    add({ id: `comeback:${format(day, 'yyyy-MM-dd')}`, at: atTime(day, morning).getTime(), title: "Haven't seen your plans in a bit", body: "What's this week about? Settle one thing to start." });
  }

  return out.sort((a, b) => a.at - b.at);
}
