import type { Person } from '../../engine/types';

// Everyone here is invented. `recognizable` marks offices held by few enough people that a reader
// could match them to someone real: those characters never get scandal or misconduct (README 8).
const list: Person[] = [
  // Staff
  { id: 'bernie', name: 'Bernie Lalonde', role: 'Chief of Staff', group: 'staff', core: true, base: 6,
    about: 'Ran your first campaign out of a closed chicken restaurant. Hasn’t taken a full weekend since. Says “fine” when things are not.',
    want: 'For you to still be here in April.' },
  { id: 'teo', name: 'Teo Marchetti', role: 'Communications Director', group: 'staff', core: true, base: 3,
    about: 'Twenty-nine. Thinks in headlines and eats standing up. Usually right about tomorrow and wrong about next month.',
    want: 'One clean week.' },
  { id: 'anjali', name: 'Anjali Brandt', role: 'Policy Director', group: 'staff', core: true, base: 4,
    about: 'Wrote the homes bill, including the clause everyone hates. Used to teach. Still marks up other people’s memos.',
    want: 'The bill, whole, with the density rule in it.' },
  { id: 'hollis', name: 'Hollis Grantham', role: 'Clerk of the Privy Council', group: 'staff', core: true, base: 1,
    about: 'Has served four prime ministers and will serve the next one. They have never once told you what they think of you.',
    want: 'That it be done properly.' },
  // Ministers
  { id: 'odile', name: 'Odile Kerr', role: 'Chief Whip', group: 'ministers', core: true, base: 5,
    about: 'Former high-school principal. Knows which MPs are sleeping badly, and why.',
    want: 'Never to lose a vote she said she’d win.' },
  { id: 'farida', name: 'Farida Osman', role: 'Minister of Labour', group: 'ministers', core: true, base: 1,
    about: 'Spent eleven years as a labour arbitrator. Got the job because nobody else wanted it, and knows that too.',
    want: 'A deal made at a table, not in Parliament.' },
  { id: 'julian', name: 'Julian Prowse', role: 'Minister of Finance', group: 'ministers', core: true, base: 0,
    about: 'Charming, exact, never late. Came second to you by 212 ballots. Mentions it less than you’d expect.',
    want: 'Your job. He’s in no rush. He’s in some rush.' },
  { id: 'solange', name: 'Solange Ferland', role: 'Minister of Housing', group: 'ministers', core: true, base: 3,
    about: 'Mayor for nine years before this. Still answers her own phone. The homes bill has her name on it.',
    want: 'To go home to Baie-Sainte-Odile and not get yelled at in the grocery store.' },
  // Caucus
  { id: 'carol', name: 'Carol Haldane', role: 'MP for Marten Lake–Kinross', group: 'caucus', core: true, base: -1,
    about: 'Drove a school bus until she was fifty. Won by 611 votes. Keeps a list of what she’s been told, with dates.',
    want: 'The passport office back.' },
  { id: 'devon', name: 'Devon Achterberg', role: 'MP for Port Renfield', group: 'caucus', core: true, base: 1,
    about: 'Thirty-four, prepared, impatient. Was told in December there’d be “something in the new year”.',
    want: 'To be Parliamentary Secretary for Housing by spring.' },
  { id: 'lucille', name: 'Lucille Poirier-Dunn', role: 'MP for Baie-des-Vents', group: 'caucus', core: false, base: 0, about: 'Her riding is nine small towns and one opinion.', want: 'Her mayors off her back.' },
  { id: 'grant', name: 'Grant Wexler', role: 'MP for Foothills North', group: 'caucus', core: false, base: 0, about: 'Chartered accountant. Reads the annexes. Has never once been scared of you.', want: 'A number he can defend.' },
  { id: 'marc', name: 'Marc-Antoine Vigneron', role: 'MP for Lac-des-Loups', group: 'caucus', core: false, base: 1, about: 'A notary. Won’t sign what he hasn’t read.', want: 'The final text, before the final hour.' },
  { id: 'wes', name: 'Wes Tarrant', role: 'MP for Assiniboine Flats', group: 'caucus', core: false, base: 0, about: 'Believes Ottawa shouldn’t tell a town how tall to be. Believes most things that firmly.', want: 'To be able to go home.' },
  { id: 'hugh', name: 'Hugh Dallimore', role: 'MP for South Fundy', group: 'caucus', core: false, base: 0, about: 'Nova Scotian, sociable, golfs with Julian.', want: 'To be on the right side of whatever happens.' },
  { id: 'simone', name: 'Simone Okpara', role: 'MP for Don Ravine', group: 'caucus', core: false, base: 0, about: 'Ran Julian’s leadership campaign in Toronto. Good at it.', want: 'Cabinet. Anyone’s.' },
  { id: 'brent', name: 'Brent Lisowski', role: 'MP for Peace Junction', group: 'caucus', core: false, base: 0, about: 'Fiscal hawk. Uses the word “frankly” before saying something frank.', want: 'Less spending, frankly.' },
  // Outside
  { id: 'mosher', name: 'Ian Mosher', role: 'Premier of Nova Scotia', group: 'outside', core: true, recognizable: true, base: 0,
    about: 'Warm, loud, forgets nothing. Always calls from the truck.',
    want: 'You, standing in Halifax, with something to announce.' },
  { id: 'stroud', name: 'Meredith Stroud', role: 'Leader of the Opposition', group: 'outside', core: true, recognizable: true, base: -6,
    about: 'Conservative. A litigator: never asks a question she doesn’t know the answer to. Privately courteous, which is worse.',
    want: 'To be the one asking for your resignation, politely.' },
  { id: 'oakes', name: 'Tamsin Oakes', role: 'NDP House Leader', group: 'outside', core: false, recognizable: true, base: -2, about: 'Seven votes and a long memory for back-to-work laws.', want: 'Something she can take home to tenants.' },
  { id: 'noor', name: 'Noor Vasquez-Hale', role: 'The Canadian Standard', group: 'outside', core: false, base: 0, about: 'Parliamentary bureau. Asks short questions and then waits.', want: 'The document, not the quote.' },
  { id: 'masny', name: 'Gord Masny', role: 'President, Brotherhood of Rail Crews', group: 'outside', core: false, base: -1, about: 'Drove freight for twenty-two years. Has buried two members who fell asleep.', want: 'Ten hours between shifts.' },
  { id: 'straker', name: 'Helen Straker', role: 'President, Dominion & Pacific Railway', group: 'outside', core: false, base: 0, about: 'Hasn’t lost a dispute, because someone always ends them for her.', want: 'For Ottawa to step in.' },
  // Heard from once or twice
  { id: 'mum', name: 'Mum', role: 'Your mother', group: 'outside', core: false, base: 20, about: 'Has opinions about the tie.', want: 'For you to eat something.' },
  { id: 'child', name: 'Priya', role: 'Age 8', group: 'outside', core: false, base: 0, about: 'Good at math.', want: 'To stay at this school.' },
  { id: 'guard', name: 'Reg', role: 'Night desk, West Block', group: 'outside', core: false, base: 4, about: 'Thirty-one years on the same door.', want: 'For you to watch the ice.' },
];

export const people: Record<string, Person> = Object.fromEntries(list.map((p) => [p.id, p]));
