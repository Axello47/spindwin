export type Entry = { href: string; title: string; blurb: string; minutes?: number };

export const TOOLS: Entry[] = [
  {
    href: '/tools/subscription-calculator',
    title: 'Subscription cost calculator',
    blurb: 'Add your subscriptions and see what they really cost per month, per year and per day.',
  },
  {
    href: '/tools/study-timetable',
    title: 'Study timetable maker',
    blurb: 'Enter your subjects and free hours. Get a balanced weekly study plan you can print.',
  },
];

export const GUIDES: Entry[] = [
  {
    href: '/guides/how-to-make-a-study-schedule',
    title: 'How to make a study schedule you’ll actually follow',
    blurb: 'Six steps, from listing your real free time to a weekly review that keeps the plan honest.',
    minutes: 6,
  },
  {
    href: '/guides/time-blocking-for-students',
    title: 'Time blocking for students: a simple guide',
    blurb: 'Give every hour a job. How to block a school day, what to do when a block runs over, and a sample day.',
    minutes: 5,
  },
  {
    href: '/guides/stop-paying-for-forgotten-subscriptions',
    title: 'How to stop paying for subscriptions you forgot about',
    blurb: 'Find every subscription you pay for, cut the ones you don’t use, and never miss a renewal again.',
    minutes: 5,
  },
];
