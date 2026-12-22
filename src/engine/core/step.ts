import { CALENDAR, HOUSE } from '../config/tuning';
import { caucusHolds, holdVote, isOut, isPaired, ndpVote, rollEstimates } from '../parliament/house';
import { answer, finishQp } from '../parliament/qp';
import { closeWeek, eventById, hasQp, nextSlots, openAsks, openWeek, WEDNESDAY, whoOf } from '../storylines/week';
import { judge } from '../people/advisors';
import { closeTermWeek, nextTermWeek } from '../term/mandate';
import type { Choice, Command, Content, DomainEvent, GameEvent, GameState, Id, Mark } from '../types';
import { applyEffects, effectsOf, textOf, type Ctx } from './effects';
import { runTerm } from './step-term';

/** The whole game: a state and a command in, a new state out. A command that isn't allowed changes nothing. */
export function step(state: GameState, command: Command, c: Content): { state: GameState; events: DomainEvent[] } {
  const x: Ctx = { s: copy(state), c, out: [] };
  return run(x, command) ? { state: x.s, events: x.out } : { state, events: [] };
}

/** The state is plain data, so this is all a copy needs. Several times quicker than structuredClone. */
function copy<T>(v: T): T {
  if (typeof v !== 'object' || v === null) return v;
  if (Array.isArray(v)) return v.map(copy) as T;
  const out: Record<string, unknown> = {};
  for (const k in v) out[k] = copy(v[k]);
  return out as T;
}

export const allowed = (s: GameState, ch: Pick<Choice, 'when' | 'capital'>): boolean => (!ch.when || ch.when(s)) && s.capital >= (ch.capital ?? 0);

function run(x: Ctx, cmd: Command): boolean {
  const { s, c } = x;
  switch (cmd.type) {
    case 'choose': {
      if (s.phase !== 'week' || !s.inbox.includes(cmd.event)) return false;
      const e = eventById(c, cmd.event);
      const ch = e.choices.find((k) => k.id === cmd.choice);
      if (!ch || !allowed(s, ch)) return false;
      s.inbox = s.inbox.filter((id) => id !== e.id);
      s.done[e.id] = { week: s.week, choice: ch.id };
      const who = typeof e.speaker === 'function' ? e.speaker(s) : e.speaker;
      take(x, ch, textOf(e.title, s), who, e);
      return true;
    }
    case 'spend': {
      const ask = openAsks(s, c).find((a) => a.id === cmd.ask);
      const slots = ask && nextSlots(s, ask.blocks ?? 1);
      if (s.phase !== 'week' || !ask || !slots) return false;
      useSlots(s, slots, textOf(ask.label, s));
      s.done[ask.id] = { week: s.week, choice: 'met' };
      if (ask.choices) {
        s.scene = { kind: 'ask', id: ask.id };
        s.phase = 'scene';
      } else {
        // Who and what this was, before it changes anything.
        const [title, text, who] = [textOf(ask.label, s), textOf(ask.body, s), whoOf(ask, s)];
        applyEffects(x, effectsOf(ask.effects ?? [], s));
        if (ask.id === 'phones') rollEstimates(s, c, HOUSE.estimateNoiseSharp);
        if (ask.id === 'prep' && s.qp) s.qp.prepped = true;
        show(x, title, text, who);
      }
      return true;
    }
    case 'answer': {
      if (s.phase !== 'scene' || s.scene?.kind !== 'ask') return false;
      const id = s.scene.id;
      const ask = c.asks.find((a) => a.id === id);
      const ch = ask?.choices?.find((k) => k.id === cmd.choice);
      if (!ask || !ch || !allowed(s, ch)) return false;
      s.done[ask.id] = { week: s.week, choice: ch.id };
      take(x, ch, textOf(ask.label, s), whoOf(ask, s));
      return true;
    }
    case 'deal': {
      const mp = c.mps.find((m) => m.id === cmd.mp);
      const deal = mp?.deals.find((d) => d.id === cmd.deal);
      if (s.phase !== 'week' || !mp || !deal || dealDone(s, mp.id, deal.id) || isOut(s, mp.id) || isPaired(s, mp.id) || !allowed(s, deal)) return false;
      if (deal.block) {
        const slots = nextSlots(s, 1);
        if (!slots) return false;
        useSlots(s, slots, deal.label);
      }
      s.done[`${mp.id}/${deal.id}`] = { week: s.week, choice: 'done' };
      take(x, deal, c.people[mp.id]?.name ?? '', mp.id);
      return true;
    }
    case 'qp':
      if (s.phase !== 'week' || !hasQp(s)) return false;
      s.slots[WEDNESDAY] = 'Question Period';
      s.phase = 'qp';
      return true;
    case 'stance':
      if (s.phase !== 'qp') return false;
      if (answer(x, cmd.stance)) {
        const r = finishQp(x);
        show(x, r.title, r.text, 'stroud');
      }
      return true;
    case 'continue':
      if (s.phase !== 'scene' || s.scene?.kind !== 'result') return false;
      s.scene = null;
      s.phase = 'week';
      return true;
    case 'endWeek':
      if (s.phase !== 'week') return false;
      if (s.term) {
        closeTermWeek(x, false);
        if (phaseOf(s) === 'week') s.phase = 'wrap';
      } else closeWeek(x);
      return true;
    case 'nextWeek':
      if (s.phase !== 'wrap') return false;
      if (s.term) nextTermWeek(x);
      else nextWeek(x);
      return true;
    case 'afterVote':
      if (s.phase !== 'vote' || !s.vote) return false;
      if (!s.vote.passed && s.vote.confidence) s.phase = 'fallen';
      else finish(x, endingFor(s));
      return true;
    case 'fallen':
      if (s.phase !== 'fallen') return false;
      if (s.term && cmd.choice === 'election') {
        s.phase = 'campaign';
        s.flags.fell = true;
        return true;
      }
      finish(x, cmd.choice === 'election' ? 'election' : s.term ? 'stoodDown' : 'resigned');
      return true;
    default:
      return runTerm(x, cmd, show);
  }
}
/** A closing week can end the game, which the type checker can't see from here. */
const phaseOf = (s: GameState): GameState['phase'] => s.phase;

