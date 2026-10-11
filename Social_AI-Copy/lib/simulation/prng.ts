/**
 * Deterministic pseudo-random number generation.
 *
 * Every stochastic step in the simulation draws from one of these generators so
 * that a given master seed always reproduces the same population, network and
 * propagation cascade.
 */

/** Hash an arbitrary string into a 32-bit seed (xmur3). */
export function hashSeed(str: string): number {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  h = Math.imul(h ^ (h >>> 16), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return (h ^= h >>> 16) >>> 0;
}

/** Derive a stable child seed from a parent seed and a namespace label. */
export function deriveSeed(parent: number, label: string): number {
  return hashSeed(`${parent}::${label}`);
}

export class Rng {
  private state: number;

  constructor(seed: number) {
    // Avoid a zero state which would collapse mulberry32.
    this.state = seed >>> 0 || 0x9e3779b9;
  }

  /** float in [0, 1) */
  next(): number {
    let t = (this.state += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  /** float in [min, max) */
  range(min: number, max: number): number {
    return min + this.next() * (max - min);
  }

  /** integer in [min, max] inclusive */
  int(min: number, max: number): number {
    return Math.floor(this.range(min, max + 1));
  }

  bool(probability = 0.5): boolean {
    return this.next() < probability;
  }

  pick<T>(items: readonly T[]): T {
    if (items.length === 0) throw new Error("Rng.pick: empty array");
    return items[this.int(0, items.length - 1)] as T;
  }

  /** pick `count` distinct items */
  sample<T>(items: readonly T[], count: number): T[] {
    const pool = [...items];
    const out: T[] = [];
    const n = Math.min(count, pool.length);
    for (let i = 0; i < n; i++) {
      const idx = this.int(0, pool.length - 1);
      out.push(pool.splice(idx, 1)[0] as T);
    }
    return out;
  }

  /** weighted pick – weights need not be normalised */
  weighted<T>(entries: ReadonlyArray<readonly [T, number]>): T {
    const total = entries.reduce((sum, [, w]) => sum + Math.max(0, w), 0);
    let roll = this.next() * total;
    for (const [item, weight] of entries) {
      roll -= Math.max(0, weight);
      if (roll <= 0) return item;
    }
    return entries[entries.length - 1]![0];
  }

  /** approximately-normal value via central limit, clamped to [0,1] */
  gaussian(mean: number, spread: number): number {
    const r = (this.next() + this.next() + this.next() + this.next()) / 4;
    const centered = (r - 0.5) * 2; // -1..1
    return Math.min(1, Math.max(0, mean + centered * spread));
  }
}
