import { useState } from 'react';
import { COST, HOURS } from '../../engine/config/term';
import { knownMemories } from '../../engine/memory/memory';
import { live, sticking, wish, worked } from '../../engine/parliament/bills';
import { measureOf, sheetFor, whyNot, type BillSheet } from '../../engine/parliament/division';
import { momentScene } from '../../engine/parliament/moments';
import { willTalk } from '../../engine/parliament/parties';
import type { Standing } from '../../engine/parliament/house';
import { nextSlots } from '../../engine/storylines/week';
import type { Bill, Command, GameState, Id, Member, Opp } from '../../engine/types';
import { content } from '../../game';
import { ago, cx, dateOf, dayOf, firstName, nameOf, plural, Prose, quoted, T } from '../parts/bits';
import { Chamber, The } from '../parts/Chamber';
import { Recall, Speaker } from '../parts/Speaker';
import { useGame, useUi } from '../store';
import { MeasureCard, riskLine, stageLine, Track } from './bill-parts';

const WORD: Record<Standing, string> = { solid: 'Solid', leaning: 'Leaning yes', wobbling: 'Wobbling', lost: 'Lost' };
const READ = { second: 'secondReading', ready2: 'secondReading', committee: 'committee', third: 'thirdReading', ready3: 'thirdReading', senate: 'senate', assent: 'assent', regs: 'assent' } as const;

export function BillPage({ id }: { id: Id }) {
  const s = useGame();
  const { act, open } = useUi();
  const [free, setFree] = useState(false);
  const [sure, setSure] = useState(false);
  const b = s.term?.bills.find((q) => q.id === id);
  if (!b) return null;
  if (b.moment) return <Moment s={s} b={b} />;
  const counting = live(b) && b.stage !== 'senate';
  const w = counting ? sheetFor(s, content, { ...b, free }) : null;
  const canCall = b.stage === 'ready2' || b.stage === 'ready3';
  const word = READ[b.stage as keyof typeof READ];
  const canCut = (b.stage === 'second' || b.stage === 'third') && !b.rushed && b.left > HOURS.allocated;
  return (
    <main className="room page oncall billpage">
      <button type="button" className="back" onClick={() => open(null)}>Order Paper</button>
      <h1>{b.title}<span>{b.number}{b.sponsor && `, carried by ${nameOf(b.sponsor)}`}{b.confidence && <>. A <T t="confidence">confidence vote</T></>}</span></h1>
      {b.stage !== 'dead' && <Track b={b} />}
      <p>{stageLine(s, b)} {word && <T t={word}>What’s that?</T>}</p>

      {w && <Count s={s} w={w} />}
      {w && canCall && (
        <div className="call">
          <button type="button" className="main wide" onClick={() => act({ type: 'callVote', bill: b.id, free })}>Call the vote<small>{w.solid + w.yes >= w.need ? 'You have it, if they all turn up' : `${plural(w.need - w.solid - w.yes, 'vote')} short of certain`}</small></button>
          {!b.confidence && <button type="button" className={cx('switch', free && 'on')} role="switch" aria-checked={free} onClick={() => setFree(!free)}><i /><span><b>Make it a free vote</b><small>{free ? 'Nobody has to be with you, ministers included. Nobody can say you made them, either.' : 'Everyone’s expected to be with you.'}</small></span></button>}
        </div>
      )}
      {w && canCut && <button type="button" className="plain" disabled={s.capital < COST.allocate} onClick={() => act({ type: 'allocate', bill: b.id })}>Cut off debate<small>{s.capital < COST.allocate ? `Needs ${COST.allocate} political capital. You have ${s.capital}.` : `Down to ${HOURS.allocated} hours. Costs ${COST.allocate} of your ${s.capital} political capital, and every other party remembers.`}</small></button>}

      {w && <Doubters s={s} b={b} w={w} />}
      {w && <Parties s={s} b={b} w={w} />}

      <section>
        <h2>What’s in it</h2>
        {b.measures.map((m) => <MeasureCard key={m} m={measureOf(content, m)} soft={b.soft.includes(m)} />)}
        <p className="quiet">{riskLine(b)}{b.consulted ? ' You consulted first, and it shows.' : ''}</p>
      </section>
      <section>
        <h2>What’s happened to it</h2>
        <ul className="past">{[...b.log].reverse().map((l, i) => <li key={i}><b>{l.text}</b><small>{dateOf(l.week)}</small></li>)}</ul>
      </section>
      {live(b) && b.stage !== 'senate' && <button type="button" className="plain" onClick={() => (sure ? act({ type: 'withdraw', bill: b.id }) : setSure(true))}>{sure ? 'Yes, pull it' : 'Withdraw the bill'}{sure && <small>{b.sponsor ? `${firstName(b.sponsor)} finds out from you, at least. ` : ''}Costs 3 political capital.</small>}</button>}
    </main>
  );
}

