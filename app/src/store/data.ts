import { create } from 'zustand';
import { sfx } from '../lib/sound';
import type { EntryKind, EventRow, Profile, Row, Subscription, Table, Task, TimeEntry } from '../lib/types';

export interface RowOf {
  tasks: Task;
  events: EventRow;
  time_entries: TimeEntry;
  subscriptions: Subscription;
}

type Maps = { [K in Table]: Record<string, RowOf[K]> };

export interface DataState extends Maps {
  owner: string | null; // user id, 'guest', or null before auth resolves
  profile: Profile | null;
  queue: Record<string, number>; // "table:id" -> version, rows waiting to be pushed
  profileDirty: number;
  lastPulled: Partial<Record<Table, string>>;
  activeEntryId: string | null;

  loadOwner(owner: string | null): void;
  /** Merge a row that came from the server (never queued). */
  merge<T extends Table>(table: T, row: RowOf[T]): void;
  /** Create or update locally and queue for sync. */
  save<T extends Table>(table: T, patch: Partial<RowOf[T]> & { id?: string }): RowOf[T];
  remove(table: Table, id: string): void;
  restore(table: Table, id: string): void;
  setProfile(p: Profile | null, opts?: { dirty?: boolean }): void;
  toggleTask(id: string): void;
  startTimer(o: { kind: EntryKind; taskId?: string | null; eventId?: string | null; label?: string | null }): TimeEntry;
  stopTimer(): void;
  ack(keys: Record<string, number>): void;
  ackProfile(version: number): void;
  setLastPulled(table: Table, at: string): void;
  adoptGuestData(uid: string): number;
}

