import type { Metadata } from 'next';
import { EntryList, GetSpindwin, Page } from '@/components/Page';
import { GUIDES, TOOLS } from '@/lib/content';

export const metadata: Metadata = {
  title: 'Planning guides · Spindwin',
  description: 'Short, practical guides to study schedules, time blocking and keeping subscriptions under control.',
  alternates: { canonical: '/guides' },
};

export default function Guides() {
  return (
    <Page kicker="Guides" title="Plan better, in five minutes a read" lede="Practical guides for students and busy people. No fluff, just what works.">
      <EntryList items={GUIDES} />
      <h2 className="pg-h2">Free tools</h2>
      <EntryList items={TOOLS} />
      <GetSpindwin title="Put it into practice" body="Spindwin turns these habits into a daily routine: timed tasks, study blocks and a morning check-in. Free during the beta." />
    </Page>
  );
}
