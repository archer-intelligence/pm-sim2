// The mandate after the first winter: everything it stores (plain data) and everything content gives it.
import type { Effect, Effects, GameEvent, GameState, Id, Text, When } from './types';

export type PartyId = 'LPC' | 'CPC' | 'BQ' | 'NDP' | 'GPC' | 'IND' | 'VAC';
export type Opp = 'CPC' | 'BQ' | 'NDP' | 'GPC';
export type RegionId = 'ATL' | 'QC' | 'ON' | 'MBSK' | 'AB' | 'BC' | 'NORTH';
export type Kind = 'urban' | 'suburban' | 'smalltown' | 'rural' | 'remote';
export type FileId = 'housing' | 'health' | 'cost' | 'trade' | 'energy' | 'justice' | 'immigration' | 'democracy';
export type Portfolio = 'finance' | 'housing' | 'health' | 'trade' | 'energy' | 'justice' | 'immigration' | 'labour' | 'foreign' | 'indigenous' | 'house' | 'whip';
export type Wing = 'left' | 'centre' | 'right';
export type FactionId = 'sunday' | 'ledger' | 'dirt';
export type AdvisorRole = 'chief' | 'policy' | 'comms' | 'clerk';
export type Topic = 'caucus' | 'press' | 'policy' | 'provinces' | 'house';
export type SeasonId = 'winter' | 'spring' | 'summer' | 'fall';

// ---------- Stored ----------

export type Stage = 'drafting' | 'second' | 'ready2' | 'committee' | 'third' | 'ready3' | 'senate' | 'assent' | 'regs' | 'law' | 'dead';
export type Moment = 'committee' | 'senate';

export interface Bill {
  id: Id;
  number: string;
  title: string;
  file: FileId;
  measures: Id[];
  /** Watered down along the way: half the effect, half the anger. */
  soft: Id[];
  sponsor: Id | null;
  stage: Stage;
  /** Weeks left in stages that take weeks, House hours left in stages that take hours. */
  left: number;
  since: number;
  confidence: boolean;
  free: boolean;
  rushed: boolean;
  consulted: boolean;
  moment: Moment | null;
  /** Parties that have agreed to vote for it. */
  deals: Opp[];
  /** What you've done to each MP over this bill. */
  push: Record<Id, number>;
  excused: Id[];
  log: { week: number; text: string }[];
}

export interface Division {
  bill: Id;
  what: string;
  reading: 2 | 3 | 0;
  yeas: number;
  nays: number;
  absent: number;
  rebels: { mp: Id; vote: 'nay' | 'absent'; why: string }[];
  parties: Partial<Record<Opp, 'yes' | 'no' | 'abstain'>>;
  passed: boolean;
  tie: boolean;
  confidence: boolean;
}

/** Something the country is still pleased or angry about. */
export interface Feeling { week: number; by: number; half: number; why: string; region?: RegionId }
export interface Season { id: SeasonId; year: number; start: number; end: number }
export interface Counsel { rolls: Record<Id, boolean>; says: { role: AdvisorRole; on: Id; yes: boolean }[] }
export interface Verdict { who: Id; topic: Topic; event: Id; week: number; line: string; right: boolean; due: number }
export interface Pact { party: Opp; until: number; promise: Id }
export interface Story { start: number; end: string | null; ended: number }
export interface Results { seats: Record<Exclude<PartyId, 'VAC'>, number>; share: Record<string, number>; won: { riding: string; from: PartyId; to: PartyId; region: RegionId; margin: number }[]; people: { mp: Id; held: boolean; margin: number }[]; byRegion: Record<RegionId, Partial<Record<PartyId, number>>> }

export interface Term {
  /** Three seats short of a majority, instead of four over. */
  hung: boolean;
  began: number;
  season: Season;
  agenda: Id[];
  past: { season: string; id: Id; done: boolean }[];
  files: Record<FileId, number>;
  bills: Bill[];
  /** Seats that have changed since the spring: who sits there, and for whom. */
  seats: Record<Id, PartyId>;
  cabinet: Record<Portfolio, Id | null>;
  lastShuffle: number;
  pacts: Pact[];
  counsel: Record<Id, Counsel>;
  verdicts: Verdict[];
  stories: Record<Id, Story>;
  feelings: Feeling[];
  /** What you've committed to, in billions of dollars a year. */
  spending: number;
  askedAt: Record<Id, number>;
  sharp: number;
  extraHours: number;
  recessUntil: number;
  montage: { from: number; to: number; lines: string[] } | null;
  division: Division | null;
  results: Results | null;
  bySeason: Record<string, number>;
}

// ---------- Generated ----------

export interface Member {
  id: Id;
  name: string;
  riding: string;
  province: string;
  region: RegionId;
  kind: Kind;
  party: PartyId;
  /** Points ahead of the runner-up last time. */
  margin: number;
  wing: Wing;
  faction: FactionId | null;
  loyalty: number;
  ambition: number;
  skill: number;
  woman: boolean;
  french: boolean;
  /** Vote shares last time: Liberal, Conservative, Bloc, New Democrat, Green, other. */
  base: number[];
  about: string;
}

