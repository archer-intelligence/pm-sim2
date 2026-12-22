import { textOf } from '../../engine/core/effects';
import { knownMemories, relation, relationWord } from '../../engine/memory/memory';
import { PASSED } from '../../engine/parliament/bills';
import { measureOf } from '../../engine/parliament/division';
import { content } from '../../game';
import { cx, firstName, monthYear, nameOf, plural, Prose, quoted } from '../parts/bits';
import { SeatBar } from '../parts/Chamber';
import { Window } from '../parts/Window';
import { useGame, useUi } from '../store';
import { trackRecord } from './Folk';

/** How a mandate is remembered: what you changed, who minded, and who was right all along. */
export function TermEnding() {
  const s = useGame();
  const { quit, open } = useUi();
  const e = content.endings[s.ending ?? ''];
  const t = s.term;
  if (!e || !t) return null;
  const laws = t.bills.filter((b) => PASSED.includes(b.stage));
  const kept = s.commitments.filter((p) => p.status === 'kept').length;
  const broken = s.commitments.filter((p) => p.status === 'broken').length;
  const people = Object.keys(content.term.epilogue).flatMap((id) => { const text = content.term.epilogue[id]?.(s); return content.people[id] && text ? [{ id, text }] : []; });
  const secrets = s.memories.filter((m) => m.hidden && m.week >= 1).sort((a, b) => a.weight - b.weight).filter((m, i, all) => all.findIndex((q) => q.note === m.note) === i).slice(0, 5);
  const advisors = (['chief', 'policy', 'comms', 'clerk'] as const).map((r) => content.term.advisors[r].who(s));
  return (
    <main className="room ending">
      <Window week={s.week} />
      <div className="page desk">
        <h1>{e.title}</h1>
        <div className="told"><Prose>{textOf(e.text, s)}</Prose></div>
        {t.results && <SeatBar seats={t.results.seats} />}
        <p className="quiet">{monthYear(t.began)} to {monthYear(s.week)}. {plural(laws.length, 'law')}. {plural(kept, 'promise')} kept, {broken} broken.</p>

        <section><h2>What lasted</h2><ul className="lasted">{content.term.legacy(s).map((l) => <li key={l}>{l}</li>)}</ul></section>
        {laws.length > 0 && <section><details><summary>Every law you passed</summary><ul className="past">{laws.map((b) => <li key={b.id}><b>{b.title}</b><small>{b.measures.map((m) => `${measureOf(content, m).name}${b.soft.includes(m) ? ', watered down' : ''}`).join('. ')}.</small></li>)}</ul></details></section>}

        <section className="folk epilogue">
          <h2>What they remember</h2>
          {people.map((p) => (
            <article key={p.id}><h3>{nameOf(p.id)}</h3><small className={cx(relation(s, p.id, content) < -5 && 'cold')}>{relationWord(relation(s, p.id, content))}</small><Prose>{p.text}</Prose>
              {knownMemories(s, p.id)[0] && <button type="button" className="term" onClick={() => open({ kind: 'person', id: p.id })}>Everything {firstName(p.id)} remembers</button>}</article>
          ))}
        </section>
        {secrets.length > 0 && <section><h2>What they never told you</h2><ul className="memories">{secrets.map((m) => <li key={m.id} className="cold"><q>{quoted(m.note)}</q><small>{nameOf(m.who)}, {monthYear(Math.max(1, m.week))}</small></li>)}</ul></section>}
        <section><h2>Who was worth listening to</h2><ul className="lasted">{advisors.map((id) => <li key={id}><b>{nameOf(id)}.</b> {trackRecord(s, id)}</li>)}</ul></section>
        <section><h2>What you couldn’t see</h2><p>On the last day, the country really stood at {s.support.toFixed(1)}% for you.</p></section>
        <button type="button" className="main" onClick={quit}>Start again</button>
      </div>
    </main>
  );
}
