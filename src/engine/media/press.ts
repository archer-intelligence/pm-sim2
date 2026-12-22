import { OPINION } from '../config/tuning';
import { withStream } from '../core/rng';
import type { Content, GameState, Headline, Poll } from '../types';

export const FIRMS = [
  { id: 'Halyard', lean: 1.1, noise: 1.3 },
  { id: 'Corvane', lean: -1.4, noise: 1.6 },
  { id: 'Sondage Lys', lean: 0.2, noise: 2.1 },
] as const;

export function publishPoll(s: GameState): Poll {
  const poll = withStream(s.rng, 'polls', (r) => {
    const firm = r.pick(FIRMS);
    const gov = Math.round(s.support + firm.lean + r.normal(0, firm.noise));
    return { week: s.week, firm: firm.id, gov, opp: Math.round(OPINION.oppGap - s.support - firm.lean / 2 + r.normal(0, 1)) };
  });
  s.polls.push(poll);
  return poll;
}

/** This week's papers: what happened last week, biggest first, filled out with the ordinary news. */
export function frontPage(s: GameState, c: Content): { lead: Headline; others: Headline[] } {
  const real = s.headlines.filter((h) => h.week === s.week - 1).sort((a, b) => b.weight - a.weight);
  const now = c.filler.filter((f) => (f.term === true) === (s.term !== null) && f.when(s));
  const filler = [...now].sort((a, b) => Number(b.lead ?? false) - Number(a.lead ?? false)).map((f) => ({ week: s.week - 1, outlet: f.outlet, text: f.text, deck: f.deck, weight: 0 }));
  // Start the ordinary news at a different place each week, so it doesn't repeat.
  const timely = now.filter((f) => f.lead).length;
  const turned = [...filler.slice(0, timely), ...filler.slice(timely).map((_, i, rest) => rest[(i + s.week) % rest.length] as Headline)];
  const [lead, ...others] = [...real, ...turned];
  if (!lead) throw new Error('No news at all');
  return { lead, others: others.slice(0, 2) };
}
