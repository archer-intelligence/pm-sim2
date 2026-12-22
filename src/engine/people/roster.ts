// The 343 people in the House. They're worked out from the seed, not stored: only what changes is saved.
import { CROSSED } from '../config/term';
import { nameHash } from '../core/hash';
import { createRng, type Rng } from '../core/rng';
import type { Content, GameState, Id, Member, NamedSeat, PartyId, Person, Riding, Wing } from '../types';

const ORDER: PartyId[] = ['LPC', 'CPC', 'BQ', 'NDP', 'GPC'];
const WINGS: Record<string, [Wing, number][]> = {
  LPC: [['left', 32], ['centre', 44], ['right', 24]], CPC: [['centre', 35], ['right', 65]], BQ: [['left', 40], ['centre', 50], ['right', 10]], NDP: [['left', 85], ['centre', 15]], GPC: [['left', 70], ['centre', 30]],
};
const WOMEN: Record<string, number> = { LPC: 0.43, CPC: 0.22, BQ: 0.38, NDP: 0.5, GPC: 0.5 };

const cache = new Map<string, Member[]>();

export function roster(s: GameState, c: Content): Member[] {
  const hung = s.term?.hung === true;
  const key = `${hung ? 'hung' : 'slim'}/${s.seed}`;
  const kept = cache.get(key);
  if (kept) return kept;
  if (cache.size > 24) cache.clear();
  const made = build(createRng(`${s.seed}/roster`), c, hung);
  cache.set(key, made);
  index.set(made, new Map(made.map((m) => [m.id, m])));
  return made;
}
const index = new WeakMap<Member[], Map<Id, Member>>();

export const member = (s: GameState, c: Content, id: Id): Member | undefined => index.get(roster(s, c))?.get(id);
export const partyOf = (s: GameState, m: Member): PartyId => s.term?.seats[m.id] ?? m.party;
export const inParty = (s: GameState, c: Content, p: PartyId): Member[] => roster(s, c).filter((m) => partyOf(s, m) === p);
export const count = (s: GameState, c: Content, p: PartyId): number => inParty(s, c, p).length;

/** Anyone at all: the written characters, or one of the generated MPs. */
export function personOf(s: GameState | null, c: Content, id: Id): Person | undefined {
  const written = c.people[id];
  if (written || !s?.term) return written;
  const m = member(s, c, id);
  return m && { id: m.id, name: m.name, role: `MP for ${m.riding}`, group: 'caucus', core: false, base: 0, about: m.about, want: '' };
}

const lead = (r: Riding, p: number): number => (r.base[p] ?? 0) - Math.max(...r.base.slice(0, 5).filter((_, i) => i !== p));

function build(rng: Rng, c: Content, hung: boolean): Member[] {
  const { ridings } = c.term;
  const party = ridings.map((r) => ORDER[r.base.indexOf(Math.max(...r.base.slice(0, 5)))] as PartyId);
  if (!hung) {
    // The closest seats changed hands since the last election, one way or another.
    const near = (p: PartyId): number[] => ridings.map((_, i) => i).filter((i) => party[i] === p).sort((a, b) => lead(ridings[b] as Riding, 0) - lead(ridings[a] as Riding, 0));
    const tories = near('CPC');
    tories.slice(0, CROSSED.fromCPC).forEach((i) => { party[i] = 'LPC'; });
    near('BQ').slice(0, CROSSED.fromBQ).forEach((i) => { party[i] = 'LPC'; });
    party[tories[CROSSED.fromCPC] as number] = 'VAC';
  }
  const taken = new Set<string>(Object.values(c.people).map((p) => p.name));
  const named = new Map<number, NamedSeat>();
  for (const seat of c.term.seats) {
    const fits = ridings.map((r, i) => ({ r, i })).filter(({ r, i }) => !named.has(i) && party[i] === seat.party && r.province === seat.province);
    const best = fits.sort((a, b) => far(a.r, seat, ORDER.indexOf(seat.party)) - far(b.r, seat, ORDER.indexOf(seat.party)))[0];
    if (!best) throw new Error(`No seat for ${seat.id}`);
    named.set(best.i, seat);
  }
  return ridings.map((r, i) => {
    const p = party[i] as PartyId;
    const seat = named.get(i);
    const p0 = Math.max(0, ORDER.indexOf(p));
    const margin = Math.round(Math.max(0.3, Math.abs(lead(r, p0))) * 10) / 10;
    const rolls = { woman: rng.chance(WOMEN[p] ?? 0.4), wing: rng.weighted(WINGS[p] ?? WINGS.LPC as [Wing, number][], ([, w]) => w)[0], loyalty: unit(rng, 0.6, 0.17), ambition: unit(rng, 0.45, 0.2), skill: unit(rng, 0.5, 0.17), french: rng.chance(r.fr > 60 ? 1 : 0.12 + r.fr / 100) };
    const name = nameFor(rng, c, r, rolls.woman, taken);
    const job = rng.pick(c.term.names.jobs[r.kind]);
    const note = rng.pick(c.term.names.notes);
    const base = { riding: seat?.riding ?? r.name, province: r.province, region: r.region, kind: seat?.kind ?? r.kind, party: p, margin, base: r.base };
    const t = seat && c.term.traits[seat.id];
    if (seat) {
      const who = c.people[seat.id];
      const wing = t?.wing ?? rolls.wing;
      return { ...base, ...rolls, ...t, wing, region: r.region, id: seat.id, name: who?.name ?? name, faction: factionOf(p, wing, base.kind), about: who?.about ?? '' };
    }
    return { ...base, ...rolls, id: p === 'VAC' ? `empty.${i}` : `mp.${i}`, name, faction: factionOf(p, rolls.wing, r.kind), about: `${job.charAt(0).toUpperCase()}${job.slice(1)} before politics. ${note}` };
  });
}

const far = (r: Riding, seat: NamedSeat, p: number): number => Math.abs(Math.abs(lead(r, p)) - seat.margin) + (seat.kind && r.kind !== seat.kind ? 6 : 0);
const unit = (r: Rng, mean: number, sd: number): number => Math.round(Math.min(0.97, Math.max(0.05, r.normal(mean, sd))) * 100) / 100;
const factionOf = (p: PartyId, wing: Wing, kind: Member['kind']): Member['faction'] => (p !== 'LPC' ? null : kind === 'rural' || kind === 'remote' || kind === 'smalltown' ? 'dirt' : wing === 'left' ? 'sunday' : wing === 'right' ? 'ledger' : null);

function nameFor(rng: Rng, c: Content, r: Riding, woman: boolean, taken: Set<string>): string {
  const { pools, mixFor, blocked } = c.term.names;
  const mix = Object.entries(mixFor(r));
  for (let i = 0; i < 80; i += 1) {
    const pool = pools[rng.weighted(mix, ([, w]) => w)[0]];
    if (!pool) throw new Error('No such name pool');
    const name = `${rng.pick(woman ? pool.f : pool.m)} ${rng.pick(pool.last)}`;
    if (taken.has(name) || blocked.has(nameHash(name))) continue;
    taken.add(name);
    return name;
  }
  throw new Error('Ran out of names');
}
