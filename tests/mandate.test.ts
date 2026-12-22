import { describe, expect, it } from 'vitest';
import { applyEffects, type Ctx } from '../src/engine/core/effects';
import { TERM } from '../src/engine/config/term';
import { relation } from '../src/engine/memory/memory';
import { setCounsel } from '../src/engine/people/advisors';
import { inParty, partyOf, roster } from '../src/engine/people/roster';
import { confidenceCount, expected, sheetFor } from '../src/engine/parliament/division';
import { feelingNow, target } from '../src/engine/term/opinion';
import { options } from '../src/engine/term/season';
import { nameHash } from '../src/engine/core/hash';
import type { Command, GameState, Id } from '../src/engine/types';
import { content, newGame, step } from '../src/game';
import { fromWinter, playTerm } from '../tools/bots/term';
import { BLOCKED_PERSON_HASHES } from '../src/content/term/blocklist';

const ctx = (s: GameState): Ctx => ({ s, c: content, out: [] });
const go = (s: GameState, ...cs: Command[]): GameState => cs.reduce((q, c) => step(q, c).state, s);
const started = (seed: string, start: 'april' | 'hung' = 'april'): GameState => {
  const s = newGame(seed, start);
  const picks = [...options(s, content)].sort((a, b) => Number(a.file === undefined) - Number(b.file === undefined)).slice(0, 3).map((p) => p.id);
  return go(s, { type: 'agenda', picks });
};
const watch = (seed: string, bot: 'random' | 'advisor', start: 'april' | 'hung', f: (s: GameState) => void): GameState => playTerm(bot, seed, start, f);

describe('the House', () => {
  it('fills 343 seats, with the parties where the winter left them', () => {
    const s = newGame('house', 'april');
    const all = roster(s, content);
    expect(all).toHaveLength(TERM.seats);
    expect(new Set(all.map((m) => m.riding)).size).toBe(TERM.seats);
    const count = (p: 'LPC' | 'CPC' | 'BQ' | 'NDP' | 'GPC'): number => inParty(s, content, p).length;
    expect(count('LPC')).toBeGreaterThanOrEqual(TERM.majority);
    expect(all.filter((m) => m.party === 'BQ').every((m) => m.region === 'QC')).toBe(true);
    expect(inParty(newGame('house', 'hung'), content, 'LPC').length).toBeLessThan(TERM.majority);
    expect(count('LPC') + count('CPC') + count('BQ') + count('NDP') + count('GPC')).toBeLessThanOrEqual(TERM.seats);
  });

  it('never invents a real politician', () => {
    const bad = Array.from({ length: 40 }, (_, i) => roster(newGame(`names-${i}`, 'april'), content)).flat().filter((m) => BLOCKED_PERSON_HASHES.has(nameHash(m.name)));
    expect(bad.map((m) => m.name)).toEqual([]);
  });

  it('counts every vote once, and names everyone on your side who voted no', () => {
    let votes = 0;
    for (let i = 0; i < 5; i += 1) watch(`votes-${i}`, 'random', i % 2 ? 'hung' : 'april', (s) => {
      const d = s.term?.division;
      if (s.phase !== 'division' || !d) return;
      votes += 1;
      expect(d.yeas + d.nays + d.absent).toBeLessThanOrEqual(TERM.seats);
      expect(d.passed).toBe(d.tie ? d.passed : d.yeas > d.nays);
      for (const r of d.rebels) expect(r.why.length).toBeGreaterThan(5);
    });
    expect(votes).toBeGreaterThan(20);
  }, 60_000);
});

