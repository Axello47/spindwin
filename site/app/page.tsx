import { JoinBeta } from '@/components/JoinBeta';
import Link from 'next/link';
import Image from 'next/image';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { Motion } from '@/components/Motion';
import { FeatureTabs } from '@/components/FeatureTabs';
import { HeroFlux } from '@/components/Theme';
import { Mark, GitHubIcon, WindowsIcon } from '@/components/Mark';
import { DOWNLOAD_URL, GITHUB_URL, RELEASES_URL, VERSION } from '@/lib/site';

const DAY = [
  { t: '08:30', title: 'The check-in arrives', body: '“Hey, what do you wanna settle for today?” It shows up even when your calendar is empty.' },
  { t: '08:32', title: 'You settle three things', body: 'Type them the way you’d say them: “study chem 2h”, “gym tonight”, “reply to landlord”.' },
  { t: '09:00', title: 'Spindwin fits them in', body: 'Plan a range puts each task into a free gap between classes and shifts, with breaks in between.' },
  { t: '21:00', title: 'The evening wrap', body: '“3 of 4 settled.” Move what’s left to tomorrow in a minute and close the day.' },
];

const SUBS = [
  ['netflix', 'Netflix'], ['spotify', 'Spotify'], ['youtube', 'YouTube Premium'], ['disney', 'Disney+'], ['prime', 'Prime Video'],
  ['apple_music', 'Apple Music'], ['apple_tv', 'Apple TV+'], ['icloud', 'iCloud+'], ['google_one', 'Google One'], ['max', 'Max'],
  ['chatgpt', 'ChatGPT Plus'], ['gamepass', 'Game Pass'], ['psplus', 'PlayStation Plus'], ['m365', 'Microsoft 365'], ['canva', 'Canva Pro'],
];

/* Service logos are trademarks of their owners, shown only to identify the services. */
const Logo = ({ k, size = 40 }: { k: string; size?: number }) => (
  <span className="logo" style={{ width: size, height: size }}><img src={`/brands/${k}.svg`} alt="" width={size * 0.6} height={size * 0.6} loading="lazy" /></span>
);

const KINETIC = 'Spindwin keeps your calendar, breaks big work into small tasks, times every study block and shift, warns you before a subscription renews, and checks in every morning, even when nothing’s planned.';

const FAQ = [
  ['Is Spindwin free?', 'Yes. Spindwin is free, with no ads and no paid tier. The code is open on GitHub.'],
  ['Does it work offline?', 'Yes. Everything is saved on your device first and syncs when you’re back online. You can also use it without an account, and then your data never leaves your PC.'],
  ['What happens to my data?', 'If you sign in, your plans are stored in a Supabase database that only your account can read. We don’t sell data or show ads. See the Privacy page for details.'],
  ['Windows shows a SmartScreen warning. Is that normal?', 'Yes. Spindwin is new and not code-signed yet, so Windows doesn’t recognise it. Click “More info”, then “Run anyway”. The installer is built straight from the public GitHub code.'],
  ['How do I get Android?', 'Download the APK from this page on your phone and allow installs from your browser when asked. Updates arrive inside the app.'], ['How do I get a beta code?', 'Enter your email at the top of this page. Your personal code arrives in seconds. Codes are also dropped in our Discord.'],
  ['How do notifications work?', 'On Windows, Spindwin runs quietly in the tray and sends normal Windows notifications for events, tasks due, renewals and your daily check-ins. You choose the times in Settings.'],
  ['Can I use it without a Google account?', 'Yes. Sign up with any email and a password, or skip accounts entirely and keep everything on this device.'],
  ['How do I delete my account?', 'In Settings → Account → Delete account. It removes your profile and every plan, task, timer and subscription from our database straight away.'],
];

