// A bill's life: drafting, second reading, committee, third reading, the Senate, Royal Assent, and then
// the months before anyone notices. You touch it at four moments. The Order Paper does the rest.
import { COST, HALF, HEAT, HOURS, LAW } from '../config/term';
import { applyEffects, type Ctx } from '../core/effects';
import { withStream } from '../core/rng';
import { skillIn, minister, portfolioFor } from '../people/cabinet';
import { partyOf, personOf, roster } from '../people/roster';
import type { Bill, Content, Division, Effect, GameState, Id, Opp, RegionId, Stage } from '../types';
import { clash, divide, expected, measureOf, measuresOf, sheetFor, supportFor, weightOf, wouldWalk } from './division';

export const PASSED: Stage[] = ['assent', 'regs', 'law'];
export const live = (b: Bill): boolean => !PASSED.includes(b.stage) && b.stage !== 'dead';
export const inHouse = (b: Bill): boolean => ['second', 'ready2', 'committee', 'third', 'ready3'].includes(b.stage);
export const billById = (s: GameState, id: Id): Bill | undefined => s.term?.bills.find((b) => b.id === id);
export const isLaw = (s: GameState, measure: Id): boolean => s.term?.bills.some((b) => PASSED.includes(b.stage) && b.measures.includes(measure)) === true;
export const used = (s: GameState, measure: Id): boolean => s.term?.bills.some((b) => b.stage !== 'dead' && b.measures.includes(measure)) === true;
export const isFirst = (s: GameState, b: Bill): boolean => s.term?.agenda.includes(`law.${b.file}`) === true;
const note = (s: GameState, b: Bill, text: string): void => { b.log.push({ week: s.week, text }); };

export function riskOf(c: Content, b: Pick<Bill, 'measures'> & Partial<Bill>): number {
  const ms = measuresOf(c, b);
  const worst = Math.max(...ms.map((m) => m.risk));
  return Math.max(0, Math.min(3, worst + (b.rushed ? 1 : 0) + (ms.some((m) => m.consult) && !b.consulted ? 1 : 0) - (b.consulted ? 1 : 0)));
}
export const RISK_WORDS = ['Justice sees no trouble.', 'Justice says it should hold.', 'Justice says somebody will sue.', 'Justice says somebody will sue, and they might win.'];

export const canDraft = (s: GameState): boolean => (s.term?.bills.filter((b) => b.stage === 'drafting').length ?? 9) < HOURS.drafting;

export function draft(x: Ctx, ids: Id[], confidence: boolean): boolean {
  const { s, c } = x;
  const t = s.term;
  if (!t || !canDraft(s) || ids.length < 1 || ids.length > 4 || new Set(ids).size !== ids.length) return false;
  const found = ids.map((id) => c.term.measures.find((m) => m.id === id));
  const lead = found[0];
  if (!lead || found.some((m) => !m || m.file !== lead.file || used(s, m.id))) return false;
  const n = (t.bySeason.bills = (t.bySeason.bills ?? 0) + 1);
  const sponsor = minister(s, c, portfolioFor(lead.file));
  const weeks = HOURS.draftBase + weightOf(c, { measures: ids }) * HOURS.draftPer * (1.4 - (sponsor?.skill ?? 0.1) * 0.6) - (t.agenda.includes(`law.${lead.file}`) ? 1 : 0);
  const bill: Bill = {
    id: `bill.${n}`, number: `C-${20 + n * 2}`, title: lead.act, file: lead.file, measures: ids, soft: [], sponsor: sponsor?.id ?? null, stage: 'drafting', left: Math.max(1, Math.round(weeks)), since: s.week,
    confidence, free: false, rushed: false, consulted: false, moment: null, deals: [], push: {}, excused: [], log: [],
  };
  note(s, bill, 'Cabinet signed off. The drafters have it.');
  t.bills.push(bill);
  if (sponsor) applyEffects(x, [{ t: 'memory', who: sponsor.id, kind: 'favour', weight: 2.5, note: `You gave me the ${bill.title} to carry.` }]);
  return true;
}

