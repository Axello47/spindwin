import { redirect } from 'next/navigation';
import { DOWNLOAD_URL } from '@/lib/site';

export function GET() {
  redirect(DOWNLOAD_URL);
}
