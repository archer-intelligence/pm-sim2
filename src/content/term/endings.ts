// How it ends when it isn't the first winter that ends it: the country, the caucus, or you.
import { PASSED } from '../../engine/parliament/bills';
import { measuresOf } from '../../engine/parliament/division';
import type { Effect, Ending, GameState, TermContent } from '../../engine/types';
import { epilogue as first12 } from '../base/endings';
import { brokenVows, inc, is, mem, news, num, set } from '../base/build';
import { feel, feels, inCabinet, nameOf, partyNow, theRival, world } from './world';

const passed = (s: GameState) => (s.term?.bills ?? []).filter((b) => PASSED.includes(b.stage) || b.stage === 'senate');
const kept = (s: GameState): number => s.commitments.filter((p) => p.status === 'kept').length;
const seats = (s: GameState): number => s.term?.results?.seats.LPC ?? 0;
const them = (s: GameState): number => s.term?.results?.seats.CPC ?? 0;
const years = (s: GameState): string => { const n = Math.max(1, Math.round(s.week / 52)); return ['', 'a year', 'two years', 'three years'][n] ?? `${n} years`; };
const E = (id: string, title: string, text: Ending['text']): Ending => ({ id, title, text });

export const termEndings: Record<string, Ending> = {
  majority: E('majority', 'Again', (s) => `They call it at 9:41, Eastern. ${seats(s)} seats. In the ballroom they’ve started singing something, and nobody knows the second verse.\n\nYou’re not in the ballroom. You’re in the kitchen behind it, where there’s a phone on the wall, and Meredith Stroud is on it. “Congratulations,” she says. “I had a much better speech for the other thing.” ${is(s, 'paired') ? 'There’s a silence that has her father in it. “Thank you,” she says. “For the cold.”' : 'She means it. She always did.'}\n\nThen somebody opens the door, and it’s very loud, and Bernie’s holding your coat.`),
  minority: E('minority', 'Enough of you', (s) => `${seats(s)} seats. She’s got ${them(s)}. It isn’t a majority. It’s what a country says when it’s made up its mind to keep an eye on you.\n\nTamsin Oakes calls at midnight. Luc-Olivier calls at five past. They both open with “Congratulations,” and close with a number.\n\nOdile’s already got a pencil out. “I can work with this,” she says. She looks ten years younger.`),
  second: E('second', 'The other speech', (s) => `There are two speeches. Teo wrote one of them and couldn’t write the other, so you wrote it yourself, in the car, on the back of a riding map.\n\n${seats(s)} seats. She’s got ${them(s)}. By custom you could stay on, and meet the House, and make them put you out. You look at the number for a while. You go down and give the speech in the car’s handwriting.\n\nAfterward you shake every hand in the room. It takes two hours. ${is(s, 'paired') ? 'When you get home there’s an envelope, by hand, no letterhead. *You’d have made a fine Leader of the Opposition,* it says. *I’d have hated it. M.*' : 'At the end, the only ones left are you, Bernie, and a man stacking chairs, so you stack some chairs.'}`),
  toppled: E('toppled', 'By secret ballot', (s) => `It’s the box you’ll remember: that somebody cut the slot too narrow, and every one of them had to push.\n\n${nameOf(s, theRival(s))} finds you by the elevators. “I’m sorry,” ${mpThey(s)} says, and you can see it’s true, and that it won’t make any difference by supper.\n\nBy law you’re gone that day. Hollis walks you out by the side door. “It’s raining,” they say, and give you their umbrella. It’s the only thing they’ve ever given you. You’ve still got it.`),
  stoodDown: E('stoodDown', 'While they were still asking you to stay', (s) => `You do it on a Thursday. No one leaked it, because you’d told no one, except your mother, who said, “Good.”\n\nYou’ve been Prime Minister for ${years(s)} past that winter. ${passed(s).length > 2 ? `There are ${passed(s).length} laws with your name near them.` : 'There’s less to show for it than you’d planned. There’s always less than you’d planned.'} You read out some names. You leave out the ones who’d hate it.\n\nOn the way to the car Noor Vasquez-Hale puts her recorder in her pocket. “What are you going to do now?” You’ve honestly no idea. It’s wonderful.`),
};
const mpThey = (s: GameState): string => (world().term.traits[theRival(s)]?.woman ? 'she' : 'they');

const pick = (s: GameState, who: string, good: string, mixed: string, bad: string): string => (feels(s, who) >= 5 ? good : feels(s, who) >= -3 ? mixed : bad);
const won = (s: GameState): boolean => s.ending === 'majority' || s.ending === 'minority';