function go(s: GameState, b: Bill, stage: Stage, left: number): void {
  b.stage = stage;
  b.left = left;
  b.since = s.week;
}

// ---------- The week in the House ----------

export function hoursThisWeek(s: GameState, c: Content): number {
  // A privilege motion goes ahead of everything until it's settled.
  if (s.flags.frozen === true) return HOURS.frozen + (s.term?.extraHours ?? 0);
  return Math.round(HOURS.perWeek + HOURS.perSkill * skillIn(s, c, 'house')) + (s.term?.extraHours ?? 0);
}
/** Your priorities are called first, then whatever has waited longest. */
export const queue = (s: GameState): Bill[] => (s.term?.bills ?? []).filter((b) => b.stage === 'second' || b.stage === 'third').sort((a, b) => Number(isFirst(s, b)) - Number(isFirst(s, a)) || Number(b.stage === 'third') - Number(a.stage === 'third') || a.since - b.since);

/** Friday: everything on the Order Paper moves up one. Returns lines for the wrap. */
export function tickBills(x: Ctx, sitting: boolean): string[] {
  const { s, c } = x;
  const t = s.term;
  if (!t) return [];
  const lines: string[] = [];
  let hours = sitting ? hoursThisWeek(s, c) : 0;
  for (const b of queue(s)) {
    if (hours <= 0) break;
    const spent = Math.min(hours, b.left);
    hours -= spent;
    b.left -= spent;
    if (b.left > 0) continue;
    go(s, b, b.stage === 'second' ? 'ready2' : 'ready3', 0);
    note(s, b, b.stage === 'ready2' ? 'Second reading debate is done. It can be called for a vote.' : 'Third reading debate is done.');
    lines.push(`Everyone who wanted to speak to the ${b.title} has spoken. It’s ready for a vote.`);
  }
  t.extraHours = 0;
  for (const b of t.bills) {
    if (b.since === s.week && b.stage !== 'drafting') continue;
    if (b.moment) continue;
    switch (b.stage) {
      case 'drafting':
        if (--b.left <= 0) {
          go(s, b, 'second', HOURS.secondBase + HOURS.secondPer * weightOf(c, b));
          note(s, b, `Introduced as Bill ${b.number}, after 48 hours’ notice.`);
          lines.push(`The ${b.title} has been introduced. It’s Bill ${b.number} now.`);
        }
        break;
      case 'committee':
        if (sitting && --b.left <= 0) b.moment = 'committee';
        break;
      case 'senate':
        if (sitting && --b.left <= 0) senateReports(x, b, lines);
        break;
      case 'assent':
        assent(x, b);
        lines.push(`The ${b.title} got Royal Assent. It’s the law, on paper.`);
        break;
      case 'regs':
        if (--b.left <= 0) lines.push(inForce(x, b));
        break;
      default: break;
    }
  }
  return lines;
}

function senateReports(x: Ctx, b: Bill, lines: string[]): void {
  const { s, c } = x;
  const risk = riskOf(c, b);
  const amends = withStream(s.rng, 'house', (r) => r.chance(0.08 + risk * 0.24 + (b.rushed ? 0.15 : 0)));
  if (amends) {
    b.moment = 'senate';
    return;
  }
  go(s, b, 'assent', 1);
  note(s, b, 'The Senate passed it without amendment.');
  lines.push(`The Senate has passed the ${b.title}, and changed nothing but a comma.`);
}

function assent({ s, c }: Ctx, b: Bill): void {
  go(s, b, 'regs', Math.max(1, Math.max(...measuresOf(c, b).map((m) => m.regs))));
  note(s, b, 'Royal Assent.');
}

