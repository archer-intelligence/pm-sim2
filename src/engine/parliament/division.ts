// How the whole House votes. Every "no" from your own side has a reason you could have looked up.
import { CAPITAL } from '../config/tuning';
import { COST, OPPS, CONFIDENCE, STANCE, VOTE } from '../config/term';
import { createRng, fixed, withStream } from '../core/rng';
import { relation } from '../memory/memory';
import { factionMood, moods } from '../people/factions';
import { inParty, partyOf, roster } from '../people/roster';
import type { Bill, Content, Division, GameState, FactionId, Id, Measure, Member, Opp } from '../types';
import { mood, type Standing } from './house';

export const measureOf = (c: Content, id: Id): Measure => {
  const m = c.term.measures.find((x) => x.id === id);
  if (!m) throw new Error(`No measure ${id}`);
  return m;
};
export const measuresOf = (c: Content, b: Pick<Bill, 'measures'>): Measure[] => b.measures.map((id) => measureOf(c, id));
export const weightOf = (c: Content, b: Pick<Bill, 'measures'>): number => measuresOf(c, b).reduce((n, m) => n + m.weight, 0);

type Shape = Pick<Bill, 'measures' | 'soft'> & Partial<Bill>;

/** What one measure does to one MP, and why. Positive hurts. */
export function clash(s: GameState, m: Measure, x: Member, soft: boolean): { by: number; why: 'wing' | 'riding' | 'conscience' } {
  const scale = soft ? VOTE.soft : 1;
  const against = x.wing === 'left' ? m.lean : x.wing === 'right' ? -m.lean : Math.abs(m.lean);
  const wing = Math.max(0, against - (x.wing === 'centre' ? VOTE.centreFrom : VOTE.wingFrom)) * VOTE.wing;
  const here = (m.regions?.[x.region] ?? 0) * VOTE.region + (m.kinds?.[x.kind] ?? 0) * VOTE.kind;
  const near = x.margin < VOTE.closeMargin ? 1 + VOTE.close : 1;
  const riding = here < 0 ? -here * near : -here * VOTE.like;
  const conscience = m.conscience ? fixed(`${s.seed}/${m.id}/${x.id}`, 'even') * VOTE.conscience : 0;
  const by = (wing + riding + conscience) * scale;
  return { by, why: conscience > wing && conscience > riding ? 'conscience' : wing >= riding ? 'wing' : 'riding' };
}

/** How ready one of your MPs is to vote for a bill. Above zero is a yes. */
export function supportFor(s: GameState, c: Content, x: Member, b: Shape, tables: Record<FactionId, number> = moods(s, c)): number {
  // You vote for your own bills.
  if (x.id === 'pm') return 20;
  const hurt = b.measures.reduce((n, id) => n + clash(s, measureOf(c, id), x, b.soft.includes(id)).by, 0);
  const feels = Math.max(-VOTE.relationCap, Math.min(VOTE.relationCap, relation(s, x.id, c)));
  const quirk = fixed(`${s.seed}/${b.measures.join()}/${x.id}`, 'normal') * VOTE.quirk;
  const sits = Object.values(s.term?.cabinet ?? {}).includes(x.id) ? VOTE.minister : 0;
  return VOTE.base + VOTE.loyalty * (x.loyalty - 0.5) * 2 + VOTE.relation * feels + VOTE.faction * (x.faction ? tables[x.faction] : 0) + VOTE.mood * mood(s)
    + (b.push?.[x.id] ?? 0) + (b.free ? -VOTE.unfree : sits) + (b.confidence ? VOTE.confidence : 0) + (first(s, b) ? VOTE.priority : 0) - (s.capital < CAPITAL.low ? VOTE.lowCapital : 0) - hurt + quirk;
}
const first = (s: GameState, b: Shape): boolean => b.file !== undefined && s.term?.agenda.includes(`law.${b.file}`) === true;

export const standingFor = (v: number): Standing => (v >= VOTE.solid ? 'solid' : v >= VOTE.leaning ? 'leaning' : v > VOTE.lost ? 'wobbling' : 'lost');

/** Your own MPs who vote: everyone but the Speaker. */
const voters = (s: GameState, c: Content): Member[] => inParty(s, c, 'LPC').filter((x) => x.id !== 'speaker');

// ---------- The other parties ----------