/** The ministers you came to know after the first winter, and the twelve again, if you kept governing. */
export const termEpilogue: TermContent['epilogue'] = {
  winifred: (s) => (inCabinet(s, 'winifred') ? (passed(s).some((b) => b.measures.includes('licence')) ? 'One licence. She keeps the first one issued on her wall. It belongs to a nurse in Bathurst who works Tuesdays in Campbellton.' : pick(s, 'winifred', 'Still does clinic on the second Friday. Still won’t move it, not for the next one, either.', 'Went back to Winnipeg. Has opinions about alignment.', 'Went back to Winnipeg. Tells the residents about you, under “complications”.')) : 'Runs six hundred beds in Vancouver. Somebody asked her if she missed it. She was in the middle of something.'),
  raymond: (s) => pick(s, 'raymond', 'Got a deal with his initials on it. They’re on page 212. He’ll show you.', 'Back in auto parts. He says it’s politics with better parking.', 'Tells a story in Ohio about a Prime Minister who wouldn’t come to the phone.'),
  bronagh: (s) => (passed(s).some((b) => b.measures.includes('grid') || b.measures.includes('fast-track')) ? 'Built one large thing. She drives out to look at it. She says it hums.' : pick(s, 'bronagh', 'Hasn’t built the large thing yet. She sends you drawings.', 'Went back to Edmonton. Both sides now think she was a spy for you.', 'Wrote a book on why nothing gets built. You’re the index.')),
  etienne: (s) => (is(s, 'bench', 'etienne') ? 'Ruled against you four times, in prose so good you had to read it twice. He sends a card at Christmas. It’s unsigned, for propriety.' : pick(s, 'etienne', 'Finally lost his temper, once, at a parking ticket. He says it was wonderful.', 'Still writes judgments for cases that never happened. In one of them you’re the respondent.', 'Went back to Laval, and to prosecuting. He’s said to be very, very calm.')),
  harleen: (s) => (s.ending === 'toppled' && theRival(s) === 'harleen' ? 'Is Prime Minister. She’s forty, or nearly. She kept your chair and had it raised.' : pick(s, 'harleen', 'Says you were the first one to put her in the front of the picture, and the last one who had to.', 'Will run next time. Her logo’s better now.', 'Ran against your record. It was a very good campaign. You voted for her anyway.')),
  lionel: (s) => pick(s, 'lionel', 'Retired at the top, was asked not to, and slept the whole flight home.', 'Was sent to one last state funeral. He says it was the best yet.', 'Retired. He says he didn’t hear why. It was the left side.'),
  marguerite: (s) => (is(s, 'tap') ? 'Burned the letter she’d dated and never signed. She did it in Prince Albert, in a barrel, with company.' : pick(s, 'marguerite', 'Went back to the other side of the table. She says it’s easier when you know who built the table.', 'Signed the letter. There was nothing in it about you, and she told you so.', 'Signed the letter. She left the jar.')),
  desmond: (s) => pick(s, 'desmond', 'Became Speaker after all. He does the voice full-time now.', 'Went home to Bonavista. Runs the town council by the Standing Orders. They’ve never been so orderly, or so tired.', 'Doesn’t do the voices any more. His grandkids have asked.'),
  // The people from that first winter, once you'd had years with them
  bernie: (s) => (feels(s, 'bernie') >= 9 ? 'Has a photo of herself dancing, in Sudbury, at 2:15 on a Saturday. She keeps the phone you gave back to her in a drawer, off.' : first12.bernie?.(s) ?? ''),
  teo: (s) => (is(s, 'teoGone') ? 'Passed the bar on the first try. He texted you the word “lawyer” with eleven exclamation marks, and then a second text, apologizing for the exclamation marks.' : is(s, 'teoLetter') ? 'Got his letter. It says he ate standing up. It says some other things. The dean had it laminated.' : first12.teo?.(s) ?? ''),
  anjali: (s) => (is(s, 'misled', 'out') ? 'Teaches a class on evidence. She brings a photocopy. She’s never said whose initials those are, and nobody’s ever had to ask.' : is(s, 'corrected') ? 'Heard you correct the record on the radio, in a parking lot. She sat there till it was over. Then she went in and bought milk.' : first12.anjali?.(s) ?? ''),
  hollis: (s) => (is(s, 'newClerk', 'stayed') ? 'Stayed until the election because you asked. The dog waited. They’re both in the garden now.' : is(s, 'newClerk', 'good') ? 'Was replaced by somebody who argues. Reads about it in the paper, in the garden, with what a neighbour described as “a sort of smile”.' : first12.hollis?.(s) ?? ''),
  odile: (s) => (s.ending === 'toppled' ? 'Read out the count herself. She’s been asked if it was the worst one. She says it was the only one she ever hoped she’d got wrong.' : pick(s, 'odile', 'Never lost a vote she said she’d win. She’d like that on a mug. You had it put on a mug.', 'Went back to being a principal. The kids say she can tell. They don’t say what.', 'Still counts things. Stairs, mostly. She doesn’t talk about your years; she’ll tell you the number.')),
  farida: (s) => pick(s, 'farida', 'Let her arbitrator’s licence lapse, finally. She says she didn’t need the exit.', 'Renewed her licence in January, like always. This time she used it.', 'Is back at the table in the hotel by the airport. She’s asked them not to put your picture in the lobby.'),
  julian: (s) => (s.ending === 'toppled' && theRival(s) === 'julian' ? 'Is Prime Minister. He was four minutes early to the swearing-in. He’s asked for the number to stay off the plaque: 209.' : partyNow(s, 'julian') !== 'LPC' ? 'Sits as an independent, and is writing a book. It’s called *212*. There’s a chapter you’d like.' : s.term?.stories.lunch?.end === 'kept' ? 'Ran for leader after you were done, and said in the first line of his first speech that you’d once told him to go back to work.' : pick(s, 'julian', 'Ran after you’d gone, and not one day before. He’d like that noted.', 'Is still waiting. He’s bought a very good chair to do it in.', 'Ran against you without ever saying your name. He said “the previous approach” forty-one times.')),
  solange: (s) => pick(s, 'solange', 'Went home to Baie-Sainte-Odile, and they made her Premier-in-waiting of the grocery store. She takes questions by the frozen peas.', 'Is thinking about running for premier. She’s been thinking about it very loudly.', 'Went home. The frozen food aisle’s the coldest it’s ever been, and she says that’s partly you.'),
  carol: (s) => (is(s, 'page.carol') ? 'Has one page missing from the notebook. When people ask, she says it’s out on loan.' : pick(s, 'carol', `Kept: ${kept(s)}. Didn’t: ${brokenVows(s)}. She’s put a small star beside it. She won’t say what the star’s for.`, `Kept: ${kept(s)}. Didn’t: ${brokenVows(s)}. She doesn’t comment on it. She just leaves it open.`, 'Started a new notebook. It says NEXT ONE on the cover.')),
  devon: (s) => (inCabinet(s, 'devon') ? 'Was in cabinet for exactly long enough to find out what it’s like. He still wants it. He’s stopped saying when.' : pick(s, 'devon', 'Will be Prime Minister. He’s working on the second thing you told him. He says it’s the hard one.', 'Is thirty-seven, prepared and slightly less impatient. He brings his own coffee.', 'Still makes it the way you take it, out of habit, and then drinks it himself, looking annoyed.')),
  mosher: (s) => pick(s, 'mosher', 'Named a rest stop after you, on the 104, near Amherst. It’s got a very good chowder.', 'Still calls from the truck. It’s a newer truck.', 'Has a story about you he only tells in the truck.'),
  stroud: (s) => (is(s, 'paired') ? (won(s) ? 'Stepped down that winter. She spoke for four minutes, and one of them was about somebody who once had a cold.' : 'Is Prime Minister. In her first week one of your MPs’ mothers took sick, and nobody had to ask.') : won(s) ? 'Is staying on. “I’ve nearly got the hang of you,” she wrote.' : s.ending === 'second' ? 'Is Prime Minister. She phoned after a month. “Did it ever get quieter?” she said. You said no. “No,” she agreed.' : 'Is practising looking sorry. She’s going to need it for your successor.'),
};

