import type { Metadata } from 'next';
import { Legal } from '@/components/Legal';

export const metadata: Metadata = { title: 'Privacy · Spindwin' };

export default function Privacy() {
  return (
    <Legal title="Privacy policy" updated="December 4, 2026">
      <h2>The short version</h2>
      <p>Spindwin stores only what it needs to plan your day. No ads, no tracking scripts, and we never sell your data.</p>
      <h2>Without an account</h2>
      <p>If you choose “Continue without an account”, everything stays on your device. Nothing is sent to our servers.</p>
      <h2>With an account</h2>
      <p>When you sign in, we store:</p>
      <ul>
        <li><b>Account details:</b> your email, display name, username and, if you use Google sign-in, your Google profile name and picture.</li>
        <li><b>Your plans:</b> events, tasks, subtasks, time entries and subscriptions you add, plus your reminder settings.</li>
      </ul>
      <p>This data lives in a Supabase (PostgreSQL) database hosted in the EU (Ireland). Row-level security means each account can only read and change its own rows.</p>
      <h2>Google sign-in</h2>
      <p>If you continue with Google, we receive your name, email address and profile picture. We don’t get access to your Gmail, Calendar or Drive.</p>
      <h2>Notifications</h2>
      <p>Reminders and check-ins are scheduled on your own device. The notification content isn’t sent through any push service.</p>
      <h2>Emails</h2>
      <p>We send emails only to verify your address, reset your password or confirm an email change. Product update emails, if we ever send them, will be opt-in.</p>
      <h2>Who else processes data</h2>
      <ul>
        <li>Supabase: database and sign-in.</li>
        <li>Google: only if you choose Google sign-in.</li>
        <li>Vercel: hosts this website (standard server logs).</li>
        <li>GitHub: hosts the installer downloads.</li>
      </ul>
      <h2>Deleting your data</h2>
      <p>Go to Settings → Account → Delete account. Your profile and all of your plans are removed from the database right away. Local data is cleared from the device when you sign out.</p>
      <h2>Contact</h2>
      <p>Open an issue on the Spindwin GitHub repository for any privacy question or request.</p>
    </Legal>
  );
}
