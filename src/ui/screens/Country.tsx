import { frontPage } from '../../engine/media/press';
import { plot } from '../../engine/storylines/arcs';
import type { GameState } from '../../engine/types';
import { content } from '../../game';
import { cx, T } from '../parts/bits';
import { MenuButton } from '../parts/MenuButton';
import { useGame } from '../store';

export function Country() {
  const s = useGame();
  const { lead, others } = frontPage(s, content);
  const polls = [...s.polls].reverse().slice(0, 5);
  const past = s.headlines.filter((h) => h.week < s.week - 1 && h.weight >= 60).reverse().slice(0, 8);
  return (
    <main className="page chamber">
      <header><h1>The country<span>{moodLine(s)}</span></h1><MenuButton /></header>
      <article className="front">
        <small>{content.outlets[lead.outlet]}</small>
        <h2>{lead.text}</h2>
        <p>{lead.deck}</p>
        <div>{others.map((h) => <section key={h.text}><small>{content.outlets[h.outlet]}</small><h3>{h.text}</h3><p>{h.deck}</p></section>)}</div>
      </article>

      <section>
        <h2>The rails</h2>
        <p>{rails(s)}</p>
        {['on', 'notice', 'ordered'].includes(String(s.flags.strike)) && <p className="quiet"><T t={s.flags.strike === 'notice' ? 'notice' : 'section107'}>{s.flags.strike === 'notice' ? 'Why 72 hours?' : 'What’s section 107?'}</T></p>}
      </section>

      <section>
        <h2>If they voted today</h2>
        <ul className="polls">{polls.map((p, i) => <li key={p.week} className={cx(i === 0 && 'now')}><b>{gap(p.gov - p.opp)}</b><small>{p.firm}, week {p.week}: you {p.gov}, Stroud {p.opp}</small></li>)}</ul>
        <p className="quiet">Three firms, and each one leans its own way. Believe the direction, not the number.</p>
      </section>

      {plot(s) >= 4 && s.flags.julian !== 'fired' && !s.flags.exit && <section><h2>The other campaign</h2><p>Julian Prowse isn’t running for anything. He’s been very clear about that, in several cities.</p></section>}
      {past.length > 0 && <section><h2>Earlier this winter</h2><ul className="past">{past.map((h) => <li key={h.week + h.text}><b>{h.text}</b><small>{content.outlets[h.outlet]}, {h.week < 1 ? 'the weekend it began' : `week ${h.week}`}</small></li>)}</ul></section>}
    </main>
  );
}

export const gap = (d: number): string => (d === 0 ? 'Dead even' : d > 0 ? `You’re ahead by ${d}` : `You’re behind by ${-d}`);

export function moodLine(s: GameState): string {
  const p = s.polls.slice(-3);
  const now = p.reduce((n, x) => n + x.gov, 0) / Math.max(1, p.length);
  return now >= 38 ? 'They’re warming to you.' : now >= 35 ? 'They haven’t made up their minds.' : now >= 32 ? 'They’re losing patience.' : 'They’ve mostly stopped listening.';
}

function rails(s: GameState): string {
  switch (s.flags.strike) {
    case 'notice': return 'The crews have given notice. Unless something changes, the trains stop on Friday at 12:01 a.m.';
    case 'on': return `The crews are out, and this is week ${s.week - Number(s.flags.strikeWeek) + 1}. ${s.flags.propane ? 'Trucks are getting propane to the Maritimes.' : 'The Maritimes are rationing propane.'} The prairie elevators are full.`;
    case 'settled': return 'Running. Both sides signed, at a table, and nobody made them.';
    case 'ordered': return 'Running, by order. The union is in court about it.';
    case 'legislated': return 'Running, by law. The crews are back, and they’re wearing black armbands.';
    case 'spent': return 'Running. The strike burned itself out. Nobody won.';
    default: return s.week >= 3 ? 'Running, for now. The rail contract is up, and nobody’s talking.' : 'Running. The crews’ contract ran out in December.';
  }
}
