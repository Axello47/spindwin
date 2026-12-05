import nodemailer from 'nodemailer';
import { ANDROID_URL, DISCORD_URL, DOWNLOAD_URL, SITE_URL } from '@/lib/site';

const SUPABASE_URL = 'https://iovznufvmnncxavgvsjr.supabase.co';
const SUPABASE_KEY = 'sb_publishable_mhsAxPTvxNOpDNCDzY55-g__eGDjpb6'; // public key; the RPC checks BETA_ISSUER_SECRET

// The desktop/Android app calls this too (webview origins below).
const APP_ORIGINS = ['http://tauri.localhost', 'tauri://localhost', 'https://tauri.localhost', 'http://localhost:1420'];
function cors(req: Request): Record<string, string> {
  const o = req.headers.get('origin') ?? '';
  return APP_ORIGINS.includes(o) ? { 'Access-Control-Allow-Origin': o, 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', Vary: 'Origin' } : {};
}
export function OPTIONS(req: Request) {
  return new Response(null, { status: 204, headers: cors(req) });
}

// Small per-instance throttle (the DB also caps codes per day).
const hits = new Map<string, number[]>();
function throttled(ip: string) {
  const now = Date.now();
  const list = (hits.get(ip) ?? []).filter((t) => now - t < 10 * 60_000);
  list.push(now);
  hits.set(ip, list);
  return list.length > 5;
}

function emailHtml(code: string) {
  const btn = (href: string, label: string, dark = true) =>
    `<a href="${href}" style="display:inline-block;padding:12px 20px;margin:4px 6px 4px 0;border-radius:999px;font-weight:600;font-size:14px;text-decoration:none;${dark ? 'background:#0a0a0a;color:#fff' : 'border:1px solid #d4d4d4;color:#0a0a0a'}">${label}</a>`;
  return `<!doctype html><html><body style="margin:0;background:#f5f5f5;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#0a0a0a">
<table width="100%" cellpadding="0" cellspacing="0" style="padding:32px 12px"><tr><td align="center">
<table width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#fff;border-radius:20px;padding:36px">
<tr><td>
<p style="font-size:22px;font-weight:700;letter-spacing:-0.03em;margin:0 0 24px">spindwin <span style="font-size:11px;font-weight:600;border:1px solid #e5e5e5;border-radius:999px;padding:2px 8px;vertical-align:middle">BETA</span></p>
<h1 style="font-size:26px;line-height:1.15;letter-spacing:-0.03em;margin:0 0 12px">You're in.</h1>
<p style="font-size:15px;line-height:1.55;color:#404040;margin:0 0 24px">Thanks for joining the Spindwin beta. Here's your personal code. It unlocks your account for good, on every device.</p>
<p style="font-size:28px;font-weight:700;letter-spacing:0.08em;text-align:center;background:#f5f5f5;border-radius:14px;padding:18px;margin:0 0 24px;font-family:ui-monospace,Consolas,monospace">${code}</p>
<p style="font-size:15px;line-height:1.55;color:#404040;margin:0 0 8px"><b style="color:#0a0a0a">1.</b> Install Spindwin<br><b style="color:#0a0a0a">2.</b> Create an account with this email<br><b style="color:#0a0a0a">3.</b> Enter your code</p>
<p style="margin:16px 0 8px">${btn(DOWNLOAD_URL, 'Download for Windows')}${btn(ANDROID_URL, 'Download for Android', false)}</p>
${DISCORD_URL ? `<p style="font-size:15px;line-height:1.55;color:#404040;margin:20px 0 8px">Come hang out with other testers, report bugs and shape what we build next:</p><p style="margin:0">${btn(DISCORD_URL, 'Join the Discord', false)}</p>` : ''}
<p style="font-size:12px;line-height:1.5;color:#a3a3a3;margin:28px 0 0">On Android, your phone asks once to allow installs from your browser. Updates arrive inside the app.<br>You got this email because you joined the beta at ${SITE_URL.replace('https://', '')}.</p>
</td></tr></table></td></tr></table></body></html>`;
}

export async function POST(req: Request) {
  const res = await handle(req);
  for (const [k, v] of Object.entries(cors(req))) res.headers.set(k, v);
  return res;
}

async function handle(req: Request): Promise<Response> {
  const ip = req.headers.get('x-real-ip') || req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
  if (throttled(ip)) return Response.json({ error: 'Too many tries. Wait a few minutes.' }, { status: 429 });

  let email = '';
  try {
    const b = await req.json();
    email = String(b?.email ?? '').trim().toLowerCase();
  } catch { /* ignore */ }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200) {
    return Response.json({ error: 'That email doesn’t look right.' }, { status: 400 });
  }

  const { BETA_ISSUER_SECRET, SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, MAIL_FROM } = process.env;
  if (!BETA_ISSUER_SECRET || !SMTP_HOST || !SMTP_USER || !SMTP_PASS) {
    return Response.json({ error: 'Sign-ups open very soon.' }, { status: 503 });
  }

  const rpc = await fetch(`${SUPABASE_URL}/rest/v1/rpc/issue_beta_code`, {
    method: 'POST',
    headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ p_email: email, p_secret: BETA_ISSUER_SECRET }),
  });
  if (!rpc.ok) return Response.json({ error: 'Something went wrong. Try again.' }, { status: 500 });
  const code = (await rpc.json()) as string | null;
  if (!code) return Response.json({ ok: true, waitlisted: true });

  // Stops anyone from flooding an inbox (and our sender) through this form. Limits live in the DB.
  const claim = await fetch(`${SUPABASE_URL}/rest/v1/rpc/claim_join_send`, {
    method: 'POST',
    headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ p_email: email, p_ip: ip, p_secret: BETA_ISSUER_SECRET }),
  });
  if (!claim.ok) return Response.json({ error: 'Something went wrong. Try again.' }, { status: 500 });
  const verdict = (await claim.json()) as string;
  if (verdict === 'email_wait') return Response.json({ error: 'We just sent your code. Check your inbox and spam folder; you can ask again in 10 minutes.' }, { status: 429 });
  if (verdict === 'email_daily') return Response.json({ error: 'We’ve sent this code 3 times today. Check your spam folder, or ask in our Discord.' }, { status: 429 });
  if (verdict !== 'ok') return Response.json({ error: 'Too many tries. Wait a while and try again.' }, { status: 429 });

  const port = Number(SMTP_PORT || 465);
  const transport = nodemailer.createTransport({ host: SMTP_HOST, port, secure: port === 465, auth: { user: SMTP_USER, pass: SMTP_PASS } });
  try {
    await transport.sendMail({
      from: MAIL_FROM || `Spindwin <${SMTP_USER}>`,
      to: email,
      subject: `Your Spindwin beta code: ${code}`,
      text: `You're in.\n\nYour Spindwin beta code: ${code}\n\n1. Install: ${DOWNLOAD_URL} (Windows) or ${ANDROID_URL} (Android)\n2. Create an account with this email\n3. Enter your code\n${DISCORD_URL ? `\nJoin the Discord: ${DISCORD_URL}\n` : ''}`,
      html: emailHtml(code),
    });
  } catch (err) {
    console.error('[join] smtp failed', err instanceof Error ? err.message : err);
    return Response.json({ error: 'We couldn’t send the email. Try again in a minute.' }, { status: 502 });
  }
  return Response.json({ ok: true });
}
