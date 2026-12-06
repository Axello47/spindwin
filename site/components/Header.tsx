'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Mark, DiscordIcon, GitHubIcon, WindowsIcon } from './Mark';
import { DISCORD_URL, DOWNLOAD_URL, GITHUB_URL } from '@/lib/site';
import { ThemeToggle } from './Theme';

export function Header() {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 24);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  return (
    <header className="hdr" data-scrolled={scrolled}>
      <div className="hdr-in">
        <Link href="/" className="brand" aria-label="Spindwin home">
          <Mark size={30} />
          <span className="word">spindwin</span>
          <span className="beta-tag">Beta</span>
        </Link>
        <nav className="hdr-nav" aria-label="Sections">
          <a href="/#features">Features</a>
          <a href="/#day">How it works</a>
          <Link href="/tools">Free tools</Link>
          <Link href="/guides">Guides</Link>
          <a href="/#faq">FAQ</a>
        </nav>
        <div className="hdr-cta">
          <ThemeToggle />
          <a className="icon-link" href={DISCORD_URL} target="_blank" rel="noopener noreferrer" aria-label="Join the Spindwin Discord"><DiscordIcon size={20} /></a>
          <a className="icon-link" href={GITHUB_URL} aria-label="Spindwin on GitHub"><GitHubIcon /></a>
          <a className="btn btn-ink" href={DOWNLOAD_URL}><WindowsIcon /><span className="lbl-long">Download for Windows</span><span className="lbl-short">Download</span></a>
        </div>
      </div>
    </header>
  );
}