export function stanceScore(s: GameState, c: Content, p: Opp, b: Shape): number {
  const sum = b.measures.reduce((n, id) => n + measureOf(c, id).appeal[p] * (b.soft.includes(id) ? (measureOf(c, id).appeal[p] < 0 ? 0.35 : 0.7) : 1), 0);
  return (sum / b.measures.length ** 0.5) / STANCE.spread + relation(s, c.term.voices[p], c) * 0.08 + (b.rushed ? STANCE.rushed : 0) + (s.support > 38 ? 0.4 : 0);
}

export function stanceOf(s: GameState, c: Content, p: Opp, b: Shape): 'yes' | 'no' | 'abstain' {
  if (b.deals?.includes(p)) return 'yes';
  if (b.confidence && s.term?.pacts.some((x) => x.party === p && x.until >= s.week)) return 'yes';
  const v = stanceScore(s, c, p, b);
  // On a confidence vote, a party that doesn't want an election finds a reason to stay in its seats.
  if (b.confidence && p !== 'CPC' && v < STANCE.abstain && v > STANCE.tooFar && wantsElection(s, c, p).stance !== 'no') return 'abstain';
  // The Conservatives don't sit on their hands. They're for it or they're against you.
  return v >= STANCE.yes ? 'yes' : v >= STANCE.abstain && p !== 'CPC' ? 'abstain' : 'no';
}

// ---------- The whip sheet ----------

export interface BillSheet {
  solid: number; leaning: number; wobbling: number; lost: number;
  yes: number; no: number; away: number;
  need: number;
  rows: { mp: Member; standing: Standing; value: number }[];
  parties: { party: Opp; seats: number; stance: 'yes' | 'no' | 'abstain' }[];
  inds: number;
}

/** Odile's count for one bill: an estimate, sharper after a day on the phones. */
export function sheetFor(s: GameState, c: Content, b: Shape & { id?: Id }): BillSheet {
  const blur = s.term && s.term.sharp > 0 && s.week - s.term.sharp <= 2 ? VOTE.seenSharp : VOTE.seen;
  const whip = roster(s, c).find((x) => x.id === s.term?.cabinet.whip)?.skill ?? 0.3;
  const eye = createRng(`${s.seed}/whip/${s.week}/${b.id ?? b.measures.join()}`);
  const tables = moods(s, c);
  const all = voters(s, c).map((mp) => {
    const v = supportFor(s, c, mp, b, tables) + eye.normal(0, blur * (1.45 - whip * 0.6));
    return { mp, value: v, standing: standingFor(v) };
  });
  const n = (k: Standing): number => all.filter((r) => r.standing === k && !b.excused?.includes(r.mp.id)).length;
  const parties = OPPS.map((party) => ({ party, seats: inParty(s, c, party).length, stance: stanceOf(s, c, party, b) }));
  const sum = (k: string): number => parties.filter((p) => p.stance === k).reduce((t, p) => t + p.seats, 0);
  const inds = inParty(s, c, 'IND').length;
  const away = sum('abstain') + (b.excused?.length ?? 0);
  const voting = all.length + inds + parties.reduce((t, p) => t + p.seats, 0) - away;
  return {
    solid: n('solid'), leaning: n('leaning'), wobbling: n('wobbling'), lost: n('lost'),
    yes: sum('yes'), no: sum('no') + inds, away, need: Math.floor(voting / 2) + 1,
    rows: all.filter((r) => r.standing !== 'solid' || (b.push?.[r.mp.id] ?? 0) !== 0 || b.excused?.includes(r.mp.id)).sort((x, y) => x.value - y.value),
    parties, inds,
  };
}
/** Votes you can count on, plus most of the ones you nearly can. */
export const expected = (w: BillSheet): number => w.solid + w.yes + w.leaning * 0.85 + w.wobbling * 0.3 - w.need;

// ---------- The vote ----------

export function whyNot(s: GameState, c: Content, x: Member, b: Shape): string {
  const grudge = relation(s, x.id, c);
  const worst = b.measures.map((id) => ({ m: measureOf(c, id), k: clash(s, measureOf(c, id), x, b.soft.includes(id)) })).sort((p, q) => q.k.by - p.k.by)[0];
  if (grudge < -4 && (!worst || worst.k.by < 2)) return s.memories.filter((m) => m.who === x.id && m.weight < 0).sort((p, q) => p.weight - q.weight)[0]?.note ?? '';
  if (worst && worst.k.by > 0.7) return worst.m.gripe;
  if (x.faction && factionMood(s, c, x.faction) < -1.5) return 'Nobody from our table has been listened to since the spring.';
  if (mood(s) < -1) return x.margin < 8 ? `I won by ${x.margin} points. I can read a poll.` : 'The people at home aren’t with us on much right now.';
  return x.loyalty < 0.45 ? 'I don’t like being told, is all.' : 'I want to hear it from you, not from Odile.';
}

