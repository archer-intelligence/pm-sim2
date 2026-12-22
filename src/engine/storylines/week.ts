import { CALENDAR, CAPITAL, EVENTS, HOUSE, OPINION, QP } from '../config/tuning';
import { isSittingWeek, weekMonday } from '../core/calendar';
import { applyEffects, effectsOf, textOf, type Ctx } from '../core/effects';
import { withStream } from '../core/rng';
import { publishPoll } from '../media/press';
import { settleCommitments } from '../memory/commitments';
import { rollEstimates } from '../parliament/house';
import { setQuestions } from '../parliament/qp';
import type { Ask, Content, GameEvent, GameState, Id } from '../types';
import { tickJulian, tickStrike } from './arcs';

export const monday = (week: number): string => weekMonday(CALENDAR.start, week - 1);
export const isSitting = (week: number): boolean => isSittingWeek(monday(week));
export const WEDNESDAY = 2;

export const whoOf = (a: Ask, s: GameState): Id => (typeof a.who === 'function' ? a.who(s) : a.who);
const inWindow = (s: GameState, w: [number, number]): boolean => s.week >= w[0] && s.week <= w[1];

export function eventById(c: Content, id: Id): GameEvent {
  const e = c.events.find((x) => x.id === id);
  if (!e) throw new Error(`No event ${id}`);
  return e;
}

// ---------- Blocks ----------

export const hasQp = (s: GameState): boolean => s.qp !== null && s.slots[WEDNESDAY] === '';

/** The blocks the next request would use. Wednesday goes last while Question Period is on. */
export function nextSlots(s: GameState, n: number): number[] | null {
  const free = s.slots.flatMap((v, i) => (v === '' ? [i] : []));
  const order = hasQp(s) ? [...free.filter((i) => i !== WEDNESDAY), WEDNESDAY] : free;
  return order.length < n ? null : order.slice(0, n).sort((a, b) => a - b);
}

export function openAsks(s: GameState, c: Content): Ask[] {
  return c.asks.filter((a) => {
    const done = s.done[a.id];
    if (done && !(a.repeats && s.week - done.week >= (a.every ?? 1))) return false;
    return inWindow(s, a.weeks) && (!a.when || a.when(s));
  });
}

// ---------- Monday ----------

export function openWeek(x: Ctx): void {
  const { s, c } = x;
  s.slots = Array.from({ length: s.week === CALENDAR.weeks ? CALENDAR.finalBlocks : 5 }, () => '');
  s.wrap = null;
  s.scene = null;
  s.phase = 'week';
  rollEstimates(s, c, s.week === 1 ? 0 : HOUSE.estimateNoise);
  publishPoll(s);
  if (isSitting(s.week)) setQuestions(s, c);
  else s.qp = null;
  s.inbox = pickEvents(x);
  x.out.push({ type: 'WeekStarted', week: s.week });
}

function pickEvents({ s, c }: Ctx): Id[] {
  const due = s.later.filter((l) => l.week <= s.week);
  const fresh = (e: GameEvent): boolean => !s.done[e.id] && (!e.when || e.when(s));
  const owed = due.map((l) => eventById(c, l.event)).filter(fresh);
  const open = c.events.filter((e) => e.weight > 0 && inWindow(s, e.weeks) && fresh(e) && !owed.includes(e));
  const must = open.filter((e) => e.weight >= 100);
  const maybe = withStream(s.rng, 'events', (r) => r.shuffle(open.filter((e) => e.weight < 100)).filter((e) => r.chance(e.weight / 100)));
  const chosen = [...must, ...owed, ...maybe].slice(0, EVENTS.perWeek).map((e) => e.id);
  // Anything that didn't fit comes back next week.
  s.later = s.later.filter((l) => l.week > s.week || (!chosen.includes(l.event) && fresh(eventById(c, l.event))));
  return chosen;
}

// ---------- Friday ----------

export function closeWeek(x: Ctx): void {
  const { s, c } = x;
  const lines: string[] = [];
  for (const id of s.inbox) {
    const e = eventById(c, id);
    s.done[id] = { week: s.week, choice: 'ignored' };
    lines.push(textOf(e.ifIgnored.after, s));
    applyEffects(x, effectsOf(e.ifIgnored.effects, s));
  }
  s.inbox = [];

  const refused = openAsks(s, c).filter((a) => a.unmet).map((a) => {
    const times = (s.ignored[a.id] = (s.ignored[a.id] ?? 0) + 1);
    applyEffects(x, a.unmet?.(times, s) ?? []);
    return { who: whoOf(a, s), label: textOf(a.label, s), times };
  });

  if (hasQp(s)) {
    s.flags.qpSkips = Number(s.flags.qpSkips ?? 0) + 1;
    applyEffects(x, [{ t: 'support', by: QP.skipSupport * Number(s.flags.qpSkips) }]);
    lines.push(s.flags.qpSkips === 1 ? 'You missed Question Period. The opposition has started counting.' : `You missed Question Period again. Stroud’s office has a counter: ${s.flags.qpSkips}.`);
  }

  lines.push(...tickStrike(x), ...tickJulian(x));
  const { kept, broken } = settleCommitments(x);
  drift(x);
  s.wrap = { refused, lines, kept: kept.map((p) => p.id), broken: broken.map((p) => p.id) };
  s.phase = 'wrap';
  x.out.push({ type: 'WeekEnded', week: s.week });
}

/** Governing wears you down, opinion pulls toward home, and hoarded capital leaks away. */
function drift(x: Ctx): void {
  const { s } = x;
  s.support += (OPINION.home - s.support) * OPINION.pull - OPINION.weeklyWear;
  if (s.capital > CAPITAL.decayAbove) {
    applyEffects(x, [{ t: 'capital', by: -Math.ceil((s.capital - CAPITAL.decayAbove) * CAPITAL.decayRate), why: 'Unspent goodwill fades' }]);
  }
}
