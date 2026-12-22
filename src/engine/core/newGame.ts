import { CAPITAL, OPINION } from '../config/tuning';
import { openWeek } from '../storylines/week';
import { SCHEMA_VERSION, type Content, type GameState } from '../types';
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
    wrap: null, vote: null, ending: null,
  };
  const x = { s, c, out: [] };
  applyEffects(x, c.opening);
  s.week = 1;
  openWeek(x);
  return s;
}
