import { HALF } from '../config/term';
import { PROMISE } from '../config/tuning';
import { applyEffects, type Ctx } from '../core/effects';
import type { Commitment, Content, GameState } from '../types';

/** Named checks live in content. `law:x` and `project:x` are kept by passing a measure or showing up in a riding. */
export function done(s: GameState, c: Content, test: string): boolean {
  const [kind, id = ''] = test.split(':');
  if (kind === 'law') return s.term?.bills.some((b) => ['senate', 'assent', 'regs', 'law'].includes(b.stage) && b.measures.includes(id)) === true;
  if (kind === 'project') return s.flags[`opened.${id}`] === true;
  const named = c.tests[test];
  if (!named) throw new Error(`No test called ${test}`);
  return named(s);
}

/** Settle every open promise whose test passes, or whose time is up. */
export function settleCommitments(x: Ctx): { kept: Commitment[]; broken: Commitment[] } {
  const kept: Commitment[] = [];
  const broken: Commitment[] = [];
  for (const p of x.s.commitments) {
    if (p.status !== 'open') continue;
    if (done(x.s, x.c, p.test)) {
      p.status = 'kept';
      kept.push(p);
      x.out.push({ type: 'PromiseKept', commitment: { ...p } });
      applyEffects(x, [
        { t: 'memory', who: p.to, kind: 'promiseKept', weight: p.stake * PROMISE.keptShare, note: p.kept, public: p.public },
      ]);
    } else if (x.s.week >= p.due) {
      p.status = 'broken';
      broken.push(p);
      x.out.push({ type: 'PromiseBroken', commitment: { ...p } });
      applyEffects(x, [
        { t: 'memory', who: p.to, kind: 'promiseBroken', weight: -p.stake, note: p.broken, public: p.public },
        ...(p.public ? [x.s.term ? { t: 'feel' as const, by: -1.1, half: HALF.betrayal, why: `You broke your word: ${p.text}` } : { t: 'support' as const, by: -0.6 }, { t: 'capital' as const, by: -3, why: `Broke a public promise: ${p.text}` }] : []),
      ]);
    }
  }
  return { kept, broken };
}
