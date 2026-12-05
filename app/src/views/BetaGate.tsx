import { KeyRound, LogOut } from 'lucide-react';
import { useState } from 'react';
import { Button, Field } from '../components/ui';
import { redeemBetaCode, signOut } from '../lib/auth';
import { SITE_URL, openExternal } from '../lib/platform';
import { useSession } from '../store/session';
import { Shell } from './Auth';

const MESSAGES = {
  invalid: "That code doesn't exist. Check for typos.",
  expired: 'That code has expired. Ask for a fresh one in the Discord.',
  used_up: 'That code has been used up. Ask for a fresh one in the Discord.',
} as const;

/** Format as SPIN-XXXX-XXXX while typing. */
function formatCode(raw: string) {
  const s = raw.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (!s.startsWith('SPIN')) return s.slice(0, 12);
  const rest = s.slice(4, 12);
  return ['SPIN', rest.slice(0, 4), rest.slice(4, 8)].filter(Boolean).join('-');
}

export default function BetaGate() {
  const email = useSession((s) => s.session?.user.email);
  const checkBeta = useSession((s) => s.checkBeta);
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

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

  return (
    <Shell>
      <h2 className="auth-title" data-enter>Enter your beta code</h2>
      <p className="auth-sub" data-enter>
        Spindwin is in private beta. Signed in as <b>{email}</b>. You only need a code once per account.
      </p>
      <form className="stack" data-enter onSubmit={(e) => { e.preventDefault(); void submit(); }}>
        <Field label="Beta code" htmlFor="beta-code">
          <input
            id="beta-code"
            className="input tnum"
            placeholder="SPIN-XXXX-XXXX"
            autoComplete="off"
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
        <Button variant="ghost" block onClick={() => void openExternal(`${SITE_URL}/beta`)}>No code? Get one in our Discord</Button>
      </form>
      <button type="button" className="auth-back" data-enter onClick={() => void signOut()}><LogOut size={16} /> Use a different account</button>
    </Shell>
  );
}
