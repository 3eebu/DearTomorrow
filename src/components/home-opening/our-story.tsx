import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { AboutKeepsake, MusicKeepsake } from '../about-keepsake';
import styles from './our-story.module.css';

export function OurStory() {
  const recording = 'about/javeda-zindagi.mp3';
  const audioSource = existsSync(join(process.cwd(), 'public', recording)) ? `/${recording}` : undefined;

  return (
    <section id="our-story" tabIndex={-1} className={styles.dedication} aria-labelledby="dedication-title">
      <div id="dt-discover" className={styles.heading} data-reveal>
        <p className={styles.kicker}>Our story</p>
        <h2 id="dedication-title">Made for a <em>very special woman.</em></h2>
      </div>
      <div className={styles.letter}>
        <AboutKeepsake>
          <p>I created Dear Tomorrow because I&apos;m deeply in love with an incredible woman. I wanted to make something just for her. Somewhere we could keep our memories, remember all our little firsts, and create something beautiful that would always belong to us.</p>
          <p>But I know our story isn&apos;t the only one. I know there are people out there who love someone just as deeply, and I wanted them to have something like this too.</p>
          <p>So, whoever brought you here, I hope Dear Tomorrow helps you make them feel as special as they are to you.</p>
        </AboutKeepsake>
        <p className={styles.closing}>Some stories change your life. Mine inspired me to build something that could hold ours.</p>
        {audioSource && <MusicKeepsake source={audioSource} />}
      </div>
    </section>
  );
}
