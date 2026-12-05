import { Bell, Check as CheckIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button, Field, Mark } from '../components/ui';
import { usernameAvailable } from '../lib/auth';
import { askNotifications } from '../lib/notify';
import { isDesktopTauri } from '../lib/platform';
import type { Profile } from '../lib/types';
import { useData } from '../store/data';
import { useSession } from '../store/session';

export const onboardedKey = (owner: string) => `spindwin:onboarded:${owner}`;

export default function Onboarding({ onDone }: { onDone: () => void }) {
  const session = useSession((s) => s.session);
  const profile = useData((s) => s.profile);
  const setProfile = useData((s) => s.setProfile);
  const needsUsername = !!session && !profile?.username;
  const [step, setStep] = useState(needsUsername ? 0 : 1);
  const [username, setUsername] = useState('');
  const [uState, setUState] = useState<'idle' | 'checking' | 'ok' | 'taken' | 'invalid'>('idle');
  const [morning, setMorning] = useState(profile?.nudge_morning?.slice(0, 5) ?? '08:30');
  const [notif, setNotif] = useState<'idle' | 'on' | 'off'>('idle');
  const [autostart, setAutostart] = useState(true);

  // Profile arrived from the server with a username already set: skip that step.
  useEffect(() => { if (step === 0 && profile?.username) setStep(1); }, [step, profile?.username]);

  useEffect(() => {
    const u = username.trim();
    if (!u) { setUState('idle'); return; }
    if (!/^[a-z0-9_]{3,20}$/.test(u)) { setUState('invalid'); return; }
    setUState('checking');
    const t = window.setTimeout(() => usernameAvailable(u).then((ok) => setUState(ok ? 'ok' : 'taken')).catch(() => setUState('idle')), 400);
    return () => window.clearTimeout(t);
  }, [username]);

  const base: Profile = profile ?? {
    id: session?.user.id ?? 'guest', username: null, display_name: (session?.user.user_metadata?.full_name as string) ?? null,
    avatar_url: (session?.user.user_metadata?.avatar_url as string) ?? null, timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    nudges_enabled: true, nudge_morning: '08:30', nudge_evening: '20:30', week_starts_on: 1, accepted_terms_at: null,
  };

  const finish = async () => {
    setProfile({ ...base, nudge_morning: morning, timezone: Intl.DateTimeFormat().resolvedOptions().timeZone, accepted_terms_at: base.accepted_terms_at ?? new Date().toISOString() }, { dirty: !!session });
    if (isDesktopTauri() && autostart) {
      try { const m = await import('@tauri-apps/plugin-autostart'); await m.enable(); } catch { /* optional */ }
    }
    onDone();
  };

  return (
    <div className="onb">
      <div className="onb-card">
        <Mark size={44} />
        <ol className="onb-steps" aria-label="Setup steps">
          {(needsUsername ? [0, 1, 2] : [1, 2]).map((i) => <li key={i} data-on={i <= step} />)}
        </ol>

        {step === 0 && (
          <form className="stack" onSubmit={(e) => {
            e.preventDefault();
            if (uState !== 'ok') return;
            setProfile({ ...base, username: username.trim() }, { dirty: true });
            setStep(1);
          }}>
            <h1 className="auth-title">Pick a username</h1>
            <p className="auth-sub">Lowercase letters, numbers and underscores.</p>
            <Field label="Username" htmlFor="ob-user" error={uState === 'taken' ? 'Taken. Try another.' : uState === 'invalid' ? '3–20 characters: a–z, 0–9, _' : null} hint={uState === 'ok' ? 'Available' : uState === 'checking' ? 'Checking…' : undefined}>
              <input id="ob-user" className="input" autoFocus value={username} onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/\s/g, ''))} maxLength={20} />
            </Field>
            <Button type="submit" size="lg" block disabled={uState !== 'ok'}>Continue</Button>
          </form>
        )}

        {step === 1 && (
          <div className="stack">
            <h1 className="auth-title">When should we check in?</h1>
            <p className="auth-sub">Every morning Spindwin asks what you wanna settle today, even when nothing's planned. Two minutes, then you're set.</p>
            <Field label="Morning check-in" htmlFor="ob-time"><input id="ob-time" type="time" className="input" value={morning} onChange={(e) => setMorning(e.target.value)} /></Field>
            <Button size="lg" block onClick={() => setStep(2)}>Continue</Button>
          </div>
        )}

        {step === 2 && (
          <div className="stack">
            <h1 className="auth-title">Let the check-ins through</h1>
            <p className="auth-sub">Reminders for study blocks, shifts, renewals, and your {morning} check-in.</p>
            <Button
              variant={notif === 'on' ? 'secondary' : 'primary'}
              size="lg"
              block
              icon={notif === 'on' ? <CheckIcon /> : <Bell />}
              onClick={async () => setNotif((await askNotifications()) ? 'on' : 'off')}
            >
              {notif === 'on' ? 'Notifications on' : 'Allow notifications'}
            </Button>
            {notif === 'off' && <p className="auth-error">They're blocked right now. You can turn them on later in your system settings.</p>}
            {isDesktopTauri() && (
              <label className="auth-terms">
                <input type="checkbox" checked={autostart} onChange={(e) => setAutostart(e.target.checked)} />
                <span>Start Spindwin quietly with Windows so check-ins arrive on time</span>
              </label>
            )}
            <Button size="lg" block variant={notif === 'on' ? 'primary' : 'secondary'} onClick={() => void finish()}>Start settling</Button>
          </div>
        )}
      </div>
    </div>
  );
}
