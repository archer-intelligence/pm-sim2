import { textOf } from '../../engine/core/effects';
import { eventById } from '../../engine/storylines/week';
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
      {e.advice && e.advice.length > 0 && <ul className="advice">{e.advice.map((a) => <li key={a.who}><b>{nameOf(a.who)}</b> {inline(a.line)}</li>)}</ul>}
      <Choices list={e.choices} pick={(choice) => act({ type: 'choose', event: id, choice })} />
    </main>
  );
}
