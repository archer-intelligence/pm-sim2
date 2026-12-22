// What you could make a season about. Three at a time. The ones you don't pick get worse by themselves.
import { live, PASSED } from '../../engine/parliament/bills';
import { heatWord, inRegion } from '../../engine/term/opinion';
import type { FileId, GameState, Priority, RegionId } from '../../engine/types';
import { coldest, REGION } from './asks-country';
import { num } from '../base/build';
import { feels, season, table } from './world';

const start = (s: GameState): number => s.term?.season.start ?? 0;
const lawThisSeason = (f: FileId) => (s: GameState): boolean => (s.term?.bills ?? []).some((b) => b.file === f && ['senate', ...PASSED].includes(b.stage) && b.log.some((l) => l.week >= start(s) && l.text.startsWith('Third reading:')));
const LAWS: [FileId, string, string][] = [
  ['housing', 'A home you can pay for', 'Rent’s up, and so’s everyone’s kid, back in the basement.'],
  ['health', 'A doctor who picks up', 'Six million people haven’t got a family doctor. They’ve all got a cousin who votes.'],
  ['cost', 'The price of a week', 'It’s the first thing they say and the last thing they say. In the middle they say “lettuce”.'],
  ['trade', 'Work that stays here', 'Washington changes its mind by post. Somebody in Windsor finds out at breakfast.'],
  ['energy', 'Build it, and breathe', 'Half the country wants the wire strung, half wants the smoke gone, and it’s the same half.'],
  ['justice', 'Safe on the way home', 'The glazier in Surrey’s bought a boat.'],
  ['immigration', 'A system that answers', 'There’s a surgeon driving you to the airport.'],
  ['democracy', 'A government you can see into', 'They don’t think you’re lying. They think you *would*.'],
];

export const priorities: Priority[] = [
  ...LAWS.map(([file, name, line]): Priority => ({
    id: `law.${file}`, file, name, why: (s) => `${line} ${heatWord(s.term?.files[file] ?? 0)}.`, how: 'Get a bill on it through the House before the season ends.',
    when: (s) => season(s) !== 'summer' || (s.term?.bills ?? []).some((b) => b.file === file && live(b) && b.stage === 'ready3'), done: lawThisSeason(file),
  })),
  ...(Object.keys(REGION) as RegionId[]).map((r): Priority => ({
    id: `region.${r}`, region: r, name: `Be seen in ${REGION[r]}`, why: (s) => (inRegion(s, r) < -1 ? 'They’re angry with you there, and they’ve got reasons with dates on them.' : 'They haven’t seen you. They’ve seen your plane.'), how: 'Go twice before the season ends.',
    when: (s) => coldest({ ...s, term: s.term && { ...s.term, agenda: [] } }) === r, done: (s) => num(s, `trips.${r}`) - num(s, `trips.${r}.from`) >= 2,
  })),
  { id: 'caucus', name: 'Your own side', why: (s) => (Math.min(table(s, 'sunday'), table(s, 'ledger'), table(s, 'dirt')) < -1 ? 'One of the three tables has stopped saving you a seat.' : 'They’re fine. Bernie would like you to hear how she says that word.'), how: 'End the season with none of the three caucus groups worse than “watching you”.', when: () => true, done: (s) => Math.min(table(s, 'sunday'), table(s, 'ledger'), table(s, 'dirt')) >= -0.6 },
  { id: 'word', name: 'Keep your word', why: (s) => { const n = s.commitments.filter((p) => p.status === 'open').length; return n === 0 ? 'You’ve no promises open. It’s an odd sort of year to brag about it.' : `You’ve ${n} ${n === 1 ? 'promise' : 'promises'} open. Every one’s in Carol’s notebook.`; }, how: 'Get to the end of the season without breaking a promise.', when: (s) => s.commitments.some((p) => p.status === 'open'), done: (s) => !s.commitments.some((p) => p.status === 'broken' && p.due >= start(s)) },
  { id: 'premiers', name: 'The premiers', why: (s) => (['kessler', 'archambault', 'delaney', 'mosher', 'thorburn', 'holtby'].filter((p) => feels(s, p) < -3).length >= 3 ? 'Three of them have started agreeing with each other. That’s never about you being right.' : 'They run the hospitals, the schools and the roads. You run the mint.'), how: 'Meet three of them, or send someone, before the season ends.', when: () => true, done: (s) => num(s, 'premiersMet') - num(s, 'premiersMet.from') >= 3 },
];
