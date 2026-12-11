import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Avatar, Button, Segmented } from '../components/ui';
import { deleteAccount, signOut, usernameAvailable } from '../lib/auth';
import { enterView, themeReveal } from '../lib/motion';
import { askNotifications, showNow } from '../lib/notify';
import { REMINDER_SOUNDS, sfx, soundPrefs } from '../lib/sound';
import { alertUser } from '../lib/alert';
import { APP_VERSION, GITHUB_URL, SITE_URL, isDesktopTauri, isTauri, openExternal } from '../lib/platform';
import { useData } from '../store/data';
import { useSession } from '../store/session';
import { applyTheme, useUI, type ThemePref } from '../store/ui';

function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return <button type="button" role="switch" aria-checked={checked} aria-label={label} className="switch" onClick={() => onChange(!checked)} />;
}

export default function Settings() {
  const rootRef = useRef<HTMLDivElement>(null);
  const profile = useData((s) => s.profile);
  const setProfile = useData((s) => s.setProfile);
  const session = useSession((s) => s.session);
  const theme = useUI((s) => s.theme);
  const setTheme = useUI((s) => s.setTheme);
  const toast = useUI((s) => s.toast);
  const [name, setName] = useState(profile?.display_name ?? '');
  const [username, setUsername] = useState(profile?.username ?? '');
  const [uState, setUState] = useState<'idle' | 'checking' | 'ok' | 'taken' | 'invalid'>('idle');
  const [autostart, setAutostart] = useState(false);
  const [closeToTray, setCloseToTray] = useState(() => localStorage.getItem('spindwin:close-to-tray') !== '0');
  const [uiSound, setUiSound] = useState(() => soundPrefs.ui);
  const [alarmSound, setAlarmSound] = useState(() => soundPrefs.alarm);
  const [tone, setTone] = useState(() => soundPrefs.tone);
  const [confirmDelete, setConfirmDelete] = useState('');
  const [deleting, setDeleting] = useState(false);

  useLayoutEffect(() => { enterView(rootRef.current); }, []);
  useEffect(() => { setName(profile?.display_name ?? ''); setUsername(profile?.username ?? ''); }, [profile?.id]);
  useEffect(() => {
    if (!isDesktopTauri()) return;
    import('@tauri-apps/plugin-autostart').then((m) => m.isEnabled()).then(setAutostart).catch(() => {});
  }, []);
  useEffect(() => {
    const on = () => toast('That username was just taken. Pick another.', { icon: 'info' });
    window.addEventListener('spindwin:username-taken', on);
    return () => window.removeEventListener('spindwin:username-taken', on);
  }, [toast]);

  useEffect(() => {
    const u = username.trim().toLowerCase();
    if (!session || !u || u === profile?.username) { setUState('idle'); return; }
    if (!/^[a-z0-9_]{3,20}$/.test(u)) { setUState('invalid'); return; }
    setUState('checking');
    const t = window.setTimeout(() => { usernameAvailable(u).then((ok) => setUState(ok ? 'ok' : 'taken')).catch(() => setUState('idle')); }, 400);
    return () => window.clearTimeout(t);
  }, [username, session, profile?.username]);

  const base = profile ?? { id: session?.user.id ?? 'guest', username: null, display_name: null, avatar_url: null, timezone: Intl.DateTimeFormat().resolvedOptions().timeZone, nudges_enabled: true, nudge_morning: '08:30', nudge_evening: '20:30', week_starts_on: 1, accepted_terms_at: null };
  const patch = (p: Partial<typeof base>) => setProfile({ ...base, ...p }, { dirty: !!session });

  const saveProfile = () => {
    const u = username.trim().toLowerCase();
    if (u && u !== profile?.username && uState !== 'ok') { toast(uState === 'taken' ? 'That username is taken.' : 'Usernames are 3–20 letters, numbers or _.', { icon: 'info' }); return; }
    patch({ display_name: name.trim() || null, username: u || null });
    toast('Profile saved', { icon: 'check' });
  };

  const setThemePref = (t: ThemePref, e?: { x: number; y: number }) => {
    const apply = () => { setTheme(t); applyTheme(t); };
    if (e) themeReveal(e.x, e.y, apply); else apply();
  };

  const display = profile?.display_name || session?.user.email || 'Guest';

  return (
    <div className="page settings" ref={rootRef}>
      <header className="page-head">
        <div className="titles">
          <p className="eyebrow">{session ? session.user.email : 'Guest mode: data stays on this device'}</p>
          <h1 className="page-title"><span data-rise-wrap><span data-rise>Settings</span></span></h1>
        </div>
      </header>

      <section className="set-section" data-enter>
        <h2>Profile</h2>
        <div className="card set-card">
          <div className="set-row">
            <Avatar name={display} url={profile?.avatar_url} />
            <div className="sr-text"><b>{display}</b><span>{profile?.username ? `@${profile.username}` : 'No username yet'}</span></div>
          </div>
          <div className="set-row">
            <div className="sr-text"><b>Name</b><span>Used in your greeting.</span></div>
            <input className="input" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} aria-label="Name" />
          </div>
          {session && (
            <div className="set-row">
              <div className="sr-text">
                <b>Username</b>
                <span className={uState === 'taken' || uState === 'invalid' ? 'signal' : ''}>
                  {uState === 'checking' ? 'Checking…' : uState === 'ok' ? 'Available' : uState === 'taken' ? 'Taken, try another' : uState === 'invalid' ? '3–20 letters, numbers or _' : 'Unique, lowercase.'}
                </span>
              </div>
              <input className="input" value={username} onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/\s/g, ''))} maxLength={20} aria-label="Username" aria-invalid={uState === 'taken' || uState === 'invalid'} />
            </div>
          )}
          <div className="set-row"><span className="spacer" /><Button size="sm" onClick={saveProfile}>Save profile</Button></div>
        </div>
      </section>

      <section className="set-section" data-enter>
        <h2>Check-ins</h2>
        <div className="card set-card">
          <div className="set-row">
            <div className="sr-text"><b>Daily check-ins</b><span>A morning "what do you wanna settle today?" and an evening wrap-up, even on empty days.</span></div>
            <Switch label="Daily check-ins" checked={base.nudges_enabled} onChange={(v) => patch({ nudges_enabled: v })} />
          </div>
          <div className="set-row">
            <div className="sr-text"><b>Morning check-in</b><span>When to ask what you'll settle.</span></div>
            <input type="time" className="input" value={base.nudge_morning.slice(0, 5)} onChange={(e) => patch({ nudge_morning: e.target.value })} aria-label="Morning check-in time" disabled={!base.nudges_enabled} />
          </div>
          <div className="set-row">
            <div className="sr-text"><b>Evening wrap-up</b><span>How the day went, and a nudge to plan tomorrow.</span></div>
            <input type="time" className="input" value={base.nudge_evening.slice(0, 5)} onChange={(e) => patch({ nudge_evening: e.target.value })} aria-label="Evening wrap-up time" disabled={!base.nudges_enabled} />
          </div>
          <div className="set-row">
            <div className="sr-text"><b>Test it</b><span>Send a notification right now.</span></div>
            <Button size="sm" variant="secondary" onClick={async () => {
              const ok = await askNotifications();
              if (!ok) { toast('Notifications are blocked. Allow them in your system settings.', { icon: 'info' }); return; }
              await showNow('Hey, what do you wanna settle for today?', 'This is how your check-ins will look.');
            }}>Send a test</Button>
          </div>
        </div>
      </section>

      <section className="set-section" data-enter>
        <h2>Sounds</h2>
        <div className="card set-card">
          <div className="set-row">
            <div className="sr-text"><b>Interface sounds</b><span>A soft tick on taps, a chime when you finish a task.</span></div>
            <Switch label="Interface sounds" checked={uiSound} onChange={(v) => { soundPrefs.ui = v; setUiSound(v); if (v) sfx.done(); }} />
          </div>
          <div className="set-row">
            <div className="sr-text"><b>Alarms</b><span>Rings when an event ends, a timed task runs out, or a reminder fires.</span></div>
            <Switch label="Alarms" checked={alarmSound} onChange={(v) => { soundPrefs.alarm = v; setAlarmSound(v); }} />
          </div>
          <div className="set-row">
            <div className="sr-text"><b>Reminder sound</b><span>Used for reminders and alarms.</span></div>
            <select className="select" aria-label="Reminder sound" value={tone} disabled={!alarmSound} onChange={(e) => {
              soundPrefs.tone = e.target.value;
              setTone(e.target.value);
              sfx.alarm(1);
              window.dispatchEvent(new Event('spindwin:tone'));
            }}>
              {REMINDER_SOUNDS.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
            </select>
          </div>
          <div className="set-row">
            <div className="sr-text"><b>Hear the alarm</b><span>Plays it once so you know what it sounds like.</span></div>
            <Button size="sm" variant="secondary" disabled={!alarmSound} onClick={() => sfx.alarm(1)}>Play</Button>
          </div>
          <div className="set-row">
            <div className="sr-text"><b>Preview a popup</b><span>Shows a reminder card, then an alarm card. On PC, switch to another app within 3 seconds to see the corner popup.</span></div>
            <Button size="sm" variant="secondary" onClick={() => {
              window.setTimeout(() => alertUser({ id: `test:${Date.now()}`, title: 'Study block in 10 min: Chemistry', body: '15:00–17:00 · Library' }, 'reminder'), 3000);
              window.setTimeout(() => alertUser({ id: `test-end:${Date.now()}`, title: 'Chemistry revision just ended', body: 'Nice work. Take a short break before the next block.' }, 'alarm'), 4500);
            }}>Preview</Button>
          </div>
        </div>
      </section>

      <section className="set-section" data-enter>
        <h2>App</h2>
        <div className="card set-card">
          <div className="set-row">
            <div className="sr-text"><b>Theme</b><span>System follows your device.</span></div>
            <Segmented<ThemePref> label="Theme" value={theme} options={[{ value: 'system', label: 'System' }, { value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }]} onChange={(t) => setThemePref(t, { x: window.innerWidth - 120, y: 120 })} />
          </div>
          <div className="set-row">
            <div className="sr-text"><b>Week starts on</b></div>
            <Segmented<string> label="Week starts on" value={String(base.week_starts_on)} options={[{ value: '1', label: 'Monday' }, { value: '0', label: 'Sunday' }]} onChange={(v) => patch({ week_starts_on: Number(v) })} />
          </div>
          {isDesktopTauri() && (
            <>
              <div className="set-row">
                <div className="sr-text"><b>Start with Windows</b><span>Opens quietly in the tray so check-ins arrive on time.</span></div>
                <Switch label="Start with Windows" checked={autostart} onChange={async (v) => {
                  const m = await import('@tauri-apps/plugin-autostart');
                  if (v) await m.enable(); else await m.disable();
                  setAutostart(await m.isEnabled());
                }} />
              </div>
              <div className="set-row">
                <div className="sr-text"><b>Keep running in the tray</b><span>Closing the window keeps reminders working. Quit from the tray icon.</span></div>
                <Switch label="Keep running in the tray" checked={closeToTray} onChange={async (v) => {
                  setCloseToTray(v);
                  localStorage.setItem('spindwin:close-to-tray', v ? '1' : '0');
                  const { invoke } = await import('@tauri-apps/api/core');
                  await invoke('set_close_to_tray', { enabled: v });
                }} />
              </div>
            </>
          )}
        </div>
      </section>

      <section className="set-section" data-enter>
        <h2>Account</h2>
        <div className="card set-card">
          {session ? (
            <>
              <div className="set-row">
                <div className="sr-text"><b>Signed in</b><span>{session.user.email}. Your plans sync across devices.</span></div>
                <Button size="sm" variant="secondary" onClick={() => void signOut().then(() => location.reload())}>Sign out</Button>
              </div>
              <div className="set-row">
                <div className="danger-zone" style={{ flex: 1 }}>
                  <div className="sr-text"><b>Delete account</b><span>Removes your account and everything in it. This can't be undone. Type "delete" to confirm.</span></div>
                  <div className="hstack wrap">
                    <input className="input" style={{ maxWidth: 200 }} value={confirmDelete} onChange={(e) => setConfirmDelete(e.target.value)} placeholder="delete" aria-label='Type "delete" to confirm' />
                    <Button size="sm" variant="danger" disabled={confirmDelete.trim().toLowerCase() !== 'delete'} loading={deleting} onClick={async () => {
                      setDeleting(true);
                      try {
                        await deleteAccount();
                        Object.keys(localStorage).filter((k) => k.startsWith('spindwin:')).forEach((k) => localStorage.removeItem(k));
                        location.reload();
                      } catch (e) {
                        toast(e instanceof Error ? e.message : 'Could not delete the account', { icon: 'info' });
                        setDeleting(false);
                      }
                    }}>Delete my account</Button>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="set-row">
              <div className="sr-text"><b>Guest mode</b><span>Your plans live only on this device. Sign in to back them up and sync. Everything moves over.</span></div>
              <Button size="sm" onClick={() => { localStorage.removeItem('spindwin:guest'); location.reload(); }}>Sign in or create account</Button>
            </div>
          )}
        </div>
      </section>

      <section className="set-section" data-enter>
        <h2>About</h2>
        <div className="card set-card">
          <div className="set-row">
            <div className="sr-text"><b>Spindwin {APP_VERSION} <span className="beta-tag">Beta</span></b><span>{isTauri ? 'Desktop app' : 'Web preview'} · Made to settle your day.</span></div>
            <div className="legal-links">
              <button type="button" onClick={() => void openExternal(`${SITE_URL}/terms`)}>Terms</button>
              <button type="button" onClick={() => void openExternal(`${SITE_URL}/privacy`)}>Privacy</button>
              <button type="button" onClick={() => void openExternal(GITHUB_URL)}>GitHub</button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
