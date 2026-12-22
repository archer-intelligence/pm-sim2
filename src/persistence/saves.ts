// Saves: IndexedDB with an autosave and three slots, ported from v1. Private browsing and sandboxed
// frames can refuse storage, so every call is guarded and the game carries on in memory if they do.
import { z } from 'zod';
import { SCHEMA_VERSION, type GameState } from '../engine/types';

export const SLOT_IDS = ['autosave', 'slot1', 'slot2', 'slot3'] as const;
export type SlotId = (typeof SLOT_IDS)[number];
export interface SaveMeta { savedAt: string; week: number; over: boolean }
interface SaveRecord { meta: SaveMeta; state: GameState }

const DB_NAME = 'ottawa-pm-2';
const STORE = 'saves';
const memory = new Map<string, SaveRecord>();
let dbPromise: Promise<IDBDatabase | null> | null = null;

function openDb(): Promise<IDBDatabase | null> {
  dbPromise ??= new Promise((resolve) => {
    try {
      if (typeof indexedDB === 'undefined') return resolve(null);
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => void req.result.createObjectStore(STORE);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
  return dbPromise;
}

type Answer<T> = { ok: true; value: T } | { ok: false };

async function idb<T>(mode: IDBTransactionMode, fn: (store: IDBObjectStore) => IDBRequest<T>): Promise<Answer<T>> {
  const db = await openDb();
  if (!db) return { ok: false };
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE, mode);
      const req = fn(tx.objectStore(STORE));
      // A write is only safe once the transaction has finished.
      tx.oncomplete = () => resolve({ ok: true, value: req.result });
      tx.onerror = () => resolve({ ok: false });
      tx.onabort = () => resolve({ ok: false });
    } catch {
      resolve({ ok: false });
    }
  });
}

const metaOf = (s: GameState): SaveMeta => ({ savedAt: new Date().toISOString(), week: s.week, over: s.phase === 'over' });

/** True if it's on the device; false if it's only in memory until the page closes. */
export async function writeSave(slot: SlotId, state: GameState): Promise<boolean> {
  const rec: SaveRecord = { meta: metaOf(state), state };
  memory.set(slot, rec);
  return (await idb('readwrite', (st) => st.put(rec, slot))).ok;
}

async function record(slot: SlotId): Promise<SaveRecord | undefined> {
  const r = await idb<SaveRecord | undefined>('readonly', (st) => st.get(slot) as IDBRequest<SaveRecord | undefined>);
  return (r.ok ? r.value : undefined) ?? memory.get(slot);
}

export async function readSave(slot: SlotId): Promise<GameState | null> {
  const rec = await record(slot);
  const parsed = rec ? parseSave(rec.state) : null;
  return parsed?.ok ? parsed.state : null;
}

export async function listSaves(): Promise<Partial<Record<SlotId, SaveMeta>>> {
  const out: Partial<Record<SlotId, SaveMeta>> = {};
  await Promise.all(SLOT_IDS.map(async (slot) => {
    const rec = await record(slot);
    if (rec) out[slot] = rec.meta;
  }));
  return out;
}

export async function deleteSave(slot: SlotId): Promise<void> {
  memory.delete(slot);
  await idb('readwrite', (st) => st.delete(slot));
}

// ---------- Validation ----------

const value = z.union([z.string(), z.number(), z.boolean()]);
const rng = z.tuple([z.number(), z.number(), z.number(), z.number()]);

