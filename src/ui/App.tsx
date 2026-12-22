import { Country } from './screens/Country';
import { Ending, Fallen, Vote } from './screens/Finale';
import { EventSheet } from './screens/EventSheet';
import { House } from './screens/House';
import { Menu } from './screens/Menu';
import { People, PersonSheet } from './screens/People';
import { Qp } from './screens/Qp';
import { Meeting, Result } from './screens/Scene';
import { Start } from './screens/Start';
import { Today } from './screens/Today';
import { Wrap } from './screens/Wrap';
import { TermCard } from './parts/bits';
import { useUi, type Tab } from './store';

const TABS: { id: Tab; name: string }[] = [{ id: 'today', name: 'Today' }, { id: 'house', name: 'House' }, { id: 'people', name: 'People' }, { id: 'country', name: 'Country' }];

export function App() {
  return <><Screen /><TermCard /></>;
}

function Screen() {
  const { ready, game, playing, tab, sheet, go } = useUi();
  if (!ready) return <main className="room" aria-busy="true" />;
  if (!game || !playing) return <Start />;
  // The menu and people can be opened from anywhere without losing your place.
  if (sheet?.kind === 'menu') return <Menu />;
  if (sheet?.kind === 'person') return <PersonSheet id={sheet.id} />;
  switch (game.phase) {
    case 'scene': return game.scene?.kind === 'ask' ? <Meeting id={game.scene.id} /> : <Result />;
    case 'qp': return <Qp />;
    case 'wrap': return <Wrap />;
    case 'vote': return <Vote />;
    case 'fallen': return <Fallen />;
    case 'over': return <Ending />;
    case 'week': break;
  }
  if (sheet?.kind === 'event') return <EventSheet id={sheet.id} />;
  return (
    <div className="room">
      {tab === 'today' && <Today />}
      {tab === 'house' && <House />}
      {tab === 'people' && <People />}
      {tab === 'country' && <Country />}
      <nav aria-label="Main">
        {TABS.map((t) => <button key={t.id} type="button" aria-current={t.id === tab ? 'page' : undefined} onClick={() => go(t.id)}>{t.name}</button>)}
      </nav>
    </div>
  );
}
