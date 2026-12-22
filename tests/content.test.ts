import { describe, expect, it } from 'vitest';
import { nameHash } from '../src/engine/core/hash';
import { effectsOf, textOf } from '../src/engine/core/effects';
import { allowed } from '../src/engine/core/step';
import type { Effect, GameState } from '../src/engine/types';
import { content, step } from '../src/game';
import { moves, play } from '../tools/bots/bots';
import { BLOCKED_PERSON_HASHES, BLOCKED_RIDING_HASHES } from '../src/content/term/blocklist';

/** States from the middle of many different games, so content is tested in situations that really happen. */
const samples: GameState[] = [];
for (let i = 0; i < 40; i += 1) {
  play(i % 4 === 0 ? 'chief' : 'random', `content-${i}`, (s) => {
    if (s.phase === 'week' && (s.counter + i) % 5 === 0) samples.push(s);
  });
}
const some = samples.filter((_, i) => i % 7 === 0);

const people = Object.values(content.people);
const everyEffect = (s: GameState): Effect[] => [
  ...content.events.flatMap((e) => [...e.choices.flatMap((c) => effectsOf(c.effects, s)), ...effectsOf(e.ifIgnored.effects, s)]),
  ...content.asks.flatMap((a) => [...(a.choices ?? []).flatMap((c) => effectsOf(c.effects, s)), ...effectsOf(a.effects ?? [], s), ...(a.unmet?.(1, s) ?? []), ...(a.unmet?.(3, s) ?? [])]),
  ...content.questions.flatMap((q) => q.answers.flatMap((a) => effectsOf(a.effects ?? [], s))),
  ...content.mps.flatMap((m) => m.deals.flatMap((d) => effectsOf(d.effects, s))),
];
const everyText = (s: GameState): string[] => [
  ...content.events.flatMap((e) => [textOf(e.title, s), textOf(e.body, s), textOf(e.setting, s), textOf(e.ifIgnored.after, s), ...(e.advice ?? []).map((a) => a.line), ...e.choices.flatMap((c) => [c.label, c.hint, textOf(c.after, s)])]),
  ...content.asks.flatMap((a) => [textOf(a.label, s), textOf(a.pitch, s), textOf(a.body, s), ...(a.choices ?? []).flatMap((c) => [c.label, c.hint, textOf(c.after, s)])]),
  ...content.questions.flatMap((q) => [textOf(q.q, s), ...q.answers.flatMap((a) => [a.line, textOf(a.after, s)])]),
  ...content.mps.flatMap((m) => [textOf(m.reason, s), ...m.deals.flatMap((d) => [d.label, d.hint, textOf(d.after, s)])]),
  ...content.filler.flatMap((f) => [f.text, f.deck]),
  ...Object.values(content.epilogue).map((f) => f(s)), ...content.legacy(s),
];

describe('people', () => {
  it('has twelve main characters, each with an ending', () => {
    const core = people.filter((p) => p.core).map((p) => p.id).sort();
    expect(core).toHaveLength(12);
    expect(Object.keys(content.epilogue).sort()).toEqual(core);
  });

  it('never uses a real politician’s name, or a real riding', () => {
    expect(people.filter((p) => BLOCKED_PERSON_HASHES.has(nameHash(p.name))).map((p) => p.name)).toEqual([]);
    expect(content.mps.filter((m) => BLOCKED_RIDING_HASHES.has(nameHash(m.riding))).map((m) => m.riding)).toEqual([]);
  });

  it('never gives a scandal to someone a player could take for a real person', () => {
    const marked = people.filter((p) => p.recognizable);
    expect(marked.map((p) => p.id)).toEqual(expect.arrayContaining(['mosher', 'stroud', 'oakes']));
    const wrong = /\b(affair|bribe\w*|arrest\w*|charged with|criminal|corrupt\w*|drunk|harass\w*|fraud|embezzl\w*|kickback\w*|assault\w*|scandal\w*)\b/i;
    const surnames = new RegExp(marked.map((p) => p.name.split(' ').at(-1)).join('|'));
    const bad = new Set(some.flatMap(everyText).flatMap((t) => t.split(/(?<=[.!?])\s/)).filter((line) => surnames.test(line) && wrong.test(line)));
    expect([...bad]).toEqual([]);
  });
});

