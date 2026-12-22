import { describe, expect, it } from 'vitest';
import { allowed } from '../src/engine/core/step';
import type { Command, GameState } from '../src/engine/types';
import { content, step } from '../src/game';
import { fromWinter, playTerm, termMoves } from '../tools/bots/term';
import { mandate } from './content-tools';

describe('every piece of the mandate', () => {
  it('can come up, and every choice works', () => {
    const seen = new Set<string>();
    /** Branches where a choice set up something nobody has seen yet. */
    const follow: GameState[] = [];
    const works = (s: GameState, key: string, m: Command): void => {
      if (chosen.has(key)) return;
      const after = step(s, m).state;
      expect(after, key).not.toBe(s);
      chosen.add(key);
      if (after.later.some((l) => !seen.has(l.event) && !s.later.some((o) => o.event === l.event))) follow.push(after);
    };
    const chosen = new Set<string>();
    const all = [...mandate.events, ...mandate.asks, ...mandate.questions].map((x) => x.id);
    const choices = [...mandate.events.flatMap((e) => e.choices.map((c) => `${e.id}/${c.id}`)), ...mandate.asks.flatMap((a) => (a.choices ?? []).map((c) => `${a.id}/${c.id}`))];
    // One storyline only comes for people who got through the winter by saying something that wasn’t so.
    const liars = Array.from({ length: 400 }, (_, i) => i).flatMap((i) => { const s = fromWinter(`liar-${i}`, 'random'); return s?.flags.misled === true ? [s] : []; }).slice(0, 3);
    expect(liars.length).toBeGreaterThan(0);
    for (let i = 0; i < 60 && (all.some((id) => !seen.has(id)) || choices.some((k) => !chosen.has(k))); i += 1) {
      const unseen = follow.findIndex((s) => s.later.some((l) => !seen.has(l.event)));
      const from = (unseen >= 0 ? follow.splice(unseen, 1)[0] : undefined) ?? liars.pop();
      playTerm(i % 3 === 0 ? 'advisor' : 'random', `reach-${i}`, i % 2 ? 'hung' : 'april', (s) => {
        s.qp?.questions.forEach((q) => seen.add(q));
        if (s.phase === 'scene' && s.scene?.kind === 'ask') {
          const { id } = s.scene;
          for (const c of content.asks.find((a) => a.id === id)?.choices ?? []) if (allowed(s, c)) works(s, `${id}/${c.id}`, { type: 'answer', choice: c.id });
        }
        if (s.phase !== 'week') return;
        for (const id of s.inbox) {
          seen.add(id);
          for (const c of content.events.find((e) => e.id === id)?.choices ?? []) if (allowed(s, c)) works(s, `${id}/${c.id}`, { type: 'choose', event: id, choice: c.id });
        }
        if (s.slots.every((q) => q === '')) for (const m of termMoves(s)) if (m.type === 'spend') seen.add(m.ask);
      }, from);
    }
    expect(all.filter((id) => !seen.has(id))).toEqual([]);
    expect(choices.filter((k) => !chosen.has(k))).toEqual([]);
  }, 120_000);
});
