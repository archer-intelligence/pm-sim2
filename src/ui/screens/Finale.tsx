import { useEffect, useState } from 'react';
import { knownMemories, relation, relationWord, weightNow } from '../../engine/memory/memory';
import { textOf } from '../../engine/core/effects';
import { HOUSE } from '../../engine/config/tuning';
import { GOVERNS } from '../../engine/term/mandate';
import type { GameState, VoteRow } from '../../engine/types';
import { content } from '../../game';
import { cx, firstName, nameOf, Prose, quoted } from '../parts/bits';
import { Window } from '../parts/Window';
import { useGame, useUi } from '../store';

// The doubtful ones are called in this order. Carol is last, because she sits at the end of the row.
const ROLL = ['wes', 'hugh', 'simone', 'brent', 'marc', 'devon', 'lucille', 'grant', 'carol'];
const PACE = 1500;
const calm = (): boolean => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const DOES: Record<VoteRow['vote'], string> = { yea: 'stands up', nay: 'stays seated', absent: 'isn’t there' };

const DID: Record<VoteRow['vote'], string> = { yea: 'voted yes', nay: 'voted no', absent: 'stayed away' };

/** The memory that pulled hardest in the direction they went, in their own words. */
function whyVoted(s: GameState, r: VoteRow): string {
  const yes = r.vote === 'yea';
  const m = s.memories.filter((x) => x.who === r.mp && (yes ? x.weight > 0 : x.weight < 0)).sort((a, b) => Math.abs(weightNow(b, s.week)) - Math.abs(weightNow(a, s.week)))[0];
  if (s.flags[`home.${r.mp}`]) return 'You asked, and there was a reason to be somewhere else.';
  if (m && Math.abs(weightNow(m, s.week)) >= 1) return `“${quoted(m.note)}”`;
  const mp = content.mps.find((x) => x.id === r.mp);
  return mp ? textOf(mp.reason, s) : '';
}

export function Vote() {
  const s = useGame();
  const act = useUi((u) => u.act);
  const v = s.vote;
  const [seen, setSeen] = useState(() => (calm() ? ROLL.length + 1 : 0));
  const done = seen > ROLL.length;
  useEffect(() => {
    if (done) return;
    const t = setTimeout(() => setSeen(seen + 1), seen === ROLL.length ? PACE * 1.6 : PACE);
    return () => clearTimeout(t);
  }, [seen, done]);
  if (!v) return null;
  const rows = ROLL.flatMap((id) => v.rows.filter((r) => r.mp === id));
  const count = (list: VoteRow[], k: VoteRow['vote']): number => list.filter((r) => r.vote === k).length;
  const shown = rows.slice(0, seen);
  const yeas = v.yeas - count(rows, 'yea') + count(shown, 'yea');
  const nays = v.nays - count(rows, 'nay') + count(shown, 'nay');
  return (
    <main className="room page count" onClick={() => !done && setSeen(seen + 1)}>
      <p className="setting">Thursday, March 25, 6:42 p.m. The bells have stopped</p>
      <h1>{done ? (v.tie ? 'It’s a tie' : v.passed ? 'The motion is carried' : 'The motion is defeated') : 'Those in favour will please rise'}</h1>
      <div className="tally"><div><b>{yeas}</b>yea</div><div><b>{nays}</b>nay</div></div>
      {!done && seen === 0 && <p>Row by row, they stand and are named. Most of it goes the way everyone knew it would. Then the Clerk gets to the ones on Odile’s sheet.</p>}
      <ul className="roll">{shown.map((r) => <li key={r.mp} className={r.vote}><b>{nameOf(r.mp)}</b> {DOES[r.vote]}</li>)}</ul>
      {!done && <p className="quiet">Tap to hurry the Clerk.</p>}
      {done && (
        <>
          <p>{v.tie ? 'The Speaker gets to vote after all, and does what Speakers do. They vote to leave things as they are. The bill is dead.' : v.passed ? (v.yeas - v.nays <= 4 ? 'For a second nobody on your side is sure they heard it right.' : 'The noise starts on your side and keeps going.') : 'The noise starts on the other side of the room.'}{v.ndp && ' The seven New Democrats kept their end of it.'}{v.absent > (v.ndp && s.flags.ndp === 'abstain' ? HOUSE.ndp : 0) + count(rows, 'absent') && ' There are empty seats behind you that weren’t on anyone’s sheet.'}</p>
          <button type="button" className="main" onClick={() => act({ type: 'afterVote' })}>{v.passed ? 'Go and find Solange' : 'Stay in your seat a moment'}</button>
        </>
      )}
    </main>
  );
}

