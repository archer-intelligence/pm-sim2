import type { Content, Effect, GameState } from '../../engine/types';
import { asksOne } from './asks-one';
import { asksThree } from './asks-three';
import { asksTwo } from './asks-two';
import { did, is, mem, news, num, say, vow } from './build';
import { endings, epilogue, legacy } from './endings';
import { early } from './events-early';
import { late } from './events-late';
import { middle } from './events-middle';
import { filler, outlets } from './filler';
import { mps } from './mps';
import { people } from './people';
import { questions } from './questions';

const FALL = -10;
const SEPTEMBER = -18;

/** What was already true, and already promised, on the first morning. */
const opening: Effect[] = [
  say('confidence', 'staked', 'If this House won’t build homes, let’s ask the country.'),
  mem('carol', 'promiseMade', 1, 'You said you’d look into my passport office. September 14.', { week: SEPTEMBER }),
  vow('office', 'carol', 'look into the Marten Lake passport office, and give her an answer.', 4, 'office', 5, ['You came back with an answer about the passport office.', 'You said you’d look into it. That was September 14.'], { week: SEPTEMBER }),
  mem('mosher', 'favour', 3, 'You came in October and stood with me at the hospital.', { week: FALL - 4 }),
  vow('visit', 'mosher', 'come back to Halifax before the snow’s gone.', 7, 'visit', 7, ['You came back to Halifax, like you said.', 'You told me on the tarmac you’d be back before the snow. The snow’s gone.'], { week: FALL - 4 }),
  mem('devon', 'promiseMade', 2, 'You said there’d be something for me in the new year.', { week: -5 }),
  vow('job.devon', 'devon', 'find something for him in the new year.', 7, 'jobDevon', 4, ['You said the new year, and it was the new year.', 'You said there’d be something in the new year.'], { week: -5 }),
  vow('bill', 'solange', 'bring the homes bill to a final vote before Easter.', 10, 'voteDone', 6, ['You took my bill all the way to the vote.', 'You promised me a vote.'], { week: SEPTEMBER, public: true }),
  mem('julian', 'overruled', -3, 'I lost to you by 212 ballots.', { week: -90 }),
  news('standard', 'Finance memo: homes bill costs $19 billion, not $9.4 billion', 'A leaked page puts the price of the Transit Homes Act at double what the government has said since September.', 99),
];

const tests: Record<string, (s: GameState) => boolean> = {
  office: (s) => is(s, 'office') || is(s, 'officeNo'),
  visit: (s) => did(s, 'halifax'),
  jobDevon: (s) => is(s, 'jobFilled', 'devon') || is(s, 'jobFilled', 'both'),
  jobCarol: (s) => is(s, 'jobFilled', 'carol') || is(s, 'jobFilled', 'both'),
  published: (s) => is(s, 'published'),
  naval: (s) => is(s, 'naval'),
  callback: (s) => is(s, 'calledBack'),
  table: (s) => num(s, 'table') > 0,
  rentCap: (s) => is(s, 'rentCap'),
  voteDone: (s) => s.week >= 10 && !is(s, 'pulled'),
};

export const base: Omit<Content, 'term'> = {
  people, mps, questions, filler, outlets, tests, endings, opening, epilogue, legacy,
  events: [...early, ...middle, ...late],
  asks: [...asksOne, ...asksTwo, ...asksThree],
};
