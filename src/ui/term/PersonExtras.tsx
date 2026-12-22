import { relation } from '../../engine/memory/memory';
import { verdictsOf } from '../../engine/people/advisors';
import { FACTIONS } from '../../engine/people/factions';
import { member, partyOf } from '../../engine/people/roster';
import type { GameState, Id } from '../../engine/types';
import { content } from '../../game';
import { byPoints, dateOf, firstName, quoted } from '../parts/bits';
import { partyLine, topicRecord } from './Folk';

/** What you know about someone after the first winter: their seat, their table, their record, and what scares them. */
export function PersonExtras({ s, id }: { s: GameState; id: Id }) {
  const m = member(s, content, id);
  const f = m && FACTIONS.find((q) => q.id === m.faction);
  const mine = m && partyOf(s, m) === 'LPC';
  const said = verdictsOf(s, id).slice(-4).reverse();
  const record = topicRecord(s, id);
  const inner = content.term.fears[id];
  const v = relation(s, id, content);
  return (
    <>
      {partyLine(s, id) && <p className="warn">{partyLine(s, id)}.</p>}
      {m && mine && <p>{m.margin < 3 ? `Won ${m.riding} ${byPoints(m.margin)}, and hasn’t slept properly since.` : m.margin < 8 ? `Won ${m.riding} ${byPoints(m.margin)}. Reads polls.` : `Won ${m.riding} ${byPoints(m.margin)}.`} {f ? `Eats with ${f.name.replace('The ', 'the ')}.` : 'Doesn’t belong to any of the three tables.'} {m.loyalty > 0.7 ? 'Votes with you unless there’s a reason not to.' : m.loyalty < 0.45 ? 'Votes with you when there’s a reason to.' : ''}</p>}
      {inner && v >= 2 && <p><b>Afraid of:</b> {inner.fear}</p>}
      {inner && (v >= 6 ? <p><b>Told you once:</b> {inner.secret}</p> : v >= 3 ? <p className="quiet">There’s something {firstName(id)} nearly told you. Not yet.</p> : null)}
      {record.length > 0 && (
        <section>
          <h2>Right {record.join(', ')}</h2>
          <ul className="memories">{said.map((q, i) => <li key={i} className={q.right ? 'warm' : 'cold'}><q>{quoted(q.line)}</q><small>On “{q.event}”, {dateOf(q.week)}. {q.right ? 'It went that way.' : 'It didn’t go that way.'}</small></li>)}</ul>
        </section>
      )}
    </>
  );
}
