import { ArrowLeft, Eye, EyeOff, Mail } from 'lucide-react';
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Button, Field, Mark } from '../components/ui';
import {
  friendlyAuthError, resendSignupCode, sendPasswordReset, setNewPassword, signInWithEmail, signInWithGoogle,
  signUpWithEmail, usernameAvailable, verifyEmailCode, verifyResetCode,
} from '../lib/auth';
import { enterView } from '../lib/motion';
import { SITE_URL, openExternal } from '../lib/platform';
import { useSession } from '../store/session';

type Step = 'welcome' | 'signin' | 'signup' | 'verify' | 'forgot' | 'reset-code' | 'new-password';

function GoogleG() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

function PasswordInput({ id, value, onChange, autoComplete, invalid }: { id: string; value: string; onChange: (v: string) => void; autoComplete: string; invalid?: boolean }) {
  const [show, setShow] = useState(false);
  return (
    <div style={{ position: 'relative' }}>
      <input id={id} className="input" type={show ? 'text' : 'password'} value={value} onChange={(e) => onChange(e.target.value)} autoComplete={autoComplete} aria-invalid={invalid || undefined} style={{ paddingRight: 48 }} />
      <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'} style={{ position: 'absolute', right: 6, top: 6, width: 32, height: 32, display: 'grid', placeItems: 'center', color: 'var(--ink-3)', borderRadius: 8 }}>
        {show ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </div>
  );
}

function strength(pw: string): { score: number; label: string } {
  let s = 0;
  if (pw.length >= 8) s++;
  if (pw.length >= 12) s++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) s++;
  if (/\d/.test(pw) || /[^A-Za-z0-9]/.test(pw)) s++;
  return { score: s, label: ['Too short', 'Weak', 'Okay', 'Good', 'Strong'][s] };
}

function CodeInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const digits = Array.from({ length: 6 }, (_, i) => value[i] ?? '');
  const setAt = (i: number, d: string) => {
    const next = (value.slice(0, i) + d + value.slice(i + 1)).replace(/\D/g, '').slice(0, 6);
    onChange(next);
  };
  return (
    <div className="code" role="group" aria-label="6-digit code">
      {digits.map((d, i) => (
        <input
          key={i}
          ref={(el) => { refs.current[i] = el; }}
          className="code-box tnum"
          inputMode="numeric"
          autoComplete={i === 0 ? 'one-time-code' : 'off'}
          maxLength={1}
          value={d}
          aria-label={`Digit ${i + 1}`}
          onChange={(e) => {
            const v = e.target.value.replace(/\D/g, '');
            if (v.length > 1) { onChange(v.slice(0, 6)); refs.current[Math.min(5, v.length)]?.focus(); return; }
            setAt(i, v);
            if (v && i < 5) refs.current[i + 1]?.focus();
          }}
          onKeyDown={(e) => { if (e.key === 'Backspace' && !d && i > 0) refs.current[i - 1]?.focus(); }}
          onPaste={(e) => { const t = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6); if (t) { e.preventDefault(); onChange(t); refs.current[Math.min(5, t.length - 1)]?.focus(); } }}
        />
      ))}
    </div>
  );
}

function Shell({ children, onBack }: { children: ReactNode; onBack?: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => { enterView(ref.current); }, [children]);
  return (
    <div className="auth">
      <aside className="auth-brand">
        <div className="auth-brand-top"><Mark size={40} squircle={false} /><span className="word">spindwin</span><span className="beta-tag on-hero">Beta</span></div>
        <div className="auth-pitch">
          <h1>Settle your day before it settles you.</h1>
          <ul>
            <li><b>08:30</b> "Hey, what do you wanna settle for today?"</li>
            <li><b>Plan</b> tasks fitted around your classes and shifts</li>
            <li><b>Time</b> every study block, honestly</li>
            <li><b>Renewals</b> flagged before Netflix charges you</li>
          </ul>
        </div>
        <p className="auth-foot">Free. Your plans sync privately with your account.</p>
      </aside>
      <main className="auth-main" ref={ref}>
        <div className="auth-card">
          {onBack && <button type="button" className="auth-back" onClick={onBack}><ArrowLeft size={16} /> Back</button>}
          <div className="auth-mobile-mark"><Mark size={44} /></div>
          {children}
        </div>
      </main>
    </div>
  );
}

