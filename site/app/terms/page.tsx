import type { Metadata } from 'next';
import { Legal } from '@/components/Legal';

export const metadata: Metadata = { title: 'Terms · Spindwin' };

export default function Terms() {
  return (
    <Legal title="Terms of use" updated="December 4, 2026">
      <h2>1. What Spindwin is</h2>
      <p>Spindwin is a free planner for Windows (and soon Android) that helps you plan your day, track time and subscriptions, and sends you reminders. By installing it or creating an account you agree to these terms.</p>
      <h2>2. Your account</h2>
      <p>You can use Spindwin without an account. If you create one, give a real email address, keep your password private and pick a username that doesn’t impersonate anyone or contain offensive words. You must be at least 13 years old, or the minimum age to use online services in your country.</p>
      <h2>3. Your content</h2>
      <p>The events, tasks, notes, timers and subscriptions you add are yours. We only store and process them so the app can work and sync between your devices. We don’t claim any rights over them.</p>
      <h2>4. Acceptable use</h2>
      <p>Don’t use Spindwin to break the law, to attack or overload our service, or to access other people’s data. We may suspend accounts that do.</p>
      <h2>5. Reminders and subscription tracking</h2>
      <p>Spindwin’s reminders and renewal dates are a help, not a guarantee. Notifications can be delayed or blocked by your device, and prices or renewal dates you enter may be wrong. You remain responsible for your own schedule and for cancelling subscriptions with each provider.</p>
      <h2>6. The software</h2>
      <p>Spindwin is provided “as is”, without warranties of any kind. As far as the law allows, we aren’t liable for lost data, missed appointments, charges from third-party subscriptions or any indirect damage. Keep anything critical backed up elsewhere.</p>
      <h2>7. Ending your use</h2>
      <p>You can stop using Spindwin and delete your account at any time in Settings → Account. Deleting it removes your data from our database immediately.</p>
      <h2>8. Changes</h2>
      <p>We may update these terms. If a change matters, we’ll say so in the app or on this page before it takes effect. Continuing to use Spindwin means you accept the new terms.</p>
      <h2>9. Contact</h2>
      <p>Questions? Open an issue on the Spindwin GitHub repository.</p>
    </Legal>
  );
}
