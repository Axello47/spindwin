import { redirect } from 'next/navigation';
import { ANDROID_URL } from '@/lib/site';

export function GET() {
  redirect(ANDROID_URL);
}
