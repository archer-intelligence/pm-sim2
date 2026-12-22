// Short names for writing effects and for asking what has happened in this game.
import type { Effect, GameState, Id, MemoryKind } from '../../engine/types';

type MemOpts = { facts?: Record<string, string | number>; public?: boolean; hidden?: boolean; week?: number };
export const mem = (who: Id, kind: MemoryKind, weight: number, note: string, o: MemOpts = {}): Effect => ({ t: 'memory', who, kind, weight, note, ...o });
export const cap = (by: number, why: string): Effect => ({ t: 'capital', by, why });
export const sup = (by: number): Effect => ({ t: 'support', by });
export const set = (key: string, value: string | number | boolean): Effect => ({ t: 'flag', key, value });
export const inc = (key: string, by: number): Effect => ({ t: 'add', key, by });
export const vow = (id: Id, to: Id, text: string, due: number, test: string, stake: number, [kept, broken]: [string, string], o: { public?: boolean; week?: number } = {}): Effect => ({ t: 'promise', id, to, text, due, test, stake, kept, broken, ...o });
export const say = (issue: string, stance: string, line: string, truth = true): Effect => ({ t: 'say', issue, stance, line, truth });
export const news = (outlet: Id, text: string, deck: string, weight: number): Effect => ({ t: 'news', outlet, text, deck, weight });
export const later = (event: Id, from: number, to: number): Effect => ({ t: 'later', event, in: [from, to] });
export const reveal = (who: Id): Effect => ({ t: 'reveal', who });

/** A snub that gets heavier each time. The last note repeats once they run out. */
export const snub = (who: Id, weight: number, notes: string[]) => (times: number): Effect[] => [
  mem(who, 'snub', -weight * (1 + 0.4 * (times - 1)), notes[Math.min(times, notes.length) - 1] ?? '', { hidden: times === 1 }),
];

// ---------- Questions about this playthrough ----------

export const is = (s: GameState, key: string, value: string | number | boolean = true): boolean => s.flags[key] === value;
export const num = (s: GameState, key: string): number => Number(s.flags[key] ?? 0);
export const chose = (s: GameState, id: Id, ...choices: string[]): boolean => choices.includes(s.done[id]?.choice ?? '-');
export const did = (s: GameState, id: Id): boolean => s.done[id] !== undefined && s.done[id].choice !== 'ignored';
export const said = (s: GameState, issue: string, stance?: string): boolean => s.record.some((r) => r.issue === issue && (!stance || r.stance === stance));
export const lineOn = (s: GameState, issue: string, stance?: string): string => [...s.record].reverse().find((r) => r.issue === issue && (!stance || r.stance === stance))?.line ?? '';
export const openVow = (s: GameState, id: Id): boolean => s.commitments.some((p) => p.id === id && p.status === 'open');
export const brokenVows = (s: GameState): number => s.commitments.filter((p) => p.status === 'broken').length;
export const publicBroken = (s: GameState): number => s.commitments.filter((p) => p.status === 'broken' && p.public).length;
export const refusedTimes = (s: GameState, ask: Id): number => s.ignored[ask] ?? 0;
export const onStrike = (s: GameState): boolean => is(s, 'strike', 'on');
