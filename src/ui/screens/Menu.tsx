import { useEffect, useState } from 'react';
import { glossary, type Term } from '../../content/base/glossary';
import { cloudSave, cloudStatus, onCloudStatus } from '../../persistence/cloud';
import { exportText, parseSave, SLOT_IDS } from '../../persistence/saves';
import { ago, dateOf, dueIn, firstName, T } from '../parts/bits';
import { useGame, useUi } from '../store';
import { saveLabel } from './Start';

const HOW = ['Each week, people want your time. You have five days. Pick who gets them.', 'Everyone you turn down notices, and everyone you promise something to writes down the date.', 'On March 25 the House votes on your bill. If it fails and it’s still a confidence vote, so do you.'];

const HOW_LATER = ['Each season, pick three things it’s for. They go first in the House. Whatever you don’t pick gets worse by itself.', 'Write bills, count votes, and see to the people who are wobbling. A bill needs two votes in the House, a committee and the Senate, and then months before anybody feels it.', 'Quiet weeks fold together. You only stop for the ones that need you.', 'You’re out if you lose a money vote, if your own caucus votes you out, or if the country does, by October 2029.'];

export function Menu() {
  const s = useGame();
  const { open, quit } = useUi();
  const live = s.commitments.filter((p) => p.status === 'open').sort((a, b) => a.due - b.due);
  const past = s.commitments.filter((p) => p.status !== 'open');
  return (
    <main className="room page oncall menu">
      <button type="button" className="back" onClick={() => open(null)}>Back to work</button>
      <section>
        <h1>What you’ve promised</h1>
        <ul className="vows">
          {live.map((p) => <li key={p.id} className="open"><b>{firstName(p.to)}</b> To {p.text} <small>{dueIn(s, p.due)}</small></li>)}
          {past.slice(-12).reverse().map((p) => <li key={p.id + p.week} className={p.status}><b>{firstName(p.to)}</b> To {p.text} <small>{p.status}</small></li>)}
        </ul>
      </section>
      <section>
        <h2><T t="capital">Political capital</T>: {s.capital}</h2>
        <ul className="ledger">{[...s.changes].reverse().slice(0, 8).map((c, i) => <li key={i}><b>{c.by > 0 ? `+${c.by}` : `−${-c.by}`}</b> {c.why} <small>{s.term ? dateOf(c.week) : `week ${c.week}`}</small></li>)}</ul>
      </section>
      <section>
        <h2>What you’ve said out loud</h2>
        <ul className="said">{[...s.record].reverse().slice(0, 20).map((r) => <li key={r.id}><q>{r.line}</q> <small>{ago(s, r.week)}</small></li>)}</ul>
      </section>
      <Saves />
      <section>
        <h2>How this works</h2>
        {(s.term ? HOW_LATER : HOW).map((l) => <p key={l}>{l}</p>)}
        <p className="terms">{(Object.keys(glossary) as Term[]).map((k) => <T key={k} t={k}>{glossary[k].word}</T>)}</p>
      </section>
      <button type="button" className="plain" onClick={quit}>Leave for the start screen</button>
    </main>
  );
}

function Saves() {
  const s = useGame();
  const { save, saves, stored, message, adopt } = useUi();
  const [cloud, setCloud] = useState(cloudStatus());
  const [text, setText] = useState('');
  const [note, setNote] = useState('');
  useEffect(() => onCloudStatus(() => setCloud(cloudStatus())), []);
  const cloudLine = { connecting: 'Looking for your Claude account…', unavailable: 'Not available here. Open the game in Claude, signed in, to use it.', idle: 'Ready. It saves at the end of every week.', saving: 'Saving to your Claude account…', saved: 'Saved to your Claude account. Only you can see it, and it follows you to other phones.', error: cloud.message ?? '' }[cloud.state];

  const copy = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(exportText(s));
      setNote('Copied. Paste it somewhere safe.');
    } catch {
      setText(exportText(s));
      setNote('Couldn’t copy by itself. The text is in the box: select it all and copy it.');
    }
  };
  const load = (): void => {
    const r = parseSave(text);
    if (r.ok) adopt(r.state);
    else setNote(r.error);
  };

  return (
    <section className="saves">
      <h2>Saves</h2>
      <p>{stored ? 'Every move is saved on this phone.' : 'This browser won’t keep saves on the phone. Use the cloud or the save text.'}</p>
      <p><b>Cloud:</b> {cloudLine}</p>
      <div className="opts">
        <button type="button" onClick={() => void cloudSave(s)} disabled={cloud.state === 'saving' || cloud.state === 'connecting'}>Save to the cloud now</button>
        {SLOT_IDS.filter((id) => id !== 'autosave').map((id) => { const m = saves[id]; return <button key={id} type="button" onClick={() => void save(id)}>Save {id.slice(-1)}<small>{m ? `Replaces ${saveLabel(m).toLowerCase()}` : 'Empty'}</small></button>; })}
      </div>
      <p className="quiet" role="status">{message}</p>
      <details>
        <summary>Move a game by copy and paste</summary>
        <button type="button" className="plain" onClick={() => void copy()}>Copy this game as text</button>
        <label htmlFor="save-text">Save text</label>
        <textarea id="save-text" rows={3} value={text} onChange={(e) => setText(e.target.value)} />
        <button type="button" className="plain" disabled={!text.trim()} onClick={load}>Open this game, and leave the one you’re in</button>
        <p className="quiet" role="status">{note}</p>
      </details>
    </section>
  );
}
