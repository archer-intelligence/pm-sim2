import { knownMemories, relation, relationWord, weightNow } from '../../engine/memory/memory';
import type { Id, Person } from '../../engine/types';
import { content } from '../../game';
import { ago, cx, dueIn, firstName, T, quoted } from '../parts/bits';
import { MenuButton } from '../parts/MenuButton';
import { useGame, useUi } from '../store';

const GROUPS: { id: Person['group']; name: string }[] = [{ id: 'staff', name: 'Your office' }, { id: 'ministers', name: 'Cabinet' }, { id: 'caucus', name: 'Your MPs' }, { id: 'outside', name: 'Everyone else' }];
const EXTRAS = ['child', 'guard'];

export function People() {
  const s = useGame();
  const open = useUi((u) => u.open);
  return (
    <main className="page chamber">
      <header><h1>People<span>They all keep track.</span></h1><MenuButton /></header>
      {GROUPS.map((g) => (
        <section key={g.id} className="folk">
          <h2>{g.name}</h2>
          {Object.values(content.people).filter((p) => p.group === g.id && !EXTRAS.includes(p.id)).map((p) => {
            const v = relation(s, p.id, content);
            return (
              <button key={p.id} type="button" onClick={() => open({ kind: 'person', id: p.id })}>
                <span><b>{p.name}</b><small>{p.role}</small></span>
                <span className={cx('mood', v >= 4 && 'warm', v < -5 && 'cold')}>{gone(s.flags, p.id) ?? relationWord(v)}</span>
              </button>
            );
          })}
        </section>
      ))}
    </main>
  );
}

const gone = (f: Record<string, unknown>, id: Id): string | null =>
  id === 'julian' && f.julian === 'fired' ? 'You fired him' : (id === 'farida' && f.faridaGone) || (id === 'anjali' && f.anjaliGone) ? 'Resigned' : f[`out.${id}`] ? 'Left your side' : null;

export function PersonSheet({ id }: { id: Id }) {
  const s = useGame();
  const open = useUi((u) => u.open);
  const p = content.people[id];
  if (!p) return null;
  const list = knownMemories(s, id);
  const vows = s.commitments.filter((c) => c.to === id);
  return (
    <main className="room page oncall">
      <button type="button" className="back" onClick={() => open(null)}>Back</button>
      <h1>{p.name}<span>{p.role}{id === 'odile' && <>. <T t="whip">What’s a whip?</T></>}{id === 'hollis' && <>. <T t="privy">What’s that?</T></>}</span></h1>
      <p>{p.about}</p>
      <p><b>Wants:</b> {p.want}</p>
      <h2>{gone(s.flags, id) ?? relationWord(relation(s, id, content))}</h2>
      {list.length > 0 ? (
        <ul className="memories">{list.map((m) => { const w = weightNow(m, s.week); return <li key={m.id} className={cx(w > 0 ? 'warm' : 'cold', Math.abs(w) < 1 && 'faint')}><q>{quoted(m.note)}</q><small>{cap(ago(s, m.week))}{Math.abs(w) >= 4 ? '. Hasn’t faded.' : Math.abs(w) < 1 ? '. Fading.' : '.'}</small></li>; })}</ul>
      ) : <p className="quiet">{firstName(id)} hasn’t brought anything up. That doesn’t mean there’s nothing.</p>}
      {vows.length > 0 && <><h2>What you promised</h2><ul className="vows">{vows.map((v) => <li key={v.id + v.week} className={v.status}>To {v.text} <small>{v.status === 'open' ? cap(dueIn(s, v.due)) : v.status === 'kept' ? 'Kept' : 'Broken'}</small></li>)}</ul></>}
    </main>
  );
}

const cap = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);