function Count({ s, w }: { s: GameState; w: BillSheet }) {
  const whip = s.term?.cabinet.whip;
  return (
    <>
      <div className="big"><b>{w.solid + w.yes}</b><span>would vote yes.<br /><T t="need">You need {w.need}.</T></span></div>
      <Chamber s={s} sheet={w} />
      <p className="key"><span><i className="k solid" />Yes {w.solid + w.yes}</span><span><i className="k leaning" />Leaning {w.leaning}</span><span><i className="k wobbling" />Wobbling {w.wobbling}</span><span><i className="k lost" />Lost {w.lost}</span></p>
      <p className="quiet"><T t="solid">{whip ? `${firstName(whip)}’s best guess` : 'A guess, and nobody’s even the whip'}</T>. {whip === 'odile' ? '' : 'It isn’t Odile’s guess, and it shows. '}A day on the phones sharpens it.</p>
    </>
  );
}

const FIRST = 6;
function Doubters({ s, b, w }: { s: GameState; b: Bill; w: BillSheet }) {
  const [open, setOpen] = useState<string | null>(null);
  const [all, setAll] = useState(false);
  const rows = w.rows.filter((r) => r.mp.id !== 'pm' && (r.standing !== 'solid' || Object.keys(b.push).includes(r.mp.id) || b.excused.includes(r.mp.id)));
  const hard = rows.filter((r) => r.standing === 'wobbling' || r.standing === 'lost').length;
  const shown = all ? rows : rows.slice(0, Math.max(FIRST, Math.min(hard, 12)));
  if (rows.length === 0) return <section><h2>Your side</h2><p>Nobody on your side is worried about it. It’s unnerving.</p></section>;
  return (
    <section className="mps">
      <h2>{hard > 0 ? `${plural(hard, 'of your own', 'of your own')} might not be there` : 'Nobody’s against it, but some are thinking'}</h2>
      {shown.map((r) => <Doubter key={r.mp.id} s={s} b={b} m={r.mp} standing={r.standing} open={open === r.mp.id} toggle={() => setOpen(open === r.mp.id ? null : r.mp.id)} />)}
      {rows.length > shown.length && <button type="button" className="plain wide" onClick={() => setAll(true)}>{rows.length - shown.length} more who are only leaning</button>}
    </section>
  );
}

function Doubter({ s, b, m, standing, open, toggle }: { s: GameState; b: Bill; m: Member; standing: Standing; open: boolean; toggle: () => void }) {
  const { act, open: show } = useUi();
  const away = b.excused.includes(m.id);
  const slot = nextSlots(s, 1);
  const known = knownMemories(s, m.id)[0];
  const did = (how: string): boolean => worked(s, b, m.id, how);
  const go = (how: 'see' | 'project' | 'threaten' | 'excuse') => () => act({ type: 'work', bill: b.id, mp: m.id, how });
  const deal = (how: 'see' | 'project' | 'threaten' | 'excuse', label: string, hint: string, cost: number, ok: boolean, no: string): React.ReactNode => !did(how) && (
    <button key={how} type="button" disabled={!ok || s.capital < cost} onClick={go(how)}><b>{label}</b><span>{hint}</span>{(cost > 0 || !ok) && <small>{!ok ? no : s.capital < cost ? `Needs ${cost} political capital. You have ${s.capital}.` : `Costs ${cost} of your ${s.capital} political capital`}</small>}</button>
  );
  return (
    <div className={cx('mp', open && 'on')}>
      <button type="button" aria-expanded={open} onClick={toggle}><i className={cx('k', away ? 'lost' : standing)} /><span><b>{m.name}</b><small>{m.riding}. {away ? 'Staying home, with your blessing' : WORD[standing]}</small></span></button>
      {open && (
        <div className="more">
          <p>“{quoted(whyNot(s, content, m, b))}”</p>
          {known && <p className="recall"><b>Remembers {ago(s, known.week)}:</b> “{quoted(known.note)}”</p>}
          {!away && deal('see', `Give ${m.woman ? 'her' : 'him'} ${slot ? dayOf(slot[0] ?? 0) : 'a day'}`, 'An hour with you. It’s the thing they can’t get anywhere else.', 0, slot !== null, 'No days left this week')}
          {!away && deal('project', `Promise something for ${m.riding}`, 'You’ll have to go and open it, by summer or so. They’ll have the date written down.', COST.project, true, '')}
          {!away && deal('threaten', 'Mention the nomination', 'It works, mostly. Some people walk. The ones who stay don’t forget it, and won’t say so.', COST.threaten, true, '')}
          {!away && deal('excuse', 'Tell them they can stay home', 'One fewer no. It’s one fewer yes, too, and they’ll thank you for it.', 0, true, '')}
          <button type="button" className="term" onClick={() => show({ kind: 'person', id: m.id })}>More about {firstName(m.id)}</button>
        </div>
      )}
    </div>
  );
}

