import { Header } from './Header';
import { Footer } from './Footer';

export function Legal({ title, updated, summary, toc, children }: {
  title: string; updated: string; summary?: React.ReactNode; toc?: { id: string; title: string }[]; children: React.ReactNode;
}) {
  return (
    <>
      <Header />
      <main className="legal">
        <div className={`wrap legal-in${toc ? ' has-toc' : ''}`}>
          <div className="legal-head">
            <h1>{title}</h1>
            <p className="legal-meta">Last updated {updated} · Applies to the Spindwin beta</p>
          </div>
          {toc && (
            <nav className="legal-toc" aria-label="On this page">
              <p className="legal-toc-h">On this page</p>
              <ol>{toc.map((t) => <li key={t.id}><a href={`#${t.id}`}>{t.title}</a></li>)}</ol>
            </nav>
          )}
          <div className="legal-body">
            {summary && (
              <div className="legal-summary">
                <p className="legal-summary-h">The short version</p>
                {summary}
                <p className="legal-summary-foot">This summary helps you read the terms. The full text below is what applies.</p>
              </div>
            )}
            <p className="legal-flag">Plain-language terms written for Spindwin. They haven’t been reviewed by a lawyer yet, so treat them as a draft, not legal advice.</p>
            {children}
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
