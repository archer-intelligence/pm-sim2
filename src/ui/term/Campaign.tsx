import { useEffect, useState } from 'react';
import { TERM } from '../../engine/config/term';
import { PITCHES } from '../../engine/elections/election';
import { count, inParty } from '../../engine/people/roster';
import { inRegion } from '../../engine/term/opinion';
import type { PartyId, RegionId } from '../../engine/types';
import { REGION } from '../../content/term/asks-country';
import { content } from '../../game';
import { byPoints, cx, nameOf, plural } from '../parts/bits';
import { PARTY, SeatBar, THE } from '../parts/Chamber';
import { Window } from '../parts/Window';
import { gap } from '../screens/Country';
import { useGame, useUi } from '../store';

const cap = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);
const ALL = Object.keys(REGION) as RegionId[];

/** Thirty-six days, boiled down to the two things that are yours to decide: what to say, and where to say it. */
export function Campaign() {
  const s = useGame();
  const act = useUi((u) => u.act);
  const [pitch, setPitch] = useState<string | null>(null);
  const [regions, setRegions] = useState<RegionId[]>([]);
  const polls = s.polls.slice(-3).reverse();
  const tap = (r: RegionId): void => setRegions(regions.includes(r) ? regions.filter((q) => q !== r) : regions.length < 2 ? [...regions, r] : regions);
  const close = (r: RegionId): number => inParty(s, content, 'LPC').concat(inParty(s, content, 'CPC')).filter((m) => m.region === r && m.margin < 6).length;
  const ready = pitch !== null && regions.length === 2;
  return (
    <main className="room page oncall">
      <p className="setting">{s.flags.fell === true ? 'The government has fallen' : 'The writ is signed'}. Thirty-six days</p>
      <h1>What do you say to them?<span>{polls.map((p) => gap(p.gov - p.opp)).join('. ')}. That’s three firms, and you’ve stopped asking Teo to explain it.</span></h1>
      <div className="picks">{PITCHES.map((p) => <button key={p.id} type="button" aria-pressed={pitch === p.id} className={cx(pitch === p.id && 'on')} onClick={() => setPitch(p.id)}><b>“{p.name}”</b><span>{p.hint}</span></button>)}</div>
      <section>
        <h2>And where do you go for the last two weeks?</h2>
        <p className="quiet">The plane can do two places properly.</p>
        <div className="picks small">{ALL.map((r) => { const v = inRegion(s, r); return <button key={r} type="button" aria-pressed={regions.includes(r)} disabled={regions.length >= 2 && !regions.includes(r)} className={cx(regions.includes(r) && 'on')} onClick={() => tap(r)}><b>{cap(REGION[r])}</b><span>{plural(close(r), 'close seat')}. {v > 1 ? 'They’re glad to see you.' : v < -1 ? 'They’ll tell you what they think.' : 'They’re open to it.'}</span></button>; })}</div>
      </section>
      <div className="stick"><button type="button" className="main" disabled={!ready} onClick={() => pitch && act({ type: 'campaign', pitch, regions })}>{ready ? 'Go to the country' : pitch === null ? 'Pick what you’ll say' : `Pick ${2 - regions.length} more ${regions.length === 1 ? 'place' : 'places'}`}</button></div>
    </main>
  );
}

// Polls close east to west, near enough.
const NIGHT: { at: string; regions: RegionId[]; line: string }[] = [
  { at: '7:30, Eastern', regions: ['ATL'], line: 'Atlantic Canada first, because it always is. Somebody in the ballroom claps at a map.' },
  { at: '9:30', regions: ['QC', 'ON'], line: 'Quebec and Ontario close together. It’s more than half the country, and it takes about nine minutes.' },
  { at: '9:41', regions: ['MBSK', 'AB'], line: 'The Prairies come in fast. Nobody watches Alberta, except the people who live there.' },
  { at: '10:00', regions: ['BC', 'NORTH'], line: 'British Columbia, which likes to be asked last, and the North, which is used to it.' },
];
const calm = (): boolean => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function Results() {
  const s = useGame();
  const act = useUi((u) => u.act);
  const r = s.term?.results;
  const [at, setAt] = useState(() => (calm() ? NIGHT.length : 1));
  const done = at >= NIGHT.length;
  useEffect(() => {
    if (done) return;
    const t = setTimeout(() => setAt(at + 1), 3200);
    return () => clearTimeout(t);
  }, [at, done]);
  if (!r) return null;
  const seats: Partial<Record<PartyId, number>> = {};
  for (const n of NIGHT.slice(0, at)) for (const g of n.regions) for (const [p, k] of Object.entries(r.byRegion[g] ?? {}) as [PartyId, number][]) seats[p] = (seats[p] ?? 0) + k;
  const big = Math.max(TERM.majority, ...Object.values(seats).map(Number));
  const now = NIGHT[at - 1];
  const close = [...r.won].filter((w) => w.to === 'LPC' || w.from === 'LPC').sort((a, b) => a.margin - b.margin).slice(0, 5);
  return (
    <main className="room night">
      <Window week={s.week + 6} />
      <div className="page desk" onClick={() => !done && setAt(at + 1)}>
        <p className="setting">{done ? 'Nearly midnight' : now?.at}</p>
        <h1>{done ? ((seats.LPC ?? 0) >= TERM.majority ? 'A majority' : (seats.LPC ?? 0) >= (seats.CPC ?? 0) ? 'You’ll be back, with company' : 'She’s ahead of you') : 'Still counting'}<span>{now?.line}</span></h1>
        <ul className="results">
          {(['LPC', 'CPC', 'BQ', 'NDP', 'GPC'] as PartyId[]).map((p) => { const n = seats[p] ?? 0; const was = count(s, content, p); return <li key={p}><b>{n}</b><div><span>{PARTY[p]}{done && `, ${n === was ? 'same as before' : n > was ? `up ${n - was}` : `down ${was - n}`}`}{done && r.share[p] !== undefined && `. ${r.share[p]}% of the vote`}</span><i aria-hidden="true"><i className={`p ${p}`} style={{ width: `${(n / big) * 100}%` }} /></i></div></li>; })}
        </ul>
        <p className="quiet">{TERM.majority} seats make a majority.{!done && ' Tap to skip ahead.'}</p>
        {done && (
          <>
            <section><h2>People you know</h2><ul className="roll">{[...r.people].sort((a, b) => Number(a.held) - Number(b.held) || a.margin - b.margin).slice(0, 12).map((p) => <li key={p.mp} className={p.held ? 'yea' : 'nay'}><b>{nameOf(p.mp)}</b> {p.held ? (p.margin < 3 ? `held on, ${byPoints(p.margin)}` : 'held') : 'lost'}</li>)}</ul></section>
            {close.length > 0 && <section><h2>The close ones</h2><ul className="past">{close.map((w) => <li key={w.riding}><b>{w.riding}</b><small>{w.to === 'LPC' ? `You took it from ${w.from === 'VAC' ? 'an empty chair' : THE[w.from]}` : `You lost it to ${THE[w.to]}`}, {byPoints(w.margin)}</small></li>)}</ul></section>}
            <section><h2>By region</h2><ul className="regions">{ALL.map((g) => <li key={g}><b>{cap(REGION[g])}</b><SeatBar seats={r.byRegion[g]} /></li>)}</ul></section>
            <button type="button" className="main" onClick={() => act({ type: 'afterElection' })}>Pick up the phone</button>
          </>
        )}
      </div>
    </main>
  );
}
