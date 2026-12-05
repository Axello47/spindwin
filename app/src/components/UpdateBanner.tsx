import { Download, X } from 'lucide-react';
import { useEffect } from 'react';
import { guessOS } from '../lib/platform';
import { startUpdateChecks, useUpdate } from '../lib/update';

export function UpdateBanner() {
  const { available, busy, progress, note, install, dismissed, dismiss } = useUpdate();
  useEffect(() => { startUpdateChecks(); }, []);
  if (!available || dismissed || !install) return null;
  const android = guessOS() === 'android';
  const label = busy
    ? progress != null ? `Downloading ${Math.round(progress * 100)}%` : 'Installing…'
    : android ? 'Update' : 'Update and restart';
  return (
    <div className="update-banner" role="status">
      <Download size={18} aria-hidden="true" />
      <span className="update-msg">{note ?? <><b>Spindwin {available.version}</b> is ready.</>}</span>
      <button type="button" className="update-go" disabled={busy} onClick={() => void install().catch(() => useUpdate.setState({ busy: false, progress: null }))}>{label}</button>
      {!busy && <button type="button" className="update-x" aria-label="Later" onClick={dismiss}><X size={16} /></button>}
    </div>
  );
}
