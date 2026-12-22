// Who runs what, who could, and who minds.
import { COST, PEOPLE } from '../config/term';
import { applyEffects, type Ctx } from '../core/effects';
import { relation } from '../memory/memory';
import type { Content, Effect, FileId, GameState, Id, Member, Portfolio, RegionId } from '../types';
import { FACTIONS } from './factions';
import { inParty, member, partyOf, personOf } from './roster';

export const PORTFOLIOS: { id: Portfolio; name: string; file?: FileId }[] = [
  { id: 'finance', name: 'Finance', file: 'cost' }, { id: 'housing', name: 'Housing', file: 'housing' }, { id: 'health', name: 'Health', file: 'health' }, { id: 'trade', name: 'International Trade', file: 'trade' },
  { id: 'energy', name: 'Energy', file: 'energy' }, { id: 'justice', name: 'Justice', file: 'justice' }, { id: 'immigration', name: 'Immigration', file: 'immigration' }, { id: 'house', name: 'House Leader', file: 'democracy' },
  { id: 'labour', name: 'Labour' }, { id: 'foreign', name: 'Foreign Affairs' }, { id: 'indigenous', name: 'Crown–Indigenous Relations' }, { id: 'whip', name: 'Chief Whip' },
];
export const portfolioName = (p: Portfolio): string => PORTFOLIOS.find((x) => x.id === p)?.name ?? p;
export const portfolioFor = (f: FileId): Portfolio => PORTFOLIOS.find((x) => x.file === f)?.id ?? 'house';

export const holds = (s: GameState, who: Id): Portfolio | null => (Object.entries(s.term?.cabinet ?? {}).find(([, v]) => v === who)?.[0] as Portfolio | undefined) ?? null;
export function minister(s: GameState, c: Content, p: Portfolio): Member | null {
  const id = s.term?.cabinet[p];
  return id ? (member(s, c, id) ?? null) : null;
}
/** How well a job is being done. An empty chair is worse than a poor minister. */
export const skillIn = (s: GameState, c: Content, p: Portfolio): number => minister(s, c, p)?.skill ?? 0.2;

/** Backbenchers worth considering: everyone you know by name, and the most able of the rest. */
export function hopefuls(s: GameState, c: Content): Member[] {
  const seated = new Set(Object.values(s.term?.cabinet ?? {}));
  const free = inParty(s, c, 'LPC').filter((m) => !seated.has(m.id) && m.id !== 'pm' && m.id !== 'speaker');
  const known = free.filter((m) => c.people[m.id]);
  const rest = free.filter((m) => !c.people[m.id]).sort((a, b) => b.skill + b.ambition * 0.3 - a.skill - a.ambition * 0.3);
  // One able person from every region, then the best of whoever's left.
  const regions: RegionId[] = ['ATL', 'QC', 'ON', 'MBSK', 'AB', 'BC', 'NORTH'];
  const spread = regions.flatMap((r) => rest.filter((m) => m.region === r).slice(0, r === 'QC' || r === 'ON' ? 3 : 1));
  return [...known, ...new Set([...spread, ...rest.slice(0, 3)])];
}

/** What a cabinet is short of, in words, and how much it costs you every month. */
export function gaps(s: GameState, c: Content, cabinet: Partial<Record<Portfolio, Id | null>>): string[] {
  const seated = Object.values(cabinet).flatMap((id) => (id ? [member(s, c, id)] : [])).filter((m): m is Member => m !== undefined);
  const out: string[] = [];
  const empty = PORTFOLIOS.filter((p) => !cabinet[p.id]);
  if (empty.length > 0) out.push(`Nobody has ${empty.map((p) => p.name).join(' or ')}.`);
  const n = (f: (m: Member) => boolean): number => seated.filter(f).length;
  if (n((m) => m.region === 'QC') < 2) out.push('Quebec has fewer than two seats, and will say so in both languages.');
  for (const [r, name] of [['ATL', 'Atlantic Canada'], ['MBSK', 'Manitoba and Saskatchewan'], ['AB', 'Alberta'], ['BC', 'British Columbia']] as [RegionId, string][]) if (n((m) => m.region === r) === 0) out.push(`Nobody from ${name}.`);
  const women = n((m) => m.woman);
  if (women < 5) out.push(`${women === 0 ? 'No women' : women === 1 ? 'One woman' : `Only ${women} women`} out of twelve.`);
  if (n((m) => m.french) < 4) out.push('Too few people who can do an interview in French.');
  for (const f of FACTIONS) if (n((m) => m.faction === f.id) === 0) out.push(`${f.name} has no one in the room.`);
  return out;
}

export interface Shuffle { to: Partial<Record<Portfolio, Id | null>> }
export function shuffleCost(s: GameState, to: Shuffle['to']): { capital: number; out: Id[]; in: Id[]; moved: Id[] } {
  const before = s.term?.cabinet ?? ({} as Record<Portfolio, Id | null>);
  const after = { ...before, ...to };
  const was = new Set(Object.values(before).filter((x): x is Id => x !== null));
  const now = new Set(Object.values(after).filter((x): x is Id => x !== null));
  const out = [...was].filter((x) => !now.has(x));
  const joined = [...now].filter((x) => !was.has(x));
  const moved = [...now].filter((x) => was.has(x) && holds(s, x) !== Object.entries(after).find(([, v]) => v === x)?.[0]);
  // Filling an empty chair is housekeeping. Moving people is politics.
  const only = out.length === 0 && moved.length === 0;
  return { capital: only ? 0 : COST.shuffle + out.length * COST.demotion, out, in: joined, moved };
}

