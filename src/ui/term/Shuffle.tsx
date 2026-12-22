import { useState } from 'react';
import { PEOPLE } from '../../engine/config/term';
import { relation, relationWord } from '../../engine/memory/memory';
import { gaps, holds, hopefuls, PORTFOLIOS, shuffleCost } from '../../engine/people/cabinet';
import { FACTIONS } from '../../engine/people/factions';
import { member } from '../../engine/people/roster';
import type { GameState, Id, Member, Portfolio } from '../../engine/types';
import { content } from '../../game';
import { cx, dateOf, nameOf, plural } from '../parts/bits';
import { useGame, useUi } from '../store';

const REGION = { ATL: 'Atlantic', QC: 'Quebec', ON: 'Ontario', MBSK: 'Prairies', AB: 'Alberta', BC: 'B.C.', NORTH: 'North' } as const;
const able = (v: number): string => (v >= 0.75 ? 'Very able' : v >= 0.58 ? 'Able' : v >= 0.42 ? 'Fine' : 'Out of their depth');
const wants = (v: number): string => (v >= 0.75 ? 'wants your job' : v >= 0.55 ? 'wants more' : 'happy to serve');

/** Twelve chairs. Everyone you move remembers it, and so does everyone who sat by the phone. */
export function Shuffle() {
  const s = useGame();
  const { act, open } = useUi();
  const [to, setTo] = useState<Partial<Record<Portfolio, Id | null>>>({});
  const [chair, setChair] = useState<Portfolio | null>(null);
  const t = s.term;
  if (!t) return null;
  const after = { ...t.cabinet, ...to };
  const cost = shuffleCost(s, to);
  const changed = cost.in.length + cost.out.length + cost.moved.length > 0;
  const wait = PEOPLE.shuffleGap - (s.week - t.lastShuffle);
  const soon = cost.capital > 0 && t.lastShuffle > 0 && wait > 0;
  const poor = cost.capital > s.capital;

  if (chair) {
    const now = after[chair];
    const seat = (id: Id | null): void => {
      const next = { ...to, [chair]: id };
      // Picking someone who already has a job swaps the two chairs.
      const from = id && (Object.entries(after).find(([, v]) => v === id)?.[0] as Portfolio | undefined);
      if (from && from !== chair) next[from] = now ?? null;
      setTo(next);
      setChair(null);
      window.scrollTo(0, 0);
    };
    const inside = PORTFOLIOS.filter((p) => p.id !== chair && after[p.id]).map((p) => ({ m: member(s, content, after[p.id] as Id), job: p.name }));
    const bench = hopefuls(s, content).filter((m) => !Object.values(after).includes(m.id));
    const dropped = Object.values(t.cabinet).filter((id): id is Id => id !== null && !Object.values(after).includes(id)).flatMap((id) => { const m = member(s, content, id); return m ? [m] : []; });
    return (
      <main className="room page oncall">
        <button type="button" className="back" onClick={() => setChair(null)}>Back to the table</button>
        <h1>{PORTFOLIOS.find((p) => p.id === chair)?.name}<span>{now ? `${nameOf(now)} has it now.` : 'Nobody has it.'}</span></h1>
        <section className="folk"><h2>From the back benches</h2>{[...dropped, ...bench].map((m) => <Pick key={m.id} s={s} m={m} pick={() => seat(m.id)} />)}</section>
        <section className="folk"><h2>Swap with someone at the table</h2>{inside.map(({ m, job }) => m && <Pick key={m.id} s={s} m={m} job={job} pick={() => seat(m.id)} />)}</section>
      </main>
    );
  }

  const missing = gaps(s, content, after);
  return (
    <main className="room page oncall">
      <button type="button" className="back" onClick={() => open(null)}>Leave it as it is</button>
      <h1>Twelve chairs<span>{t.lastShuffle > 0 ? `You last did this in the week of ${dateOf(t.lastShuffle)}.` : 'You haven’t moved anybody yet.'} Tap one to change it.</span></h1>
      <div className="folk">
        {PORTFOLIOS.map((p) => { const id = after[p.id]; const m = id ? member(s, content, id) : undefined; return <button key={p.id} type="button" className={cx(id !== t.cabinet[p.id] && 'new')} onClick={() => { setChair(p.id); window.scrollTo(0, 0); }}><span><b>{p.name}</b><small>{m ? `${m.name}. ${able(m.skill)}, ${wants(m.ambition)}` : 'Empty'}</small></span><span className="mood">{id !== t.cabinet[p.id] ? 'New' : id ? relationWord(relation(s, id, content)) : 'Empty'}</span></button>; })}
      </div>
      <section>
        <h2>{missing.length === 0 ? 'Nobody can say they were left out' : 'What people will point out'}</h2>
        <ul className="lasted">{missing.map((g) => <li key={g}>{g}</li>)}</ul>
      </section>
      {changed && (
        <section>
          <h2>Who’ll remember today</h2>
          <ul className="lasted">
            {cost.out.map((id) => <li key={id}><b>{nameOf(id)}</b> is out, and won’t forget it.</li>)}
            {cost.moved.map((id) => <li key={id}><b>{nameOf(id)}</b> moves to {PORTFOLIOS.find((p) => after[p.id] === id)?.name}.</li>)}
            {cost.in.map((id) => <li key={id}><b>{nameOf(id)}</b> comes in, to {PORTFOLIOS.find((p) => after[p.id] === id)?.name}.</li>)}
          </ul>
        </section>
      )}
      <div className="stick"><button type="button" className="main" disabled={!changed || soon || poor} onClick={() => act({ type: 'shuffle', to })}>{!changed ? 'Nothing’s changed yet' : 'Make the calls'}{changed && <small>{soon ? `Too soon. Give this lot ${plural(wait, 'more week')}.` : poor ? `Needs ${cost.capital} political capital. You have ${s.capital}.` : cost.capital > 0 ? `Costs ${cost.capital} of your ${s.capital} political capital` : 'Filling an empty chair is free'}</small>}</button></div>
    </main>
  );
}

function Pick({ s, m, job, pick }: { s: GameState; m: Member; job?: string; pick: () => void }) {
  const f = FACTIONS.find((q) => q.id === m.faction);
  const was = holds(s, m.id);
  return <button type="button" onClick={pick}><span><b>{m.name}</b><small>{job ? `${job}. ` : was ? 'You’re moving them out. ' : ''}{able(m.skill)}, {wants(m.ambition)}. {REGION[m.region]}{m.french && ', French'}{f && `, ${f.name.replace('The ', '')}`}</small></span><span className="mood">{relationWord(relation(s, m.id, content))}</span></button>;
}
