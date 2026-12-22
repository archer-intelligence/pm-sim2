// Cloud saves, ported from v1: the game kept in the player's own private storage on their Claude account (the
// artifact's `db` capability, under data/users/<id>/), so progress survives a cleared browser,
// a new phone or a closed app. Only the player can read it; not even the artifact's owner can.
//
// A save is gzipped, base64-encoded and split into chunks under the 256 KiB document limit. Chunks
// go to one of two alternating sets and the manifest is written last, so a save cut off halfway
// never damages the previous one. Outside Claude (the dev server, tests, a signed-out view) the
// capability is absent: every call resolves quietly and the game keeps saving in the browser.

import type { GameState } from '../engine/types';
import { parseSave, type SaveMeta } from './saves';

export type CloudMeta = SaveMeta;

export type CloudState = 'connecting' | 'unavailable' | 'idle' | 'saving' | 'saved' | 'error';
export interface CloudStatus { state: CloudState; at?: string; message?: string }

interface Snap { exists: boolean; data(): Record<string, unknown> | undefined }
interface DocRef { get(): Promise<Snap>; set(d: Record<string, unknown>): Promise<void> }
interface Db { doc(path: string): DocRef }
interface UserNs { id(): Promise<string | null> }
interface Runtime { use(name: string): Promise<unknown> }

const CHUNK = 180_000;
const FORMAT = 1;

// ---------- Status, for the UI ----------

let status: CloudStatus = { state: 'connecting' };
const listeners = new Set<() => void>();
function setStatus(s: CloudStatus): void {
  status = s;
  for (const l of listeners) l();
}
export const cloudStatus = (): CloudStatus => status;
export function onCloudStatus(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

// ---------- Connection ----------

const sleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));
function withTimeout<T>(p: Promise<T>, ms: number): Promise<T | null> {
  return Promise.race([p, sleep(ms).then(() => null)]);
}

async function runtime(): Promise<Runtime | null> {
  // The host injects `claude` after the page starts; give it a few seconds.
  for (let i = 0; i < 40; i += 1) {
    const c = (globalThis as { claude?: Partial<Runtime> }).claude;
    if (c && typeof c.use === 'function') return c as Runtime;
    await sleep(100);
  }
  return null;
}

let conn: Promise<{ db: Db; uid: string } | null> | null = null;
function connect(): Promise<{ db: Db; uid: string } | null> {
  conn ??= (async () => {
    try {
      const rt = await runtime();
      if (!rt) return null;
      const [db, user] = await Promise.all([withTimeout(rt.use('db') as Promise<Db | null>, 10_000), withTimeout(rt.use('user') as Promise<UserNs | null>, 10_000)]);
      const uid = user ? await withTimeout(user.id(), 10_000) : null;
      return db && uid ? { db, uid } : null;
    } catch {
      return null;
    }
  })().then((c) => {
    setStatus(c ? { state: 'idle' } : { state: 'unavailable' });
    // A slow or signed-out start isn't final: the next save tries again.
    if (!c) conn = null;
    return c;
  });
  return conn;
}

const base = (uid: string): string => `data/users/${uid}`;

// ---------- Encoding ----------

function toBase64(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}
function fromBase64(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) out[i] = bin.charCodeAt(i);
  return out;
}

async function encode(json: string): Promise<{ enc: 'gzip64' | 'json'; data: string }> {
  if (typeof CompressionStream === 'function') {
    const stream = new Blob([json]).stream().pipeThrough(new CompressionStream('gzip'));
    return { enc: 'gzip64', data: toBase64(new Uint8Array(await new Response(stream).arrayBuffer())) };
  }
  return { enc: 'json', data: json };
}

async function decode(enc: string, data: string): Promise<string> {
  if (enc === 'json') return data;
  const stream = new Blob([fromBase64(data) as BlobPart]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Response(stream).text();
}

// ---------- Save and load ----------

let running: Promise<boolean> | null = null;
let queued: GameState | null = null;

async function writeOnce(s: GameState): Promise<boolean> {
  const c = await connect();
  if (!c) return false;
  setStatus({ state: 'saving', at: status.at });
  try {
    const { enc, data } = await encode(JSON.stringify(s));
    const manifestRef = c.db.doc(`${base(c.uid)}/cloud-save`);
    const prev = await manifestRef.get();
    const slot = prev.exists && prev.data()?.slot === 'a' ? 'b' : 'a';
    const parts = Math.max(1, Math.ceil(data.length / CHUNK));
    for (let i = 0; i < parts; i += 1) {
      await c.db.doc(`${base(c.uid)}/cloud-${slot}-${i}`).set({ d: data.slice(i * CHUNK, (i + 1) * CHUNK) });
    }
    const meta: CloudMeta = { savedAt: new Date().toISOString(), week: s.week, over: s.phase === 'over' };
    await manifestRef.set({ format: FORMAT, slot, parts, enc, ...meta });
    setStatus({ state: 'saved', at: meta.savedAt });
    return true;
  } catch (e) {
    const code = (e as { code?: string })?.code;
    setStatus({ state: 'error', at: status.at, message: code === 'quota_exceeded' ? 'Cloud storage is full.' : 'Couldn’t reach cloud storage. It’ll try again next week.' });
    return false;
  }
}

/** Save to the cloud. One write at a time: a save asked for mid-write runs once the first is done. */
export function cloudSave(s: GameState): Promise<boolean> {
  if (running) {
    queued = s;
    return running;
  }
  running = writeOnce(s).finally(() => {
    running = null;
    const next = queued;
    queued = null;
    if (next) void cloudSave(next);
  });
  return running;
}

/** The cloud save's summary, or null if there is none or the cloud is unavailable. */
export async function cloudMeta(): Promise<CloudMeta | null> {
  const c = await connect();
  if (!c) return null;
  try {
    const snap = await c.db.doc(`${base(c.uid)}/cloud-save`).get();
    const d = snap.exists ? snap.data() : undefined;
    if (!d || typeof d.savedAt !== 'string') return null;
    if (status.state === 'idle') setStatus({ state: 'saved', at: d.savedAt });
    return { savedAt: d.savedAt, week: Number(d.week ?? 0), over: d.over === true };
  } catch {
    return null;
  }
}

/** Load the cloud save. Returns the game, or an error message. */
export async function cloudLoad(): Promise<{ ok: true; state: GameState } | { ok: false; error: string }> {
  const c = await connect();
  if (!c) return { ok: false, error: 'Cloud saves aren’t available here.' };
  try {
    const m = (await c.db.doc(`${base(c.uid)}/cloud-save`).get()).data();
    if (!m) return { ok: false, error: 'There is no cloud save yet.' };
    if (Number(m.format) > FORMAT) return { ok: false, error: 'This cloud save comes from a newer version of the game.' };
    let data = '';
    for (let i = 0; i < Number(m.parts); i += 1) {
      const part = (await c.db.doc(`${base(c.uid)}/cloud-${String(m.slot)}-${i}`).get()).data();
      if (typeof part?.d !== 'string') return { ok: false, error: 'The cloud save is incomplete.' };
      data += part.d;
    }
    const r = parseSave(await decode(String(m.enc), data));
    return r.ok ? { ok: true, state: r.state } : { ok: false, error: r.error };
  } catch {
    return { ok: false, error: 'Couldn’t reach cloud storage. Try again in a moment.' };
  }
}

/** Start connecting early, so the start screen can offer the cloud save. */
export function warmCloud(): void {
  void connect();
}
