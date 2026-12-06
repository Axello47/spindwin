import type { Metadata } from 'next';
import Link from 'next/link';
import { GetSpindwin, JsonLd, Page, toolLd } from '@/components/Page';
import { Timetable } from '@/components/Timetable';

const TITLE = 'Study timetable maker';
const DESC = 'Make a weekly study timetable in a minute. Enter your subjects and free hours and get a balanced plan with breaks that you can print. Free, no sign-up.';
export const metadata: Metadata = {
  title: `${TITLE}: free weekly study planner · Spindwin`,
  description: DESC,
  alternates: { canonical: '/tools/study-timetable' },
  openGraph: { title: TITLE, description: DESC },
};

export default function Page_() {
  return (
    <Page wide kicker="Free tool" title={TITLE} lede="Tell it what you study and when you’re free. It spreads the work across your week, with breaks built in.">
      <JsonLd data={toolLd('/tools/study-timetable', TITLE, DESC)} />
      <Timetable />
      <div className="prose tool-prose">
        <h2>How the timetable is built</h2>
        <ul>
          <li><b>Hard subjects go first</b> in each study window, when your focus is best.</li>
          <li><b>No subject twice in a row.</b> Switching topics keeps you sharper than one long block of the same thing.</li>
          <li><b>Work is spread across the week</b>, so you see each subject several times. Spaced practice sticks better than cramming.</li>
          <li><b>Every session has a break.</b> 50 minutes on, 10 off is a good default. Try 25/5 if you struggle to start.</li>
        </ul>
        <p>Want the full method? Read <Link href="/guides/how-to-make-a-study-schedule">how to make a study schedule you’ll actually follow</Link>.</p>
      </div>
      <GetSpindwin title="Let your planner run the timer" body="Spindwin puts your study blocks on your calendar, times each session and nudges you when it’s time to start. Free during the beta." />
    </Page>
  );
}
