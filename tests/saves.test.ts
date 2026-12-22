import 'fake-indexeddb/auto';
import { beforeAll, describe, expect, it } from 'vitest';
import { exportText, listSaves, parseSave, readSave, writeSave } from '../src/persistence/saves';
import { newGame, step } from '../src/game';
import type { GameState } from '../src/engine/types';
import { moves, play } from '../tools/bots/bots';
import { playTerm } from '../tools/bots/term';

const midGame = (seed: string, week: number): GameState => {
  let found: GameState | null = null;
  play('random', seed, (s) => { if (!found && s.week === week && s.phase === 'week') found = s; });
  if (!found) throw new Error('never got there');
  return found;
};
/** Carries on by always taking the first move, so two copies can be compared. */
const finish = (start: GameState): string => {
  let s = start;
  for (let m = moves(s)[0]; m; m = moves(s)[0]) s = step(s, m).state;
  return JSON.stringify(s);
};

describe('saves', () => {
  it('carries on exactly as if you had never left', async () => {
    const s = midGame('save-1', 4);
    expect(await writeSave('slot1', s)).toBe(true);
    const back = await readSave('slot1');
    expect(back && finish(back)).toBe(finish(s));
    expect((await listSaves()).slot1?.week).toBe(4);
  });

  it('survives export and import as text', () => {
    const s = midGame('save-2', 6);
    const r = parseSave(exportText(s));
    expect(r.ok && finish(r.state)).toBe(finish(s));
  });

  it('accepts a save from any moment of a game', () => {
    const bad: string[] = [];
    for (const bot of ['random', 'idle', 'chief'] as const) play(bot, 'any', (s) => { const r = parseSave(exportText(s)); if (!r.ok) bad.push(`${s.week} ${s.phase}: ${r.error}`); });
    expect(bad).toEqual([]);
  });

  it('accepts a save from any moment of a mandate, and carries on the same', () => {
    const bad = new Set<string>();
    const kept: GameState[] = [];
    playTerm('random', 'any', 'hung', (s) => { const r = parseSave(exportText(s)); if (!r.ok) bad.add(`${s.week} ${s.phase}: ${r.error}`); if (kept.length < 3 && s.week > 40 * (kept.length + 1)) kept.push(s); });
    expect([...bad]).toEqual([]);
    for (const s of kept) {
      const r = parseSave(exportText(s));
      expect(r.ok && JSON.stringify(playTerm('advisor', 'x', 'hung', undefined, r.state))).toBe(JSON.stringify(playTerm('advisor', 'x', 'hung', undefined, s)));
    }
  }, 60_000);

  it('opens a save from before there was anything after the winter', () => {
    const { term: _none, ...old } = { ...midGame('old', 5), schemaVersion: 1 };
    const r = parseSave(JSON.stringify(old));
    expect(r.ok && r.state.term).toBeNull();
    expect(r.ok && r.state.schemaVersion).toBe(2);
    expect(r.ok && finish(r.state)).toBe(finish(midGame('old', 5)));
  });

  it('refuses junk, broken saves and saves from the future, and says why', () => {
    expect(parseSave('hello')).toMatchObject({ ok: false });
    expect(parseSave('null')).toMatchObject({ ok: false });
    const { memories: _gone, ...rest } = newGame('x');
    expect(parseSave(rest)).toMatchObject({ ok: false, error: expect.stringContaining('memories') });
    expect(parseSave({ ...newGame('x'), schemaVersion: 99 })).toMatchObject({ ok: false, error: expect.stringContaining('newer') });
  });
});

describe('cloud saves', () => {
  const store = new Map<string, Record<string, unknown>>();
  beforeAll(() => {
    const db = {
      doc: (path: string) => ({
        get: async () => ({ exists: store.has(path), data: () => store.get(path) }),
        set: async (d: Record<string, unknown>) => {
          if (JSON.stringify(d).length > 256 * 1024) throw Object.assign(new Error('too big'), { code: 'invalid_argument' });
          store.set(path, structuredClone(d));
        },
      }),
    };
    (globalThis as { claude?: unknown }).claude = { use: async (name: string) => (name === 'db' ? db : name === 'user' ? { id: async () => 'u_test' } : null) };
  });

  it('goes into your private storage and comes back the same', async () => {
    const { cloudSave, cloudLoad, cloudMeta } = await import('../src/persistence/cloud');
    const s = midGame('cloud-1', 5);
    expect(await cloudSave(s)).toBe(true);
    expect([...store.keys()].every((p) => p.startsWith('data/users/u_test/'))).toBe(true);
    expect((await cloudMeta())?.week).toBe(5);
    const r = await cloudLoad();
    expect(r.ok && JSON.stringify(r.state)).toBe(JSON.stringify(s));
  });

  it('writes to the other set of chunks, so a save cut off halfway never damages the last one', async () => {
    const { cloudSave } = await import('../src/persistence/cloud');
    const before = store.get('data/users/u_test/cloud-save')?.slot;
    await cloudSave(newGame('cloud-2'));
    const m = store.get('data/users/u_test/cloud-save');
    expect(m?.slot).not.toBe(before);
    for (let i = 0; i < Number(m?.parts); i += 1) expect(store.has(`data/users/u_test/cloud-${String(m?.slot)}-${i}`)).toBe(true);
  });
});
