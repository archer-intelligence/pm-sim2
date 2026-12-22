// Four seasons a year, three priorities a season. Whatever you don't pick gets worse by itself.
import { CALENDAR } from '../config/tuning';
import { COST, HALF, PRIORITY, TERM } from '../config/term';
import { addDays, easter, isSittingWeek, nthMonday, parseIso, weekMonday, weeksBetween, yearOf } from '../core/calendar';
import { applyEffects, textOf, type Ctx } from '../core/effects';
import type { Content, GameState, Id, Priority, Season, SeasonId } from '../types';

export const mondayOf = (week: number): string => weekMonday(CALENDAR.start, week - 1);
export const weekOf = (iso: string): number => weeksBetween(CALENDAR.start, iso) + 1;
export const sits = (s: GameState, week: number): boolean => isSittingWeek(mondayOf(week)) && !(s.term && week < s.term.recessUntil);
export const electionWeek = weekOf(TERM.electionDay);
export const writWeek = electionWeek - TERM.writWeeks;

const SEASON: Record<SeasonId, string> = { winter: 'winter sitting', spring: 'spring sitting', summer: 'summer', fall: 'fall sitting' };
export const seasonName = (n: Pick<Season, 'id' | 'year'>): string => `The ${SEASON[n.id]}, ${n.year}`;

/** Easter to late June, the summer, Labour Day to mid-December, and the long winter to Easter. */
export function seasonAt(week: number): Season {
  const year = yearOf(mondayOf(week));
  const starts = (y: number): { id: SeasonId; week: number }[] => [
    { id: 'winter', week: weekOf(nthMonday(y, 1, 1)) }, { id: 'spring', week: weekOf(addDays(easter(y), 1)) }, { id: 'summer', week: weekOf(nthMonday(y, 6, 4)) }, { id: 'fall', week: weekOf(addDays(nthMonday(y, 9, 1), 7)) },
  ];
  const all = [...starts(year), ...starts(year + 1)];
  const i = all.findLastIndex((q) => q.week <= week);
  if (i < 0) return { id: 'fall', year: year - 1, start: week, end: (all[0]?.week ?? week + 1) - 1 };
  const now = all[i] as { id: SeasonId; week: number };
  return { id: now.id, year, start: now.week, end: ((all[i + 1]?.week ?? now.week + 12)) - 1 };
}

/** The money votes have to be done by these dates. Lose one, and you've lost the House. */
export function supplyWeek(week: number): boolean {
  const from = mondayOf(week);
  const y = yearOf(from);
  return [`${y}-03-26`, `${y}-06-23`, `${y}-12-10`].some((d) => parseIso(d) >= parseIso(from) && parseIso(d) < parseIso(addDays(from, 7)));
}
export function nextSupply(week: number): number {
  for (let w = week; w < week + 40; w += 1) if (supplyWeek(w)) return w;
  return week + 40;
}

/** What you could make this season about, with the most pressing first. */
export function options(s: GameState, c: Content): Priority[] {
  const t = s.term;
  if (!t) return [];
  const open = c.term.priorities.filter((p) => p.when(s));
  const files = open.filter((p) => p.file).sort((a, b) => t.files[b.file ?? 'cost'] - t.files[a.file ?? 'cost']);
  return [...files, ...open.filter((p) => !p.file)].slice(0, 11);
}

export function setAgenda({ s, c }: Ctx, picks: Id[]): boolean {
  const t = s.term;
  const may = options(s, c).map((p) => p.id);
  if (!t || s.phase !== 'agenda' || picks.length !== PRIORITY.picks || new Set(picks).size !== picks.length || picks.some((p) => !may.includes(p))) return false;
  t.agenda = picks;
  // Some priorities count what you do this season, so remember where each count stood.
  for (const k of Object.keys(s.flags).filter((f) => !f.endsWith('.from') && (f.startsWith('trips.') || f === 'premiersMet'))) s.flags[`${k}.from`] = s.flags[k] ?? 0;
  s.phase = 'week';
  return true;
}

export function dropPriority(x: Ctx, id: Id): boolean {
  const { s, c } = x;
  const t = s.term;
  if (!t?.agenda.includes(id) || s.capital < COST.drop) return false;
  const p = c.term.priorities.find((q) => q.id === id);
  t.agenda = t.agenda.filter((q) => q !== id);
  t.past.push({ season: seasonName(t.season), id, done: false });
  applyEffects(x, [{ t: 'capital', by: -COST.drop, why: `Dropped a priority: ${p?.name ?? id}` }, { t: 'feel', by: PRIORITY.dropped, half: HALF.grievance, why: `Said “${p?.name ?? ''}” mattered, and then dropped it.` },
    { t: 'news', outlet: 'standard', text: 'Government quietly drops a priority', deck: `“${p?.name ?? ''}” was one of three things the Prime Minister said this season was for. It’s two things now.`, weight: 70 }]);
  return true;
}

/** The last Friday of a season: which of the three did you do? */
export function closeSeason(x: Ctx): string[] {
  const { s, c } = x;
  const t = s.term;
  if (!t) return [];
  const lines = t.agenda.map((id) => {
    const p = c.term.priorities.find((q) => q.id === id);
    if (!p) return '';
    const done = p.done(s);
    t.past.push({ season: seasonName(t.season), id, done });
    applyEffects(x, done
      ? [{ t: 'capital', by: PRIORITY.capital, why: `Did what you said: ${p.name}` }, { t: 'feel', by: PRIORITY.lift, half: HALF.delivered, why: `Said this season was for “${p.name}”, and did it.` }]
      : [{ t: 'capital', by: PRIORITY.missed, why: `Didn’t get to it: ${p.name}` }, { t: 'feel', by: PRIORITY.missedLift, half: HALF.grievance, why: `Said this season was for “${p.name}”. It wasn’t.` }]);
    return done ? `**${p.name}.** You said it, and you did it.` : `**${p.name}.** You said it was one of three things that mattered. It didn’t happen.`;
  });
  t.agenda = [];
  return lines.filter(Boolean);
}
export const whyNow = (p: Priority, s: GameState): string => textOf(p.why, s);
