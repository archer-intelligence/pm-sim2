// Four people who think they know. Each one is good at some things, wrong about others, and never marked
// as right. The game keeps score, so you can learn who to listen to about what.
import { createRng } from '../core/rng';
import { textOf } from '../core/effects';
import type { AdvisorRole, Content, GameEvent, GameState, Id, Topic, Verdict } from '../types';

export const TOPICS: Record<Topic, string> = { caucus: 'your own MPs', press: 'the press', policy: 'whether things work', provinces: 'the premiers', house: 'the House' };
export const ROLE_NAME: Record<AdvisorRole, string> = { chief: 'keeping you alive', policy: 'what will last', comms: 'tomorrow’s headline', clerk: 'what will actually work' };

export const gambles = (e: GameEvent): GameEvent['choices'] => e.choices.filter((c) => c.gamble);

/** Decide in advance how each gamble would turn out, and what each advisor sees when they look at it. */
export function setCounsel(s: GameState, c: Content, e: GameEvent): void {
  const t = s.term;
  // A gamble is a gamble whether or not anybody at the table has a view on it.
  if (!t || (!e.counsel && gambles(e).length === 0)) return;
  const r = createRng(`${s.seed}/counsel/${e.id}/${s.week}`);
  const rolls = Object.fromEntries(gambles(e).map((ch) => [ch.id, r.chance(ch.gamble?.odds(s) ?? 0.5)]));
  t.counsel[e.id] = {
    rolls,
    says: (e.counsel?.lines ?? []).map((l) => {
      const a = c.term.advisors[l.role];
      const right = r.chance(a.skill[e.counsel?.topic ?? 'policy']);
      const lean = r.chance(Math.abs(a.bias)) ? a.bias > 0 : null;
      return { role: l.role, on: l.on, yes: right ? rolls[l.on] === true : (lean ?? rolls[l.on] !== true) };
    }),
  };
}

/** What they're saying to you now, in their own words. */
export function advice(s: GameState, c: Content, e: GameEvent): { who: Id; line: string }[] {
  const heard = s.term?.counsel[e.id];
  if (!e.counsel || !heard) return e.advice ?? [];
  return e.counsel.lines.map((l) => ({ who: c.term.advisors[l.role].who(s), line: heard.says.find((h) => h.role === l.role && h.on === l.on)?.yes ? l.yes : l.no }));
}

/** Once a gamble has been taken, everyone who guessed at it finds out. */
export function judge(s: GameState, c: Content, e: GameEvent, choice: Id): void {
  const t = s.term;
  const heard = t?.counsel[e.id];
  if (!t || !heard || !e.counsel || heard.rolls[choice] === undefined) return;
  for (const h of heard.says.filter((q) => q.on === choice)) {
    const l = e.counsel.lines.find((q) => q.role === h.role && q.on === choice);
    if (l) t.verdicts.push({ who: c.term.advisors[h.role].who(s), topic: e.counsel.topic, event: textOf(e.title, s), week: s.week, line: h.yes ? l.yes : l.no, right: h.yes === heard.rolls[choice], due: s.week });
  }
}

export const verdictsOf = (s: GameState, who: Id): Verdict[] => (s.term?.verdicts ?? []).filter((v) => v.who === who);
/** Their record so far, by subject. */
export function recordOf(s: GameState, who: Id): { topic: Topic; right: number; of: number }[] {
  const out: { topic: Topic; right: number; of: number }[] = [];
  for (const v of verdictsOf(s, who)) {
    const row = out.find((r) => r.topic === v.topic) ?? (out.push({ topic: v.topic, right: 0, of: 0 }), out[out.length - 1]);
    if (row) { row.of += 1; row.right += v.right ? 1 : 0; }
  }
  return out;
}
