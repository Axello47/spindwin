import type { Cycle } from './types';

export interface Preset {
  key: string;
  name: string;
  mono: string;
  plan: string;
  price: number;
  cycle: Cycle;
}

/** 15 popular subscriptions people forget about. Typical USD prices; users edit to match their bill. */
export const PRESETS: Preset[] = [
  { key: 'netflix', name: 'Netflix', mono: 'N', plan: 'Standard', price: 17.99, cycle: 'monthly' },
  { key: 'spotify', name: 'Spotify', mono: 'Sp', plan: 'Premium Individual', price: 11.99, cycle: 'monthly' },
  { key: 'youtube', name: 'YouTube Premium', mono: 'YT', plan: 'Individual', price: 13.99, cycle: 'monthly' },
  { key: 'disney', name: 'Disney+', mono: 'D+', plan: 'Premium', price: 15.99, cycle: 'monthly' },
  { key: 'prime', name: 'Amazon Prime', mono: 'Pr', plan: 'Monthly', price: 14.99, cycle: 'monthly' },
  { key: 'apple_music', name: 'Apple Music', mono: 'AM', plan: 'Individual', price: 10.99, cycle: 'monthly' },
  { key: 'apple_tv', name: 'Apple TV+', mono: 'tv', plan: 'Monthly', price: 12.99, cycle: 'monthly' },
  { key: 'icloud', name: 'iCloud+', mono: 'iC', plan: '200 GB', price: 2.99, cycle: 'monthly' },
  { key: 'google_one', name: 'Google One', mono: 'G1', plan: '100 GB', price: 1.99, cycle: 'monthly' },
  { key: 'max', name: 'Max', mono: 'Mx', plan: 'Standard', price: 16.99, cycle: 'monthly' },
  { key: 'chatgpt', name: 'ChatGPT Plus', mono: 'GPT', plan: 'Plus', price: 20, cycle: 'monthly' },
  { key: 'gamepass', name: 'Xbox Game Pass', mono: 'GP', plan: 'Ultimate', price: 29.99, cycle: 'monthly' },
  { key: 'psplus', name: 'PlayStation Plus', mono: 'PS', plan: 'Essential', price: 9.99, cycle: 'monthly' },
  { key: 'm365', name: 'Microsoft 365', mono: '365', plan: 'Personal', price: 99.99, cycle: 'yearly' },
  { key: 'canva', name: 'Canva Pro', mono: 'Ca', plan: 'Pro', price: 15, cycle: 'monthly' },
];

export const presetByKey = (key: string | null | undefined) => PRESETS.find((p) => p.key === key);

export function monogram(name: string, key?: string | null): string {
  const p = presetByKey(key);
  if (p) return p.mono;
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase();
  return name.slice(0, 2).replace(/^./, (c) => c.toUpperCase());
}

export const CURRENCIES = ['USD', 'EUR', 'GBP', 'RWF', 'KES', 'UGX', 'TZS', 'NGN', 'ZAR', 'CAD', 'AUD', 'INR'];

/** Real logo for a preset (public/brands/<key>.svg); trademarks of their owners, used only to identify the service. */
export const brandLogo = (key?: string | null): string | null => (presetByKey(key) ? `/brands/${key}.svg` : null);
