// The two times a bill comes back to your desk: what the committee wants, and what the Senate sent back.
import { COST } from '../config/term';
import { applyEffects, type Ctx } from '../core/effects';
import { createRng } from '../core/rng';
import { inParty, roster } from '../people/roster';
import type { Bill, Content, GameState, Id, Member, Opp } from '../types';
import { kill, riskOf, soften, sticking } from './bills';
import { clash, measureOf, sheetFor, stanceScore } from './division';

export interface Option { id: Id; label: string; hint: string; capital?: number; blocked?: string }
export interface Scene { title: string; setting: string; who: string; body: string; options: Option[] }

/** The part of the bill your own side minds most, and who's saying so. */
export function soreSpot(s: GameState, c: Content, b: Bill): { id: Id; mp: Member } {
  const w = sheetFor(s, c, b);
  const doubters = w.rows.map((r) => r.mp);
  const live = b.measures.filter((id) => !b.soft.includes(id));
  const from = live.length > 0 ? live : b.measures;
  const id = [...from].sort((p, q) => pain(s, c, doubters, q) - pain(s, c, doubters, p))[0] as Id;
  const mp = [...(doubters.length > 0 ? doubters : inParty(s, c, 'LPC'))].sort((p, q) => clash(s, measureOf(c, id), q, false).by - clash(s, measureOf(c, id), p, false).by)[0] as Member;
  return { id, mp };
}
const pain = (s: GameState, c: Content, who: Member[], id: Id): number => who.reduce((n, m) => n + clash(s, measureOf(c, id), m, false).by, 0) + Math.abs(measureOf(c, id).lean) * 0.1;

/** The party nearest to coming aboard, and the thing in its way. */
export function nearest(s: GameState, c: Content, b: Bill): { party: Opp; id: Id | null } | null {
  const best = (['BQ', 'NDP', 'CPC'] as Opp[]).filter((p) => !b.deals.includes(p) && inParty(s, c, p).length > 0).map((party) => ({ party, v: stanceScore(s, c, party, b), id: sticking(c, b, party) })).filter((p) => p.v > -1.5).sort((p, q) => q.v - p.v)[0];
  return best ? { party: best.party, id: best.id } : null;
}

export const PARTY_NAME: Record<Opp, string> = { CPC: 'the Conservatives', BQ: 'the Bloc', NDP: 'the NDP', GPC: 'the Greens' };
const THEIRS: Record<Opp, string> = { CPC: 'the Conservatives’', BQ: 'the Bloc’s', NDP: 'the NDP’s', GPC: 'the Greens’' };
const low = (t: string): string => t.charAt(0).toLowerCase() + t.slice(1);

export function momentScene(s: GameState, c: Content, b: Bill): Scene {
  const r = createRng(`${s.seed}/${b.id}/${b.moment}`);
  if (b.moment === 'committee') {
    const sore = soreSpot(s, c, b);
    const near = nearest(s, c, b);
    const m = measureOf(c, sore.id);
    const room = r.pick(['Room 025-B, West Block. The clock is four minutes fast and nobody has ever fixed it', 'A committee room with no windows and one plant', 'Day three of clause-by-clause. Somebody has brought muffins']);
    return {
      title: `The committee has your ${b.title}`, setting: room, who: s.term?.cabinet.house ?? 'desmond',
      body: `“They’re on the part about ‘${low(m.name)}’,” says ${name(s, c, 'house', 'Desmond Pike')}. “${sore.mp.name} read a letter from home into the record. ‘${m.gripe}’ Then nobody said anything for a bit, which in committee is a bad sign.”\n\nThere’s an amendment on the table. It would leave that part in the bill and take most of the weight off it.${near ? ` ${cap(PARTY_NAME[near.party])} have one of their own${near.id && near.id !== sore.id ? `, on ${low(measureOf(c, near.id).name)}` : ''}, and they’ve let it be known they’re in a mood to count.` : ''}`,
      options: [
        { id: 'soften', label: 'Take the amendment', hint: `Your own side breathes out. ${m.wins.replace(/^./, (q) => q.toUpperCase())} get about half of what they were promised.` },
        ...(near ? [{ id: 'party', label: `Take ${THEIRS[near.party]} amendment instead`, hint: `They vote with you to the end. Whoever hates them on your side finds out by supper.`, capital: COST.offer, ...(s.capital < COST.offer ? { blocked: `Needs ${COST.offer} political capital.` } : {}) }] : []),
        { id: 'hold', label: 'Send it back the way it came', hint: 'It stays the bill you wrote. The people who minded still mind, and now they’ve said so out loud.' },
        { id: 'listen', label: 'Give the committee three more weeks', hint: 'More witnesses, fewer surprises in the Senate. It’s also three more weeks for people to read it.' },
      ],
    };
  }
  const sore = soreSpot(s, c, b);
  const m = measureOf(c, sore.id);
  const risk = riskOf(c, b);
  return {
    title: 'The Senate has sent it back', setting: r.pick(['The red chamber, on a Tuesday', 'A letter on heavy paper, by hand', 'She’s come across the hall herself']), who: 'senator',
    body: `“We’ve read the ${b.title}, Prime Minister,” says Senator Thibodeau-Wynn. “All of it. I realize that isn’t always the fashion.”\n\nThe Senate has amended the part about ${low(m.name)}${risk >= 2 ? ', because the lawyers on their side think a court would do it for you, later, with less tact' : b.rushed ? '. “You were in a hurry,” she says. “We weren’t”' : ''}. If the House agrees, it’s law by next week. If it doesn’t, the bill goes back across the hall, and so does the argument.`,
    options: [
      { id: 'accept', label: 'Accept what they’ve done', hint: 'It’s weaker, and it’s over. A bill the Senate fixed is harder to break.' },
      { id: 'insist', label: 'Send it back and insist', hint: 'They nearly always give way in the end. It takes weeks, and they’ll remember who made them.' },
      { id: 'fight', label: 'Say in public that nobody elected them', hint: 'It’s true, and people will like hearing it. You’ll have other bills to send her.' },
    ],
  };
}

