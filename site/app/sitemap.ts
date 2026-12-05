import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/site';

export default function sitemap(): MetadataRoute.Sitemap {
  return ['', '/beta', '/download', '/privacy', '/terms'].map((p) => ({
    url: `${SITE_URL}${p}`,
    changeFrequency: p === '' || p === '/beta' ? 'weekly' : 'monthly',
    priority: p === '' ? 1 : p === '/beta' ? 0.8 : 0.4,
  }));
}
