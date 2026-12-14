import { FLOORS, MAP, TILE } from "./data"
import { fnv1a32, makeRng, type Rng } from "./rng"

export type Room = {
  id: number
  x: number
  z: number
  w: number
  h: number
  kind: "start" | "combat" | "elite" | "treasure" | "shrine" | "boss"
}

export type Spawn = {
  stableId: string
  enemyId: string
  rank: "normal" | "elite" | "guardian" | "boss"
  tx: number
  tz: number
  affix: string | null
}

export type FloorPlan = {
  ok: boolean
  fallback: boolean
  width: number
  height: number
  tiles: Uint8Array
  rooms: Room[]
  start: { tx: number; tz: number }
  boss: { tx: number; tz: number }
  stairs: { tx: number; tz: number }
  shrine: { tx: number; tz: number; id: string } | null
  cracked: { tx: number; tz: number } | null
  secret: { tx: number; tz: number } | null
  spawns: Spawn[]
  traps: { tx: number; tz: number }[]
  edges: [number, number][]
}

const ELITES = ["swift", "brutal", "molten", "warded"]
const SHRINE_IDS = ["blood", "ash", "thirst", "name"]

function idx(w: number, tx: number, tz: number) {
  return tz * w + tx
}

function carveRoom(tiles: Uint8Array, w: number, room: Room) {
  for (let z = room.z; z < room.z + room.h; z++) {
    for (let x = room.x; x < room.x + room.w; x++) tiles[idx(w, x, z)] = 1
  }
}

function carveL(tiles: Uint8Array, w: number, h: number, ax: number, az: number, bx: number, bz: number) {
  let x = ax
  let z = az
  const step = (vx: number) => (vx === 0 ? 0 : vx > 0 ? 1 : -1)
  const hx = step(bx - ax)
  while (x !== bx) {
    if (x > 0 && z > 0 && x < w - 1 && z < h - 1) tiles[idx(w, x, z)] = 1
    x += hx
  }
  const hz = step(bz - az)
  while (z !== bz) {
    if (x > 0 && z > 0 && x < w - 1 && z < h - 1) tiles[idx(w, x, z)] = 1
    z += hz
  }
  if (x > 0 && z > 0 && x < w - 1 && z < h - 1) tiles[idx(w, x, z)] = 1
}

function overlaps(a: Room, b: Room, pad: number) {
  return !(
    a.x + a.w + pad <= b.x ||
    b.x + b.w + pad <= a.x ||
    a.z + a.h + pad <= b.z ||
    b.z + b.h + pad <= a.z
  )
}

function centerOf(r: Room) {
  return { tx: r.x + Math.floor(r.w / 2), tz: r.z + Math.floor(r.h / 2) }
}

function manhattan(a: Room, b: Room) {
  const ca = centerOf(a)
  const cb = centerOf(b)
  return Math.abs(ca.tx - cb.tx) + Math.abs(ca.tz - cb.tz)
}

function mst(rooms: Room[]): [number, number][] {
  const inTree = new Set<number>([0])
  const edges: [number, number][] = []
  while (inTree.size < rooms.length) {
    let best: [number, number] | null = null
    let bestD = 1e9
    for (const i of inTree) {
      for (let j = 0; j < rooms.length; j++) {
        if (inTree.has(j)) continue
        const d = manhattan(rooms[i]!, rooms[j]!)
        if (d < bestD) {
          bestD = d
          best = [i, j]
        }
      }
    }
    if (!best) break
    edges.push(best)
    inTree.add(best[1])
  }
  return edges
}

function graphDist(n: number, edges: [number, number][], from: number, to: number) {
  const adj: number[][] = Array.from({ length: n }, () => [])
  for (const [a, b] of edges) {
    adj[a]!.push(b)
    adj[b]!.push(a)
  }
  const q = [from]
  const dist = new Array(n).fill(-1)
  dist[from] = 0
  for (let i = 0; i < q.length; i++) {
    const c = q[i]!
    if (c === to) return dist[c]!
    for (const n2 of adj[c]!) {
      if (dist[n2] === -1) {
        dist[n2] = dist[c]! + 1
        q.push(n2)
      }
    }
  }
  return 99
}

function degree(n: number, edges: [number, number][]) {
  const d = new Array(n).fill(0)
  for (const [a, b] of edges) {
    d[a]++
    d[b]++
  }
  return d
}

