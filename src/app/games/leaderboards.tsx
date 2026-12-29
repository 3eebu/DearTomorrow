'use client';

import {useRef, useState} from 'react';
import {games, leaderboard, type Category, type Results} from '@/lib/games';

const categories: Category[] = ['Worldwide', 'Regional', 'Couples'];
const empty: Results = {games, players: [], scores: []};

// Deliberately separate from the catalogue. Example games have no play links.
const example: Results = {
  games: [{id:'a', name:'Game 1'}, {id:'b', name:'Game 2'}, {id:'c', name:'Game 3'}],
  players: [
    {alias:'Maple', region:'Canada', team:'one'}, {alias:'Clover', region:'Canada', team:'one'},
    {alias:'Chai', region:'Pakistan', team:'two'}, {alias:'Biscuit', region:'Pakistan', team:'two'},
    {alias:'Poppy', region:'United Kingdom'}, {alias:'Pip', region:'United Kingdom'},
    {alias:'Noor', region:'Pakistan'},
  ],
  scores: [
    {alias:'Chai',game:'a',points:95}, {alias:'Maple',game:'a',points:65},
    {alias:'Biscuit',game:'a',points:55}, {alias:'Clover',game:'a',points:80},
    {alias:'Noor',game:'a',points:90}, {alias:'Pip',game:'a',points:75},
    {alias:'Chai',game:'b',points:60}, {alias:'Maple',game:'b',points:100},
    {alias:'Biscuit',game:'b',points:80}, {alias:'Clover',game:'b',points:75},
    {alias:'Noor',game:'b',points:80}, {alias:'Poppy',game:'b',points:40},
    {alias:'Biscuit',game:'c',points:90}, {alias:'Clover',game:'c',points:55},
    {alias:'Chai',game:'c',points:70}, {alias:'Maple',game:'c',points:35},
    {alias:'Pip',game:'c',points:85}, {alias:'Poppy',game:'c',points:100},
  ],
};

export function Leaderboards() {
  const [preview, showExample] = useState(false);
  const [category, selectCategory] = useState<Category>('Worldwide');
  const [game, selectGame] = useState('');
  const [region, selectRegion] = useState('');
  const picker = useRef<HTMLSelectElement>(null);
  const exampleButton = useRef<HTMLButtonElement>(null);
  const data = preview ? example : empty;
  const regions = Array.from(new Set(data.players.map(player => player.region))).sort();
  const area = region || regions[0] || '';
  const rows = leaderboard(data,{category, region:area, game:game || null});
  const unit = category === 'Couples' ? 'Couple' : 'Player';
  const gameTitle = data.games.find(g => g.id === game)?.name ?? 'All games';

  function toggleExample() {
    showExample(!preview);
    selectGame('');
    selectRegion('');
    requestAnimationFrame(() => (preview ? exampleButton : picker).current?.focus());
  }

  return <section className="dg-boards" aria-labelledby="board-title">
    <div className="dg-heading">
      <h2 className="dg-announcement" id="board-title">Leaderboards</h2>
      <div className="dg-controls" role="group" aria-label="Leaderboard scope">
        {categories.map(item => <button type="button" key={item} aria-pressed={category===item}
          onClick={()=>selectCategory(item)}>{item}</button>)}
        {category === 'Regional' && regions.length > 0 && <select aria-label="Region" value={area}
          onChange={event => selectRegion(event.target.value)}>
          {regions.map(name => <option key={name}>{name}</option>)}
        </select>}
      </div>
      {data.games.length > 0 ? <select ref={picker} aria-label="Choose a game" value={game}
        onChange={event => selectGame(event.target.value)}>
        <option value="">All games</option>
        {data.games.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
      </select> : <span>All games</span>}
    </div>
    <div className="dg-explanation">
      <p>{category==='Couples' ? 'Two partners enter as a team when both opt in and score.' :
        category==='Regional' ? 'Compare players who chose the same region.' : 'Compare players from around the world.'}
        {' '}{game ? 'Only the best score per player counts.' : 'The overall total adds up each player’s best score in every game.'}</p>
    </div>
    {preview && <div className="dg-example">
      <span>Example only · Fictional players and scores</span>
      <button type="button" onClick={toggleExample}>Close example</button>
    </div>}
    <div aria-live="polite" aria-atomic="true" className="dg-announcement">
      {preview?'Example. ':''}{category}, {gameTitle}{category==='Regional'&&area?', '+area:''}. {rows.length} entries.
    </div>
    {rows.length ? <table aria-label={(preview?'Example ':'')+category+' leaderboard, '+gameTitle}>
      <thead><tr><th scope="col">Rank</th><th scope="col">{unit}</th><th scope="col">Points</th></tr></thead>
      <tbody>{rows.map(row=><tr key={row.names[0]} data-rank={row.rank}>
        <td>{row.rank}</td><th scope="row">{row.names.join(' & ')}</th>
        <td>{row.points.toLocaleString('en')}</td>
      </tr>)}</tbody>
    </table> : <div className="dg-empty">
      <h3>{category==='Couples'?'No couples ranked yet':category==='Regional'?'No regional scores yet':'No scores yet'}</h3>
      <p>Live rankings aren’t available yet. You can explore the scoring with example players.</p>
      {!preview&&<button ref={exampleButton} type="button" onClick={toggleExample}>View an example <span aria-hidden="true">↗</span></button>}
    </div>}
  </section>;
}
