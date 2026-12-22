import { PROMISE } from '../config/tuning';
import { applyEffects, type Ctx } from '../core/effects';
import type { Commitment } from '../types';

/** Settle every open promise whose test passes, or whose time is up. */
export function settleCommitments(x: Ctx): { kept: Commitment[]; broken: Commitment[] } {
  const kept: Commitment[] = [];
  const broken: Commitment[] = [];
  for (const p of x.s.commitments) {
    if (p.status !== 'open') continue;
    const test = x.c.tests[p.test];
    if (!test) throw new Error(`No test called ${p.test}`);
    if (test(x.s)) {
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
        ...(p.public ? [{ t: 'support' as const, by: -0.6 }, { t: 'capital' as const, by: -3, why: `Broke a public promise: ${p.text}` }] : []),
      ]);
    }
  }
  return { kept, broken };
}
