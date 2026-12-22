// Shared by the content tests: everything the game can say or do, in a given situation.
import { effectsOf, textOf } from '../src/engine/core/effects';
import type { Content, Effect, GameState } from '../src/engine/types';
import { base } from '../src/content/base';
import { content } from '../src/game';

const inBase = { events: new Set(base.events.map((e) => e.id)), asks: new Set(base.asks.map((a) => a.id)), questions: new Set(base.questions.map((q) => q.id)) };
const part = (winter: boolean): Content => ({
  ...content,
  events: content.events.filter((e) => inBase.events.has(e.id) === winter),
  asks: content.asks.filter((a) => inBase.asks.has(a.id) === winter),
  questions: content.questions.filter((q) => inBase.questions.has(q.id) === winter),
  filler: content.filler.filter((f) => (f.term !== true) === winter),
  mps: winter ? content.mps : [],
});
/** The first ten weeks, and everything after them. Together they are all of the content. */
export const winter = part(true);
export const mandate = part(false);

export const everyEffect = (c: Content, s: GameState): Effect[] => [
  ...c.events.flatMap((e) => [...e.choices.flatMap((q) => [...effectsOf(q.effects, s), ...(q.gamble ? [...effectsOf(q.gamble.good.effects, s), ...effectsOf(q.gamble.bad.effects, s)] : [])]), ...effectsOf(e.ifIgnored.effects, s)]),
  ...c.asks.flatMap((a) => {
    const send = typeof a.send === 'function' ? a.send(s) : a.send;
    return [...(a.choices ?? []).flatMap((q) => effectsOf(q.effects, s)), ...effectsOf(a.effects ?? [], s), ...(a.unmet?.(1, s) ?? []), ...(a.unmet?.(3, s) ?? []), ...(send ? [...effectsOf(send.good.effects, s), ...effectsOf(send.bad.effects, s)] : [])];
  }),
  ...c.questions.flatMap((q) => q.answers.flatMap((a) => effectsOf(a.effects ?? [], s))),
  ...c.mps.flatMap((m) => m.deals.flatMap((d) => effectsOf(d.effects, s))),
];

export const everyText = (c: Content, s: GameState): string[] => [
  ...c.events.flatMap((e) => [textOf(e.title, s), textOf(e.body, s), textOf(e.setting, s), textOf(e.ifIgnored.after, s), ...(e.advice ?? []).map((a) => a.line), ...(e.counsel?.lines ?? []).flatMap((l) => [l.yes, l.no]), ...e.choices.flatMap((q) => [q.label, q.hint, textOf(q.after, s), ...(q.gamble ? [textOf(q.gamble.good.after, s), textOf(q.gamble.bad.after, s)] : [])])]),
  ...c.asks.flatMap((a) => {
    const send = typeof a.send === 'function' ? a.send(s) : a.send;
    return [textOf(a.label, s), textOf(a.pitch, s), textOf(a.body, s), ...(a.choices ?? []).flatMap((q) => [q.label, q.hint, textOf(q.after, s)]), ...(send ? [send.good.after('Someone', s), send.bad.after('Someone', s)] : [])];
  }),
  ...c.questions.flatMap((q) => [textOf(q.q, s), ...q.answers.flatMap((a) => [a.line, textOf(a.after, s)])]),
  ...c.mps.flatMap((m) => [textOf(m.reason, s), ...m.deals.flatMap((d) => [d.label, d.hint, textOf(d.after, s)])]),
  ...c.filler.flatMap((f) => [f.text, f.deck]),
  ...(s.term
    ? [...Object.values(c.term.epilogue).map((f) => f(s)), ...c.term.legacy(s), ...c.term.priorities.flatMap((p) => [p.name, p.how, textOf(p.why, s)]), ...c.term.stories.map((q) => q.now(s))]
    : [...Object.values(c.epilogue).map((f) => f(s)), ...c.legacy(s)]),
];
