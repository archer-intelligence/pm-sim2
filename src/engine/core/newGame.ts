import { CAPITAL, OPINION } from '../config/tuning';
import { openWeek } from '../storylines/week';
import { SCHEMA_VERSION, type Content, type GameState } from '../types';
import { govern } from '../term/mandate';
import { applyEffects } from './effects';
import { seedFromString } from './rng';

export function newGame(seed: string, c: Content): GameState {
  const stream = (name: string) => seedFromString(`${seed}/${name}`);
  const s: GameState = {
    schemaVersion: SCHEMA_VERSION,
    seed,
    rng: { events: stream('events'), polls: stream('polls'), whip: stream('whip'), house: stream('house') },
    counter: 0,
    week: 0,
    slots: [],
    phase: 'week',
    capital: CAPITAL.start,
    support: OPINION.start,
    flags: { confidence: true, strike: 'quiet', plot: 1 },
    memories: [], commitments: [], record: [], inbox: [], done: {}, ignored: {}, later: [],
    scene: null, qp: null, asked: [], headlines: [], polls: [], estimate: {}, changes: [],
    wrap: null, vote: null, ending: null, term: null,
  };
  const x = { s, c, out: [] };
  applyEffects(x, c.opening);
  s.week = 1;
  openWeek(x);
  return s;
}

/** Start in the spring, with the first winter already behind you. */
export function newMandate(seed: string, c: Content, hung: boolean): GameState {
  const s = newGame(seed, c);
  s.capital = CAPITAL.start;
  // How that winter went: the way most people play it, without the scars.
  Object.assign(s.flags, { density: 'towns', costing: 'owned', published: true, office: true, strike: 'settled', textSeen: true, plot: 2, jobFilled: 'devon', ...(hung ? { ndp: 'yes', rentCap: true } : {}) });
  s.commitments = [];
  s.headlines = [];
  s.vote = { yeas: hung ? 174 : 172, nays: hung ? 167 : 169, absent: 0, rows: [], ndp: hung, tie: false, passed: true, confidence: true };
  govern({ s, c, out: [] }, { hung, skipped: true });
  return s;
}
