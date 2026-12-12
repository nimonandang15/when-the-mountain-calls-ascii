// rng.js — seeded randomness. Every run of When the Mountain Calls is one seed:
// the same seed always builds the same nine regions, the same quest, the same
// clue and the same gear scattered along the pass, so a seed is a challenge you
// can hand to a friend and argue about afterwards.

/** Hash any seed text ("falcon-7", "12345", a name) into a 32-bit integer. */
export function hashSeed(text) {
  let h = 2166136261 >>> 0;
  const s = String(text);
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  // Avalanche the bits so neighbouring seeds build unrelated mountains.
  h ^= h >>> 16; h = Math.imul(h, 2246822507);
  h ^= h >>> 13; h = Math.imul(h, 3266489909);
  h ^= h >>> 16;
  return h >>> 0;
}

/** A small fast PRNG (mulberry32) with the helpers the world builder needs. */
export class Rng {
  constructor(seedText) {
    this.state = hashSeed(seedText) || 1;
    this.seedText = String(seedText);
  }
  /** Next float in [0, 1). */
  next() {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  /** Integer in [lo, hi], both ends included. */
  int(lo, hi) { return lo + Math.floor(this.next() * (hi - lo + 1)); }
  /** True with probability p. */
  chance(p) { return this.next() < p; }
  /** One element of a list. */
  pick(list) { return list[Math.floor(this.next() * list.length)]; }
  /** Weighted pick: entries are [value, weight] pairs. */
  weighted(pairs) {
    let total = 0;
    for (const [, w] of pairs) total += w;
    let roll = this.next() * total;
    for (const [value, w] of pairs) { roll -= w; if (roll <= 0) return value; }
    return pairs[pairs.length - 1][0];
  }
  /** Fisher-Yates shuffle, in place, returns the list. */
  shuffle(list) {
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(this.next() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  }
  /** A child stream: same mountain, independent rolls for one region/system. */
  fork(label) { return new Rng(this.seedText + '::' + label); }
}

/** Dice notation helper for damage rolls: roll(2, 6, +1) is 2d6+1. */
export function roll(rng, count, sides, plus = 0) {
  let sum = plus;
  for (let i = 0; i < count; i++) sum += rng.int(1, sides);
  return sum;
}

/** Chebyshev distance — diagonals count as one step, as movement does. */
export function dist(ax, ay, bx, by) { return Math.max(Math.abs(ax - bx), Math.abs(ay - by)); }

/** Sign of a number, for stepping toward a target one tile at a time. */
export function sign(n) { return n > 0 ? 1 : n < 0 ? -1 : 0; }

/** Clamp v into [lo, hi]. */
export function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
