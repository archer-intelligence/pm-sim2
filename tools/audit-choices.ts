// npm run audit: tries every choice in the game in many different games, plays each one forward half a year,
// and flags choices that are nearly always right, never right, or no different from the one beside them.
// One process per core; each takes every fourth scene. `npm run audit -- 12` tries more games per scene.
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { content, step } from '../src/game';
import { allowed } from '../src/engine/core/step';
import { createRng } from '../src/engine/core/rng';
import type { Command, GameState, Id } from '../src/engine/types';
import { choose, outlook, playTerm } from './bots/term';

const AHEAD = 26;
const PARTS = 4;
/** Closer than this, in points of national mood, and it's a matter of taste. */
const SAME = 0.15;
const DOMINANT = 0.7;
const args = process.argv.slice(2);
/** `npm run audit -- budget cards` looks at only those. */
const named = args.filter((a) => !a.startsWith('--') && !/^\d+$/.test(a));
const each = Number(args.find((a) => /^\d+$/.test(a)) ?? 8);
const part = args.find((a) => a.startsWith('--part='))?.slice(7);

interface Found { id: Id; n: number; best: Record<string, number>; mean: Record<string, number>; spread: number }
const middle = (l: number[]): number => { const q = [...l].sort((a, b) => a - b); return ((q[(q.length - 1) >> 1] ?? 0) + (q[q.length >> 1] ?? 0)) / 2; };

function ahead(s: GameState, seed: string): number {
  const r = createRng(`audit/${seed}`);
  const end = s.week + AHEAD;
  for (let i = 0; i < 1500 && s.phase !== 'over' && s.week < end && s.phase !== 'campaign'; i += 1) {
    const next = step(s, choose('advisor', s, r)).state;
    if (next === s) break;
    s = next;
  }
  // Support is where all of it ends up, a little late, so it counts too.
  return Math.max(-20, outlook(s)) + s.support;
}

if (part) {
  const mine = Number(part);
  const seen = new Map<Id, { s: GameState; options: { id: Id; c: Command }[] }[]>();
  const add = (id: Id, s: GameState, options: { id: Id; c: Command }[]): void => {
    const k = [...id].reduce((n, q) => (n * 31 + q.charCodeAt(0)) >>> 0, 7) % PARTS;
    const list = seen.get(id) ?? [];
    if ((named.length > 0 ? (named.indexOf(id) < 0 || named.indexOf(id) % PARTS !== mine) : k !== mine) || options.length < 2 || list.length >= each || list.some((q) => q.s.seed === s.seed)) return;
    seen.set(id, [...list, { s, options }]);
  };
  // Games to find the scenes in: loose ones, because they wander into more of them.
  const games = each * 3;
  for (let g = 0; g < games; g += 1) playTerm(g % 3 === 0 ? 'advisor' : 'random', `audit-${g}`, g % 4 === 3 ? 'hung' : 'april', (s) => {
    if (s.phase === 'week') for (const id of s.inbox) { const e = content.events.find((q) => q.id === id); if (e) add(id, s, e.choices.filter((c) => allowed(s, c)).map((c) => ({ id: c.id, c: { type: 'choose', event: id, choice: c.id } }))); }
    if (s.phase === 'scene' && s.scene?.kind === 'ask') { const id = s.scene.id; const a = content.asks.find((q) => q.id === id); add(id, s, (a?.choices ?? []).filter((c) => allowed(s, c)).map((c) => ({ id: c.id, c: { type: 'answer', choice: c.id } }))); }
  });
  const out: Found[] = [...seen].map(([id, list]) => {
    const best: Record<string, number> = {};
    const gaps: Record<string, number[]> = {};
    const spreads: number[] = [];
    list.forEach(({ s, options }, i) => {
      const v = options.map((o) => ({ id: o.id, v: ahead(step(s, o.c).state, `${id}/${i}`) })).sort((a, b) => b.v - a.v);
      const top = v[0]?.v ?? 0;
      const low = v.at(-1)?.v ?? 0;
      spreads.push(top - low);
      if (top - (v[1]?.v ?? 0) > SAME && v[0]) best[v[0].id] = (best[v[0].id] ?? 0) + 1;
      for (const q of v) (gaps[q.id] ??= []).push(q.v - top);
    });
    return { id, n: list.length, best, mean: Object.fromEntries(Object.entries(gaps).map(([k, g]) => [k, middle(g)])), spread: middle(spreads) };
  });
  process.stdout.write(JSON.stringify(out));
} else {
  const run = (k: number): Promise<Found[]> => new Promise((ok, no) => execFile('npx', ['tsx', fileURLToPath(import.meta.url), `--part=${k}`, String(each), ...named], { maxBuffer: 1e8 }, (e, out, err) => (e ? no(new Error(err)) : ok(JSON.parse(out) as Found[]))));
  const all = (await Promise.all([...Array(PARTS).keys()].map(run))).flat().sort((a, b) => a.id.localeCompare(b.id));
  const enough = all.filter((f) => f.n >= Math.min(5, each));
  const dominant = enough.filter((f) => Object.values(f.best).some((n) => n / f.n > DOMINANT));
  const fake = enough.filter((f) => f.spread < SAME);
  const never = enough.flatMap((f) => Object.keys(f.mean).filter((c) => !f.best[c] && (f.mean[c] ?? 0) < -SAME * 3).map((c) => `${f.id}/${c} (${(f.mean[c] ?? 0).toFixed(1)})`));
  const show = (f: Found): string => `  ${f.id}: ${Object.keys(f.mean).map((c) => `${c} best ${f.best[c] ?? 0}/${f.n}, ${(f.mean[c] ?? 0).toFixed(1)}`).join('; ')}`;
  console.log(`${all.length} scenes found, ${enough.length} of them often enough to judge. Each choice played ${AHEAD} weeks forward.`);
  console.log(`\nNearly always right (over ${DOMINANT * 100}% of the time): ${dominant.length}\n${dominant.map(show).join('\n')}`);
  console.log(`\nNo real difference between the choices: ${fake.length}\n${fake.map(show).join('\n')}`);
  console.log(`\nNever the best one: ${never.length}\n  ${never.join('\n  ')}`);
}
