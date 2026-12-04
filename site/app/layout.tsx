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

export const viewport: Viewport = { themeColor: '#101010' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={GeistSans.variable}>
      <body>{children}</body>
    </html>
  );
}
