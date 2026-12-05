'use client';
import { useEffect, useRef, useState } from 'react';

type State = { kind: 'idle' | 'busy' } | { kind: 'done'; email: string; waitlisted?: boolean } | { kind: 'error'; msg: string };

export function JoinBeta({ id = 'join' }: { id?: string }) {
  const [email, setEmail] = useState('');
  const [s, setS] = useState<State>({ kind: 'idle' });
  const doneRef = useRef<HTMLDivElement>(null);
  useEffect(() => { if (s.kind === 'done') doneRef.current?.focus(); }, [s.kind]);

  if (s.kind === 'done') {
    return (
      <div className="join-done" role="status" tabIndex={-1} ref={doneRef}>
        <b>{s.waitlisted ? 'You’re on the list.' : 'Check your inbox.'}</b>{' '}
        {s.waitlisted
          ? 'Today’s codes are gone. We’ll email you the moment more open up.'
          : <>We sent your beta code to <b>{s.email}</b>. Not there? Look in Spam or Promotions.</>}
      </div>
    );
  }

  return (
    <form
      className="join"
      onSubmit={async (e) => {
        e.preventDefault();
        setS({ kind: 'busy' });
        try {
          const r = await fetch('/api/join', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email }) });
          const j = await r.json().catch(() => ({}));
          if (!r.ok) setS({ kind: 'error', msg: j.error || 'Something went wrong. Try again.' });
          else setS({ kind: 'done', email, waitlisted: j.waitlisted });
        } catch {
          setS({ kind: 'error', msg: 'Couldn’t reach us. Check your connection.' });
        }
      }}
    >
      <label htmlFor={`${id}-email`} className="sr-only">Email</label>
      <input
        id={`${id}-email`} className="join-input" type="email" required autoComplete="email" inputMode="email"
        placeholder="you@gmail.com" value={email} onChange={(e) => setEmail(e.target.value)}
        aria-invalid={s.kind === 'error' || undefined} aria-describedby={s.kind === 'error' ? `${id}-err` : undefined}
      />
      <button className="btn btn-ink btn-lg" type="submit" disabled={s.kind === 'busy'}>{s.kind === 'busy' ? 'Sending…' : 'Get my beta code'}</button>
      {s.kind === 'error' && <p id={`${id}-err`} className="join-err" role="alert"><b>Error:</b> {s.msg}</p>}
    </form>
  );
}