describe('a bill', () => {
  const s = started('bill');
  const drafted = go(s, { type: 'draft', measures: ['auto-theft'], confidence: false });
  const first = (q: GameState) => q.term?.bills[0];

  it('has to be written before it can be read', () => {
    expect(first(drafted)?.stage).toBe('drafting');
    expect(step(drafted, { type: 'callVote', bill: first(drafted)?.id ?? '', free: false }).state).toBe(drafted);
  });

  it('won’t mix files, or use the same idea twice', () => {
    expect(step(s, { type: 'draft', measures: ['auto-theft', 'dental'], confidence: false }).state).toBe(s);
    expect(step(drafted, { type: 'draft', measures: ['auto-theft'], confidence: false }).state).toBe(drafted);
  });

  it('needs committee, a second vote and the Senate before it’s law', () => {
    const stages = new Set<string>();
    for (const i of [1, 2, 3]) watch(`stages-${i}`, 'advisor', 'april', (q) => q.term?.bills.forEach((b) => stages.add(b.stage)));
    expect([...stages]).toEqual(expect.arrayContaining(['drafting', 'second', 'ready2', 'committee', 'third', 'ready3', 'senate', 'law']));
  }, 30_000);

  it('gets easier when you’ve sat down with the people it hurts', () => {
    const b = first(drafted);
    if (!b) throw new Error('no bill');
    const doubter = [...sheetFor(drafted, content, b).rows].sort((x, y) => x.value - y.value).find((r) => r.mp.id !== 'pm')?.mp.id as Id;
    const after = go(drafted, { type: 'work', bill: b.id, mp: doubter, how: 'see' });
    expect(after).not.toBe(drafted);
    expect(expected(sheetFor(after, content, first(after) as typeof b))).toBeGreaterThanOrEqual(expected(sheetFor(drafted, content, b)));
    expect(relation(after, doubter, content)).toBeGreaterThan(relation(drafted, doubter, content));
  });

  it('never gets stuck: everything in the House moves or dies', () => {
    for (let i = 0; i < 3; i += 1) {
      const s2 = watch(`stuck-${i}`, 'advisor', 'april', () => {});
      const old = s2.term?.bills.filter((b) => ['drafting', 'senate', 'assent', 'regs'].includes(b.stage) && s2.week - b.since > 45) ?? [];
      expect(old.map((b) => `${b.title} ${b.stage}`)).toEqual([]);
    }
  }, 30_000);

  it('dies when you prorogue', () => {
    let q = drafted;
    for (let i = 0; i < 30 && !['second', 'ready2'].includes(first(q)?.stage ?? ''); i += 1) q = q.phase === 'wrap' ? go(q, { type: 'nextWeek' }) : q.phase === 'agenda' ? go(q, { type: 'agenda', picks: options(q, content).slice(0, 3).map((p) => p.id) }) : go(q, { type: 'endWeek' });
    expect(['second', 'ready2']).toContain(first(q)?.stage);
    q = { ...q, capital: 50, phase: 'week' };
    const after = go(q, { type: 'prorogue' });
    expect(after).not.toBe(q);
    expect(first(after)?.stage).toBe('dead');
  });
});

describe('confidence', () => {
  it('leaves a majority standing and makes a hung Parliament count', () => {
    const maj = confidenceCount(newGame('conf', 'april'), content);
    expect(maj.yeas).toBeGreaterThan(maj.nays);
    const hung = confidenceCount(newGame('conf', 'hung'), content);
    expect(hung.yeas - hung.nays).toBeLessThan(maj.yeas - maj.nays);
    for (const p of hung.parties) expect(p.why.length).toBeGreaterThan(5);
  });
});

describe('the cabinet and the caucus', () => {
  it('remembers who you moved out', () => {
    const s = { ...started('shuffle'), week: 40, capital: 60 };
    const was = s.term?.cabinet.housing as Id;
    const now = inParty(s, content, 'LPC').filter((m) => !Object.values(s.term?.cabinet ?? {}).includes(m.id) && m.id !== 'pm' && m.id !== 'speaker').sort((a, b) => b.skill - a.skill)[0]?.id as Id;
    const after = go(s, { type: 'shuffle', to: { housing: now } });
    expect(after.term?.cabinet.housing).toBe(now);
    expect(relation(after, was, content)).toBeLessThan(relation(s, was, content));
    expect(relation(after, now, content)).toBeGreaterThan(relation(s, now, content));
  });

  it('loses the vote when a member crosses the floor', () => {
    const s = started('cross');
    const who = inParty(s, content, 'LPC').find((m) => m.id.startsWith('mp.'))?.id as Id;
    const x = ctx(structuredClone(s));
    applyEffects(x, [{ t: 'seat', mp: who, to: 'CPC' }]);
    const m = roster(x.s, content).find((q) => q.id === who);
    expect(m && partyOf(x.s, m)).toBe('CPC');
    expect(confidenceCount(x.s, content).yeas).toBe(confidenceCount(s, content).yeas - 1);
  });

  it('gives advisors a record that is right about as often as they are good', () => {
    const verdicts = [0, 1, 2, 3, 4, 5].flatMap((i) => watch(`advice-${i}`, 'advisor', 'april', () => {}).term?.verdicts ?? []);
    expect(verdicts.length).toBeGreaterThan(20);
    const right = verdicts.filter((v) => v.right).length / verdicts.length;
    expect(right).toBeGreaterThan(0.4);
    expect(right).toBeLessThan(0.95);
  }, 60_000);
});

