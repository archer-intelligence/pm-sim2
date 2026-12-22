// The open-ended game: what opens a week, what closes it, and which weeks don't need you at all.
import { CAPITAL, QP } from '../config/tuning';
import { FILES, HALF, HEAT, PACE, PEOPLE, TERM } from '../config/term';
import { applyEffects, effectsOf, textOf, type Ctx } from '../core/effects';
import { withStream } from '../core/rng';
import { publishPoll } from '../media/press';
import { settleCommitments } from '../memory/commitments';
import { relation } from '../memory/memory';
import { autoThird, ready, tickBills } from '../parliament/bills';
import { confidenceCount } from '../parliament/division';
import { tickPacts } from '../parliament/parties';
import { setQuestions } from '../parliament/qp';
import { gaps, PORTFOLIOS, rival } from '../people/cabinet';
import { setCounsel } from '../people/advisors';
import { inParty, partyOf, personOf, roster } from '../people/roster';
import { startStories } from '../storylines/stories';
import { eventById, hasQp, openAsks, whoOf } from '../storylines/week';
import type { Content, FileId, GameEvent, GameState, Id, PartyId, Term } from '../types';
import { closeSeason, seasonAt, sits, supplyWeek, writWeek } from './season';
import { tickOpinion } from './opinion';

/** Endings to the first winter that leave you in the job. */
export const GOVERNS = ['carried', 'byOne', 'bought', 'free', 'pulled'];

export function govern(x: Ctx, o: { hung: boolean; skipped: boolean }): void {
  const { s, c } = x;
  s.flags.winter = s.ending ?? 'carried';
  s.week = TERM.start;
  s.ending = null;
  s.inbox = [];
  s.later = [];
  s.qp = null;
  s.wrap = null;
  s.scene = null;
  const seats: Record<Id, PartyId> = {};
  for (const m of c.mps) if (s.flags[`out.${m.id}`] === true) seats[m.id] = 'IND';
  const cabinet = { ...c.term.cabinet } as Term['cabinet'];
  if (s.flags.julian === 'fired') cabinet.finance = null;
  if (s.flags.faridaGone === true) cabinet.labour = null;
  s.term = {
    hung: o.hung, began: s.week, season: seasonAt(s.week), agenda: [], past: [],
    files: Object.fromEntries(FILES.map((f) => [f, HEAT.start + withStream(s.rng, 'events', (r) => r.int(-10, 16))])) as Record<FileId, number>,
    bills: [], seats, cabinet, lastShuffle: 0, pacts: [], counsel: {}, verdicts: [], stories: {}, feelings: [], spending: 2, askedAt: {}, sharp: 0, extraHours: 0, recessUntil: 0,
    montage: null, division: null, results: null, bySeason: {},
  };
  // Anything promised in the winter and still open carries over. The bill itself is settled.
  s.commitments = s.commitments.filter((p) => p.status !== 'open' || p.due >= s.week - 2);
  applyEffects(x, c.term.opening(s, o.skipped));
  s.flags.plot = Math.min(4, Number(s.flags.plot ?? 1));
  openTermWeek(x);
  s.phase = 'agenda';
}

// ---------- Monday ----------

export function openTermWeek(x: Ctx): void {
  const { s, c } = x;
  const t = s.term;
  if (!t) return;
  s.slots = ['', '', '', '', ''];
  s.wrap = null;
  s.scene = null;
  s.phase = 'week';
  t.montage = null;
  publishPoll(s);
  const asks = sits(s, s.week) && s.week % PACE.qpEvery === 0;
  if (asks) setQuestions(s, c);
  else s.qp = null;
  startStories(s, c);
  s.inbox = pick(x);
  for (const id of s.inbox) setCounsel(s, c, eventById(c, id));
  x.out.push({ type: 'WeekStarted', week: s.week });
}

function fresh(s: GameState, e: GameEvent): boolean {
  const done = s.done[e.id];
  return (!done || (e.every !== undefined && s.week - done.week >= e.every)) && (!e.when || e.when(s));
}

function pick({ s, c }: Ctx): Id[] {
  const owed = s.later.filter((l) => l.week <= s.week).map((l) => eventById(c, l.event)).filter((e) => fresh(s, e));
  const open = c.events.filter((e) => e.weight > 0 && s.week >= e.weeks[0] && s.week <= e.weeks[1] && fresh(s, e) && !owed.includes(e));
  const must = open.filter((e) => e.weight >= 100);
  const pool = open.filter((e) => e.weight < 100);
  const extra = withStream(s.rng, 'events', (r) => (pool.length > 0 && r.chance(sits(s, s.week) ? PACE.event : PACE.eventBreak) ? [r.weighted(pool, (e) => e.weight)] : []));
  const chosen = [...must, ...owed, ...extra].slice(0, PACE.perWeek).map((e) => e.id);
  s.later = s.later.filter((l) => l.week > s.week || (!chosen.includes(l.event) && fresh(s, eventById(c, l.event))));
  return [...new Set(chosen)];
}

