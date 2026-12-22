// How often each piece of the mandate comes up, so nothing written goes unseen: npx tsx tools/coverage.ts advisor 20
import { content } from '../src/game';
import { fromWinter, playTerm, termMoves, type TermBot } from './bots/term';

const [bot = 'advisor', games = '20'] = process.argv.slice(2) as [TermBot, string];
const seen: Record<string, number> = {};
let per = 0;
for (let i = 0; i < Number(games); i += 1) {
  const here = new Set<string>();
  playTerm(bot, `cover-${i}`, i % 2 ? 'hung' : 'april', (s) => {
    s.qp?.questions.forEach((q) => here.add(q));
    if (s.phase !== 'week') return;
    s.inbox.forEach((e) => here.add(e));
    if (s.slots.every((q) => q === '')) for (const m of termMoves(s)) if (m.type === 'spend') here.add(m.ask);
  }, i % 5 === 4 ? (fromWinter(`cover-${i}`) ?? undefined) : undefined);
  here.forEach((id) => { seen[id] = (seen[id] ?? 0) + 1; });
  per += content.events.filter((e) => here.has(e.id)).length;
}
const all = [...content.events.filter((e) => e.weeks[1] > 10), ...content.asks.filter((a) => a.weeks[1] > 10), ...content.questions.filter((q) => q.term)].map((x) => x.id);
console.log(`${bot}: ${(per / Number(games)).toFixed(1)} different events a mandate`);
console.log(all.map((id) => `${id} ${Math.round((100 * (seen[id] ?? 0)) / Number(games))}%`).join('  '));
