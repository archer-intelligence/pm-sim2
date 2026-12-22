// What Meredith Stroud asks once the winter's behind you. She reads the same record you do.
import { live } from '../../engine/parliament/bills';
import type { FileId, GameState, Question } from '../../engine/types';
import { brokenVows, inc, is, lineOn, mem, news, publicBroken, said, say } from '../base/build';
import { hottest } from './asks-country';
import { feel, feels, heat, nameOf, seats, theRival } from './world';

const passed = (s: GameState): number => (s.term?.bills ?? []).filter((b) => ['senate', 'assent', 'regs', 'law'].includes(b.stage)).length;
const law = (s: GameState): string => [...(s.term?.bills ?? [])].reverse().find((b) => ['senate', 'assent', 'regs', 'law'].includes(b.stage))?.title ?? 'last bill';
const soft = (s: GameState) => (s.term?.bills ?? []).find((b) => b.soft.length > 0 && b.stage !== 'dead');
const lost = (s: GameState) => (s.term?.bills ?? []).find((b) => b.stage === 'dead');
const lastBroken = (s: GameState) => [...s.commitments].reverse().find((p) => p.status === 'broken' && p.public) ?? [...s.commitments].reverse().find((p) => p.status === 'broken');
const HOT: Record<FileId, string> = {
  housing: '“Mr. Speaker, a young couple in Guelph has been outbid eleven times. They keep the letters. How many letters does the Prime Minister recommend?”',
  health: '“Mr. Speaker, there’s a sign on the emergency room in Clinton, Ontario. It says ‘Back at 8.’ What should people have before eight?”',
  cost: '“Mr. Speaker, I’ve a receipt. Four people, one week, no steak. Three hundred and eighteen dollars. Which item does the Prime Minister think they should put back?”',
  trade: '“Mr. Speaker, in Welland the second shift was told on a video call. It lasted four minutes. Has the Prime Minister called them yet? I have. It took longer.”',
  energy: '“Mr. Speaker, this government has announced the same transmission line three times. Could the Prime Minister tell the House which of the three is plugged in?”',
  justice: '“Mr. Speaker, a hardware store in Surrey has replaced its front window nine times. The glazier’s given them a card, tenth one’s free. What’s the Prime Minister given them?”',
  immigration: '“Mr. Speaker, there’s a surgeon in Mississauga delivering groceries, and a waiting list for surgeons. Has the government considered introducing them?”',
  democracy: '“Mr. Speaker, I asked for a document in March. It came. It’s black.” She holds it up. “Would the Prime Minister read it to the House?”',
};

