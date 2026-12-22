import { useState } from 'react';
import { canSend } from '../../engine/core/step-term';
import { textOf } from '../../engine/core/effects';
import { frontPage } from '../../engine/media/press';
import { relation, relationWord } from '../../engine/memory/memory';
import { ready } from '../../engine/parliament/bills';
import { confidenceCount, sheetFor } from '../../engine/parliament/division';
import { portfolioFor, portfolioName, holds } from '../../engine/people/cabinet';
import { eventById, hasQp, nextSlots, openAsks, WEDNESDAY, whoOf } from '../../engine/storylines/week';
import { nextSupply, seasonName, sits, supplyWeek, writWeek } from '../../engine/term/season';
import type { Ask, Bill, GameState } from '../../engine/types';
import { content } from '../../game';
import { cx, dateOf, dayOf, firstName, inline, nameOf, plural, roleOf, T } from '../parts/bits';
import { MenuButton } from '../parts/MenuButton';
import { Window } from '../parts/Window';
import { Item, ordinal, QpRow } from '../screens/Today';
import { useGame, useUi } from '../store';

/** Monday morning, once you're governing for real. */
export function Desk() {
  const s = useGame();
  const { act, go } = useUi();
  const [open, setOpen] = useState<string | null>(null);
  const [warned, setWarned] = useState(false);
  const t = s.term;
  if (!t) return null;
  const free = s.slots.filter((x) => x === '').length;
  const asks = openAsks(s, content);
  const waiting = ready(s);
  const paper = frontPage(s, content).lead;
  const away = nextSupply(s.week) - s.week;
  const count = confidenceCount(s, content);
  const loose = [s.inbox.length > 0 && `${plural(s.inbox.length, 'thing')} unanswered`, waiting.length > 0 && `${plural(waiting.length, 'bill')} waiting on you`, free > 0 && `${plural(free, 'day')} still open`].filter(Boolean).join(', ');
  const toElection = writWeek - s.week;

  return (
    <>
      <Window week={s.week} />
      <main className="page desk">
        <header>
          <h1>Monday, {dateOf(s.week)}<span>{seasonName(t.season)}. {sits(s, s.week) ? 'The House is sitting.' : s.week < t.recessUntil ? 'Parliament’s prorogued.' : 'The House is on a break.'}{toElection <= 26 && ` ${plural(toElection, 'week')} until the campaign.`}</span></h1>
          <MenuButton />
        </header>

        {t.montage && <Montage s={s} from={t.montage.from} to={t.montage.to} lines={t.montage.lines} />}
        {s.inbox.map((id) => <Item key={id} s={s} e={eventById(content, id)} />)}
        {waiting.map((b) => <BillCard key={b.id} s={s} b={b} />)}

        {away <= 2 && (!count.holds || t.hung) && (
          <button type="button" className={cx('warn', 'tap')} onClick={() => go('house')}>
            <b>{supplyWeek(s.week) ? 'The money vote is Thursday' : `The money vote is ${away === 1 ? 'next week' : 'in two weeks'}`}</b>
            <span>{count.holds ? `As things stand you’d win it, ${count.yeas} to ${count.nays}.` : `As things stand you’d lose it, ${count.yeas} to ${count.nays}, and the government with it.`} See who’s where.</span>
          </button>
        )}

        {!s.inbox.some((id) => eventById(content, id).medium === 'newspaper') && <button type="button" className="paper" onClick={() => go('country')}><small>{content.outlets[paper.outlet]}</small><strong>{paper.text}</strong><span>{paper.deck}</span></button>}

        <Three s={s} />

        <section>
          <h2>{free === 0 ? 'Your week is full' : `Your week: ${plural(free, 'day')} open`}</h2>
          <div className="days">
            {s.slots.map((v, i) => <div key={i} className={v ? 'full' : 'open'}><b>{dayOf(i).slice(0, 3)}</b><span>{v || (hasQp(s) && i === WEDNESDAY ? 'Question Period?' : 'Open')}</span></div>)}
          </div>
        </section>

        <section className="asks">
          <h2>{new Set(asks.map((a) => whoOf(a, s))).size + (hasQp(s) ? 1 : 0)} people want some of it</h2>
          {hasQp(s) && <QpRow s={s} open={open === 'qp'} toggle={() => setOpen(open === 'qp' ? null : 'qp')} />}
          {asks.map((a) => <Row key={a.id} s={s} a={a} open={open === a.id} toggle={() => setOpen(open === a.id ? null : a.id)} />)}
        </section>

        <button type="button" className="main" onClick={() => (loose && !warned ? setWarned(true) : act({ type: 'endWeek' }))}>
          {warned && loose ? 'End it anyway' : 'End the week'}
          {warned && loose && <small>{loose}</small>}
        </button>
      </main>
    </>
  );
}

