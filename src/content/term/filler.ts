import type { Filler, GameState } from '../../engine/types';
import { is, num } from '../base/build';
import { season, sitting, writSoon } from './world';

const F = (outlet: string, text: string, deck: string, when: (s: GameState) => boolean = () => true, lead = false): Filler => ({ term: true, outlet, text, deck, when, ...(lead ? { lead } : {}) });
const heat = (f: 'housing' | 'health' | 'cost' | 'trade' | 'energy' | 'justice' | 'immigration' | 'democracy', over = 55) => (s: GameState): boolean => (s.term?.files[f] ?? 0) > over;

/** Ordinary news for the years after the first winter. Some of it's only there because of something you did. */
export const termFiller: Filler[] = [
  F('standard', 'Province closes its fourth emergency room this summer', 'The sign says “Back at 8”. It doesn’t say which 8.', heat('health')),
  F('standard', 'One-bedroom, no pets, no stove', 'A listing in Vancouver drew three hundred applicants. Two of them were lawyers for the others.', heat('housing')),
  F('prairie', 'A week’s groceries, a week’s wages', 'The *Ledger* sent a reporter to buy the same eleven things as in 2021. She came back with seven.', heat('cost')),
  F('standard', 'Second shift cut at Windsor plant', 'The announcement was made by video. The mute button was involved.', heat('trade')),
  F('prairie', 'Smoke again', 'The forecast for Saturday is “brown”.', (s) => season(s) === 'summer'),
  F('standard', 'Hardware store window broken for ninth time', '“The tenth one’s free,” says the owner, who isn’t laughing.', heat('justice')),
  F('fleuve', 'Délais d’immigration : « Je suis chirurgien, je livre des sushis »', 'He was a surgeon. The sushi was very precisely arranged.', heat('immigration')),
  F('standard', 'Access request returns 900 black pages', 'Page 340 is, on close inspection, slightly less black.', heat('democracy')),
  F('harbour', 'Ferry late again', 'Passengers were given a voucher for the ferry.', () => true),
  F('fleuve', 'Archambault garde sa date', 'The Premier has a date for a referendum. He’s shown it to his dog.', () => true),
  F('prairie', 'Moose in Saskatoon pharmacy “just looking”', 'It left by the front door and took nothing. Staff say it was more polite than Tuesdays.'),
  F('harbour', 'Man returns library book, 1981', 'The fine was $2,140. The book was about punctuality.'),
  F('standard', 'Senate debates its own clock', 'It’s four minutes slow. A committee’s been struck. The clock hasn’t.', sitting),
  F('fleuve', 'La Poutine de la discorde', 'Two towns both claim to have invented it. A third has filed as an intervenor.'),
  F('prairie', 'Curling club votes to stay a curling club', 'It passed on the last rock.'),
  F('standard', 'Conservatives test new slogan', 'It’s “Enough”. The previous one was “Enough Already”.', (s) => !writSoon(s)),
  F('standard', 'All parties deny being ready for an election', 'All parties have ordered the buses.', writSoon, true),
  F('prairie', 'Canada jay sighted on lawn of Parliament', 'It took a sandwich from a tourist. It is, legally, allowed to.', (s) => is(s, 'jay', true)),
  F('fleuve', 'Le huard : une insulte', 'Day eleven of the national bird debate. There has been a march.', (s) => is(s, 'jay', 'loon')),
  F('harbour', 'Nobody knows why the trucks stopped lining up', 'Nobody’s complaining.', (s) => s.done.ohio?.choice === 'quiet'),
  F('standard', 'Sixty apartments, one river view', 'The first tenants have moved in at 24 Sussex. One’s asked about the draft.', (s) => is(s, 'sussex', 'homes')),
  F('standard', 'The mice have a lawyer', 'Demolition at 24 Sussex is paused for a species nobody expected.', (s) => is(s, 'sussex', 'plain')),
  F('standard', 'Who’s at the big table', 'The Riviera has put in a longer one. The manager says it’s “for functions”.', (s) => num(s, 'plot') >= 5),
  F('prairie', 'Girl, 11, fixes combine', '“It was the door,” she said.', (s) => is(s, 'repair', true)),
  F('standard', 'House spends nineteenth day on ferry', 'A member read the safety card. There were follow-up questions.', (s) => is(s, 'frozen'), true),
  F('standard', 'Average rent hits another record', 'The last record held for nineteen days.'),
];