const TABLES: Table[] = ['tasks', 'events', 'time_entries', 'subscriptions'];
const keyFor = (owner: string) => `spindwin:data:${owner}`;
const now = () => new Date().toISOString();
const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now().toString(16)}-${Math.random().toString(16).slice(2)}`);

function emptyMaps(): Maps {
  return { tasks: {}, events: {}, time_entries: {}, subscriptions: {} };
}

const DEFAULTS: { [K in Table]: Omit<RowOf[K], keyof Row> } = {
  tasks: { parent_id: null, title: 'Untitled', notes: null, status: 'todo', priority: 2, tag: null, due_at: null, estimate_minutes: null, position: 0, completed_at: null },
  events: { title: 'Untitled', notes: null, location: null, kind: 'event', starts_at: now(), ends_at: now(), all_day: false, recurrence: null, recurrence_until: null, remind_minutes: 10, task_id: null },
  time_entries: { kind: 'task', task_id: null, event_id: null, label: null, note: null, started_at: now(), ended_at: null },
  subscriptions: { service_key: null, name: 'Subscription', plan: null, price: 0, currency: 'USD', cycle: 'monthly', next_renewal: now().slice(0, 10), trial_ends: null, auto_renew: true, remind_days: 3, status: 'active', notes: null },
};

function readStored(owner: string) {
  try {
    const raw = localStorage.getItem(keyFor(owner));
    if (!raw) return null;
    return JSON.parse(raw) as Partial<DataState>;
  } catch {
    return null;
  }
}

export const useData = create<DataState>((set, get) => ({
  ...emptyMaps(),
  owner: null,
  profile: null,
  queue: {},
  profileDirty: 0,
  lastPulled: {},
  activeEntryId: null,

  loadOwner(owner) {
    if (get().owner === owner) return;
    if (!owner) {
      set({ ...emptyMaps(), owner: null, profile: null, queue: {}, lastPulled: {}, activeEntryId: null, profileDirty: 0 });
      return;
    }
    const s = readStored(owner);
    set({
      ...emptyMaps(),
      ...(s ? { tasks: s.tasks ?? {}, events: s.events ?? {}, time_entries: s.time_entries ?? {}, subscriptions: s.subscriptions ?? {} } : {}),
      owner,
      profile: (s?.profile as Profile) ?? null,
      queue: s?.queue ?? {},
      profileDirty: s?.profileDirty ?? 0,
      lastPulled: s?.lastPulled ?? {},
      activeEntryId: s?.activeEntryId ?? null,
    });
  },

  merge(table, row) {
    const cur = get()[table][row.id] as Row | undefined;
    const pending = get().queue[`${table}:${row.id}`];
    if (cur && pending && cur.updated_at > row.updated_at) return; // our newer local edit wins
    if (cur && !pending && cur.updated_at > row.updated_at) return;
    set((s) => {
      const next: Partial<DataState> = { [table]: { ...s[table], [row.id]: row } } as Partial<DataState>;
      if (table === 'time_entries') {
        const e = row as TimeEntry;
        if (!e.ended_at && !e.deleted_at) next.activeEntryId = e.id;
        else if (s.activeEntryId === e.id) next.activeEntryId = null;
      }
      return next;
    });
  },

  save(table, patch) {
    const s = get();
    const id = patch.id ?? uuid();
    const existing = s[table][id];
    const t = now();
    const owner = s.owner && s.owner !== 'guest' ? s.owner : null;
    const row = {
      ...(existing ?? { ...DEFAULTS[table], id, user_id: owner, created_at: t, deleted_at: null }),
      ...patch,
      id,
      updated_at: t,
    } as RowOf[typeof table];
    if (table === 'tasks' && !existing && (patch as Partial<Task>).position === undefined) (row as Task).position = Date.now();
    const k = `${table}:${id}`;
    set((st) => ({ [table]: { ...st[table], [id]: row }, queue: { ...st.queue, [k]: (st.queue[k] ?? 0) + 1 } }) as Partial<DataState>);
    return row;
  },

  remove(table, id) {
    const s = get();
    if (!s[table][id]) return;
    s.save(table, { id, deleted_at: now() } as never);
    if (table === 'tasks') {
      for (const t of Object.values(get().tasks)) if (t.parent_id === id && !t.deleted_at) get().save('tasks', { id: t.id, deleted_at: now() });
    }
    if (table === 'time_entries' && s.activeEntryId === id) set({ activeEntryId: null });
  },

  restore(table, id) {
    const s = get();
    if (!s[table][id]) return;
    s.save(table, { id, deleted_at: null } as never);
    if (table === 'tasks') {
      for (const t of Object.values(get().tasks)) if (t.parent_id === id && t.deleted_at) get().save('tasks', { id: t.id, deleted_at: null });
    }
  },

  setProfile(p, opts) {
    set((s) => ({ profile: p, profileDirty: opts?.dirty ? s.profileDirty + 1 : s.profileDirty }));
  },

  toggleTask(id) {
    const t = get().tasks[id];
    if (!t) return;
    const done = t.status !== 'done';
    get().save('tasks', { id, status: done ? 'done' : 'todo', completed_at: done ? now() : null });
    if (done) sfx.done();
    const active = get().activeEntryId ? get().time_entries[get().activeEntryId!] : null;
    if (done && active && active.task_id === id) get().stopTimer();
  },

  startTimer({ kind, taskId = null, eventId = null, label = null }) {
    if (get().activeEntryId) get().stopTimer();
    const e = get().save('time_entries', { kind, task_id: taskId, event_id: eventId, label, started_at: now(), ended_at: null });
    if (taskId) {
      const t = get().tasks[taskId];
      if (t && t.status === 'todo') get().save('tasks', { id: taskId, status: 'doing' });
    }
    set({ activeEntryId: e.id });
    sfx.start();
    return e;
  },

  stopTimer() {
    const id = get().activeEntryId;
    if (!id) return;
    const e = get().time_entries[id];
    set({ activeEntryId: null });
    sfx.stop();
    if (!e) return;
    const end = new Date();
    const started = new Date(e.started_at);
    if (end.getTime() - started.getTime() < 5000) {
      get().remove('time_entries', id); // accidental tap, don't log it
      return;
    }
    get().save('time_entries', { id, ended_at: end.toISOString() });
  },

  ack(keys) {
    set((s) => {
      const q = { ...s.queue };
      for (const [k, v] of Object.entries(keys)) if (q[k] === v) delete q[k];
      return { queue: q };
    });
  },

  ackProfile(version) {
    set((s) => (s.profileDirty === version ? { profileDirty: 0 } : {}));
  },

  setLastPulled(table, at) {
    set((s) => ({ lastPulled: { ...s.lastPulled, [table]: at } }));
  },

  adoptGuestData(uid) {
    const g = readStored('guest');
    if (!g) return 0;
    let n = 0;
    for (const table of TABLES) {
      const rows = (g[table] ?? {}) as Record<string, Row>;
      for (const r of Object.values(rows)) {
        if (r.deleted_at) continue;
        get().save(table, { ...(r as unknown as Record<string, unknown>), user_id: uid } as never);
        n++;
      }
    }
    localStorage.removeItem(keyFor('guest'));
    return n;
  },
}));

// Persist per owner, throttled.
let timer: number | undefined;
useData.subscribe((s) => {
  if (!s.owner) return;
  window.clearTimeout(timer);
  const owner = s.owner;
  timer = window.setTimeout(() => {
    const st = useData.getState();
    if (st.owner !== owner) return;
    const { tasks, events, time_entries, subscriptions, profile, queue, lastPulled, activeEntryId, profileDirty } = st;
    try {
      localStorage.setItem(keyFor(owner), JSON.stringify({ tasks, events, time_entries, subscriptions, profile, queue, lastPulled, activeEntryId, profileDirty }));
    } catch {
      /* storage full: keep running in memory */
    }
  }, 300);
});

export function live<T extends Row>(map: Record<string, T>): T[] {
  return Object.values(map).filter((r) => !r.deleted_at);
}

export function useActiveEntry(): TimeEntry | null {
  return useData((s) => (s.activeEntryId ? s.time_entries[s.activeEntryId] ?? null : null));
}

export { TABLES };