export const SaveSchema = z.looseObject({
  schemaVersion: z.number().int().positive(),
  seed: z.string(),
  rng: z.object({ events: rng, polls: rng, whip: rng, house: rng }),
  counter: z.number().int().nonnegative(),
  week: z.number().int().min(1),
  slots: z.array(z.string()),
  phase: z.enum(['week', 'scene', 'qp', 'wrap', 'vote', 'fallen', 'over', 'agenda', 'division', 'campaign', 'results']),
  capital: z.number(),
  support: z.number(),
  flags: z.record(z.string(), value),
  memories: z.array(z.looseObject({ id: z.string(), who: z.string(), week: z.number(), weight: z.number(), halfLifeWeeks: z.number().positive(), note: z.string() })),
  commitments: z.array(z.looseObject({ id: z.string(), to: z.string(), test: z.string(), due: z.number(), status: z.enum(['open', 'kept', 'broken']) })),
  record: z.array(z.looseObject({ issue: z.string(), stance: z.string(), line: z.string() })),
  inbox: z.array(z.string()),
  done: z.record(z.string(), z.object({ week: z.number(), choice: z.string() })),
  ignored: z.record(z.string(), z.number()),
  later: z.array(z.object({ event: z.string(), week: z.number() })),
  scene: z.nullable(z.looseObject({ kind: z.enum(['ask', 'result']) })),
  qp: z.nullable(z.looseObject({ questions: z.array(z.string()), at: z.number(), log: z.array(z.looseObject({})), prepped: z.boolean() })),
  asked: z.array(z.string()),
  headlines: z.array(z.looseObject({ week: z.number(), outlet: z.string(), text: z.string() })),
  polls: z.array(z.looseObject({ week: z.number(), firm: z.string(), gov: z.number(), opp: z.number() })),
  estimate: z.record(z.string(), z.number()),
  changes: z.array(z.looseObject({ week: z.number(), by: z.number(), why: z.string() })),
  wrap: z.nullable(z.looseObject({ refused: z.array(z.looseObject({})), lines: z.array(z.string()) })),
  vote: z.nullable(z.looseObject({ yeas: z.number(), nays: z.number() })),
  ending: z.nullable(z.string()),
  term: z.nullable(z.looseObject({
    hung: z.boolean(),
    began: z.number(),
    season: z.looseObject({ id: z.string(), year: z.number(), start: z.number(), end: z.number() }),
    agenda: z.array(z.string()),
    files: z.record(z.string(), z.number()),
    bills: z.array(z.looseObject({ id: z.string(), measures: z.array(z.string()).min(1), stage: z.string(), left: z.number(), push: z.record(z.string(), z.number()) })),
    seats: z.record(z.string(), z.string()),
    cabinet: z.record(z.string(), z.nullable(z.string())),
    pacts: z.array(z.looseObject({ party: z.string(), until: z.number() })),
    counsel: z.record(z.string(), z.looseObject({})),
    verdicts: z.array(z.looseObject({ who: z.string(), right: z.boolean() })),
    stories: z.record(z.string(), z.looseObject({ start: z.number() })),
    feelings: z.array(z.looseObject({ week: z.number(), by: z.number(), half: z.number().positive(), why: z.string() })),
    results: z.nullable(z.looseObject({ seats: z.record(z.string(), z.number()) })),
  })),
});

/** Brings a save from an older version up to today's shape. Version 1 was the first winter only. */
function upgrade(data: unknown): unknown {
  if ((data as { schemaVersion?: unknown } | null)?.schemaVersion !== 1) return data;
  return { ...(data as object), schemaVersion: SCHEMA_VERSION, term: null };
}

export type ParseResult = { ok: true; state: GameState } | { ok: false; error: string };

export function parseSave(raw: unknown): ParseResult {
  let data = raw;
  if (typeof raw === 'string') {
    try {
      data = JSON.parse(raw.trim());
    } catch {
      return { ok: false, error: 'That isn’t a save. Paste everything, from the first bracket to the last.' };
    }
  }
  const version = (data as { schemaVersion?: unknown } | null)?.schemaVersion;
  if (typeof version === 'number' && version > SCHEMA_VERSION) return { ok: false, error: 'This save comes from a newer version of the game.' };
  data = upgrade(data);
  const r = SaveSchema.safeParse(data);
  if (!r.success) return { ok: false, error: `Part of that save is missing (${r.error.issues[0]?.path.join('.') || 'the start'}).` };
  // Keep the original object, not Zod's rebuilt copy: a different key order could change how the game replays.
  return { ok: true, state: data as GameState };
}

export const exportText = (s: GameState): string => JSON.stringify(s);
