import { useState } from 'react';
import { canProrogue } from '../../engine/core/step-term';
import { COST, TERM } from '../../engine/config/term';
import { canDraft, live } from '../../engine/parliament/bills';
import { confidenceCount } from '../../engine/parliament/division';
import { canPact } from '../../engine/parliament/parties';
import { inParty } from '../../engine/people/roster';
import { nextSupply, supplyWeek } from '../../engine/term/season';
import type { Bill, Command, GameState } from '../../engine/types';
import { content } from '../../game';
import { cx, dateOf, nameOf, plural, T } from '../parts/bits';
import { Chamber, PartyKey, The } from '../parts/Chamber';
import { MenuButton } from '../parts/MenuButton';
import { useGame, useUi } from '../store';
import { first, Hours, passed, stageLine, Track } from './bill-parts';

const STANCE = { yes: 'With you', abstain: 'Would sit it out', no: 'Against you' } as const;
const SUPPLY = ['March 26', 'June 23', 'December 10'];

export function OrderPaper() {
  const s = useGame();
  const open = useUi((u) => u.open);
  const t = s.term;
  if (!t) return null;
  const mine = inParty(s, content, 'LPC').length;
  const over = mine - TERM.majority;
  const bills = t.bills.filter(live);
  const done = t.bills.filter((b) => !live(b)).reverse();
  return (
    <main className="page chamber">
      <header><h1>The House<span>{over >= 0 ? `${mine} seats. ${over === 0 ? 'Exactly a majority.' : `A majority by ${over}.`}` : <>{mine} seats, {-over} short of half. <T t="minority">A minority</T>.</>}</span></h1><MenuButton /></header>
      <Chamber s={s} />
      <PartyKey s={s} />

      <section>
        <h2>The Order Paper</h2>
        <Hours s={s} />
        {bills.length === 0 && <p className="quiet">There’s nothing of yours on it.</p>}
        {bills.map((b) => <BillRow key={b.id} s={s} b={b} />)}
        <button type="button" className="main wide" disabled={!canDraft(s)} onClick={() => open({ kind: 'draft' })}>Write a bill{!canDraft(s) && <small>The drafters have two already. That’s all of them.</small>}</button>
      </section>

      <Standing s={s} />

      {done.length > 0 && <section><details><summary>{plural(done.filter(passed).length, 'bill')} passed, {done.filter((b) => !passed(b)).length} dead</summary>{done.map((b) => <BillRow key={b.id} s={s} b={b} />)}</details></section>}
      <WaysOut s={s} />
    </main>
  );
}

function BillRow({ s, b }: { s: GameState; b: Bill }) {
  const open = useUi((u) => u.open);
  return (
    <button type="button" className={cx('billrow', (b.moment || b.stage === 'ready2' || b.stage === 'ready3') && 'ready')} onClick={() => open({ kind: 'bill', id: b.id })}>
      <b>{b.title}</b><small>{b.number}{first(s, b) && ', a priority'}{b.confidence && ', confidence'}</small>
      {b.stage !== 'dead' && <Track b={b} />}
      <span>{stageLine(s, b)}</span>
    </button>
  );
}

/** Who would keep you in office if the money vote were today, and why. */
function Standing({ s }: { s: GameState }) {
  const act = useUi((u) => u.act);
  const w = confidenceCount(s, content);
  const next = nextSupply(s.week);
  const day = SUPPLY.find((d) => dateOf(next).split(' ')[0] === d.split(' ')[0]) ?? dateOf(next);
  return (
    <section className="standing">
      <h2>{w.holds ? 'You’d win a confidence vote today' : 'You’d lose a confidence vote today'}, {w.yeas} to {w.nays}</h2>
      <p>The next <T t="supply">money vote</T> is {supplyWeek(s.week) ? 'this week' : `due by ${day}`}.</p>
      <ul>
        {w.parties.filter((p) => p.seats > 0).map((p) => {
          const pact = s.term?.pacts.find((q) => q.party === p.party && q.until >= s.week);
          return (
            <li key={p.party}><i className={`k p ${p.party}`} /><div><b>{The(p.party)}, {p.seats}. {STANCE[p.stance]}.</b><span>{pact ? `You have a deal until ${dateOf(pact.until)}.` : p.why} {nameOf(content.term.voices[p.party])} speaks for them.</span>
              {canPact(s, content, p.party) && <button type="button" className="plain" onClick={() => act({ type: 'pact', party: p.party })}>Offer them a deal<small>Costs {COST.pact} political capital, and a law they want</small></button>}</div></li>
          );
        })}
      </ul>
      {(s.term?.pacts.length ?? 0) === 0 && <p className="quiet"><T t="deal">What’s a deal worth?</T></p>}
    </section>
  );
}

function WaysOut({ s }: { s: GameState }) {
  const act = useUi((u) => u.act);
  const [sure, setSure] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const row = (id: string, c: Command, label: string, hint: string, ok: boolean, why: string): React.ReactNode => (
    <button type="button" className="plain" disabled={!ok} onClick={() => (sure === id ? act(c) : setSure(id))}>{sure === id ? 'Yes. Do it.' : label}<small>{ok ? hint : why}</small></button>
  );
  return (
    <section className="ways">
      <button type="button" className="term" aria-expanded={open} onClick={() => setOpen(!open)}>Rideau Hall is six minutes away</button>
      {open && (
        <div>
          {row('prorogue', { type: 'prorogue' }, 'Prorogue Parliament', `Kills every bill you haven’t passed. Costs ${COST.prorogue} political capital and a good deal of trust.`, canProrogue(s), s.capital < COST.prorogue ? `Needs ${COST.prorogue} political capital.` : 'It’s too soon to ask again, or too close to the election.')}
          {row('dissolve', { type: 'dissolve' }, 'Call an election', 'The country decides, now. Going early costs you a little: people will want to know why.', s.week >= (s.term?.began ?? 0) + 4, 'You’ve only just got through the last one.')}
          {row('leave', { type: 'leave' }, 'Resign', 'You choose the day. Hardly anyone does.', true, '')}
          <p className="quiet"><T t="prorogue">What’s proroguing?</T></p>
        </div>
      )}
    </section>
  );
}
