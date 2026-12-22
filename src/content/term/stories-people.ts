// Two storylines from your own side: somebody who wants your job, and somebody who may not want your party.
import { createRng } from '../../engine/core/rng';
import { inParty } from '../../engine/people/roster';
import type { Effect, GameEvent, GameState, Id, Storyline } from '../../engine/types';
import { cap, chose, inc, is, later, mem, news, num, say, set } from '../base/build';
import { ask4, beat, cast, closes, feel, feels, first, inCaucus, mp, nameOf, over, seatTo, seats, table, theRival, they, world } from './world';

// ---------- A lot of lunch ----------

const rival = theRival;
const signatures = (s: GameState): number => Math.round(Math.min(60, Math.max(9, 14 + num(s, 'plot') * 3.4 - s.capital * 0.12)));
const needed = (s: GameState): number => Math.ceil(seats(s, 'LPC') * 0.2);

/** A secret ballot of your own caucus. Everybody votes the way they feel, and nobody has to say so. */
export function ballot(s: GameState): { keep: number; go: number } {
  const tables = { sunday: table(s, 'sunday'), ledger: table(s, 'ledger'), dirt: table(s, 'dirt') };
  const voters = inParty(s, world(), 'LPC');
  const keep = voters.filter((m) => m.id === 'pm' || feels(s, m.id) * 0.35 + (m.loyalty - 0.5) * 5 + (m.faction ? tables[m.faction] * 0.5 : 0) + (s.support - 32.5) * 0.35 + (s.capital - 30) * 0.02 - (num(s, 'plot') - 5) * 0.35 + createRng(`${s.seed}/ballot/${m.id}`).normal(0, 1.6) > 0).length;
  return { keep, go: voters.length - keep };
}
const survives = (s: GameState): boolean => { const b = ballot(s); return b.keep > b.go; };