function Montage({ s, from, to, lines }: { s: GameState; from: number; to: number; lines: string[] }) {
  const n = to - from + 1;
  const news = s.headlines.filter((h) => h.week >= from && h.week <= to && h.weight >= 40).sort((a, b) => b.weight - a.weight).slice(0, 2);
  return (
    <section className="montage" aria-label="What went by">
      <h2>{n === 1 ? 'A quiet week went by' : `${NUMBER[n] ?? n} quiet weeks went by`}</h2>
      <ul>{lines.map((l) => <li key={l}>{inline(l)}</li>)}{news.map((h) => <li key={h.text}><em>{content.outlets[h.outlet]}:</em> {h.text}.</li>)}</ul>
    </section>
  );
}
const NUMBER = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven'];

function BillCard({ s, b }: { s: GameState; b: Bill }) {
  const open = useUi((u) => u.open);
  const go = (): void => open({ kind: 'bill', id: b.id });
  if (b.moment) return <button type="button" className="memo order" onClick={go}><small>{b.moment === 'senate' ? 'A message from the Senate' : 'From committee'}</small><strong>{b.title}</strong><span>{b.moment === 'senate' ? 'They’ve changed it, and sent it back.' : 'They want to change it before it goes any further.'}</span></button>;
  const w = sheetFor(s, content, b);
  const sure = w.solid + w.yes;
  return <button type="button" className="memo order" onClick={go}><small>Order Paper, {b.number}</small><strong>{b.title}</strong><span>Ready for its {b.stage === 'ready2' ? 'second' : 'third'} reading vote, whenever you say. {nameOf(t0(s)) || 'Nobody'} counts {sure} for sure. You need {w.need}.</span></button>;
}
const t0 = (s: GameState): string | null => s.term?.cabinet.whip ?? null;

function Three({ s }: { s: GameState }) {
  const act = useUi((u) => u.act);
  const [open, setOpen] = useState<string | null>(null);
  const t = s.term;
  if (!t || t.agenda.length === 0) return null;
  const left = t.season.end - s.week + 1;
  return (
    <section className="three">
      <h2><T t="priorities">What this season’s for</T>, with {plural(left, 'week')} left</h2>
      {t.agenda.map((id) => {
        const p = content.term.priorities.find((q) => q.id === id);
        if (!p) return null;
        const done = p.done(s);
        const bill = t.bills.find((b) => b.file === p.file && !['law', 'dead'].includes(b.stage));
        return (
          <div key={id} className={cx('ask', open === id && 'on')}>
            <button type="button" aria-expanded={open === id} onClick={() => setOpen(open === id ? null : id)}><b>{p.name}</b><small>{done ? 'Done. Nobody can take it back.' : bill ? `The ${bill.title} is on its way` : p.file ? 'No bill yet' : 'Not yet'}</small><span className={cx('cost', done && 'did')}>{done ? 'Done' : 'To do'}</span></button>
            {open === id && <div className="more"><p>{p.how}</p>{!done && <button type="button" disabled={s.capital < 6} onClick={() => act({ type: 'drop', priority: id })}><b>Drop it</b><small>{s.capital < 6 ? `Needs 6 political capital. You have ${s.capital}.` : `Costs 6 of your ${s.capital} political capital, and makes the papers`}</small></button>}</div>}
          </div>
        );
      })}
    </section>
  );
}

function Row({ s, a, open, toggle }: { s: GameState; a: Ask; open: boolean; toggle: () => void }) {
  const act = useUi((u) => u.act);
  const who = whoOf(a, s);
  const cost = a.blocks ?? 1;
  const slots = nextSlots(s, cost);
  const times = s.ignored[a.id] ?? 0;
  const sub = canSend(s, content, a);
  const job = sub && holds(s, sub.id);
  return (
    <div className={cx('ask', open && 'on')}>
      <button type="button" aria-expanded={open} onClick={toggle}>
        <b>{textOf(a.label, s)}</b>
        <small>{nameOf(who)}{times > 0 && <em>, asking for the {ordinal(times + 1)} time</em>}</small>
        <span className="cost">{plural(cost, 'day')}</span>
      </button>
      {open && (
        <div className="more">
          <p>{inline(textOf(a.pitch, s))}</p>
          <small>{roleOf(who)}</small>
          <button type="button" disabled={!slots} onClick={() => act({ type: 'spend', ask: a.id })}>{slots ? `Give it ${slots.map(dayOf).join(' and ')}` : 'Not enough days left'}</button>
          {sub && <button type="button" className="second" onClick={() => act({ type: 'send', ask: a.id })}>Send {firstName(sub.id)} instead<span>{job ? portfolioName(job) : ''}. {skillWord(sub.skill)}. {relationWord(relation(s, sub.id, content))} with you.</span></button>}
        </div>
      )}
    </div>
  );
}
export const skillWord = (v: number): string => (v >= 0.75 ? 'Very good at this' : v >= 0.58 ? 'Usually gets there' : v >= 0.42 ? 'Hit and miss' : 'In over their head');
export const billMinister = (b: Bill): string => portfolioName(portfolioFor(b.file));
