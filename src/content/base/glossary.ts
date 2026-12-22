/** One plain sentence or two for every word a newcomer might trip on. */
export const glossary = {
  capital: { word: 'Political capital', text: 'How much people in this town still owe you. You earn it by winning, showing up and keeping your word. You spend it on favours and threats. Below 15, your own MPs start to smell it.' },
  confidence: { word: 'Confidence vote', text: 'A vote the government can’t lose and stay the government. If you lose one, you resign or ask the Governor General for an election.' },
  whip: { word: 'Chief Whip', text: 'The MP whose job is knowing how everyone else will vote, and changing it when that’s bad news.' },
  thirdReading: { word: 'Third reading', text: 'The last vote on a bill in the House. After this it goes to the Senate, which nearly always agrees.' },
  need: { word: 'The number you need', text: 'More yes than no. The Speaker doesn’t normally vote, and one seat is empty, so 341 MPs can. That makes it 171 if everyone shows up, and less if some stay home.' },
  tie: { word: 'A tie', text: 'The Speaker breaks it, and by custom votes to leave things as they are. A bill that ties at third reading dies.' },
  solid: { word: 'Solid, leaning, wobbling, lost', text: 'Odile’s guess about each MP. Leaning probably votes yes. Wobbling could go either way. Lost won’t be with you unless something big changes. It’s a guess. A day on the phones makes it a better one.' },
  qp: { word: 'Question Period', text: '45 minutes a day when the opposition can ask the government anything, out loud, on television. The Prime Minister usually takes Wednesdays.' },
  section107: { word: 'Section 107', text: 'A line in the Canada Labour Code that lets the Labour Minister send a dispute to a board and order people back to work, without a vote in Parliament.' },
  density: { word: 'The density rule', text: 'If a town takes federal transit money, it has to allow six-storey buildings near the stops. It’s the part of the bill that builds the most homes, and the part everyone calls about.' },
  secretary: { word: 'Parliamentary Secretary', text: 'An MP who helps a minister and answers for them in the House. It isn’t cabinet, but you can see cabinet from there.' },
  orderPaper: { word: 'Order Paper', text: 'The House’s to-do list. A bill that stays on it without being called is dead, politely.' },
  privy: { word: 'Clerk of the Privy Council', text: 'The top public servant in the country. Works for the government of the day, whichever day it is.' },
  notice: { word: '72 hours’ notice', text: 'What a union must give before a strike, by law. It’s also the last three days when stopping one is cheap.' },
} as const;

export type Term = keyof typeof glossary;
