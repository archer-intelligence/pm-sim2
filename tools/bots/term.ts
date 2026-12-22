// Bots that play the whole mandate, from the spring to election night. They see what a player can see:
// the whip's guesses, the polls, what people are saying, and what each choice hints at (some more clearly than others).
import { content, newGame, step, type Start } from '../../src/game';
import { COST, FILES, HOURS } from '../../src/engine/config/term';
import { createRng, type Rng } from '../../src/engine/core/rng';
import { allowed } from '../../src/engine/core/step';
import { canSend } from '../../src/engine/core/step-term';
import { PITCHES, pitchWorth } from '../../src/engine/elections/election';
import { advice } from '../../src/engine/people/advisors';
import { hopefuls, PORTFOLIOS } from '../../src/engine/people/cabinet';
import { inParty } from '../../src/engine/people/roster';
import { canDraft, live, ready, sticking, used, wish, worked } from '../../src/engine/parliament/bills';
import { expected, measureOf, sheetFor } from '../../src/engine/parliament/division';
import { momentScene } from '../../src/engine/parliament/moments';
import { canPact, willTalk } from '../../src/engine/parliament/parties';
import { feelingNow } from '../../src/engine/term/opinion';
import { nextSupply, options, sits } from '../../src/engine/term/season';
import { confidenceCount } from '../../src/engine/parliament/division';
import { play } from './bots';
import { hasQp, nextSlots, openAsks } from '../../src/engine/storylines/week';
import type { Bill, Command, GameState, Id, RegionId } from '../../src/engine/types';

const REGIONS: RegionId[] = ['ATL', 'QC', 'ON', 'MBSK', 'AB', 'BC', 'NORTH'];

/** Every legal move in the mandate, apart from the ones nobody does by accident (resigning, dissolving). */
export function termMoves(s: GameState): Command[] {
  const t = s.term;
  if (!t) return [];
  if (s.phase === 'agenda') { const o = options(s, content).map((p) => p.id); return o.flatMap((a, i) => o.slice(i + 1).flatMap((b, j) => o.slice(i + j + 2).map((c): Command => ({ type: 'agenda', picks: [a, b, c] })))); }
  if (s.phase === 'division') return [{ type: 'afterDivision' }];
  if (s.phase === 'results') return [{ type: 'afterElection' }];
  if (s.phase === 'campaign') return PITCHES.flatMap((p) => REGIONS.flatMap((a, i) => REGIONS.slice(i + 1).map((b): Command => ({ type: 'campaign', pitch: p.id, regions: [a, b] }))));
  const out: Command[] = [];
  for (const id of s.inbox) for (const c of content.events.find((e) => e.id === id)?.choices ?? []) if (allowed(s, c)) out.push({ type: 'choose', event: id, choice: c.id });
  for (const a of openAsks(s, content)) { if (nextSlots(s, a.blocks ?? 1)) out.push({ type: 'spend', ask: a.id }); if (canSend(s, content, a)) out.push({ type: 'send', ask: a.id }); }
  if (hasQp(s)) out.push({ type: 'qp' });
  for (const b of t.bills.filter(live)) {
    if (b.moment) out.push(...(momentScene(s, content, b)?.options ?? []).filter((c) => !c.blocked).map((c): Command => ({ type: 'moment', bill: b.id, choice: c.id })));
    else if (b.stage === 'ready2' || b.stage === 'ready3') out.push({ type: 'callVote', bill: b.id, free: false }, ...(b.confidence ? [] : [{ type: 'callVote', bill: b.id, free: true } as Command]));
    for (const p of ['CPC', 'BQ', 'NDP', 'GPC'] as const) if (willTalk(s, content, b, p) && s.capital >= 3) out.push(...(wish(s, content, p) ? [{ type: 'offer', bill: b.id, party: p, how: 'wish' } as Command] : []), ...(sticking(content, b, p) ? [{ type: 'offer', bill: b.id, party: p, how: 'soften' } as Command] : []));
    if ((b.stage === 'second' || b.stage === 'third') && !b.rushed && s.capital >= COST.allocate && b.left > HOURS.allocated) out.push({ type: 'allocate', bill: b.id });
  }
  for (const p of ['BQ', 'NDP'] as const) if (canPact(s, content, p)) out.push({ type: 'pact', party: p });
  if (canDraft(s)) for (const m of content.term.measures) if (!used(s, m.id)) out.push({ type: 'draft', measures: [m.id], confidence: false });
  out.push({ type: 'endWeek' });
  return out;
}