const STORY_ORDER = ['papers', 'sixteen', 'lunch', 'aisle'];
export function termLegacy(s: GameState): string[] {
  const out: string[] = [];
  const c = world();
  const real = passed(s).filter((b) => b.stage === 'law');
  const paper = passed(s).filter((b) => b.stage !== 'law');
  for (const b of real.slice(0, 5)) { const m = measuresOf(c, b)[0]; out.push(`The ${b.title} is the law of the land${b.soft.length > 0 ? ', a bit thinner than you’d drawn it' : ''}. ${m ? `It’s for ${m.wins}. It’ll outlast your picture in the hallway.` : ''}`); }
  if (real.length > 5) out.push(`And ${real.length - 5} more like it.`);
  if (paper.length > 0) out.push(`${paper.length === 1 ? `The ${paper[0]?.title}` : `${paper.length} more bills`} got through the House, and ${paper.length === 1 ? 'was' : 'were'} still finding ${paper.length === 1 ? 'its' : 'their'} feet when you left. Somebody else will cut that ribbon.`);
  if (passed(s).length === 0) out.push('You passed no laws of your own after that first winter. It’s been written about, in a short article.');
  for (const id of STORY_ORDER) { const end = s.term?.stories[id]?.end; const q = c.term.stories.find((x) => x.id === id); if (end && q?.endings[end]) out.push(q.endings[end] ?? ''); }
  if (is(s, 'tap')) out.push('There’s a tap running, in a kitchen, and the people who drink from it are the people who run it.');
  if (is(s, 'jay', true)) out.push('Canada has a national bird. It’s grey, it stays all winter, and it took your sandwich.');
  if (is(s, 'sussex', 'homes')) out.push('At 24 Sussex Drive there’s a bus driver with a view of the river, and a draft.');
  if (is(s, 'sussex', 'fixed')) out.push('24 Sussex Drive has walls with nothing in them. You never lived there.');
  if (is(s, 'bigPlanes')) out.push('There are fourteen yellow planes in Calgary with their engines warm.');
  if (is(s, 'bench', 'good')) out.push('There’s a judge on the Supreme Court whom every lawyer in the country calls “the good one”.');
  if (is(s, 'office')) out.push('The passport office in Marten Lake is open Tuesdays to Saturdays.');
  const k = kept(s); const b = brokenVows(s);
  out.push(`You kept ${k} ${k === 1 ? 'promise' : 'promises'} and broke ${b}. ${b === 0 ? 'Carol checked.' : k > b ? 'Most people do worse.' : 'They’ve all got the dates.'}`);
  const did = (s.term?.past ?? []).filter((p) => p.done).length; const of = (s.term?.past ?? []).length;
  if (of > 0) out.push(`You said ${of} things mattered, one season or another, and got to ${did} of them.`);
  return out;
}

