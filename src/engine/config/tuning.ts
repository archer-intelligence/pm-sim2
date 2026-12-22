// Every tuning number for the ten-week game.
import type { MemoryKind } from '../types';

export const CALENDAR = { start: '2027-01-18', weeks: 10, finalBlocks: 3 } as const;

export const HALF_LIFE: Record<MemoryKind, number> = {
  promiseMade: 8,
  promiseKept: 40,
  promiseBroken: 100,
  snub: 12,
  favour: 5,
  publicPraise: 10,
  publicHumiliation: 60,
  overruled: 20,
  defended: 40,
  abandoned: 60,
  lied: 80,
};

export const PROMISE = { keptShare: 0.6, earlyBreakShare: 1 } as const;

export const CAPITAL = { start: 42, max: 100, decayAbove: 60, decayRate: 0.1, low: 15 } as const;

export const HOUSE = {
  seats: 343,
  government: 176,
  speakerFromGovernment: 1,
  vacant: 1,
  ndp: 7,
  /** Share of a relationship that counts in a vote. */
  relationWeight: 0.42,
  moodWeight: 0.35,
  moodBase: 36,
  moodCap: 2,
  lowCapitalPenalty: 1,
  /** Every week closer to the vote, a doubtful MP's riding gets a little louder. */
  weeklyPressure: 0.88,
  /** Below this in the country, quiet backbenchers in losing seats start to go. */
  restlessBelow: 34.5,
  restlessPerPoint: 1.3,
  restlessMax: 12,
  solid: 2,
  leaning: 0.4,
  lost: -4,
  /** On the day: how much an MP's mood can move, and the band in which they stay home. */
  dayNoise: 1,
  absentBand: 0.7,
  estimateNoise: 1.1,
  estimateNoiseSharp: 0.35,
} as const;

export const THREAT = { capital: 9, push: 3.6 } as const;

export const OPINION = { start: 36.5, home: 33, pull: 0.08, oppGap: 73, weeklyWear: 0.15 } as const;

export const EVENTS = { perWeek: 3 } as const;

export const QP = { questions: 3, prepBonus: 1, winAt: 2, loseAt: -2, skipSupport: -0.25, askAgain: 26 } as const;

/** If the bill is shelved or lost, whether your own caucus still wants you. */
export const CAUCUS = { maxPlot: 4, minCapital: 25, maxRestless: 2 } as const;
