import { invoke } from '@tauri-apps/api/core';
import { getOS, isTauri } from './platform';
import type { ReminderItem } from './reminders';

const ANDROID_IDS_KEY = 'spindwin:android-scheduled';

function hash32(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return Math.abs(h | 0) % 2_000_000_000 || 1;
}

export async function notificationsAllowed(): Promise<boolean> {
  if (isTauri) {
    const { isPermissionGranted } = await import('@tauri-apps/plugin-notification');
    return isPermissionGranted();
  }
  return typeof Notification !== 'undefined' && Notification.permission === 'granted';
}

export async function askNotifications(): Promise<boolean> {
  if (isTauri) {
    const { isPermissionGranted, requestPermission } = await import('@tauri-apps/plugin-notification');
    if (await isPermissionGranted()) return true;
    return (await requestPermission()) === 'granted';
  }
  if (typeof Notification === 'undefined') return false;
  if (Notification.permission === 'granted') return true;
  return (await Notification.requestPermission()) === 'granted';
}

export async function showNow(title: string, body: string) {
  if (isTauri) {
    const { sendNotification } = await import('@tauri-apps/plugin-notification');
    sendNotification({ title, body });
  } else if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
    new Notification(title, { body });
  }
}

let channelReady = false;

/** Hand the upcoming reminders to the OS. Desktop: the Rust loop. Android: OS-scheduled notifications. */
export async function deliverReminders(items: ReminderItem[]) {
  if (!isTauri) return;
  const os = await getOS();
  if (os === 'android' || os === 'ios') {
    const n = await import('@tauri-apps/plugin-notification');
    if (!(await n.isPermissionGranted())) return;
    if (!channelReady && os === 'android') {
      try { await n.createChannel({ id: 'reminders', name: 'Reminders and check-ins', importance: n.Importance.High }); } catch { /* exists */ }
      channelReady = true;
    }
    const prev: number[] = JSON.parse(localStorage.getItem(ANDROID_IDS_KEY) ?? '[]');
    if (prev.length) { try { await n.cancel(prev); } catch { /* none pending */ } }
    const next = items.slice(0, 60);
    const ids: number[] = [];
    for (const r of next) {
      const id = hash32(r.id);
      ids.push(id);
      n.sendNotification({ id, channelId: 'reminders', title: r.title, body: r.body, schedule: n.Schedule.at(new Date(r.at), false, true) });
    }
    localStorage.setItem(ANDROID_IDS_KEY, JSON.stringify(ids));
    return;
  }
  const horizon = Date.now() + 48 * 3600_000;
  await invoke('set_reminders', { reminders: items.filter((r) => r.at <= horizon) });
}
