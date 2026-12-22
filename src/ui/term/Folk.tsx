import { useState } from 'react';
import { relation, relationWord, weightNow } from '../../engine/memory/memory';
import { recordOf, ROLE_NAME, TOPICS } from '../../engine/people/advisors';
import { PORTFOLIOS, holds, rival } from '../../engine/people/cabinet';
import { factionMood, factionReasons, FACTIONS, moodWord } from '../../engine/people/factions';
import { inParty, member, partyOf } from '../../engine/people/roster';
import type { AdvisorRole, GameState, Id } from '../../engine/types';
import { premiers } from '../../content/term/people';
import { content } from '../../game';
import { cx, nameOf, plural, roleOf } from '../parts/bits';
import { MenuButton } from '../parts/MenuButton';
import { useGame, useUi } from '../store';

const ROLES: AdvisorRole[] = ['chief', 'policy', 'comms', 'clerk'];

export function Folk() {
  const s = useGame();
  const open = useUi((u) => u.open);
  const t = s.term;
  if (!t) return null;
  const caucus = inParty(s, content, 'LPC').filter((m) => m.id !== 'pm' && m.id !== 'speaker' && !holds(s, m.id));
  // Everyone you know by name, and any backbencher with something on their mind.
  const minds = new Set(s.memories.filter((m) => !m.hidden && Math.abs(weightNow(m, s.week)) >= 2).map((m) => m.who));
  const yours = caucus.filter((m) => content.people[m.id] || minds.has(m.id)).sort((a, b) => relation(s, a.id, content) - relation(s, b.id, content)).slice(0, 16);
  const seen = new Set<Id>([...ROLES.map((r) => content.term.advisors[r].who(s)), ...premiers, ...inParty(s, content, 'LPC').map((m) => m.id), 'pm', 'speaker', 'child', 'guard', 'class']);
  const others = Object.values(content.people).filter((p) => !seen.has(p.id) && !gone(s, p.id));
  const after = rival(s, content);
  const plot = Number(s.flags.plot ?? 0);
  return (
    <main className="page chamber">
      <header><h1>People<span>They all keep track.</span></h1><MenuButton /></header>
      <section className="folk">
        <h2>Who you ask</h2>
        {ROLES.map((r) => { const id = content.term.advisors[r].who(s); return <Who key={r} s={s} id={id} sub={`Thinks about ${ROLE_NAME[r]}. ${trackRecord(s, id)}`} />; })}
      </section>
      <section className="folk">
        <h2>Cabinet</h2>
        {PORTFOLIOS.map((p) => { const id = t.cabinet[p.id]; return id ? <Who key={p.id} s={s} id={id} sub={p.name} /> : <button key={p.id} type="button" onClick={() => open({ kind: 'shuffle' })}><span><b>Nobody</b><small>{p.name}</small></span><span className="mood cold">Fill it</span></button>; })}
        <button type="button" className="main wide" onClick={() => open({ kind: 'shuffle' })}>Shuffle the cabinet</button>
      </section>
      <section>
        <h2>The three tables</h2>
        {FACTIONS.map((f) => <Table key={f.id} s={s} f={f} />)}
      </section>
      {after && plot >= 3 && <section><h2>The other campaign</h2><button type="button" className="warn tap" onClick={() => open({ kind: 'person', id: after.id })}><b>{after.name}</b><span>{plot >= 6 ? 'Has names on a page. Somebody’s seen the page.' : plot >= 4.5 ? 'Has been having people over. Your people.' : 'Isn’t running for anything, and has said so in several cities.'}</span></button></section>}
      <section className="folk"><h2>Your MPs, unhappiest first</h2>{yours.map((m) => <Who key={m.id} s={s} id={m.id} sub={`${m.riding}${content.people[m.id] ? '' : `. ${m.about}`}`} />)}</section>
      <section className="folk"><h2>The premiers</h2>{premiers.map((id) => <Who key={id} s={s} id={id} sub={roleOf(id)} />)}</section>
      <section className="folk"><h2>Everyone else</h2>{others.map((p) => <Who key={p.id} s={s} id={p.id} sub={partyLine(s, p.id) ?? roleOf(p.id)} />)}</section>
    </main>
  );
}

function Who({ s, id, sub }: { s: GameState; id: Id; sub: string }) {
  const open = useUi((u) => u.open);
  const v = relation(s, id, content);
  return <button type="button" onClick={() => open({ kind: 'person', id })}><span><b>{nameOf(id)}</b><small>{sub}</small></span><span className={cx('mood', v >= 4 && 'warm', v < -5 && 'cold')}>{relationWord(v)}</span></button>;
}

function Table({ s, f }: { s: GameState; f: (typeof FACTIONS)[number] }) {
  const [open, setOpen] = useState(false);
  const v = factionMood(s, content, f.id);
  const size = inParty(s, content, 'LPC').filter((m) => m.faction === f.id).length;
  const why = factionReasons(s, content, f.id).sort((a, b) => Math.abs(b.by) - Math.abs(a.by));
  return (
    <div className={cx('ask', open && 'on')}>
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}><b>{f.name}</b><small>{plural(size, 'MP')}. {f.who}</small><span className={cx('cost', v < -0.6 && 'cold')}>{moodWord(v)}</span></button>
      {open && <div className="more"><ul className="why">{why.map((r) => <li key={r.why} className={r.by > 0 ? 'yea' : 'nay'}><b>{r.by > 0 ? 'Likes' : 'Minds'}</b><span>{r.why}</span></li>)}</ul></div>}
    </div>
  );
}

export function trackRecord(s: GameState, id: Id): string {
  const r = recordOf(s, id);
  if (r.length === 0) return 'Hasn’t been right or wrong about anything yet.';
  const of = r.reduce((n, q) => n + q.of, 0);
  return `Right ${r.reduce((n, q) => n + q.right, 0)} times out of ${of}.`;
}
export const topicRecord = (s: GameState, id: Id): string[] => recordOf(s, id).map((q) => `${q.right} of ${q.of} about ${TOPICS[q.topic]}`);

const gone = (s: GameState, id: Id): boolean => (id === 'bernie' && s.flags.bernieGone === true) || (id === 'anjali' && s.flags.anjaliGone === true) || (id === 'pat' && s.flags.bernieGone !== true) || (id === 'rowan' && s.flags.anjaliGone !== true);
export function partyLine(s: GameState, id: Id): string | null {
  const m = member(s, content, id);
  const p = m && partyOf(s, m);
  return m && m.party === 'LPC' && p && p !== 'LPC' ? (p === 'IND' ? 'Left your side. Sits alone now' : p === 'VAC' ? 'Gone from the House' : 'Crossed the floor') : null;
}
