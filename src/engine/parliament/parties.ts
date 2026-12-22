// What the other parties want, and what they'll give you for it.
import { COST, STANCE } from '../config/term';
import { applyEffects, type Ctx } from '../core/effects';
import { relation } from '../memory/memory';
import { count } from '../people/roster';
import type { Bill, Content, GameState, Opp } from '../types';
import { live, soften, sticking, wish } from './bills';
import { measureOf, stanceScore } from './division';
import { PARTY_NAME } from './moments';

/** A party won't be bought for a bill it can't stand. */
export function willTalk(s: GameState, c: Content, b: Bill, p: Opp): boolean {
  return count(s, c, p) > 0 && live(b) && b.stage !== 'senate' && !b.deals.includes(p) && stanceScore(s, c, p, b) > STANCE.tooFar && !(b.confidence && p === 'CPC');
}
export const canPact = (s: GameState, c: Content, p: Opp): boolean => (p === 'NDP' || p === 'BQ') && !s.term?.pacts.some((x) => x.party === p && x.until >= s.week) && relation(s, c.term.voices[p], c) > -9 && wish(s, c, p) !== null && s.capital >= COST.pact;

export function offer(x: Ctx, b: Bill, p: Opp, how: 'wish' | 'soften'): { title: string; text: string } | null {
  const { s, c } = x;
  if (!willTalk(s, c, b, p) || s.capital < COST.offer) return null;
  const voice = c.term.voices[p];
  if (how === 'soften') {
    const id = sticking(c, b, p);
    if (!id) return null;
    applyEffects(x, [{ t: 'capital', by: -COST.offer, why: `Traded with ${PARTY_NAME[p]} over the ${b.title}` }]);
    soften(x, b, id);
    b.deals.push(p);
    applyEffects(x, [{ t: 'memory', who: voice, kind: 'favour', weight: 3, note: `You changed the ${b.title} to get us.` }]);
    return { title: c.people[voice]?.name ?? '', text: `It takes one meeting and a pencil. The part about ${measureOf(c, id).name.toLowerCase()} comes back a good deal thinner, and ${PARTY_NAME[p]} will vote for it. They’ll also tell everyone who made it better.` };
  }
  const want = wish(s, c, p);
  if (!want) return null;
  const m = measureOf(c, want);
  applyEffects(x, [
    { t: 'capital', by: -COST.offer, why: `Traded with ${PARTY_NAME[p]} over the ${b.title}` },
    { t: 'promise', id: `wish.${want}`, to: voice, text: `get “${m.name.toLowerCase()}” through the House.`, due: s.week + 30, test: `law:${want}`, stake: 8, kept: `You said you’d pass the ${m.act}, and you passed it.`, broken: `We gave you ${count(s, c, p)} votes for the ${m.act}. We’re still looking for it on the Order Paper.`, public: true },
  ]);
  b.deals.push(p);
  return { title: c.people[voice]?.name ?? '', text: `“${m.name},” says ${c.people[voice]?.name ?? 'their House leader'}. “Through the House. In this lifetime.” You say seven months. There’s a handshake, and then, because everyone in this building has met everyone else in this building, there’s a piece of paper.` };
}

/** Confidence and supply: they keep you alive, and you pay in laws. */
export function pact(x: Ctx, p: Opp): { title: string; text: string } | null {
  const { s, c } = x;
  if (!s.term || !canPact(s, c, p)) return null;
  const want = wish(s, c, p);
  if (!want) return null;
  const voice = c.term.voices[p];
  const m = measureOf(c, want);
  const id = `pact.${p}.${s.week}`;
  applyEffects(x, [
    { t: 'capital', by: -COST.pact, why: `Signed a deal with ${PARTY_NAME[p]}` },
    { t: 'promise', id, to: voice, text: `pass “${m.name.toLowerCase()}”, the price of their support.`, due: s.week + 26, test: `law:${want}`, stake: 10, kept: `The ${m.act} was the price, and you paid it.`, broken: `The ${m.act} was the price. You didn’t pay it. We’re done keeping you alive.`, public: true },
    { t: 'news', outlet: 'standard', text: `Liberals sign deal with ${PARTY_NAME[p]}`, deck: `They’ll back the government on confidence. The price is written down, and it’s ${m.name.toLowerCase()}.`, weight: 84 },
    { t: 'memory', who: voice, kind: 'favour', weight: 4, note: 'You signed something with us, in ink.', public: true },
    { t: 'feel', by: -0.4, half: 20, why: `Needed ${PARTY_NAME[p]} to stay in office.` },
  ]);
  s.term.pacts.push({ party: p, until: s.week + 52, promise: id });
  return { title: c.people[voice]?.name ?? '', text: `Two pages, no adjectives. For a year ${PARTY_NAME[p]} will stand up when you need them to, on money and on confidence and on nothing else. In return, ${m.name.toLowerCase()}, through the House, by the end of the summer of your patience.\n\n“We’ll be reading the Order Paper,” they say. You believe them.` };
}

/** A pact ends when its promise is broken. Returns what to tell you. */
export function tickPacts(s: GameState): string[] {
  const t = s.term;
  if (!t) return [];
  const out: string[] = [];
  t.pacts = t.pacts.filter((p) => {
    const promise = s.commitments.find((q) => q.id === p.promise);
    if (promise?.status === 'broken') { out.push(`${PARTY_NAME[p.party].replace(/^the /, 'The ')} have torn up the deal. You didn’t pay.`); return false; }
    if (p.until === s.week) out.push(`Your year with ${PARTY_NAME[p.party]} is up.`);
    return p.until >= s.week;
  });
  return out;
}