// ---------- Content ----------

export interface Traits { skill: number; loyalty: number; ambition: number; wing: Wing; woman: boolean; french: boolean; region: RegionId }

export interface Measure {
  id: Id;
  file: FileId;
  /** What the Act is called when this measure leads it. */
  act: string;
  name: string;
  what: string;
  wins: string;
  loses: string;
  /** Billions a year, low and high. Negative raises money. */
  cost: [number, number];
  /** Which provinces object, in words. Empty if none do. */
  against: string;
  /** 0 to 3: how likely a court is to have views. */
  risk: number;
  /** -2 (left) to 2 (right). */
  lean: number;
  appeal: Record<Opp, number>;
  regions?: Partial<Record<RegionId, number>>;
  kinds?: Partial<Record<Kind, number>>;
  weight: 1 | 2 | 3;
  /** How much the country likes it once it's real. */
  lift: number;
  regs: number;
  conscience?: boolean;
  consult?: boolean;
  /** What one of your own MPs says when it hurts them. */
  gripe: string;
  premiers?: Record<Id, number>;
}

export interface Priority { id: Id; name: string; why: Text; how: string; when: When; done: When; file?: FileId; region?: RegionId }

export interface Storyline { id: Id; title: string; when: When; first: Id; /** Where it stands, for the Country page. */ now: (s: GameState) => string; endings: Record<string, string> }

export interface Riding { name: string; province: string; region: RegionId; kind: Kind; fr: number; base: number[] }
export interface NamedSeat { id: Id; riding: string; province: string; kind?: Kind; party: PartyId; margin: number }

export interface TermContent {
  ridings: Riding[];
  names: { pools: Record<string, { f: string[]; m: string[]; last: string[] }>; mixFor: (r: Riding) => Record<string, number>; jobs: Record<Kind, string[]>; notes: string[]; blocked: ReadonlySet<number> };
  seats: NamedSeat[];
  traits: Record<Id, Traits>;
  fears: Record<Id, { fear: string; secret: string }>;
  chairs: Record<FactionId, Id>;
  cabinet: Record<Portfolio, Id>;
  /** What each minister does off their own bat when they're happy with you, and when they aren't. */
  habits: Record<Id, { good: string; bad: string }>;
  measures: Measure[];
  priorities: Priority[];
  stories: Storyline[];
  advisors: Record<AdvisorRole, { who: (s: GameState) => Id; skill: Record<Topic, number>; bias: number }>;
  wishes: Record<Opp, Id[]>;
  voices: Record<Opp, Id>;
  epilogue: Record<Id, (s: GameState) => string>;
  legacy: (s: GameState) => string[];
  opening: (s: GameState, skipped: boolean) => Effect[];
}

/** Four people around the table, each guessing whether a gamble will come off. */
export interface AdviceLine { role: AdvisorRole; on: Id; yes: string; no: string }
export interface Gamble { odds: (s: GameState) => number; good: { after: Text; effects: Effects }; bad: { after: Text; effects: Effects } }
export interface Sendable { portfolio: Portfolio; good: { after: (name: string, s: GameState) => string; effects: Effects }; bad: { after: (name: string, s: GameState) => string; effects: Effects } }
export type TermEvent = GameEvent;

export type TermEffect =
  | { t: 'feel'; by: number; half: number; why: string; region?: RegionId }
  | { t: 'heat'; file: FileId; by: number }
  | { t: 'seat'; mp: Id; to: PartyId }
  | { t: 'end'; ending: Id }
  | { t: 'story'; id: Id; end: string }
  | { t: 'hours'; by: number }
  | { t: 'sharpen' }
  | { t: 'speed'; bill: Id; by: number }
  | { t: 'consult'; bill: Id }
  | { t: 'cabinet'; portfolio: Portfolio; who: Id | null };

export type TermCommand =
  | { type: 'govern' }
  | { type: 'agenda'; picks: Id[] }
  | { type: 'drop'; priority: Id }
  | { type: 'draft'; measures: Id[]; confidence: boolean }
  | { type: 'withdraw'; bill: Id }
  | { type: 'callVote'; bill: Id; free: boolean }
  | { type: 'allocate'; bill: Id }
  | { type: 'work'; bill: Id; mp: Id; how: 'see' | 'project' | 'threaten' | 'excuse' }
  | { type: 'offer'; bill: Id; party: Opp; how: 'wish' | 'soften' }
  | { type: 'pact'; party: Opp }
  | { type: 'moment'; bill: Id; choice: Id }
  | { type: 'send'; ask: Id }
  | { type: 'shuffle'; to: Partial<Record<Portfolio, Id | null>> }
  | { type: 'afterDivision' }
  | { type: 'prorogue' }
  | { type: 'dissolve' }
  | { type: 'campaign'; pitch: Id; regions: RegionId[] }
  | { type: 'afterElection' }
  | { type: 'leave' };
