export type Kind = 'event' | 'study' | 'shift' | 'task' | 'personal';
export type EntryKind = 'task' | 'study' | 'shift' | 'focus';
export type Recurrence = 'daily' | 'weekdays' | 'weekly' | 'monthly';
export type Cycle = 'weekly' | 'monthly' | 'quarterly' | 'yearly';
export type SubStatus = 'active' | 'trial' | 'paused' | 'cancelled';
export type TaskStatus = 'todo' | 'doing' | 'done';

export interface Row {
  id: string;
  user_id: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface Task extends Row {
  parent_id: string | null;
  title: string;
  notes: string | null;
  status: TaskStatus;
  priority: 1 | 2 | 3;
  tag: string | null;
  due_at: string | null;
  estimate_minutes: number | null;
  position: number;
  completed_at: string | null;
}

export interface EventRow extends Row {
  title: string;
  notes: string | null;
  location: string | null;
  kind: Kind;
  starts_at: string;
  ends_at: string;
  all_day: boolean;
  recurrence: Recurrence | null;
  recurrence_until: string | null;
  /** Days (local yyyy-mm-dd) removed from a repeating event. */
  skip_dates?: string[] | null;
  remind_minutes: number | null;
  task_id: string | null;
}

export interface TimeEntry extends Row {
  kind: EntryKind;
  task_id: string | null;
  event_id: string | null;
  label: string | null;
  note: string | null;
  started_at: string;
  ended_at: string | null;
}

export interface Subscription extends Row {
  service_key: string | null;
  name: string;
  plan: string | null;
  price: number;
  currency: string;
  cycle: Cycle;
  next_renewal: string; // yyyy-mm-dd
  trial_ends: string | null; // yyyy-mm-dd
  auto_renew: boolean;
  remind_days: number;
  status: SubStatus;
  notes: string | null;
}

export interface Profile {
  id: string;
  username: string | null;
  display_name: string | null;
  avatar_url: string | null;
  timezone: string;
  nudges_enabled: boolean;
  nudge_morning: string; // HH:MM[:SS]
  nudge_evening: string;
  week_starts_on: number;
  accepted_terms_at: string | null;
  created_at?: string;
  updated_at?: string;
}

export type Table = 'tasks' | 'events' | 'time_entries' | 'subscriptions';

export interface Occurrence {
  event: EventRow;
  start: Date;
  end: Date;
  key: string;
}

export type View = 'today' | 'calendar' | 'tasks' | 'time' | 'subscriptions' | 'settings' | 'notifications';
