import { plot } from '../../engine/storylines/arcs';
import type { Ask } from '../../engine/types';
import { cap, inc, is, mem, news, said, say, set, snub, sup } from './build';

/** The second wave: people who start wanting you when the vote gets close. */
export const asksThree: Ask[] = [
  {
    id: 'kinross-hall', who: 'carol', weeks: [7, 9], blocks: 2,
    label: 'A town hall in Kinross', pitch: '“They want to ask you things. I told them you’re busy. They said, so are they.” It’s five hours each way in March.',
    body: (s) => `It’s a Legion hall with a drop ceiling, and it’s full. They ask about ${is(s, 'office') ? 'the passport office, but only to say it’s open and the lady’s nice' : 'the passport office, for forty minutes'}. They ask about the price of a bag of feed. A teenager asks where she’s supposed to live.\n\nCarol stands at the back the whole time with her arms folded. On the way out she says, “You stayed for the sandwiches. They noticed.”`,
    effects: [mem('carol', 'favour', 7, 'You drove to Kinross and stayed for the sandwiches.'), sup(0.6), news('prairie', 'PM takes questions in Kinross for three hours', 'And stayed for the sandwiches.', 40)],
    unmet: snub('carol', 1.4, ['They’d put out chairs.', 'I told them you were busy. They’ve stopped asking me why.', 'The hall’s booked for bingo now.']),
  },
  {
    id: 'quebec', who: 'solange', weeks: [6, 8],
    label: 'Meet Quebec’s Housing Minister', pitch: '“They want the money and not the rule. If you don’t see them, they’ll hold a press conference about how you didn’t see them.”',
    body: 'The delegation is four people and one sentence: homes are Quebec’s jurisdiction. They’re right, as it happens. The bill doesn’t order anybody to do anything. It only says that if you want the transit money, here’s what comes with it.\n\n“C’est joli,” says the minister. “It’s a very polite way to hold a man’s wallet.”',
    choices: [
      { id: 'deal', label: 'Let Quebec run its own version, with the same targets', hint: 'It’s been done before. Everyone west of Ottawa will want one, too.',
        after: 'It takes four hours to agree on the word “comparable”. The minister shakes your hand and says he’ll be criticizing it by five o’clock, and he’s punctual.',
        effects: [set('quebecDeal', true), mem('solange', 'favour', 5, 'You got me a deal I can defend at home.'), mem('lucille', 'favour', 5, 'Quebec gets to run its own program.'), mem('marc', 'favour', 4, 'You respected the jurisdiction. In writing.'), mem('wes', 'overruled', -2, 'Quebec gets out of it. My towns don’t.'), mem('brent', 'overruled', -3, 'Frankly, why does Quebec get its own?'), mem('anjali', 'overruled', -2, '“Comparable.”'), news('fleuve', 'Ottawa et Québec s’entendent sur le logement', 'A deal on homes money, and on the word “comparable”.', 62)] },
      { id: 'hold', label: '“Same rule for everyone.”', hint: 'Simple. They’ll go straight to the microphones.',
        after: 'They go straight to the microphones. In Moose Jaw, people you’ll never meet buy you a beer.',
        effects: [say('quebec', 'same', 'Same rule for everyone.'), mem('brent', 'favour', 4, 'Same rule for everyone, you said. Frankly, yes.'), mem('wes', 'favour', 2, 'At least you didn’t cut Quebec a side deal.'), mem('lucille', 'overruled', -3, 'You sent them away with nothing.'), mem('marc', 'overruled', -2, 'It’s our jurisdiction. You might have said so.'), news('fleuve', '« La même règle pour tous »', 'Quebec’s delegation left after forty minutes.', 60)] },
    ],
    unmet: snub('solange', 1.6, ['They flew in, and you weren’t there.', 'They held the press conference. I stood beside an empty chair.']),
  },
  {
    id: 'fundraiser', who: 'teo', weeks: [5, 8],
    label: 'The party fundraiser in Toronto', pitch: '“I know. *I know.* But if there’s an election in April we have enough money for eleven lawn signs.”',
    body: (s) => `Four hundred people pay for chicken. ${is(s, 'julian', 'fired') ? 'Julian isn’t there. Everyone tells you how much they don’t miss him, so often that you count.' : 'Julian works the room clockwise. You go counter-clockwise. You meet at the dessert table and are extremely nice to each other.'}\n\nYou shake every hand. You come home with a cold and three point one million dollars.`,
    effects: [cap(7, 'The party can afford an election'), mem('simone', 'favour', 3, 'You came to Toronto, and you worked the room.'), set('warchest', true)],
    unmet: (times) => [cap(-2, times === 1 ? 'Skipped the Toronto fundraiser' : 'Skipped it again. Donors talk')],
  },
  {
    id: 'grants-riding', who: 'grant', weeks: [7, 9], when: (s) => !is(s, 'out.grant'),
    label: 'Speak to Grant’s chamber of commerce', pitch: '“They’re accountants. I’ve told them you’ll take questions about the annex. Please have read the annex.”',
    body: (s) => `You’ve read the annex. ${is(s, 'published') ? 'So have they, now that there is one, and it goes the way it goes when people have the same page in front of them.' : 'They haven’t, because it was never published, and that’s the first question, and the second, and the ninth.'} Grant introduces you as “the Prime Minister, who came”. From Grant that’s a eulogy.`,
    effects: (s) => [mem('grant', 'favour', is(s, 'published') ? 6 : 2, 'You came to Foothills and took questions about the annex.'), sup(0.2)],
    unmet: snub('grant', 1.1, ['I’d told the chamber you were coming.', 'The chamber’s had to get a magician.']),
  },
  {
    id: 'break-tour', who: 'odile', weeks: [9, 9], blocks: 3,
    label: 'Six ridings in three days', pitch: '“They’re all home for the break, getting yelled at. Go and get yelled at with them. It’s three days, and you’ll hate the plane.”',
    body: 'Port Renfield, Foothills, Peace Junction, Kinross, Baie-des-Vents, South Fundy. In one of them it’s raining, and in one of them you’re not sure. You eat egg salad in all six.\n\nSomewhere over Lake Superior, Odile falls asleep with the sheet in her hand. You take it from her, gently, and look at it for a while. You know every name on it now. You know what their kitchens look like.',
    effects: [mem('devon', 'favour', 3, 'You came out for the break week.'), mem('grant', 'favour', 3, 'You flew to Foothills.'), mem('brent', 'favour', 3, 'You ate egg salad in Peace Junction. Frankly, a lot of it.'), mem('carol', 'favour', 3, 'You came home with me for the break.'), mem('lucille', 'favour', 3, 'You came down for the break week.'), mem('hugh', 'favour', 3, 'You were in Fundy when it counted.'), mem('odile', 'favour', 3, 'You did all six.'), sup(0.5)],
  },
  {
    id: 'builders', who: 'devon', weeks: [6, 8], when: (s) => !is(s, 'devonNo'),
    label: 'Open a site with Devon', pitch: '“Two hundred and twelve units. There’s a ribbon *and* a shovel. I’ve timed the light.”',
    body: 'The light’s perfect. Devon has thought of everything, including gloves for you in the right size. A carpenter tells you she’s built nine of these and can’t afford to live in one. Devon’s heard that before, you can tell, and he still has to look away.',
    effects: [mem('devon', 'favour', 5, 'You came to my site, and I’d timed the light.'), sup(0.6), news('standard', '“I’ve built nine of these. I can’t live in one”', 'A carpenter made the government’s case for it, at a site in British Columbia.', 42)],
    unmet: snub('devon', 1.2, ['I did the ribbon by myself.', 'I’ve still got your gloves.']),
  },
  {
    id: 'julian-budget', who: 'julian', weeks: [5, 7], when: (s) => !is(s, 'julian', 'fired'),
    label: 'Sign off the spring update with Julian', pitch: '“It needs the Prime Minister’s signature on thirty-one decisions. I’ve pre-ticked the ones I like.”',
    body: (s) => `He’s pre-ticked all of them. You go through one at a time. ${said(s, 'costing', 'own') || is(s, 'published') ? 'The homes money’s there, all of it, on page six. He’s put it on page six.' : 'The homes money’s on page twenty-two, in a footnote, which seems to be how things travel around here.'} You untick nine.\n\n“You’ve got better at this,” says Julian. It’s the nicest thing he’s ever said to you, and he looks a bit alarmed by it.`,
    effects: [mem('julian', 'favour', 5, 'You went through all thirty-one with me.'), inc('plot', -0.6), cap(2, 'Settled the spring update'), mem('brent', 'favour', 2, 'You unticked nine of them. Frankly, I’d have done twelve.')],
    unmet: (times) => [...snub('julian', 1.2, ['Thirty-one decisions, and no signature.', 'I’ve signed them myself. Somebody had to.'])(times), inc('plot', 0.4)],
  },
  {
    id: 'last-breakfast', who: 'odile', weeks: [10, 10],
    label: 'Breakfast with everyone on the sheet', pitch: '“All of them, one table. They’re harder to scare in a group. They’re also harder to be a jerk in front of.”',
    body: (s) => `The parliamentary dining room does eggs one way. ${plot(s) >= 4 ? 'Simone sits by the door. Hugh sits by Simone.' : 'Simone saves Hugh a seat, and it’s next to you.'} Nobody mentions Thursday. Then Lucille asks Grant what he does on the weekend, and it turns out Grant plays the accordion, and it’s the best meeting of the whole ten weeks.`,
    effects: [mem('lucille', 'favour', 2.5, 'You had us all to breakfast.'), mem('grant', 'favour', 2.5, 'You had us to breakfast. They know about the accordion now.'), mem('simone', 'favour', 2.5, 'You saved me a chair.'), mem('hugh', 'favour', 2.5, 'You had us all to breakfast.'), mem('marc', 'favour', 2.5, 'You had us to breakfast, and you didn’t mention Thursday.')],
  },
  {
    id: 'farewell-tour', who: 'hollis', weeks: [8, 10],
    label: 'Meet the Governor General', pitch: '“It’s customary to keep Her Excellency informed. It would be awkward if your next visit were your first this year.”',
    body: 'Tea, and a very old dog. She asks good questions and gives nothing away. As you leave she says, “I do hope I won’t see you Thursday,” and it takes you until the car to work out how kind that was.',
    effects: [mem('hollis', 'favour', 3, 'You kept the Governor General informed.'), cap(3, 'Tea at Rideau Hall')],
    unmet: snub('hollis', 0.7, ['Rideau Hall was told “next week”.', 'Rideau Hall has stopped asking.']),
  },
  {
    id: 'rent-cap', who: 'oakes', weeks: [7, 9], blocks: 2, when: (s) => (is(s, 'ndp', 'yes') || is(s, 'ndp', 'abstain')) && !is(s, 'rentCap'),
    label: 'Write the rent cap into the bill', pitch: '“A deal on a staircase is a rumour. Get me in a room with your lawyers.” Until it’s in the text, her seven votes aren’t on the sheet.',
    body: 'It’s two days in a windowless room with four lawyers and a thesaurus. Tamsin Oakes brings her own lunch and gives nothing away. At one point you argue for an hour about the word “may”.\n\n“Shall,” she says, for the ninth time. Shall it is. She initials the page. She reads it first.',
    effects: [set('rentCap', true), mem('grant', 'overruled', -2, 'A rent cap, at the last minute, with no costing.'), mem('brent', 'overruled', -2, 'Frankly, I didn’t get elected to pass Tamsin Oakes’s bill.'), mem('simone', 'overruled', -1.5, 'Julian says the rent cap will scare off builders.')],
  },
];