const lunch: GameEvent[] = [
  beat({
    id: 'lunch.table', medium: 'text', speaker: 'teo', setting: 'He’s sent a photo. It’s taken through a ficus', title: 'who eats lunch with FOURTEEN people',
    body: (s) => `“who eats lunch with FOURTEEN people”\n\nIt’s ${nameOf(s, rival(s))}, at the head of a long table at the back of the Riviera, with fourteen of your MPs. There’s no podium. There’s no agenda. There’s a second bottle.\n\n“that’s the third one this month,” writes Teo. “i have a guy at the ficus”`,
    choices: [
      { id: 'ask', label: 'Walk over there and sit down', hint: 'The oldest move there is. Everyone will have to decide what they were talking about.', after: (s) => `It goes quiet from your end of the table to the other, like lights in a hallway. “Prime Minister,” says ${nameOf(s, rival(s))}. “We were just saying.” You order the soup. You stay for all of it.`, effects: (s) => [mem(rival(s), 'publicHumiliation', -3, 'You sat down at my lunch and ordered the soup.', { public: true }), inc('plot', -1.1), cap(3, 'Sat down at somebody else’s lunch'), later('lunch.speech', 4, 7)] },
      { id: 'feed', label: 'Give them something real to do', hint: 'Work for idle hands. Also a stage, and a budget.', capital: 5, after: (s) => `You put ${first(s, rival(s))} in charge of a task force with a long name and a real deadline. ${they(s, rival(s)).They} knows exactly what it is. ${they(s, rival(s)).They} says yes before you finish.`, effects: (s) => [mem(rival(s), 'favour', 6, 'You gave me something worth doing. I noticed why.'), inc('plot', -0.5), set('taskforce', true), later('lunch.speech', 7, 11)] },
      { id: 'count', label: 'Have it counted, and say nothing', hint: 'Knowing isn’t nothing. It just looks like nothing.', after: 'Odile has a list by Thursday. She’s sorted it into people who like the food, people who like the company, and people who like the idea.', effects: [set('lunchList', true), mem('odile', 'favour', 2, 'You asked me to count instead of asking me to stop it.'), later('lunch.speech', 4, 7)] },
    ],
    ifIgnored: { after: 'There was another lunch. There were nineteen this time. They’ve moved to a bigger table.', effects: [inc('plot', 0.8), later('lunch.speech', 3, 5)] },
  }),
  beat({
    id: 'lunch.speech', medium: 'newspaper', speaker: 'noor', setting: 'The Canadian Standard', title: '“What comes after”',
    body: (s) => `It was billed as remarks to a chamber of commerce. It ran thirty-one minutes, and it had a refrain.\n\n“I’m proud of what we’ve done,” ${nameOf(s, rival(s))} told four hundred people over chicken. “I think all the time about what comes after.” ${they(s, rival(s)).They} said “after” eleven times. ${they(s, rival(s)).They} said “the Prime Minister” once, and it was a joke, and it was a good one.\n\nThe *Standard* asks whether you’ve got confidence in ${they(s, rival(s)).them}.`,
    counsel: ask4('press', 'call', ['Call it out. Bullies fold. So do charmers.', 'You call it out, you make it a race. Don’t give it a starting gun.'], ['People can tell a leadership speech. Say so.', 'It’ll sound like you’re scared of a chamber of commerce.'], ['ONE line, dry, tonight. It dies.', 'Every hour you’re talking about it is an hour of it.'], ['Candour has occasionally worked.', 'I’m told these things grow when watered.']),
    choices: [
      { id: 'call', label: '“It was a good speech. The job isn’t open.”', hint: 'If they laugh, it’s over. If they don’t, it’s a race.', after: 'You say it on the way into caucus, without slowing down.', effects: [say('leadership', 'closed', 'It was a good speech. The job isn’t open.')],
        gamble: { odds: (s) => (s.support > 34 ? 0.62 : 0.4),
          good: { after: 'They laugh. Better, they write it down. By evening the refrain has become a joke, and refrains don’t survive that.', effects: (s) => [inc('plot', -1.8), cap(5, 'Shut down a leadership speech in ten words'), mem(rival(s), 'publicHumiliation', -4, '“The job isn’t open.” They laughed.', { public: true }), later('lunch.after', 3, 5)] },
          bad: { after: 'Nobody laughs. “So there’s a contest?” somebody asks, and then they all do.', effects: [inc('plot', 1.2), feel(-0.5, 12, 'Argued in public about who’d replace you.'), later('lunch.letter', 3, 5)] } } },
      { id: 'praise', label: 'Praise it. Quote it. Use the word “after” yourself', hint: 'It’s hard to run against somebody who’s agreeing with you. It’s not hard forever.', after: (s) => `You quote it in caucus, warmly, and add that you’ll be there after, too. ${first(s, rival(s))} claps along with everybody else, half a beat behind.`, effects: (s) => [mem(rival(s), 'publicPraise', 3, 'You quoted my speech back at me until it was yours.', { public: true }), inc('plot', 0.2), later('lunch.letter', 6, 9)] },
      { id: 'fire', label: 'Fire them this afternoon', hint: 'Nobody will wonder who’s in charge. A few dozen people will decide whether they like the answer.', capital: 8, when: (s) => Object.values(s.term?.cabinet ?? {}).includes(rival(s)), after: (s) => `It takes four minutes. ${nameOf(s, rival(s))} asks if you’d like the pin back. You say to keep it. ${they(s, rival(s)).They} puts it on the desk anyway, facing you.`, effects: (s) => { const job = Object.entries(s.term?.cabinet ?? {}).find(([, v]) => v === rival(s))?.[0]; return [...(job ? [{ t: 'cabinet', portfolio: job, who: null } as Effect] : []), mem(rival(s), 'abandoned', -10, 'You fired me over a chicken lunch.', { public: true }), set('rival', rival(s)), news('standard', `${nameOf(s, rival(s))} fired from cabinet`, '“I gave a speech about the future,” said the former minister. “I’ve got more time for it now.”', 90), inc('plot', 1), feel(0.3, 12, 'Fired somebody for wanting your job.'), later('lunch.letter', 5, 8)]; } },
    ],
    ifIgnored: { after: 'You didn’t answer the question about the speech. It’s been written down as an answer.', effects: [inc('plot', 0.9), later('lunch.letter', 4, 6)] },
  }),
  beat({
    id: 'lunch.letter', medium: 'inPerson', speaker: 'odile', setting: 'She’s closed the door behind her. She never closes the door', title: 'There’s a letter going around',
    body: (s) => `“After the election the caucus voted to take the Reform Act rules,” says Odile Kerr. “Everyone thought it was a good-government thing.” She doesn’t sit. “If one in five of them signs, there’s a secret ballot on you. If you lose it, you’re gone that day. Not Prime Minister till the fall. Gone.”\n\nOne in five is ${needed(s)}. “They’ve got ${Math.min(needed(s) - 1, signatures(s))}. That I know of.”`,
    counsel: ask4('caucus', 'call', ['Pick up the phone. Half of them signed because nobody asked them not to.', 'It’s too far gone for phone calls. They’ll say yes to you and sign it anyway.'], ['They want to be asked. Ask them.', 'You can’t call your way out of a record.'], ['Calls work. Nobody leaks a nice call.', 'Every call’s going to be in the paper by six.'], ['I understand several could be persuaded.', 'I understand several have been persuaded, by others.']),
    choices: [
      { id: 'call', label: 'Phone every name on it yourself', hint: 'Two nights. Some will be ashamed. Some will be proud.', capital: 6, after: 'You start at seven with the ones you like. By eleven you’re on to the ones you don’t.', effects: [],
        gamble: { odds: (s) => Math.min(0.8, Math.max(0.2, 0.5 + (s.support - 34) * 0.04 - (num(s, 'plot') - 5) * 0.06)),
          good: { after: 'Nine of them take their names off. One cries, and you end up asking about his kids for half an hour. The letter goes into a drawer in somebody’s office, and stays there.', effects: [inc('plot', -2.5), cap(4, 'Talked the letter down'), mem('odile', 'favour', 4, 'You did the calls yourself. All of them.'), later('lunch.after', 2, 4)] },
          bad: { after: 'They’re all very polite. By midnight you’ve worked out what that means. In the morning there are four more names on it than when you started.', effects: [inc('plot', 0.6), later('lunch.ballot', 1, 2)] } } },
      { id: 'dare', label: 'Call the vote yourself, for Wednesday', hint: 'No time for them to organize. No time for you to, either.', after: '“Wednesday,” says Odile. You watch her decide whether to argue. “I’ll get the box,” she says.', effects: [cap(3, 'Called their bluff'), inc('plot', -0.8), set('dared', true), later('lunch.ballot', 1, 1)] },
      { id: 'date', label: 'Tell them you’ll go within the year', hint: 'It ends tonight. You’ll be a Prime Minister with a date on you, like milk.', after: 'You say it to caucus without a note. There’s a silence, and then they give you the longest standing ovation of your life, and you understand what it’s for.', effects: (s) => [{ t: 'promise', id: 'theDate', to: rival(s), text: 'step down as leader within the year.', due: s.week + 44, test: 'leftOffice', stake: 14, kept: 'You said you’d go, and you went.', broken: 'You gave us a date. We all stood up for it. You’re still there.', public: true }, inc('plot', -5), cap(-8, 'Put a date on yourself'), mem(chiefId(s), 'abandoned', -3, 'You gave them a date. I found out from the clapping.'), feel(0.4, 20, 'Said when you’d go.'), later('lunch.after', 2, 4), news('standard', 'Prime Minister to step down within the year', 'The caucus rose as one. Several were already reaching for their phones.', 97)] },
    ],
    ifIgnored: { after: 'The letter got its last name on a Thursday. There’s a ballot.', effects: [inc('plot', 0.8), later('lunch.ballot', 1, 1)] },
  }),
  beat({
    id: 'lunch.ballot', medium: 'inPerson', speaker: 'odile', setting: 'The Reading Room, Wednesday, 9:40 a.m. There’s a cardboard box with a slot cut in it', title: 'The question is whether you stay',
    body: (s) => `${seats(s, 'LPC')} ballots, folded once. No phones. Someone’s cut the slot in the box with a steak knife from the parliamentary restaurant, and it’s a bit too narrow, so each person has to push.\n\nYou get three minutes before they vote. You’ve got a speech. Odile looks at it, and looks at you, and shakes her head very slightly.`,
    choices: [
      { id: 'humble', label: 'Tell them what you got wrong', hint: 'They all know. They’ve never heard you say it.', after: (s) => tally(s, 'You don’t use the speech. You tell them three things you got wrong, in order, and what each one cost, and who in this room warned you. You name them. Nobody coughs.', 0.8), effects: (s) => [...after(s, 0.8), mem('noor', 'favour', 3, 'Somebody told me what you said in there. All three things.'), mem(rival(s), 'publicPraise', 4, 'You said I’d warned you. In front of everyone.', { public: true }), cap(-5, 'Said what you got wrong')] },
      { id: 'numbers', label: 'Read them the polls, riding by riding', hint: 'Fear’s a reason to stay. It’s also a reason to go.', after: (s) => tally(s, 'You read out the ridings within five points. You read out the names that go with them. Halfway down the list people start looking at each other instead of at you.', s.support > 34 ? 1 : -0.6), effects: (s) => [...after(s, s.support > 34 ? 1 : -0.6), mem('teo', 'favour', 3, 'You read my numbers out. All of them. In a *voice*.'), feel(-0.3, 12, 'Read the polls to a room full of MPs. It got out.')] },
      { id: 'nothing', label: 'Say you’ll be outside if anyone needs you', hint: 'It’s either very strong or very tired. They’ll decide which.', after: (s) => tally(s, '“You know me,” you say. “You’ve had long enough to make up your minds. I’ll be in the hall.” The hall has one chair. You leave it empty.', s.capital > 40 ? 0.9 : -0.3), effects: (s) => [...after(s, s.capital > 40 ? 0.9 : -0.3), cap(4, 'Didn’t beg'), mem('odile', 'overruled', -2, 'You left me in there with them, and an empty chair in the hall.')] },
    ],
    ifIgnored: { after: (s) => tally(s, 'You didn’t go. They voted without hearing from you.', -1.2), effects: (s) => after(s, -1.2) },
  }),
  beat({
    id: 'lunch.after', medium: 'inPerson', speaker: rival, setting: 'Your office, by the side door. No cameras, no staff', title: 'What happens to the other one',
    body: (s) => `${nameOf(s, rival(s))} won’t sit until you do. “I expect you’ll want to know if I’m finished,” ${they(s, rival(s)).they} says. The suit’s perfect. The hands aren’t quite.\n\n“I won’t apologize. You’d have done it. You did do it, as I recall, to somebody else, and they sent flowers.” That’s true. It was a nice arrangement. “So. What am I now?”`,
    choices: [
      { id: 'keep', label: '“You’re the best I’ve got. Go back to work.”', hint: 'Generous, sane, and it’s what everyone who ever regretted it did.', after: (s) => `${they(s, rival(s)).They} wasn’t ready for that. You can tell because ${they(s, rival(s)).they} says thank you, once, without decoration, and gets out of the room quickly.`, effects: (s) => [closes('lunch', 'kept'), mem(rival(s), 'defended', 9, 'You had me, and you told me to go back to work.'), inc('plot', -1.5), mem(chiefId(s), 'overruled', -2, 'You let them back in the house.')] },
      { id: 'out', label: '“You’re a backbencher.”', hint: 'It’s clean. It’s also a person with a following and free evenings.', after: (s) => `“Well,” says ${nameOf(s, rival(s))}. ${they(s, rival(s)).They} looks around the office slowly, all four corners, like a buyer. “Look after it for me.”`, effects: (s) => { const job = Object.entries(s.term?.cabinet ?? {}).find(([, v]) => v === rival(s))?.[0]; return [closes('lunch', 'out'), ...(job ? [{ t: 'cabinet', portfolio: job, who: null } as Effect] : []), mem(rival(s), 'abandoned', -8, 'You put me in the back row, behind a pillar.', { public: true }), cap(4, 'Won, and acted like it'), inc('plot', 0.5)]; } },
      { id: 'deal', label: '“When I go, I’ll say your name.”', hint: 'You’re not saying when. They’ll write down that you didn’t.', after: (s) => `“When,” says ${first(s, rival(s))}, as if tasting it. You don’t say. ${they(s, rival(s)).They} smiles, for the first time you can remember, with ${they(s, rival(s)).their} whole face. “I can work with ‘when’.”`, effects: (s) => [closes('lunch', 'heir'), mem(rival(s), 'promiseMade', 7, 'You said that when you go, you’ll say my name.'), inc('plot', -2.5), ...(inCaucus(s, 'harleen') && rival(s) !== 'harleen' ? [mem('harleen', 'snub', -6, 'You promised it to somebody else. In a room I wasn’t in.', { hidden: true })] : []), ...(rival(s) !== 'julian' && inCaucus(s, 'julian') ? [mem('julian', 'snub', -6, 'You’ve named an heir. How medieval.', { hidden: true })] : [])] },
    ],
    ifIgnored: { after: (s) => `${nameOf(s, rival(s))} waited by the side door for twenty minutes, and drew the obvious conclusion.`, effects: (s) => [closes('lunch', 'out'), mem(rival(s), 'snub', -5, 'I came to you with my hat in my hand. You were in a meeting.'), inc('plot', 0.8)] },
  }),
];
const chiefId = (s: GameState): Id => world().term.advisors.chief.who(s);

