import type { RealtimeChannel } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import type { Profile, Table } from '../lib/types';
import { TABLES, useData, type RowOf } from './data';

const TS_FIELDS = ['created_at', 'updated_at', 'deleted_at', 'starts_at', 'ends_at', 'due_at', 'completed_at', 'started_at', 'ended_at'];
const PROFILE_FIELDS = ['username', 'display_name', 'avatar_url', 'timezone', 'nudges_enabled', 'nudge_morning', 'nudge_evening', 'week_starts_on', 'accepted_terms_at'] as const;

let uid: string | null = null;
let channel: RealtimeChannel | null = null;
let flushTimer: number | undefined;
let pullInterval: number | undefined;
let flushing = false;
let unsub: (() => void) | null = null;

export type SyncStatus = 'idle' | 'syncing' | 'offline' | 'error';
let status: SyncStatus = 'idle';
const listeners = new Set<(s: SyncStatus) => void>();
const setStatus = (s: SyncStatus) => { status = s; listeners.forEach((l) => l(s)); };
export const onSyncStatus = (l: (s: SyncStatus) => void) => { listeners.add(l); l(status); return () => listeners.delete(l); };

function normalize<T extends Table>(table: T, raw: Record<string, unknown>): RowOf[T] {
  const r: Record<string, unknown> = { ...raw };
  for (const f of TS_FIELDS) if (typeof r[f] === 'string') r[f] = new Date(r[f] as string).toISOString();
  if (table === 'subscriptions') r.price = Number(r.price ?? 0);
  return r as unknown as RowOf[T];
}

export function startSync(userId: string) {
  stopSync();
  uid = userId;
  void pullAll().then(() => flush());
  subscribeRealtime(userId);
  pullInterval = window.setInterval(() => void pullAll(), 5 * 60_000);
  window.addEventListener('focus', onFocus);
  window.addEventListener('online', onOnline);
  window.addEventListener('offline', onOffline);
  unsub = useData.subscribe((s, prev) => {
    if (s.queue !== prev.queue || s.profileDirty !== prev.profileDirty) scheduleFlush();
  });
}

export function stopSync() {
  uid = null;
  if (channel) void supabase.removeChannel(channel);
  channel = null;
  window.clearInterval(pullInterval);
  window.clearTimeout(flushTimer);
  window.removeEventListener('focus', onFocus);
  window.removeEventListener('online', onOnline);
  window.removeEventListener('offline', onOffline);
  unsub?.();
  unsub = null;
  setStatus('idle');
}

const onFocus = () => void pullAll();
const onOnline = () => { setStatus('idle'); void flush(); };
const onOffline = () => setStatus('offline');

function scheduleFlush(delay = 700) {
  window.clearTimeout(flushTimer);
  flushTimer = window.setTimeout(() => void flush(), delay);
}

export async function flush(): Promise<void> {
  const me = uid;
  if (!me || flushing || !navigator.onLine) return;
  const st = useData.getState();
  if (st.owner !== me) return;
  const snapshot = { ...st.queue };
  const dirty = st.profileDirty;
  if (!Object.keys(snapshot).length && !dirty) return;
  flushing = true;
  setStatus('syncing');
  let failed = false;
  try {
    for (const table of TABLES) {
      const entries = Object.entries(snapshot).filter(([k]) => k.startsWith(`${table}:`));
      if (!entries.length) continue;
      const rows = entries
        .map(([k]) => useData.getState()[table][k.slice(table.length + 1)])
        .filter(Boolean)
        .map((r) => ({ ...r, user_id: me }));
      const { error } = await supabase.from(table).upsert(rows as never, { onConflict: 'id' });
      if (!error) {
        useData.getState().ack(Object.fromEntries(entries));
        continue;
      }
      // One bad row must not block the queue forever: retry one by one.
      for (const [k, v] of entries) {
        const row = useData.getState()[table][k.slice(table.length + 1)];
        if (!row) { useData.getState().ack({ [k]: v }); continue; }
        const res = await supabase.from(table).upsert({ ...row, user_id: me } as never, { onConflict: 'id' });
        if (!res.error) useData.getState().ack({ [k]: v });
        else if (res.error.code && /^(22|23|42)/.test(res.error.code)) {
          console.warn('[sync] dropping invalid row', table, row.id, res.error.message);
          useData.getState().ack({ [k]: v });
        } else failed = true;
      }
    }
    if (dirty) {
      const p = useData.getState().profile;
      if (p) {
        const patch = Object.fromEntries(PROFILE_FIELDS.map((f) => [f, p[f]]));
        const { error } = await supabase.from('profiles').update(patch).eq('id', me);
        if (!error) useData.getState().ackProfile(dirty);
        else if (error.code === '23505') {
          useData.getState().ackProfile(dirty);
          window.dispatchEvent(new CustomEvent('spindwin:username-taken'));
        } else failed = true;
      }
    }
  } catch (e) {
    console.warn('[sync] flush failed', e);
    failed = true;
  } finally {
    flushing = false;
    setStatus(failed ? (navigator.onLine ? 'error' : 'offline') : 'idle');
    if (failed) scheduleFlush(15_000);
    else if (Object.keys(useData.getState().queue).length) scheduleFlush(300);
  }
}

export async function pullAll(): Promise<void> {
  const me = uid;
  if (!me || !navigator.onLine) return;
  try {
    for (const table of TABLES) {
      const since = useData.getState().lastPulled[table];
      let q = supabase.from(table).select('*').order('updated_at', { ascending: true }).limit(2000);
      if (since) q = q.gt('updated_at', since);
      const { data, error } = await q;
      if (error || !data || uid !== me) continue;
      for (const raw of data) useData.getState().merge(table, normalize(table, raw));
      if (data.length) useData.getState().setLastPulled(table, data[data.length - 1].updated_at as string);
    }
    const { data: prof } = await supabase.from('profiles').select('*').eq('id', me).maybeSingle();
    if (prof && uid === me && !useData.getState().profileDirty) useData.getState().setProfile(prof as Profile);
  } catch (e) {
    console.warn('[sync] pull failed', e);
  }
}

function subscribeRealtime(userId: string) {
  const ch = supabase.channel(`sync-${userId}`);
  for (const table of TABLES) {
    ch.on('postgres_changes', { event: '*', schema: 'public', table, filter: `user_id=eq.${userId}` }, (p) => {
      const row = p.new as Record<string, unknown> | undefined;
      if (row && row.id) useData.getState().merge(table, normalize(table, row));
    });
  }
  ch.on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'profiles', filter: `id=eq.${userId}` }, (p) => {
    if (!useData.getState().profileDirty) useData.getState().setProfile(p.new as Profile);
  });
  ch.subscribe();
  channel = ch;
}
