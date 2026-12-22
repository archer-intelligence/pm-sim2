import { describe, expect, it } from 'vitest';
import { applyEffects, type Ctx } from '../src/engine/core/effects';
import { easter, isSittingWeek } from '../src/engine/core/calendar';
import { knownMemories, relation } from '../src/engine/memory/memory';
import { settleCommitments } from '../src/engine/memory/commitments';
import { HOUSE } from '../src/engine/config/tuning';
import { holdVote, ndpVote, whipSheet } from '../src/engine/parliament/house';
import { endingFor } from '../src/engine/core/step';
import { isSitting, monday, openAsks } from '../src/engine/storylines/week';
import type { GameState } from '../src/engine/types';
import { content, newGame, step } from '../src/game';
import { play } from '../tools/bots/bots';

const ctx = (s: GameState): Ctx => ({ s, c: content, out: [] });

describe('a new game', () => {
  const s = newGame('first');

  it('opens on the whip sheet the storyline describes', () => {
    const w = whipSheet(s, content);
    expect([w.solid, w.leaning, w.wobbling, w.lost, w.need]).toEqual([169, 1, 4, 1, 171]);
  });

  it('asks for more of your week than you have', () => {
    const blocks = openAsks(s, content).reduce((n, a) => n + (a.blocks ?? 1), 0);
    expect(blocks).toBeGreaterThan(5);
  });

  it('adds up to 343 seats', () => {
    expect(HOUSE.government + (HOUSE.seats - HOUSE.vacant - HOUSE.government) + HOUSE.vacant).toBe(343);
    const v = holdVote(structuredClone(s), content);
    expect(v.yeas + v.nays + v.absent + HOUSE.vacant + HOUSE.speakerFromGovernment).toBe(343);
  });
});

describe('the calendar', () => {
  it('sits in seven of the ten weeks, and votes before Easter', () => {
    const sitting = Array.from({ length: 10 }, (_, i) => i + 1).filter(isSitting);
    expect(sitting).toEqual([2, 3, 4, 6, 7, 8, 10]);
    expect(monday(10)).toBe('2027-03-22');
    expect(easter(2027)).toBe('2027-03-28');
    expect(isSittingWeek('2027-03-29')).toBe(false);
  });
});

describe('memory', () => {
  it('fades by its half-life, and slights outlast favours', () => {
    const s = newGame('m');
    s.memories = [];
    const start = relation(s, 'marc', content);
    applyEffects(ctx(s), [
      { t: 'memory', who: 'marc', kind: 'favour', weight: 4, note: 'a' },
      { t: 'memory', who: 'marc', kind: 'promiseBroken', weight: -4, note: 'b' },
    ]);
    expect(relation(s, 'marc', content)).toBeCloseTo(start);
    s.week += 5;
    expect(relation(s, 'marc', content)).toBeLessThan(start - 1.5);
  });

  it('keeps hidden memories hidden until they come out', () => {
    const s = newGame('h');
    applyEffects(ctx(s), [{ t: 'memory', who: 'hollis', kind: 'lied', weight: -5, note: 'secret', hidden: true }]);
    expect(knownMemories(s, 'hollis').map((m) => m.note)).not.toContain('secret');
    applyEffects(ctx(s), [{ t: 'reveal', who: 'hollis' }]);
    expect(knownMemories(s, 'hollis').map((m) => m.note)).toContain('secret');
  });
});

describe('promises', () => {
  it('are kept when the thing happens, and broken when the date passes', () => {
    const s = newGame('p');
    s.flags.office = true;
    const first = settleCommitments(ctx(s));
    expect(first.kept.map((p) => p.id)).toEqual(['office']);
    s.week = 7;
    const later = settleCommitments(ctx(s));
    expect(later.broken.map((p) => p.id).sort()).toEqual(['job.devon', 'visit']);
    expect(knownMemories(s, 'mosher').some((m) => m.kind === 'promiseBroken')).toBe(true);
  });
});

describe('the vote', () => {
  const rigged = (yes: number): GameState => {
    const s = newGame('v');
    s.memories = [];
    s.week = 1;
    content.mps.forEach((mp, i) => { s.flags[`push.${mp.id}`] = i < yes ? 20 : -20; });
    return s;
  };

  it('loses a tie, because the Speaker votes for things as they are', () => {
    // 166 quiet government members plus 4.5 of 9 can't tie, so send one home.
    const s = rigged(4);
    s.flags['home.brent'] = true;
    const v = holdVote(s, content);
    expect([v.yeas, v.nays, v.tie, v.passed]).toEqual([170, 170, true, false]);
  });

  it('passes on five of the nine', () => {
    const v = holdVote(rigged(5), content);
    expect([v.yeas, v.nays, v.passed]).toEqual([171, 170, true]);
  });

  it('counts the NDP only once the rent cap is in the bill', () => {
    const s = rigged(2);
    s.flags.ndp = 'yes';
    expect(ndpVote(s)).toBe('no');
    s.flags.rentCap = true;
    s.vote = holdVote(s, content);
    expect(s.vote.passed).toBe(true);
    expect(endingFor(s)).toBe('bought');
  });
});

describe('step', () => {
  it('never changes the state it was given', () => {
    const s = newGame('pure');
    const before = JSON.stringify(s);
    step(s, { type: 'endWeek' });
    expect(JSON.stringify(s)).toBe(before);
  });

  it('ignores commands that aren’t allowed', () => {
    const s = newGame('no');
    expect(step(s, { type: 'nextWeek' }).state).toBe(s);
    expect(step(s, { type: 'choose', event: 'confidence', choice: 'keep' }).state).toBe(s);
    expect(step(s, { type: 'spend', ask: 'last-breakfast' }).state).toBe(s);
  });

  it('gives the same game for the same seed and choices', () => {
    expect(JSON.stringify(play('random', 'same'))).toBe(JSON.stringify(play('random', 'same')));
    expect(JSON.stringify(play('random', 'same'))).not.toBe(JSON.stringify(play('random', 'other')));
  });
});