export function divide(s: GameState, c: Content, b: Bill, reading: 2 | 3): Division {
  const tables = moods(s, c);
  const rows = withStream(s.rng, 'house', (r) => voters(s, c).map((mp) => {
    const swing = r.normal(0, VOTE.dayNoise);
    if (b.excused.includes(mp.id)) return { mp, vote: 'absent' as const };
    const v = supportFor(s, c, mp, b, tables) + swing;
    return { mp, vote: v > 0 ? ('yea' as const) : v > -VOTE.home ? ('absent' as const) : ('nay' as const) };
  }));
  const parties = Object.fromEntries(OPPS.map((p) => [p, stanceOf(s, c, p, b)])) as Division['parties'];
  const seats = (k: string): number => OPPS.filter((p) => parties[p] === k).reduce((n, p) => n + inParty(s, c, p).length, 0);
  const n = (k: string): number => rows.filter((r) => r.vote === k).length;
  const yeas = n('yea') + seats('yes');
  const nays = n('nay') + seats('no') + inParty(s, c, 'IND').length;
  return {
    bill: b.id, reading, what: `${b.title}, ${reading === 2 ? 'second' : 'third'} reading`, yeas, nays, absent: n('absent') + seats('abstain'), parties,
    rebels: rows.filter((r) => r.vote !== 'yea').map((r) => ({ mp: r.mp.id, vote: r.vote as 'nay' | 'absent', why: b.excused.includes(r.mp.id) ? 'You told them they could.' : whyNot(s, c, r.mp, b) })),
    tie: yeas === nays,
    // The Speaker breaks a tie to keep debate going at second reading, and to leave the law alone at third.
    passed: yeas > nays || (yeas === nays && reading === 2),
    confidence: b.confidence,
  };
}

/** A vote with no bill behind it: supply, a Throne Speech, an opposition motion of non-confidence. */
export function confidenceCount(s: GameState, c: Content): { yeas: number; nays: number; holds: boolean; parties: { party: Opp; seats: number; stance: 'yes' | 'no' | 'abstain'; why: string }[] } {
  const shaky = voters(s, c).filter((x) => relation(s, x.id, c) < -11).length;
  const parties = OPPS.map((party) => ({ party, seats: inParty(s, c, party).length, ...wantsElection(s, c, party) }));
  const sum = (k: string): number => parties.reduce((n, p) => n + (p.stance === k ? p.seats : 0), 0);
  const yeas = voters(s, c).length - shaky + sum('yes');
  const nays = sum('no') + inParty(s, c, 'IND').length;
  return { yeas, nays, holds: yeas > nays, parties };
}

/** Would they rather have an election? It depends what you've done to them, and what the polls would do. */
function wantsElection(s: GameState, c: Content, p: Opp): { stance: 'yes' | 'no' | 'abstain'; why: string } {
  if (s.term?.pacts.some((x) => x.party === p && x.until >= s.week)) return { stance: 'yes', why: 'You have a deal.' };
  if (p === 'CPC') return { stance: 'no', why: 'They’d like your job.' };
  const feels = relation(s, c.term.voices[p], c);
  const v = CONFIDENCE.base + feels * CONFIDENCE.relation + (s.support - CONFIDENCE.home) * CONFIDENCE.polls + (s.week < (s.term?.began ?? 0) + CONFIDENCE.freshWeeks ? CONFIDENCE.fresh : 0);
  if (v > CONFIDENCE.yes) return { stance: 'yes', why: 'They’d rather have you than an election.' };
  if (v > 0) return { stance: 'abstain', why: 'They don’t want an election yet, and won’t say so.' };
  return { stance: 'no', why: feels < -4 ? 'They’ve had enough of you.' : 'They like their chances.' };
}

/** What the threat costs, and whether they'd take it. */
export const wouldWalk = (s: GameState, c: Content, x: Member): boolean => x.loyalty + relation(s, x.id, c) * 0.04 < 0.42 || (x.ambition < 0.25 && x.loyalty < 0.6);
export const threatCost = COST.threaten;
export const seatsLeft = (s: GameState, c: Content): number => roster(s, c).filter((x) => partyOf(s, x) !== 'VAC').length;
