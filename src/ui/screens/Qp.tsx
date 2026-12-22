import { textOf } from '../../engine/core/effects';
import { bestStance, question } from '../../engine/parliament/qp';
import type { Stance } from '../../engine/types';
import { content } from '../../game';
import { cx, Prose } from '../parts/bits';
import { useGame, useUi } from '../store';

const STANCE: Record<Stance, string> = { answer: 'Answer it', attack: 'Hit back', pivot: 'Change the subject', concede: 'Give her that one', stonewall: 'Say nothing, at length' };
const room = (score: number): string => (score >= 2 ? 'Your side is on its feet' : score === 1 ? 'Your side liked that' : score === 0 ? 'Even' : score === -1 ? 'She got that one' : 'Your side has gone quiet');

export function Qp() {
  const s = useGame();
  const act = useUi((u) => u.act);
  const qp = s.qp;
  const id = qp?.questions[qp.at];
  if (!qp || !id) return null;
  const q = question(content, id);
  const last = qp.log.at(-1);
  // Prep only tells you what she'll open with.
  const tip = qp.prepped && qp.at === 0 ? bestStance(s, content, id) : null;
  return (
    <main className="room page duel">
      <p className="setting">Question Period. {['Her first', 'Her second', 'Her last'][qp.at]} question</p>
      <div className="score" aria-label="How it’s going">{qp.questions.map((k, i) => { const l = qp.log[i]; return <span key={k} className={cx(l && (l.score > 0 ? 'won' : l.score < 0 ? 'lost' : 'even'))}>{l ? room(l.score) : i === qp.at ? 'Now' : ''}</span>; })}</div>
      {last && <div className="echo"><b>{last.line}</b><Prose>{last.after}</Prose></div>}
      <h1>Meredith Stroud rises</h1>
      <blockquote><Prose>{textOf(q.q, s)}</Prose></blockquote>
      <div className="say">
        {q.answers.map((a) => (
          <button key={a.stance} type="button" className={cx(tip === a.stance && 'tip')} onClick={() => act({ type: 'stance', stance: a.stance })}>
            <b>{a.line}</b><span>{STANCE[a.stance]}{tip === a.stance && '. This is the one Teo liked.'}</span>
          </button>
        ))}
      </div>
    </main>
  );
}
