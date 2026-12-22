// Everything in GameState is plain data. Content (below) may hold functions; it is never saved.
import type { RngState } from './core/rng';
import type { AdviceLine, Gamble, Sendable, Term, TermCommand, TermContent, TermEffect, Topic } from './types-term';

export * from './types-term';

export type Id = string;
export const SCHEMA_VERSION = 2;
export type StreamName = 'events' | 'polls' | 'whip' | 'house';

// ---------- Memory ----------

export type MemoryKind =
  | 'promiseMade' | 'promiseKept' | 'promiseBroken' | 'snub' | 'favour' | 'publicPraise'
  | 'publicHumiliation' | 'overruled' | 'defended' | 'abandoned' | 'lied';

export interface Memory {
  id: Id;
  week: number;
  who: Id;
  about: Id;
  kind: MemoryKind;
  weight: number;
  halfLifeWeeks: number;
  /** Written from their side, about you: "You told me it wasn't final. It was." */
  note: string;
  facts: Record<string, string | number>;
  public: boolean;
  /** They haven't let you see that they remember this. */
  hidden: boolean;
}

export interface Commitment {
  id: Id;
  to: Id;
  text: string;
  week: number;
  due: number;
  /** Name of a check in Content.tests. */
  test: string;
  stake: number;
  public: boolean;
  /** What they'll remember, either way. */
  kept: string;
  broken: string;
  status: 'open' | 'kept' | 'broken';
}

export interface Statement {
  id: Id;
  week: number;
  issue: string;
  stance: string;
  line: string;
  truth: boolean;
}

// ---------- State ----------

export type Phase = 'week' | 'scene' | 'qp' | 'wrap' | 'vote' | 'fallen' | 'over' | 'agenda' | 'division' | 'campaign' | 'results';

export type Scene =
  | { kind: 'ask'; id: Id }
  | { kind: 'result'; title: string; text: string; who: Id | null; marks: Mark[] };

/** Something the last thing you did left behind, shown under its text. */
export type Mark =
  | { kind: 'memory'; who: Id; note: string; warm: boolean }
  | { kind: 'promise'; who: Id; text: string; due: number }
  | { kind: 'capital'; by: number; why: string };

export interface Headline { week: number; outlet: Id; text: string; deck: string; weight: number }
export interface Poll { week: number; firm: Id; gov: number; opp: number }
export interface Change { week: number; what: 'capital'; by: number; why: string }
export interface Qp { questions: Id[]; at: number; log: { q: Id; stance: Stance; line: string; after: string; score: number }[]; prepped: boolean }
export interface VoteRow { mp: Id; vote: 'yea' | 'nay' | 'absent' }
export interface VoteResult { yeas: number; nays: number; absent: number; rows: VoteRow[]; ndp: boolean; tie: boolean; passed: boolean; confidence: boolean }
export interface Wrap { refused: { who: Id; label: string; times: number }[]; lines: string[]; kept: string[]; broken: string[] }

export interface GameState {
  schemaVersion: number;
  seed: string;
  rng: Record<StreamName, RngState>;
  counter: number;
  week: number;
  /** What each block of the week went to, Monday first. '' is free. */
  slots: string[];
  phase: Phase;
  capital: number;
  /** True voting intention. Never shown until the game is over. */
  support: number;
  flags: Record<string, string | number | boolean>;
  memories: Memory[];
  commitments: Commitment[];
  record: Statement[];
  inbox: Id[];
  done: Record<Id, { week: number; choice: string }>;
  ignored: Record<Id, number>;
  later: { event: Id; week: number }[];
  scene: Scene | null;
  qp: Qp | null;
  asked: Id[];
  headlines: Headline[];
  polls: Poll[];
  /** How far off the whip's guess about each doubtful MP is this week. */
  estimate: Record<Id, number>;
  changes: Change[];
  wrap: Wrap | null;
  vote: VoteResult | null;
  ending: Id | null;
  /** The mandate after the first winter. Null until you've survived it. */
  term: Term | null;
}

export type Command =
  | TermCommand
  | { type: 'choose'; event: Id; choice: Id }
  | { type: 'spend'; ask: Id }
  | { type: 'answer'; choice: Id }
  | { type: 'deal'; mp: Id; deal: Id }
  | { type: 'qp' }
  | { type: 'stance'; stance: Stance }
  | { type: 'continue' }
  | { type: 'endWeek' }
  | { type: 'nextWeek' }
  | { type: 'afterVote' }
  | { type: 'fallen'; choice: 'election' | 'resign' };