export type TermBot = 'idle' | 'random' | 'advisor' | 'careful' | 'skilled';

/** How things look, in points of national mood. */
export function outlook(s: GameState): number {
  const t = s.term;
  if (!t) return 0;
  if (s.phase === 'over') return -60;
  const mood = t.feelings.reduce((n, f) => n + feelingNow(f, s.week) * Math.sqrt(f.half / 20) * (f.region ? 0.2 : 1), 0);
  const heat = FILES.reduce((n, f) => n + t.files[f], 0) * 0.02 + FILES.reduce((n, f) => n + Math.max(0, t.files[f] - 55), 0) * 0.03;
  const own = new Set(inParty(s, content, 'LPC').map((m) => m.id));
  const people = s.memories.reduce((n, m) => n + (m.hidden ? 0 : m.weight * (own.has(m.who) ? 0.09 : 0.05)), 0);
  const plot = Number(s.flags.plot ?? 0);
  return mood * 2.4 - heat + people + Math.min(60, s.capital) * 0.07 - plot * 0.7 - s.commitments.filter((p) => p.status === 'open').length * 0.25 + own.size * 0.5 + Number(s.flags.chest ?? 0) * 0.3 + (t.extraHours > 0 ? 0.6 : 0)
    + t.bills.reduce((n, b) => n + (b.stage === 'dead' ? -1 : b.stage === 'drafting' || b.stage === 'senate' ? -b.left * 0.12 : 0) + (b.consulted ? 1 : 0), 0) + (t.sharp === s.week ? 0.5 : 0);
}

const fallen = (s: GameState): Command => (s.phase === 'fallen' ? { type: 'fallen', choice: 'election' } : { type: 'endWeek' });

/** What a sensible person does about bills: draft what they said they'd do, count, work, then call it. */
function bills(s: GameState, best: boolean): Command | null {
  const t = s.term;
  if (!t || s.flags.frozen === true) return null;
  for (const b of ready(s)) {
    const margin = expected(sheetFor(s, content, b));
    if (b.moment) {
      const c = momentScene(s, content, b)?.options.map((q) => q.id) ?? [];
      const pick = b.moment === 'senate' ? 'accept' : margin < 4 && c.includes('soften') ? 'soften' : 'hold';
      return { type: 'moment', bill: b.id, choice: c.includes(pick) ? pick : (c[0] as Id) };
    }
    const w = work(s, b, margin, best);
    if (w) return w;
    if (margin >= (best ? 1.5 : 0.5) || s.week - b.since > 6) return margin < -6 && s.week - b.since > 6 ? { type: 'withdraw', bill: b.id } : { type: 'callVote', bill: b.id, free: false };
  }
  if (canDraft(s) && t.bills.filter(live).length < 4 && sits(s, s.week)) {
    const files = [...t.agenda.filter((a) => a.startsWith('law.')).map((a) => a.slice(4)), ...(best ? [...FILES].sort((a, b) => t.files[b] - t.files[a]).slice(0, 2) : [])].filter((f) => !t.bills.some((b) => b.file === f && live(b)));
    const promised = s.commitments.filter((p) => p.status === 'open' && p.test.startsWith('law:')).map((p) => p.test.slice(4)).filter((m) => !used(s, m));
    const lead = promised[0] ? measureOf(content, promised[0]).file : files.find((f) => content.term.measures.some((m) => m.file === f && !used(s, m.id)) && !(t.agenda.includes(`law.${f}`) && t.bills.some((b) => b.file === f && b.since >= t.season.start && !live(b) && b.stage !== 'dead')));
    if (lead) {
      const may = content.term.measures.filter((m) => m.file === lead && !used(s, m.id));
      const score = (ids: Id[]): number => { const w = expected(sheetFor(s, content, { measures: ids, soft: [], file: lead as Bill['file'], deals: [], rushed: false, confidence: false } as never)); return Math.min(w, 10) * 0.5 + ids.reduce((n, id) => n + measureOf(content, id).lift * 2 + (promised.includes(id) ? 6 : 0) - measureOf(content, id).risk * 0.4, 0); };
      const sets = [...may.map((m) => [m.id]), ...(best ? may.flatMap((a, i) => may.slice(i + 1).map((b) => [a.id, b.id])) : [])];
      const pick = sets.sort((a, b) => score(b) - score(a))[0];
      if (pick) return { type: 'draft', measures: pick, confidence: false };
    }
  }
  return null;
}

