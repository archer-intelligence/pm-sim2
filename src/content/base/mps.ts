import { THREAT } from '../../engine/config/tuning';
import { relation } from '../../engine/memory/memory';
import { plot } from '../../engine/storylines/arcs';
import type { Deal, GameState, Mp } from '../../engine/types';
import { inc, is, mem, news, num, onStrike, openVow, set, sup, vow } from './build';
import { people } from './people';

const density = (s: GameState): string => String(s.flags.density ?? 'full');
const costsKnown = (s: GameState): boolean => is(s, 'costing', 'owned') || is(s, 'published');
const feels = (s: GameState, who: string): number => relation(s, who, { people } as never);

/** The oldest tool in the building. It works on people who scare easily and don't already resent you. */
const threaten = (id: string, name: string, spine: number, they: string): Deal => {
  const walks = (s: GameState): boolean => spine > 2 || (spine === 2 && feels(s, id) < 1.5);
  return {
    id: 'threaten',
    label: 'Vote with us, or sit alone',
    hint: spine > 2 ? `${name} doesn’t scare easily.` : spine === 2 ? `Depends how much ${name} has already had to swallow.` : `${name} likes this job. Everyone will hear how you kept that vote.`,
    capital: THREAT.capital,
    after: (s) => (walks(s)
      ? `${name} hears you out, thanks you, and walks straight to the cameras in the foyer. By four o’clock ${they.toLowerCase()}’s sitting as an independent, and voting no.`
      : 'A long silence. “Understood, Prime Minister.” The title lands like a door.'),
    effects: (s) => (walks(s)
      ? [set(`out.${id}`, true), mem(id, 'abandoned', -12, 'You threatened to throw me out, so I left.', { public: true }), sup(-1), inc('plot', 0.5), news('standard', `${name} ${LAST[id]} quits the government side`, '“I was told how to vote or where to sit. I chose where to sit.”', 80), mem('odile', 'overruled', -2, 'You went around me and lost us one.')]
      : [inc(`push.${id}`, 1), inc('plot', 0.5), mem(id, 'publicHumiliation', -3, 'You told me to vote with you or sit alone.', { hidden: true })]),
  };
};
const LAST: Record<string, string> = Object.fromEntries(Object.values(people).map((p) => [p.id, p.name.split(' ').slice(1).join(' ')]));

const push = (s: GameState, id: string): number => num(s, `push.${id}`) * THREAT.push;
const julians = (s: GameState): number => (is(s, 'exit') ? 7 : 0) - 0.5 * (plot(s) - 1);

const seeThem = (id: string, label: string, hint: string, after: string, note: string, weight = 4): Deal => ({
  id: 'see', label, hint, block: true, after, effects: [mem(id, 'favour', weight, note)],
});

