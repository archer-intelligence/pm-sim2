import { plot } from '../../engine/storylines/arcs';
import type { Ask } from '../../engine/types';
import { cap, did, inc, is, mem, news, num, onStrike, openVow, say, set, snub, sup } from './build';
import { settlement } from './events-middle';

export const asksTwo: Ask[] = [
  {
    id: 'clerk-hour', who: 'hollis', weeks: [3, 6],
    label: 'An hour with the Clerk', pitch: '“I would like to walk the Prime Minister through what happens if the vote is lost. Calmly, and well before it is relevant.”',
    body: (s) => `Hollis has made a chart. It has two branches, and at the end of both of them is the Governor General.\n\n“A tie is not a win,” they say. “The Speaker votes only to break one, and at third reading votes for things as they are. As they are, there is no bill.” They let that sit.\n\n${onStrike(s) || is(s, 'strike', 'quiet') || is(s, 'strike', 'notice') ? '“On another matter. The rail dispute is about rest. I’m told the Minister of Transport can reopen the duty rules for the whole industry. It isn’t in the departmental note. I find that interesting.”' : '“There is one more thing. You may always ask an honourable member to stay home. It is surprising how rarely anyone asks.”'}`,
    effects: [set('knowsRule', true), set('knowsTie', true), mem('hollis', 'favour', 4, 'You gave me an hour, and you listened for all of it.'), cap(2, 'You know the rules cold')],
    unmet: snub('hollis', 0.6, ['The Clerk’s hour was moved.', 'The Clerk’s hour was moved again.']),
  },
  {
    id: 'solange-mayors', who: 'solange', weeks: [3, 6], blocks: 2,
    label: 'Stand beside Solange in Baie-Sainte-Odile', pitch: '“They yell at me in French, they’ll yell at you in French, it’ll be nice. We’ll eat something.”',
    body: 'Two hundred people and one microphone. They do yell. Solange yells back, and then everyone’s laughing, and then a woman in a nurse’s jacket stands up and says she drives an hour and ten to work because there’s nowhere to live.\n\nIt goes quiet. “Ben, voilà,” says Solange. “That’s it, that’s the bill.”',
    effects: [mem('solange', 'defended', 7, 'You stood next to me while they yelled.'), mem('lucille', 'favour', 4, 'You came down the shore and took questions.'), sup(0.5), news('fleuve', '« Ben, voilà »', 'In Baie-Sainte-Odile, the Prime Minister took questions for two hours, and so did the housing bill.', 50)],
    unmet: snub('solange', 1.2, ['I went to face my mayors alone.', 'Again I went alone.', 'They ask me if you exist.']),
  },
  {
    id: 'table', who: 'farida', weeks: [4, 8], blocks: 2, repeats: true, when: (s) => (onStrike(s) || is(s, 'strike', 'notice')) && !is(s, 'faridaGone'),
    label: 'Sit at the table with both sides', pitch: (s) => (is(s, 'rest') ? '“They’ve got the rest rules in front of them. They want to hear it from you. *Come.*”' : num(s, 'table') === 0 ? '“A hotel in Dorval, eleventh floor. The coffee’s terrible. If you’re in the room they can’t leave it.”' : '“You came once and they both behaved for a day. Come again.”'),
    body: (s) => (is(s, 'rest') ? 'You say it across the table in one sentence: ten hours, every railway, by regulation. Gord Masny looks at Helen Straker. Helen Straker looks at her lawyer, and for the first time in three weeks the lawyer has nothing to add.\n\n“That’s it?” says Masny. “That’s been it the whole time,” says Farida.\n\nThey sign at 4:50 in the morning. Someone’s found doughnuts.'
      : num(s, 'table') === 0 ? 'Helen Straker’s team is on one side with binders. Gord Masny’s side has one binder and a lot of forearms. For nine hours they talk about money. Around midnight Masny says, to nobody, “My guy fell asleep at Hornepayne.” Straker stops writing.\n\nIt isn’t a deal. But they’re both coming back tomorrow.'
      : is(s, 'knowsRest') ? '“Say the thing about the roster,” you tell Masny. He does. Off at two, on at seven. Straker reads it twice. “We’d be at a disadvantage if it was only us,” she says slowly. “Then it won’t be only you,” you say.\n\nIt takes till dawn. Farida cries a little, and blames the coffee.' : 'You’re both better at this now. You get them to agree on benefits, travel and boots. Nobody can say what they’re stuck on. Something. It’s on the tip of the room’s tongue.'),
    effects: (s) => [inc('table', 1), mem('farida', 'favour', 3, 'You sat at the table.'), mem('masny', 'favour', 2, 'You sat at the table.'), cap(2, 'Seen at the rail table'), sup(0.3), ...(is(s, 'rest') || (num(s, 'table') >= 1 && is(s, 'knowsRest')) ? settlement(s) : [])],
    unmet: snub('farida', 1.5, ['There was a chair for you in Dorval.', 'They’ve stopped leaving the chair out.']),
  },
  {
    id: 'straker', who: 'straker', weeks: [3, 5], when: (s) => is(s, 'strike', 'notice') || is(s, 'strike', 'quiet') || onStrike(s),
    label: 'A quiet word with the railway’s president', pitch: 'Helen Straker would like fifteen minutes. She doesn’t say about what. Her office offers to send a car.',
    body: '“We’re very relaxed,” says Helen Straker, who is. “These things always end the same way. Four weeks, five, and then somebody in this building gets nervous.” She looks around at the building.\n\nShe hasn’t moved off her first offer, you realize, because she’s never once had to.',
    effects: [set('knowsBluff', true), mem('straker', 'favour', 1, 'You gave us fifteen minutes.'), cap(3, 'You know the railway is waiting for you to blink')],
  },
  {
    id: 'mosher-callback', who: 'mosher', weeks: [3, 5], when: (s) => openVow(s, 'callback'),
    label: 'Call Premier Mosher back', pitch: 'You said you would.',
    body: '“Well, look at that,” says the Premier. You can hear him pull over. You tell him the port money’s gone, and why, and that you should’ve said so on Monday. He swears for a while, creatively, about Quebec City and not about you.\n\n“You called back, though,” he says at the end.',
    effects: [set('calledBack', true), mem('mosher', 'favour', 3, 'You called back and told me the port money was gone.')],
  },
  {
    id: 'naval', who: 'hollis', weeks: [4, 8], when: (s) => openVow(s, 'naval') && !is(s, 'naval'),
    label: 'Get Defence to yes on the naval contract', pitch: '“Defence, Treasury Board and Public Works, in one room. They have asked, collectively, whether the Prime Minister is aware of the process.”',
    body: 'It’s a room full of people whose job is to say “not yet” and who are very good at it. You ask each of them, by name, what they’d need. It turns out that what they need is for somebody to ask.\n\nThe ships will be built in Halifax. A rear admiral shakes your hand as though you’ve been wounded.',
    effects: [set('naval', true), sup(0.5), mem('hugh', 'favour', 3, 'The ships are coming to Halifax.'), news('harbour', 'Halifax to build new naval ships', 'The contract is worth 2,300 jobs. The Premier was told in advance, he says, “for once”.', 72)],
  },
  {
    id: 'supper', who: 'mum', weeks: [3, 9], when: (s) => s.week % 2 === 1,
    repeats: true, label: 'Supper at home', pitch: '“I’m in Ottawa till Thursday. I made too much. You don’t have to talk.”',
    body: (s) => `You eat two plates at the counter, standing, until she makes you sit. She’s got the radio on and turns it off when it gets to you.\n\n“${s.week > 6 ? 'Your father used to say you can tell a job’s nearly done when you start to like it' : 'You were always like this before exams'},” says your mother. You sleep nine hours. In the morning three things that looked impossible look like Tuesday.`,
    effects: [cap(4, 'Slept nine hours')],
  },
  {
    id: 'winterlude', who: 'teo', weeks: [3, 4],
    label: 'Open Winterlude', pitch: '“Skates, kids, hot chocolate. Twenty minutes. Just don’t fall. *Please* don’t fall.”',
    body: 'You don’t fall. You’re passed by a five-year-old, then by the same five-year-old again. Someone hands you fried dough the size of a snowshoe for the cameras and it’s genuinely the best thing that happens to you in February.\n\nTeo gets his picture. In it, you’re laughing. He sends it to you without a caption.',
    effects: [sup(0.6), cap(1, 'Didn’t fall'), mem('teo', 'favour', 3, 'You did the skating.')],
  },
  {
    id: 'oakes-coffee', who: 'oakes', weeks: [4, 6],
    label: 'A coffee with the NDP House Leader', pitch: 'Odile set it up. “Seven votes. You don’t need them today. Go be a person at her.”',
    body: 'Tamsin Oakes was a tenant organizer for fourteen years. She tells you about a building on Lawrence Avenue where the elevator’s been out since August. She doesn’t ask you for anything. She does tell you the address.\n\n“If I ever need your vote,” you say. “You will,” says Tamsin.',
    effects: [mem('oakes', 'favour', 5, 'You had a coffee with me before you needed something.'), cap(1, 'Met the NDP House Leader')],
    unmet: snub('oakes', 0.8, ['I kept an hour for you.', 'I kept another hour for you.']),
  },
  {
    id: 'washington', who: 'hollis', weeks: [6, 7],
    label: 'Take the President’s call', pitch: '“The White House proposes sometime Tuesday. They have declined to be more specific. We suggest you do not leave the building.”',
    body: 'It comes at 4:15, after you’ve cancelled everything. He wants to talk about lumber, and dairy, and a golf course. He calls you “a fighter”. He calls the last prime minister that, too, and somebody named Doug.\n\nFor thirty-one minutes you agree with nothing and offend nobody. Hollis, on the other line, passes you a note: “Superb.” It’s the only compliment they’ve ever put in writing.',
    effects: [sup(0.4), cap(4, 'Handled the President'), set('washington', true)],
    unmet: () => [sup(-0.8), news('standard', 'Tariff threat after PM misses President’s call', '“They didn’t pick up,” the President posted. “Sad! We’ll be looking at lumber.”', 68), mem('hollis', 'snub', -2, 'The President called. The Prime Minister was elsewhere.')],
  },
  {
    id: 'truro', who: 'mosher', weeks: [6, 7], blocks: 2, when: (s) => onStrike(s) && !is(s, 'propane'),
    label: 'Go to the rink in Truro', pitch: 'There are ninety cots at centre ice. The Premier’s already there. He’s been serving soup.',
    body: 'You get handed a ladle. Nobody makes a speech. An old man in a moth-eaten toque asks if you’re the one who’s going to fix it, and you say you’re one of them, and he says, “Well, stir from the bottom, then.”\n\nPremier Mosher watches you stir from the bottom.',
    effects: [sup(0.9), mem('mosher', 'favour', 6, 'You came to the rink and you served soup.'), mem('hugh', 'favour', 2, 'You came to Truro.')],
    unmet: snub('mosher', 2, ['There’s people on cots in Truro, and I served the soup.']),
  },
  {
    id: 'bernie-walk', who: 'bernie', weeks: [4, 6],
    label: 'Walk around the block with Bernie', pitch: '“Outside. No phones. It’s minus nineteen, so I’ll be quick.”',
    body: (s) => `She waits until you’re past the guardhouse. “${is(s, 'knowsLeak') ? 'You were right about the memo. It was Julian. I’ve got it from the guy who photocopied it' : 'The costing memo. It was Julian’s office. I’ve got it from the guy who photocopied it'},” says Bernie. “I’ve had it for two weeks. I should’ve told you. I was waiting till I was sure, and then I was sure, and then I was waiting till you weren’t tired.”\n\nHer eyelashes have frozen. “${plot(s) >= 3.5 ? 'He’s counting, boss. He’s got Hugh and Simone, and he’s working on Brent.' : 'He isn’t counting yet. But he’s sharpening the pencil.'}”`,
    effects: [set('knowsLeak', true), mem('bernie', 'favour', 5, 'You walked around the block with me at minus nineteen.'), inc('plot', -0.8), cap(2, 'You know where Julian stands')],
    unmet: snub('bernie', 1, ['I asked you for ten minutes outside.', 'I asked again. Never mind.']),
  },
  {
    id: 'fill-job', who: 'bernie', weeks: [5, 8], when: (s) => !is(s, 'jobFilled'),
    label: 'Name the Parliamentary Secretary for Housing', pitch: '“The job’s been empty since October. It’s one chair. Pick a bum.”',
    body: (s) => `Bernie has two files. Devon’s is very thick. ${openVow(s, 'job.carol') ? 'Carol’s is one page and has a date on it.' : 'Carol’s is thin and says “bus driver, 22 years”.'}\n\n“Either one helps you Thursday the 25th,” says Bernie. “And the other one hears about it in about four minutes.”`,
    choices: [
      { id: 'devon', label: 'Devon Achterberg', hint: 'Ready, hungry, half-promised.', after: 'He says thank you, in a voice you haven’t heard before, and then he asks whether he can start today. It’s 6:40 p.m.',
        effects: (s) => [set('jobFilled', 'devon'), mem('devon', 'favour', 5, 'You gave me the job.'), ...(openVow(s, 'job.carol') ? [mem('carol', 'publicHumiliation', -4, 'You offered me the job and gave it to Devon.')] : [])] },
      { id: 'carol', label: 'Carol Haldane', hint: 'Nobody would see it coming, including Carol.', after: '“I drove a bus,” says Carol. You say you know. “Well,” she says. “It’s mostly people telling you where they need to go.”',
        effects: (s) => [set('jobFilled', 'carol'), mem('carol', 'favour', 8, 'You gave me the housing job. Me.'), sup(0.3), mem('devon', openVow(s, 'job.devon') && is(s, 'devonSure') ? 'publicHumiliation' : 'overruled', openVow(s, 'job.devon') && is(s, 'devonSure') ? -7 : -4, 'The job went to Carol. I sent flowers.')] },
    ],
    unmet: (times) => (times > 1 ? [mem('devon', 'snub', -1.5, 'The job’s still empty. I can see it from here.')] : []),
  },
  {
    id: 'wes-walk', who: 'wes', weeks: [5, 8],
    label: 'Go and see Wes Tarrant', pitch: 'He’s voting no and he’s told everyone. Odile’s crossed him off. “It’s a waste of a block,” she says. “He’s a nice man, though.”',
    body: 'He makes tea. There’s a photo of a grain elevator on his wall and a photo of the same spot without it. “Ottawa told us that’d be good for us, too,” says Wes.\n\nYou don’t argue. You ask him about it, and he tells you, for most of an hour. “I’ll still be voting no,” he says at the end. “But nobody’s ever asked me *why* before. They only ask me *whether*.”',
    effects: [mem('wes', 'favour', 5, 'You had tea and asked me why.')],
  },
  {
    id: 'julians-three', who: 'odile', weeks: [6, 9], when: (s) => plot(s) >= 2.5 && !is(s, 'exit'),
    label: 'Sit down with Julian’s friends', pitch: '“Hugh, Simone, Brent. They’re not *his*. They just think nobody else is asking.”',
    body: 'You take all three to the worst restaurant in Hull, where no reporter has ever gone. Hugh tells a story about a goat. Simone tells you what’s wrong with the bill’s section on co-ops, and she’s right. Brent has the lemon chicken and says that frankly, it’s good.\n\nNobody says the name Julian. On the sidewalk, Simone does. “He never fixed the co-op thing either,” she says.',
    effects: [mem('hugh', 'favour', 4, 'You took us for lemon chicken.'), mem('simone', 'favour', 5, 'You fixed the co-op section because I told you to.'), mem('brent', 'favour', 4, 'Frankly, that was a good supper.'), inc('plot', -0.6)],
  },
  {
    id: 'speech', who: 'solange', weeks: [8, 10], when: (s) => !is(s, 'pulled'),
    label: 'Write the closing speech with Solange', pitch: '“They’ve heard all the numbers. Somebody has to say what it’s *for*.”',
    body: (s) => `She’s got nine drafts and hates them all. ${is(s, 'priya') || is(s, 'priyaPublic') ? 'You show her Priya’s letter. She reads it standing up, and sits down.' : did(s, 'solange-mayors') ? '“The nurse,” you say. “Start with the nurse.” She throws out nine drafts.' : 'You ask her who the first person was that she couldn’t find a home for, when she was mayor. She answers right away. She knows the name of the street.'}\n\nBy ten there’s one page. It has no numbers in it at all.`,
    effects: [say('homes', 'speech', 'Everyone in this House went home last night. That’s all this is.'), set('speech', true), sup(0.4), mem('solange', 'favour', 4, 'We wrote it together.'), mem('devon', 'favour', 2, 'It was a good speech. I’d have cut the third line.'), mem('carol', 'favour', 2, 'That speech could’ve been about Kinross.'), mem('grant', 'favour', 1.5, 'No numbers in it. For once I didn’t mind.')],
  },
];