/** The day people start to notice. */
function inForce(x: Ctx, b: Bill): string {
  const { s, c } = x;
  go(s, b, 'law', 0);
  note(s, b, 'In force.');
  const ms = measuresOf(c, b);
  const k = (id: Id): number => (b.soft.includes(id) ? 0.55 : 1);
  const lift = ms.reduce((n, m) => n + m.lift * k(m.id), 0);
  const effects: Effect[] = [
    { t: 'feel', by: Math.round(lift * 100) / 100, half: HALF.delivered, why: `The ${b.title} is working: ${ms[0]?.wins ?? 'people'} have noticed.` },
    { t: 'heat', file: b.file, by: -(HEAT.law * 0.5 + HEAT.perMeasure * ms.length) },
  ];
  const regions = new Map<RegionId, number>();
  for (const m of ms) for (const [r, v] of Object.entries(m.regions ?? {}) as [RegionId, number][]) regions.set(r, (regions.get(r) ?? 0) + v * k(m.id));
  for (const [region, by] of regions) if (Math.abs(by) >= 0.4) effects.push({ t: 'feel', by, half: by > 0 ? HALF.delivered : HALF.grievance, why: `What the ${b.title} did here.`, region });
  if (b.sponsor) effects.push({ t: 'memory', who: b.sponsor, kind: 'publicPraise', weight: 3, note: `The ${b.title} is real, and it has my name on it.`, public: true });
  applyEffects(x, effects);
  return `The ${b.title} came into force this week. ${ms[0] ? `First to notice: ${ms[0].wins}.` : ''}`;
}

// ---------- Votes ----------

export const ready = (s: GameState): Bill[] => (s.term?.bills ?? []).filter((b) => b.stage === 'ready2' || b.stage === 'ready3' || b.moment !== null);

/** A third reading nobody's nervous about happens without you. */
export function autoThird(x: Ctx): Division | null {
  const b = x.s.term?.bills.find((q) => q.stage === 'ready3' && !q.moment);
  if (!b || expected(sheetFor(x.s, x.c, b)) < 5) return null;
  const d = divide(x.s, x.c, b, 3);
  settle(x, b, d);
  return d;
}

export function callVote(x: Ctx, b: Bill, free: boolean): boolean {
  const { s, c } = x;
  if (!s.term || (b.stage !== 'ready2' && b.stage !== 'ready3') || (free && b.confidence)) return false;
  b.free = free;
  const d = divide(s, c, b, b.stage === 'ready2' ? 2 : 3);
  settle(x, b, d);
  s.term.division = d;
  s.phase = 'division';
  return true;
}

function settle(x: Ctx, b: Bill, d: Division): void {
  const { s, c } = x;
  const t = s.term;
  if (!t) return;
  note(s, b, `${d.reading === 2 ? 'Second' : 'Third'} reading: ${d.yeas} to ${d.nays}.`);
  if (d.passed && d.reading === 2) go(s, b, 'committee', HOURS.committee);
  else if (d.passed) {
    go(s, b, 'senate', HOURS.senate);
    t.spending += measuresOf(c, b).reduce((n, m) => n + ((m.cost[0] + m.cost[1]) / 2) * (b.soft.includes(m.id) ? 0.6 : 1), 0);
    applyEffects(x, [{ t: 'capital', by: LAW.capital + (d.yeas - d.nays <= 4 ? 3 : 0), why: `Passed the ${b.title}` }, { t: 'feel', by: 0.5, half: HALF.talk, why: `Got the ${b.title} through the House.` },
      { t: 'news', outlet: 'standard', text: `${b.title} passes, ${d.yeas} to ${d.nays}`, deck: d.rebels.length > 3 ? `${d.rebels.length} Liberals found other things to do, or another way to vote.` : `It goes to the Senate. ${measuresOf(c, b)[0]?.loses.replace(/^./, (q) => q.toUpperCase()) ?? 'Critics'} won’t be sending flowers.`, weight: 74 }]);
    const premiers = new Map<Id, number>();
    for (const m of measuresOf(c, b)) for (const [who, w] of Object.entries(m.premiers ?? {})) premiers.set(who, (premiers.get(who) ?? 0) + w * (b.soft.includes(m.id) ? 0.5 : 1));
    applyEffects(x, [...premiers].map(([who, w]): Effect => ({ t: 'memory', who, kind: w > 0 ? 'favour' : 'overruled', weight: w * 1.2, note: w > 0 ? `The ${b.title}. You did that one with us in mind.` : `You passed the ${b.title} over our heads.`, public: true })));
  } else {
    go(s, b, 'dead', 0);
    applyEffects(x, [{ t: 'capital', by: LAW.defeat, why: `Lost the vote on the ${b.title}` }, { t: 'feel', by: -1.4, half: HALF.grievance, why: `Lost the ${b.title} in your own House.` },
      { t: 'news', outlet: 'standard', text: `Government loses the ${b.title}, ${d.yeas} to ${d.nays}`, deck: `${d.rebels.length} of the Prime Minister’s own MPs weren’t with them.`, weight: 92 }, { t: 'add', key: 'plot', by: 0.8 }]);
    if (b.sponsor) applyEffects(x, [{ t: 'memory', who: b.sponsor, kind: 'publicHumiliation', weight: -6, note: `You sent me into the House with the ${b.title} and the wrong count.` }]);
  }
  // People who swallowed something for you remember swallowing it.
  if (d.passed && !b.free) {
    const sore = roster(s, c).filter((m) => partyOf(s, m) === 'LPC' && !d.rebels.some((r) => r.mp === m.id)).map((m) => ({ m, k: b.measures.map((id) => ({ id, by: clash(s, measureOf(c, id), m, b.soft.includes(id)).by })).sort((p, q) => q.by - p.by)[0] })).filter((r) => (r.k?.by ?? 0) > 2.4 && supportFor(s, c, r.m, b) < 1.5);
    applyEffects(x, sore.slice(0, 4).map(({ m }): Effect => ({ t: 'memory', who: m.id, kind: 'overruled', weight: -2.5, note: `I voted for the ${b.title} with my teeth together.`, hidden: true })));
  }
}