const VERB = { yes: 'Voting for it', abstain: 'Sitting it out', no: 'Voting against it' } as const;
function Parties({ s, b, w }: { s: GameState; b: Bill; w: BillSheet }) {
  const act = useUi((u) => u.act);
  const [open, setOpen] = useState<Opp | null>(null);
  const poor = s.capital < COST.offer;
  const offers = (p: Opp): [Command, string, string][] => {
    if (!willTalk(s, content, b, p)) return [];
    const want = wish(s, content, p);
    const stuck = sticking(content, b, p);
    return [
      ...(stuck ? [[{ type: 'offer', bill: b.id, party: p, how: 'soften' }, 'Water it down for them', `They’d want less of: ${measureOf(content, stuck).name.toLowerCase()}. Whoever carries it won’t enjoy the edit.`] as [Command, string, string]] : []),
      ...(want ? [[{ type: 'offer', bill: b.id, party: p, how: 'wish' }, 'Promise them one of theirs', `“${measureOf(content, want).name}”, through the House in seven months. It’s a promise, with a date.`] as [Command, string, string]] : []),
    ];
  };
  return (
    <section className="standing">
      <h2>The other parties</h2>
      <ul>
        {w.parties.filter((p) => p.seats > 0).map((p) => (
          <li key={p.party}><i className={`k p ${p.party}`} /><div><b>{The(p.party)}, {p.seats}. {VERB[p.stance]}.</b>
            {b.deals.includes(p.party) ? <span>You have a handshake on this one.</span> : p.stance === 'yes' ? null : offers(p.party).length === 0 ? <span>{p.stance === 'no' ? 'There’s nothing you could put in it, or take out.' : 'They’ll be in the lobby, looking at their phones.'}</span>
              : open !== p.party ? <button type="button" className="plain" onClick={() => setOpen(p.party)}>See what {nameOf(content.term.voices[p.party])} wants</button> : <div className="offers">{offers(p.party).map(([c, label, hint]) => <button key={label} type="button" disabled={poor} onClick={() => act(c)}><b>{label}</b><span>{hint}</span><small>{poor ? `Needs ${COST.offer} political capital` : `Costs ${COST.offer} political capital`}</small></button>)}</div>}
          </div></li>
        ))}
      </ul>
    </section>
  );
}

/** Committee and the Senate: the two places a bill talks back. */
function Moment({ s, b }: { s: GameState; b: Bill }) {
  const { act, open } = useUi();
  const m = momentScene(s, content, b);
  return (
    <main className="room page oncall">
      <button type="button" className="back" onClick={() => open(null)}>Leave it for now</button>
      <p className="setting">{m.setting}</p>
      <h1>{m.title}</h1>
      <Speaker who={m.who} />
      <div className="told"><Prose>{m.body}</Prose></div>
      <Recall who={m.who} />
      <div className="say">{m.options.map((o) => <button key={o.id} type="button" disabled={o.blocked !== undefined} onClick={() => act({ type: 'moment', bill: b.id, choice: o.id })}><b>{o.label}</b><span>{o.hint}</span>{(o.capital || o.blocked) && <small>{o.blocked ?? `Costs ${o.capital} of your ${s.capital} political capital`}</small>}</button>)}</div>
      <p className="quiet"><T t={b.moment === 'senate' ? 'senate' : 'committee'}>{b.moment === 'senate' ? 'Can the Senate do that?' : 'What does a committee do?'}</T></p>
    </main>
  );
}
