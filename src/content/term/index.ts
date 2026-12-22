import type { Content, GameEvent, Opp, RegionId, Riding, TermContent } from '../../engine/types';
import { is, num } from '../base/build';
import { countryAsks } from './asks-country';
import { parliamentAsks } from './asks-parliament';
import { termEndings, termEpilogue, termLegacy, termOpening } from './endings';
import { countryEvents } from './events-country';
import { houseEvents } from './events-house';
import { peopleEvents } from './events-people';
import { termFiller } from './filler';
import { measures } from './measures';
import { names } from './names';
import { cabinet, chairs, fears, habits, newPeople, seats, traits } from './people';
import { priorities } from './priorities';
import { termQuestions } from './questions';
import rows from './ridings.json';
import { houseBeats, houseStories } from './stories-house';
import { peopleBeats, peopleStories } from './stories-people';
import { bind, inCabinet } from './world';

const REGION: Record<string, RegionId> = { NL: 'ATL', PE: 'ATL', NS: 'ATL', NB: 'ATL', QC: 'QC', ON: 'ON', MB: 'MBSK', SK: 'MBSK', AB: 'AB', BC: 'BC', YT: 'NORTH', NT: 'NORTH', NU: 'NORTH' };
const KINDS = ['urban', 'suburban', 'smalltown', 'rural', 'remote'] as const;
const ridings: Riding[] = (rows as [string, string, number, number, ...number[]][]).map(([name, province, kind, fr, ...base]) => ({ name, province, region: REGION[province] ?? 'ON', kind: KINDS[kind] ?? 'suburban', fr, base }));

/** What each party would like most, best first. Their own ideas, at full strength. */
const wishes: Record<Opp, string[]> = {
  CPC: ['bail', 'gst-homes', 'fuel', 'lowest-rate', 'fast-track'],
  BQ: ['french', 'buy-canadian', 'tariff-fund', 'grocery', 'industry-carbon'],
  NDP: ['renters', 'dental', 'pharmacare', 'bank-fees', 'grocery'],
  GPC: ['industry-carbon', 'grid', 'heat-pumps', 'papers'],
};

const term: TermContent = {
  ridings, names, seats, traits, fears, chairs, cabinet, habits, measures, priorities, wishes,
  stories: [...houseStories, ...peopleStories],
  voices: { CPC: 'stroud', BQ: 'desrosiers', NDP: 'oakes', GPC: 'renshaw' },
  // Good at different things, and leaning different ways: Bernie expects the worst, Teo the best.
  advisors: {
    chief: { who: (s) => (is(s, 'bernieGone') ? 'pat' : 'bernie'), skill: { caucus: 0.82, house: 0.72, press: 0.52, policy: 0.46, provinces: 0.6 }, bias: -0.35 },
    policy: { who: (s) => (is(s, 'anjaliGone') ? 'rowan' : 'anjali'), skill: { caucus: 0.45, house: 0.55, press: 0.4, policy: 0.84, provinces: 0.62 }, bias: 0.3 },
    comms: { who: () => 'teo', skill: { caucus: 0.5, house: 0.45, press: 0.8, policy: 0.4, provinces: 0.48 }, bias: 0.4 },
    clerk: { who: () => 'hollis', skill: { caucus: 0.42, house: 0.8, press: 0.5, policy: 0.74, provinces: 0.72 }, bias: 0 },
  },
  epilogue: termEpilogue, legacy: termLegacy, opening: termOpening,
};

const events: GameEvent[] = [...houseBeats, ...peopleBeats, ...houseEvents, ...countryEvents, ...peopleEvents];

/** The whole game: the first winter, and everything after it. */
export function withTerm(base: Omit<Content, 'term'>): Content {
  return bind({
    ...base, term,
    people: { ...base.people, ...Object.fromEntries(newPeople.map((p) => [p.id, p])) },
    events: [...base.events, ...events],
    asks: [...base.asks, ...parliamentAsks, ...countryAsks],
    questions: [...base.questions, ...termQuestions],
    filler: [...base.filler, ...termFiller],
    endings: { ...base.endings, ...termEndings },
    tests: {
      ...base.tests,
      somethingLive: (s) => (s.term?.bills ?? []).some((b) => !['dead', 'drafting'].includes(b.stage)),
      townOpen: (s) => num(s, 'townBy') > 0 && s.week >= num(s, 'townBy') && (s.term?.files.energy ?? 0) < 70,
      devonIn: (s) => inCabinet(s, 'devon'),
      leftOffice: () => false,
    },
  });
}
