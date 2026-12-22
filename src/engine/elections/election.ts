// The country votes. Every riding is worked out by itself, from how it voted last time and what you've done since.
// This is the short version: the full campaign, with debates, is a later phase (README 6.9).
import { OPINION } from '../config/tuning';
import { ELECTION, PARTIES } from '../config/term';
import { withStream } from '../core/rng';
import { PASSED } from '../parliament/bills';
import { inRegion, target } from '../term/opinion';
import { partyOf, roster } from '../people/roster';
import type { Content, GameState, PartyId, RegionId, Results } from '../types';

export const PITCHES: { id: string; name: string; hint: string }[] = [
  { id: 'record', name: 'Here’s what we did', hint: 'As good as the list is. People will check it against what you said.' },
  { id: 'warn', name: 'Look at who else wants it', hint: 'Works when they’re already nervous about her. She’ll have an answer ready.' },
  { id: 'new', name: 'Here’s what comes next', hint: 'A fresh promise. Worth as much as your last ones were.' },
  { id: 'plain', name: 'I got some of it wrong', hint: 'Nobody ever says it. It lands best when there’s something to be sorry for.' },
];

const counts = (s: GameState): { laws: number; kept: number; broken: number } => ({
  laws: (s.term?.bills ?? []).filter((b) => PASSED.includes(b.stage)).length,
  kept: s.commitments.filter((p) => p.status === 'kept').length,
  broken: s.commitments.filter((p) => p.status === 'broken').length,
});

/** What the campaign adds. It can't save a bad record, only show a good one properly. */
export function pitchWorth(s: GameState, pitch: string): number {
  const { laws, kept, broken } = counts(s);
  switch (pitch) {
    case 'record': return Math.min(ELECTION.lawCap, laws * ELECTION.perLaw + kept * ELECTION.perKept) - broken * ELECTION.perBroken * 0.7 - 0.4;
    case 'warn': return s.support < 33 ? 1.1 : 0.2;
    case 'new': return 1.5 - broken * ELECTION.perBroken;
    case 'plain': return broken >= 3 ? 1.2 : -0.3;
    default: return 0;
  }
}

export function runElection(s: GameState, c: Content, pitch: string, regions: RegionId[], early: boolean): Results {
  return withStream(s.rng, 'house', (r) => {
    const lift = pitchWorth(s, pitch) + Math.min(ELECTION.chestCap, Number(s.flags.chest ?? 0) * ELECTION.chest) + (early ? ELECTION.early : 0);
    const gov = Math.min(50, Math.max(14, (s.support * 0.6 + target(s) * 0.4) + lift + r.normal(0, ELECTION.noise)));
    const cpc = OPINION.oppGap - gov + r.normal(0, 1);
    // When the two big parties squeeze, the small ones shrink, and the other way round.
    const room = 1 - ELECTION.squeeze * ((gov - 34) / 34);
    const want = [gov, cpc, ELECTION.BQ + r.normal(0, 0.4), (ELECTION.NDP + r.normal(0, 0.8)) * room, ELECTION.GPC, ELECTION.OTH];
    const all = want.reduce((n, v) => n + v, 0);
    const share = want.map((v) => (v / all) * 100);
    const { ridings } = c.term;
    const was = share.map((_, p) => ridings.reduce((n, q) => n + (q.base[p] ?? 0), 0) / ridings.length);
    const here = new Map<RegionId, number>();
    const pull = (g: RegionId): number => here.get(g) ?? (here.set(g, Math.max(-ELECTION.regionCap, Math.min(ELECTION.regionCap, inRegion(s, g) * ELECTION.region)) + (regions.includes(g) ? ELECTION.target : 0) + r.normal(0, 0.05)), here.get(g) as number);

    const seats: Results['seats'] = { LPC: 0, CPC: 0, BQ: 0, NDP: 0, GPC: 0, IND: 0 };
    const byRegion = {} as Results['byRegion'];
    const won: Results['won'] = [];
    const people: Results['people'] = [];
    roster(s, c).forEach((m, i) => {
      const base = ridings[i]?.base ?? m.base;
      const known = m.id !== `mp.${i}` && m.id !== `empty.${i}`;
      const score = share.map((v, p) => {
        const b = base[p] ?? 0;
        if (b <= 0 || p === 5) return -99;
        return Math.log(b) + Math.log(v / (was[p] ?? 1)) + (p === 0 ? pull(m.region) : 0) + r.normal(0, ELECTION.local);
      });
      const order = score.map((v, p) => ({ p, v })).sort((a, b) => b.v - a.v);
      const first = order[0] ?? { p: 0, v: 0 };
      const to = PARTIES[first.p] as Exclude<PartyId, 'VAC'>;
      const from = partyOf(s, m);
      const total = score.reduce((n, v) => n + Math.exp(v), 0);
      const margin = Math.round(((Math.exp(first.v) - Math.exp(order[1]?.v ?? 0)) / total) * 1000) / 10;
      seats[to] += 1;
      const g = (byRegion[m.region] ??= {});
      g[to] = (g[to] ?? 0) + 1;
      if (to !== from) won.push({ riding: m.riding, from, to, region: m.region, margin });
      if (known && c.people[m.id] && from === 'LPC') people.push({ mp: m.id, held: to === 'LPC', margin });
    });
    return { seats, share: Object.fromEntries(['LPC', 'CPC', 'BQ', 'NDP', 'GPC'].map((p, i) => [p, Math.round((share[i] ?? 0) * 10) / 10])), won, people, byRegion };
  });
}

/** Most seats keeps the job, by custom. So does second place, if the House will have you: that's a later phase. */
export function outcome(r: Results): 'majority' | 'minority' | 'second' {
  if (r.seats.LPC >= 172) return 'majority';
  return r.seats.LPC > r.seats.CPC ? 'minority' : 'second';
}