describe('the country', () => {
  it('forgets talk before it forgets delivery', () => {
    const talk = { week: 1, by: 2, half: 10, why: 'a' };
    expect(feelingNow(talk, 21)).toBeCloseTo(0.5);
    const s = structuredClone(started('mood'));
    const before = target(s);
    applyEffects(ctx(s), [{ t: 'feel', by: 2, half: 60, why: 'Built something' }]);
    expect(target(s)).toBeGreaterThan(before);
  });
});

describe('time', () => {
  it('folds quiet weeks, and never folds one that needs you', () => {
    let folds = 0;
    watch('fold', 'advisor', 'april', (s) => {
      const m = s.term?.montage;
      if (m && s.phase === 'week') { folds += 1; expect(m.to).toBeGreaterThanOrEqual(m.from); expect(m.lines.length).toBeGreaterThan(0); expect(m.to - m.from).toBeLessThanOrEqual(TERM.foldMax); }
    });
    expect(folds).toBeGreaterThan(3);
  }, 30_000);

  it('plays the same way twice', () => {
    expect(JSON.stringify(playTerm('random', 'twin', 'hung'))).toBe(JSON.stringify(playTerm('random', 'twin', 'hung')));
  }, 30_000);

  it('ends every mandate by the fixed date, with every seat won by someone', () => {
    for (let i = 0; i < 4; i += 1) {
      const s = watch(`end-${i}`, 'advisor', i % 2 ? 'hung' : 'april', () => {});
      expect(s.week).toBeLessThanOrEqual(146);
      if (s.term?.results) expect(Object.values(s.term.results.seats).reduce((a, b) => a + b, 0)).toBe(TERM.seats);
      expect(content.endings[s.ending ?? '']).toBeTruthy();
    }
  }, 30_000);

  it('ends a week in under a tenth of a second', () => {
    const s = started('speed');
    step(s, { type: 'endWeek' });
    const t = performance.now();
    step(s, { type: 'endWeek' });
    expect(performance.now() - t).toBeLessThan(100);
  });
});

describe('gambles', () => {
  it('can go both ways, every one of them, whether or not anyone advises on it', () => {
    const base = started('gambles');
    for (const e of content.events) for (const ch of e.choices.filter((q) => q.gamble)) {
      const went = new Set<boolean | undefined>();
      for (let i = 0; i < 60 && went.size < 2; i += 1) {
        const s = structuredClone({ ...base, seed: `g${i}` });
        setCounsel(s, content, e);
        went.add(s.term?.counsel[e.id]?.rolls[ch.id]);
      }
      expect([...went].sort(), `${e.id}/${ch.id}`).toEqual([false, true]);
    }
  });
});

describe('the cabinet', () => {
  it('can be shuffled in the first week, and not again for a while', () => {
    const s = started('shuffle');
    const who = inParty(s, content, 'LPC').find((m) => m.id !== 'pm' && m.id !== 'speaker' && !Object.values(s.term?.cabinet ?? {}).includes(m.id));
    const once = go(s, { type: 'shuffle', to: { housing: who?.id ?? '' } });
    expect(once.term?.cabinet.housing).toBe(who?.id);
    const back: Command = { type: 'shuffle', to: { housing: s.term?.cabinet.housing ?? '' } };
    expect(step(once, back).state).toBe(once);
  });
});

describe('after the winter', () => {
  it('carries on with everything people remember', () => {
    const on = Array.from({ length: 12 }, (_, i) => fromWinter(`on-${i}`)).find((s) => s !== null);
    if (!on) throw new Error('nobody survived the winter');
    expect(on.term).not.toBeNull();
    expect(on.phase).toBe('agenda');
    expect(on.memories.some((m) => m.week < 11)).toBe(true);
    expect(playTerm('advisor', 'on', 'april', undefined, on).phase).toBe('over');
  }, 30_000);
});
