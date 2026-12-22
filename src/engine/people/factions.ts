// Three tables in the caucus dining room. Each one feels as good as its seats in cabinet and the laws it's seen.
import { PEOPLE } from '../config/term';
import { relation } from '../memory/memory';
import type { Content, FactionId, GameState, Id } from '../types';
import { inParty, member, partyOf } from './roster';

export const FACTIONS: { id: FactionId; name: string; who: string }[] = [
  { id: 'sunday', name: 'The Sunday Group', who: 'Progressives. They meet on Sundays, with an agenda and a casserole.' },
  { id: 'ledger', name: 'The Ledger', who: 'Fiscal hawks and business people. Every meeting ends on time.' },
  { id: 'dirt', name: 'The Dirt Road Caucus', who: 'Small towns and long drives. Left, right, and a long way from an airport.' },
];

export const memberFaction = (s: GameState, c: Content, id: Id): FactionId | null => member(s, c, id)?.faction ?? null;

/** Roughly -5 to 5. Always worked out from what's true now, never stored. */
export function factionMood(s: GameState, c: Content, f: FactionId): number {
  return factionReasons(s, c, f).reduce((n, r) => n + r.by, 0);
}

export function factionReasons(s: GameState, c: Content, f: FactionId): { by: number; why: string }[] {
  const t = s.term;
  if (!t) return [];
  const seated = Object.values(t.cabinet).filter((id) => id && memberFaction(s, c, id) === f).length;
  const size = inParty(s, c, 'LPC').filter((m) => m.faction === f).length;
  const fair = (12 * size) / 176;
  const out: { by: number; why: string }[] = [];
  const add = (by: number, why: string): void => { if (Math.abs(by) >= 0.2) out.push({ by, why }); };
  add(Math.max(-2.2, Math.min(1.6, (seated - fair) * 0.7)), seated < fair ? `Only ${seated} of the twelve cabinet chairs.` : `${seated} cabinet chairs. They’ve counted.`);
  const laws = t.bills.filter((b) => ['assent', 'regs', 'law'].includes(b.stage) && s.week - b.since < 40).flatMap((b) => b.measures);
  const lean = laws.reduce((n, id) => n + (c.term.measures.find((m) => m.id === id)?.lean ?? 0), 0);
  const rural = laws.reduce((n, id) => n + (c.term.measures.find((m) => m.id === id)?.kinds?.rural ?? 0), 0);
  if (f === 'sunday') add(Math.max(-2, Math.min(2, -lean * 0.45)), lean < 0 ? 'The laws you’ve passed look like theirs.' : 'The laws you’ve passed look like somebody else’s.');
  if (f === 'ledger') add(Math.max(-2, Math.min(2, lean * 0.45)) , lean > 0 ? 'The laws you’ve passed look like theirs.' : 'The laws you’ve passed look like somebody else’s.');
  if (f === 'ledger') add(-Math.max(0, Math.min(2, (t.spending - 6) * 0.18)), `You’ve committed $${Math.round(t.spending)} billion a year. They keep a tab.`);
  if (f === 'dirt') add(Math.max(-2, Math.min(2, rural * 0.9)), rural < 0 ? 'What you’ve passed was written in a city.' : 'You’ve passed something they can use at home.');
  const chair = chairOf(s, c, f);
  if (chair) add(Math.max(-1.6, Math.min(1.6, relation(s, chair, c) * 0.13)), `${c.people[chair]?.name ?? 'Their chair'} speaks for them, and remembers.`);
  else add(-0.8, 'Nobody speaks for them to you any more.');
  const last = Number(s.flags[`table.${f}`] ?? -99);
  if (s.week - last < PEOPLE.table) add(1.4 * (1 - (s.week - last) / PEOPLE.table), 'You sat at their table.');
  return out;
}

/** All three at once, for when every MP is about to be asked. */
export const moods = (s: GameState, c: Content): Record<FactionId, number> => ({ sunday: factionMood(s, c, 'sunday'), ledger: factionMood(s, c, 'ledger'), dirt: factionMood(s, c, 'dirt') });

export function chairOf(s: GameState, c: Content, f: FactionId): Id | null {
  const id = c.term.chairs[f];
  const m = member(s, c, id);
  return m && partyOf(s, m) === 'LPC' ? id : null;
}

export const moodWord = (v: number): string => (v >= 2 ? 'Happy' : v >= 0.6 ? 'Content' : v >= -0.6 ? 'Watching you' : v >= -2 ? 'Grumbling' : 'Close to open revolt');