const cap = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);
const name = (s: GameState, c: Content, p: 'house', otherwise: string): string => { const id = s.term?.cabinet[p]; return (id && (c.people[id]?.name ?? roster(s, c).find((m) => m.id === id)?.name)) || otherwise; };

export function decideMoment(x: Ctx, b: Bill, choice: Id): { title: string; text: string; who: Id } | null {
  const { s, c } = x;
  const scene = b.moment && momentScene(s, c, b);
  const option = scene && scene.options.find((o) => o.id === choice);
  if (!scene || !option || option.blocked) return null;
  const sore = soreSpot(s, c, b);
  const m = measureOf(c, sore.id);
  const near = nearest(s, c, b);
  const third = (weeks = 0): void => { b.moment = null; b.stage = 'third'; b.since = s.week; b.left = 4 + 2 * b.measures.length + weeks; };
  const done = (text: string): { title: string; text: string; who: Id } => ({ title: b.title, text, who: scene.who });
  switch (choice) {
    case 'soften':
      if (!b.soft.includes(sore.id)) soften(x, b, sore.id);
      applyEffects(x, [{ t: 'memory', who: sore.mp.id, kind: 'favour', weight: 4, note: `I read a letter into the record, and you changed the ${b.title}.` }]);
      third();
      return done(`The amendment carries on a voice vote. ${sore.mp.name} folds the letter back along its creases. Down the hall the people who wrote that clause are reading it again, to see what’s left of it.`);
    case 'party': {
      if (!near) return null;
      if (near.id && !b.soft.includes(near.id)) soften(x, b, near.id);
      b.deals.push(near.party);
      applyEffects(x, [{ t: 'capital', by: -COST.offer, why: `Made room for ${PARTY_NAME[near.party]} on the ${b.title}` }, { t: 'memory', who: c.term.voices[near.party], kind: 'favour', weight: 4, note: `You took our amendment to the ${b.title}, and said whose it was.`, public: true }, { t: 'memory', who: sore.mp.id, kind: 'snub', weight: -2, note: 'I read a letter into the record. You took somebody else’s amendment.' }]);
      third();
      return done(`${cap(PARTY_NAME[near.party])} get their paragraph, and their name beside it in Hansard. Their House leader crosses the floor to shake on it, in full view, which is the part they wanted.`);
    }
    case 'hold':
      b.push[sore.mp.id] = (b.push[sore.mp.id] ?? 0) - 0.8;
      applyEffects(x, [{ t: 'memory', who: sore.mp.id, kind: 'overruled', weight: -3, note: `I read a letter into the record about the ${b.title}. You didn’t change a word.` }, ...(b.sponsor ? [{ t: 'memory' as const, who: b.sponsor, kind: 'defended' as const, weight: 4, note: `You kept the ${b.title} whole.` }] : [])]);
      third();
      return done(`The amendment fails, seven to five. The clause about ${low(m.name)} goes back to the House exactly as it was. ${sore.mp.name} asks that the vote be recorded.`);
    case 'listen':
      b.consulted = true;
      third(6);
      applyEffects(x, [{ t: 'heat', file: b.file, by: 2 }, { t: 'memory', who: 'senator', kind: 'favour', weight: 3, note: `The ${b.title} came to us with its homework done.` }]);
      return done('Three more weeks, thirty-one more witnesses. One of them is a retired actuary who finds a mistake in table six. It’s a real mistake. It would have been in the newspapers by fall.');
    case 'accept':
      if (!b.soft.includes(sore.id)) soften(x, b, sore.id);
      b.moment = null; b.stage = 'assent'; b.since = s.week; b.left = 1;
      applyEffects(x, [{ t: 'memory', who: 'senator', kind: 'favour', weight: 3, note: 'You took our amendment without making a speech about it.' }]);
      return done('The House agrees to the Senate’s amendments at ten to six, with most of the seats empty. That’s how most of the country’s laws got finished.');
    case 'insist':
      b.moment = null; b.left = 3; b.since = s.week; b.consulted = true;
      applyEffects(x, [{ t: 'memory', who: 'senator', kind: 'overruled', weight: -2, note: `You sent the ${b.title} back to us with a note saying “no”.` }]);
      return done('The message goes back across the hall: the House respectfully disagrees. The Senate will think about it. The Senate is very good at thinking about it.');
    case 'fight':
      b.moment = null; b.left = 2; b.since = s.week; b.consulted = true;
      applyEffects(x, [{ t: 'feel', by: 0.6, half: 10, why: 'Told the Senate nobody elected it.' }, { t: 'memory', who: 'senator', kind: 'publicHumiliation', weight: -7, note: 'You said on television that nobody elected me. You appointed me.', public: true }, { t: 'memory', who: 'hollis', kind: 'overruled', weight: -2, note: 'You ran against the other half of Parliament.' }, { t: 'say', issue: 'senate', stance: 'unelected', line: 'Nobody elected the Senate. Somebody elected me.', truth: true }]);
      return done('“Nobody elected the Senate,” you say, on the steps, in good light. “Somebody elected me.” It leads every newscast. Across the hall Senator Thibodeau-Wynn turns off the television, and makes a note of the date.');
    default: return null;
  }
}

export const withdraw = (s: GameState, b: Bill): void => kill(s, b, 'You withdrew it.');
