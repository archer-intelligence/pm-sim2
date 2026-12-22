import { FILES } from '../../engine/config/term';
import { frontPage } from '../../engine/media/press';
import { portfolioFor, minister } from '../../engine/people/cabinet';
import { running } from '../../engine/storylines/stories';
import { FILE_NAME, heatWord, inRegion, reasons } from '../../engine/term/opinion';
import type { GameState, RegionId } from '../../engine/types';
import { REGION } from '../../content/term/asks-country';
import { content } from '../../game';
import { cx, dateOf, monthYear, T } from '../parts/bits';
import { SeatBar, seatsByRegion } from '../parts/Chamber';
import { MenuButton } from '../parts/MenuButton';
import { gap, moodLine } from '../screens/Country';
import { useGame } from '../store';

export function Land() {
  const s = useGame();
  const t = s.term;
  if (!t) return null;
  const { lead, others } = frontPage(s, content);
  const polls = [...s.polls].reverse().slice(0, 5);
  const why = reasons(s);
  const good = why.filter((r) => r.by > 0).slice(0, 4);
  const bad = why.filter((r) => r.by < 0).slice(0, 4);
  const stories = running(s, content);
  const past = [...new Map(s.headlines.filter((h) => h.week < s.week - 1 && h.week >= t.began - 1 && h.weight >= 60).map((h) => [h.text, h])).values()].reverse().slice(0, 10);
  return (
    <main className="page chamber">
      <header><h1>The country<span>{moodLine(s)}</span></h1><MenuButton /></header>
      <article className="front">
        <small>{content.outlets[lead.outlet]}</small><h2>{lead.text}</h2><p>{lead.deck}</p>
        <div>{others.map((h) => <section key={h.text}><small>{content.outlets[h.outlet]}</small><h3>{h.text}</h3><p>{h.deck}</p></section>)}</div>
      </article>

      <section>
        <h2>If they voted today</h2>
        <ul className="polls">{polls.map((p, i) => <li key={p.week} className={cx(i === 0 && 'now')}><b>{gap(p.gov - p.opp)}</b><small>{p.firm}, {dateOf(p.week)}: you {p.gov}, Stroud {p.opp}</small></li>)}</ul>
      </section>

      <section>
        <h2>What they’d say about you</h2>
        {good.length + bad.length === 0 && <p>Not much yet. They’re waiting to see.</p>}
        <ul className="why">
          {good.map((r) => <li key={r.why} className="yea"><b>{strength(r.by)} for you{r.region && `, in ${REGION[r.region]}`}</b><span>{r.why}</span></li>)}
          {bad.map((r) => <li key={r.why} className="nay"><b>{strength(r.by)} against you{r.region && `, in ${REGION[r.region]}`}</b><span>{r.why}</span></li>)}
        </ul>
      </section>

      <section>
        <h2><T t="heat">What they’re talking about</T></h2>
        <ul className="heat">{[...FILES].sort((a, b) => t.files[b] - t.files[a]).map((f) => <li key={f}><b>{FILE_NAME[f]}</b><small>{heatWord(t.files[f])}{!minister(s, content, portfolioFor(f)) && ', and nobody’s minding it'}</small><i aria-hidden="true"><i style={{ width: `${Math.max(3, t.files[f])}%` }} /></i></li>)}</ul>
      </section>

      {stories.length > 0 && <section><h2>What isn’t over</h2><ul className="past">{stories.map((q) => <li key={q.id}><b>{q.title}</b><small>{q.now(s)}</small></li>)}</ul></section>}

      <section>
        <h2>Who holds what</h2>
        <ul className="regions">{(Object.keys(REGION) as RegionId[]).map((r) => <li key={r}><b>{cap(REGION[r])}</b><small>{warmth(s, r)}</small><SeatBar seats={seatsByRegion(s, r)} /></li>)}</ul>
      </section>

      {past.length > 0 && <section><h2>What’s been in the papers</h2><ul className="past">{past.map((h) => <li key={h.week + h.text}><b>{h.text}</b><small>{content.outlets[h.outlet]}, {monthYear(h.week)}</small></li>)}</ul></section>}
    </main>
  );
}

const cap = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);
const strength = (v: number): string => (Math.abs(v) >= 1.6 ? 'Strongly' : Math.abs(v) >= 0.7 ? 'Clearly' : 'A little');
function warmth(s: GameState, r: RegionId): string {
  const v = inRegion(s, r);
  return v >= 2.5 ? 'They like you there' : v >= 0.8 ? 'They’ve noticed you there' : v > -0.8 ? 'No strong feelings' : v > -2.5 ? 'They’re annoyed with you' : 'They’re done with you there';
}
