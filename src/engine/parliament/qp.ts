import { HALF } from '../config/term';
import { QP } from '../config/tuning';
import { applyEffects, effectsOf, textOf, type Ctx } from '../core/effects';
import { withStream } from '../core/rng';
import type { Content, GameState, Id, Stance } from '../types';

export const scoreOf = (v: number | ((s: GameState) => number), s: GameState): number => (typeof v === 'function' ? v(s) : v);

/** The Leader of the Opposition picks three questions from what you've done and said. */
export function setQuestions(s: GameState, c: Content): void {
  // After the first winter she has new material, and can come back to it.
  const spent = (id: Id): boolean => (s.term ? s.week - (s.term.askedAt[id] ?? -99) < QP.askAgain : s.asked.includes(id));
  const pool = c.questions.filter((q) => (q.term === true) === (s.term !== null) && !spent(q.id) && (!q.when || q.when(s)));
  const ranked = withStream(s.rng, 'events', (r) => pool.map((q) => ({ q, w: q.weight + r.float(0, 25) }))).sort((a, b) => b.w - a.w);
  const questions = ranked.slice(0, QP.questions).map((r) => r.q.id);
  s.qp = questions.length === QP.questions ? { questions, at: 0, log: [], prepped: false } : null;
}

export const question = (c: Content, id: Id): Content['questions'][number] => {
  const q = c.questions.find((x) => x.id === id);
  if (!q) throw new Error(`No question ${id}`);
  return q;
};

/** The answer Teo's prep points at: the one that works best on the facts. */
export function bestStance(s: GameState, c: Content, id: Id): Stance {
  const [first, ...rest] = question(c, id).answers;
  if (!first) throw new Error(`Question ${id} has no answers`);
  return rest.reduce((best, a) => (scoreOf(a.score, s) > scoreOf(best.score, s) ? a : best), first).stance;
}

/** Answer one question. Returns true when the exchange is over. */
export function answer(x: Ctx, stance: Stance): boolean {
  const { s, c } = x;
  const qp = s.qp;
  const id = qp?.questions[qp.at];
  if (!qp || !id) return true;
  const a = question(c, id).answers.find((n) => n.stance === stance);
  if (!a) return false;
  const score = scoreOf(a.score, s);
  qp.log.push({ q: id, stance, line: a.line, after: textOf(a.after, s), score });
  if (a.effects) applyEffects(x, effectsOf(a.effects, s));
  if (s.term) s.term.askedAt[id] = s.week;
  else s.asked.push(id);
  qp.at += 1;
  return qp.at >= qp.questions.length;
}

export const qpTotal = (s: GameState): number => (s.qp ? s.qp.log.reduce((n, l) => n + l.score, 0) + (s.qp.prepped ? QP.prepBonus : 0) : 0);

export function finishQp(x: Ctx): { title: string; text: string } {
  const total = qpTotal(x.s);
  if (total >= QP.winAt) {
    applyEffects(x, [{ t: 'capital', by: 4, why: 'Won Question Period' }, x.s.term ? { t: 'feel', by: 0.5, half: HALF.talk, why: 'Had the better of Question Period.' } : { t: 'support', by: 0.4 }, { t: 'add', key: 'qpWins', by: 1 }]);
    return { title: 'You had the better of it', text: 'Your side is still thumping desks when you sit down. Teo sends a single thumbs-up, which from Teo is a parade.' };
  }
  if (total <= QP.loseAt) {
    applyEffects(x, [
      { t: 'capital', by: -3, why: 'Lost Question Period' }, x.s.term ? { t: 'feel', by: -0.6, half: HALF.talk, why: 'Had a bad Question Period.' } : { t: 'support', by: -0.5 },
      { t: 'news', outlet: 'standard', text: 'Stroud draws blood in the House', deck: 'The Prime Minister had a bad 45 minutes, and the clips are already everywhere.', weight: 45 },
    ]);
    return { title: 'That will be on the news', text: 'The benches behind you have gone quiet. Quiet is worse than heckling. Across the aisle, Stroud is already squaring her papers.' };
  }
  return { title: 'A draw', text: 'Nobody will remember it by Friday, and there are Wednesdays when that’s the goal.' };
}
