import { SITE_URL, isTauri, openExternal } from './platform';
import { supabase } from './supabase';

export async function signInWithGoogle() {
  const redirectTo = isTauri ? `${SITE_URL}/auth/callback` : `${location.origin}${location.pathname}?auth=callback`;
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo, skipBrowserRedirect: true, queryParams: { prompt: 'select_account' } },
  });
  if (error) throw error;
  if (!data.url) throw new Error('Google sign-in is not available right now.');
  if (isTauri) await openExternal(data.url);
  else location.assign(data.url);
}

/** Handle spindwin://auth/callback?code=… (or a browser redirect with ?code=…). */
export async function handleAuthUrl(url: string): Promise<boolean> {
  let u: URL;
  try { u = new URL(url); } catch { return false; }
  const params = new URLSearchParams(u.search || u.hash.replace(/^#/, ''));
  const err = params.get('error_description') ?? params.get('error');
  if (err) throw new Error(err.replace(/\+/g, ' '));
  const code = params.get('code');
  if (!code) return false;
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) throw error;
  return true;
}

export async function initAuthLinks(onError: (msg: string) => void, onSignedIn: () => void) {
  if (!isTauri) {
    if (new URLSearchParams(location.search).has('code') || location.search.includes('error')) {
      try {
        if (await handleAuthUrl(location.href)) onSignedIn();
      } catch (e) {
        onError(friendlyAuthError(e));
      } finally {
        history.replaceState(null, '', location.pathname);
      }
    }
    return;
  }
  const { onOpenUrl, getCurrent } = await import('@tauri-apps/plugin-deep-link');
  const handle = (urls: string[] | null) => {
    for (const u of urls ?? []) {
      if (!u.startsWith('spindwin://')) continue;
      handleAuthUrl(u).then((ok) => ok && onSignedIn()).catch((e) => onError(friendlyAuthError(e)));
    }
  };
  try { handle(await getCurrent()); } catch { /* no launch url */ }
  await onOpenUrl(handle);
}

export async function signUpWithEmail(o: { email: string; password: string; username: string; name: string }) {
  const { data, error } = await supabase.auth.signUp({
    email: o.email.trim(),
    password: o.password,
    options: {
      data: { username: o.username.toLowerCase(), full_name: o.name.trim(), accepted_terms: 'true' },
      emailRedirectTo: `${SITE_URL}/auth/confirmed`,
    },
  });
  if (error) throw error;
  // Supabase hides "already registered" behind an empty identities list.
  if (data.user && data.user.identities && data.user.identities.length === 0) throw new Error('User already registered');
  return { needsCode: !data.session };
}

export async function verifyEmailCode(email: string, token: string) {
  const first = await supabase.auth.verifyOtp({ email: email.trim(), token: token.trim(), type: 'email' });
  if (!first.error) return;
  const second = await supabase.auth.verifyOtp({ email: email.trim(), token: token.trim(), type: 'signup' });
  if (second.error) throw second.error;
}

export async function resendSignupCode(email: string) {
  const { error } = await supabase.auth.resend({ type: 'signup', email: email.trim() });
  if (error) throw error;
}

export async function signInWithEmail(email: string, password: string) {
  const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
  if (error) throw error;
}

export async function sendPasswordReset(email: string) {
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${SITE_URL}/auth/reset` });
  if (error) throw error;
}

export async function verifyResetCode(email: string, token: string) {
  const { error } = await supabase.auth.verifyOtp({ email: email.trim(), token: token.trim(), type: 'recovery' });
  if (error) throw error;
}

export async function setNewPassword(password: string) {
  const { error } = await supabase.auth.updateUser({ password });
  if (error) throw error;
}

export async function usernameAvailable(name: string): Promise<boolean> {
  const { data, error } = await supabase.rpc('username_available', { candidate: name });
  if (error) throw error;
  return Boolean(data);
}

export async function deleteAccount() {
  const { error } = await supabase.rpc('delete_my_account');
  if (error) throw error;
  await supabase.auth.signOut();
}

export type RedeemResult = 'ok' | 'already' | 'invalid' | 'expired' | 'used_up' | 'locked';

export async function redeemBetaCode(code: string): Promise<RedeemResult> {
  const { data, error } = await supabase.rpc('redeem_beta_code', { p_code: code.trim().toUpperCase() });
  if (error) throw error;
  return data as RedeemResult;
}

/** Ask the site to email this account a beta code (same flow as the site's join form). */
export async function emailMeBetaCode(email: string): Promise<'sent' | 'waitlisted'> {
  const res = await fetch(`${SITE_URL}/api/join`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, source: 'app' }),
  });
  const body = (await res.json().catch(() => ({}))) as { ok?: boolean; waitlisted?: boolean; error?: string };
  if (!res.ok || !body.ok) throw new Error(body.error || 'Something went wrong. Try again.');
  return body.waitlisted ? 'waitlisted' : 'sent';
}

export async function signOut() {
  localStorage.removeItem('spindwin:guest');
  await supabase.auth.signOut();
}

export function friendlyAuthError(e: unknown): string {
  const m = (e instanceof Error ? e.message : String(e ?? '')).toLowerCase();
  if (m.includes('invalid login')) return "That email and password don't match.";
  if (m.includes('email not confirmed')) return 'Confirm your email first. Check your inbox for the code.';
  if (m.includes('already registered') || m.includes('already been registered')) return 'There is already an account with that email. Sign in instead.';
  if (m.includes('rate limit') || m.includes('too many') || m.includes('security purposes')) return 'Too many tries. Wait a minute, then try again.';
  if (m.includes('expired') || m.includes('invalid') && m.includes('token')) return 'That code is wrong or has expired. Ask for a new one.';
  if (m.includes('password should be') || m.includes('weak')) return 'Use at least 8 characters for your password.';
  if (m.includes('provider is not enabled') || m.includes('unsupported provider')) return 'Google sign-in is being set up. Use email for now.';
  if (m.includes('network') || m.includes('failed to fetch')) return "You're offline. Check your connection and try again.";
  if (m.includes('error sending') || m.includes('smtp')) return "We couldn't send the email right now. Try again in a minute.";
  return e instanceof Error && e.message ? e.message : 'Something went wrong. Try again.';
}
