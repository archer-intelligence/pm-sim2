// Seeded PRNG (xoshiro128**), ported from v1. Each system has its own stream in GameState.rng,
// so adding an event never changes a poll or a vote. Same seed + same commands = same game.

export type RngState = [number, number, number, number];

/** cyrb128: hash a string seed into four 32-bit words. */
export function seedFromString(seed: string): RngState {
  let h1 = 1779033703, h2 = 3144134277, h3 = 1013904242, h4 = 2773480762;
  for (let i = 0; i < seed.length; i++) {
    const k = seed.charCodeAt(i);
    h1 = h2 ^ Math.imul(h1 ^ k, 597399067);
    h2 = h3 ^ Math.imul(h2 ^ k, 2869860233);
    h3 = h4 ^ Math.imul(h3 ^ k, 951274213);
    h4 = h1 ^ Math.imul(h4 ^ k, 2716044179);
  }
  h1 = Math.imul(h3 ^ (h1 >>> 18), 597399067);
  h2 = Math.imul(h4 ^ (h2 >>> 22), 2869860233);
  h3 = Math.imul(h1 ^ (h3 >>> 17), 951274213);
  h4 = Math.imul(h2 ^ (h4 >>> 19), 2716044179);
  h1 ^= h2 ^ h3 ^ h4;
  h2 ^= h1;
  h3 ^= h1;
  h4 ^= h1;
  const s: RngState = [h1 >>> 0, h2 >>> 0, h3 >>> 0, h4 >>> 0];
  if (s.every((w) => w === 0)) s[0] = 1;
  return s;
}

export interface Rng {
  /** Uniform float in [0, 1). */
  next(): number;
  float(min: number, max: number): number;
  /** Integer in [min, max], inclusive. */
  int(min: number, max: number): number;
  chance(p: number): boolean;
  pick<T>(items: readonly T[]): T;
  weighted<T>(items: readonly T[], weight: (item: T) => number): T;
  shuffle<T>(items: readonly T[]): T[];
  normal(mean?: number, sd?: number): number;
  /** Uniform sample within a [lo, hi] range. */
  range(r: readonly [number, number]): number;
  save(): RngState;
}

export function createRng(state: RngState | string): Rng {
  let [a, b, c, d] = typeof state === 'string' ? seedFromString(state) : state;

  const nextU32 = (): number => {
    const result = Math.imul(rotl(Math.imul(b, 5), 7), 9) >>> 0;
    const t = b << 9;
    c ^= a;
    d ^= b;
    b ^= c;
    a ^= d;
    c ^= t;
    d = rotl(d, 11);
    return result;
  };

  const rng: Rng = {
    next: () => nextU32() / 4294967296,
    float: (min, max) => min + (max - min) * rng.next(),
    int: (min, max) => min + Math.floor(rng.next() * (max - min + 1)),
    chance: (p) => rng.next() < p,
    pick: (items) => {
      if (items.length === 0) throw new Error('rng.pick on empty list');
      return items[Math.floor(rng.next() * items.length)] as (typeof items)[number];
    },
    weighted: (items, weight) => {
      if (items.length === 0) throw new Error('rng.weighted on empty list');
      let total = 0;
      for (const it of items) total += Math.max(0, weight(it));
      if (total <= 0) return rng.pick(items);
      let roll = rng.next() * total;
      for (const it of items) {
        roll -= Math.max(0, weight(it));
        if (roll < 0) return it;
      }
      return items[items.length - 1] as (typeof items)[number];
    },
    shuffle: (items) => {
      const out = items.slice();
      for (let i = out.length - 1; i > 0; i--) {
        const j = Math.floor(rng.next() * (i + 1));
        const tmp = out[i] as (typeof out)[number];
        out[i] = out[j] as (typeof out)[number];
        out[j] = tmp;
      }
      return out;
    },
    normal: (mean = 0, sd = 1) => {
      // Box–Muller; guard against log(0).
      const u = Math.max(rng.next(), 1e-12);
      const v = rng.next();
      return mean + sd * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
    },
    range: (r) => r[0] + (r[1] - r[0]) * rng.next(),
    save: () => [a >>> 0, b >>> 0, c >>> 0, d >>> 0],
  };
  return rng;
}

/** One number that belongs to a name for the whole game, like how a certain MP feels about a certain law.
 *  Only ever a function of its key, so remembering the last few thousand changes nothing but the speed. */
const known = new Map<string, number>();
export function fixed(key: string, how: 'even' | 'normal'): number {
  const id = `${how}/${key}`;
  const had = known.get(id);
  if (had !== undefined) return had;
  const r = createRng(key);
  const v = how === 'even' ? r.next() : r.normal();
  if (known.size > 20000) known.clear();
  known.set(id, v);
  return v;
}

function rotl(x: number, k: number): number {
  return (x << k) | (x >>> (32 - k));
}

/** Run `fn` with one system's stream, then store where the stream got to. */
export function withStream<K extends string, T>(streams: Record<K, RngState>, name: K, fn: (rng: Rng) => T): T {
  const rng = createRng(streams[name]);
  const out = fn(rng);
  streams[name] = rng.save();
  return out;
}