export type DomainEvent =
  | { type: 'MemoryMade'; memory: Memory }
  | { type: 'PromiseMade' | 'PromiseKept' | 'PromiseBroken'; commitment: Commitment }
  | { type: 'CapitalChanged'; by: number; why: string }
  | { type: 'WeekEnded' | 'WeekStarted'; week: number }
  | { type: 'VoteHeld'; result: VoteResult }
  | { type: 'GameEnded'; ending: Id };

// ---------- Effects ----------

export type Effect =
  | TermEffect
  | { t: 'memory'; who: Id; kind: MemoryKind; weight: number; note: string; facts?: Record<string, string | number>; public?: boolean; hidden?: boolean; week?: number }
  | { t: 'capital'; by: number; why: string }
  | { t: 'support'; by: number }
  | { t: 'flag'; key: string; value: string | number | boolean }
  | { t: 'add'; key: string; by: number }
  | { t: 'promise'; id: Id; to: Id; text: string; due: number; test: string; stake: number; kept: string; broken: string; public?: boolean; week?: number }
  | { t: 'say'; issue: string; stance: string; line: string; truth: boolean }
  | { t: 'news'; outlet: Id; text: string; deck: string; weight: number }
  | { t: 'later'; event: Id; in: [number, number] }
  | { t: 'reveal'; who: Id };

// ---------- Content ----------

export type When = (s: GameState) => boolean;
export type Text = string | ((s: GameState) => string);
export type Effects = Effect[] | ((s: GameState) => Effect[]);
export type Medium = 'phone' | 'text' | 'memo' | 'newspaper' | 'inPerson' | 'letter';
export type Stance = 'answer' | 'attack' | 'pivot' | 'concede' | 'stonewall';

export interface Person {
  id: Id;
  name: string;
  role: string;
  group: 'staff' | 'ministers' | 'caucus' | 'outside';
  /** One of the twelve who get full writing and an epilogue. */
  core: boolean;
  recognizable?: boolean;
  base: number;
  about: string;
  want: string;
}

export interface Mp {
  id: Id;
  riding: string;
  /** Where they start before memories, on the support() scale. */
  base: number;
  spine: number;
  reason: Text;
  pull: (s: GameState) => number;
  deals: Deal[];
}

export interface Deal { id: Id; label: string; hint: string; block?: boolean; capital?: number; when?: When; after: Text; effects: Effects }
export interface Choice { id: Id; label: string; hint: string; when?: When; capital?: number; after: Text; effects: Effects; gamble?: Gamble }

export interface GameEvent {
  id: Id;
  weeks: [number, number];
  /** 100 = must happen when it can. Below that, competes for room. 0 = only from `later`. */
  weight: number;
  when?: When;
  medium: Medium;
  speaker: Id | ((s: GameState) => Id);
  setting: Text;
  title: Text;
  body: Text;
  advice?: { who: Id; line: string }[];
  /** After the first winter: four people guess at whether a gamble will work. */
  counsel?: { topic: Topic; lines: AdviceLine[] };
  /** May come around again after this many weeks. */
  every?: number;
  choices: Choice[];
  ifIgnored: { after: Text; effects: Effects };
}

export interface Ask {
  id: Id;
  who: Id | ((s: GameState) => Id);
  weeks: [number, number];
  when?: When;
  label: Text;
  pitch: Text;
  blocks?: number;
  /** Can be done again in a later week. */
  repeats?: boolean;
  /** Weeks before it can come up again. */
  every?: number;
  /** A minister can go instead of you. */
  send?: Sendable | ((s: GameState) => Sendable | null);
  body: Text;
  /** With choices: a scene. Without: `effects` apply at once. */
  choices?: Choice[];
  effects?: Effects;
  /** Each week it goes unmet. `times` starts at 1. */
  unmet?: (times: number, s: GameState) => Effect[];
}

export interface Question { term?: boolean; id: Id; topic: string; when?: When; weight: number; q: Text; answers: { stance: Stance; line: string; after: Text; score: number | ((s: GameState) => number); effects?: Effects }[] }
/** `lead` puts it ahead of the other ordinary news in the week it's about. */
export interface Filler { term?: boolean; outlet: Id; when: When; lead?: boolean; text: string; deck: string }
export interface Ending { id: Id; title: string; text: Text }

export interface Content {
  people: Record<Id, Person>;
  mps: Mp[];
  events: GameEvent[];
  asks: Ask[];
  questions: Question[];
  filler: Filler[];
  outlets: Record<Id, string>;
  tests: Record<string, (s: GameState) => boolean>;
  endings: Record<Id, Ending>;
  opening: Effect[];
  /** How each of the twelve remembers you, and what lasted. */
  epilogue: Record<Id, (s: GameState) => string>;
  legacy: (s: GameState) => string[];
  term: TermContent;
}
