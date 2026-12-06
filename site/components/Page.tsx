import Link from 'next/link';
import { Header } from './Header';
import { Footer } from './Footer';
import { WindowsIcon } from './Mark';
import { DOWNLOAD_URL, SITE_URL } from '@/lib/site';
import type { Entry } from '@/lib/content';

/** Shell for tools and guides: header, a readable column, footer. */
export function Page({ kicker, title, lede, wide, children }: {
  kicker: string; title: string; lede: React.ReactNode; wide?: boolean; children: React.ReactNode;
}) {
  return (
    <>
      <Header />
      <main className={`pg${wide ? ' pg-wide' : ''}`}>
        <div className="wrap pg-in">
          <header className="pg-head">
            <p className="pg-kicker">{kicker}</p>
            <h1>{title}</h1>
            <p className="pg-lede">{lede}</p>
          </header>
          {children}
        </div>
      </main>
      <Footer />
    </>
  );
}

/** The quiet pitch at the end of every tool and guide. */
export function GetSpindwin({ title, body }: { title: string; body: string }) {
  return (
    <aside className="cta-card" aria-label="Get Spindwin">
      <div>
        <h2>{title}</h2>
        <p>{body}</p>
      </div>
      <div className="cta-actions">
        <a className="btn btn-paper" href={DOWNLOAD_URL}><WindowsIcon /> Download for Windows</a>
        <Link className="cta-link" href="/android">Get it on Android</Link>
      </div>
    </aside>
  );
}

export function EntryList({ items }: { items: Entry[] }) {
  return (
    <ul className="entries">
      {items.map((e) => (
        <li key={e.href}>
          <Link href={e.href}>
            <h3>{e.title}</h3>
            <p>{e.blurb}</p>
            <span className="entry-more">{e.minutes ? `${e.minutes} min read` : 'Free, no sign-up'} <span aria-hidden="true">→</span></span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** schema.org markup so search engines understand the page. */
export function JsonLd({ data }: { data: Record<string, unknown> }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }} />;
}

export function articleLd(path: string, title: string, description: string, date = '2026-12-06') {
  return {
    '@context': 'https://schema.org', '@type': 'Article', headline: title, description,
    datePublished: date, dateModified: date, mainEntityOfPage: `${SITE_URL}${path}`,
    author: { '@type': 'Organization', name: 'Spindwin', url: SITE_URL },
    publisher: { '@type': 'Organization', name: 'Spindwin', logo: { '@type': 'ImageObject', url: `${SITE_URL}/favicon.svg` } },
  };
}

export function toolLd(path: string, name: string, description: string) {
  return {
    '@context': 'https://schema.org', '@type': 'WebApplication', name, description, url: `${SITE_URL}${path}`,
    applicationCategory: 'UtilitiesApplication', operatingSystem: 'Any', isAccessibleForFree: true,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  };
}
