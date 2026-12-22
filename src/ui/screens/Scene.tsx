import { textOf } from '../../engine/core/effects';
import { whoOf } from '../../engine/storylines/week';
import type { Id, Mark } from '../../engine/types';
import { content } from '../../game';
import { Choices } from '../parts/Choices';
import { dueIn, firstName, nameOf, Prose, quoted } from '../parts/bits';
import { Recall, Speaker } from '../parts/Speaker';
import { useGame, useUi } from '../store';

/** A meeting that needs an answer from you before it can end. */
export function Meeting({ id }: { id: Id }) {
  const s = useGame();
  const act = useUi((u) => u.act);
  const a = content.asks.find((x) => x.id === id);
  if (!a?.choices) return null;
  return (
    <main className="room page oncall">
      <h1>{textOf(a.label, s)}</h1>
      <Speaker who={whoOf(a, s)} />
      <div className="told"><Prose>{textOf(a.body, s)}</Prose></div>
      <Recall who={whoOf(a, s)} />
      <Choices list={a.choices} pick={(choice) => act({ type: 'answer', choice })} />
    </main>
  );
}

export function Result() {
  const s = useGame();
  const act = useUi((u) => u.act);
  if (s.scene?.kind !== 'result') return null;
  return (
    <main className="room page oncall after">
      <h1>{s.scene.title}</h1>
      {s.scene.who && nameOf(s.scene.who) !== s.scene.title && <Speaker who={s.scene.who} />}
      <div className="told"><Prose>{s.scene.text}</Prose></div>
      <Marks list={s.scene.marks} week={s.week} />
      <button type="button" className="main" onClick={() => act({ type: 'continue' })}>Go on</button>
    </main>
  );
}

function Marks({ list }: { list: Mark[]; week: number }) {
  const s = useGame();
  if (list.length === 0) return null;
  return (
    <ul className="marks">
      {list.map((m, i) => (
        <li key={i} className={m.kind === 'memory' ? (m.warm ? 'warm' : 'cold') : m.kind}>
          {m.kind === 'memory' && <><b>{firstName(m.who)} will remember</b> “{quoted(m.note)}”</>}
          {m.kind === 'promise' && <><b>You promised {firstName(m.who)}</b> to {m.text} It’s {dueIn(s, m.due)}.</>}
          {m.kind === 'capital' && <><b>{m.by > 0 ? `${m.by} more` : `${-m.by} less`} political capital</b> {m.why}.</>}
        </li>
      ))}
    </ul>
  );
}
