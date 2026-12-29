import { limit, type Mark } from './word-together';

const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const codeSize = 8;

export function partyCode() {
  return Array.from(crypto.getRandomValues(new Uint8Array(codeSize)), byte => alphabet[byte % alphabet.length]).join('');
}

export function readCode(value: string) {
  const code = value.toUpperCase().replace(/[\s-]/g,'');
  return code.length === codeSize && Array.from(code).every(c => alphabet.includes(c)) ? code : '';
}

// Only completed colour patterns cross the network. Drafts and guesses stay in GuessBook.
export const colours: Mark[] = ['absent','near','exact'];
export function pattern(marks: Mark[]) {
  return marks.map(mark => colours.indexOf(mark)).join('');
}

export function result(rows: string[]) {
  if (rows.at(-1) === '22222') return rows.length;
  return rows.length === limit ? 0 : null;
}

export type Seat = {
  id: string;
  host: boolean;
  peer: string;
  round: string;
  rows: string[];
};

export function isSeat(value: unknown): value is Seat {
  if (!value || typeof value !== 'object') return false;
  const {id, host, peer, round, rows} = value as Seat;
  const validId = (s: unknown) => typeof s === 'string' && /^[a-f0-9]{32}$/.test(s);
  return validId(id) && typeof host === 'boolean' && (peer === '' || validId(peer)) &&
    typeof round === 'string' && (!round || (/^\d{6}$/.test(round) && !!peer)) &&
    Array.isArray(rows) && rows.length <= limit && (!!round || !rows.length) &&
    rows.every((row,i) => typeof row === 'string' && /^[012]{5}$/.test(row) &&
      (row !== '22222' || i === rows.length - 1));
}
