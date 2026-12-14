/** Deterministic RNG. Never use Math.random in the simulation. */
export function fnv1a32(text: string): number {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

export function hashTiles(tiles: Uint8Array): number {
  let h = 2166136261
  for (let i = 0; i < tiles.length; i++) {
    h ^= tiles[i]!
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

export type Rng = {
  next: () => number
  int: (a: number, b: number) => number
  chance: (p: number) => boolean
  pick: <T>(items: readonly T[]) => T
  state: () => number
}

export function makeRng(seed: number, restoreState = false): Rng {
  let s = seed >>> 0
  if (s === 0 && !restoreState) s = 1
  const next = () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0
    return s / 4294967296
  }
  return {
    next,
    int(a, b) {
      return a + Math.floor(next() * (b - a + 1))
    },
    chance(p) {
      return next() < p
    },
    pick(items) {
      return items[Math.floor(next() * items.length)]!
    },
    state: () => s,
  }
}
