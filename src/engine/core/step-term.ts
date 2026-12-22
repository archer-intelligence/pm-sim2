// Moves that only exist once you're governing past the first winter.
import { COST, HALF, VOTE } from '../config/term';
import { outcome, PITCHES, runElection } from '../elections/election';
import { relation } from '../memory/memory';
import { allocate, billById, callVote, draft, kill, live, workOn } from '../parliament/bills';
import { decideMoment } from '../parliament/moments';
import { offer, pact } from '../parliament/parties';
import { minister, shuffle } from '../people/cabinet';
import { govern, GOVERNS } from '../term/mandate';
import { dropPriority, setAgenda, writWeek } from '../term/season';
import { nextSlots, openAsks, whoOf } from '../storylines/week';
import type { Ask, Content, GameState, Id, Member, Sendable, TermCommand } from '../types';
import { applyEffects, effectsOf, textOf, type Ctx } from './effects';
import { createRng } from './rng';

type Show = (x: Ctx, title: string, text: string, who: Id | null) => void;

/** Prorogue no more than twice a year: past that, the Governor General's office starts asking questions. */
export const canProrogue = (s: GameState): boolean => s.term !== null && s.phase === 'week' && s.capital >= COST.prorogue && s.week - Number(s.flags.prorogued ?? -99) > 26 && s.week < writWeek - 6;
const sendable = (s: GameState, a: Ask): Sendable | null => (typeof a.send === 'function' ? a.send(s) : (a.send ?? null));
export const canSend = (s: GameState, c: Content, a: Ask): Member | null => {
  const how = sendable(s, a);
  const who = how && minister(s, c, how.portfolio);
  return who && who.id !== whoOf(a, s) && s.flags[`sent.${who.id}`] !== s.week ? who : null;
};

