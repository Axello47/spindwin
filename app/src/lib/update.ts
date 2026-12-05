// In-app updates.
// Windows: Tauri updater (signed latest.json on GitHub Releases), installs and restarts.
// Android: no store, so we read SITE_URL/version.json; the native bridge (MainActivity.kt,
// window.SpindwinApk) downloads the APK in-app and opens the system installer, which
// installs it over the old one because both are signed with the same key.
import { create } from 'zustand';
import { APP_VERSION, SITE_URL, getOS, isTauri, openExternal } from './platform';

interface UpdateState {
  available: { version: string; notes?: string } | null;
  busy: boolean;
  progress: number | null;
  /** Android only: waiting for "allow installs from Spindwin", or an error message. */
  note: string | null;
  install: (() => Promise<void>) | null;
  dismissed: boolean;
  dismiss(): void;
}

export const useUpdate = create<UpdateState>((set) => ({
  available: null,
  busy: false,
  progress: null,
  note: null,
  install: null,
  dismissed: false,
  dismiss: () => set({ dismissed: true }),
}));

export function newer(a: string, b: string) {
  const pa = a.split('.').map(Number), pb = b.split('.').map(Number);
  for (let i = 0; i < 3; i++) { if ((pa[i] ?? 0) !== (pb[i] ?? 0)) return (pa[i] ?? 0) > (pb[i] ?? 0); }
  return false;
}

async function checkDesktop() {
  const { check } = await import('@tauri-apps/plugin-updater');
  const update = await check();
  if (!update) return;
  useUpdate.setState({
    available: { version: update.version, notes: update.body ?? undefined },
    install: async () => {
      useUpdate.setState({ busy: true, progress: 0 });
      let total = 0, got = 0;
      await update.downloadAndInstall((e) => {
        if (e.event === 'Started') total = e.data.contentLength ?? 0;
        if (e.event === 'Progress') { got += e.data.chunkLength; if (total) useUpdate.setState({ progress: got / total }); }
      });
      const { relaunch } = await import('@tauri-apps/plugin-process');
      await relaunch();
    },
  });
}

async function checkAndroid() {
  const res = await fetch(`${SITE_URL}/version.json`, { cache: 'no-store' });
  if (!res.ok) return;
  const v = (await res.json()) as { version: string; apk: string; notes?: string };
  if (!newer(v.version, APP_VERSION)) return;
  const bridge = (window as unknown as { SpindwinApk?: AndroidBridge }).SpindwinApk;
  const apk = `https://github.com/Axello47/spindwin/releases/download/v${v.version}/Spindwin-android-arm64.apk`;
  useUpdate.setState({
    available: { version: v.version, notes: v.notes },
    install: bridge
      ? async () => { useUpdate.setState({ busy: true, progress: 0, note: null }); bridge.downloadAndInstall(apk); }
      : async () => { await openExternal(v.apk); }, // builds before 0.3.3
  });
}

interface AndroidBridge { downloadAndInstall(url: string): void; installDownloaded(): boolean }
type BridgeEvent = { progress?: number; state?: 'permission' | 'installing' | 'error'; message?: string };

// Events from MainActivity.kt while the APK downloads and installs.
(window as unknown as { __spindwinApk?: (e: BridgeEvent) => void }).__spindwinApk = (e) => {
  if (typeof e.progress === 'number') useUpdate.setState({ busy: true, progress: e.progress, note: null });
  else if (e.state === 'installing') useUpdate.setState({ busy: false, progress: null, note: null });
  else if (e.state === 'permission') {
    useUpdate.setState({ busy: false, progress: null, note: 'Allow installs from Spindwin, then come back.' });
    // Back from Android settings: try the install again.
    const retry = () => {
      if (document.visibilityState !== 'visible') return;
      document.removeEventListener('visibilitychange', retry);
      (window as unknown as { SpindwinApk?: AndroidBridge }).SpindwinApk?.installDownloaded();
    };
    document.addEventListener('visibilitychange', retry);
  } else if (e.state === 'error') useUpdate.setState({ busy: false, progress: null, note: e.message ?? 'Update failed. Try again.' });
};

let started = false;
export function startUpdateChecks() {
  if (started || !isTauri) return;
  started = true;
  const run = async () => {
    try {
      const os = await getOS();
      if (os === 'windows' || os === 'macos' || os === 'linux') await checkDesktop();
      else if (os === 'android') await checkAndroid();
    } catch (e) {
      console.warn('[update] check failed', e);
    }
  };
  void run();
  window.setInterval(() => { if (!useUpdate.getState().available) void run(); }, 6 * 60 * 60 * 1000);
}
