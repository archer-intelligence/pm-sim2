// npm run balance: plays many games with each bot and prints who survives, and how it ends.
import { openAsks } from '../src/engine/storylines/week';
import { content } from '../src/game';
import { passed, play, survived, type BotName } from './bots/bots';

const games = Number(process.argv[2] ?? 200);
const pct = (n: number, d: number): string => `${Math.round((100 * n) / d)}%`.padStart(5);

for (const bot of ['idle', 'random', 'chief', 'careful', 'skilled'] as BotName[]) {
  const endings: Record<string, number> = {};
  const strikes: Record<string, number> = {};
  let alive = 0;
  let law = 0;
  let asks = 0;
  let weeks = 0;
  let margin = 0;
  const n = bot === 'skilled' || bot === 'careful' ? Math.min(games, 60) : games;
  for (let i = 0; i < n; i += 1) {
    let week = 0;
    const s = play(bot, `bal-${i}`, (st) => {
      if (st.phase === 'week' && st.week !== week) {
        week = st.week;
        asks += openAsks(st, content).length + (st.qp ? 1 : 0);
        weeks += 1;
      }
    });
    endings[s.ending ?? '?'] = (endings[s.ending ?? '?'] ?? 0) + 1;
    strikes[String(s.flags.strike)] = (strikes[String(s.flags.strike)] ?? 0) + 1;
    margin += s.vote ? s.vote.yeas - s.vote.nays : 0;
    if (survived(s)) alive += 1;
    if (passed(s)) law += 1;
  }
  const list = (o: Record<string, number>): string => Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${pct(v, n).trim()}`).join(', ');
  console.log(`${bot.padEnd(8)} still PM ${pct(alive, n)}  bill passed ${pct(law, n)}  margin ${(margin / n).toFixed(1)}  claims a week ${(asks / weeks).toFixed(1)}\n         endings: ${list(endings)}\n         strike:  ${list(strikes)}`);
}
