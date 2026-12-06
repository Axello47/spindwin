import type { Metadata } from 'next';
import Link from 'next/link';
import { GetSpindwin, JsonLd, Page, articleLd } from '@/components/Page';

const PATH = '/guides/how-to-make-a-study-schedule';
const TITLE = 'How to make a study schedule you’ll actually follow';
const DESC = 'A six-step method for building a weekly study schedule that fits your real life: free time, priorities, session length, breaks and a weekly review.';
export const metadata: Metadata = { title: `${TITLE} · Spindwin`, description: DESC, alternates: { canonical: PATH }, openGraph: { title: TITLE, description: DESC, type: 'article' } };

export default function Guide() {
  return (
    <Page kicker="Guide · 6 min read" title={TITLE} lede="Most study plans fail in the first week because they’re built for a perfect student with endless free time. This one starts from your real week.">
      <JsonLd data={articleLd(PATH, TITLE, DESC)} />
      <article className="prose">
        <h2>1. Map the time you actually have</h2>
        <p>Before you plan a single subject, look at a normal week. Block out school or work, travel, meals, sleep and anything fixed like training or church. What’s left is your real study time. Be honest: if you’re always tired after 9 pm, that hour doesn’t count.</p>
        <p>Most students find they have far less free time than they thought, and that’s good news. A plan built on 10 real hours beats one built on 25 imaginary ones.</p>

        <h2>2. List every subject and give it a weight</h2>
        <p>Write down each subject and ask two questions: how hard is it for me, and how soon is the exam? Hard subjects with close deadlines get the most hours. Easy subjects with far-off exams get maintenance time, one or two short sessions a week to keep them warm.</p>

        <h2>3. Pick a session length you can repeat</h2>
        <p>Sessions of 45 to 50 minutes with a 10-minute break work for most people. If starting is your biggest problem, use 25 minutes on and 5 off; a short session is easier to begin. What matters is that every session has a clear task: “Biology: chapter 4 questions”, not just “Biology”.</p>

        <h2>4. Put hard subjects first</h2>
        <p>Your focus is best at the start of a study window. Put the subject you’re most likely to avoid in the first slot, and save lighter work like flashcards or rewriting notes for the end. Avoid doing the same subject twice in a row; switching topics keeps your brain engaged.</p>

        <h2>5. Spread each subject across the week</h2>
        <p>Three 50-minute sessions on Monday, Wednesday and Friday beat one 2.5-hour marathon on Sunday. Spacing your practice gives your memory time to consolidate between sessions, so what you learn lasts longer. It also means one bad day doesn’t wreck a whole subject.</p>

        <h2>6. Review every week and adjust</h2>
        <p>Pick a short moment every week, Sunday evening works well, and ask: what did I skip, and why? If you keep missing the same slot, the slot is wrong, not you. Move it. A schedule is a tool you keep tuning, not a promise you break.</p>

        <h2>A quick example</h2>
        <p>A student free from 4 to 7 pm on weekdays, with Maths (hard), Biology and English, could do: 16:00 Maths, 16:50 break, 17:00 Biology, 17:50 break, 18:00 English or flashcards. That’s three focused sessions a day, fifteen a week, with evenings and Sunday free.</p>
        <p className="prose-callout">Don’t want to work it out by hand? Our free <Link href="/tools/study-timetable">study timetable maker</Link> builds this for you in a minute, and you can print it.</p>

        <h2>Common mistakes</h2>
        <ul>
          <li><b>Planning every free minute.</b> Leave gaps. Life will fill them, and you’ll stop feeling behind.</li>
          <li><b>Vague tasks.</b> “Study chemistry” leads to scrolling through notes. “Do 10 practice questions on moles” gets done.</li>
          <li><b>No breaks.</b> Your focus drops after about an hour. Breaks aren’t lost time; they’re what keeps the next session useful.</li>
          <li><b>Starting too big.</b> If you’re studying zero hours now, plan five this week, not twenty.</li>
        </ul>
      </article>
      <GetSpindwin title="Study blocks with a timer built in" body="Spindwin puts your study sessions on your calendar, times them, and checks in each morning so you know what today looks like. Free during the beta." />
    </Page>
  );
}