export function kill(s: GameState, b: Bill, why: string): void {
  go(s, b, 'dead', 0);
  b.moment = null;
  note(s, b, why);
}

export function allocate(x: Ctx, b: Bill): boolean {
  if ((b.stage !== 'second' && b.stage !== 'third') || b.rushed || x.s.capital < COST.allocate || b.left <= HOURS.allocated) return false;
  b.left = HOURS.allocated;
  b.rushed = true;
  note(x.s, b, 'You cut off debate.');
  const cut = (who: Id): Effect => ({ t: 'memory', who, kind: 'overruled', weight: -2.5, note: `You cut off debate on the ${b.title}. I had eleven pages left.`, public: true });
  applyEffects(x, [{ t: 'capital', by: -COST.allocate, why: `Cut off debate on the ${b.title}` }, cut('stroud'), cut('oakes'), cut('desrosiers'), { t: 'feel', by: -0.4, half: HALF.talk, why: `Cut off debate on the ${b.title}.` }, { t: 'heat', file: 'democracy', by: 5 }]);
  return true;
}

// ---------- Working on people ----------

export const worked = (s: GameState, b: Bill, mp: Id, how: string): boolean => s.done[`${b.id}/${mp}/${how}`] !== undefined;

export function workOn(x: Ctx, b: Bill, mp: Id, how: 'see' | 'project' | 'threaten' | 'excuse', push: { see: number; project: number; threat: number }): { title: string; text: string } | null {
  const { s, c } = x;
  const m = roster(s, c).find((r) => r.id === mp);
  if (!m || partyOf(s, m) !== 'LPC' || !live(b) || b.stage === 'senate' || worked(s, b, mp, how) || b.excused.includes(mp)) return null;
  const name = personOf(s, c, mp)?.name ?? '';
  const they = m.woman ? 'She' : 'He';
  const add = (by: number): void => { b.push[mp] = (b.push[mp] ?? 0) + by; };
  const pay = (n: number, why: string): boolean => { if (s.capital < n) return false; applyEffects(x, [{ t: 'capital', by: -n, why }]); return true; };
  switch (how) {
    case 'see':
      add(push.see);
      applyEffects(x, [{ t: 'memory', who: mp, kind: 'favour', weight: 3, note: `You sat down with me about the ${b.title} and let me finish.` }]);
      break;
    case 'project':
      if (!pay(COST.project, `Promised something for ${m.riding}`)) return null;
      add(push.project);
      applyEffects(x, [{ t: 'promise', id: `project.${mp}`, to: mp, text: `come and open something new in ${m.riding}.`, due: s.week + 16, test: `project:${mp}`, stake: 7, kept: `You came to ${m.riding} and cut the ribbon.`, broken: `You promised ${m.riding} something for my vote. I voted. ${m.riding} is still waiting.` }]);
      break;
    case 'threaten': {
      if (!pay(COST.threaten, `Leaned on ${name}`)) return null;
      if (wouldWalk(s, c, m)) {
        applyEffects(x, [{ t: 'seat', mp, to: 'IND' }, { t: 'memory', who: mp, kind: 'abandoned', weight: -12, note: 'You told me to vote or go. I went.', public: true }, { t: 'feel', by: -0.8, half: HALF.grievance, why: `Drove ${name} out of caucus.` }, { t: 'news', outlet: 'standard', text: `${name} quits Liberal caucus`, deck: `“I was asked to choose between ${m.riding} and a chair. It wasn’t a hard question.”`, weight: 82 }]);
        s.done[`${b.id}/${mp}/${how}`] = { week: s.week, choice: 'done' };
        return { title: name, text: `${they} hears you out. ${they} stands up, thanks you for your time, and takes the stairs. By four o’clock ${they.toLowerCase()}’s sitting in the far corner of the House as an independent, and voting no.` };
      }
      add(push.threat);
      applyEffects(x, [{ t: 'memory', who: mp, kind: 'publicHumiliation', weight: -5, note: 'You told me my career was in your drawer. Then you opened the drawer.', hidden: true }, { t: 'add', key: 'plot', by: 0.3 }]);
      break;
    }
    case 'excuse':
      b.excused.push(mp);
      applyEffects(x, [{ t: 'memory', who: mp, kind: 'defended', weight: 5, note: `You told me I could sit out the ${b.title}. You didn’t make me ask twice.` }]);
      break;
  }
  s.done[`${b.id}/${mp}/${how}`] = { week: s.week, choice: 'done' };
  const text = {
    see: `You give it an hour. ${they} brings a folder and doesn’t open it. What ${they.toLowerCase()} wants, mostly, is for you to know which people this lands on, and what they’re called. You write the names down where ${they.toLowerCase()} can see you doing it.`,
    project: `${they} names it before you’ve finished the sentence: the arena roof, the bridge, the thing that’s been on the list since the last government. You say you’ll be there to open it. ${they} asks when.`,
    threaten: `You say it politely. You mention the nomination, and the committee seat. ${name} looks at the carpet for a while. “I understand,” ${they.toLowerCase()} says. ${they} does, too.`,
    excuse: `“You’re telling me I can stay home,” says ${name}. You’re telling ${m.woman ? 'her' : 'him'} ${they.toLowerCase()} can stay home. ${they} shakes your hand for slightly too long. Odile crosses out a line without looking up.`,
  }[how];
  return { title: name, text };
}

// ---------- Working on parties ----------

/** What a party would want in return: the thing on its list you haven't done and could. */
export function wish(s: GameState, c: Content, p: Opp): Id | null {
  return c.term.wishes[p].find((id) => !used(s, id) && !s.commitments.some((q) => q.status === 'open' && q.test === `law:${id}`)) ?? null;
}
/** What they'd most like taken out. */
export function sticking(c: Content, b: Bill, p: Opp): Id | null {
  return b.measures.filter((id) => !b.soft.includes(id) && measureOf(c, id).appeal[p] < 0).sort((x, y) => measureOf(c, x).appeal[p] - measureOf(c, y).appeal[p])[0] ?? null;
}
export function soften(x: Ctx, b: Bill, id: Id): void {
  b.soft.push(id);
  const m = measureOf(x.c, id);
  note(x.s, b, `Watered down: ${m.name.toLowerCase()}.`);
  if (b.sponsor) applyEffects(x, [{ t: 'memory', who: b.sponsor, kind: 'overruled', weight: -2.5, note: `You let them take the teeth out of the ${b.title}.` }]);
}
