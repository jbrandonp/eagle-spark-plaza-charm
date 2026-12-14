import { TILE } from "./data"

const DIRS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
]

export function tileAt(x: number, z: number): { tx: number; tz: number } {
  return { tx: Math.floor(x / TILE), tz: Math.floor(z / TILE) }
}

export function center(tx: number, tz: number): { x: number; z: number } {
  return { x: (tx + 0.5) * TILE, z: (tz + 0.5) * TILE }
}

export function walkable(tiles: Uint8Array, width: number, height: number, tx: number, tz: number): boolean {
  if (tx < 0 || tz < 0 || tx >= width || tz >= height) return false
  return tiles[tz * width + tx] === 1
}

export function astar(
  tiles: Uint8Array,
  width: number,
  height: number,
  start: { tx: number; tz: number },
  goal: { tx: number; tz: number },
): { tx: number; tz: number }[] {
  if (!walkable(tiles, width, height, start.tx, start.tz) || !walkable(tiles, width, height, goal.tx, goal.tz)) return []
  const key = (tx: number, tz: number) => tz * width + tx
  const open: { tx: number; tz: number; f: number }[] = []
  const g = new Map<number, number>()
  const parent = new Map<number, number>()
  const sk = key(start.tx, start.tz)
  g.set(sk, 0)
  open.push({ tx: start.tx, tz: start.tz, f: Math.abs(goal.tx - start.tx) + Math.abs(goal.tz - start.tz) })
  const seen = new Uint8Array(width * height)
  while (open.length) {
    let bi = 0
    for (let i = 1; i < open.length; i++) if (open[i]!.f < open[bi]!.f) bi = i
    const cur = open.splice(bi, 1)[0]!
    const ck = key(cur.tx, cur.tz)
    if (seen[ck]) continue
    seen[ck] = 1
    if (cur.tx === goal.tx && cur.tz === goal.tz) {
      const path: { tx: number; tz: number }[] = []
      let k = ck
      while (k !== sk) {
        path.push({ tx: k % width, tz: Math.floor(k / width) })
        k = parent.get(k)!
      }
      path.reverse()
      return path
    }
    for (const [dx, dz] of DIRS) {
      const nx = cur.tx + dx!
      const nz = cur.tz + dz!
      if (!walkable(tiles, width, height, nx, nz)) continue
      if (dx !== 0 && dz !== 0) {
        if (!walkable(tiles, width, height, cur.tx + dx!, cur.tz)) continue
        if (!walkable(tiles, width, height, cur.tx, cur.tz + dz!)) continue
      }
      const nk = key(nx, nz)
      const ng = (g.get(ck) ?? 0) + 1
      if (ng < (g.get(nk) ?? 1e9)) {
        g.set(nk, ng)
        parent.set(nk, ck)
        open.push({
          tx: nx,
          tz: nz,
          f: ng + Math.abs(goal.tx - nx) + Math.abs(goal.tz - nz),
        })
      }
    }
  }
  return []
}

export function lineOfSight(
  tiles: Uint8Array,
  width: number,
  height: number,
  a: { tx: number; tz: number },
  b: { tx: number; tz: number },
): boolean {
  let x0 = a.tx
  let z0 = a.tz
  const x1 = b.tx
  const z1 = b.tz
  const dx = Math.abs(x1 - x0)
  const dz = Math.abs(z1 - z0)
  const sx = x0 < x1 ? 1 : -1
  const sz = z0 < z1 ? 1 : -1
  let err = dx - dz
  for (;;) {
    if (!walkable(tiles, width, height, x0, z0) && !(x0 === a.tx && z0 === a.tz)) return false
    if (x0 === x1 && z0 === z1) return true
    const e2 = 2 * err
    if (e2 > -dz) {
      err -= dz
      x0 += sx
    }
    if (e2 < dx) {
      err += dx
      z0 += sz
    }
  }
}
