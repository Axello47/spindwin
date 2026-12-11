/**
 * Spindwin sounds. Taps and the "Classic" alarm are synthesized with Web Audio; the other reminder sounds
 * are two-ring MP3s in public/sounds (our own, plus CC0 ones from github.com/akx/Notifications).
 * The same files sit in Android res/raw as sw_<id>.mp3 for notifications while the app is closed.
 */
const KEY_UI = 'spindwin:sound-ui';
const KEY_ALARM = 'spindwin:sound-alarm';

export const REMINDER_SOUNDS = [
  ['classic', 'Classic'], ['bell', 'Spindwin Bell'], ['marimba', 'Spindwin Marimba'], ['reverie', 'Reverie'],
  ['enharpment', 'Enharpment'], ['belligerent', 'Belligerent'], ['calm', 'Calm'], ['doorbell', 'Doorbell'],
  ['flit_flute', 'Flit Flute'], ['glass', 'Glass'], ['information_bell', 'Information Bell'], ['jinja2', 'Jinja'],
  ['newsflash_bright', 'Newsflash'], ['ponderous', 'Ponderous'], ['unstrung', 'Unstrung'],
] as const;
const KEY_TONE = 'spindwin:sound-tone';

export const soundPrefs = {
  get tone(): string {
    const v = localStorage.getItem(KEY_TONE);
    return REMINDER_SOUNDS.some(([id]) => id === v) ? v! : 'classic';
  },
  set tone(v: string) { localStorage.setItem(KEY_TONE, v); },
  get ui() { return localStorage.getItem(KEY_UI) !== '0'; },
  set ui(v: boolean) { localStorage.setItem(KEY_UI, v ? '1' : '0'); },
  get alarm() { return localStorage.getItem(KEY_ALARM) !== '0'; },
  set alarm(v: boolean) { localStorage.setItem(KEY_ALARM, v ? '1' : '0'); },
};

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
function audio(): AudioContext | null {
  try {
    if (!ctx) {
      ctx = new AudioContext();
      master = ctx.createGain();
      master.gain.value = 0.9;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch { return null; }
}

/** One soft sine/triangle note with a fast attack and exponential decay. */
function note(freq: number, at: number, dur: number, vol: number, type: OscillatorType = 'sine', glideTo?: number) {
  const a = audio();
  if (!a || !master) return;
  const t = a.currentTime + at;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (glideTo) o.frequency.exponentialRampToValueAtTime(glideTo, t + dur * 0.6);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + dur + 0.02);
}

let player: HTMLAudioElement | null = null;
/** Plays the picked MP3 (with a vibration on phones). False when "Classic" is picked. */
function playTone(): boolean {
  navigator.vibrate?.([200, 120, 200]);
  const id = soundPrefs.tone;
  player?.pause();
  if (id === 'classic') return false;
  player = new Audio(`/sounds/${id}.mp3`);
  void player.play().catch(() => {});
  return true;
}

let lastTap = 0;
export const sfx = {
  /** Barely-there tick for buttons and tabs. Throttled so fast clicking never stacks. */
  tap() {
    if (!soundPrefs.ui) return;
    const n = performance.now();
    if (n - lastTap < 45) return;
    lastTap = n;
    note(1850, 0, 0.035, 0.05, 'triangle', 1400);
  },
  /** Task checked off: two rising notes. */
  done() {
    if (!soundPrefs.ui) return;
    note(880, 0, 0.12, 0.09);
    note(1318.5, 0.07, 0.22, 0.09);
  },
  /** Timer started / stopped. */
  start() { if (soundPrefs.ui) { note(660, 0, 0.09, 0.08); note(990, 0.05, 0.14, 0.07); } },
  stop() { if (soundPrefs.ui) { note(990, 0, 0.09, 0.07); note(660, 0.05, 0.16, 0.08); } },
  /** Gentle chime for reminders that fire while the app is open. */
  chime() {
    if (!soundPrefs.alarm || playTone()) return;
    [784, 1046.5, 1318.5].forEach((f, i) => note(f, i * 0.12, 0.6, 0.12));
  },
  /** Something ended (event, timed block): three rounds of a bright two-tone bell. */
  alarm(rounds = 3) {
    if (!soundPrefs.alarm || playTone()) return;
    for (let r = 0; r < rounds; r++) {
      const at = r * 0.9;
      note(1046.5, at, 0.35, 0.16);
      note(1567.98, at + 0.16, 0.5, 0.16);
      note(2093, at + 0.16, 0.5, 0.04); // shimmer
    }
  },
};

/** Soft tick on every button, tab and switch press (pointer and keyboard Enter/Space via click). */
export function initTapSounds() {
  const on = (e: Event) => {
    const el = (e.target as Element | null)?.closest?.('button, [role="tab"], [role="switch"], a[href], summary, input[type="checkbox"]');
    if (!el || (el as HTMLButtonElement).disabled || el.closest('[data-silent]')) return;
    sfx.tap();
  };
  document.addEventListener('click', on, { capture: true });
  return () => document.removeEventListener('click', on, { capture: true });
}
