import Link from 'next/link';
import { NewspaperStack } from './newspaper-stack';
import { editions } from './editions';
import styles from './home-opening.module.css';
import print from './newspaper.module.css';

function Newspaper({ paper }: { paper: typeof editions[number] }) {
  return <div className={print.paper} data-edition={paper.id}>
    <div className={print.sheet}>
      <div className={print.masthead}>Dear Tomorrow.</div>
      <div className={print.details}>
        <span>Vol. IV · No. {paper.issue}<br />{paper.date}</span>
        <em>{paper.edition}</em>
        <span>{paper.weather}<br />Lahore</span>
      </div>
      <div className={print.feature}>
        <div>
          <div className={print.headline}>{paper.title}</div>
          <div className={print.story}>{paper.article}</div>
        </div>
        <div className={print.art} style={{backgroundImage: `url(${paper.art})`}} />
      </div>
      <div className={print.columns}>{paper.id === 'little' && paper.article} {paper.postscript}</div>
      {paper.id === 'keepsake' && <div className={print.supplement}>
        <div className={print.letter} />
        <div><b>Crossword</b><br />1. A shared moment (6)<br />2. Kept in a book (4)<br />3. Feels like home (4)<br />4. You and me (2)</div>
        <div className={print.puzzle} />
      </div>}
    </div>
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
          <a className={styles.look} href="#dt-discover">Take a look around</a>
        </div>
        <p className={styles.disclosure}>Guest keepsakes save in this browser.{' '}
          <Link href="/how-it-works#storage-and-backups">Storage and backups</Link>
        </p>
      </div>
      <div className={styles.environment}>
        <div className={styles.floor} aria-hidden="true" />
        <div className={styles.desk} aria-hidden="true" />
        <div className={styles.linen} aria-hidden="true" />
        <div className={styles.cup} aria-hidden="true" />
        <NewspaperStack>
          {editions.map(paper => <Newspaper key={paper.id} paper={paper} />)}
        </NewspaperStack>
      </div>
    </section>
    <section id="dt-discover" className={styles.welcome} aria-labelledby="welcome-heading">
      <div data-reveal>
        <span className="dt-overline">COME IN. MAKE YOURSELF AT HOME.</span>
        <h2 id="welcome-heading">For all the things<br /><em>you never want to lose.</em></h2>
      </div>
      <div className={styles.intro} data-reveal>
        <p>Not everything meaningful needs to be posted, shared or announced. Some things are just for the two of you.</p>
        <p>Dear Tomorrow is being made for those things — the words, the firsts, the ordinary afternoons that somehow become everything.</p>
        <Link href="/about" className="dt-text-action">Why I started Dear Tomorrow <span aria-hidden="true">↗</span></Link>
      </div>
    </section>
  </div>;
}
