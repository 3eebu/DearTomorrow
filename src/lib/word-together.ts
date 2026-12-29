// Both devices must use the same edition of the answer list for a round.
// Keep answers familiar and separate from the much broader guess dictionary.
const answers = `
acorn adore adult after again agent ahead alarm album alert alive allow alone amber angel ankle apple apron arena
arrow attic awake award baker beach beard beast begin berry bingo black blade blank blend blind block bloom board
bonus booth boots brain brave bread break brick bride bring brown brush buddy build cabin cable camel candy carry
catch cedar charm chase cheap check cheek chess child chili choir cider class clean clear climb clock close cloud
coast cocoa color coral couch cover crane cream crown dance diary dream drink drive eagle earth eight elbow enjoy
enter equal event every fairy faith fancy field final first flame flash float floor flour flute focus force forge
found fresh front frost fruit funny ghost giant glass glove grace grain grape grass great green group guess guide
happy heart heavy hello honey horse hotel house human hurry image ivory jelly juice knife laugh learn lemon light
lilac lucky lunch magic maple march match melon metal might money month mouse movie music night north novel nurse
ocean olive onion opera orbit paint paper party peace peach pearl penny phone piano piece place plant plate point
power press price pride prize queen quiet radio rainy reach ready river roast robin round royal ruler salad scale
scene score sense serve seven shade share sheep shell shine shirt short sight silly skate sleep slice smile smoke
snack snake sound south space spark speak speed spice spoon sport stage stand start stone story sunny sweet swing
table taste teach thank tiger toast today touch train treat trust truth under value video visit voice watch water
wheel where white whole world write zebra
`.trim().split(/\s+/);

export const limit = 6;
export type Mark = 'absent' | 'near' | 'exact';

export function answerFor(code: string) {
  if (!/^\d{6}$/.test(code)) throw new Error('Expected a six-digit round code');
  return answers[Number(code) % answers.length];
}

export function newRound(previous?: string) {
  let code: string;
  do {
    code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1000000).padStart(6,'0');
  } while (previous && answerFor(code) === answerFor(previous));
  return code;
}

export function grade(word: string, answer: string): Mark[] {
  // Reserve exact letters first, then spend each remaining copy at most once.
  const remaining = new Map<string, number>();
  const marks: Mark[] = Array(word.length).fill('absent');
  for (let i = 0; i < answer.length; i++) {
    const letter = answer[i];
    if (word[i] === letter) marks[i] = 'exact';
    else remaining.set(letter, (remaining.get(letter) ?? 0) + 1);
  }
  for (let i = 0; i < word.length; i++) {
    const count = remaining.get(word[i]) ?? 0;
    if (marks[i] !== 'exact' && count) {
      marks[i] = 'near';
      remaining.set(word[i], count - 1);
    }
  }
  return marks;
}

export function keyboardMarks(history: string[], answer: string) {
  const keys: Record<string, Mark> = {};
  const strength = {absent: 1, near: 2, exact: 3};
  for (const word of history) {
    grade(word, answer).forEach((mark, i) => {
      const old = keys[word[i]];
      if (!old || strength[mark] > strength[old]) keys[word[i]] = mark;
    });
  }
  return keys;
}

// Zero means out of guesses. A failed attempt never beats a solved word.
export function verdict(one: number, two: number, online = false) {
  if (one === two) return one ? 'It’s a tie!' : 'The word wins!';
  const firstWins = !two || (one && one < two);
  if (online) return firstWins ? 'You win!' : 'Opponent wins!';
  return firstWins ? 'Player 1 wins!' : 'Player 2 wins!';
}
