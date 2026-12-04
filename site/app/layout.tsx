import type { Metadata, Viewport } from 'next';
import { GeistSans } from 'geist/font/sans';
import './globals.css';
import { SITE_URL } from '@/lib/site';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: 'Spindwin · Settle your day before it settles you',
  description: 'A calm planner for Windows that plans your day with you, times every task and study block, tracks subscriptions and checks in each morning. Free.',
  icons: { icon: '/favicon.svg' },
  openGraph: {
    title: 'Spindwin · Settle your day before it settles you',
    description: 'Calendar, tasks with timers, study and shift tracking, subscription reminders and a daily check-in. Free for Windows.',
    images: ['/shots/today.png'],
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f7f7f7' },
    { media: '(prefers-color-scheme: dark)', color: '#0e0e0e' },
  ],
};

const BOOT = `try{var t=localStorage.getItem('spindwin:site-theme');if(t!=='light'&&t!=='dark')t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';document.documentElement.dataset.theme=t}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={GeistSans.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: BOOT }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
