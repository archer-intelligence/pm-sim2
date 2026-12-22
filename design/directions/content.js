// The same week, shown by all three looks. Everyone here is invented.
// House maths: 176 government MPs less the Speaker = 175. 343 seats less the Speaker
// and one vacancy = 341 voting, so 171 wins.

export const week = {
  day: 'Monday, February 8',
  year: '2027',
  time: '7:10 a.m.',
  promisesDue: 4,
};

export const news = {
  outlet: 'The Canadian Standard',
  headline: 'Homes bill to cost double, Finance memo says',
  deck: 'Leaked figures put the transit homes plan at $19 billion. The government has been saying $9.4 billion.',
  byline: 'Noor Vasquez-Hale, Parliamentary bureau',
};

export const memo = {
  from: 'Privy Council Office',
  title: 'Rail stoppage, Friday',
  body: 'Notice was served last night. Crews can legally walk out at 12:01 a.m. Friday. Grain, propane and three commuter lines stop with them.',
  ask: 'The Minister of Labour asks for one block of your time with both sides.',
};

export const whip = {
  name: 'Odile Kerr',
  role: 'Chief Whip',
  text: 'Thursday. I have 169 solid, need 171. One leaning, four wobbling. Call me.',
};

export const premier = {
  name: 'Ian Mosher',
  role: 'Premier of Nova Scotia',
  waiting: 'Holding on line 2. He has called twice already.',
  scene: 'On the phone, not hiding that he’s driving',
  quote: [
    'I stood beside you in October. I said nice things. My mother saw it.',
    'And now I read in the paper that the port money’s going to Quebec City?',
  ],
  remembers: 'October 14, Halifax. You told him you’d be back before the snow.',
  choices: [
    { say: '“The decision isn’t final.”', hint: 'It is. Finance booked it Tuesday.' },
    {
      say: 'Tell him the truth, and offer the naval contract early.',
      hint: 'Defence isn’t ready to announce. Defence will be furious.',
    },
    { say: '“Ian, you got your hospital.”', hint: 'He’ll hang up. He may also respect it.' },
    { say: 'Say you’ll call him back.', hint: 'That would be the third time.' },
  ],
};

export const blocks = [
  { day: 'Mon', plan: 'Phones with Odile' },
  { day: 'Tue', plan: '' },
  { day: 'Wed', plan: 'Question Period' },
  { day: 'Thu', plan: '' },
  { day: 'Fri', plan: '' },
];
export const blocksNote = 'Three blocks left. Seven people are asking.';

export const count = {
  bill: 'Bill C-31, second reading',
  when: 'Thursday, after Question Period',
  need: 171,
  solid: 169,
  leaning: 1,
  wobbling: 4,
  lost: 1,
  why: '341 MPs can vote. The Speaker and one empty seat don’t.',
  trust: 'Odile’s count, 7 a.m. She is usually within two.',
};

export const wobblers = [
  {
    name: 'Carol Haldane',
    riding: 'Marten Lake–Kinross',
    state: 'Wobbling',
    reason: 'Her riding lost its passport office in September. She asked you about it. You said you’d look into it.',
    options: ['Reopen the office', 'Offer her a job', 'Vote with us or sit alone', 'Let her go'],
  },
  { name: 'Devon Achterberg', riding: 'Port Renfield', state: 'Wobbling', reason: 'Heard his job was promised to someone else.' },
  { name: 'Lucille Poirier-Dunn', riding: 'Baie-Sainte-Odile', state: 'Wobbling', reason: 'Three of her mayors hate the density rule.' },
  { name: 'Grant Wexler', riding: 'Foothills North', state: 'Wobbling', reason: 'Says the costing is wrong. He may be right.' },
  { name: 'Marc-Antoine Vigneron', riding: 'Lac-des-Loups', state: 'Leaning', reason: 'Will vote yes if he sees the final text first.' },
  { name: 'Wes Tarrant', riding: 'Assiniboine Flats', state: 'Lost', reason: 'Told his riding association on Sunday. Won’t move.' },
];

export const tabs = ['Today', 'House', 'People', 'Country'];
