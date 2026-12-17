import Image from 'next/image';
import { editions, type Edition } from './editions';

type Keepsake = Extract<Edition, { id: 'keepsake' }>;

function Nameplate() {
  return (
    <div className="nameplate">
      <span />
      Dear Tomorrow.
      <span />
    </div>
  );
}

function Story({ paper }: { paper: Keepsake }) {
  return (
    <div className="bodycopy">
      {paper.article.map((paragraph, i) => (
        <p key={paragraph}>
          {paragraph}
          {i === 0 && (
            <>
              {' '}
              <i>{paper.sign}</i>
            </>
          )}
        </p>
      ))}
    </div>
  );
}

function Inside({ paper, plain = false }: { paper: Keepsake; plain?: boolean }) {
  return (
    <section className={plain ? 'transcript' : 'inside'}>
      <div className="smallhead">
        <span>{paper.edition.toUpperCase()}</span>
        <em>Dear Tomorrow.</em>
        <span>PAGE 02</span>
      </div>
      <div className="innergrid">
        <div>
          <div className="byline">From the editor &nbsp; · &nbsp; continued</div>
          <h3>{paper.continuation}</h3>
          <div className="bodycopy">
            {paper.postscript.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>
        </div>
        <div>
          <div className="byline">Local news</div>
          <h3>{paper.localTitle}</h3>
          <p>{paper.local}</p>
          <div className="byline">Small ads</div>
          <p>
            <b>FOR TRADE</b> &nbsp;{paper.advert}
          </p>
        </div>
      </div>
      <div className="mail">
        <b>Letters to the editor</b>
        <span>
          {paper.letter} &nbsp; <i>{paper.reply}</i>
        </span>
      </div>
    </section>
  );
}

function Front({ paper, preview = false }: { paper: Keepsake; preview?: boolean }) {
  return (
    <div className="newsFace" aria-hidden={preview}>
      <Nameplate />
      <div className="datebar">
        <span>VOL. IV &nbsp; • &nbsp; No. {paper.issue}</span>
        <b>{paper.edition}</b>
        <span>{paper.date.toUpperCase()}</span>
      </div>
      <div className="leadbox">
        <div className="featuretext">
          <div className="byline">A letter from the editor</div>
          <h2>{paper.title}</h2>
          <p className="deck">
            {paper.deck[0]}
            <br />
            {paper.deck[1]}
          </p>
        </div>
        <figure className="portrait">
          <Image unoptimized loading="eager" width={1254} height={1254} src={paper.art} alt={paper.caption} />
          <span aria-hidden="true">?</span>
        </figure>
      </div>
      <Story paper={paper} />
      <div className="footline">
        <b>INSIDE</b>
        <i>Letters to the editor</i>
        <span>✦</span>
        <i>Local news</i>
        <span>✦</span>
        <i>Small ads</i>
        <b>01</b>
      </div>
    </div>
  );
}

function Facts({ paper, expanded = false }: { paper: Edition; expanded?: boolean }) {
  return (
    <div className={expanded ? 'datebar' : 'details'}>
      <span>
        Vol. IV · No. {paper.issue}
        <br />
        {paper.date}
      </span>
      {expanded ? <b>{paper.edition}</b> : <em>{paper.edition}</em>}
      <span>
        {paper.weather}
        <br />
        Lahore
      </span>
    </div>
  );
}

function Cover({ paper }: { paper: Edition }) {
  if (paper.id === 'keepsake') return <Front paper={paper} preview />;
  return (
    <div className="sheet" aria-hidden="true">
      <div className="masthead">Dear Tomorrow.</div>
      <Facts paper={paper} />
      <div className="feature">
        <div>
          <div className="headline">{paper.title}</div>
          <div className="story">{paper.article}</div>
        </div>
        <div className="art" style={{ backgroundImage: `url(${paper.art})` }} />
      </div>
      <div className="columns">
        {paper.id === 'little' && paper.article} {paper.postscript}
      </div>
    </div>
  );
}

export function Papers() {
  return (
    <div className="stack">
      {editions.map((paper) => (
        <div className="paper" key={paper.id} data-edition={paper.id}>
          <Cover paper={paper} />
          <button
            type="button"
            className="inspect"
            aria-label={`Open ${paper.edition} — ${paper.title}`}
            aria-describedby="paper-instructions"
          />
        </div>
      ))}
      <div className="paperFocus" hidden />
    </div>
  );
}

export function PrintedEdition({ paper }: { paper: Edition }) {
  if (paper.id === 'keepsake')
    return (
      <>
        <Front paper={paper} />
        <Inside paper={paper} />
      </>
    );
  return (
    <section className="newsFace secondary">
      <Nameplate />
      <Facts paper={paper} expanded />
      <h2>{paper.title}</h2>
      <div
        className="engraving"
        role="img"
        aria-label={paper.caption}
        style={{ backgroundImage: `url(${paper.art})` }}
      />
      <div className="dispatch">
        <p>{paper.article}</p>
        <p>{paper.postscript}</p>
      </div>
      <div className="end">✦</div>
    </section>
  );
}

export function TextEdition({ paper }: { paper: Edition }) {
  return (
    <>
      <div className="top">
        Dear Tomorrow.
        <br />
        {paper.edition}
      </div>
      <h2>{paper.title}</h2>
      {paper.id === 'keepsake' ? (
        <>
          <p className="deck">{paper.deck.join(' ')}</p>
          <Story paper={paper} />
          <Inside paper={paper} plain />
        </>
      ) : (
        <>
          <p>{paper.article}</p>
          <p>{paper.postscript}</p>
        </>
      )}
    </>
  );
}

export function EditionList() {
  return (
    <dialog id="indexBox" aria-labelledby="indexHeading">
      <h2 id="indexHeading">
        All editions
        <button type="button" id="closeIndex" aria-label="Close edition list">
          ×
        </button>
      </h2>
      <div id="issues">
        {[...editions]
          .sort((a, b) => Number(b.id === 'keepsake') - Number(a.id === 'keepsake'))
          .map((paper) => (
            <button type="button" key={paper.id} data-story={paper.id}>
              <span
                className="engraving"
                aria-hidden="true"
                style={{ backgroundImage: `url(${paper.art})` }}
              />
              <span>
                <small>{paper.edition}</small>
                {paper.title}
              </span>
            </button>
          ))}
      </div>
    </dialog>
  );
}