export function runTerm(x: Ctx, cmd: TermCommand, show: Show): boolean {
  const { s, c } = x;
  if (cmd.type === 'govern') {
    if (s.phase !== 'over' || s.term || !GOVERNS.includes(s.ending ?? '')) return false;
    govern(x, { hung: false, skipped: false });
    return true;
  }
  const t = s.term;
  if (!t) return false;
  const bill = 'bill' in cmd ? billById(s, cmd.bill) : undefined;
  if ('bill' in cmd && !bill) return false;
  const told = (r: { title: string; text: string; who?: Id } | null, who: Id | null): boolean => {
    if (!r) return false;
    show(x, r.title, r.text, r.who ?? who);
    return true;
  };
  switch (cmd.type) {
    case 'agenda': return setAgenda(x, cmd.picks);
    case 'afterDivision': return afterDivision(x);
    case 'campaign': {
      if (s.phase !== 'campaign' || !PITCHES.some((p) => p.id === cmd.pitch) || cmd.regions.length !== 2 || cmd.regions[0] === cmd.regions[1]) return false;
      t.results = runElection(s, c, cmd.pitch, cmd.regions, s.week < writWeek - 26 && s.flags.fell !== true);
      s.flags.pitch = cmd.pitch;
      s.phase = 'results';
      return true;
    }
    case 'afterElection':
      if (s.phase !== 'results' || !t.results) return false;
      applyEffects(x, [{ t: 'end', ending: outcome(t.results) }]);
      return true;
    default: break;
  }
  if (s.phase !== 'week') return false;
  switch (cmd.type) {
    case 'drop': return dropPriority(x, cmd.priority);
    case 'draft': return draft(x, cmd.measures, cmd.confidence);
    case 'shuffle': return shuffle(x, cmd.to);
    case 'pact': return told(pact(x, cmd.party), c.term.voices[cmd.party]);
    case 'withdraw':
      if (!bill || !live(bill)) return false;
      kill(s, bill, 'You withdrew it.');
      applyEffects(x, [{ t: 'capital', by: -3, why: `Withdrew the ${bill.title}` }, ...(bill.sponsor ? [{ t: 'memory' as const, who: bill.sponsor, kind: 'abandoned' as const, weight: -6, note: `You pulled the ${bill.title} out from under me.` }] : [])]);
      return true;
    case 'callVote': return bill ? callVote(x, bill, cmd.free) : false;
    case 'allocate': return bill ? allocate(x, bill) : false;
    case 'offer': return bill ? told(offer(x, bill, cmd.party, cmd.how), c.term.voices[cmd.party]) : false;
    case 'moment': return bill ? told(decideMoment(x, bill, cmd.choice), null) : false;
    case 'work': {
      if (!bill) return false;
      const slots = cmd.how === 'see' ? nextSlots(s, 1) : [];
      if (!slots) return false;
      const r = workOn(x, bill, cmd.mp, cmd.how, { see: VOTE.pushSee, project: VOTE.pushProject, threat: VOTE.pushThreat });
      if (r) for (const i of slots) s.slots[i] = r.title;
      return told(r, cmd.mp);
    }
    case 'send': return send(x, cmd.ask, show);
    case 'prorogue': {
      if (!canProrogue(s)) return false;
      for (const b of t.bills) if (live(b)) kill(s, b, 'Died on the Order Paper when you prorogued.');
      s.flags.prorogued = s.week;
      t.recessUntil = s.week + 4;
      t.extraHours = 0;
      applyEffects(x, [
        { t: 'capital', by: -COST.prorogue, why: 'Prorogued Parliament' }, { t: 'feel', by: -1.6, half: HALF.grievance, why: 'Shut Parliament down to get out of a corner.' }, { t: 'heat', file: 'democracy', by: 14 },
        { t: 'memory', who: 'stroud', kind: 'overruled', weight: -4, note: 'You sent Parliament home because it was asking questions.', public: true }, { t: 'memory', who: 'desmond', kind: 'overruled', weight: -3, note: 'You emptied my Order Paper in one phone call.' },
        { t: 'say', issue: 'prorogue', stance: 'did', line: 'Parliament needed a fresh start.', truth: true }, { t: 'news', outlet: 'standard', text: 'Parliament prorogued', deck: 'Every government bill on the Order Paper is dead. So is every question that was about to be asked.', weight: 95 }, { t: 'flag', key: 'test', value: 'throne' },
      ]);
      show(x, 'A visit to Rideau Hall', 'The Governor General receives you at ten. It takes eleven minutes. You ask, and by custom the answer is yes, and there’s a small silence afterward where the custom ends.\n\nEvery bill that hadn’t passed is gone. The House comes back in four weeks with a Throne Speech, and a confidence vote on it. By noon somebody’s photographed the locked doors.', 'hollis');
      return true;
    }
    case 'dissolve':
      if (s.week < t.began + 4) return false;
      s.phase = 'campaign';
      return true;
    case 'leave':
      applyEffects(x, [{ t: 'end', ending: 'stoodDown' }]);
      return true;
  }
}

function afterDivision({ s }: Ctx): boolean {
  const d = s.term?.division;
  if (s.phase !== 'division' || !s.term || !d) return false;
  s.phase = !d.passed && d.confidence ? 'fallen' : 'week';
  s.term.division = null;
  return true;
}

/** Send a minister. It depends who they are, how they feel about you, and what they want for themselves. */
function send(x: Ctx, id: Id, show: Show): boolean {
  const { s, c } = x;
  const a = openAsks(s, c).find((q) => q.id === id);
  const who = a && canSend(s, c, a);
  const how = a && sendable(s, a);
  if (!how || !who) return false;
  s.flags[`sent.${who.id}`] = s.week;
  s.done[a.id] = { week: s.week, choice: 'sent' };
  const good = createRng(`${s.seed}/send/${a.id}/${s.week}`).chance(Math.min(0.95, Math.max(0.1, who.skill + relation(s, who.id, c) * 0.02)));
  const part = good ? how.good : how.bad;
  const text = part.after(who.name, s);
  applyEffects(x, effectsOf(part.effects, s));
  const proud = good && who.ambition > 0.6;
  if (proud) applyEffects(x, [{ t: 'add', key: 'plot', by: 0.35 }, { t: 'news', outlet: 'standard', text: `${who.name} gets it done`, deck: 'The Prime Minister was said to be “fully briefed”.', weight: 48 }]);
  show(x, textOf(a.label, s), `${text}${proud ? `\n\n${who.name} takes the microphone, and the credit, and thanks you for “the opportunity”.` : ''}`, who.id);
  return true;
}
