import type { ReactNode } from 'react';
import { glossary, type Term } from '../../content/base/glossary';
import type { GameState, Id } from '../../engine/types';
import { formatDate, addDays, yearOf } from '../../engine/core/calendar';
import { personOf } from '../../engine/people/roster';
import { monday } from '../../engine/storylines/week';
import { content } from '../../game';
import { useUi } from '../store';
import { holds, portfolioName } from '../../engine/people/cabinet';

/** *italic*, **bold**, and a blank line between paragraphs. Content is ours, and it's set as text, never as HTML. */
export function Prose({ children }: { children: string }) {
  return children.split(/\n\n+/).map((p, i) => <p key={i}>{inline(p)}</p>);
}

export function inline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/).map((part, i) => {
    if (part.startsWith('**')) return <b key={i}>{part.slice(2, -2)}</b>;
    return part.startsWith('*') && part.length > 2 ? <em key={i}>{part.slice(1, -1)}</em> : part;
  });
}

/** A word you can tap for a plain explanation. */
export function T({ t, children }: { t: Term; children: ReactNode }) {
  const explain = useUi((u) => u.explain);
  return <button type="button" className="term" onClick={() => explain(t)}>{children}</button>;
}

export function TermCard() {
  const term = useUi((u) => u.term);
  const explain = useUi((u) => u.explain);
  if (!term) return null;
  const g = glossary[term];
  return (
    <div className="veil" onClick={() => explain(null)}>
      <div className="card" role="dialog" aria-modal="true" aria-label={g.word} onClick={(e) => e.stopPropagation()}>
        <h2>{g.word}</h2>
        <p>{g.text}</p>
        <button type="button" className="main" autoFocus onClick={() => explain(null)}>Got it</button>
      </div>
    </div>
  );
}

const who = (id: Id | null) => (id ? personOf(useUi.getState().game, content, id) : undefined);
export const nameOf = (id: Id | null): string => who(id)?.name ?? '';
/** Their job today, if you've given them one. Otherwise what they've always been. */
export const roleOf = (id: Id | null): string => {
  const s = useUi.getState().game;
  const job = s && id ? holds(s, id) : null;
  if (job) return job === 'whip' || job === 'house' ? portfolioName(job) : `Minister of ${portfolioName(job)}`;
  const was = who(id)?.role ?? '';
  return s?.term && id && content.term.cabinet && Object.values(content.term.cabinet).includes(id) ? `Used to be ${was}` : was;
};
export const firstName = (id: Id): string => (id === 'mosher' ? 'Premier Mosher' : id === 'mum' ? 'Mum' : (nameOf(id).split(' ')[0] ?? ''));

/** Someone's own words, safe to put inside quotation marks. */
export const quoted = (note: string): string => note.replaceAll('“', '‘').replaceAll('”', '’');

const DAY = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
export const dayOf = (i: number): string => DAY[i] ?? '';
export const dateOf = (week: number, day = 0): string => {
  const [d, m] = formatDate(addDays(monday(week), day)).split(' ');
  return `${m} ${d}`;
};
/** When something happened, in words. */
export const ago = (s: GameState, week: number): string => (week === s.week ? 'this week' : week === s.week - 1 ? 'last week' : week < 1 ? 'before this winter' : s.week - week > 30 ? `in ${monthYear(week)}` : `the week of ${dateOf(week)}`);
export const dueIn = (s: GameState, due: number): string => (due < s.week ? 'overdue' : due === s.week ? 'due this week' : due === s.week + 1 ? 'due next week' : due - s.week > 20 ? `due by ${dateOf(due)}` : `due in ${due - s.week} weeks`);
/** How close a riding was, in words where the number would be silly. */
export const byPoints = (m: number): string => (m < 0.1 ? 'by a handful of votes' : m < 1 ? 'by less than a point' : m < 1.5 ? 'by a point' : `by ${m.toFixed(m < 10 ? 1 : 0).replace('.0', '')} points`);
export const monthYear = (week: number): string => { const iso = monday(week); return `${formatDate(iso).split(' ')[1]} ${yearOf(iso)}`; };
export const plural = (n: number, one: string, many = `${one}s`): string => `${n} ${n === 1 ? one : many}`;
export const cx = (...names: (string | false | undefined)[]): string => names.filter(Boolean).join(' ');
