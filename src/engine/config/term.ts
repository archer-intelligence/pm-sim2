// Every tuning number for the mandate after the first winter.
import type { FileId, Opp, PartyId } from '../types';

export const TERM = {
  start: 11, seats: 343, majority: 172,
  /** Monday of the week the election falls in, and how many weeks before it the campaign starts. */
  electionDay: '2029-10-15', writWeeks: 6,
  /** The most quiet weeks that go by in one breath. */
  foldMax: 6,
} as const;

export const FILES: FileId[] = ['housing', 'health', 'cost', 'trade', 'energy', 'justice', 'immigration', 'democracy'];
export const OPPS: Opp[] = ['CPC', 'BQ', 'NDP', 'GPC'];
export const PARTIES: PartyId[] = ['LPC', 'CPC', 'BQ', 'NDP', 'GPC', 'IND'];

/** Where MPs come from: how the last election's map became today's House. */
export const CROSSED = { fromCPC: 6, fromBQ: 1 } as const;

/** One MP's vote. Above zero is with the government. */
export const VOTE = {
  base: 3.1, loyalty: 1.9, relation: 0.3, relationCap: 9, faction: 0.45, mood: 0.28, lowCapital: 0.8, quirk: 0.75,
  wingFrom: 0.4, wing: 1.8, centreFrom: 1.1, region: 1.3, close: 0.7, closeMargin: 7, kind: 1.2, like: 0.35, conscience: 2.6,
  minister: 5, confidence: 1.1, priority: 0.5, soft: 0.5, unfree: 1, dayNoise: 0.6, seen: 0.6, seenSharp: 0.25, home: 0.55,
  solid: 1.15, leaning: 0.25, lost: -2, pushSee: 2, pushProject: 2.8, pushThreat: 3.4,
} as const;

/** How another party adds up a bill. */
export const STANCE = { yes: 3.4, abstain: 2.2, spread: 0.72, wish: 3.6, soften: 1.4, tooFar: -1.6, rushed: -0.8 } as const;

/** Whether a small party would rather have an election than have you. */
export const CONFIDENCE = { base: 0.9, relation: 0.32, home: 33, polls: 0.3, fresh: 1.4, freshWeeks: 22, yes: 3.4 } as const;

export const HOURS = {
  perWeek: 4, perSkill: 3, secondBase: 12, secondPer: 5, thirdBase: 5, thirdPer: 2, allocated: 3,
  draftBase: 2, draftPer: 0.7, committee: 3, senate: 4, drafting: 2, meeting: 5, frozen: 0,
} as const;

export const COST = { allocate: 5, project: 3, threaten: 6, offer: 3, pact: 6, drop: 6, prorogue: 8, shuffle: 4, demotion: 2, send: 0 } as const;

export const OPINION_TERM = {
  /** Where opinion settles with nothing done and nothing broken. */
  home: 33.7, pull: 0.22, wearPerYear: 1.6, ceiling: 6.2, elsewhere: 0.12, good: 0.55, heatFrom: 62, heatPer: 0.028, vacancy: 0.25,
} as const;

/** Half-lives in weeks: talk fades, delivery lasts, betrayal lasts longest. */
export const HALF = { talk: 10, delivered: 60, grievance: 40, betrayal: 100 } as const;

export const HEAT = { start: 34, rise: 0.75, priority: -0.5, law: 30, perMeasure: 7, max: 100, goodMinister: 0.35 } as const;

export const PRIORITY = { picks: 3, capital: 9, lift: 1.1, missed: -4, missedLift: -0.6, dropped: -0.7 } as const;

export const PEOPLE = {
  everyWeeks: 4, plotUp: 0.35, plotDown: 0.3, plotLowPoll: 0.45, letterAt: 7, reviewShare: 0.2,
  crossAt: -7, table: 20, shuffleGap: 12, advisorBlur: 0,
} as const;

export const PACE = { event: 0.3, eventBreak: 0.22, storyGap: 3, storiesAtOnce: 2, qpEvery: 3, perWeek: 2, openers: 8 } as const;

export const LAW = { capital: 7, defeat: -8, confidenceWin: 3, sponsor: 5 } as const;

export const ELECTION = {
  noise: 3.2, region: 0.02, regionCap: 0.1, local: 0.13, early: -0.9, perLaw: 0.38, lawCap: 1.8, perKept: 0.1, perBroken: 0.32, chest: 0.22, chestCap: 0.7, target: 0.04,
  /** What the parties other than the two big ones get when nothing much moves them. */
  BQ: 6.6, NDP: 9.2, GPC: 2.6, OTH: 3.2, squeeze: 0.3,
} as const;
