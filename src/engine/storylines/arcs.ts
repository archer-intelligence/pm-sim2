// The two arcs that move on their own each week: the rail strike and the Finance Minister's ambition.
import { applyEffects, type Ctx } from '../core/effects';
import { relation } from '../memory/memory';
import type { Effect, GameState } from '../types';

export type Strike = 'quiet' | 'notice' | 'on' | 'settled' | 'ordered' | 'legislated' | 'spent';
export const strike = (s: GameState): Strike => (s.flags.strike as Strike | undefined) ?? 'quiet';
export const strikeOver = (s: GameState): boolean => ['settled', 'ordered', 'legislated', 'spent'].includes(strike(s));
export const plot = (s: GameState): number => Number(s.flags.plot ?? 0);

const NOTICE_WEEK = 3;
const LAST_WEEK = 8;

/** Runs at the end of the week, so its news is on Monday's front page. */
export function tickStrike(x: Ctx): string[] {
  const { s } = x;
  if (strike(s) === 'quiet' && s.week === NOTICE_WEEK) {
    s.flags.strike = 'notice';
    return ['Late Sunday, the rail unions file 72 hours’ notice.'];
  }
  if (strike(s) === 'notice') {
    s.flags.strike = 'on';
    s.flags.strikeWeek = s.week + 1;
    news(x, 'The trains stop', 'Crews walked off at 12:01 a.m. Friday. Grain, propane and three commuter lines are stuck.', 90);
    return ['At 12:01 a.m. Friday, the trains stop.'];
  }
  if (strike(s) !== 'on') return [];
  const weeks = s.week - Number(s.flags.strikeWeek) + 1;
  if (s.week >= LAST_WEEK) {
    s.flags.strike = 'spent';
    news(x, 'Rail strike ends in exhaustion', 'Both sides took a deal neither one wanted. Ottawa was not in the room.', 85);
    applyEffects(x, [{ t: 'support', by: -1.2 }, { t: 'capital', by: -5, why: 'The rail strike ended without you' }]);
    return ['The strike ends on its own. Nobody thanks you for it.'];
  }
  applyEffects(x, [{ t: 'support', by: -0.35 * weeks }]);
  if (weeks > 1) news(x, `Rail strike enters week ${weeks + 1}`, 'Propane is being rationed in the Maritimes. Prairie elevators are full.', 55);
  return [weeks === 1 ? 'One week without trains. People are still patient.' : `${weeks} weeks without trains. People are done being patient.`];
}

/** Julian counts heads when you look weak or when he feels slighted. */
export function tickJulian(x: Ctx): string[] {
  const { s, c } = x;
  if (s.flags.exit === true || s.flags.julian === 'fired') return [];
  const feels = relation(s, 'julian', c);
  const by = (feels < -2 ? 0.8 : feels > 4 ? -0.4 : 0.2) + (s.support < 34 ? 0.5 : 0);
  const before = plot(s);
  s.flags.plot = Math.max(0, before + by);
  if (before < 4 && plot(s) >= 4) return ['Two ministers stop texting you back on the same day.'];
  if (before < 6 && plot(s) >= 6) return ['Someone has been phoning riding presidents. It wasn’t your office.'];
  return [];
}

function news(x: Ctx, text: string, deck: string, weight: number): void {
  const e: Effect = { t: 'news', outlet: 'standard', text, deck, weight };
  applyEffects(x, [e]);
}
