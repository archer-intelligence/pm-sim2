import { CAPITAL, CAUCUS, HOUSE } from '../config/tuning';
import { withStream } from '../core/rng';
import { relation } from '../memory/memory';
import type { Content, GameState, Id, Mp, VoteResult, VoteRow } from '../types';

export type Standing = 'solid' | 'leaning' | 'wobbling' | 'lost';

const clamp = (n: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, n));

/** The country's mood, as an MP feels it at the grocery store. */
export const mood = (s: GameState): number => clamp((s.support - HOUSE.moodBase) * HOUSE.moodWeight, -HOUSE.moodCap, HOUSE.moodCap);

/** How ready an MP is to vote with you. Above zero is a yes. */
export function mpSupport(s: GameState, mp: Mp, c: Content): number {
  const low = s.capital < CAPITAL.low ? HOUSE.lowCapitalPenalty : 0;
  return mp.base + HOUSE.relationWeight * relation(s, mp.id, c) + mp.pull(s) + mood(s) - low - HOUSE.weeklyPressure * (s.week - 1);
}

export function standingOf(value: number): Standing {
  if (value >= HOUSE.solid) return 'solid';
  if (value >= HOUSE.leaning) return 'leaning';
  return value > HOUSE.lost ? 'wobbling' : 'lost';
}

export const isOut = (s: GameState, mp: Id): boolean => s.flags[`out.${mp}`] === true;
export const isPaired = (s: GameState, mp: Id): boolean => s.flags[`home.${mp}`] === true;

/** Government MPs who can vote and aren't on the doubtful list. */
export const quiet = (c: Content): number => HOUSE.government - HOUSE.speakerFromGovernment - c.mps.length;

/** Unnamed backbenchers who have read the polls in their own ridings. */
export function restless(s: GameState): number {
  return clamp(Math.round((HOUSE.restlessBelow - s.support) * HOUSE.restlessPerPoint), 0, HOUSE.restlessMax);
}

/** Would the caucus keep you on after the bill is gone? */
export function caucusHolds(s: GameState): boolean {
  return Number(s.flags.plot ?? 0) < CAUCUS.maxPlot && s.capital >= CAUCUS.minCapital && restless(s) <= CAUCUS.maxRestless;
}

const opposition = HOUSE.seats - HOUSE.vacant - HOUSE.government;

/** The NDP's side of a deal only counts once your side is done. */
export const ndpVote = (s: GameState): 'yes' | 'abstain' | 'no' => (s.flags.rentCap === true && (s.flags.ndp === 'yes' || s.flags.ndp === 'abstain') ? s.flags.ndp : 'no');

export interface Sheet {
  solid: number; leaning: number; wobbling: number; lost: number; restless: number; home: number; ndp: number;
  need: number;
  voting: number;
  rows: { mp: Mp; standing: Standing | 'home' }[];
}

/** The whip's count: an estimate, not the truth. */
export function whipSheet(s: GameState, c: Content): Sheet {
  const rows = c.mps.map((mp) => ({
    mp,
    standing: isOut(s, mp.id) ? ('lost' as const) : isPaired(s, mp.id) ? ('home' as const) : standingOf(mpSupport(s, mp, c) + (s.estimate[mp.id] ?? 0)),
  }));
  const n = (k: string): number => rows.filter((r) => r.standing === k).length;
  const ndpYes = ndpVote(s) === 'yes' ? HOUSE.ndp : 0;
  const ndpHome = ndpVote(s) === 'abstain' ? HOUSE.ndp : 0;
  const voting = quiet(c) + c.mps.length + opposition - n('home') - ndpHome;
  return {
    solid: quiet(c) - restless(s) + n('solid') + ndpYes, restless: restless(s), leaning: n('leaning'), wobbling: n('wobbling'), lost: n('lost'), home: n('home'), ndp: ndpYes,
    need: Math.floor(voting / 2) + 1,
    voting,
    rows,
  };
}

export function rollEstimates(s: GameState, c: Content, noise: number = HOUSE.estimateNoise): void {
  withStream(s.rng, 'whip', (r) => {
    for (const mp of c.mps) s.estimate[mp.id] = r.normal(0, noise);
  });
}

/** Third reading. Every doubtful MP decides; a tie loses, because the Speaker votes for the status quo. */
export function holdVote(s: GameState, c: Content): VoteResult {
  const rows: VoteRow[] = withStream(s.rng, 'house', (r) =>
    c.mps.map((mp) => {
      const swing = r.normal(0, HOUSE.dayNoise);
      if (isOut(s, mp.id)) return { mp: mp.id, vote: 'nay' };
      if (isPaired(s, mp.id)) return { mp: mp.id, vote: 'absent' };
      const value = mpSupport(s, mp, c) + swing;
      return { mp: mp.id, vote: value > 0 ? 'yea' : value > -HOUSE.absentBand ? 'absent' : 'nay' };
    }),
  );
  const n = (v: VoteRow['vote']): number => rows.filter((r) => r.vote === v).length;
  const ndp = ndpVote(s);
  // Of the restless, half vote no and half find somewhere else to be.
  const gone = restless(s);
  const against = Math.floor(gone / 2);
  const yeas = quiet(c) - gone + n('yea') + (ndp === 'yes' ? HOUSE.ndp : 0);
  const nays = opposition + against + n('nay') - (ndp === 'yes' || ndp === 'abstain' ? HOUSE.ndp : 0);
  return {
    yeas, nays, rows,
    absent: n('absent') + (gone - against) + (ndp === 'abstain' ? HOUSE.ndp : 0),
    ndp: ndp === 'yes' || ndp === 'abstain',
    tie: yeas === nays,
    passed: yeas > nays,
    confidence: s.flags.confidence === true,
  };
}
