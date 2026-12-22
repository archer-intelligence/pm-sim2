import { hoursThisWeek, isFirst, PASSED, queue, RISK_WORDS, riskOf } from '../../engine/parliament/bills';
import { sits } from '../../engine/term/season';
import type { Bill, GameState, Measure, Stage } from '../../engine/types';
import { content } from '../../game';
import { cx, dateOf, plural, T } from '../parts/bits';

const STEPS: { name: string; stages: Stage[] }[] = [{ name: 'Written', stages: ['drafting'] }, { name: 'Second', stages: ['second', 'ready2'] }, { name: 'Committee', stages: ['committee'] }, { name: 'Third', stages: ['third', 'ready3'] }, { name: 'Senate', stages: ['senate'] }, { name: 'Law', stages: ['assent', 'regs', 'law'] }];

/** Where a bill is, as six steps. The words say it too. */
export function Track({ b }: { b: Bill }) {
  const at = b.stage === 'dead' ? -1 : STEPS.findIndex((q) => q.stages.includes(b.stage));
  return <ol className="track" aria-label={stageLine0(b)}>{STEPS.map((q, i) => <li key={q.name} className={cx(at < 0 ? 'dead' : i < at || b.stage === 'law' ? 'past' : i === at && 'now')}>{q.name}</li>)}</ol>;
}
const stageLine0 = (b: Bill): string => (b.stage === 'dead' ? 'Dead' : STEPS.find((q) => q.stages.includes(b.stage))?.name ?? '');

/** What it's waiting for, in a sentence. */
export function stageLine(s: GameState, b: Bill): string {
  const line = queue(s);
  const at = line.findIndex((q) => q.id === b.id);
  const wait = at > 0 ? ` It’s behind ${line[at - 1]?.title}.` : !sits(s, s.week) ? ' The House is away.' : '';
  switch (b.stage) {
    case 'drafting': return `With the drafters. ${plural(Math.ceil(b.left), 'more week')}.`;
    case 'second': return `Second reading debate, ${plural(Math.ceil(b.left), 'hour')} to go.${wait}`;
    case 'ready2': return 'Debate’s done. Second reading vote whenever you call it.';
    case 'committee': return b.moment ? 'The committee is waiting for your answer.' : `In committee. About ${plural(Math.max(1, Math.ceil(b.left)), 'sitting week')} more.`;
    case 'third': return `Third reading debate, ${plural(Math.ceil(b.left), 'hour')} to go.${wait}`;
    case 'ready3': return 'Third reading vote whenever you call it.';
    case 'senate': return b.moment ? 'The Senate has sent it back.' : 'In the Senate. They take the time they take.';
    case 'assent': return 'Passed. Waiting for Royal Assent.';
    case 'regs': return `Signed. ${plural(Math.max(1, Math.ceil(b.left)), 'week')} until the regulations are done and anyone can feel it.`;
    case 'law': return `The law since ${dateOf(b.since)}.`;
    case 'dead': return b.log.at(-1)?.text ?? 'Dead.';
  }
}

export function Hours({ s }: { s: GameState }) {
  const h = hoursThisWeek(s, content);
  return <p><T t="hours">{sits(s, s.week) ? `The House has ${plural(h, 'hour')} for you this week` : 'The House is away this week'}</T>{!sits(s, s.week) ? '. Nothing of yours moves until it’s back, except with the drafters.' : s.flags.frozen === true ? '. The ferry papers go ahead of everything until they’re settled.' : '. Your priorities go first.'}</p>;
}

const dollars = (n: number): string => (n < 1 ? `$${Math.round(n * 1000)} million` : `$${Number.isInteger(n) ? n : n.toFixed(1)} billion`);
export function costText(ms: Pick<Measure, 'cost'>[]): string {
  const lo = ms.reduce((n, m) => n + m.cost[0], 0);
  const hi = ms.reduce((n, m) => n + m.cost[1], 0);
  if (Math.max(Math.abs(lo), Math.abs(hi)) < 0.05) return 'Costs next to nothing';
  if (hi <= 0) return `Brings in ${dollars(-hi)} to ${dollars(-lo)} a year`;
  if (lo < 0) return `Somewhere between bringing in ${dollars(-lo)} and costing ${dollars(hi)} a year`;
  return lo === hi ? `Costs ${dollars(hi)} a year` : `Costs ${dollars(Math.max(lo, 0.01))} to ${dollars(hi)} a year`;
}

export function MeasureCard({ m, soft }: { m: Measure; soft?: boolean }) {
  return (
    <div className="measure">
      <b>{m.name}{soft && ', watered down'}</b><p>{m.what}</p>
      <p><i>Wins</i> {m.wins}</p><p><i>Loses</i> {m.loses}</p>
      <small>{costText([m])}. {m.against || 'No province objects.'}{m.consult ? ' First Nations have to be consulted first, or a court will say so.' : ''}</small>
    </div>
  );
}
export const riskLine = (b: Pick<Bill, 'measures'> & Partial<Bill>): string => RISK_WORDS[riskOf(content, b)] ?? '';
export const first = (s: GameState, b: Bill): boolean => isFirst(s, b);
export const passed = (b: Bill): boolean => PASSED.includes(b.stage);
