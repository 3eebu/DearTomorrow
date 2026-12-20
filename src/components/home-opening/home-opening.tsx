import Link from 'next/link';
import { NewspaperStack } from './newspaper-stack';
import { OurStory } from './our-story';
import styles from './home-opening.module.css';

function TeaCup() {
  return <div className={styles.cup} aria-hidden="true">
    <svg viewBox="0 0 200 200" focusable="false">
      <defs>
        <path id="home-saucer" d="M38 146 A78 78 0 0 0 138 168" />
        <filter id="home-mist" x="-100%" y="-80%" width="300%" height="260%">
          <feGaussianBlur stdDeviation="2.1" />
        </filter>
      </defs>
      <text fill="#754131" opacity=".78" textAnchor="middle">
        <textPath href="#home-saucer" startOffset="54%">Padu&apos;s Tea Time</textPath>
      </text>
    </svg>
    <svg className={styles.steam} viewBox="0 0 200 200" focusable="false">
      <path fill="none" stroke="#fff9ee" strokeLinecap="round" filter="url(#home-mist)"
        strokeWidth="3.7" d="M89 94 C104 78 74 71 86 52 S95 31 80 18" />
    </svg>
    <svg className={styles.steam} viewBox="0 0 200 200" focusable="false">
      <path fill="none" stroke="#fff9ee" strokeLinecap="round" filter="url(#home-mist)"
        strokeWidth="3" d="M105 92 C94 79 120 68 105 49 S101 25 105 20" />
    </svg>
  </div>;
}

export function HomeOpening() {
  return <div className={styles.opening}>
    <section className={styles.hero} aria-labelledby="dt-hero-title">
      <div className={styles.branch} aria-hidden="true" />
      <div className={styles.copy}>
        <h1 id="dt-hero-title">Some words<br />are worth<br /><em>waiting for.</em></h1>
        <p className={styles.lead}>
          <span>A place to leave love in the little things.</span>{' '}
          <span>To hold on to your favorite moments.</span>{' '}
          <span>To build a story that feels like home.</span>
        </p>
        <div className={styles.actions}>
          <Link className={styles.write} href="/letters">
            <svg viewBox="0 0 32 32" fill="currentColor" aria-hidden="true">
              <path d="M2 31 9 19C10 12 19 5 31 1Q29 9 23 14L17 15L21 16Q17 22 10 22L5 30ZM8 24Q17 14 26 6Q15 13 8 24"/>
            </svg>
            Write your first letter
          </Link>
          <a className={styles.look} href="#our-story">Take a look around</a>
        </div>
        <p className={styles.disclosure}>Guest keepsakes save in this browser.{' '}
          <Link href="/privacy#storage-and-backups">Storage and backups</Link>
        </p>
      </div>
      <div className={styles.environment}>
        <div className={styles.floor} aria-hidden="true" />
        <div className={styles.desk} aria-hidden="true" />
        <div className={styles.linen} aria-hidden="true" />
        <TeaCup />
        <NewspaperStack />
      </div>
    </section>
    <OurStory />
  </div>;
}
