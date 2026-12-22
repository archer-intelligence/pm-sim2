// What the country thinks, in a small way: talk fades in weeks, delivery lasts a year, and betrayal lasts two.
import { FILES, HEAT, OPINION_TERM } from '../config/term';
import { skillIn, portfolioFor } from '../people/cabinet';
import type { Content, Feeling, FileId, GameState, RegionId } from '../types';

export const feelingNow = (f: Feeling, week: number): number => f.by * 0.5 ** ((week - f.week) / f.half);
export const FILE_NAME: Record<FileId, string> = { housing: 'Housing', health: 'Health care', cost: 'The cost of living', trade: 'Trade and jobs', energy: 'Energy and climate', justice: 'Crime and the courts', immigration: 'Immigration', democracy: 'Trust in Ottawa' };
export const heatWord = (v: number): string => (v >= 80 ? 'Boiling over' : v >= OPINION_TERM.heatFrom ? 'Hot' : v >= 42 ? 'Simmering' : v >= 22 ? 'Quiet' : 'Off the front page');

/** Where opinion is heading, and why. Regional feeling counts for less than it does at home. */
export function target(s: GameState): number {
  const t = s.term;
  if (!t) return OPINION_TERM.home;
  const years = (s.week - t.began) / 52;
  const felt = level(t.feelings.reduce((n, f) => n + feelingNow(f, s.week) * (f.by > 0 ? OPINION_TERM.good : 1) * (f.region ? OPINION_TERM.elsewhere : 1), 0));
  const heat = FILES.reduce((n, f) => n + Math.max(0, t.files[f] - OPINION_TERM.heatFrom) * OPINION_TERM.heatPer, 0);
  return OPINION_TERM.home - years * OPINION_TERM.wearPerYear + felt - heat;
}

/** The tenth good week in a row moves fewer people than the first: the ones left are harder to reach. */
const level = (v: number): number => Math.sign(v) * OPINION_TERM.ceiling * (1 - Math.exp(-Math.abs(v) / OPINION_TERM.ceiling));

export const inRegion = (s: GameState, r: RegionId): number => (s.term?.feelings ?? []).filter((f) => f.region === r).reduce((n, f) => n + feelingNow(f, s.week), 0);

/** The strongest reasons people have right now, good and bad. */
export function reasons(s: GameState): { why: string; by: number; region?: RegionId }[] {
  return (s.term?.feelings ?? []).map((f) => ({ why: f.why, by: feelingNow(f, s.week), ...(f.region ? { region: f.region } : {}) })).filter((f) => Math.abs(f.by) >= 0.25).sort((a, b) => Math.abs(b.by) - Math.abs(a.by));
}

export function tickOpinion(s: GameState, c: Content): void {
  const t = s.term;
  if (!t) return;
  for (const f of FILES) {
    const chosen = t.agenda.includes(`law.${f}`);
    const run = (skillIn(s, c, portfolioFor(f)) - 0.5) * HEAT.goodMinister * 2;
    t.files[f] = clamp(t.files[f] + (chosen ? HEAT.priority : HEAT.rise) - run);
  }
  s.support += (target(s) - s.support) * OPINION_TERM.pull;
  s.support = Math.min(60, Math.max(12, s.support));
  t.feelings = t.feelings.filter((f) => Math.abs(feelingNow(f, s.week)) > 0.04);
}
export const clamp = (v: number): number => Math.min(HEAT.max, Math.max(0, v));
