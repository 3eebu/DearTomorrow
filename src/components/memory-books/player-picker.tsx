import { songPlayers, type SongPlayer } from '@/lib/memory-books';
import { Cassette, Radio } from './portable-players';
import s from './illustrated-sound.module.css';

const names = { vinyl:'Vinyl', cassette:'Cassette', radio:'Radio' };

export function PlayerPicker({ title, value, disabled, onChoose }: {
  title?: string; value: SongPlayer | 'ticket'; disabled?: boolean; onChoose: (style: SongPlayer) => void;
}) {
  return <section className={s.picker} aria-label="Song player">
    <p>{title === undefined ? 'Player for a new song' : 'Player for “' + (title || 'Our song') + '”'}</p>
    <div>{songPlayers.map(style =>
      <button type="button" key={style} disabled={disabled} aria-pressed={value === style}
        onClick={() => { if (value !== style) onChoose(style); }}>
        <span className={s.mini} aria-hidden>
          {style === 'cassette' ? <Cassette title="Side A" progress={.32} running={false} duration={0}/> :
            style === 'radio' ? <Radio progress={.65} volume={70}/> :
            <span className={s.deck}><span className={s.wood}/><span className={s.rim}><span className={s.disc}/></span>
              <i className={s.pivot}/><i className={s.arm}/></span>}
        </span>
        {names[style]}
      </button>)}</div>
  </section>;
}