export default function Home() {
  const words = KINETIC.split(' ');
  return (
    <>
      <Header />
      <Motion />
      <main id="top">
        {/* ---------- Hero ---------- */}
        <section className="hero">
          <HeroFlux />
          <div className="wrap hero-in">
            <p className="hero-kicker" data-rise-after>Private beta · Windows · Android</p>
            <h1 className="hero-h" data-rise>
              <span className="line"><span>Settle your day</span></span>
              <span className="line"><span>before it settles you.</span></span>
            </h1>
            <p className="hero-sub" data-rise-after>Spindwin plans your day with you, times every task and study block, and checks in each morning so your day never runs empty.</p>
            <div className="hero-ctas" data-rise-after>
              <JoinBeta id="hero" />
            </div>
            <p className="hero-meta" data-rise-after>Free during the beta · We email you a code, the download links and our Discord · <a href={DOWNLOAD_URL}>Already have a code? Download</a> · <Link href="/terms">Terms</Link></p>
          </div>

          <div className="wrap stage">
            <div className="stage-frame">
              <Image src="/shots/today.png" alt="Spindwin's Today screen with a timeline, tasks and the next event" width={1440} height={900} priority sizes="(max-width: 1280px) 100vw, 1200px" />
            </div>
            <div className="frag frag-note" aria-hidden="true">
              <Mark size={34} />
              <div><b>Spindwin <span>· now</span></b><p>Hey, what do you wanna settle for today?</p></div>
            </div>
            <div className="frag frag-timer" aria-hidden="true">
              <span className="live">Studying</span>
              <b className="tnum">00:42:10</b>
              <span className="muted">Chemistry revision</span>
            </div>
            <div className="frag frag-renew" aria-hidden="true">
              <Logo k="netflix" />
              <div><b>Netflix renews in 3 days</b><p>$17.99 · monthly</p></div>
            </div>
          </div>
        </section>

        {/* ---------- How a day settles ---------- */}
        <section className="sec" id="day">
          <div className="wrap">
            <h2 className="sec-h">How a day settles</h2>
            <p className="sec-lede">One ordinary Tuesday, with a class at 10 and a shift at 18:00.</p>
            <ol className="day" data-reveal>
              {DAY.map((d) => (
                <li key={d.t}>
                  <time className="tnum">{d.t}</time>
                  <div><h3>{d.title}</h3><p>{d.body}</p></div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* ---------- Kinetic paragraph ---------- */}
        <section className="sec sec-kinetic">
          <div className="wrap">
            <p className="kinetic" data-kinetic>
              {words.map((w, i) => <span className="w" key={i}>{w} </span>)}
            </p>
          </div>
        </section>

        {/* ---------- Features ---------- */}
        <section className="sec" id="features">
          <div className="wrap">
            <h2 className="sec-h">Everything your day needs. Nothing it doesn’t.</h2>
            <FeatureTabs />
          </div>
        </section>

        {/* ---------- Subscriptions ---------- */}
        <section className="sec" id="subscriptions">
          <div className="wrap split">
            <div className="split-copy" data-reveal>
              <h2 className="sec-h">No more surprise renewals.</h2>
              <p className="sec-lede">Add Netflix, Spotify, ChatGPT or any of 15 popular services in one tap. Spindwin shows what every month costs and reminds you days before each renewal or trial ends, so you cancel on your terms.</p>
              <ul className="ticks">
                <li>Monthly and yearly totals at a glance</li>
                <li>Free trials flagged before they start charging</li>
                <li>Reminders 1 to 7 days ahead, per service</li>
              </ul>
            </div>
            <div className="renew-card" aria-label="Example renewal list">
              <div className="renew-strip" aria-hidden="true">
                {Array.from({ length: 30 }).map((_, i) => <i key={i} data-due={i === 1 || i === 3 ? 'soon' : [9, 14, 21, 27].includes(i) ? 'yes' : undefined} />)}
              </div>
              <ul className="renew-list">
                <li><Logo k="max" /><span><b>Max</b><small>Standard</small></span><em className="sig">Trial ends tomorrow</em><span className="p tnum">$16.99</span></li>
                <li><Logo k="netflix" /><span><b>Netflix</b><small>Standard</small></span><em className="sig">In 3 days</em><span className="p tnum">$17.99</span></li>
                <li><Logo k="spotify" /><span><b>Spotify</b><small>Individual</small></span><em>In 9 days</em><span className="p tnum">$11.99</span></li>
                <li><Logo k="m365" /><span><b>Microsoft 365</b><small>Personal · yearly</small></span><em>In 27 days</em><span className="p tnum">$99.99</span></li>
              </ul>
              <div className="renew-foot"><span>Monthly total</span><b className="tnum">$55.30</b></div>
            </div>
          </div>
          <div className="marquee" aria-label="Services with presets">
            <div className="marquee-track">
              {[...SUBS, ...SUBS].map(([k, n], i) => (
                <span className="mq-item" key={i} aria-hidden={i >= SUBS.length}><Logo k={k} />{n}</span>
              ))}
            </div>
          </div>
        </section>

        {/* ---------- Check-ins ---------- */}
        <section className="sec" id="checkins">
          <div className="wrap split split-rev">
            <div className="notes" aria-label="Example check-in notifications" data-reveal>
              <div className="note"><Mark size={30} /><div><b>Spindwin <span className="tnum">08:30</span></b><p>Hey, what do you wanna settle for today?</p></div></div>
              <div className="note"><Mark size={30} /><div><b>Spindwin <span className="tnum">14:45</span></b><p>Chemistry revision in 15 min · Library</p></div></div>
              <div className="note"><Mark size={30} /><div><b>Spindwin <span className="tnum">21:00</span></b><p>3 of 4 settled. Plan tomorrow in a minute?</p></div></div>
            </div>
            <div className="split-copy" data-reveal>
              <h2 className="sec-h">It checks in, so your day never runs empty.</h2>
              <p className="sec-lede">Most planners wait for you to open them. Spindwin comes to you: a short check-in every morning, a heads-up before each event, and an evening wrap. On a blank day it simply asks what you want to get done.</p>
              <p className="sec-lede">Haven’t opened it in a while? One gentle nudge, never a stream of them. You choose the times, or turn them off.</p>
            </div>
          </div>
        </section>

        {/* ---------- Download ---------- */}
        <section className="sec" id="download">
          <div className="wrap">
            <h2 className="sec-h">Get Spindwin</h2>
            <div className="dl" data-reveal>
              <div className="dl-card dl-main">
                <div className="dl-top"><WindowsIcon size={28} /><span className="badge">v{VERSION} beta</span></div>
                <h3>Windows</h3>
                <p>Windows 10 and 11, 64-bit. A small installer, no admin rights needed. Runs in the tray and starts with Windows if you want.</p>
                <a className="btn btn-ink btn-lg" href={DOWNLOAD_URL}>Download .exe</a>
                <p className="dl-note"><b>SmartScreen warning?</b> Spindwin isn’t code-signed yet. Click <i>More info</i>, then <i>Run anyway</i>.</p>
              </div>
              <div className="dl-card">
                <div className="dl-top"><svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.6 9.48 19.44 6.3a.38.38 0 0 0-.66-.38l-1.87 3.22a11.5 11.5 0 0 0-9.82 0L5.22 5.92a.38.38 0 0 0-.66.38L6.4 9.48A10.8 10.8 0 0 0 1 18h22a10.8 10.8 0 0 0-5.4-8.52ZM7 15.25a1.25 1.25 0 1 1 1.25-1.25A1.25 1.25 0 0 1 7 15.25Zm10 0A1.25 1.25 0 1 1 18.25 14 1.25 1.25 0 0 1 17 15.25Z"/></svg><span className="badge badge-soft">Beta</span></div>
                <h3>Android</h3>
                <p>The same app on your phone, with check-ins as real notifications. Installs straight from here, no Play Store needed.</p>
                <a className="btn btn-line btn-lg" href="/android">Download .apk</a>
              </div>
              <div className="dl-card">
                <div className="dl-top"><GitHubIcon size={28} /></div>
                <h3>Open source</h3>
                <p>Read the code, report a bug or suggest a feature. Every installer is built from the public repo.</p>
                <a className="btn btn-line btn-lg" href={GITHUB_URL}>Open GitHub</a>
              </div>
            </div>
          </div>
        </section>

        {/* ---------- FAQ ---------- */}
        <section className="sec" id="faq">
          <div className="wrap faq-wrap">
            <h2 className="sec-h">Questions</h2>
            <div className="faq">
              {FAQ.map(([q, a]) => (
                <details key={q}>
                  <summary>{q}<span className="pm" aria-hidden="true" /></summary>
                  <p>{a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* ---------- Final band ---------- */}
        <section className="band">
          <div className="wrap band-in">
            <svg className="ring" viewBox="0 0 400 400" data-ticks aria-hidden="true">
              {Array.from({ length: 24 }).map((_, i) => {
                const a = (i / 24) * Math.PI * 2 - Math.PI / 2;
                const r1 = i % 6 === 0 ? 150 : 162, r2 = 180;
                return <line key={i} x1={200 + Math.cos(a) * r1} y1={200 + Math.sin(a) * r1} x2={200 + Math.cos(a) * r2} y2={200 + Math.sin(a) * r2} data-major={i % 6 === 0} />;
              })}
            </svg>
            <div className="band-copy">
              <h2>Your day, settled.</h2>
              <p>Free for Windows. Two minutes to install, one minute each morning.</p>
              <a className="btn btn-paper btn-lg" href={DOWNLOAD_URL}><WindowsIcon size={18} />Download for Windows</a>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