export const mps: Mp[] = [
  {
    id: 'carol', riding: 'Marten Lake–Kinross', base: -0.9, spine: 2,
    reason: (s) => (is(s, 'office') ? 'Her passport office is open again. So far she’s taking yes for an answer.'
      : is(s, 'officeNo') ? 'You told her the passport office isn’t coming back. She thanked you for being straight. That isn’t a yes.'
      : 'Her riding lost its passport office in September. She asked you about it. You said you’d look into it.'),
    pull: (s) => push(s, 'carol') + (is(s, 'office') ? 1 : 0) + (onStrike(s) ? -0.6 : 0),
    deals: [
      { id: 'office', label: 'Reopen the passport office', hint: 'About $2 million a year, and everyone else who lost one will hear.', when: (s) => !is(s, 'office'), capital: 4,
        after: 'She doesn’t say thank you right away. She says, “Which day?” You give her a day. She writes it down. Then she says thank you.',
        effects: [set('office', true), mem('carol', 'favour', 5, 'You reopened my passport office. I was there when they turned the lights on.'), news('prairie', 'Closed passport office to reopen in Marten Lake', 'The MP there was undecided on the homes bill. She isn’t saying what changed.', 50)] },
      { id: 'job', label: 'Offer her the housing job', hint: 'Parliamentary Secretary. You’ve half-promised it to Devon.', when: (s) => !is(s, 'jobFilled') && !openVow(s, 'job.carol'),
        after: '“Me?” she says. Then, because she is Carol, “Is that in writing?” It isn’t. She writes it down herself.',
        effects: [vow('job.carol', 'carol', 'make her Parliamentary Secretary for Housing.', 8, 'jobCarol', 8, ['You said the job was mine, and it was.', 'You said the housing job was mine. I wrote down the date you said it.']), mem('carol', 'promiseMade', 6, 'You offered me the housing job.')] },
      threaten('carol', 'Carol', 2, 'She'),
    ],
  },
  {
    id: 'devon', riding: 'Port Renfield', base: -1.1, spine: 1,
    reason: (s) => (is(s, 'jobFilled', 'devon') ? 'He has the job, and a new haircut.' : is(s, 'jobFilled') ? 'You gave his job to someone else.' : 'You told him in December there’d be something for him in the new year. He’s noticed that it’s the new year.'),
    pull: (s) => push(s, 'devon') + (is(s, 'jobFilled', 'devon') ? 2 : 0),
    deals: [
      { id: 'promise', label: 'Tell him the job is his', hint: 'Soon. Not today. He’ll hold you to it.', when: (s) => !is(s, 'jobFilled') && !is(s, 'devonSure'),
        after: 'He texts back in four seconds. “Thank you, PM. You won’t regret it.” There’s a second text with a transition plan attached.',
        effects: [set('devonSure', true), vow('job.devon', 'devon', 'make him Parliamentary Secretary for Housing.', 8, 'jobDevon', 9, ['You gave me the job when you said you would.', 'You told me twice the job was mine. It wasn’t.']), mem('devon', 'promiseMade', 4, 'You told me the job was mine.')] },
      seeThem('devon', 'Take him to a housing announcement', 'Costs a day. He’ll stand very close to the podium.', 'He knows the unit count by heart. A tenant hugs him. He looks, for a second, like someone who’d do this for free.', 'You put me at the podium in Surrey.', 3),
      threaten('devon', 'Devon', 1, 'He'),
    ],
  },
  {
    id: 'lucille', riding: 'Baie-des-Vents', base: 0.4, spine: 2,
    reason: (s) => (density(s) === 'towns' ? 'Her nine towns are exempt from the density rule. She has told all nine mayors personally.'
      : density(s) === 'low' ? 'Four storeys is better than six. Her mayors say so, through their teeth.'
      : 'The bill says any town that takes transit money must allow six storeys near the stops. Three of her mayors have called. One cried.'),
    pull: (s) => push(s, 'lucille') + (density(s) === 'towns' ? 2.4 : density(s) === 'low' ? 0.8 : -2.2),
    deals: [
      seeThem('lucille', 'Go and see her mayors', 'Costs a day. They’re angry, and they bake.', 'Nine mayors, one church basement, four kinds of pie. You don’t change the rule. You do listen for two hours, and Lucille watches you do it.', 'You came to Baie-des-Vents and let them yell at you.', 5),
      threaten('lucille', 'Lucille', 2, 'She'),
    ],
  },
  {
    id: 'grant', riding: 'Foothills North', base: -0.6, spine: 3,
    reason: (s) => (is(s, 'published') ? 'He’s read the published costing twice and found one typo. High praise.'
      : is(s, 'costing', 'owned') ? 'You said the real number out loud. He respects it. He still wants to see the annex.'
      : 'Says the costing is wrong. He may be right.'),
    pull: (s) => push(s, 'grant') + (is(s, 'published') ? 2.6 : costsKnown(s) ? 1.4 : is(s, 'costing', 'stood') ? -1.8 : -0.9) + (is(s, 'ndp', 'yes') ? -2 : 0),
    deals: [threaten('grant', 'Grant', 3, 'He')],
  },
  {
    id: 'marc', riding: 'Lac-des-Loups', base: 0.5, spine: 2,
    reason: (s) => (is(s, 'textSeen') ? 'He’s read the final text, initialled every page, and sent back two commas.' : 'Will vote yes if he sees the final text first. He’s said so three times, each time a little slower.'),
    pull: (s) => push(s, 'marc') + (is(s, 'textSeen') ? 1.6 : s.week >= 6 ? -1.6 : 0),
    deals: [
      { id: 'text', label: 'Send him the final text tonight', hint: 'Once he has it, you can’t change it without him noticing.', when: (s) => s.week >= 4 && !is(s, 'textSeen') && s.flags.density !== undefined,
        after: 'It goes over at nine. At 1:14 a.m. he replies: “Merci. Page 31, the comma.”',
        effects: [set('textSeen', true), mem('marc', 'favour', 3, 'You sent me the text when you said you would.')] },
      threaten('marc', 'Marc-Antoine', 2, 'He'),
    ],
  },
  {
    id: 'wes', riding: 'Assiniboine Flats', base: -3.6, spine: 3,
    reason: (s) => (density(s) === 'low' ? 'He’ll grant you four storeys is less wrong than six.' : 'Told his riding association on Sunday that he’s voting no. It’s about principle, so there’s nothing to trade.'),
    pull: (s) => push(s, 'wes') + (density(s) === 'low' ? 1.8 : density(s) === 'towns' ? 0.9 : -1.4),
    deals: [
      { id: 'home', label: 'Ask him to stay home that night', hint: 'Not a yes. An empty chair. He’d have to trust you.', capital: 3,
        when: (s) => feels(s, 'wes') >= 3,
        after: '“I won’t vote for it,” he says. “But my mother’s eighty-eight, and Thursday’s a long drive from here.” He puts out his hand.',
        effects: [set('home.wes', true), mem('wes', 'favour', 3, 'You asked instead of telling.')] },
      threaten('wes', 'Wes', 3, 'He'),
    ],
  },
  {
    id: 'hugh', riding: 'South Fundy', base: 2.7, spine: 1,
    reason: (s) => (is(s, 'exit') ? 'Julian says yes, so Hugh says yes.' : plot(s) >= 4 ? 'He’s stopped sitting with you at caucus. He sits with Julian.' : 'Fine, as far as anyone knows. Reads the Halifax papers closely.'),
    pull: (s) => push(s, 'hugh') + julians(s) + Math.max(-1.5, Math.min(1, feels(s, 'mosher') * 0.14)),
    deals: [
      seeThem('hugh', 'Ask him to dinner', 'Costs a day. He’ll tell Julian what you ordered.', 'He orders the lobster and tells you, without quite telling you, that he’d rather not have to choose. “Nobody’s asked me to yet,” he says. Yet.', 'You took me to dinner and didn’t ask for anything.', 4),
      threaten('hugh', 'Hugh', 1, 'He'),
    ],
  },
  {
    id: 'simone', riding: 'Don Ravine', base: 2.6, spine: 2,
    reason: (s) => (is(s, 'exit') ? 'Julian told her it’s a yes, so it’s a yes. She’s already measuring for curtains on his behalf.' : plot(s) >= 4 ? 'Her calls are going to voicemail. Her assistant is very polite about it.' : 'Loyal to the government. Loyal to Julian first.'),
    pull: (s) => push(s, 'simone') + julians(s),
    deals: [
      seeThem('simone', 'Ask what she actually wants', 'Costs a day. Few people do.', '“A department,” she says, before you’ve sat down. Then she laughs, and tells you about her riding for an hour, and doesn’t mention Julian once.', 'You asked what I wanted. Nobody asks.', 4),
      threaten('simone', 'Simone', 2, 'She'),
    ],
  },
  {
    id: 'brent', riding: 'Peace Junction', base: 2.9, spine: 2,
    reason: (s) => (is(s, 'ndp', 'yes') ? 'Frankly, he didn’t get elected to pass an NDP bill.' : plot(s) >= 4 ? 'Frankly, he has concerns. He has them to reporters.' : 'Grumbling about the cost, at a normal volume.'),
    pull: (s) => push(s, 'brent') + julians(s) + (is(s, 'ndp', 'yes') ? -2.4 : 0) + (is(s, 'costing', 'stood') ? -0.5 : 0),
    deals: [
      { id: 'cut', label: 'Give him a spending freeze to announce', hint: 'Small, real, and it comes out of something someone wanted.', capital: 5, when: (s) => s.week >= 4,
        after: '“Frankly,” he says, “that’s decent of you.” He announces it in front of a tractor.',
        effects: [mem('brent', 'favour', 5, 'You let me announce the freeze.'), mem('anjali', 'overruled', -2, 'You paid for Brent with the renovation grants.')] },
      threaten('brent', 'Brent', 2, 'He'),
    ],
  },
];
