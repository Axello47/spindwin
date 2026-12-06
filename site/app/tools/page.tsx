import type { Metadata } from 'next';
import { EntryList, GetSpindwin, Page } from '@/components/Page';
import { GUIDES, TOOLS } from '@/lib/content';

export const metadata: Metadata = {
  title: 'Free planning tools · Spindwin',
  description: 'Free tools to plan your week: a subscription cost calculator and a study timetable maker. No sign-up, nothing leaves your browser.',
  alternates: { canonical: '/tools' },
};

export default function Tools() {
  return (
    <Page kicker="Free tools" title="Small tools for a calmer week" lede="Use them right here. No account, no email, nothing leaves your browser.">
      <EntryList items={TOOLS} />
      <h2 className="pg-h2">Guides</h2>
      <EntryList items={GUIDES} />
      <GetSpindwin title="Want this on autopilot?" body="Spindwin plans your day with you, times every study block and warns you before subscriptions renew. Free during the beta." />
    </Page>
  );
}
