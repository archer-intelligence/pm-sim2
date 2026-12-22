// Things you can always give a day to while the House sits: votes, hours, drafters, senators and the caucus.
import { inHouse, ready } from '../../engine/parliament/bills';
import { measuresOf } from '../../engine/parliament/division';
import { inParty } from '../../engine/people/roster';
import { rival, unhappiest } from '../../engine/people/cabinet';
import type { Ask, Bill, GameState, Id, Member } from '../../engine/types';
import { cap, inc, is, mem, num, set, snub } from '../base/build';
import { doubters, feel, feels, first, heat, inCabinet, inCaucus, mp, nameOf, policy, sitting, TERM_WEEKS, theRival, they, vary, world } from './world';

const bills = (s: GameState): Bill[] => s.term?.bills ?? [];
const drafting = (s: GameState): Bill | undefined => bills(s).find((b) => b.stage === 'drafting' && b.left > 1);
const inSenate = (s: GameState): Bill | undefined => bills(s).find((b) => b.stage === 'senate' && !b.moment);
const unheard = (s: GameState): Bill | undefined => bills(s).find((b) => !b.consulted && (b.stage === 'drafting' || inHouse(b)) && measuresOf(world(), b).some((m) => m.consult));
const waiting = (s: GameState): boolean => bills(s).some((b) => b.stage === 'second' || b.stage === 'third');
const soon = (s: GameState): Bill | undefined => ready(s).find((b) => !b.moment) ?? bills(s).find((b) => b.stage === 'second' || b.stage === 'third');
/** Whoever on your own benches likes you least and hasn't got a job. */
const sorest = (s: GameState): Member | undefined => inParty(s, world(), 'LPC').filter((m) => !inCabinet(s, m.id) && m.id !== 'pm' && m.id !== 'speaker' && feels(s, m.id) < -1.5).sort((a, b) => feels(s, a.id) - feels(s, b.id))[0];
const sad = (s: GameState): Id | null => unhappiest(s, world());

