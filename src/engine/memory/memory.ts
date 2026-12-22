import { HALF_LIFE } from '../config/tuning';
import type { Content, GameState, Id, Memory } from '../types';

export const memoriesOf = (s: GameState, who: Id): Memory[] => s.memories.filter((m) => m.who === who);

/** What a memory still weighs this week. */
export function weightNow(m: Memory, week: number): number {
  return m.weight * 0.5 ** ((week - m.week) / m.halfLifeWeeks);
}

/** How someone feels about you. Always computed from what they remember, never stored. */
export function relation(s: GameState, who: Id, c: Content): number {
  const base = c.people[who]?.base ?? 0;
  return memoriesOf(s, who).reduce((sum, m) => sum + weightNow(m, s.week), base);
}

export function relationWord(value: number): string {
  if (value >= 9) return 'In your corner';
  if (value >= 4) return 'Warm';
  if (value >= -1) return 'Civil';
  if (value >= -5) return 'Cool';
  if (value >= -10) return 'Bitter';
  return 'Done with you';
}

/** What you'd plausibly know they remember, strongest first. */
export function knownMemories(s: GameState, who: Id): Memory[] {
  return memoriesOf(s, who)
    .filter((m) => !m.hidden || s.phase === 'over')
    .sort((a, b) => Math.abs(weightNow(b, s.week)) - Math.abs(weightNow(a, s.week)));
}

export function strongest(s: GameState, who: Id): Memory | undefined {
  return [...memoriesOf(s, who)].sort((a, b) => Math.abs(weightNow(b, s.week)) - Math.abs(weightNow(a, s.week)))[0];
}

export const halfLife = (kind: Memory['kind']): number => HALF_LIFE[kind];
