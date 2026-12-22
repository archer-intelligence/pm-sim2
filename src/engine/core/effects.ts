import { CAPITAL } from '../config/tuning';
import { halfLife, memoriesOf } from '../memory/memory';
import { HEAT } from '../config/term';
import type { Content, DomainEvent, Effect, Effects, GameState, Portfolio, TermEffect, Text } from '../types';
import { withStream } from './rng';

/** The state being built by one step, the content it reads, and the events it has produced. */
export interface Ctx { s: GameState; c: Content; out: DomainEvent[] }

export const textOf = (t: Text, s: GameState): string => (typeof t === 'function' ? t(s) : t);
export const effectsOf = (e: Effects, s: GameState): Effect[] => (typeof e === 'function' ? e(s) : e);
const nextId = (s: GameState, prefix: string): string => `${prefix}${(s.counter += 1)}`;

export function applyEffects(x: Ctx, effects: Effect[]): void {
  for (const e of effects) applyOne(x, e);
}

function applyOne(x: Ctx, e: Effect): void {
  const { s } = x;
  switch (e.t) {
    case 'memory': {
      if (!x.c.people[e.who] && !(s.term && /^(mp|empty)\.\d+$/.test(e.who))) throw new Error(`Nobody called ${e.who}`);
      const memory = {
        id: nextId(s, 'm'), week: e.week ?? s.week, who: e.who, about: 'pm', kind: e.kind, weight: e.weight,
        halfLifeWeeks: halfLife(e.kind), note: e.note, facts: e.facts ?? {}, public: e.public ?? false, hidden: e.hidden ?? false,
      };
      s.memories.push(memory);
      x.out.push({ type: 'MemoryMade', memory });
      return;
    }
    case 'capital': {
      const before = s.capital;
      s.capital = Math.min(CAPITAL.max, Math.max(0, s.capital + e.by));
      const by = s.capital - before;
      if (by === 0) return;
      s.changes.push({ week: s.week, what: 'capital', by, why: e.why });
      x.out.push({ type: 'CapitalChanged', by, why: e.why });
      return;
    }
    case 'support':
      s.support = Math.min(60, Math.max(12, s.support + e.by));
      return;
    case 'flag':
      s.flags[e.key] = e.value;
      return;
    case 'add':
      s.flags[e.key] = Number(s.flags[e.key] ?? 0) + e.by;
      return;
    case 'promise': {
      const same = s.commitments.find((p) => p.id === e.id && p.status === 'open');
      if (same) {
        same.due = e.due;
        return;
      }
      const commitment = { id: e.id, to: e.to, text: e.text, week: e.week ?? s.week, due: e.due, test: e.test, stake: e.stake, kept: e.kept, broken: e.broken, public: e.public ?? false, status: 'open' as const };
      s.commitments.push(commitment);
      x.out.push({ type: 'PromiseMade', commitment });
      return;
    }
    case 'say':
      s.record.push({ id: nextId(s, 'r'), week: s.week, issue: e.issue, stance: e.stance, line: e.line, truth: e.truth });
      return;
    case 'news':
      s.headlines.push({ week: s.week, outlet: e.outlet, text: e.text, deck: e.deck, weight: e.weight });
      return;
    case 'later': {
      const wait = withStream(s.rng, 'events', (r) => r.int(e.in[0], e.in[1]));
      s.later.push({ event: e.event, week: s.week + wait });
      return;
    }
    case 'reveal':
      for (const m of memoriesOf(s, e.who)) m.hidden = false;
      return;
    default:
      applyTerm(x, e);
  }
}

/** Effects that only mean something once you're past the first winter. */
function applyTerm({ s, out }: Ctx, e: TermEffect): void {
  const t = s.term;
  if (!t) return;
  switch (e.t) {
    case 'feel': t.feelings.push({ week: s.week, by: e.by, half: e.half, why: e.why, ...(e.region ? { region: e.region } : {}) }); return;
    case 'heat': t.files[e.file] = Math.min(HEAT.max, Math.max(0, t.files[e.file] + e.by)); return;
    case 'seat': {
      t.seats[e.mp] = e.to;
      if (e.to !== 'LPC') for (const p of Object.keys(t.cabinet) as Portfolio[]) if (t.cabinet[p] === e.mp) t.cabinet[p] = null;
      return;
    }
    case 'cabinet': t.cabinet[e.portfolio] = e.who; return;
    case 'story': {
      const q = t.stories[e.id];
      if (!q) return;
      q.end = e.end;
      q.ended = s.week;
      s.later = s.later.filter((l) => !l.event.startsWith(`${e.id}.`));
      return;
    }
    case 'hours': t.extraHours += e.by; return;
    case 'sharpen': t.sharp = s.week; return;
    case 'speed': { const b = t.bills.find((q) => q.id === e.bill); if (b) b.left = Math.max(1, b.left - e.by); return; }
    case 'consult': { const b = t.bills.find((q) => q.id === e.bill); if (b) b.consulted = true; return; }
    case 'end':
      s.ending = e.ending;
      s.phase = 'over';
      out.push({ type: 'GameEnded', ending: e.ending });
  }
}
