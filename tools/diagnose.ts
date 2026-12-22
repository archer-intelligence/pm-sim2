// What the average game looks like at the end, per bot: npx tsx tools/diagnose.ts random 60
import { mpSupport } from '../src/engine/parliament/house';
import { content } from '../src/game';
import { play, type BotName } from './bots/bots';

const bot = (process.argv[2] ?? 'random') as BotName;
const n = Number(process.argv[3] ?? 60);
const sum: Record<string, number> = {};
const add = (k: string, v: number): void => void (sum[k] = (sum[k] ?? 0) + v / n);
for (let i = 0; i < n; i += 1) {
  const s = play(bot, `diag-${i}`);
  add('support', s.support); add('capital', s.capital); add('plot', Number(s.flags.plot)); add('broken', s.commitments.filter((p) => p.status === 'broken').length);
  add('kept', s.commitments.filter((p) => p.status === 'kept').length); add('ndp', s.flags.ndp ? 1 : 0); add('qpWins', Number(s.flags.qpWins ?? 0));
  for (const m of content.mps) { add(`${m.id}`, mpSupport(s, m, content)); add(`${m.id}+`, s.vote?.rows.find((r) => r.mp === m.id)?.vote === 'yea' ? 1 : 0); }
}
console.log(bot, Object.entries(sum).map(([k, v]) => `${k} ${v.toFixed(1)}`).join('  '));
