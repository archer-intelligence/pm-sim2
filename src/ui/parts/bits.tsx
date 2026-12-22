import type { ReactNode } from 'react';
import { glossary, type Term } from '../../content/base/glossary';
import type { GameState, Id } from '../../engine/types';
import { formatDate, addDays } from '../../engine/core/calendar';
import { monday } from '../../engine/storylines/week';
import { content } from '../../game';
import { useUi } from '../store';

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

export const nameOf = (id: Id | null): string => (id ? (content.people[id]?.name ?? '') : '');
export const roleOf = (id: Id | null): string => (id ? (content.people[id]?.role ?? '') : '');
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
export const ago = (s: GameState, week: number): string => (week === s.week ? 'this week' : week === s.week - 1 ? 'last week' : week < 1 ? 'before this winter' : `the week of ${dateOf(week)}`);
export const dueIn = (s: GameState, due: number): string => (due < s.week ? 'overdue' : due === s.week ? 'due this week' : due === s.week + 1 ? 'due next week' : `due in ${due - s.week} weeks`);
export const plural = (n: number, one: string, many = `${one}s`): string => `${n} ${n === 1 ? one : many}`;
export const cx = (...names: (string | false | undefined)[]): string => names.filter(Boolean).join(' ');
