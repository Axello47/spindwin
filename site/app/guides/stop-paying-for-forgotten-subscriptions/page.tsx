import type { Metadata } from 'next';
import Link from 'next/link';
import { GetSpindwin, JsonLd, Page, articleLd } from '@/components/Page';

const PATH = '/guides/stop-paying-for-forgotten-subscriptions';
const TITLE = 'How to stop paying for subscriptions you forgot about';
const DESC = 'Find every subscription you pay for, decide which to keep, cancel the rest, and set up reminders so free trials never turn into surprise charges.';
export const metadata: Metadata = { title: `${TITLE} · Spindwin`, description: DESC, alternates: { canonical: PATH }, openGraph: { title: TITLE, description: DESC, type: 'article' } };

export default function Guide() {
  return (
    <Page kicker="Guide · 5 min read" title={TITLE} lede="Subscriptions are designed to be forgotten. A free trial you meant to cancel, an app you stopped opening, a plan that quietly went up in price. Here’s how to take back control in one sitting.">
      <JsonLd data={articleLd(PATH, TITLE, DESC)} />
      <article className="prose">
        <h2>Step 1: Find everything you pay for</h2>
        <p>Set aside 20 minutes and check these four places:</p>
        <ul>
          <li><b>Bank and card statements</b> for the last three months. Some services bill every quarter or year, so one month isn’t enough.</li>
          <li><b>Google Play or the App Store.</b> Open your account and look for “Subscriptions”. Anything billed through your phone shows up here.</li>
          <li><b>PayPal or mobile money</b>, if you use them. Look for automatic or pre-approved payments.</li>
          <li><b>Your email.</b> Search for “receipt”, “renewal”, “trial” and “your plan”.</li>
        </ul>

        <h2>Step 2: See the real cost</h2>
        <p>Write each one down with its price and how often it bills. Then turn everything into a yearly number. A $7.99 monthly app is $96 a year; seeing that figure changes how you think about it.</p>
        <p className="prose-callout">Our free <Link href="/tools/subscription-calculator">subscription cost calculator</Link> does the maths for you and shows which one costs the most.</p>

        <h2>Step 3: Keep, pause or cancel</h2>
        <p>Go through the list and ask one question for each: <b>did I use this in the last month?</b></p>
        <ul>
          <li><b>Yes, often:</b> keep it. Check whether a yearly plan is cheaper.</li>
          <li><b>Sometimes:</b> see if you can pause it, or switch to a cheaper plan.</li>
          <li><b>No:</b> cancel it today. You can always sign up again if you miss it.</li>
        </ul>
        <p>Watch for overlap too. Two music apps, three video services or two cloud storage plans is common, and usually one is enough.</p>

        <h2>Step 4: Cancel the right way</h2>
        <p>Cancel from the place you subscribed. Deleting an app does not cancel its subscription. Subscriptions bought through your phone are cancelled in the app store, not inside the app. After cancelling, keep the confirmation email until the next billing date has passed without a charge.</p>

        <h2>Step 5: Never get surprised again</h2>
        <ul>
          <li><b>Set a reminder for every free trial</b> two days before it ends, the moment you sign up.</li>
          <li><b>Keep one list</b> of every subscription, with its renewal date.</li>
          <li><b>Do a quick check every three months.</b> Prices go up and habits change.</li>
        </ul>
      </article>
      <GetSpindwin title="Reminders before every renewal" body="Spindwin keeps all your subscriptions in one place, shows what they cost and reminds you before each renewal, so you can cancel in time. Free during the beta." />
    </Page>
  );
}
