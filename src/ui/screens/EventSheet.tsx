import { textOf } from '../../engine/core/effects';
import { eventById } from '../../engine/storylines/week';
import { advice, recordOf, TOPICS } from '../../engine/people/advisors';
import type { Id } from '../../engine/types';
import { content } from '../../game';
import { Choices } from '../parts/Choices';
import { cx, inline, nameOf, Prose } from '../parts/bits';
import { Recall, Speaker } from '../parts/Speaker';
import { Wave } from '../parts/Wave';
import { useGame, useUi } from '../store';

export function EventSheet({ id }: { id: Id }) {
  const s = useGame();
  const { act, open } = useUi();
  const e = eventById(content, id);
  const who = typeof e.speaker === 'function' ? e.speaker(s) : e.speaker;
  const told = advice(s, content, e);
  const topic = e.counsel?.topic;
  const paper = e.medium === 'memo' || e.medium === 'letter' || e.medium === 'newspaper';
  return (
    <main className="room page oncall">
      <button type="button" className="back" onClick={() => open(null)}>Leave it for now</button>
      {textOf(e.setting, s) !== nameOf(who) && <p className="setting">{textOf(e.setting, s)}</p>}
      <h1>{textOf(e.title, s)}</h1>
      {textOf(e.title, s) !== nameOf(who) && <Speaker who={who} />}
      {e.medium === 'phone' && <Wave />}
      <div className={cx('told', paper && 'sheet', e.medium)}><Prose>{e.medium === 'text' ? textOf(e.body, s).replace(/^“|”$/gm, '') : textOf(e.body, s)}</Prose></div>
      <Recall who={who} />
      {told.length > 0 && <ul className="advice">{told.map((a) => { const r = topic && recordOf(s, a.who).find((q) => q.topic === topic); return <li key={a.who}><b>{nameOf(a.who)}</b> {inline(a.line)}{r && <small>Right {r.right} of {r.of} about {TOPICS[r.topic]}</small>}</li>; })}</ul>}
      <Choices list={e.choices} pick={(choice) => act({ type: 'choose', event: id, choice })} />
    </main>
  );
}
