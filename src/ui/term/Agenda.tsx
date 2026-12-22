import { useState } from 'react';
import { PRIORITY } from '../../engine/config/term';
import { FILE_NAME, heatWord } from '../../engine/term/opinion';
import { options, seasonName, sits, whyNow } from '../../engine/term/season';
import { content } from '../../game';
import { cx, dateOf, inline, plural, T } from '../parts/bits';
import { useGame, useUi } from '../store';

/** Three times a year or so: what is this season for? */
export function Agenda() {
  const s = useGame();
  const act = useUi((u) => u.act);
  const [picks, setPicks] = useState<string[]>([]);
  const t = s.term;
  if (!t) return null;
  const list = options(s, content);
  const sitting = Array.from({ length: t.season.end - s.week + 1 }, (_, i) => s.week + i).filter((w) => sits(s, w)).length;
  const past = t.past.filter((p) => p.season === t.past.at(-1)?.season);
  const laws = list.filter((p) => p.file);
  const rest = list.filter((p) => !p.file);
  const card = (p: (typeof list)[number]): React.ReactNode => (
    <button key={p.id} type="button" aria-pressed={picks.includes(p.id)} className={cx(picks.includes(p.id) && 'on')} disabled={left === 0 && !picks.includes(p.id)} onClick={() => tap(p.id)}>
      <b>{p.name}</b><span>{inline(whyNow(p, s))}</span><small>{p.file ? `${FILE_NAME[p.file]}. ${heatWord(t.files[p.file])}.` : p.how}</small>
    </button>
  );
  const left = PRIORITY.picks - picks.length;
  const tap = (id: string): void => setPicks(picks.includes(id) ? picks.filter((p) => p !== id) : picks.length < PRIORITY.picks ? [...picks, id] : picks);
  return (
    <main className="room page oncall agenda">
      <p className="setting">{seasonName(t.season)}. {dateOf(s.week)} to {dateOf(t.season.end, 4)}</p>
      <h1>What’s it for?<span>{sitting === 0 ? 'The House doesn’t sit at all. You’ve got the summer and a plane.' : `The House sits ${plural(sitting, 'week')}.`} You can say yes to <T t="priorities">three things</T>.</span></h1>
      {past.length > 0 && <ul className="lastseason">{past.map((p) => <li key={p.id} className={p.done ? 'kept' : 'broken'}>{p.done ? 'Done:' : 'Not done:'} {content.term.priorities.find((q) => q.id === p.id)?.name}</li>)}</ul>}
      {laws.length > 0 && <section><h2>Get a law through the House on</h2><div className="picks">{laws.map(card)}</div></section>}
      <section><h2>{laws.length > 0 ? 'Or, without a bill' : 'This summer'}</h2><div className="picks">{rest.map(card)}</div></section>
      <div className="stick"><button type="button" className="main" disabled={left > 0} onClick={() => act({ type: 'agenda', picks })}>{left > 0 ? `Pick ${left} more` : 'That’s what it’s for'}{left === 0 && <small>Everything else waits, and says so</small>}</button></div>
    </main>
  );
}
