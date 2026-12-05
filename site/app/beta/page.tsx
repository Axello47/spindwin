import type { Metadata } from 'next';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { JoinBeta } from '@/components/JoinBeta';
import { ANDROID_URL, DISCORD_URL, DOWNLOAD_URL } from '@/lib/site';

export const metadata: Metadata = { title: 'Beta access · Spindwin' };

export default function Beta() {
  return (
    <>
      <Header />
      <main className="legal">
        <div className="wrap legal-in">
          <div className="legal-head">
            <h1>Get into the beta</h1>
            <p className="legal-meta">Spindwin is free while it’s in private beta.</p>
          </div>
          <div className="legal-body">
            <h2>Get your code</h2>
            <p>Enter your email and we’ll send you a personal beta code right away.</p>
            <JoinBeta id="beta" />
            <h2>1. Install the app</h2>
            <p><a href={DOWNLOAD_URL}>Windows installer (.exe)</a> · <a href={ANDROID_URL}>Android (.apk)</a></p>
            <p>On Android, your phone will ask once to allow installs from your browser. Updates arrive inside the app, so you never need to uninstall.</p>
            <h2>2. Sign in</h2>
            <p>Create an account with your email. The app can email you a beta code too.</p>
            <h2>3. Enter your code</h2>
            <p>Codes look like <b>SPIN-XXXX-XXXX</b> and unlock your account for good, on every device.</p>
            {DISCORD_URL && <><h2>Join the community</h2><p><a className="btn btn-line btn-lg" href={DISCORD_URL}>Join the Discord</a></p></>}
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
