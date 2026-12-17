import Link from "next/link";
import type { ReactNode } from "react";

export function InformationShell({children, className}:{children:ReactNode; className?: string}) {
  return (
    <div className={className ? `info-root ${className}` : 'info-root'}>
      <a className="info-skip" href="#main-content">Skip to content</a>
      <div className="info-topline">DEAR TOMORROW · AN INTERACTIVE PREVIEW</div>
      <main id="main-content">{children}</main>
      <footer className="info-footer">
        <div>
          <Link href="/" className="info-brand">Dear <em>Tomorrow.</em></Link>
          <p>Some words are worth waiting for.</p>
        </div>
        <nav aria-label="Footer navigation">
          <Link href="/">Home</Link>
          <Link href="/#our-story">Our Story</Link>
          <Link href="/privacy#storage-and-backups">Storage and backups</Link>
          <Link href="/#keepsakes">Keepsakes</Link>
          <Link href="/privacy">Privacy</Link>
          <Link href="/terms">Service information</Link>
        </nav>
        <small>© Dear Tomorrow · Currently in preview</small>
      </footer>
    </div>
  );
}