/** Does this week need the Prime Minister? If not, it goes by. */
export function needsYou(s: GameState, c: Content): boolean {
  const t = s.term;
  if (!t || s.week < t.began + 2) return true;
  return s.inbox.length > 0 || s.qp !== null || ready(s).length > 0 || s.week === t.season.start
    || s.commitments.some((p) => p.status === 'open' && p.due === s.week)
    || (supplyWeek(s.week + 1) && !confidenceCount(s, c).holds) || s.week >= writWeek - 1
    || (t.recessUntil > 0 && s.week === t.recessUntil);
}

// ---------- Friday ----------

/** Closes the week. `quiet` weeks are the ones that went by without you: nobody was refused, because nobody asked. */
export function closeTermWeek(x: Ctx, quiet: boolean): string[] {
  const { s, c } = x;
  const t = s.term;
  if (!t) return [];
  const lines: string[] = [];
  const refused: { who: Id; label: string; times: number }[] = [];
  if (!quiet) {
    for (const id of s.inbox) {
      const e = eventById(c, id);
      s.done[id] = { week: s.week, choice: 'ignored' };
      lines.push(textOf(e.ifIgnored.after, s));
      applyEffects(x, effectsOf(e.ifIgnored.effects, s));
    }
    for (const a of openAsks(s, c).filter((q) => q.unmet)) {
      const times = (s.ignored[a.id] = (s.ignored[a.id] ?? 0) + 1);
      refused.push({ who: whoOf(a, s), label: textOf(a.label, s), times });
      applyEffects(x, a.unmet?.(times, s) ?? []);
    }
    if (hasQp(s)) {
      s.flags.qpSkips = Number(s.flags.qpSkips ?? 0) + 1;
      applyEffects(x, [{ t: 'feel', by: QP.skipSupport * 1.4, half: HALF.talk, why: 'Missed Question Period.' }]);
      lines.push('You missed Question Period. Stroud addressed her questions to your chair.');
    }
  }
  s.inbox = [];
  // Some of these can end the game, or the government.
  if (s.phase === 'over') return lines;
  lines.push(...tickBills(x, sits(s, s.week)));
  const third = autoThird(x);
  if (third) lines.push(`${third.what} passed, ${third.yeas} to ${third.nays}. Odile didn’t need you.`);
  const by = s.flags.test;
  if ((by === 'motion' || (by === 'throne' && s.week >= t.recessUntil)) && sits(s, s.week)) lines.push(...tested(x, by));
  if (supplyWeek(s.week) && phase(s) !== 'fallen') lines.push(...supply(x));
  if (s.week % PEOPLE.everyWeeks === 0) lines.push(...tickPeople(x));
  const { kept, broken } = settleCommitments(x);
  lines.push(...tickPacts(s));
  if (s.week === t.season.end) {
    t.montage = null;
    lines.push(...closeSeason(x));
  }
  tickOpinion(s, c);
  tidy(s);
  if (s.capital > CAPITAL.decayAbove) applyEffects(x, [{ t: 'capital', by: -Math.ceil((s.capital - CAPITAL.decayAbove) * CAPITAL.decayRate), why: 'Unspent goodwill fades' }]);
  s.wrap = { refused, lines, kept: kept.map((p) => p.id), broken: broken.map((p) => p.id) };
  x.out.push({ type: 'WeekEnded', week: s.week });
  return lines;
}

/** The money votes. In a majority nobody remembers them. */
function supply(x: Ctx): string[] {
  const { s, c } = x;
  const v = confidenceCount(s, c);
  s.flags.supply = `${v.yeas} to ${v.nays}`;
  if (v.holds) return [`The House voted the money, ${v.yeas} to ${v.nays}. The lights stay on until ${['December', 'March', 'June'][[6, 12, 3].indexOf(monthOf(s))] ?? 'the next one'}.`];
  s.phase = 'fallen';
  return [`The House refused the money, ${v.yeas} to ${v.nays}. A government that can’t do that isn’t one.`];
}
/** A Throne Speech after proroguing, or a motion of no confidence: either way, the whole House is counted. */
function tested({ s, c }: Ctx, by: 'throne' | 'motion'): string[] {
  s.flags.test = '';
  const v = confidenceCount(s, c);
  const n = `${v.yeas} to ${v.nays}`;
  if (v.holds) return [by === 'throne' ? `The Governor General read your Throne Speech in both languages. The House approved it, ${n}.` : `The House has confidence in you, ${n}. Stroud shook your hand on the way out. It was a good handshake.`];
  s.phase = 'fallen';
  return [by === 'throne' ? `The House voted down the Throne Speech, ${n}.` : `The House has no confidence in the government, ${n}.`];
}
const monthOf = (s: GameState): number => (s.term?.season.id === 'spring' || s.term?.season.id === 'summer' ? 6 : s.term?.season.id === 'fall' ? 12 : 3);

