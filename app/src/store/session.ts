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
  continueAsGuest(): void;
}

export const useSession = create<SessionState>((set) => ({
  ready: false,
  session: null,
  guest: false,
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
  useSession.setState({ ready: true, session, guest: !session && guestFlag });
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
