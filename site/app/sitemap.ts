import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/site';
import { GUIDES, TOOLS } from '@/lib/content';

export default function sitemap(): MetadataRoute.Sitemap {
  const content = ['/tools', '/guides', ...TOOLS.map((t) => t.href), ...GUIDES.map((g) => g.href)];
  return ['', '/beta', '/download', '/privacy', '/terms', ...content].map((p) => ({
    url: `${SITE_URL}${p}`,
    changeFrequency: p === '' || p === '/beta' ? 'weekly' : 'monthly',
    priority: p === '' ? 1 : p === '/beta' || content.includes(p) ? 0.8 : 0.4,
  }));
}
