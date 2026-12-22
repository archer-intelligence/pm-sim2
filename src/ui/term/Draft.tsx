import { useState } from 'react';
import { FILES } from '../../engine/config/term';
import { used } from '../../engine/parliament/bills';
import { measureOf, sheetFor } from '../../engine/parliament/division';
import { portfolioFor, portfolioName, minister } from '../../engine/people/cabinet';
import { FILE_NAME, heatWord } from '../../engine/term/opinion';
import type { FileId, Id } from '../../engine/types';
import { content } from '../../game';
import { cx, firstName, nameOf, plural, T } from '../parts/bits';
import { The } from '../parts/Chamber';
import { useGame, useUi } from '../store';
import { costText, MeasureCard, riskLine } from './bill-parts';

/** Memorandum to Cabinet, more or less: pick a file, pick what goes in, hear what it'll cost you, send it off. */
export function Draft() {
  const s = useGame();
  const { act, open } = useUi();
  const [file, setFile] = useState<FileId | null>(null);
  const [picks, setPicks] = useState<Id[]>([]);
  const [confidence, setConfidence] = useState(false);
  const t = s.term;
  if (!t) return null;
  const left = (f: FileId): typeof content.term.measures => content.term.measures.filter((m) => m.file === f && !used(s, m.id));

  if (!file) {
    const order = [...FILES].sort((a, b) => Number(t.agenda.includes(`law.${b}`)) - Number(t.agenda.includes(`law.${a}`)) || t.files[b] - t.files[a]);
    return (
      <main className="room page oncall">
        <button type="button" className="back" onClick={() => open(null)}>Not today</button>
        <h1>What’s the bill about?<span>One subject to a bill. The House has rules about that, and so does Hollis.</span></h1>
        <div className="folk">
          {order.map((f) => {
            const n = left(f).length;
            return (
              <button key={f} type="button" disabled={n === 0} onClick={() => { setFile(f); window.scrollTo(0, 0); }}>
                <span><b>{FILE_NAME[f]}</b><small>{t.agenda.includes(`law.${f}`) && 'One of your three. '}{n === 0 ? 'You’ve done everything on the list' : `${plural(n, 'idea')} on the shelf`}. {nameOf(minister(s, content, portfolioFor(f))?.id ?? null) || 'Nobody'} would carry it.</small></span>
                <span className={cx('mood', t.files[f] >= 62 && 'warm')}>{heatWord(t.files[f])}</span>
              </button>
            );
          })}
        </div>
        <p className="quiet"><T t="heat">What makes an issue hot?</T></p>
      </main>
    );
  }

  const shape = { measures: picks, soft: [], file, confidence, deals: [], rushed: false };
  const w = picks.length > 0 ? sheetFor(s, content, shape) : null;
  const ms = picks.map((id) => measureOf(content, id));
  const doubt = w ? w.wobbling + w.lost : 0;
  const sure = w ? w.solid + w.yes : 0;
  const sponsor = minister(s, content, portfolioFor(file));
  const whip = t.cabinet.whip;
  const toggle = (id: Id): void => setPicks(picks.includes(id) ? picks.filter((p) => p !== id) : picks.length < 4 ? [...picks, id] : picks);
  const with_ = w?.parties.filter((p) => p.stance !== 'no' && p.seats > 0) ?? [];

  return (
    <main className="room page oncall draft">
      <button type="button" className="back" onClick={() => { setFile(null); setPicks([]); }}>A different subject</button>
      <h1>{ms[0]?.act ?? FILE_NAME[file]}<span>{picks.length === 0 ? 'Pick what goes in it. The first thing you pick is what people will call it.' : `${plural(picks.length, 'thing')} in it. More gives everyone something to like, and everyone something to vote against.`}</span></h1>
      <div className="picks">
        {left(file).map((m) => <button key={m.id} type="button" aria-pressed={picks.includes(m.id)} className={cx(picks.includes(m.id) && 'on')} disabled={picks.length >= 4 && !picks.includes(m.id)} onClick={() => toggle(m.id)}><MeasureCard m={m} /></button>)}
      </div>
      {w && (
        <>
          <section className="verdict">
            <h2>What you’d be walking into</h2>
            <p><b>{costText(ms)}</b>, all in. Nobody ever knows exactly. {riskLine({ measures: picks })}</p>
            <p>{whip ? firstName(whip) : 'Whoever’s doing the counting'} thinks {sure} would vote yes today without being asked, and you’d need {w.need}. {doubt > 0 ? `${doubt} of your own ${doubt === 1 ? 'doesn’t' : 'don’t'} like it.` : 'None of your own mind it.'} {with_.length > 0 ? with_.map((p) => `${The(p.party)} would ${p.stance === 'yes' ? 'vote for it' : 'sit it out'}.`).join(' ') : 'No other party would help.'}</p>
            <p>{sponsor ? `${sponsor.name} carries it, for ${portfolioName(portfolioFor(file))}.` : `Nobody has ${portfolioName(portfolioFor(file))}, so nobody carries it. It’ll take longer.`}{!t.agenda.includes(`law.${file}`) && ' It isn’t one of your three priorities, so it’ll wait behind the ones that are.'}</p>
          </section>
          <button type="button" className={cx('switch', confidence && 'on')} role="switch" aria-checked={confidence} onClick={() => setConfidence(!confidence)}><i /><span><b>Make it a confidence vote</b><small>{confidence ? 'Ministers and nervous MPs will fall in line. If it loses, the government falls.' : 'If it loses, it’s a bad week and not the end of the world.'}</small></span></button>
        </>
      )}
      <div className="stick"><button type="button" className="main" disabled={picks.length === 0} onClick={() => act({ type: 'draft', measures: picks, confidence })}>{picks.length === 0 ? 'Pick at least one' : 'Send it to the drafters'}</button></div>
    </main>
  );
}
