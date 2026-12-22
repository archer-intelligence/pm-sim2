import { useEffect, useState } from 'react';
import type { Opp } from '../../engine/types';
import { content } from '../../game';
import { cx, nameOf, plural, quoted, T } from '../parts/bits';
import { The } from '../parts/Chamber';
import { personOf } from '../../engine/people/roster';
import { useGame, useUi } from '../store';

const calm = (): boolean => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const NAMED = 9;
const DID = { yes: 'voted for it', no: 'voted against it', abstain: 'kept their seats' } as const;

/** A recorded vote. The ones who weren't with you are named, out loud, one at a time. */
export function DivisionPage() {
  const s = useGame();
  const act = useUi((u) => u.act);
  const d = s.term?.division;
  const list = d?.rebels ?? [];
  const named = list.slice(0, NAMED);
  const [seen, setSeen] = useState(() => (calm() ? NAMED : 0));
  const done = seen >= named.length;
  useEffect(() => {
    if (done) return;
    const t = setTimeout(() => setSeen(seen + 1), 900);
    return () => clearTimeout(t);
  }, [seen, done]);
  if (!d) return null;
  const nays = list.filter((r) => r.vote === 'nay').length;
  const shownNays = named.slice(0, seen).filter((r) => r.vote === 'nay').length;
  const rest = list.length - named.length;
  return (
    <main className="room page count" onClick={() => !done && setSeen(seen + 1)}>
      <p className="setting">{d.what}</p>
      <h1>{!done ? 'Those opposed will please rise' : d.tie ? 'It’s a tie' : d.passed ? 'Carried' : 'Defeated'}</h1>
      <div className="tally"><div><b>{d.yeas}</b>yea</div><div><b>{done ? d.nays : d.nays - nays + shownNays}</b>nay</div></div>
      {list.length === 0 && <p>Every one of yours was there, and every one of yours was with you. {nameOf(s.term?.cabinet.whip ?? null) || 'Whoever’s whip'} doesn’t say anything. They do up a button.</p>}
      {list.length > 0 && <ul className="roll why">{named.slice(0, seen).map((r, i) => <li key={r.mp} className={r.vote}><b>{nameOf(r.mp)} {r.vote === 'nay' ? 'stands up' : 'isn’t there'}</b><span>{personOf(s, content, r.mp)?.role}. {named.findIndex((q) => q.why === r.why) < i ? 'Same reason.' : `“${quoted(r.why)}”`}</span></li>)}</ul>}
      {!done && <p className="quiet">Tap to hurry the Clerk.</p>}
      {done && (
        <>
          {rest > 0 && <p>And {plural(rest, 'other')} from your side of the aisle.</p>}
          <p>{(Object.entries(d.parties) as [Opp, keyof typeof DID][]).map(([p, v]) => `${The(p)} ${DID[v]}.`).join(' ')}</p>
          {d.tie && <p>The Speaker breaks it, {d.passed ? 'and by custom lets the debate go on' : 'and by custom leaves the law the way it was'}. <T t="tie">Why?</T></p>}
          <p className={cx(!d.passed && d.confidence && 'warn')}>{aftermath(d.passed, d.reading, d.confidence, d.yeas - d.nays)}</p>
          <button type="button" className="main" onClick={() => act({ type: 'afterDivision' })}>{!d.passed && d.confidence ? 'Stay in your seat a moment' : 'Back to work'}</button>
        </>
      )}
    </main>
  );
}

function aftermath(passed: boolean, reading: number, confidence: boolean, by: number): string {
  if (!passed) return confidence ? 'It was a confidence vote. There’s a sound from across the aisle you’ll be able to describe for the rest of your life.' : 'The bill’s dead. You still have a job. For the next hour the two feel like the same news.';
  if (reading === 2) return by <= 4 ? 'It goes to committee. So does everybody’s blood pressure.' : 'It goes to committee now, where someone will have an amendment.';
  if (reading === 3) return by <= 4 ? 'It’s through the House. Somebody behind you says a word you can’t say in it.' : 'It’s through the House. It goes to the Senate in a folder with a ribbon on.';
  return 'You still have the confidence of the House. The House would like it noted that it thought about it.';
}
