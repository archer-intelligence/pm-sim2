import type { Id } from '../../engine/types';
import { knownMemories, relation, relationWord } from '../../engine/memory/memory';
import { content } from '../../game';
import { useGame } from '../store';
import { ago, firstName, nameOf, roleOf, quoted } from './bits';

export function Speaker({ who }: { who: Id }) {
  return <p className="speaker"><b>{nameOf(who)}</b> <span>{roleOf(who)}</span></p>;
}

/** What this person is carrying into the room, if you'd know about it. */
export function Recall({ who }: { who: Id }) {
  const s = useGame();
  const m = knownMemories(s, who)[0];
  if (!m) return null;
  return <p className="recall"><b>{relationWord(relation(s, who, content))}. {firstName(who)} remembers {ago(s, m.week)}:</b> “{quoted(m.note)}”</p>;
}