export const parliamentAsks: Ask[] = [
  {
    id: 't.sheet', who: () => 'odile', weeks: TERM_WEEKS, repeats: true, every: 2, when: (s) => soon(s) !== undefined && inCaucus(s, 'odile'),
    label: (s) => `Go through the sheet on the ${soon(s)?.title ?? 'bill'}`,
    pitch: vary(2, ['“I’ve got names. I’d like to have reasons.” A day of calls, and her guesses get a lot closer to the truth.', '“Come and be charming at people. It’s cheaper than bridges.” You’ll know who’s really where.', '“I’ve got a question mark beside eleven of them. I hate a question mark.”']),
    body: (s) => { const b = soon(s); const d = b ? doubters(s, b).slice(0, 2).map((id) => nameOf(s, id)) : []; return d.length > 0 ? `Thirty-four calls. ${d.join(' and ')} ${d.length > 1 ? 'take' : 'takes'} the longest. By four o’clock Odile has changed nine names and rubbed a hole in the paper at one of them. “That’s real, now,” she says. “You can plan on that.”` : 'Thirty-four calls, and every one of them ends with somebody asking after your mother. “That’s what solid sounds like,” says Odile. She sounds nearly disappointed.'; },
    effects: (s) => { const b = soon(s); return [{ t: 'sharpen' }, ...(b ? doubters(s, b).slice(0, 3).map((id) => mem(id, 'favour', 1.5, 'You called, and you let me talk.')) : [])]; },
  },
  {
    id: 't.drafters', who: policy, weeks: TERM_WEEKS, repeats: true, every: 3, when: (s) => drafting(s) !== undefined,
    label: (s) => `Sit with the drafters on the ${drafting(s)?.title ?? 'bill'}`, pitch: 'There’s a room in the Justice building where the bills get written, twice, by people who never see daylight. A prime minister in the doorway takes two weeks off anything.',
    body: vary(3, ['Six lawyers, one window, and a kettle with a file number. They’ve been stuck since Tuesday on the word “reasonable”. You ask what it’s for. There’s a long silence, and somebody crosses it out.', 'The French side and the English side sit at opposite ends of the table and are drafting, it turns out, slightly different laws. You make them trade chairs. By five they agree.', 'They’ve got forty-one pages. You ask which ones matter. They look at each other. They’ve got nineteen pages.']),
    effects: (s) => { const b = drafting(s); return b ? [{ t: 'speed', bill: b.id, by: 2 }, mem(policy(s), 'favour', 2, 'You came down to the drafting room and stayed.')] : []; },
  },
  {
    id: 't.hours', who: (s) => s.term?.cabinet.house ?? 'desmond', weeks: TERM_WEEKS, repeats: true, every: 3, when: (s) => sitting(s) && waiting(s) && !is(s, 'frozen'),
    label: 'Have the other House leaders to supper', pitch: vary(3, ['Tuesday supper, five House leaders, no staff. If they like the pie, you get an extra evening of debate out of it.', 'Somebody always wants a late sitting for something. The trick’s being in the room when they do.', 'Luc-Olivier’s bringing wine. That’s four extra hours on the Order Paper, if nobody mentions the Senate.']),
    body: vary(3, ['Arctic char, a lemon pie, and forty minutes on whose turn it is to have a Friday. By ten Tamsin Oakes has traded you Wednesday evening for a debate on ferries.', 'Nobody talks business until the plates are cleared. Then they do it in four minutes, on the back of the menu, and Stroud’s man signs it with your pen and keeps the pen.', 'Philippa Renshaw brings a salad and an amendment. Everyone eats the salad. You leave with four more hours, and the amendment’s in your coat.']),
    effects: () => [{ t: 'hours', by: 4 }, mem('oakes', 'favour', 1.2, 'Supper. You asked what I needed and wrote it down.'), mem('desrosiers', 'favour', 1.2, 'You drank my wine and were polite about it.')],
  },
  {
    id: 't.senate', who: 'senator', weeks: TERM_WEEKS, repeats: true, every: 3, when: (s) => inSenate(s) !== undefined,
    label: (s) => `Call the Senate about the ${inSenate(s)?.title ?? 'bill'}`, pitch: '“They don’t work for you, Prime Minister. They do like to be asked.” A few calls this week and it comes out sooner.',
    body: vary(3, ['You call eleven senators. Nine have read it. That’s eight more than you’d get in the House. One of them corrects your French, and then your Latin.', 'A senator from Charlottetown keeps you on the line for forty minutes about a semicolon. He’s right about the semicolon.', '“You’re the first one to phone since the harbour bill,” says a senator from Whitehorse, “and that fellow wanted something, too.” But she’ll move it up.']),
    effects: (s) => { const b = inSenate(s); return b ? [{ t: 'speed', bill: b.id, by: 2 }, mem('senator', 'favour', 2, 'You called the Senate before you needed it.')] : []; },
  },
  {
    id: 't.consult', who: (s) => s.term?.cabinet.indigenous ?? 'marguerite', weeks: TERM_WEEKS, repeats: true, every: 2, when: (s) => unheard(s) !== undefined, blocks: 2,
    label: (s) => `Go before you decide: the ${unheard(s)?.title ?? 'bill'}`, pitch: (s) => `The ${unheard(s)?.title ?? 'bill'} crosses land that isn’t Ottawa’s to be casual about. Two days, three communities, and the bill still open in front of you. The duty to consult isn’t a courtesy. It’s the law, and it’s also the only thing that keeps it out of court.`,
    body: 'The first hall has a map on the wall with other names on it. A chief you’ve met once asks whether this is a consultation or an announcement. You say it’s the first one. “Then you’ll have a pencil,” she says. You’ve got a pencil.\n\nThree things change in the bill before you’re back on the plane. One of them makes it better. All of them were in letters sent last year.',
    effects: (s) => { const b = unheard(s); return b ? [{ t: 'consult', bill: b.id }, mem('marguerite', 'promiseKept', 6, `You went before the ${b.title} was finished, and you brought a pencil.`), mem('bronagh', 'favour', 2, 'You did the consulting first. It’ll stand up now.')] : []; },
    send: () => ({ portfolio: 'energy', good: { after: (n) => `${n} goes with a map and comes back with a better one. It counts, and it’ll stand up in court. In the second hall somebody asked where you were.`, effects: (s) => { const b = unheard(s); return b ? [{ t: 'consult', bill: b.id }, mem('marguerite', 'overruled', -1, 'You sent somebody. They did it properly, at least.')] : []; } }, bad: { after: (n) => `${n} gave a presentation. There were slides. At the end an elder asked if there’d be questions, and he meant from Ottawa.`, effects: [mem('marguerite', 'abandoned', -4, 'You sent slides.'), heat('energy', 4)] } }),
  },
  // The three tables
  ...([
    ['sunday', 'devon', 'Supper with the Sunday Group', ['It’s a casserole. It’s always a casserole. They’d like you to see what the country looks like from a church basement.', 'They’ve saved you the chair with the good leg.'],
      ['Twenty-six progressives, one church basement and a lentil casserole of real ambition. They want to know if you still believe the thing you said in the second debate. You say it again. Somebody at the back mouths it along with you.', 'They go around the table and each name one person they’re here for. It takes an hour. You use one of the names in a speech that Friday, and three people text Devon.'], 'You came on a Sunday, and you had seconds.'],
    ['ledger', 'grant', 'Breakfast with the Ledger', ['Seven a.m. sharp. One page each. They end on time even if you’re speaking.', 'They’ve got a chart. You’re on it.'],
      ['It starts at seven and ends at eight, and in between nobody says anything they haven’t got a source for. Brent Lisowski tells you, frankly, that he likes you, and would like you more with a surplus.', 'They’ve added up everything you’ve promised, on one page. They don’t say anything. They pass it to you, and wait while you get to the bottom.'], 'You came at seven, and read the whole page.'],
    ['dirt', 'carol', 'The Dirt Road Caucus, at somebody’s cottage', ['It’s two hours out of the city, which is the point.', 'Bring boots. There’s a dock to look at.'],
      ['It’s two hours to the cottage, and they’ve all driven farther than that this week. They show you what your last three announcements look like from a riding with one road. It’s mostly a picture of the road.', 'Carol does the dishes and you dry. She doesn’t bring up anything. Later you realize you agreed to four things.'], 'You drove two hours to dry my dishes.'],
  ] as const).map(([f, who, label, pitch, body, note]): Ask => ({
    id: `t.table-${f}`, who, weeks: TERM_WEEKS, repeats: true, every: 15, when: (s) => inCaucus(s, who), label, pitch: vary(15, pitch), body: vary(15, body),
    effects: (s) => [set(`table.${f}`, s.week), mem(who, 'favour', 2.5, note), inc('plot', -0.25)],
  })),
  {
    id: 't.sad-minister', who: (s) => sad(s) ?? 'solange', weeks: TERM_WEEKS, repeats: true, every: 7, when: (s) => { const id = sad(s); return id !== null && feels(s, id) < -1; },
    label: (s) => `${nameOf(s, sad(s) ?? '')} would like a word`, pitch: (s) => `${they(s, sad(s) ?? '').They} hasn’t asked. ${they(s, sad(s) ?? '').They}’s stopped copying your office on things, which is how a minister asks.`,
    body: (s) => { const id = sad(s) ?? ''; const worst = [...s.memories].filter((m) => m.who === id && m.weight < 0).sort((a, b) => a.weight - b.weight)[0]?.note; return `${nameOf(s, id)} shuts the door, and then, after a second, checks it. “I wasn’t going to say anything,” ${they(s, id).they} says, and says it.\n\n${worst ? `“${worst}”` : '“I find things out from the newspaper.”'}`; },
    choices: [
      { id: 'listen', label: 'Hear it out, and say you were wrong', hint: 'It costs nothing but the sentence. Some people find that expensive.', after: (s) => `You say it. ${nameOf(s, sad(s) ?? '')} sits back. “Well,” ${they(s, sad(s) ?? '').they} says. “I had a whole second page.”`, effects: (s) => [mem(sad(s) ?? 'solange', 'defended', 6.5, 'I told you what you’d done, and you said I was right.')] },
      { id: 'back', label: 'Give them something of their own to announce', hint: 'It’ll buy a season. The others will see what it takes to get one.', capital: 4, after: (s) => `There’s a program, and a podium, and a Thursday. ${first(s, sad(s) ?? '')} knows precisely what it is. ${they(s, sad(s) ?? '').They} takes it.`, effects: (s) => [mem(sad(s) ?? 'solange', 'favour', 9, 'You gave me a podium with nobody else on it.'), inc('plot', 0.15)] },
      { id: 'firm', label: '“It’s a hard job. Do it or don’t.”', hint: 'Some people straighten up. Some people start having lunch.', after: (s) => `“Right,” says ${nameOf(s, sad(s) ?? '')}. The door closes very gently.`, effects: (s) => (((mp(s, sad(s) ?? '')?.ambition ?? 0) > 0.6) ? [mem(sad(s) ?? 'solange', 'publicHumiliation', -4, 'You told me to do it or don’t. I’m thinking about don’t.', { hidden: true }), inc('plot', 0.6)] : [mem(sad(s) ?? 'solange', 'overruled', -1, 'You told me to get on with it.'), cap(3, 'Didn’t blink')]) },
    ],
    unmet: (_t, s) => snub(sad(s) ?? 'solange', 1.1, ['I had something to say, and nobody to say it to.', 'I’ve stopped copying your office on things.'])(_t),
  },
  {
    id: 't.sad-mp', who: (s) => sorest(s)?.id ?? 'wes', weeks: TERM_WEEKS, repeats: true, every: 5, when: (s) => sorest(s) !== undefined,
    label: (s) => `Ten minutes with ${nameOf(s, sorest(s)?.id ?? 'wes')}`, pitch: (s) => `The member for ${sorest(s)?.riding ?? 'somewhere'} has asked your office four times. It isn’t urgent. That’s what the fifth one will say.`,
    body: (s) => { const m = sorest(s); const id = m?.id ?? 'wes'; const worst = [...s.memories].filter((q) => q.who === id && q.weight < 0).sort((a, b) => a.weight - b.weight)[0]?.note; return `${nameOf(s, id)} has ${m?.margin && m.margin < 6 ? `a majority of ${Math.round(m.margin * 480)} votes and a face that knows it` : 'been here longer than the carpet'}. ${worst ? `“${worst}” ${they(s, id).They} says it like somebody reading a gas bill.` : '“I don’t need anything,” they say. “I’d just like to be somebody you’d recognize.”'}\n\nIt was going to be ten minutes. You give it fifty.`; },
    effects: (s) => [mem(sorest(s)?.id ?? 'wes', 'favour', 5.5, 'I asked for ten minutes. You gave me fifty.')],
  },
  {
    id: 't.rival', who: theRival, weeks: TERM_WEEKS, repeats: true, every: 10, when: (s) => num(s, 'plot') >= 3 && rival(s, world()) !== null && !s.term?.stories.lunch?.end,
    label: (s) => `Dinner with ${nameOf(s, theRival(s))}`, pitch: 'Everybody in the building knows who’d like your job. Dinner doesn’t change that. It does make it slightly harder to say out loud.',
    body: (s) => `${nameOf(s, theRival(s))} orders the fish and leaves half of it. You talk about the leadership race the way veterans talk about weather. By dessert ${they(s, theRival(s)).they}’s told you one true thing. It isn’t the one you came for.`,
    choices: [
      { id: 'ask', label: 'Ask what they’d do differently', hint: 'You’ll have to listen to it. You might even have to use it.', after: 'It’s a good answer. It’s been rehearsed, but it’s good. You use a piece of it on Thursday, and you say whose it was.', effects: (s) => [mem(theRival(s), 'publicPraise', 5, 'You used my idea and said my name.'), inc('plot', -0.5), feel(0.2, 10, 'Used somebody else’s good idea and said so.')] },
      { id: 'warn', label: 'Say you know about the lunches', hint: 'They’ll be more careful. That isn’t the same as stopping.', after: (s) => `“I have to eat,” says ${nameOf(s, theRival(s))}. ${they(s, theRival(s)).They} finishes the fish.`, effects: (s) => [mem(theRival(s), 'overruled', -2, 'You let me know you knew. Over fish.', { hidden: true }), inc('plot', -1.8)] },
    ],
  },
  {
    id: 't.ribbon', who: (s) => owed(s) ?? 'hugh', weeks: TERM_WEEKS, repeats: true, every: 1, when: (s) => owed(s) !== null, label: (s) => `Go and open it: ${mp(s, owed(s) ?? '')?.riding ?? ''}`,
    pitch: (s) => `You promised ${nameOf(s, owed(s) ?? '')} you’d be there when it opened. It’s ready. There’s a plaque with room for a name.`,
    body: vary(1, ['The scissors are enormous and don’t cut. A nine-year-old offers you hers. The whole town’s there, which is two hundred and eleven people and a horse. The MP doesn’t say anything about the vote. The MP doesn’t have to.', 'It rains sideways. Nobody leaves. The band has four members and plays the anthem in a key they’ve agreed on for the occasion. Somebody’s grandmother touches the new railing, twice, as if it might be taken back.', 'The fire truck goes across first, with the siren on, which isn’t in the program. Then everybody walks it. It takes nine minutes. A man your age tells you his dad worked on the old one.']),
    effects: (s) => { const id = owed(s); const m = id ? mp(s, id) : undefined; return id && m ? [set(`opened.${id}`, true), feel(1, 40, `Opened something in ${m.riding}, as promised.`, m.region)] : []; },
  },
];
/** Somebody you've promised a project to, once it's had time to be built. */
function owed(s: GameState): Id | null {
  return s.commitments.find((p) => p.status === 'open' && p.test.startsWith('project:') && s.week - p.week >= 5 && inCaucus(s, p.to))?.to ?? null;
}
