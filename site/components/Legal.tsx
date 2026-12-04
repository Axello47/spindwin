import { Header } from './Header';
import { Footer } from './Footer';

export function Legal({ title, updated, children }: { title: string; updated: string; children: React.ReactNode }) {
  return (
    <>
      <Header />
      <main className="legal">
        <div className="wrap legal-in">
          <h1>{title}</h1>
          <p className="legal-meta">Last updated {updated}</p>
          <p className="legal-flag">Plain-language template written for Spindwin. It hasn’t been reviewed by a lawyer yet, so treat it as a draft, not legal advice.</p>
          {children}
        </div>
      </main>
      <Footer />
    </>
  );
}