export const termQuestions: Question[] = [
  {
    id: 't-hot', term: true, topic: 'the thing people are angriest about', weight: 80, when: (s) => (s.term?.files[hottest(s)] ?? 0) >= 45, q: (s) => HOT[hottest(s)],
    answers: [
      { stance: 'answer', line: '“Here’s what’s been done, here’s what hasn’t, and here’s the month.”', after: (s) => (s.term?.bills.some((b) => b.file === hottest(s) && b.stage !== 'dead') ? 'You name the bill. You name the month. She writes the month down, which is a compliment and a threat.' : 'You get as far as the month. There isn’t a bill. She lets the silence run the length of a hockey shift.'), score: (s) => (s.term?.bills.some((b) => b.file === hottest(s) && b.stage !== 'dead') ? 2 : -1) },
      { stance: 'concede', line: '“They’re right to be angry, Mr. Speaker. So am I.”', after: 'It’s quiet for a second. She’d brought a follow-up for somebody who wasn’t going to say that.', score: 1, effects: (s) => [heat(hottest(s), -4)] },
      { stance: 'attack', line: '“That party had nine years, Mr. Speaker, and left us a pamphlet.”', after: 'Your side roars. It’s a very good roar. At home, a person who’s still got the problem changes the channel.', score: 0 },
      { stance: 'pivot', line: '“Let’s talk about what Canadians have built, Mr. Speaker.”', after: '“Let’s,” says Stroud, and sits down, and waits.', score: -1 },
    ],
  },
  {
    id: 't-broken', term: true, topic: 'a promise you broke', weight: 110, when: (s) => brokenVows(s) > 0,
    q: (s) => `“Mr. Speaker, the Prime Minister promised to ${(lastBroken(s)?.text ?? 'keep a promise.').replace(/\.$/, '')}. It was dated. I like that about the Prime Minister: they’re always dated.” She turns a page. “That date was ${s.week - (lastBroken(s)?.due ?? s.week) <= 2 ? 'last week' : 'a while ago'}.”`,
    answers: [
      { stance: 'concede', line: '“I said I would, and I didn’t. That’s on me.”', after: 'She looks at the next question, which is about you not admitting it. She turns that one over, too.', score: 2, effects: (s) => { const p = lastBroken(s); return [feel(0.3, 14, 'Owned up to a broken promise.'), ...(p ? [mem(p.to, 'favour', 2, 'You said in the House that you’d let me down.')] : [])]; } },
      { stance: 'answer', line: '“It’s late, Mr. Speaker. It’s coming.”', after: '“So’s Christmas,” says somebody across the aisle, and even your side laughs a bit.', score: 0, effects: [say('late', 'coming', 'It’s late. It’s coming.')] },
      { stance: 'attack', line: '“I’d take that from anyone who’d ever kept one.”', after: (s) => (publicBroken(s) > 2 ? 'It sounds fine. It doesn’t survive the next eleven seconds, in which she reads out the other ones.' : 'It lands. Not on her.'), score: (s) => (publicBroken(s) > 2 ? -2 : 1) },
      { stance: 'stonewall', line: '“Our record speaks for itself.”', after: '“It does,” says Stroud. “I’m only reading it aloud.”', score: -2 },
    ],
  },
  {
    id: 't-late', term: true, topic: 'something you said last time', weight: 95, when: (s) => said(s, 'late', 'coming') && brokenVows(s) > 0,
    q: (s) => `“Mr. Speaker, I asked about this before. The Prime Minister said, and it’s in Hansard, ‘${lineOn(s, 'late', 'coming') || 'It’s coming.'}’ I’ve checked under the tree.”`,
    answers: [
      { stance: 'answer', line: '“Then here’s the date, and here’s who to call if I miss it.”', after: 'You give her a number. It’s your office. It rings all afternoon. Teo has to buy a second phone.', score: 1 },
      { stance: 'pivot', line: '“I’m glad the member believes in something, Mr. Speaker.”', after: 'It gets a laugh, a real one. It’s in the wrong half of the country’s newscasts, but it’s in there.', score: 0 },
      { stance: 'stonewall', line: '“I refer the member to my previous answer.”', after: '“That *was* your previous answer,” says Stroud, with what looks for a second like sympathy.', score: -2 },
    ],
  },
  {
    id: 't-soft', term: true, topic: 'a bill you watered down', weight: 75, when: (s) => soft(s) !== undefined, q: (s) => `“Mr. Speaker, I’ve read the ${soft(s)?.title ?? 'bill'} twice. The first time it had teeth. Where does the Prime Minister keep the teeth?”`,
    answers: [
      { stance: 'answer', line: '“We changed it because people told us something true. I’d do it again.”', after: 'There’s some nodding, and not only on your side. She lets it go by, like a bus that isn’t hers.', score: 2 },
      { stance: 'attack', line: '“She voted against it with the teeth, Mr. Speaker. And without.”', after: 'Your bench loves it. She smiles as if you’d complimented her consistency.', score: 1 },
      { stance: 'pivot', line: '“It’s a strong bill.”', after: '“It *was*,” says Tamsin Oakes, from the far end, to a warm general laugh.', score: -1 },
    ],
  },
  {
    id: 't-lost', term: true, topic: 'the bill you lost', weight: 90, when: (s) => lost(s) !== undefined, q: (s) => `“Mr. Speaker, could the Prime Minister update the House on the ${lost(s)?.title ?? 'bill'}? I ask because I was there when it died, and I’d like to know where to send flowers.”`,
    answers: [
      { stance: 'concede', line: '“We didn’t have the votes. I should have known that before I asked for them.”', after: 'Behind you, very softly, Odile Kerr says “Thank you.”', score: 1, effects: [mem('odile', 'defended', 3, 'You took the count on yourself, in the House.')] },
      { stance: 'attack', line: '“She killed it, Mr. Speaker, and she’s asking about the flowers.”', after: 'It’s a good shot. It’s on every clip. She actually nods.', score: 2 },
      { stance: 'pivot', line: '“We’ve moved on to other priorities.”', after: '“So it wasn’t one, then,” says Stroud. She writes that down, too.', score: -1 },
    ],
  },
  {
    id: 't-rival', term: true, topic: 'who’s next', weight: 70, when: (s) => Number(s.flags.plot ?? 0) >= 4, q: (s) => `“Mr. Speaker, I’d a question for the Prime Minister, but I see ${nameOf(s, theRival(s))} is taking notes. Should I address it to them both?”`,
    answers: [
      { stance: 'attack', line: '“At least somebody over here’s taking notes. What’s she got, a colouring book?”', after: (s) => `It brings the house down. ${nameOf(s, theRival(s))} laughs slightly later than everyone else.`, score: 2, effects: [inc('plot', -0.3)] },
      { stance: 'answer', line: '“I’ve got people on this side who could do my job. She should try it.”', after: 'It’s the right answer. It’s so right that a few of them sit up a bit straighter, including the one you’d rather didn’t.', score: 1, effects: (s) => [mem(theRival(s), 'publicPraise', 2, 'You said I could do your job. In the House.'), inc('plot', 0.2)] },
      { stance: 'stonewall', line: '“There’s one Prime Minister, Mr. Speaker.”', after: '“For now,” says a voice. It came from *behind* you.', score: -2, effects: [inc('plot', 0.4)] },
    ],
  },
  {
    id: 't-empty', term: true, topic: 'what the government’s for', weight: 85, when: (s) => (s.term?.bills ?? []).filter(live).length === 0, q: '“Mr. Speaker, I have the government’s legislative agenda here.” She holds up a sheet of paper. It’s blank. She turns it over, and shows the House the other side.',
    answers: [
      { stance: 'concede', line: '“It’s a fair point, Mr. Speaker. She’ll have something to vote against by Friday.”', after: 'There’s a laugh. Desmond Pike doesn’t laugh. Desmond Pike’s looking at you like a dog at a leash.', score: 1 },
      { stance: 'attack', line: '“That’s the most detailed plan her party’s ever tabled.”', after: 'It’s a very good line. It was also, you realize as it leaves your mouth, a very good line for *her*.', score: 1 },
      { stance: 'pivot', line: '“We’re focused on delivering, Mr. Speaker.”', after: 'She turns the paper over again, slowly.', score: -2 },
    ],
  },
  {
    id: 't-passed', term: true, topic: 'the law you just passed', weight: 60, when: (s) => passed(s) > 0, q: (s) => `“Mr. Speaker, now that the ${law(s)} has passed, could the Prime Minister name one person it’s helped? One. I’ll wait.” She does.`,
    answers: [
      { stance: 'answer', line: '“Her name’s Doreen, she’s in Miramichi, and she’d like the member to call.”', after: (s) => (s.term?.bills.some((b) => b.stage === 'law') ? 'You give the area code. Somebody up in the gallery says, “That’s my *aunt*.”' : 'It isn’t in force yet. Doreen’s been *told* about it. There’s a correction by five.'), score: (s) => (s.term?.bills.some((b) => b.stage === 'law') ? 3 : -1) },
      { stance: 'concede', line: '“Nobody yet, Mr. Speaker. It starts in the spring. Ask me then.”', after: '“I’ll do that,” she says. She will, too. But it’s hard to clip.', score: 1 },
      { stance: 'pivot', line: '“Millions of Canadians, Mr. Speaker.”', after: '“I asked for one,” says Stroud.', score: -1 },
    ],
  },
  {
    id: 't-premier', term: true, topic: 'the premiers', weight: 50, when: (s) => ['mosher', 'delaney', 'kessler', 'archambault', 'holtby'].some((p) => feels(s, p) < -6), q: (s) => `“Mr. Speaker, ${nameOf(s, ['mosher', 'delaney', 'kessler', 'archambault', 'holtby'].sort((a, b) => feels(s, a) - feels(s, b))[0] ?? 'kessler')} has asked for one phone call. Is the Prime Minister’s phone broken, or is it just that end of it?”`,
    answers: [
      { stance: 'answer', line: '“We’ve talked, we disagree, and we’ll talk again. It’s a federation, not a fan club.”', after: 'Lionel Strand, who’s been asleep, says “Hear, hear.”', score: 2 },
      { stance: 'attack', line: '“She should ask what they said about *her*.”', after: 'She does. Within the hour, there’s a joint statement.', score: -1 },
      { stance: 'pivot', line: '“Canadians want us to work together.”', after: 'Yes, they do. That was the question.', score: -1 },
    ],
  },
  {
    id: 't-seats', term: true, topic: 'how long you’ve got', weight: 40, q: (s) => `“Mr. Speaker, by my count the Prime Minister has ${seats(s, 'LPC')} members, and by theirs it’s ${seats(s, 'LPC') - 3}. Whose count should I use?”`,
    answers: [
      { stance: 'attack', line: '“She’s welcome to use her own, Mr. Speaker. It’s the lower one.”', after: (s) => `${seats(s, 'CPC')} to ${seats(s, 'LPC')}. It’s only arithmetic, but it’s arithmetic with desk-thumping.`, score: 2 },
      { stance: 'answer', line: '“We’ll find out at the next vote. She should come.”', after: 'It’s a small dig about attendance. It’s a slightly unfair one. She lets you have it.', score: (s) => (is(s, 'paired') ? -2 : 1), effects: (s) => (is(s, 'paired') ? [mem('stroud', 'lied', -5, 'You knew why I’d been away. You made the joke.')] : []) },
      { stance: 'pivot', line: '“I’m counting the days we’ve got to get things done.”', after: 'Someone starts counting them, out loud, from the back row.', score: -1 },
    ],
  },
  {
    id: 't-money', term: true, topic: 'the deficit', weight: 60, when: (s) => (s.term?.spending ?? 0) > 9, q: (s) => `“Mr. Speaker, since the spring this government’s committed $${Math.round(s.term?.spending ?? 0)} billion a year that it hasn’t got. Does the Prime Minister know who has got it?”`,
    answers: [
      { stance: 'answer', line: '“It’s in the budget, on one page, with the bill at the bottom.”', after: 'Behind you there’s a small sound, which is Grant Wexler exhaling.', score: 2, effects: [mem('grant', 'favour', 1.5, 'You gave the real number.')] },
      { stance: 'attack', line: '“Which nurse would she like back, Mr. Speaker?”', after: '“The *billing*, Mr. Speaker,” says Stroud. “I’d like back the billing.” It’s a draw, and a loud one.', score: 0 },
      { stance: 'stonewall', line: '“The finances of the nation are sound.”', after: 'It’s got the ring of something carved over a door just before the door comes off.', score: -2 },
    ],
  },
  {
    id: 't-quiet', term: true, topic: 'what you did on the weekend', weight: 34, q: '“Mr. Speaker, the Prime Minister was in a coffee shop on Saturday and told a man named Dale that things were ‘getting there’. Where, Mr. Speaker, is there?”',
    answers: [
      { stance: 'answer', line: '“Dale asked about his mother’s hip, Mr. Speaker. She’s got a date now. That’s there.”', after: 'You can hear her not having known about the hip.', score: 2 },
      { stance: 'pivot', line: '“Dale’s a good man.”', after: 'By four o’clock they’ve found Dale. Dale has *notes*.', score: -1 },
      { stance: 'attack', line: '“I’d ask when she was last in a coffee shop.”', after: '“Saturday,” says Stroud. “With Dale.”', score: -2, effects: [news('standard', 'Who is Dale?', 'He drinks it black, votes when he feels like it, and has now met two party leaders in one Saturday.', 50)] },
    ],
  },
  {
    id: 't-rush', term: true, topic: 'cutting off debate', weight: 78, when: (s) => s.term?.bills.some((b) => b.rushed && b.stage !== 'dead') === true, q: '“Mr. Speaker, the government gave this House five hours on a bill that runs to ninety pages. I’ve had longer arguments about a parking ticket. What’s on page sixty?”',
    answers: [
      { stance: 'answer', line: '“The coming-into-force date. She’d have found it if she’d read past the cover.”', after: 'It *is* on page sixty. You’d had forty seconds’ warning, from Desmond, by eyebrow.', score: 2 },
      { stance: 'concede', line: '“It was tight. People have been waiting longer than five hours.”', after: 'It’s an answer. She’ll take that one to a law faculty and give a speech about it.', score: 1 },
      { stance: 'pivot', line: '“Every member had a chance to speak.”', after: 'Three members stand up to say they didn’t. One’s yours.', score: -2 },
    ],
  },
  {
    id: 't-lloyd', term: true, topic: 'whether you’ve read it', weight: 32, q: '“Mr. Speaker, has the Prime Minister read the Auditor General’s report on the government’s own buildings? There’s one in Moncton with a *tree* in it.”',
    answers: [
      { stance: 'concede', line: '“I’ve read it. I didn’t believe the tree. I sent somebody. There’s a tree.”', after: 'It’s the biggest laugh of the session, and both sides are in on it. The tree gets a name by Thursday.', score: 2, effects: [heat('democracy', -4)] },
      { stance: 'answer', line: '“We’ll have it out by spring, Mr. Speaker.”', after: 'In Moncton there’s a small protest. They like the tree.', score: 0 },
      { stance: 'stonewall', line: '“We accept all of the recommendations.”', after: '“Including the one about the *tree*?” It turns out they’re all about the tree.', score: -1 },
    ],
  },
];