/** Once a month, people act on what they want. */
function tickPeople(x: Ctx): string[] {
  const { s, c } = x;
  const t = s.term;
  if (!t) return [];
  const lines: string[] = [];
  // One minister does something nobody asked for.
  const seated = PORTFOLIOS.map((p) => ({ p, id: t.cabinet[p.id] })).filter((q): q is { p: (typeof PORTFOLIOS)[number]; id: Id } => q.id !== null);
  const mover = withStream(s.rng, 'events', (r) => r.pick(seated));
  const habit = mover && c.term.habits[mover.id];
  if (mover && habit) {
    const feels = relation(s, mover.id, c);
    const good = feels > 1 && s.capital >= CAPITAL.low;
    lines.push(good ? habit.good : habit.bad);
    if (good) applyEffects(x, [{ t: 'feel', by: 0.35, half: HALF.talk, why: habit.good }, ...(mover.p.file ? [{ t: 'heat' as const, file: mover.p.file, by: -5 }] : [])]);
    else applyEffects(x, [{ t: 'feel', by: -0.4, half: HALF.talk, why: habit.bad }, { t: 'add', key: 'plot', by: 0.25 }]);
  }
  // Whoever wants your job counts heads when you look weak.
  const r = rival(s, c);
  if (r) {
    const feels = relation(s, r.id, c);
    const by = (feels < -2 ? PEOPLE.plotUp * 2 : feels > 5 ? -PEOPLE.plotDown : PEOPLE.plotUp * 0.5) + (s.support < 32 ? PEOPLE.plotLowPoll : s.support > 38 ? -PEOPLE.plotDown : 0) + (s.capital < CAPITAL.low ? 0.3 : 0);
    const before = Number(s.flags.plot ?? 0);
    s.flags.plot = Math.max(0, Math.min(10, before + by));
    if (before < 5 && Number(s.flags.plot) >= 5) lines.push(`${r.name} has been having lunch. A lot of lunch.`);
  }
  const short = gaps(s, c, t.cabinet);
  if (short.length > 2) applyEffects(x, [{ t: 'feel', by: -0.12 * short.length, half: HALF.talk, why: `Your cabinet: ${short[0]}` }]);
  // The unhappiest person in your caucus may leave it.
  const leaving = inParty(s, c, 'LPC').filter((m) => m.id !== 'pm' && m.id !== 'speaker' && !Object.values(t.cabinet).includes(m.id) && relation(s, m.id, c) < PEOPLE.crossAt - m.loyalty * 5).sort((a, b) => relation(s, a.id, c) - relation(s, b.id, c))[0];
  if (leaving) {
    const to: PartyId = leaving.wing === 'right' ? 'CPC' : 'IND';
    applyEffects(x, [{ t: 'seat', mp: leaving.id, to }, { t: 'feel', by: -0.7, half: HALF.grievance, why: `${leaving.name} walked out on you.` }, { t: 'news', outlet: 'standard', text: `${leaving.name} ${to === 'CPC' ? 'crosses the floor to the Conservatives' : 'leaves the Liberal caucus'}`, deck: `“${s.memories.filter((m) => m.who === leaving.id && m.weight < 0).sort((a, b) => a.weight - b.weight)[0]?.note ?? 'I ran out of reasons to stay.'}”`, weight: 88 }]);
    lines.push(`${leaving.name} has left your caucus${to === 'CPC' ? ' and crossed the floor' : ''}. That’s ${inParty(s, c, 'LPC').length} of you now.`);
  }
  return lines;
}

/** Old headlines, polls and faded memories go in the archive, so a long game stays quick. */
function tidy(s: GameState): void {
  if (s.headlines.length > 90) s.headlines = s.headlines.filter((h) => h.weight >= 60).slice(-60);
  if (s.polls.length > 60) s.polls = s.polls.slice(-60);
  if (s.changes.length > 60) s.changes = s.changes.slice(-60);
  if (s.memories.length > 260) s.memories = s.memories.filter((m) => m.week < TERM.start || Math.abs(m.weight * 0.5 ** ((s.week - m.week) / m.halfLifeWeeks)) > 0.35);
}

/** On to the next week that needs you. Quiet ones go by together. */
export function nextTermWeek(x: Ctx): void {
  const { s, c } = x;
  const t = s.term;
  if (!t) return;
  const from = s.week + 1;
  const lines: string[] = [];
  for (let i = 0; ; i += 1) {
    s.week += 1;
    const turned = s.week > t.season.end;
    if (turned) t.season = seasonAt(s.week);
    openTermWeek(x);
    if (s.week >= writWeek) {
      s.phase = 'campaign';
      break;
    }
    if (turned) {
      s.phase = 'agenda';
      break;
    }
    if (needsYou(s, c) || i >= TERM.foldMax) break;
    lines.push(...closeTermWeek(x, true));
    if (phase(s) === 'fallen' || phase(s) === 'over') return;
  }
  if (s.week > from) t.montage = { from, to: s.week - 1, lines: lines.length > 0 ? lines.slice(0, 7) : [sits(s, from) ? 'The House sat, argued and went home. Nobody needed you.' : 'The House was away, and so was everyone who’d normally call you.'] };
}
const phase = (s: GameState): GameState['phase'] => s.phase;

export const vacancies = (s: GameState, c: Content): number => roster(s, c).filter((m) => partyOf(s, m) === 'VAC').length;
export const nameFor = (s: GameState, c: Content, id: Id): string => personOf(s, c, id)?.name ?? '';
