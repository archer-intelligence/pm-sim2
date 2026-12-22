import type { Question } from '../../engine/types';
import { chose, inc, is, lineOn, mem, news, num, onStrike, publicBroken, said, say, set, sup } from './build';


/** Meredith Stroud's questions. The more you've given her, the heavier they weigh. */
export const questions: Question[] = [
  {
    id: 'q-number', topic: 'the cost of the homes bill', weight: 70,
    q: (s) => (said(s, 'costing', 'stand') ? `“Mr. Speaker, in January the Prime Minister told Canadians, and I quote, ‘${lineOn(s, 'costing', 'stand')}’ The Finance department says nineteen. One of them is wrong. Which one?”` : '“Mr. Speaker, for four months this government said nine billion. Its own department said nineteen. When did the Prime Minister stop believing that number?”'),
    answers: [
      { stance: 'answer', line: '“Nine is five years. Nineteen is ten. It’s nineteen, Mr. Speaker, and they’re homes.”', after: 'It’s so plain that the heckler loses his place.', score: 2, effects: (s) => (said(s, 'costing', 'stand') ? [say('costing', 'own', 'It’s nineteen, and they’re homes.'), sup(-0.3)] : []) },
      { stance: 'attack', line: '“When that party was in office, Mr. Speaker, it built four homes and a gazebo.”', after: 'Your side roars. Stroud waits it out, smiling, and says, “So there’s no answer.”', score: (s) => (said(s, 'costing', 'stand') ? -1 : 1) },
      { stance: 'pivot', line: '“What Canadians ask me about is rent, Mr. Speaker.”', after: 'True. Also not what she asked, and everyone heard her ask it.', score: 0 },
      { stance: 'stonewall', line: '“The government’s position has been clear.”', after: 'Someone across the aisle laughs. It’s a real laugh.', score: -2 },
    ],
  },
  {
    id: 'q-know', topic: 'when you first saw the $19-billion figure', weight: 95, when: (s) => !is(s, 'page', 'told') && s.week >= 3,
    q: '“A simple one, Mr. Speaker. Before January, had the Prime Minister seen the nineteen-billion-dollar figure? Yes or no?”\n\nShe sits down. She never sits down that fast.',
    answers: [
      { stance: 'concede', line: '“Yes. It was in a briefing in November. I initialled it, and I should have caught it.”', after: 'There’s a noise you’ve never heard in here before, which is three hundred people not making one. Stroud looks down at her next two questions. She can’t use either of them.', score: 1, effects: [set('page', 'told'), say('page', 'told', 'I initialled it, and I should have caught it.'), sup(-0.7), mem('grant', 'favour', 2, 'You told the House about the page.'), news('standard', 'PM tells House: “I should have caught it”', 'The Prime Minister saw the $19-billion figure in November.', 70)] },
      { stance: 'pivot', line: '“I see hundreds of figures a week, Mr. Speaker.”', after: '“That wasn’t a no,” says Stroud, to nobody and to every camera.', score: -1, effects: [say('page', 'dodged', 'I see hundreds of figures a week.')] },
      { stance: 'answer', line: '“No.”', after: 'It’s in Hansard now. Up in the gallery, someone from the Privy Council Office stops writing.', score: 2, effects: [set('misled', true), say('page', 'denied', 'No.', false), mem('hollis', 'lied', -5, 'The Prime Minister told the House something that is not in the file.', { hidden: true }), mem('anjali', 'lied', -4, 'You told the House you’d never seen it. I was watching.')] },
      { stance: 'stonewall', line: '“I’d refer the member to the Minister of Finance.”', after: 'Julian looks up from his phone, delighted to be referred to.', score: -1, effects: [inc('plot', 0.4)] },
    ],
  },
  {
    id: 'q-misled', topic: 'whether you misled the House', weight: 140, when: (s) => is(s, 'misled') && (is(s, 'page', 'told') || is(s, 'page', 'dodged') || is(s, 'page', 'denied') || is(s, 'page', 'blamed')),
    q: '“Mr. Speaker, I asked the Prime Minister yes or no. The answer was no. I have here page fourteen.” She doesn’t wave it. She just holds it. “Would the Prime Minister like to correct the record?”',
    answers: [
      { stance: 'concede', line: '“I would. I was wrong, and I apologize to the House.”', after: 'It’s the longest walk back to a seat that’s eleven inches behind you. But it’s done, and it’s the only thing that could’ve been.', score: 0, effects: [set('misled', false), sup(-1.5), mem('hollis', 'defended', 5, 'The record was corrected.'), news('standard', 'PM apologizes to House', '“I was wrong,” the Prime Minister said, correcting an answer about the $19-billion memo.', 90)] },
      { stance: 'answer', line: '“I answered to the best of my recollection.”', after: '“Recollection,” repeats Stroud. She lets the word hang in the air like a coat on a hook. The matter goes to committee.', score: -3, effects: [sup(-2), news('standard', 'Committee to probe PM’s “recollection”', 'MPs will ask whether the House was misled over page fourteen.', 90)] },
      { stance: 'attack', line: '“This is what they do, Mr. Speaker, instead of building anything.”', after: 'Your own side applauds late, and unevenly. Three of them don’t.', score: -3, effects: [sup(-1.6), mem('grant', 'lied', -4, 'You were asked to correct the record, and you attacked her.')] },
    ],
  },
  {
    id: 'q-passport', topic: 'Carol Haldane’s passport office', weight: 90, when: (s) => is(s, 'office'),
    q: '“Mr. Speaker, I have a photograph.” It’s on foam board. It’s the passport office in Marten Lake, with a balloon on the door. “Could the Prime Minister tell this House which *other* ridings are for sale?”',
    answers: [
      { stance: 'answer', line: '“People were driving four hours for a form, Mr. Speaker. Now they aren’t.”', after: 'Behind you, Carol Haldane says “That’s right,” out loud, in her bus-driver voice. The microphones get it.', score: 2, effects: [mem('carol', 'defended', 4, 'You stood up for my office in the House.', { public: true })] },
      { stance: 'attack', line: '“Her party closed ninety of them. We have photographs, too.”', after: 'Good line. She was in opposition at the time, but it’s a good line.', score: (s) => (is(s, 'trading') ? -1 : 1) },
      { stance: 'pivot', line: '“That office serves eleven thousand people, and every one of them pays taxes.”', after: '“For *sale*,” somebody calls. Somebody else makes a cash-register noise.', score: (s) => (is(s, 'trading') ? -2 : 0) },
    ],
  },
  {
    id: 'q-strike', topic: 'the rail strike', weight: 85, when: onStrike,
    q: (s) => `“Day ${(s.week - num(s, 'strikeWeek')) * 7 + 6}, Mr. Speaker. There are ${is(s, 'propane') ? 'empty platforms from Oshawa to Hamilton' : 'families sleeping on cots in a hockey rink'}. What, precisely, is the Prime Minister doing this afternoon?”`,
    answers: [
      { stance: 'answer', line: '“Making sure nobody drives a train on five hours’ sleep.”', after: (s) => (is(s, 'knowsRest') ? 'It’s the first time anyone’s said in public what the strike is about. Up in the gallery, pens move.' : 'It sounds right. You heard it from Farida in the hallway. You hope nobody asks you a second one.'), score: (s) => (is(s, 'knowsRest') ? 2 : 0) },
      { stance: 'pivot', line: '“I’d rather be at the table than in here, Mr. Speaker.”', after: (s) => (num(s, 'table') > 0 ? '“Then go!” yells someone. “I was there until three,” you say. That one works.' : '“Have you *been* to the table?” yells someone. You haven’t. You can feel it going around the room.'), score: (s) => (num(s, 'table') > 0 ? 2 : -2) },
      { stance: 'attack', line: '“The member would have ordered them back on day one, tired or not.”', after: '“Yes,” says Stroud, without getting up. A lot of people watching at home agree with her.', score: -1 },
      { stance: 'stonewall', line: '“We don’t negotiate on the floor of this House.”', after: 'It’s dull, and it’s correct. Farida nods at you from two seats down.', score: 0, effects: [mem('farida', 'favour', 1, 'You didn’t bargain from the floor of the House.')] },
    ],
  },
  {
    id: 'q-ordered', topic: 'how the rail strike ended', weight: 60, when: (s) => is(s, 'strike', 'ordered') || is(s, 'strike', 'legislated'),
    q: '“Mr. Speaker, I congratulate the Prime Minister on doing what I said to do, three weeks after I said to do it.”',
    answers: [
      { stance: 'concede', line: '“The member was right that it couldn’t go on. I wish it had ended another way.”', after: 'It’s so unexpected that she actually nods. Farida, beside you, breathes out.', score: 1, effects: [mem('farida', 'defended', 3, 'You told the House you wished it had ended another way.')] },
      { stance: 'attack', line: '“Even a stopped clock, Mr. Speaker.”', after: 'It gets a laugh from both sides. That’s rare, and worth something.', score: 1 },
      { stance: 'pivot', line: '“The trains are running, Mr. Speaker.”', after: 'They are. Nobody can say they aren’t.', score: 0 },
    ],
  },
  {
    id: 'q-julian', topic: 'your Finance Minister’s dinners', weight: 72, when: (s) => s.week >= 6 && !is(s, 'julian', 'fired') && !is(s, 'exit'),
    q: '“Mr. Speaker, I’m told the Minister of Finance gave a lovely dinner in Toronto. Could the Prime Minister tell us what was on the menu?” She turns a page. “Or *who*?”',
    answers: [
      { stance: 'attack', line: '“I’d ask the member who’s eating with *her* these days, Mr. Speaker. I hear there’s room.”', after: 'It’s cruel, and it’s quick. Two of her front bench look at the ceiling.', score: 2 },
      { stance: 'pivot', line: '“I hear the Minister paid for it himself. I hope the member’s taking notes.”', after: 'Julian laughs the loudest. You both know what that costs him.', score: 1, effects: [inc('plot', -0.3)] },
      { stance: 'answer', line: '“My colleagues can eat with whoever they like.”', after: 'Generous. It also confirms there was a dinner. Teo puts his head in his hands.', score: -1, effects: [inc('plot', 0.3)] },
    ],
  },
  {
    id: 'q-fired', topic: 'firing Julian Prowse', weight: 80, when: (s) => is(s, 'julian', 'fired'),
    q: '“Mr. Speaker, the Prime Minister has lost a Finance Minister. That’s careless. Was he fired for being wrong about nineteen billion dollars, or for being right?”',
    answers: [
      { stance: 'answer', line: '“A cabinet has to be able to trust itself. That’s all I’ll say, and it’s all there is.”', after: 'Four rows up, Julian Prowse inclines his head, the way a fencer does.', score: 1 },
      { stance: 'attack', line: '“She’s welcome to him, Mr. Speaker.”', after: 'It’s a very good line. Hugh, Simone and Brent aren’t laughing.', score: 2, effects: [inc('plot', 0.6)] },
      { stance: 'stonewall', line: '“I don’t discuss cabinet matters.”', after: '“Neither did he,” says Stroud. “Evidently.”', score: -1 },
    ],
  },
  {
    id: 'q-promises', topic: 'the promises you haven’t kept', weight: 100, when: (s) => publicBroken(s) > 0,
    q: (s) => `“Mr. Speaker, the Prime Minister promised, in public, to ${s.commitments.find((p) => p.status === 'broken' && p.public)?.text ?? 'do better.'} The date has come and gone. Should Canadians have written it down in pencil?”`,
    answers: [
      { stance: 'concede', line: '“I said I would, and I didn’t. I’ll wear that.”', after: 'You wear it. It’s heavy, but it’s the right size.', score: 0, effects: [mem('carol', 'favour', 2, 'You admitted you broke a promise. In the House.')] },
      { stance: 'pivot', line: '“We’ve kept forty-one others, Mr. Speaker.”', after: '“Name one,” says a voice, and there’s a very bad second and a half.', score: -2 },
      { stance: 'attack', line: '“The member’s promised to cut everything. I hope that one’s in pencil, too.”', after: 'Not bad. She writes it down.', score: 1 },
    ],
  },
  {
    id: 'q-mayors', topic: 'telling small towns how tall to be', weight: 58,
    q: (s) => (is(s, 'density', 'towns') || is(s, 'density', 'low') ? '“Mr. Speaker, first it was six storeys everywhere. Now it isn’t. Did the Prime Minister read the bill, or just initial it?”' : '“Mr. Speaker, there’s a church in Baie-Sainte-Odile that is four storeys tall. Under this bill, what does the Prime Minister propose to put beside God?”'),
    answers: [
      { stance: 'answer', line: '“Neighbours, Mr. Speaker.”', after: 'There’s half a second of nothing, and then your whole side is on its feet. Solange is hitting her desk with a book.', score: 2, effects: [mem('solange', 'publicPraise', 3, '“Neighbours.” I wish I’d said that.')] },
      { stance: 'pivot', line: '“No town has to take the money.”', after: 'Correct, and cold. Fourteen mayors hear it.', score: (s) => (is(s, 'density', 'towns') ? 1 : -1) },
      { stance: 'attack', line: '“She’d put up a sign that says No Vacancy.”', after: 'It gets a cheer. It doesn’t get a clip.', score: 0 },
    ],
  },
  {
    id: 'q-attend', topic: 'how often you miss Question Period', weight: 88, when: (s) => num(s, 'qpSkips') >= 1,
    q: (s) => `“Mr. Speaker, may I say what a pleasure it is to see the Prime Minister. We’d begun to leave a light on.” ${num(s, 'qpSkips') > 1 ? `She holds up ${num(s, 'qpSkips')} fingers.` : 'She holds up one finger.'}`,
    answers: [
      { stance: 'concede', line: '“Fair. I missed you too.”', after: 'Even the Speaker laughs. She has to wait for it to stop, and Meredith Stroud hates waiting.', score: 2 },
      { stance: 'answer', line: '“I was doing my job, Mr. Speaker.”', after: '“This *is* the job,” says Stroud. Annoyingly, it is.', score: -1 },
      { stance: 'attack', line: '“I’d come more often if the questions were better.”', after: 'Your side loves it. It’ll look a bit arrogant on the news, and it is on the news.', score: 0, effects: [sup(-0.2)] },
    ],
  },
  {
    id: 'q-count', topic: 'whether you have the votes', weight: 62, when: (s) => s.week >= 7,
    q: '“Mr. Speaker, I can count. I count four or five empty expressions behind the Prime Minister. Does this government have the votes to pass its own bill?”',
    answers: [
      { stance: 'answer', line: '“Come on the twenty-fifth, Mr. Speaker, and find out.”', after: 'Your side likes that. The ones on Odile’s list clap, too. She watches which ones clap last.', score: 1 },
      { stance: 'attack', line: '“I count one party in here with a plan to build anything.”', after: 'Solid. Forgettable. There are worse things.', score: 0 },
      { stance: 'pivot', line: '“I trust every member on this side to vote for homes.”', after: (s) => (num(s, 'plot') >= 4 ? 'You make the mistake of glancing at Simone. The camera makes it, too.' : 'You say it to them, not to her. A few of them sit up.'), score: (s) => (num(s, 'plot') >= 4 ? -1 : 2) },
    ],
  },
  {
    id: 'q-mosher', topic: 'what you told the Premier of Nova Scotia', weight: 92, when: (s) => chose(s, 'mosher-finds-out', 'spin', 'ignored'),
    q: '“Mr. Speaker, the Premier of Nova Scotia says he was told a decision wasn’t final when it was. Could the Prime Minister define ‘final’ for the House? Take your time.”',
    answers: [
      { stance: 'concede', line: '“I told him something that wasn’t so. I’ve no excuse for it.”', after: 'Quiet. Then, from the back, from Nova Scotia, one person claps. It’s Hugh.', score: 1, effects: [mem('hugh', 'favour', 3, 'You owned up about Mosher.'), mem('mosher', 'defended', 3, 'You said it in the House.')] },
      { stance: 'answer', line: '“Final means final, Mr. Speaker.”', after: '“*Ish*,” say about forty people together.', score: -3 },
      { stance: 'pivot', line: '“Nova Scotia’s getting record funding.”', after: '“For *what*?” calls Hugh Dallimore, who’s on your side.', score: -1 },
    ],
  },
  {
    id: 'q-ndp', topic: 'your deal with the NDP', weight: 90, when: (s) => is(s, 'ndp', 'yes') || is(s, 'ndp', 'abstain'),
    q: '“Mr. Speaker, who’s running this government? I ask because I’d like to send my questions to the right party.”',
    answers: [
      { stance: 'answer', line: '“Tenants got something out of it. I’d make that deal again.”', after: 'Tamsin Oakes doesn’t clap. She does look up.', score: 1, effects: [mem('oakes', 'favour', 2, 'You said you’d make the deal again.'), mem('brent', 'overruled', -1, 'You said you’d do it again. Frankly.')] },
      { stance: 'attack', line: '“She’s jealous, Mr. Speaker. Nobody’s returned her calls.”', after: 'Laughter, and some of it’s from the NDP.', score: 2 },
      { stance: 'pivot', line: '“That’s called Parliament, Mr. Speaker.”', after: 'The Clerk of the House, who never smiles, nearly does.', score: 1 },
    ],
  },
  {
    id: 'q-rent', topic: 'the rent', weight: 40,
    q: '“Mr. Speaker, in the time this bill has been before the House, the average rent has gone up ninety dollars. Not one shovel has touched the ground. What does the Prime Minister say to someone who’s paying it?”',
    answers: [
      { stance: 'answer', line: '“That it’s taken too long. And that she can vote for it in March.”', after: 'She doesn’t like that. It’s the first thing all afternoon she doesn’t have a card for.', score: 2 },
      { stance: 'concede', line: '“I’d say I’m sorry. And then I’d get back to work.”', after: 'It lands softly. Somebody’s mother is going to like that one.', score: 1, effects: [sup(0.3)] },
      { stance: 'attack', line: '“I’d say, look who’s been filibustering it.”', after: 'True since November. Nobody at home knows what a filibuster is, but they can tell when they’re being told whose fault it is.', score: 0 },
    ],
  },
  {
    id: 'q-tariffs', topic: 'lumber and the President', weight: 45, when: (s) => s.week >= 6,
    q: (s) => (is(s, 'washington') ? '“Mr. Speaker, the Prime Minister spent thirty-one minutes on the phone with the President. What did Canada get for it?”' : '“Mr. Speaker, there’s a sawmill in Vanderhoof with four hundred workers and one customer. What’s the plan?”'),
    answers: [
      { stance: 'answer', line: '“We got to still be talking. Ask around, Mr. Speaker. That isn’t nothing.”', after: 'Even some of her people know it isn’t nothing.', score: (s) => (is(s, 'washington') ? 2 : -1) },
      { stance: 'pivot', line: '“This bill needs lumber, Mr. Speaker. Ours.”', after: 'It’s neat. The member for the sawmill writes it down.', score: 1, effects: [mem('brent', 'favour', 1.5, 'You said the bill would buy our lumber.')] },
      { stance: 'attack', line: '“I won’t take lessons on standing up to anyone from that side.”', after: 'Everybody’s said this, from both sides, since 1867.', score: -1 },
    ],
  },
  {
    id: 'q-confidence', topic: 'taking confidence off the table', weight: 110, when: (s) => said(s, 'confidence', 'free'),
    q: '“Mr. Speaker, in September this bill was worth an election. On Sunday it wasn’t. What’s it worth today?”',
    answers: [
      { stance: 'answer', line: '“Homes, Mr. Speaker. It was never supposed to be about whether I keep mine.”', after: 'It’s a good line, and it’s nearly true, and both of those help.', score: 2 },
      { stance: 'attack', line: '“She’s disappointed. She’d already picked the drapes.”', after: 'Big laugh. She has, too. They’re grey.', score: 1 },
      { stance: 'stonewall', line: '“The government’s decision speaks for itself.”', after: 'It does. That’s the problem.', score: -2 },
    ],
  },
  {
    id: 'q-homes', topic: 'what the bill is for', weight: 50, when: (s) => s.week >= 9,
    q: '“Mr. Speaker, tomorrow we vote. Let me ask it plainly, because I’d honestly like to know. Why this bill?”\n\nIt’s the only real question she’s asked all winter.',
    answers: [
      { stance: 'answer', line: '“Because people who work in a town should get to live in it.”', after: 'You both stand there a second longer than you need to. “Thank you,” says Meredith Stroud, and sits down. She’s still voting no.', score: 2, effects: [mem('solange', 'favour', 2, 'You said why.'), mem('stroud', 'favour', 3, 'I asked a real question, and there was a real answer.')] },
      { stance: 'attack', line: '“Because hers was blank, Mr. Speaker.”', after: 'It gets the roar. You’ll wish, later, that you’d answered it.', score: 1 },
      { stance: 'pivot', line: '“Because Canadians deserve better.”', after: 'You can hear people at home leaving to put the kettle on.', score: -1 },
    ],
  },
];
