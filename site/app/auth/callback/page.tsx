'use client';
import { useEffect, useState } from 'react';
import { Mark } from '@/components/Mark';

/** Supabase sends the browser here after Google sign-in; we hand the code to the desktop app. */
export default function AuthCallback() {
  const [target, setTarget] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const q = new URLSearchParams(location.search);
    const h = new URLSearchParams(location.hash.slice(1));
    const err = q.get('error_description') || h.get('error_description');
    const fwd = new URLSearchParams();
    for (const k of ['code', 'error', 'error_description']) {
      const v = q.get(k) || h.get(k);
      if (v) fwd.set(k, v);
    }
    const url = `spindwin://auth/callback?${fwd.toString()}`;
    setTarget(url);
    if (err) setError(err);
    location.href = url;
  }, []);

  return (
    <main className="cb">
      <div className="cb-card">
        <Mark size={48} />
        {error ? (
          <>
            <h1>Sign-in didn’t go through</h1>
            <p>{error}. Head back to Spindwin and try again.</p>
          </>
        ) : (
          <>
            <h1>You’re signed in.</h1>
            <p>Head back to Spindwin. If it didn’t open by itself, use the button below.</p>
          </>
        )}
        {target && <a className="btn btn-ink btn-lg" href={target}>Open Spindwin</a>}
        <p className="cb-note">You can close this tab afterwards.</p>
      </div>
    </main>
  );
}
