import type { Metadata } from 'next';
import Link from 'next/link';
import { GetSpindwin, JsonLd, Page, toolLd } from '@/components/Page';
import { SubCalc } from '@/components/SubCalc';

const TITLE = 'Subscription cost calculator';
const DESC = 'See what your subscriptions really cost per month, per year and per day. Free, no sign-up, and your list never leaves your browser.';
export const metadata: Metadata = {
  title: `${TITLE}: what do your subscriptions cost per year? · Spindwin`,
  description: DESC,
  alternates: { canonical: '/tools/subscription-calculator' },
  openGraph: { title: TITLE, description: DESC },
};

export default function Page_() {
  return (
    <Page wide kicker="Free tool" title={TITLE} lede="Add everything you pay for on repeat. The yearly number is usually the surprise.">
      <JsonLd data={toolLd('/tools/subscription-calculator', TITLE, DESC)} />
      <SubCalc />
      <div className="prose tool-prose">
        <h2>Why the yearly number matters</h2>
        <p>A $9.99 subscription feels small because you only ever see it one month at a time. Over a year it’s $120, and five of those is $600. Seeing the yearly total is the quickest way to decide what’s worth keeping.</p>
        <h2>Where to find subscriptions you forgot</h2>
        <ul>
          <li>Your bank or card statement for the last three months: search for words like “subscription”, “premium” or “plus”.</li>
          <li>Your phone’s app store: both Google Play and the App Store list active subscriptions in your account settings.</li>
          <li>Your email: search for “receipt”, “renewal” or “your plan”.</li>
        </ul>
        <p>More tips in our guide: <Link href="/guides/stop-paying-for-forgotten-subscriptions">how to stop paying for subscriptions you forgot about</Link>.</p>
      </div>
      <GetSpindwin title="Never miss a renewal again" body="Spindwin keeps your subscriptions in one list and reminds you a few days before each one renews, so you can cancel in time." />
    </Page>
  );
}
