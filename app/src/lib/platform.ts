// Where are we running? Native features are guarded by these so the UI also runs in a plain
// browser (used for design review and website screenshots).

export const isTauri = typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;

export type OS = 'windows' | 'android' | 'macos' | 'linux' | 'ios' | 'web';

let cached: OS | null = null;

export async function getOS(): Promise<OS> {
  if (cached) return cached;
  if (!isTauri) return (cached = 'web');
  try {
    const { platform } = await import('@tauri-apps/plugin-os');
    const p = platform();
    cached = (['windows', 'android', 'macos', 'linux', 'ios'].includes(p) ? p : 'web') as OS;
  } catch {
    cached = 'web';
  }
  return cached;
}

/** Synchronous best guess before getOS() resolves (UA based). */
export function guessOS(): OS {
  if (cached) return cached;
  const ua = navigator.userAgent.toLowerCase();
  if (!isTauri) return 'web';
  if (ua.includes('android')) return 'android';
  if (ua.includes('windows')) return 'windows';
  return 'web';
}

export const isDesktopTauri = () => isTauri && ['windows', 'macos', 'linux'].includes(guessOS());
export const isMobileTauri = () => isTauri && ['android', 'ios'].includes(guessOS());

export const SITE_URL = 'https://spindwin.vercel.app';
export const DISCORD_URL = 'https://discord.gg/Pr3wd7RyEF';
export const GITHUB_URL = 'https://github.com/Axello47/spindwin';
export const APP_VERSION = '0.4.0';

export async function openExternal(url: string) {
  if (isTauri) {
    const { openUrl } = await import('@tauri-apps/plugin-opener');
    await openUrl(url);
  } else {
    window.open(url, '_blank', 'noopener');
  }
}
