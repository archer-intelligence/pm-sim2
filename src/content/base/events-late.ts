import { mpSupport } from '../../engine/parliament/house';
import { relation } from '../../engine/memory/memory';
import { plot } from '../../engine/storylines/arcs';
import type { Content, GameEvent, GameState, Id } from '../../engine/types';
import { brokenVows, cap, inc, is, mem, news, say, set, sup } from './build';
import { mps } from './mps';
import { people } from './people';

const world = { people, mps } as unknown as Content;
const feels = (s: GameState, who: Id): number => relation(s, who, world);

/** The MP closest to the line: the one worth waking up. */
export function onTheFence(s: GameState): Id {
  const open = mps.filter((m) => !is(s, `out.${m.id}`) && !is(s, `home.${m.id}`));
  return open.map((m) => ({ id: m.id, d: Math.abs(mpSupport(s, m, world) + 0.6) })).sort((a, b) => a.d - b.d)[0]?.id ?? 'carol';
}
const first = (id: Id): string => (people[id]?.name ?? '').split(' ')[0] ?? '';

export const late: GameEvent[] = [
  {
    id: 'mosher-finds-out', weeks: [5, 9], weight: 0, medium: 'phone', speaker: 'mosher',
    setting: 'He’s parked. That’s how you know',
    title: 'Booked on the Tuesday',
    body: '“I had a nice young fella from the port authority in my office today,” says Premier Mosher. No engine. No turn signal. “He showed me the letter. It’s dated the Tuesday *before* we talked.”\n\nYou can hear him breathing. “You told me it wasn’t final. I told my *caucus* it wasn’t final.”',
    choices: [
      { id: 'sorry', label: '“I lied to you. I’m sorry.”', hint: 'He’s owed it. He won’t feel better. He might, later.',
        after: 'It takes him a long time. “My father used to say a man who’ll apologize will do it again,” he says. “I never knew if he meant the apologizing.” He starts the truck.',
        effects: [{ t: 'reveal', who: 'mosher' }, mem('mosher', 'defended', 4, 'You said it plain: you lied, and you were sorry.')] },
      { id: 'naval', label: 'Offer him the naval contract, now, today', hint: 'He’ll take it. He’ll know what it is.',
        after: '“That’s what I’m worth, is it?” he says. “All right. I’ll take it. I’ve got a shipyard to feed.” Then: “Don’t call this a favour.”\n\nDefence learns about it from the six o’clock news.',
        effects: [{ t: 'reveal', who: 'mosher' }, mem('mosher', 'favour', 5, 'You bought me off with the naval contract. I took it.'), set('naval', true), mem('hollis', 'overruled', -3, 'A contract was announced to end a phone call.'), news('harbour', 'Naval contract for Halifax', 'The Premier called it “long overdue”, and wouldn’t say what changed.', 70)] },
      { id: 'spin', label: '“It was final-ish.”', hint: 'You could say this. You really could.',
        after: '“Final-*ish*,” says the Premier of Nova Scotia. He says it again at his press conference. He says it so well that by evening it’s on a T-shirt.',
        effects: [{ t: 'reveal', who: 'mosher' }, mem('mosher', 'lied', -5, 'Final-*ish*, you said.', { public: true }), sup(-1.3), news('harbour', '“Final-ish”', 'Premier Mosher read out the Prime Minister’s explanation, slowly, twice.', 80)] },
    ],
    ifIgnored: { after: 'Premier Mosher found out about the port letter. He told a microphone instead of you.', effects: [{ t: 'reveal', who: 'mosher' }, sup(-1.2), mem('mosher', 'abandoned', -4, 'I caught you in it, and you wouldn’t even pick up.'), news('harbour', 'Mosher: “The Prime Minister lied to me”', 'A letter shows the port money was settled before the two spoke.', 85)] },
  },
  {
    id: 'julian-offer', weeks: [8, 9], weight: 100, when: (s) => plot(s) >= 2.5 && !is(s, 'exit'), medium: 'inPerson', speaker: 'julian',
    setting: 'Rideau Cottage, 9:15 p.m. He’s brought a bottle',
    title: 'Three votes, and a date',
    body: (s) => `“I won’t insult you,” says Julian Prowse. “Hugh, Simone and Brent. I can bring them, or I can let them follow their consciences.” He looks for a corkscrew as if he’s been in your kitchen before.\n\n“You win your vote. You get your homes. And in the fall you say you’ve done what you came to do.” The cork comes out without a sound. “${is(s, 'julian', 'fired') ? 'You fired me over a dinner. I’m being generous.' : 'I’d keep Solange. I’d keep the bill. I’d even keep the density rule.'}”`,
    advice: [
      { who: 'bernie', line: 'Don’t. Please. Not to him.' },
      { who: 'odile', line: 'I count votes, boss. I don’t count what they cost.' },
    ],
    choices: [
      { id: 'yes', label: '“The fall, then.”', hint: 'His three are yours. So is the date.',
        after: 'He pours two glasses and doesn’t gloat, which you’ll think about later. By morning Hugh, Simone and Brent are solid, and Bernie has guessed. She doesn’t say anything. She closes your door, gently, from the outside.',
        effects: [set('exit', true), mem('julian', 'favour', 8, 'You gave me the fall.'), mem('bernie', 'abandoned', -6, 'You promised Julian the job, and I had to work it out.', { hidden: true })] },
      { id: 'deputy', label: 'Offer him Deputy Prime Minister instead', hint: 'A title now against the job later. He can count too.', capital: 12, when: (s) => !is(s, 'julian', 'fired'),
        after: 'He considers the wine. “Deputy,” he says. “With the committee chairs?” With the committee chairs. “And the car?” And the car.\n\nHe leaves the bottle. You’ve bought a season, at retail.',
        effects: [inc('plot', -3), mem('julian', 'publicPraise', 6, 'You made me Deputy Prime Minister.', { public: true }), mem('farida', 'overruled', -2, 'You promoted Julian.'), mem('solange', 'overruled', -2, 'You promoted Julian.'), news('standard', 'Prowse named Deputy Prime Minister', 'A promotion for the man everyone says wants the job above it.', 78)] },
      { id: 'no', label: '“Then let them follow their consciences.”', hint: 'You’re betting he’s got fewer than he says.',
        after: 'He nods. He puts the cork back in the bottle and takes the bottle with him. At the door he turns. “I did vote for you, you know,” he says. “On the last ballot.” You’ll never find out if that’s true.',
        effects: [inc('plot', 1), cap(4, 'Turned down Julian Prowse'), mem('julian', 'snub', -3, 'I offered you a way out.'), mem('bernie', 'favour', 4, 'You told Julian no. In your own kitchen.')] },
    ],
    ifIgnored: { after: 'Julian came by the house. You had the porch light off. He left a bottle, and no note.', effects: [inc('plot', 1.6), mem('julian', 'snub', -4, 'I stood on your porch in March.')] },
  },
  {
    id: 'anjali-letter', weeks: [6, 9], weight: 100, when: (s) => !is(s, 'anjaliGone') && feels(s, 'anjali') < -1, medium: 'letter', speaker: 'anjali',
    setting: 'One page, typed, no corrections',
    title: 'Dear Prime Minister',
    body: (s) => `“I came here to build homes. ${is(s, 'density', 'low') ? 'We are now building the homes that were going to be built anyway.' : is(s, 'density', 'towns') ? 'I’ve started counting the ones we’re not building.' : 'I still believe we might.'}\n\n“I also brought you a page in January, and I’ve thought about what you said next more often than I’d like. I’ll stay through the vote if you want me to. I’d like you to want me to for a reason.\n\n“— A.B.”\n\nThere are no typos. She’d want you to know she checked.`,
    choices: [
      { id: 'walk', label: 'Go to her office. Don’t bring anyone', hint: 'It’s down one flight. You’ve never been.',
        after: 'It’s the size of a closet, and every wall is floor plans. You don’t make a speech. You ask her to show you one. An hour later you know what a point-access block is, and she’s tearing the letter into quarters.',
        effects: [mem('anjali', 'defended', 9, 'You came down to my office and asked me about floor plans.'), cap(-2, 'An hour nobody else could get')] },
      { id: 'stay', label: '“I need you until the 25th.”', hint: 'It’s a reason. It isn’t the one she asked for.',
        after: '“Okay,” she writes back. One word. She’s started putting periods at the end of things.',
        effects: [mem('anjali', 'snub', -2, 'I asked for a reason. You gave me a date.')] },
      { id: 'accept', label: 'Let her go, with thanks', hint: 'Teo will miss her. So will the bill.',
        after: 'You write her a good letter, a true one. She posts it without comment. Four hundred city planners you’ve never heard of say it’s the saddest day in Ottawa in years.',
        effects: [set('anjaliGone', true), sup(-0.5), mem('anjali', 'favour', 2, 'It was a good letter.'), news('standard', 'Author of homes bill leaves PMO', 'Anjali Brandt wrote the density rule. She won’t be there for the vote on it.', 60)] },
    ],
    ifIgnored: { after: 'Anjali’s letter went unanswered. On Friday her office was empty, except for the floor plans.', effects: [set('anjaliGone', true), sup(-0.6), mem('anjali', 'abandoned', -8, 'I wrote you a letter. You didn’t write back.')] },
  },
  {
    id: 'bernie-offer', weeks: [8, 8], weight: 100, medium: 'inPerson', speaker: 'bernie',
    setting: 'After everyone’s gone. She has her coat on',
    title: 'Something Bernie should have said',
    body: (s) => (feels(s, 'bernie') >= 5
      ? '“A bank called,” says Bernie. “In November. It’s a real job. It has *weekends*.” She’s looking at the coat rack. “I told them I’d answer after the vote. I should’ve told you in November. I’m telling you now.”'
      : '“A bank called,” says Bernie. “In November.” She lets you do the arithmetic. “Noor’s got it. It’ll be in the paper tomorrow that your Chief of Staff has one foot out the door. I wanted you to hear it from me. I wanted that in *November*, and then I didn’t.”'),
    choices: [
      { id: 'go', label: '“Take it. After the vote. You’ve earned weekends.”', hint: 'It’s the right thing to say. You’ll need her more than ever until then.',
        after: 'She laughs, and then she’s not laughing, and then she takes the coat off. “Fine,” she says. “Where were we.” She’s there until two.',
        effects: [mem('bernie', 'defended', 6, 'You told me to take the job. You meant it.'), cap(3, 'Bernie worked the phones until two'), say('bernie', 'go', 'You’ve earned weekends.')] },
      { id: 'stay', label: '“I can’t do this without you.”', hint: 'Also true.',
        after: '“No,” says Bernie. “You can’t.” She hangs the coat up. She calls the bank from the hallway, where she thinks you can’t hear.',
        effects: [mem('bernie', 'promiseMade', 3, 'You said you couldn’t do it without me, so I turned down the bank.'), set('bernieStayed', true), inc('plot', -0.5)] },
      { id: 'angry', label: '“November?”', hint: 'You’re entitled to it.',
        after: '“Yeah,” she says. “November.” She does up the coat, all the buttons, one at a time. “I’ll see you at seven,” she says. She will, too. That’s the worst part.',
        effects: [mem('bernie', 'snub', -5, 'Nineteen years, and you looked at me like that.')] },
    ],
    ifIgnored: { after: 'Bernie waited by the coat rack for a while on Thursday. You were on a call.', effects: [mem('bernie', 'snub', -5, 'I waited to tell you something. You were on a call.'), news('standard', 'PM’s top aide weighing bank job', 'Bernie Lalonde has had an offer since November, sources say.', 62)] },
  },
  {
    id: 'confidence', weeks: [9, 9], weight: 100, medium: 'inPerson', speaker: 'odile',
    setting: 'Odile, on a Sunday, in jeans. You didn’t know she owned jeans',
    title: 'The gun on the table',
    body: '“You said in September this bill was a matter of confidence,” says Odile. “If it goes down, you go down. I’ve used that. I’ve used it *hard*. It’s worth a few votes, them being scared of an election.”\n\nShe slides the count across the table, face down. “But it’s your gun. You can still take it off the table. Or you can leave the bill at home on Thursday and live to fight about something else.”',
    advice: [
      { who: 'bernie', line: 'Dead governments don’t build homes. Take it off.' },
      { who: 'hollis', line: 'A government may lose a bill and carry on, Prime Minister. It may not lose the House and carry on.' },
      { who: 'teo', line: 'Blink now and it’s the only thing anyone will ever write about you.' },
    ],
    choices: [
      { id: 'keep', label: 'Leave it on the table', hint: 'Everything on Thursday. They know you mean it.',
        after: 'Odile turns the count face up. She’s already written THURSDAY across the top of it, and underlined it, like a principal. “Good,” she says. “I hate jeans.”',
        effects: [say('confidence', 'keep', 'If this House won’t build homes, it should find a government that will.'), mem('odile', 'defended', 3, 'You backed my count.'), cap(3, 'Held firm on the confidence vote')] },
      { id: 'free', label: 'Take it off. If the bill dies, the government doesn’t', hint: 'Losing won’t be the end, if your own caucus still wants you. The nervous ones will feel free to vote no.',
        after: 'You say it to the cameras on the way into church. By noon two of Odile’s maybes have stopped being scared. “Well,” she says, “that’s what a gun’s for.”',
        effects: [set('confidence', false), sup(-0.8), mem('devon', 'snub', -2, 'There’s no election now. I can vote how I like.'), mem('lucille', 'snub', -2, 'There’s no election now. My mayors know it.'), mem('hugh', 'snub', -2, 'No election. So there’s no rush to stand with you.'), say('confidence', 'free', 'This is about homes, not about me.'), mem('odile', 'overruled', -3, 'You took away the only thing holding my count up.'), mem('stroud', 'favour', 1, 'You flinched.'), news('standard', 'PM blinks on confidence vote', 'If the homes bill fails on Thursday, the government will carry on.', 90)] },
      { id: 'pull', label: 'Don’t hold the vote at all', hint: 'The bill dies. You might not, if your own caucus still wants you after that.',
        after: '“Okay,” says Odile. She folds the count into a small square and puts it in her pocket. “Somebody should phone Solange,” she says. Neither of you moves.',
        effects: [set('pulled', true), sup(-2), say('confidence', 'pull', 'We’ll bring it back when it’s ready.'), mem('solange', 'abandoned', -9, 'You pulled my bill. I heard it on the radio.'), mem('anjali', 'abandoned', -8, 'You had the votes, or you didn’t. You never found out.'), mem('odile', 'overruled', -4, 'You never let me find out if I was right.'), news('standard', 'Homes bill shelved', 'The government pulled it four days before the vote.', 98)] },
    ],
    ifIgnored: { after: 'You didn’t answer Odile, so the gun stays where it is.', effects: [mem('odile', 'snub', -2, 'I came in on a Sunday.')] },
  },
  {
    id: 'last-call', weeks: [10, 10], weight: 100, medium: 'phone', speaker: onTheFence,
    setting: 'Wednesday, 11:40 p.m. One light left on Odile’s sheet that keeps changing',
    title: (s) => `${first(onTheFence(s))} is awake`,
    body: (s) => {
      const id = onTheFence(s);
      const best = [...s.memories].filter((m) => m.who === id).sort((a, b) => Math.abs(b.weight) - Math.abs(a.weight))[0];
      return `“I figured you’d call,” says ${people[id]?.name}. There’s a television on low somewhere behind the voice.\n\n“${best ? `I keep going back over it. ${best.note}` : 'We’ve never really talked, have we. Ten weeks, and I’m the one you call last.'}”\n\nA long breath. “So. What do you want to say to me?”`;
    },
    choices: [
      { id: 'truth', label: '“Vote how you need to. I’ll understand it.”', hint: 'Only means something from someone who’s kept their word.',
        after: (s) => (brokenVows(s) <= 1 ? 'Nothing, for so long that you check the phone. “Damn it,” says the voice, not unkindly. “I had a whole speech.”' : '“Yeah,” says the voice. “I will.” The television goes up a little.'),
        effects: (s) => [mem(onTheFence(s), 'favour', brokenVows(s) <= 1 ? 6 : 1, 'You called me the night before and told me to vote how I needed to.')] },
      { id: 'homes', label: 'Talk about the homes, and nothing else', hint: 'The case for the bill. Someone might be listening.',
        after: 'You talk about a street you know, and who can’t live on it anymore. You don’t say “transit-oriented”. When you’re done there’s a pause. “You should’ve said it like that in January,” says the voice.',
        effects: (s) => [mem(onTheFence(s), 'favour', 3.5, 'You told me about the street. No talking points.')] },
      { id: 'owe', label: '“I’ll owe you. Whatever you need.”', hint: 'An open cheque. Someone will fill it in.', capital: 5,
        after: '“Whatever I need,” says the voice. You hear a drawer open. You hear a pen.',
        effects: (s) => [mem(onTheFence(s), 'promiseMade', 5.5, 'You said you’d owe me. Whatever I needed.'), set('owes', onTheFence(s))] },
    ],
    ifIgnored: { after: (s) => `You didn’t make the last call. ${first(onTheFence(s))}’s light was on until two.`, effects: (s) => [mem(onTheFence(s), 'snub', -2, 'I was up. You didn’t call.')] },
  },

  // ---------- Moments: short, human, mostly not about winning ----------
  {
    id: 'm-mum', weeks: [2, 4], weight: 60, medium: 'text', speaker: 'mum',
    setting: 'Mum', title: 'Mum',
    body: '“Saw you on the news. You look tired. Is that the blue tie? I thought we got rid of the blue tie”\n\n“Doreen next door says the homes are costing double. I told her you’d explain it to her at Easter”\n\n“Eat something”',
    choices: [
      { id: 'reply', label: '“I ate. It’s navy.”', hint: 'You didn’t. It’s blue.', after: '“Navy,” she writes. Then a photo of the tie, from 2011, circled.', effects: [cap(1, 'Mum texted')] },
      { id: 'call', label: 'Call her', hint: 'Eleven minutes you don’t have.', after: 'She tells you about Doreen’s hip for ten minutes, and for ten minutes nobody needs anything from you.', effects: [cap(2, 'Called home')] },
    ],
    ifIgnored: { after: 'You left Mum on read. She can see that now. Doreen showed her how.', effects: [] },
  },
  {
    id: 'm-elevator', weeks: [3, 6], weight: 55, medium: 'inPerson', speaker: 'wes',
    setting: 'The slow elevator in the Confederation Building', title: 'Four floors with Wes Tarrant',
    body: 'The doors close. It’s you and the one MP who’s told everybody he’s voting against you.\n\n“Cold,” says Wes Tarrant.\n\nOne floor.',
    choices: [
      { id: 'cold', label: '“Cold.”', hint: 'Solid. Nobody ever got hurt with “cold”.', after: 'Two floors. “It’s a dry cold, though,” says Wes. Three. “It is,” you say. The doors open. It’s the best meeting you’ve had all week.', effects: [mem('wes', 'favour', 1.5, 'We talked about the weather, and you didn’t ask me for anything.')] },
      { id: 'mother', label: '“How’s your mother?”', hint: 'She’s eighty-eight. You happen to know that.', after: 'He looks at you properly. “Curling,” he says. “Still. She’s a menace.” He holds the door for you. He’s still voting no.', effects: [mem('wes', 'favour', 3.5, 'You asked about my mother.')] },
      { id: 'bill', label: '“Can I change your mind?”', hint: 'You’ve got three floors.', after: '“No,” says Wes. Two floors is a very long time.', effects: [mem('wes', 'snub', -1, 'You worked me in an elevator.')] },
    ],
    ifIgnored: { after: 'You took the stairs, to avoid Wes Tarrant. He’d taken the stairs, too.', effects: [] },
  },
  {
    id: 'm-letter', weeks: [5, 8], weight: 65, medium: 'letter', speaker: 'child',
    setting: 'Lined paper, green marker. The mailroom put it on top', title: 'A letter from Priya, age 8',
    body: (s) => `“Dear Prime Minister, my dad says we might have to move again because of the rent. This will be my 4 school. I am good at math so I counted.\n\n“${is(s, 'strike', 'on') ? 'Also my grandpa drives a train and he is home now and he is very annoying.' : 'Also do you have a dog.'}\n\n“From Priya. P.S. please write back, not a computer.”`,
    choices: [
      { id: 'write', label: 'Write back, by hand', hint: 'It won’t change a vote.', after: 'It takes three tries, because everything you write sounds like a speech. In the end you tell her that you’re counting too.\n\nTeo asks if he can use it. You say no.', effects: [set('priya', true), cap(2, 'Remembered what the bill is for')] },
      { id: 'read', label: 'Read it out in the House', hint: 'It’s a good letter. She’s eight.', after: 'You read it well. Your side stands up. Across the aisle even Stroud looks at her desk.\n\nBy evening two networks have found Priya’s school. The fourth one.', effects: [sup(1.1), set('priyaPublic', true), say('homes', 'priya', 'This will be her fourth school. She counted.'), mem('anjali', 'snub', -3, 'You read a child’s letter for the clip.'), news('standard', '“She counted”', 'The Prime Minister read a letter from an eight-year-old in the House. It worked.', 52)] },
    ],
    ifIgnored: { after: 'A computer wrote back to Priya.', effects: [] },
  },
  {
    id: 'm-guard', weeks: [6, 9], weight: 50, medium: 'inPerson', speaker: 'guard',
    setting: 'The side door of West Block, 11:20 p.m.', title: 'Reg, on the night desk',
    body: '“You know who used to come out this late?” says Reg, who’s been on this door for thirty-one years. “All of them. Right near the end.”\n\nHe hears it. “I don’t mean — ” He looks at the ceiling. “Or right near the *start*,” says Reg. “That happened, too.”',
    choices: [
      { id: 'laugh', label: 'Laugh. It’s been a while', hint: 'He’ll tell his wife.', after: 'You both laugh for longer than it deserves. “Watch the ice, Prime Minister,” says Reg. For once it isn’t a metaphor. It’s just ice.', effects: [cap(2, 'Laughed, for once')] },
      { id: 'which', label: '“Which one do you think this is, Reg?”', hint: 'He’s seen six of you.', after: 'He thinks about it honestly, which nobody else has done all month. “The ones who ask,” he says, “usually had another year in them.”', effects: [cap(2, 'Reg gives you another year')] },
    ],
    ifIgnored: { after: 'You left by the front door this week. Reg asked if you were all right.', effects: [] },
  },
];

