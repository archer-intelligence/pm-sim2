import { describe, expect, it } from 'vitest';
import { nameHash } from '../src/engine/core/hash';
import { allowed } from '../src/engine/core/step';
import { personOf } from '../src/engine/people/roster';
import type { GameState } from '../src/engine/types';
import { content } from '../src/game';
import { playTerm } from '../tools/bots/term';
import { BLOCKED_PERSON_HASHES, BLOCKED_RIDING_HASHES } from '../src/content/term/blocklist';
import { everyEffect, everyText, mandate } from './content-tools';

const samples: GameState[] = [];
for (const [bot, n] of [['random', 6], ['advisor', 6], ['idle', 2]] as const) for (let i = 0; i < n; i += 1) {
  playTerm(bot, `mandate-${i}`, i % 2 ? 'hung' : 'april', (s) => { if (s.phase === 'week' && (s.counter + i) % 9 === 0) samples.push(s); });
}
const some = samples.filter((_, i) => i % 11 === 0);

describe('writing for the mandate', () => {
  it('fills in every line, in every situation', () => {
    const bad = new Set(some.flatMap((s) => everyText(mandate, s)).filter((t) => t.trim() === '' || /undefined|NaN|null|\[object|[Cc]oming soon|TODO|‘’/.test(t)));
    expect([...bad]).toEqual([]);
  });

  it('offers two to four choices, with no numbers in the hints', () => {
    for (const g of [...mandate.events.map((e) => e.choices), ...mandate.asks.flatMap((a) => (a.choices ? [a.choices] : []))]) {
      expect(g.length).toBeGreaterThanOrEqual(2);
      expect(g.length).toBeLessThanOrEqual(4);
      for (const c of g) expect(c.hint).not.toMatch(/[+−-]\d/);
    }
  });

  it('never leaves you without a choice you can afford', () => {
    for (const s of samples) for (const id of s.inbox) expect(content.events.find((e) => e.id === id)?.choices.some((c) => allowed({ ...s, capital: 0 }, c)), `${id} week ${s.week}`).toBe(true);
  });

  it('names real people, tests, events and papers', () => {
    const events = new Set(content.events.map((e) => e.id));
    const bad = new Set(some.flatMap((s) => everyEffect(mandate, s).flatMap((e) => {
      if ((e.t === 'memory' || e.t === 'reveal') && !personOf(s, content, e.who) && !/^(mp|empty)\./.test(e.who)) return [`${e.t} ${e.who}`];
      if (e.t === 'promise' && !personOf(s, content, e.to)) return [`promise ${e.id} to ${e.to}`];
      if (e.t === 'promise' && !content.tests[e.test] && !/^(law|project):/.test(e.test)) return [`promise ${e.id}: ${e.test}`];
      if (e.t === 'promise' && e.test.startsWith('law:') && !content.term.measures.some((m) => m.id === e.test.slice(4))) return [`no measure ${e.test}`];
      if (e.t === 'later' && !events.has(e.event)) return [`later ${e.event}`];
      if (e.t === 'story' && !content.term.stories.find((q) => q.id === e.id)?.endings[e.end]) return [`story ${e.id} ${e.end}`];
      if (e.t === 'end' && !content.endings[e.ending]) return [`ending ${e.ending}`];
      return e.t === 'news' && !content.outlets[e.outlet] ? [`outlet ${e.outlet}`] : [];
    })));
    expect([...bad]).toEqual([]);
  });

  it('never gives a scandal to someone a player could take for a real person', () => {
    const wrong = /\b(affair|bribe\w*|arrest\w*|charged with|criminal|corrupt\w*|drunk|harass\w*|fraud|embezzl\w*|kickback\w*|assault\w*|scandal\w*)\b/i;
    const surnames = new RegExp(Object.values(content.people).filter((p) => p.recognizable).map((p) => p.name.split(' ').at(-1)).join('|'));
    const bad = new Set(some.flatMap((s) => everyText(mandate, s)).flatMap((t) => t.split(/(?<=[.!?])\s/)).filter((line) => surnames.test(line) && wrong.test(line)));
    expect([...bad]).toEqual([]);
  });

  it('never calls the prime minister he or she', () => {
    const bad = some.slice(0, 6).flatMap((s) => everyText(mandate, s)).filter((t) => /\b([Tt]he PM|[Pp]rime [Mm]inister),? (said )?(he|she|his|her|him)\b/.test(t));
    expect([...new Set(bad)]).toEqual([]);
  });
});

describe('invented names and places', () => {
  // The territories are one riding each and keep their names, like the provinces do.
  it('has no real riding on the map apart from the territories, and no real politician among the people', () => {
    expect([...content.term.ridings.map((r) => r.name), ...content.term.seats.map((s) => s.riding)].filter((r) => BLOCKED_RIDING_HASHES.has(nameHash(r)))).toEqual(['Yukon', 'Northwest Territories', 'Nunavut']);
    expect(Object.values(content.people).filter((p) => BLOCKED_PERSON_HASHES.has(nameHash(p.name)))).toEqual([]);
  });
});