/** The speech changes a few minds. The rest were made up a long time ago. */
const nudge = (s: GameState, by: number): GameState => ({ ...s, flags: { ...s.flags, plot: num(s, 'plot') - by * 1.6 } });
function tally(s: GameState, how: string, by: number): string {
  const b = ballot(nudge(s, by));
  return `${how}\n\nThey count it twice. Odile reads it out herself, because she won’t let anybody else. “To keep the leader: ${b.keep}. To replace the leader: ${b.go}.”\n\n${b.keep > b.go ? (b.keep - b.go < 20 ? 'You’ve won. It doesn’t sound like winning. It sounds like people finding their coats.' : 'You’ve won, and by enough. Someone starts clapping. It’s one of the ones who signed.') : 'Nobody moves. Then someone near the back starts to clap, and it’s the kind you give at a funeral, and they all stand up.'}`;
}
function after(s: GameState, by: number): Effect[] {
  const n = nudge(s, by);
  if (!survives(n)) return [over('toppled')];
  const b = ballot(n);
  return [set('ballot', `${b.keep} to ${b.go}`), inc('plot', -3), cap(b.keep - b.go < 20 ? 2 : 9, 'Won the caucus ballot'), news('standard', `Prime Minister survives caucus vote, ${b.keep} to ${b.go}`, b.keep - b.go < 20 ? 'It counts. Everyone who’s ever won one like it will tell you what it counts as.' : 'The letter had forty names on it, once.', 95), later('lunch.after', 1, 1)];
}

