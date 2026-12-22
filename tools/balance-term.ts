// npm run balance:mandate -- 24 (add `hung` for a minority): plays whole mandates with each bot, one process per bot, and prints how they end.
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import type { GameState } from '../src/engine/types';
import { kept, playTerm, type TermBot } from './bots/term';

const BOTS: TermBot[] = ['idle', 'random', 'advisor', 'careful', 'skilled'];
const args = process.argv.slice(2);
const start = args.includes('hung') ? ('hung' as const) : ('april' as const);
const games = Number(args.find((a) => /^\d+$/.test(a)) ?? 24);
const [, , only, shard] = process.argv;

interface Row { ending: string; week: number; support: number; laws: number; dead: number; kept: number; broken: number; seats: number; active: number; moves: number; ms: number; alive: boolean; stories: string[]; fell: boolean; capital: number; plot: number }
const row = (s: GameState, active: number, moves: number, ms: number): Row => ({
  ending: s.ending ?? '?', week: s.week, support: s.support, laws: s.term?.bills.filter((b) => ['senate', 'assent', 'regs', 'law'].includes(b.stage)).length ?? 0, dead: s.term?.bills.filter((b) => b.stage === 'dead').length ?? 0,
  kept: s.commitments.filter((p) => p.status === 'kept').length, broken: s.commitments.filter((p) => p.status === 'broken').length, seats: s.term?.results?.seats.LPC ?? 0, active, moves, ms, alive: kept(s), stories: Object.entries(s.term?.stories ?? {}).map(([k, v]) => `${k}:${v.end ?? 'open'}`), fell: s.flags.fell === true, capital: s.capital, plot: Number(s.flags.plot ?? 0),
});

if (only?.startsWith('--bot=')) {
  const bot = only.slice(6) as TermBot;
  const [of, at] = (shard ?? '1/0').split('/').map(Number) as [number, number];
  const out: Row[] = [];
  for (let i = at; i < games; i += of) {
    const weeks = new Set<number>();
    let moves = 0;
    const t = performance.now();
    const s = playTerm(bot, `term-${i}`, start, (q) => { weeks.add(q.week); moves += 1; });
    out.push(row(s, weeks.size, moves, performance.now() - t));
  }
  process.stdout.write(JSON.stringify(out));
} else {
  const run = (bot: TermBot, of: number, at: number): Promise<Row[]> => new Promise((ok, no) => execFile('npx', ['tsx', fileURLToPath(import.meta.url), `--bot=${bot}`, `${of}/${at}`, String(games), start], { maxBuffer: 1e8 }, (e, out, err) => (e ? no(new Error(err)) : ok(JSON.parse(out) as Row[]))));
  // Four at a time, slowest first.
  const jobs = [...BOTS].reverse().flatMap((b): [TermBot, number, number][] => (b === 'idle' ? [[b, 1, 0]] : [[b, 2, 0], [b, 2, 1]]));
  const got = new Map<TermBot, Row[]>();
  const next = async (): Promise<void> => { const j = jobs.shift(); if (!j) return; const rows = await run(...j); got.set(j[0], [...(got.get(j[0]) ?? []), ...rows]); await next(); };
  await Promise.all([next(), next(), next(), next()]);
  console.log(`${games} mandates each, from ${start === 'hung' ? 'a hung Parliament' : 'a slim majority'}, April 2027 to election day`);
  for (const bot of BOTS) {
    const r = got.get(bot) ?? [];
    const avg = (f: (q: Row) => number): string => (r.reduce((n, q) => n + f(q), 0) / r.length).toFixed(1);
    const share = (list: string[]): string => Object.entries(list.reduce<Record<string, number>>((o, k) => ({ ...o, [k]: (o[k] ?? 0) + 1 }), {})).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${Math.round((100 * n) / r.length)}%`).join(', ');
    console.log(`${bot.padEnd(8)} still PM ${String(Math.round((100 * r.filter((q) => q.alive).length) / r.length)).padStart(3)}%   support ${avg((q) => q.support)}  seats ${avg((q) => q.seats)}  laws ${avg((q) => q.laws)}  lost ${avg((q) => q.dead)}  promises ${avg((q) => q.kept)} kept ${avg((q) => q.broken)} broken  capital ${avg((q) => q.capital)}  plot ${avg((q) => q.plot)}  weeks shown ${avg((q) => q.active)}  taps ${avg((q) => q.moves)}  ${avg((q) => q.ms / 1000)}s\n         ${share(r.map((q) => q.ending))}${r.some((q) => q.fell) ? `; fell in the House ${Math.round((100 * r.filter((q) => q.fell).length) / r.length)}%` : ''}\n         ${share(r.flatMap((q) => q.stories))}`);
  }
}
