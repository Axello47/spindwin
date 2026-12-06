import type { Metadata } from 'next';
import Link from 'next/link';
import { GetSpindwin, JsonLd, Page, articleLd } from '@/components/Page';

const PATH = '/guides/time-blocking-for-students';
const TITLE = 'Time blocking for students: a simple guide';
const DESC = 'What time blocking is, how to block a school day step by step, what to do when a block runs over, and a sample time-blocked day for students.';
export const metadata: Metadata = { title: `${TITLE} · Spindwin`, description: DESC, alternates: { canonical: PATH }, openGraph: { title: TITLE, description: DESC, type: 'article' } };

export default function Guide() {
  return (
    <Page kicker="Guide · 5 min read" title={TITLE} lede="A to-do list tells you what to do. Time blocking tells you when. That small change is often the difference between a plan and a wish.">
      <JsonLd data={articleLd(PATH, TITLE, DESC)} />
      <article className="prose">
        <h2>What time blocking is</h2>
        <p>Time blocking means giving every part of your day a job. Instead of a list of ten tasks you hope to get through, you put each task on your calendar as a block: “15:30–16:20 Physics homework”. When the block starts, you already know what to do. No deciding, no drifting.</p>

        <h2>Why it works for students</h2>
        <ul>
          <li><b>It shows you the truth.</b> When tasks need real slots, you see at once whether your day can fit them.</li>
          <li><b>It kills the “what now?” moment</b>, which is when most procrastination starts.</li>
          <li><b>It protects free time.</b> Blocking rest and fun means you enjoy it without guilt, because the work has its own place.</li>
        </ul>

        <h2>How to block your day in 10 minutes</h2>
        <ol>
          <li><b>Start with fixed blocks:</b> classes, travel, meals, work shifts, sleep.</li>
          <li><b>Add your most important task</b> into your best-focus slot. For most people that’s the first free hour after school or the morning on weekends.</li>
          <li><b>Fill the remaining study time</b> with blocks of 30–60 minutes, each with one clear task.</li>
          <li><b>Add a buffer block</b> of 20–30 minutes in the late afternoon for whatever ran over.</li>
          <li><b>Block your downtime too:</b> gym, friends, games, an episode. It’s part of the plan.</li>
        </ol>

        <h2>A sample school day</h2>
        <ul className="sample-day">
          <li><time>07:00</time> Wake up, breakfast</li>
          <li><time>07:45</time> School</li>
          <li><time>15:30</time> Snack and a real break</li>
          <li><time>16:00</time> Maths: past paper question 3–5</li>
          <li><time>16:50</time> Break</li>
          <li><time>17:00</time> History: summarise chapter 6</li>
          <li><time>17:50</time> Buffer for anything that ran over</li>
          <li><time>18:30</time> Dinner, free time</li>
          <li><time>21:00</time> 15 min flashcards, plan tomorrow</li>
        </ul>

        <h2>When a block runs over</h2>
        <p>It will, and that’s fine. Don’t try to squeeze everything else in. Either use your buffer block, or move the unfinished task to tomorrow and let today’s plan shrink. The goal isn’t to follow the plan perfectly. It’s to always know what the next thing is.</p>

        <h2>Tips that make it stick</h2>
        <ul>
          <li>Plan tomorrow tonight. It takes five minutes and your morning starts with a decision already made.</li>
          <li>Colour your blocks: one colour for study, one for fixed commitments, one for rest. A glance tells you if the day is balanced.</li>
          <li>Use a timer. Starting a timer is a small ritual that tells your brain the block has begun.</li>
        </ul>
        <p className="prose-callout">Building a whole week of study blocks? The free <Link href="/tools/study-timetable">study timetable maker</Link> spreads your subjects across the week for you.</p>
      </article>
      <GetSpindwin title="Time blocks that time themselves" body="In Spindwin, every task can carry a timer, your blocks live on one calendar and a morning check-in helps you plan the day. Free during the beta." />
    </Page>
  );
}
