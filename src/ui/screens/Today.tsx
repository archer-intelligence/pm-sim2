import { useState } from 'react';
import { CALENDAR } from '../../engine/config/tuning';
import { textOf } from '../../engine/core/effects';
import { frontPage } from '../../engine/media/press';
import { eventById, hasQp, isSitting, nextSlots, openAsks, WEDNESDAY, whoOf } from '../../engine/storylines/week';
import type { Ask, GameEvent, GameState } from '../../engine/types';
import { content } from '../../game';
import { cx, dateOf, dayOf, inline, nameOf, plural, roleOf, T } from '../parts/bits';
import { MenuButton } from '../parts/MenuButton';
import { Window } from '../parts/Window';
import { useGame, useUi } from '../store';

export function Today() {
  const s = useGame();
  const { act, go } = useUi();
  const [open, setOpen] = useState<string | null>(null);
  const [warned, setWarned] = useState(false);
  const free = s.slots.filter((x) => x === '').length;
  const asks = openAsks(s, content);
  const paper = frontPage(s, content).lead;
  const left = CALENDAR.weeks - s.week;
  const loose = [s.inbox.length > 0 && plural(s.inbox.length, 'thing') + ' unanswered', free > 0 && plural(free, 'day') + ' still open'].filter(Boolean).join(', ');

  return (
    <>
      <Window week={s.week} />
      <main className="page desk">
        <header>
          <h1>Monday, {dateOf(s.week)}<span>{left === 0 ? 'The vote is Thursday' : `${plural(left, 'week')} to the vote`}. {isSitting(s.week) ? 'The House is sitting.' : s.week === 1 ? 'The House isn’t back yet.' : 'The House is on a break.'}</span></h1>
          <MenuButton />
        </header>

        {s.inbox.map((id) => <Item key={id} s={s} e={eventById(content, id)} />)}

        {!s.inbox.some((id) => eventById(content, id).medium === 'newspaper') && <button type="button" className="paper" onClick={() => go('country')}><small>{content.outlets[paper.outlet]}</small><strong>{paper.text}</strong><span>{paper.deck}</span></button>}

        <section>
          <h2>{free === 0 ? 'Your week is full' : `Your week: ${plural(free, 'day')} open`}</h2>
          <div className="days">
            {s.slots.map((v, i) => <div key={i} className={v ? 'full' : 'open'}><b>{dayOf(i).slice(0, 3)}</b><span>{v || (hasQp(s) && i === WEDNESDAY ? 'Question Period?' : 'Open')}</span></div>)}
            {s.slots.length < 5 && <div className="vote"><b>Thu</b><span>The vote</span></div>}
          </div>
        </section>

        <section className="asks">
          <h2>{new Set(asks.map((a) => whoOf(a, s))).size + (hasQp(s) ? 1 : 0)} people want some of it</h2>
          {hasQp(s) && <QpRow s={s} open={open === 'qp'} toggle={() => setOpen(open === 'qp' ? null : 'qp')} />}
          {asks.map((a) => <AskRow key={a.id} s={s} a={a} open={open === a.id} toggle={() => setOpen(open === a.id ? null : a.id)} />)}
        </section>

        <button type="button" className="main" onClick={() => (loose && !warned ? setWarned(true) : act({ type: 'endWeek' }))}>
          {warned && loose ? 'End it anyway' : s.week === CALENDAR.weeks ? 'Go to the vote' : 'End the week'}
          {warned && loose && <small>{loose}</small>}
        </button>
      </main>
    </>
  );
}

const CALLS: Record<GameEvent['medium'], string> = { phone: 'calling now', text: 'just now', memo: 'Memo', newspaper: '', inPerson: 'at your door', letter: 'A letter' };

export function Item({ s, e }: { s: GameState; e: GameEvent }) {
  const open = useUi((u) => u.open);
  const who = typeof e.speaker === 'function' ? e.speaker(s) : e.speaker;
  const go = (): void => open({ kind: 'event', id: e.id });
  const title = textOf(e.title, s);
  const setting = textOf(e.setting, s);
  if (e.medium === 'phone' || e.medium === 'text') {
    return <button type="button" className="phone" onClick={go}><span className="who"><b>{nameOf(who)}</b><small>{CALLS[e.medium]}</small></span><span className="bubble">{title}</span></button>;
  }
  if (e.medium === 'inPerson') return <button type="button" className="door" onClick={go}><i /><span><b>{title}</b><span>{setting}</span></span></button>;
  return <button type="button" className={cx('memo', e.medium)} onClick={go}><small>{e.medium === 'newspaper' ? setting : `${CALLS[e.medium]} from ${nameOf(who)}`}</small><strong>{title}</strong>{e.medium !== 'newspaper' && <span>{setting}</span>}</button>;
}

function AskRow({ s, a, open, toggle }: { s: GameState; a: Ask; open: boolean; toggle: () => void }) {
  const act = useUi((u) => u.act);
  const cost = a.blocks ?? 1;
  const slots = nextSlots(s, cost);
  const times = s.ignored[a.id] ?? 0;
  const last = a.weeks[1] === s.week;
  return (
    <div className={cx('ask', open && 'on')}>
      <button type="button" aria-expanded={open} onClick={toggle}>
        <b>{textOf(a.label, s)}</b>
        <small>{nameOf(whoOf(a, s))}{times > 0 && <em>, asking for the {ordinal(times + 1)} time</em>}{last && !a.repeats && <em>, last chance</em>}</small>
        <span className="cost">{plural(cost, 'day')}</span>
      </button>
      {open && (
        <div className="more">
          <p>{inline(textOf(a.pitch, s))}</p>
          <small>{roleOf(whoOf(a, s))}</small>
          <button type="button" disabled={!slots} onClick={() => act({ type: 'spend', ask: a.id })}>{slots ? `Give it ${slots.map(dayOf).join(' and ')}` : 'Not enough days left'}</button>
        </div>
      )}
    </div>
  );
}

export function QpRow({ s, open, toggle }: { s: GameState; open: boolean; toggle: () => void }) {
  const act = useUi((u) => u.act);
  const topics = (s.qp?.questions ?? []).map((id) => content.questions.find((q) => q.id === id)?.topic ?? '');
  const skips = Number(s.flags.qpSkips ?? 0);
  return (
    <div className={cx('ask', open && 'on')}>
      <button type="button" aria-expanded={open} onClick={toggle}><b>Question Period</b><small>Meredith Stroud{skips > 0 && <em>, who has noticed you missed {skips === 1 ? 'one' : skips}</em>}</small><span className="cost">Wed</span></button>
      {open && (
        <div className="more">
          <p>She’ll open with {topics[0]}. {s.qp?.prepped ? 'Teo has you ready.' : 'After that, Teo’s guessing.'}</p>
          <small><T t="qp">What’s Question Period?</T></small>
          <button type="button" onClick={() => act({ type: 'qp' })}>Take your seat</button>
        </div>
      )}
    </div>
  );
}

export const ordinal = (n: number): string => ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth'][n] ?? `${n}th`;
