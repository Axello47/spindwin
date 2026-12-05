import Link from 'next/link';
import { Mark } from './Mark';
import { DOWNLOAD_URL, GITHUB_URL, RELEASES_URL } from '@/lib/site';

export function Footer() {
  return (
    <footer className="ftr">
      <div className="wrap ftr-in">
        <div className="ftr-brand">
          <Link href="/" className="brand"><Mark size={28} /><span className="word">spindwin</span></Link>
          <p>A calm planner that checks in every morning, so your day never runs empty.</p>
        </div>
        <nav className="ftr-cols" aria-label="Footer">
          <div><h4>Product</h4><a href={DOWNLOAD_URL}>Download for Windows</a><a href="/#features">Features</a><a href="/android">Download for Android</a><a href="/beta">Join the beta</a></div>
          <div><h4>Resources</h4><a href={GITHUB_URL}>GitHub</a><a href={RELEASES_URL}>Releases</a><a href="/#faq">FAQ</a></div>
          <div><h4>Legal</h4><Link href="/terms">Terms &amp; Conditions</Link><Link href="/privacy">Privacy</Link></div>
        </nav>
      </div>
      <div className="wrap ftr-base"><span>© 2026 Spindwin</span><span>Made for busy days.</span></div>
    </footer>
  );
}