function work(s: GameState, b: Bill, margin: number, best: boolean): Command | null {
  if (margin >= 3) return null;
  const rows = sheetFor(s, content, b).rows.filter((r) => r.standing === 'wobbling' || r.standing === 'leaning' || (r.standing === 'lost' && r.value > -5));
  if (nextSlots(s, 1)) for (const r of rows) if (!worked(s, b, r.mp.id, 'see')) return { type: 'work', bill: b.id, mp: r.mp.id, how: 'see' };
  for (const p of ['GPC', 'NDP', 'BQ'] as const) if (margin < 0 && best && willTalk(s, content, b, p) && s.capital > 12) { const c: Command = { type: 'offer', bill: b.id, party: p, how: 'soften' }; if (step(s, c).state !== s) return c; }
  if (s.capital > 25 && s.commitments.filter((p) => p.status === 'open').length < 4) for (const r of rows.slice(0, 4)) if (!worked(s, b, r.mp.id, 'project')) return { type: 'work', bill: b.id, mp: r.mp.id, how: 'project' };
  return null;
}

function preview(s: GameState, c: Command, depth = 1): number {
  const after = step(s, c).state;
  if (depth > 0 && after.phase === 'scene' && after.scene?.kind === 'ask') { const ask = content.asks.find((a) => a.id === (after.scene as { id: Id }).id); return Math.max(...(ask?.choices ?? []).filter((q) => allowed(after, q)).map((q) => preview(after, { type: 'answer', choice: q.id }, 0))); }
  return outlook(after);
}

function agenda(s: GameState, best: boolean): Command {
  const o = options(s, content);
  const t = s.term;
  const laws = o.filter((p) => p.file && content.term.measures.some((m) => m.file === p.file && !used(s, m.id)));
  const easy = o.filter((p) => !p.file && (best ? p.id !== 'premiers' || true : true));
  const n = t?.season.id === 'summer' ? 0 : best ? 2 : 2;
  const going = laws.filter((p) => t?.bills.some((b) => b.file === p.file && live(b) && b.stage !== 'senate'));
  const picks = [...new Set([...going, ...laws, ].slice(0, n).concat(easy.filter((p) => p.done(s)), easy))].slice(0, 3);
  return { type: 'agenda', picks: picks.map((p) => p.id) };
}

function campaign(s: GameState, sharp: boolean): Command {
  const pitch = sharp ? [...PITCHES].sort((a, b) => pitchWorth(s, b.id) - pitchWorth(s, a.id))[0]?.id ?? 'record' : 'record';
  return { type: 'campaign', pitch, regions: ['ON', 'QC'] };
}

function fill(s: GameState): Command | null {
  const empty = PORTFOLIOS.find((p) => s.term?.cabinet[p.id] === null);
  const who = empty && hopefuls(s, content).sort((a, b) => b.skill - a.skill)[0];
  return empty && who ? { type: 'shuffle', to: { [empty.id]: who.id } } : null;
}

