import { useState } from 'react';
import { Window } from '../parts/Window';
import { SLOT_IDS, type SaveMeta } from '../../persistence/saves';
import { useUi } from '../store';

const when = (iso: string): string => new Date(iso).toLocaleString('en-CA', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
const label = (m: SaveMeta): string => (m.over ? 'Finished game' : `Week ${m.week} of 10`);

export function Start() {
  const { saves, cloud, start, resume, message } = useUi();
  const [sure, setSure] = useState(false);
  const auto = saves.autosave;
  // The cloud copy is only worth offering first when it's ahead of what's on this phone.
  const cloudAhead = cloud !== null && (!auto || Date.parse(cloud.savedAt) > Date.parse(auto.savedAt) + 5000);
  const underway = (auto && !auto.over) || (cloudAhead && !cloud?.over);
  const main = cloudAhead && cloud ? { from: 'cloud' as const, m: cloud } : auto ? { from: 'autosave' as const, m: auto } : null;
  const slots = SLOT_IDS.filter((id) => id !== 'autosave' && saves[id]);

  return (
    <main className="room start">
      <Window week={1} />
      <div className="page desk">
        <h1>Ottawa: Prime Minister</h1>
        <p className="lead">It’s January. You’ve staked your government on one bill, and you’re two votes short. You have ten weeks, five days a week, and more people who need you than days to give them.</p>
        {main && underway ? (
          <>
            <button type="button" className="main" onClick={() => void resume(main.from)}>Carry on, {label(main.m).toLowerCase()}<small>{main.from === 'cloud' ? 'From your Claude account' : 'From this phone'}, {when(main.m.savedAt)}</small></button>
            <button type="button" className="plain" onClick={() => (sure ? start() : setSure(true))}>{sure ? 'Yes, replace the game in progress' : 'Start again from January'}</button>
          </>
        ) : (
          <button type="button" className="main" onClick={start}>Take the job</button>
        )}
        {main && !underway && <button type="button" className="plain" onClick={() => void resume(main.from)}>Look back at your last game</button>}
        {slots.map((id) => { const m = saves[id]; return m && <button key={id} type="button" className="plain" onClick={() => void resume(id)}>Open save {id.slice(-1)}: {label(m).toLowerCase()}, {when(m.savedAt)}</button>; })}
        <p className="quiet" role="status">{message}</p>
        <p className="quiet">Everyone in this game is made up. The rules of Parliament aren’t.</p>
      </div>
    </main>
  );
}
