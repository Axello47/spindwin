import type { Session } from '@supabase/supabase-js';
import { create } from 'zustand';
import { supabase } from '../lib/supabase';
import { useData } from './data';
import { startSync, stopSync } from './sync';
import { useUI } from './ui';

interface SessionState {
  ready: boolean;
  session: Session | null;
  guest: boolean;
  /** null = still checking; only meaningful with a session. */
  beta: boolean | null;
  continueAsGuest(): void;
  checkBeta(): Promise<void>;
}

export const useSession = create<SessionState>((set) => ({
  ready: false,
  session: null,
  guest: false,
  beta: null,
  async checkBeta() {
    const cacheKey = (uid: string) => `spindwin:beta:${uid}`;
    const uid = useSession.getState().session?.user.id;
    if (!uid) return;
    // Cached yes lets an approved account open offline.
    if (localStorage.getItem(cacheKey(uid)) === '1') set({ beta: true });
    const { data, error } = await supabase.rpc('has_beta_access');
    if (error) { if (useSession.getState().beta === null) set({ beta: false }); return; }
    if (data) localStorage.setItem(cacheKey(uid), '1'); else localStorage.removeItem(cacheKey(uid));
    set({ beta: Boolean(data) });
  },
  continueAsGuest() {
    localStorage.setItem('spindwin:guest', '1');
    set({ guest: true });
    useData.getState().loadOwner('guest');
  },
}));

function apply(session: Session | null) {
  const prevOwner = useData.getState().owner;
  const guestFlag = localStorage.getItem('spindwin:guest') === '1';
  const owner = session ? session.user.id : guestFlag ? 'guest' : null;
  const prevUid = useSession.getState().session?.user.id;
  useSession.setState({ ready: true, session, guest: !session && guestFlag });
  if (session && session.user.id !== prevUid) { useSession.setState({ beta: null }); void useSession.getState().checkBeta(); }
  if (!session) useSession.setState({ beta: null });
  if (owner === prevOwner) return;
  useData.getState().loadOwner(owner);
  if (session) {
    if (guestFlag) {
      const moved = useData.getState().adoptGuestData(session.user.id);
      localStorage.removeItem('spindwin:guest');
      if (moved) useUI.getState().toast(`Moved ${moved} local item${moved === 1 ? '' : 's'} into your account`, { icon: 'check' });
    }
    startSync(session.user.id);
  } else {
    stopSync();
  }
}

export async function initSession() {
  const { data } = await supabase.auth.getSession();
  apply(data.session);
  supabase.auth.onAuthStateChange((_event, session) => {
    // Never await Supabase calls inside this callback (supabase-js deadlock); defer instead.
    window.setTimeout(() => apply(session), 0);
  });
}