export default function Auth() {
  const continueAsGuest = useSession((s) => s.continueAsGuest);
  const [step, setStep] = useState<Step>('welcome');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [agree, setAgree] = useState(false);
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [uState, setUState] = useState<'idle' | 'checking' | 'ok' | 'taken' | 'invalid'>('idle');
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => { setError(null); setInfo(null); }, [step]);
  useEffect(() => {
    if (cooldown <= 0) return;
    const t = window.setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => window.clearTimeout(t);
  }, [cooldown]);
  useEffect(() => {
    const u = username.trim();
    if (!u) { setUState('idle'); return; }
    if (!/^[a-z0-9_]{3,20}$/.test(u)) { setUState('invalid'); return; }
    setUState('checking');
    const t = window.setTimeout(() => usernameAvailable(u).then((ok) => setUState(ok ? 'ok' : 'taken')).catch(() => setUState('idle')), 400);
    return () => window.clearTimeout(t);
  }, [username]);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true); setError(null);
    try { await fn(); } catch (e) { setError(friendlyAuthError(e)); } finally { setBusy(false); }
  };
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const pw = strength(password);

  if (step === 'welcome') {
    return (
      <Shell>
        <h2 className="auth-title" data-enter>Welcome to Spindwin</h2>
        <p className="auth-sub" data-enter>Plan the day, time the work, and never get surprised by a renewal.</p>
        <div className="auth-actions" data-enter>
          <Button variant="secondary" size="lg" block icon={<GoogleG />} loading={busy} onClick={() => run(signInWithGoogle)}>Continue with Google</Button>
          <Button size="lg" block icon={<Mail />} onClick={() => setStep('signup')}>Create an account</Button>
          <Button variant="ghost" block onClick={() => setStep('signin')}>I already have an account</Button>
        </div>
        {error && <p className="auth-error" role="alert">{error}</p>}
        <div className="auth-or" data-enter><span>or</span></div>
        <button type="button" className="auth-guest" data-enter onClick={continueAsGuest}>Continue without an account <span className="muted">(stays on this device)</span></button>
      </Shell>
    );
  }

  if (step === 'signin') {
    return (
      <Shell onBack={() => setStep('welcome')}>
        <h2 className="auth-title" data-enter>Sign in</h2>
        <form className="stack" data-enter onSubmit={(e) => { e.preventDefault(); void run(() => signInWithEmail(email, password)); }}>
          <Field label="Email" htmlFor="si-email"><input id="si-email" className="input" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
          <Field label="Password" htmlFor="si-pw"><PasswordInput id="si-pw" value={password} onChange={setPassword} autoComplete="current-password" /></Field>
          {error && <p className="auth-error" role="alert">{error}</p>}
          <Button type="submit" size="lg" block loading={busy} disabled={!emailOk || !password}>Sign in</Button>
          <Button variant="ghost" block onClick={() => setStep('forgot')}>Forgot your password?</Button>
        </form>
        <div className="auth-or"><span>or</span></div>
        <Button variant="secondary" size="lg" block icon={<GoogleG />} onClick={() => run(signInWithGoogle)}>Continue with Google</Button>
      </Shell>
    );
  }

  if (step === 'signup') {
    const canSubmit = emailOk && password.length >= 8 && name.trim() && uState === 'ok' && agree;
    return (
      <Shell onBack={() => setStep('welcome')}>
        <h2 className="auth-title" data-enter>Create your account</h2>
        <form className="stack" data-enter onSubmit={(e) => {
          e.preventDefault();
          void run(async () => {
            const { needsCode } = await signUpWithEmail({ email, password, username, name });
            if (needsCode) { setStep('verify'); setCooldown(60); }
          });
        }}>
          <Field label="Your name" htmlFor="su-name"><input id="su-name" className="input" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} /></Field>
          <Field
            label="Username"
            htmlFor="su-user"
            error={uState === 'taken' ? 'That one is taken. Try another.' : uState === 'invalid' ? 'Use 3–20 lowercase letters, numbers or _.' : null}
            hint={uState === 'ok' ? 'Available' : uState === 'checking' ? 'Checking…' : 'How friends find you later. Lowercase.'}
          >
            <input id="su-user" className="input" autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/\s/g, ''))} maxLength={20} aria-invalid={uState === 'taken' || uState === 'invalid'} />
          </Field>
          <Field label="Email" htmlFor="su-email"><input id="su-email" className="input" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
          <Field label="Password" htmlFor="su-pw" hint={password ? `${pw.label}. Use 8 or more characters.` : 'At least 8 characters.'}>
            <PasswordInput id="su-pw" value={password} onChange={setPassword} autoComplete="new-password" />
          </Field>
          {password && <div className="pw-meter" aria-hidden="true">{[0, 1, 2, 3].map((i) => <span key={i} data-on={i < pw.score} />)}</div>}
          <label className="auth-terms">
            <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
            <span>I agree to the <button type="button" onClick={() => void openExternal(`${SITE_URL}/terms`)}>Terms</button> and the <button type="button" onClick={() => void openExternal(`${SITE_URL}/privacy`)}>Privacy Policy</button>.</span>
          </label>
          {error && <p className="auth-error" role="alert">{error}</p>}
          <Button type="submit" size="lg" block loading={busy} disabled={!canSubmit}>Create account</Button>
        </form>
      </Shell>
    );
  }

  if (step === 'verify') {
    return (
      <Shell onBack={() => setStep('signup')}>
        <h2 className="auth-title" data-enter>Check your email</h2>
        <p className="auth-sub" data-enter>We sent a 6-digit code to <b>{email}</b>. Enter it to confirm your account.</p>
        <form className="stack" data-enter onSubmit={(e) => { e.preventDefault(); void run(() => verifyEmailCode(email, code)); }}>
          <CodeInput value={code} onChange={setCode} />
          {error && <p className="auth-error" role="alert">{error}</p>}
          {info && <p className="auth-info">{info}</p>}
          <Button type="submit" size="lg" block loading={busy} disabled={code.length !== 6}>Confirm</Button>
          <Button variant="ghost" block disabled={cooldown > 0} onClick={() => run(async () => { await resendSignupCode(email); setInfo('New code sent.'); setCooldown(60); })}>
            {cooldown > 0 ? `Resend code in ${cooldown}s` : 'Resend code'}
          </Button>
        </form>
      </Shell>
    );
  }

  if (step === 'forgot') {
    return (
      <Shell onBack={() => setStep('signin')}>
        <h2 className="auth-title" data-enter>Reset your password</h2>
        <p className="auth-sub" data-enter>We'll email you a 6-digit code.</p>
        <form className="stack" data-enter onSubmit={(e) => { e.preventDefault(); void run(async () => { await sendPasswordReset(email); setStep('reset-code'); setCooldown(60); }); }}>
          <Field label="Email" htmlFor="fp-email"><input id="fp-email" className="input" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
          {error && <p className="auth-error" role="alert">{error}</p>}
          <Button type="submit" size="lg" block loading={busy} disabled={!emailOk}>Send code</Button>
        </form>
      </Shell>
    );
  }

  if (step === 'reset-code') {
    return (
      <Shell onBack={() => setStep('forgot')}>
        <h2 className="auth-title" data-enter>Enter the code</h2>
        <p className="auth-sub" data-enter>Sent to <b>{email}</b>.</p>
        <form className="stack" data-enter onSubmit={(e) => { e.preventDefault(); void run(async () => { await verifyResetCode(email, code); setStep('new-password'); }); }}>
          <CodeInput value={code} onChange={setCode} />
          {error && <p className="auth-error" role="alert">{error}</p>}
          <Button type="submit" size="lg" block loading={busy} disabled={code.length !== 6}>Continue</Button>
          <Button variant="ghost" block disabled={cooldown > 0} onClick={() => run(async () => { await sendPasswordReset(email); setCooldown(60); })}>
            {cooldown > 0 ? `Resend code in ${cooldown}s` : 'Resend code'}
          </Button>
        </form>
      </Shell>
    );
  }

  return (
    <Shell>
      <h2 className="auth-title" data-enter>Choose a new password</h2>
      <form className="stack" data-enter onSubmit={(e) => { e.preventDefault(); void run(() => setNewPassword(password)); }}>
        <Field label="New password" htmlFor="np-pw" hint={password ? `${pw.label}. Use 8 or more characters.` : 'At least 8 characters.'}>
          <PasswordInput id="np-pw" value={password} onChange={setPassword} autoComplete="new-password" />
        </Field>
        {error && <p className="auth-error" role="alert">{error}</p>}
        <Button type="submit" size="lg" block loading={busy} disabled={password.length < 8}>Save and continue</Button>
      </form>
    </Shell>
  );
}
