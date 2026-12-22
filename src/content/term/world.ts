// Shorthand for writing the mandate: effects, and questions about who's where.
import { createRng } from '../../engine/core/rng';
import { relation } from '../../engine/memory/memory';
import { sheetFor } from '../../engine/parliament/division';
import { minister, rival } from '../../engine/people/cabinet';
import { factionMood } from '../../engine/people/factions';
import { count, inParty, member, partyOf, personOf } from '../../engine/people/roster';
import { sits, writWeek } from '../../engine/term/season';
import type { AdviceLine, Bill, Content, Effect, FileId, GameEvent, GameState, Id, Member, PartyId, Portfolio, RegionId, Topic } from '../../engine/types';

let content: Content | null = null;
export const bind = (c: Content): Content => (content = c);
export const world = (): Content => { if (!content) throw new Error('Content isn’t ready'); return content; };

export const feel = (by: number, half: number, why: string, region?: RegionId): Effect => ({ t: 'feel', by, half, why, ...(region ? { region } : {}) });
export const heat = (file: FileId, by: number): Effect => ({ t: 'heat', file, by });
export const seatTo = (mp: Id, to: PartyId): Effect => ({ t: 'seat', mp, to });
export const over = (ending: Id): Effect => ({ t: 'end', ending });
export const closes = (id: Id, end: string): Effect => ({ t: 'story', id, end });

export const TERM_WEEKS: [number, number] = [11, 999];
export const nameOf = (s: GameState, id: Id): string => personOf(s, world(), id)?.name ?? 'Somebody';
export const first = (s: GameState, id: Id): string => nameOf(s, id).split(' ')[0] ?? '';
export const feels = (s: GameState, id: Id): number => relation(s, id, world());
export const mp = (s: GameState, id: Id): Member | undefined => member(s, world(), id);
export const they = (s: GameState, id: Id): { they: string; them: string; their: string; They: string } => (mp(s, id)?.woman ? { they: 'she', them: 'her', their: 'her', They: 'She' } : { they: 'he', them: 'him', their: 'his', They: 'He' });
export const has = (s: GameState, p: Portfolio): Member | null => (s.term ? minister(s, world(), p) : null);
export const holder = (s: GameState, p: Portfolio, otherwise: Id): Id => s.term?.cabinet[p] ?? otherwise;
export const inCabinet = (s: GameState, id: Id): boolean => Object.values(s.term?.cabinet ?? {}).includes(id);
export const inCaucus = (s: GameState, id: Id): boolean => { const m = mp(s, id); return m !== undefined && partyOf(s, m) === 'LPC'; };
export const partyNow = (s: GameState, id: Id): PartyId | undefined => { const m = mp(s, id); return m && partyOf(s, m); };
export const seats = (s: GameState, p: PartyId): number => count(s, world(), p);
export const theRival = (s: GameState): Id => (s.term ? rival(s, world())?.id : undefined) ?? 'julian';
export const table = (s: GameState, f: 'sunday' | 'ledger' | 'dirt'): number => factionMood(s, world(), f);
export const sitting = (s: GameState): boolean => sits(s, s.week);
export const writSoon = (s: GameState): boolean => s.week > writWeek - 12;
export const season = (s: GameState): string => s.term?.season.id ?? 'winter';
export const sheet = (s: GameState, b: Bill): ReturnType<typeof sheetFor> => sheetFor(s, world(), b);
export const doubters = (s: GameState, b: Bill): Id[] => sheet(s, b).rows.filter((r) => r.standing !== 'solid').map((r) => r.mp.id);
export const chief = (s: GameState): Id => world().term.advisors.chief.who(s);
export const policy = (s: GameState): Id => world().term.advisors.policy.who(s);

/** The same generated MP every time this is asked in the same game. */
export function cast(s: GameState, role: string, fits: (m: Member) => boolean): Id {
  const kept = s.flags[`cast.${role}`];
  if (typeof kept === 'string') return kept;
  const pool = inParty(s, world(), 'LPC').filter((m) => m.id.startsWith('mp.') && !inCabinet(s, m.id));
  const good = pool.filter(fits);
  // Everyone draws a number and the lowest gets the part, so losing somebody else never recasts it.
  const draw = (m: Member): number => createRng(`${s.seed}/cast/${role}/${m.id}`).next();
  return (good.length > 0 ? good : pool).map((m) => ({ id: m.id, n: draw(m) })).reduce((a, b) => (b.n < a.n ? b : a)).id;
}
/** A different one every week. */
export const someone = (s: GameState, role: string, fits: (m: Member) => boolean = () => true): Id => cast({ ...s, seed: `${s.seed}/${s.week}`, flags: s.flags }, role, fits);

/** A different telling each time a repeating thing comes around. */
export const vary = (every: number, tellings: readonly string[]) => (s: GameState): string => tellings[(Math.floor(s.week / every) + s.seed.length) % tellings.length] ?? '';

type Loose = Omit<GameEvent, 'weeks' | 'weight'> & { weight?: number };
export const ev = (e: Loose): GameEvent => ({ weeks: TERM_WEEKS, weight: 10, ...e });
/** One beat of a storyline: it only comes when the last one asks for it. */
export const beat = (e: Loose): GameEvent => ({ weeks: TERM_WEEKS, ...e, weight: 0 });
export const ask4 = (topic: Topic, on: Id, chiefs: [string, string], policys: [string, string], comms: [string, string], clerk: [string, string]): { topic: Topic; lines: AdviceLine[] } => ({
  topic, lines: ([['chief', chiefs], ['policy', policys], ['comms', comms], ['clerk', clerk]] as const).map(([role, [yes, no]]) => ({ role, on, yes, no })),
});