describe('writing', () => {
  it('has unique ids', () => {
    for (const ids of [content.events, content.asks, content.questions, content.mps].map((l) => l.map((x) => x.id))) expect(new Set(ids).size).toBe(ids.length);
  });

  it('fills in every line, in every situation', () => {
    const bad = new Set(some.flatMap(everyText).filter((t) => t.trim() === '' || /undefined|NaN|\[object|[Cc]oming soon|TODO|‘’/.test(t)));
    expect([...bad]).toEqual([]);
  });

  it('offers two to four choices, with no numbers in the hints', () => {
    const groups = [...content.events.map((e) => e.choices), ...content.asks.flatMap((a) => (a.choices ? [a.choices] : []))];
    for (const g of groups) {
      expect(g.length).toBeGreaterThanOrEqual(2);
      expect(g.length).toBeLessThanOrEqual(4);
      for (const c of g) expect(c.hint).not.toMatch(/[+−-]\d/);
    }
  });

  it('never leaves you without a choice you can afford', () => {
    for (const s of samples) {
      const poor = { ...s, capital: 0 };
      for (const id of s.inbox) expect(content.events.find((e) => e.id === id)?.choices.some((c) => allowed(poor, c)), `${id} week ${s.week}`).toBe(true);
    }
  });
});

describe('every piece of content', () => {
  it('names real people, tests, events and papers', () => {
    const events = new Set(content.events.map((e) => e.id));
    const bad = new Set(some.flatMap(everyEffect).flatMap((e) => {
      if ((e.t === 'memory' || e.t === 'reveal') && !content.people[e.who]) return [e.who];
      if (e.t === 'promise' && !(content.tests[e.test] && content.people[e.to])) return [`promise ${e.id}`];
      if (e.t === 'later' && !events.has(e.event)) return [`later ${e.event}`];
      return e.t === 'news' && !content.outlets[e.outlet] ? [`outlet ${e.outlet}`] : [];
    }));
    expect([...bad]).toEqual([]);
  });

  it('can come up, and every choice works', () => {
    const seen = new Set<string>();
    const chosen = new Set<string>();
    for (let i = 0; i < 160; i += 1) {
      play(i % 8 === 0 ? 'idle' : 'random', `reach-${i}`, (s, c) => {
        s.inbox.forEach((id) => seen.add(id));
        for (const m of moves(s)) {
          if (m.type === 'spend') seen.add(m.ask);
          const key = m.type === 'choose' ? `${m.event}/${m.choice}` : m.type === 'deal' ? `${m.mp}/${m.deal}` : m.type === 'answer' && s.scene?.kind === 'ask' ? `${s.scene.id}/${m.choice}` : null;
          if (key && !chosen.has(key)) {
            expect(step(s, m).state).not.toBe(s);
            chosen.add(key);
          }
        }
        s.qp?.questions.forEach((q) => seen.add(q));
        void c;
      });
    }
    const all = [...content.events, ...content.asks, ...content.questions].map((x) => x.id);
    expect(all.filter((id) => !seen.has(id))).toEqual([]);
    const choices = [
      ...content.events.flatMap((e) => e.choices.map((c) => `${e.id}/${c.id}`)),
      ...content.asks.flatMap((a) => (a.choices ?? []).map((c) => `${a.id}/${c.id}`)),
      ...content.mps.flatMap((m) => m.deals.map((d) => `${m.id}/${d.id}`)),
    ];
    expect(choices.filter((k) => !chosen.has(k))).toEqual([]);
  }, 60_000);
});