// ---------- The far side of the aisle ----------

const drifter = (s: GameState): Id => cast(s, 'drifter', (m) => m.wing !== 'left' && m.margin < 14 && m.loyalty < 0.6);
const town = (s: GameState): string => mp(s, drifter(s))?.riding ?? 'the riding';
const D = (s: GameState): ReturnType<typeof they> => they(s, drifter(s));

const aisle: GameEvent[] = [
  beat({
    id: 'aisle.rumour', medium: 'phone', speaker: 'odile', setting: 'She’s calling from a stairwell', title: 'Somebody had coffee with the wrong whip',
    body: (s) => `“${nameOf(s, drifter(s))},” says Odile Kerr. “${town(s)}. Coffee, forty minutes, with Stroud’s whip. Not in the building. In a *Tim’s*. In *Kanata*.” She lets that sit. “You don’t go to Kanata for the coffee.”\n\nThey’ve got ${seats(s, 'CPC')} seats over there. ${first(s, drifter(s))} would make one more, and one fewer of you.`,
    choices: [
      { id: 'drive', label: 'Drive out to the riding this weekend', hint: 'It’s a long way to go to say you’ve noticed. That’s why it works, when it works.', after: (s) => `${first(s, drifter(s))} opens the door in socks. ${D(s).They} looks at you, and at the car, and at the empty road behind the car. “You’d better come in,” ${D(s).they} says. There’s pie. Nobody mentions coffee until the second slice.`, effects: (s) => [mem(drifter(s), 'favour', 6, 'You drove to my house on a Saturday. By yourself.'), later('aisle.ask', 1, 2)] },
      { id: 'president', label: 'Call the riding president', hint: 'They signed up volunteers to elect a Liberal. They’ll want a word.', after: 'The riding president is seventy-four and has a key to the office. By Monday there’s a meeting, and by Tuesday there’s been shouting at it.', effects: (s) => [mem(drifter(s), 'publicHumiliation', -4, 'You had my own riding president yell at me in a curling club.'), later('aisle.ask', 1, 2)] },
      { id: 'leave', label: 'It’s a coffee. Leave it', hint: 'Sometimes it is a coffee.', after: '“It’s a coffee,” you say. “It’s Kanata,” says Odile, and hangs up.', effects: [set('aisleLeft', true), later('aisle.ask', 2, 4)] },
    ],
    ifIgnored: { after: 'Odile was trying to reach you from a stairwell. She’s stopped trying.', effects: [set('aisleLeft', true), later('aisle.ask', 1, 2)] },
  }),
  beat({
    id: 'aisle.ask', medium: 'inPerson', speaker: drifter, setting: 'The end of the day. Coat on, not sitting', title: 'It’s not about money',
    body: (s) => `“It’s not about money,” says ${nameOf(s, drifter(s))}, which is what people say before they talk about the bridge.\n\nIt’s about the bridge. ${town(s)} has one, it’s from 1961, and there’s a weight limit on it now, so the fire truck goes around. “I’ve asked this government three times. I’ve got it in writing, three times, that it’s *under review*.” ${D(s).They} looks tired. “Over there, they said yes in four minutes.”`,
    counsel: ask4('caucus', 'truth', ['Level with them. I’ve seen that face, it wants to stay.', 'They’ve already picked the tie for the press conference. You’re being given a chance to feel bad.'], ['People don’t leave over a bridge. Say the real thing.', 'It is about the bridge. It’s nearly always about the bridge.'], ['Honest works on this one. Weirdly.', 'If you say no they’re gone by Thursday, and I’d like to draft something.'], ['I’d judge there’s some loyalty there yet.', 'The Conservatives have booked the foyer. I mention it.']),
    choices: [
      { id: 'bridge', label: 'Promise the bridge', hint: 'It’s a real bridge, and it needs doing. So do forty others, and their MPs can read.', after: (s) => `“Say it again,” says ${first(s, drifter(s))}. You say it again. ${D(s).They} writes it on the back of a boarding pass and has you initial it.`, effects: (s) => [{ t: 'promise', id: `project.${drifter(s)}`, to: drifter(s), text: `fix the bridge in ${town(s)}, and be there when it opens.`, due: s.week + 24, test: `project:${drifter(s)}`, stake: 10, kept: 'You fixed my bridge. The fire truck went over it first.', broken: 'You initialled a boarding pass. The fire truck still goes around.' }, mem(drifter(s), 'promiseMade', 5, 'You promised me the bridge, and initialled it.'), mem('grant', 'overruled', -2, 'You bought a vote with a bridge. I have a spreadsheet of bridges.'), later('aisle.mirror', 6, 10)] },
      { id: 'truth', label: 'Tell them there are forty bridges, and theirs is ninth', hint: 'It’s true. It might be the first true thing anyone’s said to them about it.', after: (s) => `“Ninth,” says ${first(s, drifter(s))}. You show ${D(s).them} the list. You show ${D(s).them} number one, which is in a Conservative riding, and has a photo.`, effects: [],
        gamble: { odds: (s) => Math.min(0.8, Math.max(0.15, 0.46 + feels(s, drifter(s)) * 0.05)),
          good: { after: (s) => `${D(s).They} looks at the photo for a long time. “Jesus,” ${D(s).they} says. “That one *should* go first.” ${D(s).They} takes the coat off. “Ninth. All right. I can sell ninth. Nobody ever told me ninth.”`, effects: (s) => [mem(drifter(s), 'defended', 9, 'You showed me the list. Nobody ever showed me the list.'), later('aisle.mirror', 6, 10), cap(3, 'Kept an MP by telling the truth')] },
          bad: { after: (s) => `“Ninth,” ${D(s).they} says again, and does up the coat. “They said yes in four minutes.” ${D(s).They}’s very decent about it. That’s the worst part.`, effects: (s) => crosses(s) } } },
      { id: 'threat', label: 'Mention what happens to people who cross', hint: 'It’s all true: the lawn signs, the donors’ list, the byline that never leaves you.', capital: 4, after: (s) => `You go through it calmly. ${first(s, drifter(s))} listens like ${D(s).they}’s being read a weather report. “You know what I’ll miss,” ${D(s).they} says at the end, “is thinking you were better than that.”`, effects: (s) => (feels(s, drifter(s)) > 2 ? [mem(drifter(s), 'publicHumiliation', -7, 'I came to you about a bridge, and you read me a list of threats.', { hidden: true }), later('aisle.mirror', 8, 12)] : crosses(s)) },
    ],
    ifIgnored: { after: (s) => `${nameOf(s, drifter(s))} had something to ask you. ${D(s).They} asked somebody else.`, effects: (s) => crosses(s) },
  }),
  beat({
    id: 'aisle.mirror', medium: 'text', speaker: 'odile', setting: 'A Sunday', title: 'You’ll like this one. Or you won’t.',
    body: (s) => `“You’ll like this one. Or you won’t.”\n\n“One of *theirs* wants to come here. Suburban, Ontario, did two terms as a deputy mayor. Can’t stand Stroud’s crowd any more, says it’s like being yelled at by a podcast.”\n\n“Voted against us on everything. Everything. Said some things about Harleen in the last campaign that I’d want you to read before you say yes.”\n\n“That’d be ${seats(s, 'LPC') + 1}, though.”`,
    choices: [
      { id: 'take', label: 'Take the seat, and stand beside them', hint: 'A vote’s a vote. Harleen will be in the photo or she’ll be the story.', after: 'You shake hands in front of the flags. The new one is good at it. In the second row of the picture there’s a gap about the width of a Minister of Immigration.', effects: (s) => { const id = joiner(s); return [...(id ? [seatTo(id, 'LPC')] : []), mem('harleen', 'abandoned', -8, 'You read what was said about me, and then you shook their hand.', { public: true }), mem('stroud', 'overruled', -3, 'You took one of mine. I’d like it noted that I’d have done the same.'), cap(5, 'Somebody crossed the floor to you'), feel(-0.3, 20, 'Took in somebody who’d campaigned against you.'), inc('plot', 0.4), news('standard', 'Conservative MP crosses to the Liberals', 'The Immigration Minister was “unable to attend”. Her office is one floor up.', 88), closes('aisle', 'traded')]; } },
      { id: 'sorry', label: 'Yes, after they’ve apologized to Harleen in person', hint: 'It might cost you the seat. It won’t cost you Harleen.', after: 'It takes two days to arrange and six minutes to happen. Nobody’ll say what was said.', effects: [mem('harleen', 'defended', 8, 'You made them say it to my face before you’d take the seat.')],
        gamble: { odds: () => 0.55,
          good: { after: 'Harleen comes out first. “Fine,” she says. “But not in the front row.” They cross on Monday, and she’s in the picture, looking straight at the camera.', effects: (s) => { const id = joiner(s); return [...(id ? [seatTo(id, 'LPC')] : []), cap(6, 'Somebody crossed the floor to you'), closes('aisle', 'traded'), news('standard', 'Conservative MP crosses to the Liberals', 'The Immigration Minister was there, and didn’t clap, and didn’t leave.', 84)]; } },
          bad: { after: 'They won’t say it. They say they’ll “think about the tone”, and by Wednesday Stroud’s heard, and by Thursday they’re standing behind her at a podium, nodding.', effects: [closes('aisle', 'stayed'), mem('stroud', 'favour', 1, 'You had one of mine on the doorstep, and asked for manners.')] } } },
      { id: 'no', label: 'Turn them down, politely, in private', hint: 'You’ll be the only one who knows you did it. Odile will.', after: '“You’re sure,” writes Odile. You’re sure. “OK,” she writes, and then, a minute later, which isn’t like her: “Good.”', effects: [closes('aisle', 'stayed'), mem('odile', 'publicPraise', 4, 'You turned down a seat because of how they got there.'), mem('harleen', 'defended', 5, 'I heard who you said no to. I wasn’t supposed to.')] },
    ],
    ifIgnored: { after: 'The Conservative who wanted to cross got tired of waiting, and went back to lunch.', effects: [closes('aisle', 'stayed')] },
  }),
];
/** The Conservative in the closest Ontario seat. */
function joiner(s: GameState): Id | null {
  return inParty(s, world(), 'CPC').filter((m) => m.region === 'ON' && m.kind === 'suburban' && m.id.startsWith('mp.')).sort((a, b) => a.margin - b.margin)[0]?.id ?? null;
}
function crosses(s: GameState): Effect[] {
  const id = drifter(s);
  return [seatTo(id, 'CPC'), closes('aisle', 'crossed'), mem(id, 'abandoned', -9, 'I asked about a bridge.', { public: true }), feel(-0.8, 40, `Lost ${nameOf(s, id)} to the Conservatives over a bridge.`), cap(-6, 'Somebody crossed the floor'), inc('plot', 0.7),
    news('standard', `${nameOf(s, id)} crosses the floor to the Conservatives`, `“${town(s)} asked for a bridge,” the MP said. “I got an answer in four minutes. It just wasn’t from my own side.”`, 94)];
}

