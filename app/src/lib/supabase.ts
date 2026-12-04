import { createClient } from '@supabase/supabase-js';

// The publishable key is public by design (row level security protects the data).
export const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL ?? 'https://iovznufvmnncxavgvsjr.supabase.co';
export const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? 'sb_publishable_mhsAxPTvxNOpDNCDzY55-g__eGDjpb6';

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: {
    flowType: 'pkce',
    detectSessionInUrl: false,
    persistSession: true,
    autoRefreshToken: true,
    storageKey: 'spindwin:auth',
  },
  realtime: { params: { eventsPerSecond: 5 } },
});
