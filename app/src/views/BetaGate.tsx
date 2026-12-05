import { KeyRound, LogOut, Mail } from 'lucide-react';
import { useState } from 'react';
import { Button, Field } from '../components/ui';
import { emailMeBetaCode, redeemBetaCode, signOut } from '../lib/auth';
import { DISCORD_URL, openExternal } from '../lib/platform';
import { useSession } from '../store/session';
import { Shell } from './Auth';

const MESSAGES = {
  invalid: "That code doesn't exist. Check for typos.",
  expired: 'That code has expired. Tap "Email me a beta code" for a fresh one.',
  used_up: 'That code has been used up. Tap "Email me a beta code" for a fresh one.',
  locked: 'Too many wrong codes. Wait an hour, or tap "Email me a beta code".',
} as const;

/** Format as SPIN-XXXX-XXXX while typing. */
function formatCode(raw: string) {
  const s = raw.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (!s.startsWith('SPIN')) return s.slice(0, 12);
  const rest = s.slice(4, 12);
  return ['SPIN', rest.slice(0, 4), rest.slice(4, 8)].filter(Boolean).join('-');
}

type Mailed = 'idle' | 'sending' | 'sent' | 'waitlisted';

export default function BetaGate() {
  const email = useSession((s) => s.session?.user.email);
  const checkBeta = useSession((s) => s.checkBeta);
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [mailed, setMailed] = useState<Mailed>('idle');

  const submit = async () => {
    setBusy(true); setError(null);
    try {
      const r = await redeemBetaCode(code);
      if (r === 'ok' || r === 'already') await checkBeta();
      else setError(MESSAGES[r]);
    } catch {
      setError("Couldn't reach Spindwin. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  const mailMe = async () => {
    if (!email) return;
    setMailed('sending'); setError(null);
    try {
      setMailed(await emailMeBetaCode(email));
    } catch (e) {
      setMailed('idle');
      setError(e instanceof Error && e.message !== 'Failed to fetch' ? e.message : "Couldn't reach Spindwin. Check your connection and try again.");
    }
  };

  const hint =
    mailed === 'sent' ? <>Sent. Check <b>{email}</b> (and Spam) for an email from Spindwin, then enter the code below.</>
    : mailed === 'waitlisted' ? <>Today's beta spots are full. You're on the list and we'll email <b>{email}</b> when one opens.</>
    : <>Spindwin is in private beta. Signed in as <b>{email}</b>. You only need a code once per account.</>;

  return (
    <Shell>
      <h2 className="auth-title" data-enter>Unlock the beta</h2>
      <p className="auth-sub" data-enter aria-live="polite">{hint}</p>
      <form className="stack" data-enter onSubmit={(e) => { e.preventDefault(); void submit(); }}>
        {mailed !== 'sent' && mailed !== 'waitlisted' && (
          <Button variant="secondary" size="lg" block icon={<Mail />} loading={mailed === 'sending'} onClick={() => void mailMe()}>
            Email me a beta code
          </Button>
        )}
        <Field label="Beta code" htmlFor="beta-code">
          <input
            id="beta-code"
            className="input tnum"
            placeholder="SPIN-XXXX-XXXX"
            autoComplete="one-time-code"
            autoCapitalize="characters"
            spellCheck={false}
            value={code}
            onChange={(e) => setCode(formatCode(e.target.value))}
            aria-invalid={!!error || undefined}
            style={{ letterSpacing: '0.08em', fontWeight: 600 }}
          />
        </Field>
        {error && <p className="auth-error" role="alert">{error}</p>}
        <Button type="submit" size="lg" block icon={<KeyRound />} loading={busy} disabled={code.replace(/-/g, '').length < 6}>Unlock Spindwin</Button>
        {mailed === 'sent' && <Button variant="ghost" block onClick={() => void mailMe()}>Didn't get it? Send again</Button>}
        {DISCORD_URL && <Button variant="ghost" block onClick={() => void openExternal(DISCORD_URL)}>Join our Discord</Button>}
      </form>
      <button type="button" className="auth-back" data-enter onClick={() => void signOut()}><LogOut size={16} /> Use a different account</button>
    </Shell>
  );
}