/** The Monday after Easter, with the winter behind you. */
export function termOpening(s: GameState, skipped: boolean): Effect[] {
  const why = { carried: 'You carried the homes bill with votes to spare.', byOne: 'You carried the homes bill by a hair.', bought: 'You carried the homes bill, and paid the NDP for it.', free: 'You lost the homes bill, and stayed.', pulled: 'You pulled the homes bill off the table.' }[s.flags.winter as string];
  const good = ['carried', 'byOne', 'bought'].includes(String(s.flags.winter));
  // Bernie had an offer. Unless you asked her to stay, she took it once the vote was done.
  const bank = s.done['bernie-offer'] && !is(s, 'bernieStayed');
  return [
    ...(bank ? [set('bernieGone', true)] : []),
    ...(why && !skipped ? [feel(good ? 1.4 : -1.2, 50, why)] : skipped ? [feel(1, 50, 'You carried the homes bill.')] : []),
    ...(is(s, 'strike', 'legislated') ? [feel(-0.7, 50, 'Ordered the rail crews back to work.')] : is(s, 'strike', 'settled') ? [feel(0.6, 40, 'Settled the rail strike at the table.')] : []),
    ...(skipped ? [mem('carol', 'favour', 4, 'You reopened my passport office.'), mem('devon', 'favour', 3, 'You found me something, in the end. It has a folder.'), mem('solange', 'defended', 6, 'You took my bill all the way to the vote.'), mem('julian', 'overruled', -4, 'I lost to you by 212 ballots.'), mem('bernie', 'favour', 2, 'We’re still here. It’s April.'), mem('mosher', 'favour', 2, 'You came to Halifax when you said you would.')] : []),
    ...(s.term?.hung ? [news('standard', 'By-elections cost Liberals their majority', 'The Prime Minister wakes up with 169 seats. The number they need is 172.', 99), mem('oakes', 'overruled', -1, 'You need us now. It’s a nice feeling. For us.')] : [news('standard', 'Spring session opens', `The homes bill’s ${good || skipped ? 'done' : 'gone'}. The Prime Minister’s asked, for the first time in a while, what’s next.`, 90)]),
    ...(num(s, 'plot') > 4 ? [inc('plot', -1)] : []),
  ];
}