const BIG: Portfolio[] = ['finance', 'foreign', 'justice', 'health'];

export function shuffle(x: Ctx, to: Shuffle['to']): boolean {
  const { s, c } = x;
  const t = s.term;
  if (!t) return false;
  const after = { ...t.cabinet, ...to };
  const ids = Object.values(after).filter((v): v is Id => v !== null);
  if (new Set(ids).size !== ids.length) return false;
  if (ids.some((id) => { const m = member(s, c, id); return !m || partyOf(s, m) !== 'LPC' || id === 'pm' || id === 'speaker'; })) return false;
  const cost = shuffleCost(s, to);
  if (cost.in.length + cost.out.length + cost.moved.length === 0 || cost.capital > s.capital) return false;
  if (cost.capital > 0 && t.lastShuffle > 0 && s.week - t.lastShuffle < PEOPLE.shuffleGap) return false;
  const was = { ...t.cabinet };
  const effects: Effect[] = [];
  if (cost.capital > 0) {
    effects.push({ t: 'capital', by: -cost.capital, why: 'Shuffled the cabinet' });
    t.lastShuffle = s.week;
  }
  for (const id of cost.out) {
    const job = holds(s, id);
    effects.push({ t: 'memory', who: id, kind: 'abandoned', weight: -8, note: `You took ${portfolioName(job ?? 'house')} away from me on a Tuesday.`, public: true });
    if ((member(s, c, id)?.ambition ?? 0) > 0.7) effects.push({ t: 'add', key: 'plot', by: 1.2 });
  }
  for (const id of cost.in) {
    const job = Object.entries(after).find(([, v]) => v === id)?.[0] as Portfolio;
    effects.push({ t: 'memory', who: id, kind: 'favour', weight: 7, note: `You gave me ${portfolioName(job)}.` }, { t: 'memory', who: id, kind: 'publicPraise', weight: 5, note: 'You put me in cabinet when you didn’t have to.' });
  }
  for (const id of cost.moved) {
    const up = !BIG.includes(holds(s, id) ?? 'house') && BIG.includes(Object.entries(after).find(([, v]) => v === id)?.[0] as Portfolio);
    const down = BIG.includes(holds(s, id) ?? 'house') && !BIG.includes(Object.entries(after).find(([, v]) => v === id)?.[0] as Portfolio);
    effects.push(up ? { t: 'memory', who: id, kind: 'publicPraise', weight: 6, note: 'You moved me up.' } : { t: 'memory', who: id, kind: 'overruled', weight: down ? -7 : -2, note: down ? 'You moved me down and called it a fresh start.' : 'You moved me just as I’d learned where the light switches were.' });
  }
  // The people who thought it would be them.
  const passed = hopefuls(s, c).filter((m) => !ids.includes(m.id) && m.ambition > 0.65).slice(0, 3);
  if (cost.in.length > 0) for (const m of passed) effects.push({ t: 'memory', who: m.id, kind: 'snub', weight: -3, note: 'The phone rang that morning. It was the dentist.', hidden: true });
  t.cabinet = after;
  applyEffects(x, effects);
  const lead = cost.out[0] ?? cost.in[0] ?? cost.moved[0];
  const name = personOf(s, c, lead ?? '')?.name ?? '';
  if (cost.capital > 0) applyEffects(x, [{ t: 'news', outlet: 'standard', text: cost.out.length > 0 ? `${name} out as Prime Minister shuffles cabinet` : 'Prime Minister shuffles the cabinet', deck: gaps(s, c, after)[0] ?? 'Twelve chairs, and for once nobody can find much wrong with who’s in them.', weight: 72 }]);
  for (const p of Object.keys(was) as Portfolio[]) if (p === 'whip' && was.whip !== after.whip) applyEffects(x, [{ t: 'flag', key: 'newWhip', value: s.week }]);
  return true;
}

/** Whoever in cabinet likes you least, and whoever wants your job most. */
export function rival(s: GameState, c: Content): Member | null {
  const locked = s.flags.rival;
  if (typeof locked === 'string') {
    const m = member(s, c, locked);
    if (m && partyOf(s, m) === 'LPC') return m;
  }
  const score = (m: Member): number => m.ambition * 14 - relation(s, m.id, c) * 0.7 - m.loyalty * 4 + (holds(s, m.id) ? 2 : 0);
  return inParty(s, c, 'LPC').filter((m) => c.people[m.id] && m.ambition > 0.5).sort((a, b) => score(b) - score(a))[0] ?? null;
}
export function unhappiest(s: GameState, c: Content): Id | null {
  const ids = Object.values(s.term?.cabinet ?? {}).filter((v): v is Id => v !== null);
  return ids.sort((a, b) => relation(s, a, c) - relation(s, b, c))[0] ?? null;
}
