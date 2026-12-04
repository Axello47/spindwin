import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Signed in · Spindwin', robots: { index: false, follow: false } };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
