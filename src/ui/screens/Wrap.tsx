import { CALENDAR } from '../../engine/config/tuning';
import { isSitting } from '../../engine/storylines/week';
import { sits } from '../../engine/term/season';
import { dateOf, firstName, inline, nameOf } from '../parts/bits';
import { useGame, useUi } from '../store';

const TIMES = ['', '', 'twice', 'three times', 'four times', 'five times', 'six times'];

export function Wrap() {
  const s = useGame();
  const act = useUi((u) => u.act);
  const w = s.wrap;
  if (!w) return null;
  const promise = (id: string): (typeof s.commitments)[number] | undefined => [...s.commitments].reverse().find((p) => p.id === id && p.status !== 'open');
  const spent = s.slots.filter(Boolean);
  const later = s.term !== null;
  const final = !later && (s.week === CALENDAR.weeks || s.flags.pulled === true);
  return (
    <main className="room page oncall wrap">
      <p className="setting">{final && !s.flags.pulled ? 'Wednesday night' : 'Friday night'}, {dateOf(s.week, final && !s.flags.pulled ? 2 : 4)}</p>
      <h1>{w.refused.length === 0 ? 'You got to everyone' : w.refused.length === 1 ? 'One person didn’t get you' : `${w.refused.length} people didn’t get you`}</h1>
      {w.refused.length > 0 && <ul className="refused">{w.refused.map((r) => <li key={r.label}><b>{nameOf(r.who)}</b><span>{r.label}</span>{r.times > 1 && <small>You’ve said no {TIMES[r.times] ?? 'again and again'}.</small>}</li>)}</ul>}
      {w.kept.map((id) => { const p = promise(id); return p && <p key={id} className="kept"><b>Promise kept.</b> {firstName(p.to)}: “{p.kept}”</p>; })}
      {w.broken.map((id) => { const p = promise(id); return p && <p key={id} className="broken"><b>Promise broken.</b> {firstName(p.to)}: “{p.broken}”</p>; })}
      {w.lines.map((l) => <p key={l}>{inline(l)}</p>)}
      {spent.length > 0 && <p className="quiet">You gave your week to: {[...new Set(spent)].map((x) => x.replace(/\.$/, '')).join('; ')}.</p>}
      <button type="button" className="main" onClick={() => act({ type: 'nextWeek' })}>{final ? (s.flags.pulled ? 'Find out what it cost' : 'Walk into the House') : 'Monday'}{!final && <small>{dateOf(s.week + 1)}. {(later ? sits(s, s.week + 1) : isSitting(s.week + 1)) ? 'The House sits.' : 'No House this week.'}</small>}</button>
    </main>
  );
}