function reachableCount(tiles: Uint8Array, w: number, h: number, s: { tx: number; tz: number }) {
  const seen = new Uint8Array(w * h)
  const q = [s.tx, s.tz]
  seen[idx(w, s.tx, s.tz)] = 1
  let n = 0
  let expect = 0
  for (let i = 0; i < tiles.length; i++) if (tiles[i] === 1 || tiles[i] === 3) expect++
  while (q.length) {
    const z = q.pop()!
    const x = q.pop()!
    n++
    for (const [dx, dz] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const nx = x + dx!
      const nz = z + dz!
      if (nx < 0 || nz < 0 || nx >= w || nz >= h) continue
      const k = idx(w, nx, nz)
      const t = tiles[k]!
      if (seen[k] || (t !== 1 && t !== 3)) continue
      seen[k] = 1
      q.push(nx, nz)
    }
  }
  return { n, floors: expect }
}

function place(rng: Rng, rooms: Room[], rw: number, rh: number): Room | null {
  for (let t = 0; t < 80; t++) {
    const x = rng.int(2, MAP - rw - 3)
    const z = rng.int(2, MAP - rh - 3)
    const room: Room = { id: rooms.length, x, z, w: rw, h: rh, kind: "combat" }
    if (rooms.every((o) => !overlaps(room, o, 2))) return room
  }
  return null
}

export function buildFallback(floorIndex: number): FloorPlan {
  const w = MAP
  const h = MAP
  const tiles = new Uint8Array(w * h)
  const rooms: Room[] = []
  const def=FLOORS[floorIndex-1]!
  for (let i = 0; i < 5; i++) {
    const room: Room = {
      id: i,
      x: 3 + i * 8,
      z: def.boss && i === 4 ? 18 : 20,
      w: def.boss && i === 4 ? 11 : 6,
      h: def.boss && i === 4 ? 11 : 6,
      kind: i === 0 ? "start" : i === 4 ? "boss" : "combat",
    }
    rooms.push(room)
    carveRoom(tiles, w, room)
  }
  for (let i = 0; i < 4; i++) {
    const a = centerOf(rooms[i]!)
    const b = centerOf(rooms[i + 1]!)
    carveL(tiles, w, h, a.tx, a.tz, b.tx, b.tz)
  }
  const start = centerOf(rooms[0]!)
  const boss = centerOf(rooms[4]!)
  const foe = floorIndex>4?def.foes[0]!:floorIndex >= 3 ? "ash_cultist" : "bone_thrall"
  const spawns: Spawn[] = []
  for (let i = 1; i <= 3; i++) {
    const c = centerOf(rooms[i]!)
    spawns.push({
      stableId: `${floorIndex}:${i}:0`,
      enemyId: foe,
      rank: "normal",
      tx: c.tx,
      tz: c.tz,
      affix: null,
    })
  }
  spawns.push({
    stableId: `${floorIndex}:4:0`,
    enemyId: def.guardian??(def.boss?"mournful_sacristan":foe),
    rank: def.boss ? "boss" : "guardian",
    tx: boss.tx,
    tz: boss.tz + 1,
    affix: def.boss ? null : "brutal",
  })
  return {
    ok: true,
    fallback: true,
    width: w,
    height: h,
    tiles,
    rooms,
    start,
    boss,
    stairs: { tx: start.tx, tz: start.tz + 1 },
    shrine: null,
    cracked: null,
    secret: null,
    spawns,
    traps: [],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
    ],
  }
}

