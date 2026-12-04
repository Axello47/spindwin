import { addDays, format, isSameDay, startOfDay } from 'date-fns';
import type { Kind } from './types';

export interface Parsed {
  title: string;
  /** 'event' when a time was given, otherwise a task for that day. */
  type: 'event' | 'task';
  kind: Kind;
  day: Date;
  start: Date | null;
  end: Date | null;
  minutes: number | null;
  chips: string[];
}

const WEEKDAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const WD_RE = /\b(?:on\s+|next\s+)?(sun|mon|tue|tues|wed|thu|thur|thurs|fri|sat)(?:day|sday|nesday|rsday|urday)?\b/i;

function to24(h: number, ampm: string | undefined, assumeAfternoon: boolean): number {
  if (ampm) {
    const pm = ampm.toLowerCase() === 'pm';
    if (h === 12) return pm ? 12 : 0;
    return pm ? h + 12 : h;
  }
  if (assumeAfternoon && h >= 1 && h <= 7) return h + 12;
  return h;
}

export function parseQuick(input: string, now = new Date()): Parsed {
  let s = ` ${input.trim()} `;
  const today = startOfDay(now);
  let day: Date | null = null;
  let explicitDay = false;
  let sh: number | null = null, sm = 0, eh: number | null = null, em = 0;
  let minutes: number | null = null;
  const cut = (re: RegExp | string) => { s = s.replace(re, ' '); };

  // Day words
  if (/\btomorrow\b|\btmrw\b|\btmr\b/i.test(s)) { day = addDays(today, 1); explicitDay = true; cut(/\b(tomorrow|tmrw|tmr)\b/i); }
  else if (/\btonight\b/i.test(s)) { day = today; explicitDay = true; cut(/\btonight\b/i); sh = 19; }
  else if (/\btoday\b/i.test(s)) { day = today; explicitDay = true; cut(/\btoday\b/i); }
  else {
    const m = s.match(WD_RE);
    if (m) {
      const idx = WEEKDAYS.findIndex((w) => w.startsWith(m[1].toLowerCase().slice(0, 3)));
      if (idx >= 0) {
        let diff = (idx - today.getDay() + 7) % 7;
        if (diff === 0) diff = 7;
        day = addDays(today, diff);
        explicitDay = true;
        cut(WD_RE);
      }
    }
  }

  // Time range: "2-4pm", "from 14:00 to 16:30", "9am-11"
  const range = s.match(/\b(?:from\s+)?(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\s*(?:-|–|to|until|till)\s*(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\b/i);
  if (range) {
    const endAmpm = range[6];
    const startAmpm = range[3] ?? (endAmpm && Number(range[1]) <= Number(range[4]) ? endAmpm : undefined);
    sh = to24(Number(range[1]), startAmpm, !range[2] && !startAmpm);
    sm = Number(range[2] ?? 0);
    eh = to24(Number(range[4]), endAmpm, !range[5] && !endAmpm);
    em = Number(range[5] ?? 0);
    if (eh < sh) eh += 12;
    cut(range[0]);
  } else {
    const at = s.match(/\bat\s+(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\b/i) ?? s.match(/\b(\d{1,2}):(\d{2})\s*(am|pm)?\b/i) ?? s.match(/\b(\d{1,2})\s*(am|pm)\b/i);
    if (at) {
      const hasColon = at[0].includes(':');
      const ampm = hasColon ? at[3] : at[2] && /am|pm/i.test(at[2]) ? at[2] : at[3];
      const mins = hasColon ? Number(at[2]) : 0;
      sh = to24(Number(at[1]), ampm, !hasColon && !ampm);
      sm = mins;
      cut(at[0]);
    }
  }

  // Duration: "2h", "1.5 hours", "90 min", "1h 30m"
  const dur = s.match(/\b(?:for\s+)?(\d+(?:\.\d+)?)\s*(h|hr|hrs|hour|hours)\b(?:\s*(\d+)\s*(m|min|mins|minutes)\b)?/i);
  if (dur) {
    minutes = Math.round(Number(dur[1]) * 60 + Number(dur[3] ?? 0));
    cut(dur[0]);
  } else {
    const dm = s.match(/\b(?:for\s+)?(\d+)\s*(m|min|mins|minutes)\b/i);
    if (dm) { minutes = Number(dm[1]); cut(dm[0]); }
  }

  // Kind
  let kind: Kind = 'event';
  if (/\b(shift|work shift|on shift)\b/i.test(s)) kind = 'shift';
  else if (/\b(study|studying|revise|revision|homework|assignment|exam|lecture|class|read|reading|essay|lab)\b/i.test(s)) kind = 'study';

  let title = s.replace(/\s+/g, ' ').trim().replace(/\b(at|for|on|from|by)$/i, '').trim();
  if (!title) title = kind === 'shift' ? 'Shift' : kind === 'study' ? 'Study' : 'Untitled';
  title = title.charAt(0).toUpperCase() + title.slice(1);

  const base = day ?? today;
  let start: Date | null = null;
  let end: Date | null = null;
  if (sh !== null) {
    start = new Date(base);
    start.setHours(sh, sm, 0, 0);
    if (!explicitDay && start < now) start = addDays(start, 1);
    if (eh !== null) {
      end = new Date(start);
      end.setHours(eh, em, 0, 0);
      if (end <= start) end = new Date(start.getTime() + 60 * 60_000);
      minutes = Math.round((end.getTime() - start.getTime()) / 60_000);
    } else {
      end = new Date(start.getTime() + (minutes ?? 60) * 60_000);
      minutes = minutes ?? 60;
    }
  }

  const finalDay = start ? startOfDay(start) : base;
  const dayLabel = isSameDay(finalDay, today) ? 'Today' : isSameDay(finalDay, addDays(today, 1)) ? 'Tomorrow' : format(finalDay, 'EEE d MMM');
  const chips: string[] = [];
  chips.push(start ? (kind === 'study' ? 'Study block' : kind === 'shift' ? 'Shift' : 'Event') : 'Task');
  chips.push(start && end ? `${dayLabel} ${format(start, 'HH:mm')}–${format(end, 'HH:mm')}` : dayLabel);
  if (minutes) chips.push(minutes >= 60 ? `${Math.floor(minutes / 60)}h${minutes % 60 ? ` ${minutes % 60}m` : ''}` : `${minutes}m`);

  return { title, type: start ? 'event' : 'task', kind: start ? kind : 'task', day: finalDay, start, end, minutes, chips };
}