export const dealDone = (s: GameState, mp: Id, deal: Id): boolean => s.done[`${mp}/${deal}`] !== undefined;

function useSlots(s: GameState, slots: number[], label: string): void {
  for (const i of slots) s.slots[i] = label;
}

/** Say what happened, then let it happen, so the text reads the world as it was. */
function take(x: Ctx, ch: Pick<Choice, 'after' | 'effects' | 'capital' | 'label' | 'gamble'> & { id?: Id }, title: string, who: Id | null, e?: GameEvent): void {
  const { s, c } = x;
  // A gamble was settled when the event arrived. The advisors were guessing at this.
  const won = ch.gamble && e ? s.term?.counsel[e.id]?.rolls[ch.id ?? ''] === true : null;
  const went = ch.gamble && won !== null ? (won ? ch.gamble.good : ch.gamble.bad) : null;
  const text = [textOf(ch.after, s), went ? textOf(went.after, s) : ''].filter(Boolean).join('\n\n');
  const effects = [...effectsOf(ch.effects, s), ...(went ? effectsOf(went.effects, s) : [])];
  if (ch.capital) applyEffects(x, [{ t: 'capital', by: -ch.capital, why: `Spent it: ${ch.label}` }]);
  applyEffects(x, effects);
  if (e && ch.id) judge(s, c, e, ch.id);
  if (phaseOf(s) !== 'over') show(x, title, text, who);
}

export function show({ s, out }: Ctx, title: string, text: string, who: Id | null): void {
  const marks = out.flatMap((e): Mark[] => {
    if (e.type === 'MemoryMade') return e.memory.hidden ? [] : [{ kind: 'memory', who: e.memory.who, note: e.memory.note, warm: e.memory.weight > 0 }];
    if (e.type === 'PromiseMade') return [{ kind: 'promise', who: e.commitment.to, text: e.commitment.text, due: e.commitment.due }];
    return e.type === 'CapitalChanged' ? [{ kind: 'capital', by: e.by, why: e.why }] : [];
  });
  s.scene = { kind: 'result', title, text, who, marks };
  s.phase = 'scene';
}

function nextWeek(x: Ctx): void {
  const { s, c } = x;
  if (s.flags.pulled === true) {
    finish(x, caucusHolds(s) ? 'pulled' : 'ousted');
    return;
  }
  if (s.week < CALENDAR.weeks) {
    s.week += 1;
    openWeek(x);
    return;
  }
  s.vote = holdVote(s, c);
  s.phase = 'vote';
  x.out.push({ type: 'VoteHeld', result: s.vote });
}

export function endingFor(s: GameState): Id {
  const v = s.vote;
  if (!v) return 'pulled';
  if (!v.passed) return caucusHolds(s) ? 'free' : 'ousted';
  if (s.flags.exit === true) return 'bargain';
  // Without the NDP's seven votes, or with them voting against, would it still have passed?
  const alone = ndpVote(s) === 'yes' ? v.yeas - HOUSE.ndp > v.nays + HOUSE.ndp : v.yeas > v.nays + HOUSE.ndp;
  if (v.ndp && !alone) return 'bought';
  return v.yeas - v.nays <= 2 ? 'byOne' : 'carried';
}

function finish(x: Ctx, ending: Id): void {
  x.s.ending = ending;
  x.s.phase = 'over';
  x.out.push({ type: 'GameEnded', ending });
}
