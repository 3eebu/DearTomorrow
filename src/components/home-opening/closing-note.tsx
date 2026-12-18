import styles from './closing-note.module.css';
import opening from './home-opening.module.css';

// Each stroke is drawn in writing order, including the dots and crossbars.
// The baseline is y=0 so phrases can move to another line on narrow paper.
const strokes = [
  ['One', 0, 0, 500, 'M17 -27 C37 -48 40 -2 14 0 C-6 2 0 -33 18 -36 C33 -39 30 -13 19 -15 Q16 -19 23 -20 C28 -21 28 -4 36 -18 L33 0 C39 -14 48 -28 46 -11 Q43 7 53 -5 C74 -21 55 -22 52 -10 C49 2 58 4 68 -8'],
  ['day', 77, 500, 480, 'M14 -14 C6 -26 -6 -2 3 0 Q12 1 17 -32 L18 -40 Q10 6 17 -1 L23 -10 M35 -13 C32 -25 16 -8 23 -1 Q29 4 36 -18 Q30 11 43 -10 L45 -18 Q38 9 50 -4 Q54 -9 57 -18 C56 -9 55 21 44 20 C36 18 49 7 62 -5 M66 0 Q68 3 64 7'],
  ['all', 155, 980, 310, 'M13 -13 C8 -24 -5 -5 2 -1 Q10 3 15 -18 Q10 12 25 -12 C38 -42 26 -48 22 -12 Q20 10 34 -11 C48 -43 35 -49 33 -10 Q32 7 44 -7'],
  ['these', 209, 1290, 470, 'M-2 -7 L8 -29 C4 -16 1 7 12 -4 C37 -36 19 -61 15 -1 Q28 -31 28 -9 Q26 2 34 -5 C56 -22 35 -22 34 -9 Q33 10 54 -17 C50 -10 70 -3 53 0 Q44 0 63 -8 C85 -27 59 -20 63 -6 Q65 5 77 -6 M-1 -20 L17 -22'],
  ['little', 0, 1760, 480, 'M-1 -6 C25 -34 9 -56 4 -9 Q3 9 17 -14 L18 -17 Q11 9 25 -5 L34 -32 Q22 13 39 -6 L48 -30 Q36 12 52 -8 C75 -43 55 -52 53 -7 Q53 3 62 -6 C84 -21 65 -23 62 -9 Q60 5 77 -6 M18 -26 l.6 -1 M23 -19 Q40 -22 54 -21'],
  ['things', 89, 2240, 610, 'M-2 -8 L9 -31 Q-2 14 15 -8 C41 -45 18 -51 17 0 C24 -16 33 -25 31 -9 Q28 8 42 -16 Q35 12 51 -18 L49 -1 C55 -16 65 -26 62 -10 Q60 7 71 -12 M81 -13 C75 -25 62 -2 71 0 Q78 1 83 -18 C81 -3 80 21 70 19 C62 15 83 5 95 -17 C91 -9 112 -2 96 0 Q91 1 91 -3 M0 -20 L18 -22 M42 -25 l1 -1'],
  ['will', 0, 2850, 350, 'M-1 -13 C1 -28 -2 -4 3 0 Q7 3 13 -17 C10 6 19 5 24 -15 Q22 -21 21 -13 Q23 -7 30 -17 Q23 8 39 -9 C62 -47 41 -50 39 -10 Q37 9 51 -9 C71 -42 53 -51 51 -10 Q50 6 62 -7 M31 -26 l.4 -1'],
  ['be', 72, 3200, 250, 'M-2 -10 C21 -44 5 -50 2 -9 Q1 9 15 -7 C23 -22 7 -20 10 -12 Q13 -6 24 -12 C43 -24 23 -21 22 -9 C20 2 29 4 37 -6'],
  ['the', 0, 3450, 310, 'M-1 -8 L9 -31 Q-2 16 17 -11 C39 -44 18 -49 17 0 C25 -20 34 -26 31 -9 Q28 2 37 -6 C57 -19 41 -23 37 -12 Q34 6 52 -6 M-1 -20 L19 -22'],
  ['big', 65, 3760, 360, 'M-2 -9 C20 -43 5 -50 2 -9 Q1 9 15 -6 Q22 -21 11 -15 Q8 -6 25 -17 Q18 8 32 -10 M45 -13 C38 -26 23 -1 34 0 Q42 1 47 -18 C44 -4 44 24 32 20 C21 16 41 8 54 -6 M25 -25 l1 -1'],
  ['things.', 132, 4120, 620, 'M-2 -6 L8 -30 Q-2 14 14 -6 C40 -41 17 -54 16 0 Q35 -35 30 -7 Q29 8 41 -17 Q34 11 51 -17 L49 0 C56 -18 65 -25 62 -9 Q61 7 70 -12 M81 -12 C74 -26 62 -3 71 0 Q78 3 83 -18 C80 3 79 25 68 19 C61 15 84 4 95 -18 C91 -9 113 -1 96 0 Q87 -1 94 -4 M0 -19 L18 -22 M42 -25 l.6 -1 M108 0 l.6 -1'],
  ['flourish', 0, 4740, 240, 'M60 32 Q124 21 222 26 Q187 26 160 30'],
] as const;

function phrase(start:number, end:number) {
  return strokes.slice(start,end).map(([word,x,delay,duration,d])=>
    <path key={word} transform={`translate(${x} 0) skewX(-12)`} d={d} pathLength="1"
      style={{animationDelay: delay+'ms', animationDuration: duration+'ms'}}/>);
}

export function ClosingNote({openStudio}:{openStudio:()=>void}) {
  return <section id="closing" className={styles.closing} aria-labelledby="closing-heading">
    <div className={styles.sheet}>
      <h2 id="closing-heading" className={styles.note} data-reveal>
        <span>One day, all these little things will be the big things.</span>
        <svg viewBox="0 0 500 166" aria-hidden="true" focusable="false">
          <g className={styles.first}>{phrase(0,4)}</g>
          <g className={styles.little}>{phrase(4,6)}</g>
          <g className={styles.will}>{phrase(6,8)}</g>
          <g className={styles.last}>{phrase(8,12)}</g>
        </svg>
      </h2>
    </div>
    <button className={`${opening.write} ${styles.invite}`} type="button" aria-haspopup="dialog" onClick={openStudio}>
      Create something for them <span aria-hidden="true">↗</span>
    </button>
  </section>;
}