export function Fallen() {
  const act = useUi((u) => u.act);
  const s = useGame();
  const chief = firstName(content.term.advisors.chief.who(s));
  return (
    <main className="room page oncall">
      <p className="setting">Your office, 8:15 p.m.</p>
      <h1>You’ve lost the House</h1>
      <div className="told"><Prose>{`“There are two doors, Prime Minister,” says Hollis. They’ve brought the chart. They don’t unroll it.\n\n${chief}’s by the window. “I can have a plane ready by six. Or I can have a statement ready by nine. I’ve written both.”`}</Prose></div>
      <div className="say">
        <button type="button" onClick={() => act({ type: 'fallen', choice: 'election' })}><b>Go to Rideau Hall and ask for an election</b><span>Let the country settle it. {s.term ? 'You didn’t pick the day, and everyone will know it.' : 'You’re behind, and nobody has knocked on a door yet.'}</span></button>
        <button type="button" onClick={() => act({ type: 'fallen', choice: 'resign' })}><b>Resign, and let someone else try</b><span>You go. The government might not have to.</span></button>
      </div>
    </main>
  );
}

export function Ending() {
  const s = useGame();
  const { quit, open, act } = useUi();
  const goesOn = GOVERNS.includes(s.ending ?? '');
  const [stop, setStop] = useState(!goesOn);
  const e = content.endings[s.ending ?? ''];
  if (!e) return null;
  const core = Object.values(content.people).filter((p) => p.core);
  const secrets = s.memories.filter((m) => m.hidden && m.week >= 1).sort((a, b) => a.weight - b.weight).slice(0, 4);
  return (
    <main className="room ending">
      <Window week={10} />
      <div className="page desk">
        <h1>{e.title}</h1>
        <div className="told"><Prose>{textOf(e.text, s)}</Prose></div>
        {s.vote && <p className="quiet">Final vote: {s.vote.yeas} to {s.vote.nays}.</p>}
        {s.vote && <section><h2>What it came down to</h2><ul className="why">{s.vote.rows.map((r) => <li key={r.mp} className={r.vote}><b>{nameOf(r.mp)} {DID[r.vote]}</b><span>{whyVoted(s, r)}</span></li>)}</ul></section>}
        {!stop && (
          <>
            <p className="lead">It’s one vote. The next election’s in October 2029, and until then the country is yours to run, if they let you.</p>
            <button type="button" className="main" onClick={() => act({ type: 'govern' })}>Keep governing<small>Everyone keeps what they remember</small></button>
            <button type="button" className="plain" onClick={() => setStop(true)}>Leave it here, and see how it’s remembered</button>
          </>
        )}
        {stop && <>
        <section><h2>What lasted</h2><ul className="lasted">{content.legacy(s).map((l) => <li key={l}>{l}</li>)}</ul></section>
        <section className="folk epilogue">
          <h2>What they remember</h2>
          {core.map((p) => (
            <article key={p.id}><h3>{p.name}</h3><small className={cx(relation(s, p.id, content) < -5 && 'cold')}>{relationWord(relation(s, p.id, content))}</small><Prose>{content.epilogue[p.id]?.(s) ?? ''}</Prose>
              {knownMemories(s, p.id)[0] && <button type="button" className="term" onClick={() => open({ kind: 'person', id: p.id })}>Everything {firstName(p.id)} remembers</button>}</article>
          ))}
        </section>
        {secrets.length > 0 && <section><h2>What they never told you</h2><ul className="memories">{secrets.map((m) => <li key={m.id} className="cold"><q>{quoted(m.note)}</q><small>{nameOf(m.who)}, week {m.week}</small></li>)}</ul></section>}
        <section><h2>What you couldn’t see</h2><p>On the last day, the country really stood at {s.support.toFixed(1)}% for you. {s.support < 34.5 ? 'That’s why the quiet ones in the back row were nervous.' : 'That was enough to keep the quiet ones in the back row quiet.'}</p></section>
        {goesOn && <button type="button" className="plain" onClick={() => act({ type: 'govern' })}>Keep governing after all</button>}
        <button type="button" className="main" onClick={quit}>Back to January</button>
        </>}
      </div>
    </main>
  );
}
