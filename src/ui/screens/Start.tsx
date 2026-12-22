import { useState } from 'react';
import type { Start as How } from '../../game';
import { SLOT_IDS, type SaveMeta } from '../../persistence/saves';
import { dateOf, monthYear } from '../parts/bits';
import { Window } from '../parts/Window';
import { useUi } from '../store';

const when = (iso: string): string => new Date(iso).toLocaleString('en-CA', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
export const saveLabel = (m: SaveMeta): string => (m.over ? 'Finished game' : m.week > 10 ? `${dateOf(m.week).split(' ')[0]} ${dateOf(m.week).split(' ')[1]}, ${monthYear(m.week).split(' ')[1]}` : `Week ${m.week} of 10`);
const carry = (m: SaveMeta): string => (m.week > 10 ? saveLabel(m) : saveLabel(m).toLowerCase());

const OTHER: { id: How; name: string; text: string }[] = [
  { id: 'april', name: 'Skip to April', text: 'The bill passed, just. You have a four-seat majority and two and a half years. Good if you’ve done the winter already.' },
  { id: 'hung', name: 'A hung Parliament', text: 'The hard one. You have the most seats, and not enough of them. Every vote is a phone call to someone who’d like your job.' },
];

export function Start() {
  const { saves, cloud, start, resume, message } = useUi();
  const [sure, setSure] = useState<How | null>(null);
  const auto = saves.autosave;
  // The cloud copy is only worth offering first when it's ahead of what's on this phone.
  const cloudAhead = cloud !== null && (!auto || Date.parse(cloud.savedAt) > Date.parse(auto.savedAt) + 5000);
  const underway = (auto && !auto.over) || (cloudAhead && !cloud?.over);
  const main = cloudAhead && cloud ? { from: 'cloud' as const, m: cloud } : auto ? { from: 'autosave' as const, m: auto } : null;
  const slots = SLOT_IDS.filter((id) => id !== 'autosave' && saves[id]);
  const begin = (how: How): void => { if (underway && sure !== how) setSure(how); else start(how); };

  return (
    <main className="room start">
      <Window week={1} />
      <div className="page desk">
        <h1>Ottawa: Prime Minister</h1>
        <p className="lead">It’s January. You’ve staked your government on one bill, and you’re two votes short. Get through the next ten weeks and the country’s yours to run until October 2029, or until somebody stops you.</p>
        {main && underway ? (
          <>
            <button type="button" className="main" onClick={() => void resume(main.from)}>Carry on, {carry(main.m)}<small>{main.from === 'cloud' ? 'From your Claude account' : 'From this phone'}, {when(main.m.savedAt)}</small></button>
            <button type="button" className="plain" onClick={() => begin('winter')}>{sure === 'winter' ? 'Yes, replace the game in progress' : 'Start again from January'}</button>
          </>
        ) : (
          <button type="button" className="main" onClick={() => begin('winter')}>Take the job</button>
        )}
        {main && !underway && <button type="button" className="plain" onClick={() => void resume(main.from)}>Go back to your last game</button>}
        {slots.map((id) => { const m = saves[id]; return m && <button key={id} type="button" className="plain" onClick={() => void resume(id)}>Open save {id.slice(-1)}: {carry(m)}, {when(m.savedAt)}</button>; })}
        <section className="starts">
          <h2>Or start later</h2>
          {OTHER.map((o) => <button key={o.id} type="button" onClick={() => begin(o.id)}><b>{sure === o.id ? 'Yes, replace the game in progress' : o.name}</b><span>{o.text}</span></button>)}
        </section>
        <p className="quiet" role="status">{message}</p>
        <p className="quiet">Everyone in this game is made up, and so are the ridings. The rules of Parliament aren’t.</p>
      </div>
    </main>
  );
}
