// Bots that play the ten-week game. None of them can see hidden numbers: the skilled bot reads
// the whip sheet, its capital and what people have let it know, one move ahead.
import { content, newGame, step } from '../../src/game';
import { createRng, type Rng } from '../../src/engine/core/rng';
import { allowed, dealDone } from '../../src/engine/core/step';
import { isOut, isPaired, whipSheet } from '../../src/engine/parliament/house';
import { question } from '../../src/engine/parliament/qp';
import { knownMemories } from '../../src/engine/memory/memory';
import { termMoves } from './term';
import { hasQp, nextSlots, openAsks } from '../../src/engine/storylines/week';
import type { Command, GameState } from '../../src/engine/types';

export type BotName = 'idle' | 'random' | 'chief' | 'careful' | 'skilled';
type Bot = (s: GameState, options: Command[], r: Rng) => Command;

/** Every legal move, not counting the ones that just turn the page. */
export function moves(s: GameState): Command[] {
  if (s.phase === 'scene') {
    const id = s.scene?.kind === 'ask' ? s.scene.id : null;
    const ask = content.asks.find((a) => a.id === id);
    return ask?.choices ? ask.choices.filter((c) => allowed(s, c)).map((c) => ({ type: 'answer', choice: c.id })) : [{ type: 'continue' }];
  }
  if (s.phase === 'qp') return question(content, s.qp?.questions[s.qp.at] ?? '').answers.map((a) => ({ type: 'stance', stance: a.stance }));
  if (s.phase === 'wrap') return [{ type: 'nextWeek' }];
  if (s.phase === 'vote') return [{ type: 'afterVote' }];
  if (s.phase === 'fallen') return [{ type: 'fallen', choice: 'election' }, { type: 'fallen', choice: 'resign' }];
  if (s.phase === 'over') return [];
  if (s.term) return termMoves(s);
  const out: Command[] = [];
  for (const id of s.inbox) for (const c of content.events.find((e) => e.id === id)?.choices ?? []) if (allowed(s, c)) out.push({ type: 'choose', event: id, choice: c.id });
  for (const a of openAsks(s, content)) if (nextSlots(s, a.blocks ?? 1)) out.push({ type: 'spend', ask: a.id });
  if (hasQp(s)) out.push({ type: 'qp' });
  for (const m of content.mps) {
    if (isOut(s, m.id) || isPaired(s, m.id)) continue;
    for (const d of m.deals) if (!dealDone(s, m.id, d.id) && allowed(s, d) && (!d.block || nextSlots(s, 1))) out.push({ type: 'deal', mp: m.id, deal: d.id });
  }
  out.push({ type: 'endWeek' });
  return out;
}

/** How things look to a careful player. */
function outlook(s: GameState): number {
  const w = whipSheet(s, content);
  const margin = w.solid + 0.7 * w.leaning + 0.3 * w.wobbling - w.need;
  const people = Object.values(content.people).filter((p) => p.core).reduce((n, p) => n + knownMemories(s, p.id).reduce((m, x) => m + x.weight, 0), 0);
  const due = s.commitments.filter((p) => p.status === 'open').length;
  // Nobody takes this job in order to give it away.
  const promisedAway = s.flags.exit === true ? 25 : 0;
  return margin * 6 - promisedAway + people * 0.35 + Math.min(s.capital, 60) * 0.18 - due * 0.5;
}

function preview(s: GameState, c: Command, depth = 1): number {
  const after = step(s, c).state;
  // A meeting that asks for an answer is worth its best answer.
  if (depth > 0 && after.phase === 'scene' && after.scene?.kind === 'ask') return Math.max(...moves(after).map((m) => preview(after, m, 0)));
  return outlook(after);
}

const bots: Record<BotName, Bot> = {
  idle: (_s, options) => options.find((c) => c.type === 'endWeek') ?? (options[0] as Command),
  random: (_s, options, r) => {
    // End the week only when little else is left, as a tapping player would.
    const busy = options.filter((c) => c.type !== 'endWeek');
    const blocks = busy.some((c) => c.type === 'spend' || c.type === 'choose' || c.type === 'qp');
    return blocks ? r.pick(busy) : r.pick(options);
  },
  /** Spends blocks on whatever is at the top of the pile, and picks the first thing offered. */
  chief: (s, options) => options.find((c) => c.type === 'choose') ?? options.find((c) => c.type === 'answer' || c.type === 'stance') ?? options.find((c) => c.type === 'spend') ?? options.find((c) => c.type === 'qp') ?? options.find((c) => c.type === 'endWeek') ?? (options[0] as Command) ?? s,
  /** Reads the hints like a person: right about the direction, often wrong about the size. */
  careful: (s, options, r) => think(s, options, r, MISREAD),
  /** Knows exactly what every move does to the sheet. The best anyone could do. */
  skilled: (s, options, r) => think(s, options, r, 0.15),
};

/** In outlook points; moving one MP from wobbling to solid is worth about four. */
const MISREAD = 3.5;

function think(s: GameState, options: Command[], r: Rng, misread: number): Command {
  if (s.phase === 'fallen') return { type: 'fallen', choice: 'election' };
  if (options.length === 1) return options[0] as Command;
  const live = options.filter((c) => c.type !== 'endWeek');
  if (live.length === 0) return { type: 'endWeek' };
  const now = outlook(s);
  const scored = live.map((c) => ({ c, v: c.type === 'qp' ? now + 1.2 : preview(s, c) + r.normal(0, misread) })).sort((a, b) => b.v - a.v);
  const best = scored[0];
  const mustChoose = live.some((c) => c.type === 'choose' || c.type === 'answer' || c.type === 'stance' || c.type === 'spend');
  return best && (best.v > now - 0.2 || mustChoose) ? (live.find((c) => c.type === 'choose') ? (scored.find((x) => x.c.type === 'choose') as { c: Command }).c : pickLive(scored, now)) : { type: 'endWeek' };
}

function pickLive(scored: { c: Command; v: number }[], now: number): Command {
  // Threats and other free deals only when they actually help.
  const ok = scored.find((x) => x.c.type !== 'deal' || x.v > now + 1);
  return ok?.c ?? { type: 'endWeek' };
}

export function play(bot: BotName, seed: string, watch?: (s: GameState, c: Command) => void): GameState {
  const r = createRng(`${seed}/${bot}`);
  let s = newGame(seed);
  for (let i = 0; i < 2000 && s.phase !== 'over'; i += 1) {
    const options = moves(s);
    const c = bots[bot](s, options, r);
    watch?.(s, c);
    const next = step(s, c).state;
    if (next === s) throw new Error(`${bot} ${seed}: ${JSON.stringify(c)} did nothing in week ${s.week}, phase ${s.phase}`);
    s = next;
  }
  if (s.phase !== 'over') throw new Error(`${bot} ${seed}: never finished`);
  return s;
}

/** Still Prime Minister, and not on the way out: trading your job for the bill passes it but doesn't count. */
export const survived = (s: GameState): boolean => !['bargain', 'election', 'resigned', 'ousted', 'second', 'toppled', 'stoodDown'].includes(s.ending ?? '');
export const passed = (s: GameState): boolean => s.vote?.passed === true;