export function generateFloor(
  floorIndex: number,
  runSeed: number,
  attempt: number,
  mutator: string | null,
): FloorPlan {
  const def = FLOORS[floorIndex - 1]!
  const rng = makeRng(fnv1a32(`${runSeed}:${def.id}:${attempt}`))
  const w = MAP
  const h = MAP
  const tiles = new Uint8Array(w * h)
  const rooms: Room[] = []
  const bossSize = def.boss ? 11 : rng.int(6, 8)
  const bossRoom = place(rng, rooms, bossSize, bossSize)
  if (!bossRoom) return { ...buildFallback(floorIndex), ok: false }
  bossRoom.kind = "boss"
  rooms.push(bossRoom)
  const startRoom = place(rng, rooms, 6, 6)
  if (!startRoom) return { ...buildFallback(floorIndex), ok: false }
  startRoom.x = rng.int(2, 8)
  startRoom.z = rng.int(2, 8)
  if (rooms.some((o) => o !== startRoom && overlaps(startRoom, o, 2))) {
    const again = place(rng, rooms.filter((r) => r !== startRoom), 6, 6)
    if (!again) return { ...buildFallback(floorIndex), ok: false }
    startRoom.x = again.x
    startRoom.z = again.z
    startRoom.w = again.w
    startRoom.h = again.h
  }
  startRoom.kind = "start"
  rooms.push(startRoom)
  // start was pushed after boss, fix ids
  rooms.forEach((r, i) => (r.id = i))

  const target = rng.int(def.rooms[0], def.rooms[1])
  let guard = 0
  while (rooms.length < target && guard < 400) {
    guard++
    const rw = rng.int(5, 9)
    const rh = rng.int(5, 9)
    const room = place(rng, rooms, rw, rh)
    if (room) rooms.push(room)
  }
  if (rooms.length < def.rooms[0]) return { ...buildFallback(floorIndex), ok: false }
  rooms.forEach((r, i) => (r.id = i))

  let edges = mst(rooms)
  if (mutator !== "narrow" && rooms.length >= 4) {
    const extra: { d: number; e: [number, number] }[] = []
    const has = new Set(edges.map(([a, b]) => `${Math.min(a, b)}-${Math.max(a, b)}`))
    for (let i = 0; i < rooms.length; i++) {
      for (let j = i + 1; j < rooms.length; j++) {
        const k = `${i}-${j}`
        if (has.has(k)) continue
        extra.push({ d: manhattan(rooms[i]!, rooms[j]!), e: [i, j] })
      }
    }
    extra.sort((a, b) => a.d - b.d)
    const n = Math.max(1, Math.floor(extra.length * 0.15))
    for (let i = 0; i < n && i < extra.length; i++) edges.push(extra[i]!.e)
  }

  const startId = rooms.findIndex((r) => r.kind === "start")
  const bossId = rooms.findIndex((r) => r.kind === "boss")
  const gd = graphDist(rooms.length, edges, startId, bossId)
  if (!def.boss && gd < 3) return { ...buildFallback(floorIndex), ok: false }
  if (def.boss && gd < 2) return { ...buildFallback(floorIndex), ok: false }

  for (const r of rooms) carveRoom(tiles, w, r)
  for (const [a, b] of edges) {
    const ca = centerOf(rooms[a]!)
    const cb = centerOf(rooms[b]!)
    carveL(tiles, w, h, ca.tx, ca.tz, cb.tx, cb.tz)
  }

  const deg = degree(rooms.length, edges)
  let elite = -1
  let treasure = -1
  let shrine = -1
  let bestLeaf = -1
  for (let i = 0; i < rooms.length; i++) {
    if (i === startId || i === bossId) continue
    if (deg[i] === 1 && (bestLeaf === -1 || rooms[i]!.w * rooms[i]!.h < rooms[bestLeaf]!.w * rooms[bestLeaf]!.h))
      bestLeaf = i
  }
  if (rooms.length >= 5) {
    let best = 1e9
    const pathRooms = new Set<number>()
    // rooms near mid graph distance become elite
    for (let i = 0; i < rooms.length; i++) {
      if (i === startId || i === bossId) continue
      const d0 = graphDist(rooms.length, edges, startId, i)
      const score = Math.abs(d0 - gd / 2)
      if (score < best) {
        best = score
        elite = i
      }
    }
  }
  if (bestLeaf >= 0 && bestLeaf !== elite) treasure = bestLeaf
  else {
    for (let i = 0; i < rooms.length; i++) {
      if (i !== startId && i !== bossId && i !== elite) {
        treasure = i
        break
      }
    }
  }
  if (rng.chance(0.65)) {
    for (let i = 0; i < rooms.length; i++) {
      if (i !== startId && i !== bossId && i !== elite && i !== treasure && deg[i] === 1) {
        shrine = i
        break
      }
    }
    if (shrine < 0) {
      for (let i = 0; i < rooms.length; i++) {
        if (i !== startId && i !== bossId && i !== elite && i !== treasure) {
          shrine = i
          break
        }
      }
    }
  }
  if (elite >= 0) rooms[elite]!.kind = "elite"
  if (treasure >= 0) rooms[treasure]!.kind = "treasure"
  if (shrine >= 0) rooms[shrine]!.kind = "shrine"

  const start = centerOf(rooms[startId]!)
  const boss = centerOf(rooms[bossId]!)
  const stairs = { tx: start.tx, tz: Math.min(MAP - 2, start.tz + 1) }

  let cracked: { tx: number; tz: number } | null = null
  let secret: { tx: number; tz: number } | null = null
  if (treasure >= 0 && rng.chance(0.1)) {
    const tr = rooms[treasure]!
    const tx = tr.x + tr.w
    const tz = tr.z + Math.floor(tr.h / 2)
    if (tx < MAP - 4) {
      cracked = { tx, tz }
      secret = { tx: tx + 2, tz }
      tiles[idx(w, tx, tz)] = 3
      for (let dz = -1; dz <= 1; dz++) {
        for (let dx = 1; dx <= 3; dx++) {
          const sx = tx + dx
          const sz = tz + dz
          if (sx > 0 && sz > 0 && sx < w - 1 && sz < h - 1 && !(dx === 0)) {
            if (tiles[idx(w, sx, sz)] === 0) tiles[idx(w, sx, sz)] = 1
          }
        }
      }
      tiles[idx(w, tx, tz)] = 3
    }
  }

  const spawns: Spawn[] = []
  const traps: { tx: number; tz: number }[] = []
  let count = 0
  const push = (s: Spawn) => {
    if (count >= 36 && s.rank === "normal") return
    spawns.push(s)
    count++
  }
  for (const room of rooms) {
    const c = centerOf(room)
    if (room.kind === "combat") {
      const n = rng.int(3, mutator === "blood_moon" ? 6 : 5)
      for (let i = 0; i < n; i++) {
        const tx = rng.int(room.x + 1, room.x + room.w - 2)
        const tz = rng.int(room.z + 1, room.z + room.h - 2)
        push({
          stableId: `${floorIndex}:${room.id}:${i}`,
          enemyId: rng.pick(def.foes),
          rank: "normal",
          tx,
          tz,
          affix: null,
        })
      }
    } else if (room.kind === "elite") {
      push({
        stableId: `${floorIndex}:${room.id}:g`,
        enemyId: def.boss ? "grave_brute" : rng.pick(def.foes),
        rank: "elite",
        tx: c.tx,
        tz: c.tz,
        affix: rng.pick(ELITES),
      })
      for (let i = 0; i < 2; i++) {
        push({
          stableId: `${floorIndex}:${room.id}:e${i}`,
          enemyId: rng.pick(def.foes),
          rank: "normal",
          tx: c.tx + i - 1,
          tz: c.tz + 1,
          affix: null,
        })
      }
    } else if (room.kind === "boss") {
      push({
        stableId: `${floorIndex}:${room.id}:boss`,
        enemyId: def.guardian??(def.boss ? "mournful_sacristan" : floorIndex === 2 ? "crypt_bat" : floorIndex === 3 ? "ash_cultist" : "bone_thrall"),
        rank: def.boss ? "boss" : "guardian",
        tx: c.tx,
        tz: c.tz,
        affix: def.boss ? null : rng.pick(ELITES),
      })
    }
  }
  // floors 1-3: if no guardian (elite room missing), promote boss-room spawn
  if (!def.boss && !spawns.some((s) => s.rank === "guardian" || s.rank === "boss")) {
    const c = centerOf(rooms[bossId]!)
    push({
      stableId: `${floorIndex}:guard`,
      enemyId: rng.pick(def.foes),
      rank: "guardian",
      tx: c.tx,
      tz: c.tz,
      affix: "brutal",
    })
  }

  if (def.trap > 0) {
    for (let z = 1; z < h - 1; z++) {
      for (let x = 1; x < w - 1; x++) {
        if (tiles[idx(w, x, z)] !== 1) continue
        const inRoom = rooms.some((r) => x >= r.x && x < r.x + r.w && z >= r.z && z < r.z + r.h)
        if (inRoom) continue
        if (Math.abs(x - start.tx) + Math.abs(z - start.tz) < 4) continue
        if (rng.chance(def.trap)) traps.push({ tx: x, tz: z })
      }
    }
  }

  const reach = reachableCount(tiles, w, h, start)
  if (reach.n !== reach.floors) return { ...buildFallback(floorIndex), ok: false }
  if (tiles[idx(w, boss.tx, boss.tz)] !== 1) return { ...buildFallback(floorIndex), ok: false }

  // keep spawns on floor and not next to start
  const clean = spawns.filter((s) => {
    if (tiles[idx(w, s.tx, s.tz)] !== 1) return false
    if (Math.abs(s.tx - start.tx) <= 1 && Math.abs(s.tz - start.tz) <= 1) return false
    return true
  })

  return {
    ok: true,
    fallback: false,
    width: w,
    height: h,
    tiles,
    rooms,
    start,
    boss,
    stairs,
    shrine:
      shrine >= 0
        ? { ...centerOf(rooms[shrine]!), id: rng.pick(SHRINE_IDS) }
        : null,
    cracked,
    secret,
    spawns: clean,
    traps: traps.slice(0, 28),
    edges,
  }
}

export function generateValidated(floorIndex: number, runSeed: number, mutator: string | null): FloorPlan {
  for (let attempt = 0; attempt < 12; attempt++) {
    const plan = generateFloor(floorIndex, runSeed, attempt, mutator)
    if (plan.ok && !plan.fallback) return plan
  }
  const fb = buildFallback(floorIndex)
  fb.ok = true
  return fb
}

export function tileWorld(tx: number, tz: number) {
  return { x: (tx + 0.5) * TILE, z: (tz + 0.5) * TILE }
}