export function choose(bot: TermBot, s: GameState, r: Rng): Command {
  if (s.phase === 'wrap') return { type: 'nextWeek' };
  if (s.phase === 'fallen') return fallen(s);
  if (s.phase === 'scene' && s.scene?.kind === 'result') return { type: 'continue' };
  const list = s.phase === 'scene' ? (content.asks.find((a) => a.id === (s.scene as { id: Id }).id)?.choices ?? []).filter((c) => allowed(s, c)).map((c): Command => ({ type: 'answer', choice: c.id }))
    : s.phase === 'qp' ? (content.questions.find((q) => q.id === s.qp?.questions[s.qp.at])?.answers ?? []).map((a): Command => ({ type: 'stance', stance: a.stance })) : [];
  const first = <T,>(a: T[]): T => a[0] as T;
  if (bot === 'idle') return s.phase === 'week' ? { type: 'endWeek' } : first(list.length > 0 ? list : termMoves(s));
  if (bot === 'random') {
    if (list.length > 0) return r.pick(list);
    const all = termMoves(s);
    const busy = all.filter((c) => c.type !== 'endWeek' && (c.type !== 'draft' || r.chance(0.02)) && (c.type !== 'offer' || r.chance(0.1)) && (c.type !== 'pact' || r.chance(0.1)) && (c.type !== 'allocate' || r.chance(0.1)));
    return busy.some((c) => c.type === 'spend' || c.type === 'choose' || c.type === 'qp') ? r.pick(busy) : (busy.length > 0 && r.chance(0.4) ? r.pick(busy) : s.phase === 'week' ? { type: 'endWeek' } : r.pick(all));
  }
  const best = bot === 'skilled';
  if (s.phase === 'agenda') return bot === 'advisor' ? { type: 'agenda', picks: options(s, content).slice(0, 3).map((p) => p.id) } : agenda(s, best);
  if (s.phase === 'campaign') return campaign(s, best);
  if (s.phase === 'division' || s.phase === 'results') return first(termMoves(s));
  if (bot === 'advisor') {
    if (list.length > 0) return first(list);
    const id = s.inbox[0];
    const e = id ? content.events.find((q) => q.id === id) : undefined;
    if (e) {
      // Does what the Chief of Staff says: takes the gamble if she'd take it, and otherwise the first other thing.
      const c = content.term.advisors.chief.who(s);
      const line = advice(s, content, e).find((a) => a.who === c)?.line;
      const said = e.counsel?.lines.find((l) => l.role === 'chief');
      const may = e.choices.filter((q) => allowed(s, q));
      const pick = said && line === said.yes ? may.find((q) => q.id === said.on) : said && line === said.no ? may.find((q) => q.id !== said.on) : undefined;
      return { type: 'choose', event: e.id, choice: (pick ?? first(may)).id };
    }
    const b = bills(s, false);
    if (b) return b;
    const ask = openAsks(s, content).find((a) => nextSlots(s, a.blocks ?? 1));
    return fill(s) ?? (ask ? { type: 'spend', ask: ask.id } : hasQp(s) ? { type: 'qp' } : { type: 'endWeek' });
  }
  const noise = best ? 0.12 : 0.9;
  const pickBest = (of: Command[]): Command => of.map((c) => ({ c, v: preview(s, c) + r.normal(0, noise) })).sort((a, b) => b.v - a.v)[0]?.c as Command;
  if (list.length > 0) return pickBest(list);
  if (s.inbox[0]) return pickBest(termMoves(s).filter((c) => c.type === 'choose' && c.event === s.inbox[0]));
  const f = fill(s);
  if (f) return f;
  const b = bills(s, best);
  if (b) return b;
  if (nextSupply(s.week) - s.week < 5 && confidenceCount(s, content).yeas - confidenceCount(s, content).nays < 3) for (const p of ['NDP', 'BQ'] as const) if (canPact(s, content, p)) return { type: 'pact', party: p };
  const day = openAsks(s, content).filter((a) => nextSlots(s, a.blocks ?? 1)).map((a): Command => ({ type: 'spend', ask: a.id }));
  const sendable = openAsks(s, content).filter((a) => a.unmet && canSend(s, content, a));
  if (day.length === 0) return sendable[0] && best ? { type: 'send', ask: sendable[0].id } : { type: 'endWeek' };
  const now = outlook(s);
  const scored = day.map((c) => ({ c, v: (preview(s, c) - now) / (openAsks(s, content).find((a) => a.id === (c as { ask: Id }).ask)?.blocks ?? 1) + r.normal(0, noise) })).sort((a, b2) => b2.v - a.v);
  if (hasQp(s) && (scored[0]?.v ?? 0) < 1) return { type: 'qp' };
  return (scored[0]?.v ?? 0) > 0.05 ? (scored[0]?.c as Command) : hasQp(s) ? { type: 'qp' } : { type: 'endWeek' };
}

export function playTerm(bot: TermBot, seed: string, start: Exclude<Start, 'winter'> = 'april', watch?: (s: GameState, c: Command) => void, from?: GameState): GameState {
  const r = createRng(`${seed}/${bot}/term`);
  let s = from ?? newGame(seed, start);
  for (let i = 0; i < 6000 && s.phase !== 'over'; i += 1) {
    const c = choose(bot, s, r);
    watch?.(s, c);
    const next = step(s, c).state;
    if (next === s) throw new Error(`${bot} ${seed}: ${JSON.stringify(c)} did nothing in week ${s.week}, phase ${s.phase}`);
    s = next;
  }
  if (s.phase !== 'over') throw new Error(`${bot} ${seed}: never finished`);
  return s;
}
/** The same story from the first week: a winter that somebody survived, and what comes after it. */
export function fromWinter(seed: string, how: 'random' | 'careful' | 'chief' = 'careful'): GameState | null {
  const end = play(how, seed);
  const on = step(end, { type: 'govern' }).state;
  return on === end ? null : on;
}
export const kept = (s: GameState): boolean => s.ending === 'majority' || s.ending === 'minority';