export const peopleStories: Storyline[] = [
  { id: 'lunch', title: 'A lot of lunch', first: 'lunch.table', when: (s) => num(s, 'plot') >= 2.6 && inCaucus(s, rival(s)), now: (s) => `${nameOf(s, rival(s))} is having lunch with people who’ll have a vote if your job ever comes open.`,
    endings: { kept: 'Somebody tried to take your job, and you told them to go back to work. They did.', out: 'The one who wanted your job sat behind a pillar until it was open again.', heir: 'You never said when. You did say who.' } },
  { id: 'aisle', title: 'The far side of the aisle', first: 'aisle.rumour', when: (s) => s.week > (s.term?.began ?? 0) + 5 && inCaucus(s, drifter(s)), now: (s) => (chose(s, 'aisle.rumour', 'leave') || is(s, 'aisleLeft') ? 'Odile thinks somebody’s about to cross the floor. You told her it was a coffee.' : 'One of your MPs has been talking to the other side.'),
    endings: { crossed: 'Somebody crossed the floor over a bridge. The bridge got fixed four years later. Neither party sent anyone.', stayed: 'Somebody nearly crossed the floor, and didn’t, and hardly anyone knows.', traded: 'You took a seat from Meredith Stroud. She said it was well done. She said it in writing.' } },
];
export const peopleBeats: GameEvent[] = [...lunch, ...aisle];
