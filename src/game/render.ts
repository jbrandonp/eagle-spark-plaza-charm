import { TILE } from "./data"
import { paletteFor, DAMAGE_RGB } from "./art"
import { ENEMIES, MUTATORS, RARITY_COLOR } from "./data"
import { derive, itemName, worldToScreen, type Actor, type World } from "./world"

const TYPES = ["physical", "fire", "cold", "poison", "shadow"] as const

function hash(n: number) {
  const x = Math.sin(n * 127.1) * 43758.5453
  return x - Math.floor(x)
}

function corners(w: World, tx: number, tz: number) {
  const x0 = tx * TILE
  const z0 = tz * TILE
  return [
    worldToScreen(w, x0, z0),
    worldToScreen(w, x0 + TILE, z0),
    worldToScreen(w, x0 + TILE, z0 + TILE),
    worldToScreen(w, x0, z0 + TILE),
  ]
}

function poly(ctx: CanvasRenderingContext2D, pts: { x: number; y: number }[]) {
  ctx.beginPath()
  ctx.moveTo(pts[0]!.x, pts[0]!.y)
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i]!.x, pts[i]!.y)
  ctx.closePath()
}

function ellipse(w: World, x: number, z: number, r: number) {
  const c = worldToScreen(w, x, z)
  const k = w.zoom * Math.SQRT2
  return { x: c.x, y: c.y, rx: r * 26 * k, ry: r * 13 * k }
}

export function renderWorld(ctx: CanvasRenderingContext2D, w: World) {
  const W = w.viewW
  const H = w.viewH
  const visible = (x: number,z: number) => w.town || !!w.revealed[Math.floor(z/TILE)*w.mapW+Math.floor(x/TILE)]
  ctx.clearRect(0, 0, W, H)
  const palette=paletteFor(w.floorIndex)
  const sky = ctx.createLinearGradient(0, 0, 0, H)
  if (w.town) {
    sky.addColorStop(0, "#1a2230")
    sky.addColorStop(1, "#0e0c10")
  } else if (w.mutator === "mourning") {
    sky.addColorStop(0, "#100e12")
    sky.addColorStop(1, "#07060a")
  } else {
    sky.addColorStop(0, palette.sky)
    sky.addColorStop(1, "#0c0a0d")
  }
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, W, H)

  const shake = !w.reduceMotion && w.shake > 0 ? Math.sin(w.time * 80) * 2.2 : 0
  ctx.save()
  ctx.translate(shake, shake * 0.4)

  const list: { tx: number; tz: number; t: number }[] = []
  const margin = 80
  for (let tz = 0; tz < w.mapH; tz++) {
    for (let tx = 0; tx < w.mapW; tx++) {
      const t = w.tiles[tz * w.mapW + tx] ?? 0
      if (t === 0) continue
      const rev = w.revealed[tz * w.mapW + tx]
      if (!w.town && !rev) continue
      const c = worldToScreen(w, (tx + 0.5) * TILE, (tz + 0.5) * TILE)
      if (c.x < -margin || c.y < -margin || c.x > W + margin || c.y > H + margin) continue
      list.push({ tx, tz, t })
    }
  }
  list.sort((a, b) => a.tx + a.tz - (b.tx + b.tz))

  for (const cell of list) {
    const pts = corners(w, cell.tx, cell.tz)
    const n = hash(cell.tx * 19 + cell.tz * 7 + w.seed)
    const floor = palette.floor[n>0.85?2:n>0.4?0:1]
    const wall = palette.wall
    const south = w.tiles[cell.tz * w.mapW + cell.tx + 1] !== 1 && cell.tx + 1 < w.mapW
    const east = w.tiles[(cell.tz + 1) * w.mapW + cell.tx] !== 1 && cell.tz + 1 < w.mapH
    const drop = 22 * w.zoom
    if (south) {
      ctx.fillStyle = "#120f0e"
      poly(ctx, [pts[1]!, pts[2]!, { x: pts[2]!.x, y: pts[2]!.y + drop }, { x: pts[1]!.x, y: pts[1]!.y + drop }])
      ctx.fill()
    }
    if (east) {
      ctx.fillStyle = wall
      poly(ctx, [pts[2]!, pts[3]!, { x: pts[3]!.x, y: pts[3]!.y + drop }, { x: pts[2]!.x, y: pts[2]!.y + drop * 0.92 }])
      ctx.fill()
    }
    ctx.fillStyle = cell.t === 3 ? "#5a3a32" : floor
    poly(ctx, pts)
    ctx.fill()
    ctx.strokeStyle = "rgba(0,0,0,0.35)"
    ctx.lineWidth = 1
    ctx.stroke()
    if(cell.t===1) {
      const p=pts[0]!,q=pts[1]!,v=pts[3]!
      ctx.save();poly(ctx,pts);ctx.clip();ctx.globalAlpha=0.25
      ctx.strokeStyle=palette.trim;ctx.lineWidth=0.65
      for(let j=1;j<=2;j++){const f=j/3;ctx.beginPath();ctx.moveTo(p.x+(q.x-p.x)*f,p.y+(q.y-p.y)*f);ctx.lineTo(v.x+(q.x-p.x)*f,v.y+(q.y-p.y)*f);ctx.stroke()}
      if(n>0.88){ctx.strokeStyle=palette.accent;ctx.beginPath();ctx.moveTo((p.x+q.x)/2,(p.y+q.y)/2);ctx.lineTo((pts[2]!.x+v.x)/2,(pts[2]!.y+v.y)/2);ctx.stroke()}
      ctx.restore()
    }
    if (n > 0.97 && cell.t === 1) {
      ctx.fillStyle = "rgba(143,45,45,0.35)"
      ctx.beginPath()
      ctx.ellipse(pts[0]!.x * 0.2 + pts[2]!.x * 0.8, pts[0]!.y * 0.2 + pts[2]!.y * 0.8, 7 * w.zoom, 3 * w.zoom, 0.4, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  for (const trap of w.traps) {
    const c = worldToScreen(w, (trap.tx + 0.5) * TILE, (trap.tz + 0.5) * TILE)
    if(!visible((trap.tx+0.5)*TILE,(trap.tz+0.5)*TILE))continue
    const hot = trap.t > 0
    ctx.fillStyle = hot ? "rgba(196,75,60,0.85)" : "rgba(90,40,36,0.7)"
    ctx.beginPath()
    ctx.ellipse(c.x, c.y, 16 * w.zoom, 8 * w.zoom, 0, 0, Math.PI * 2)
    ctx.fill()
  }

  for (const pk of w.packets) {
    const e = ellipse(w, pk.x, pk.z, pk.shape === "line" ? 0.35 : pk.radius)
    const u = Math.min(1,pk.t / Math.max(0.05, pk.delay))
    ctx.save()
    ctx.translate(e.x, e.y)
    if (pk.shape === "line") {
      const end = worldToScreen(w, pk.x + pk.dirx * pk.length, pk.z + pk.dirz * pk.length)
      ctx.restore()
      ctx.strokeStyle = pk.launchProjectile ? `rgba(224,122,61,${0.35 + u * 0.5})` : `rgba(205,95,84,${0.35 + u * 0.5})`
      ctx.lineWidth = Math.max(3,pk.width*14)*w.zoom + (w.thick?3:0)
      if (pk.launchProjectile) ctx.setLineDash([6,5])
      ctx.beginPath()
      ctx.moveTo(worldToScreen(w, pk.x, pk.z).x, worldToScreen(w, pk.x, pk.z).y)
      ctx.lineTo(end.x, end.y)
      ctx.stroke()
      ctx.setLineDash([])
      continue
    }
    ctx.fillStyle = `rgba(${DAMAGE_RGB[pk.type]},${0.18 + u * 0.28})`
    ctx.beginPath()
    ctx.ellipse(0, 0, e.rx, e.ry, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = `rgba(239,230,214,${0.25 + u * 0.45})`
    ctx.lineWidth = w.thick ? 3 : 1.5
    ctx.stroke()
    // Countdown ring conveys timing independently of color.
    ctx.beginPath();ctx.ellipse(0,0,e.rx,e.ry,0,-Math.PI/2,-Math.PI/2+2*Math.PI*u);ctx.strokeStyle="#fff4dd";ctx.lineWidth=w.thick?4:2;ctx.stroke()
    ctx.restore()
  }

  for (const z of w.zones) {
    const e = ellipse(w, z.x, z.z, z.r)
    ctx.fillStyle = `rgba(${DAMAGE_RGB[z.type]},0.22)`
    ctx.beginPath()
    ctx.ellipse(e.x, e.y, e.rx, e.ry, 0, 0, Math.PI * 2)
    ctx.fill()
  }

  const drawables: { y: number; draw: () => void }[] = []
  for(const l of w.loreNodes){if(w.loreSeen.includes(l.id)||!visible(l.x,l.z))continue;const p=worldToScreen(w,l.x,l.z);drawables.push({y:p.y,draw:()=>mark(ctx,p.x,p.y,"Inscription","#bcb9c9")})}
  for (const c of w.chests) {
    if (!visible(c.x,c.z)) continue
    const p = worldToScreen(w, c.x, c.z)
    drawables.push({
      y: p.y,
      draw: () => {
        ctx.fillStyle = c.opened ? "#3a3228" : "#6a4424"
        ctx.fillRect(p.x - 10, p.y - 16, 20, 14)
        ctx.fillStyle = c.kind === "boss" ? "#ff7a18" : "#d4a017"
        ctx.fillRect(p.x - 11, p.y - 18, 22, 4)
      },
    })
  }
  if (w.shrine && !w.shrine.used && visible(w.shrine.x,w.shrine.z)) {
    const p = worldToScreen(w, w.shrine.x, w.shrine.z)
    drawables.push({
      y: p.y,
      draw: () => {
        ctx.strokeStyle = "#d4a017"
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.moveTo(p.x, p.y - 22)
        ctx.lineTo(p.x - 8, p.y)
        ctx.lineTo(p.x + 8, p.y)
        ctx.closePath()
        ctx.stroke()
      },
    })
  }
  for (const d of w.drops) {
    if (!visible(d.x,d.z)) continue
    const p = worldToScreen(w, d.x, d.z)
    drawables.push({
      y: p.y,
      draw: () => {
        const color=d.item?RARITY_COLOR[d.item.rarity]!:"#d4a017"
        if(d.item && ["rare","epic","legendary"].includes(d.item.rarity)) {const glow=ctx.createLinearGradient(p.x,p.y-48,p.x,p.y);glow.addColorStop(0,"transparent");glow.addColorStop(1,color+"99");ctx.fillStyle=glow;ctx.fillRect(p.x-2,p.y-48,4,42)}
        ctx.fillStyle = color
        ctx.beginPath()
        ctx.arc(p.x, p.y - 6, d.gold ? 4 : 5, 0, Math.PI * 2)
        ctx.fill()
      },
    })
  }
  if (w.town) {
    const folks: [number, number, string, string][] = [
      [w.sexton.x, w.sexton.z, "#8a7a62", "Sexton"],
      [w.well.x, w.well.z, "#2f4a55", "Puits"],
      [w.townStash.x, w.townStash.z, "#6a4424", "Coffre"],
      [w.townGate.x, w.townGate.z, "#8f2d2d", "Trappe"],
    ]
    for (const [x, z, color, label] of folks) {
      const p = worldToScreen(w, x, z)
      drawables.push({
        y: p.y,
        draw: () => {
          drawFigure(ctx, p.x, p.y, color, 0, w.zoom, label === "Sexton" ? "sexton" : label === "Puits" ? "well" : label === "Trappe" ? "gate" : "prop", w.time)
          ctx.fillStyle = "#efe6d6"
          ctx.font = "12px Outfit, sans-serif"
          ctx.textAlign = "center"
          ctx.fillText(label, p.x, p.y - 36)
        },
      })
    }
  } else if (w.objectiveDead) {
    const s = worldToScreen(w, w.stairs.x, w.stairs.z)
    const g = worldToScreen(w, w.gate.x, w.gate.z)
    drawables.push({
      y: s.y,
      draw: () => mark(ctx, s.x, s.y, w.floorIndex===(w.challengeTier>0?8:w.campaignLength)?"Fin de la descente":"Plus bas", "#d4a017"),
    })
    drawables.push({
      y: g.y,
      draw: () => mark(ctx, g.x, g.y, "Remonter", "#9a9086"),
    })
  }

  for (const a of w.actors) {
    if (a.dead || !visible(a.x,a.z)) continue
    const p = worldToScreen(w, a.x, a.z)
    drawables.push({ y: p.y, draw: () => drawActor(ctx, w, a, p.x, p.y) })
  }
  if (w.mode !== "title") {
    const p = worldToScreen(w, w.player.x, w.player.z)
    drawables.push({
      y: p.y + 1,
      draw: () => drawPlayer(ctx, w, p.x, p.y),
    })
  }
  for (const pr of w.projs) {
    const p = worldToScreen(w, pr.x, pr.z)
    drawables.push({
      y: p.y,
      draw: () => {
        ctx.fillStyle = pr.friendly ? "#e07a3d" : "#c44b3c"
        ctx.beginPath()
        ctx.arc(p.x, p.y, 4 * w.zoom, 0, Math.PI * 2)
        ctx.fill()
      },
    })
  }
  drawables.sort((a, b) => a.y - b.y)
  for (const d of drawables) d.draw()

  for (const m of w.motes) {
    const p = worldToScreen(w, m.x, m.z)
    ctx.globalAlpha = Math.max(0, m.t * 2)
    ctx.fillStyle = m.color
    ctx.fillRect(p.x, p.y, 3, 3)
    ctx.globalAlpha = 1
  }
  for (const t of w.texts) {
    const p = worldToScreen(w, t.x, t.z - (0.8 - t.t) * 0.8)
    ctx.globalAlpha = Math.min(1, t.t * 2)
    ctx.fillStyle = t.color
    ctx.font = "600 15px Outfit, sans-serif"
    ctx.textAlign = "center"
    ctx.fillText(t.text, p.x, p.y)
    ctx.globalAlpha = 1
  }

  ctx.restore()
  const vig = ctx.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.72)
  vig.addColorStop(0, "rgba(0,0,0,0)")
  vig.addColorStop(1, w.mutator === "mourning" ? "rgba(0,0,0,0.72)" : "rgba(0,0,0,0.45)")
  ctx.fillStyle = vig
  ctx.fillRect(0, 0, W, H)

  drawMinimap(ctx, w)
  void TYPES
  void ENEMIES
  void itemName
  void MUTATORS
}

function mark(ctx: CanvasRenderingContext2D, x: number, y: number, label: string, color: string) {
  ctx.strokeStyle = color
  ctx.lineWidth = 2
  ctx.strokeRect(x - 8, y - 18, 16, 12)
  ctx.fillStyle = color
  ctx.font = "12px Outfit, sans-serif"
  ctx.textAlign = "center"
  ctx.fillText(label, x, y - 22)
}

function drawPlayer(ctx: CanvasRenderingContext2D, w: World, x: number, y: number) {
  const color = w.classId==="vigile"?"#455b73":w.classId === "ashen" ? "#8c3a2f" : w.classId === "lector" ? "#3a6f8c" : "#3f6b45"
  const bob = Math.sin(w.time * 6) * (w.player.speed > 0.4 ? 2.2 : 0.6)
  const lunge = w.player.lunge * 6
  const fx = -Math.sin(w.player.facing)
  const fz = -Math.cos(w.player.facing)
  const s = worldToScreen(w, w.player.x + fx * 0.2, w.player.z + fz * 0.2)
  const ox = (s.x - x) * lunge * 0.15
  const oy = (s.y - y) * lunge * 0.15
  if (w.player.stealth > 0) ctx.globalAlpha = 0.45
  if (w.player.iframes > 0) ctx.globalAlpha = 0.65
  drawFigure(ctx, x + ox, y + oy + bob, color, w.player.hurt > 0 ? 1 : 0, w.zoom, w.classId, w.time)
  ctx.globalAlpha = 1
  const d = derive(w)
  bar(ctx, x, y - 34, w.player.hp, d.maxHp, "#8f2d2d")
  void d.armor
}

function drawActor(ctx: CanvasRenderingContext2D, w: World, a: Actor, x: number, y: number) {
  const bob = Math.sin(w.time * 5 + a.x) * 1.5
  drawFigure(ctx, x, y + bob, a.color, a.hurt > 0 ? 1 : 0, w.zoom, a.enemyId, w.time, a.rank === "boss" ? 1.35 : a.rank === "guardian" ? 1.15 : 1)
  const ratio = a.hp / a.maxHp
  bar(ctx, x, y - (a.rank === "boss" ? 48 : 32), ratio, 1, a.rank === "boss" ? "#ff7a18" : "#8f2d2d")
  if(a.rank!=="normal"){ctx.strokeStyle=a.rank==="boss"?"#ff7a18":"#d4b674";ctx.lineWidth=1.5;ctx.beginPath();ctx.ellipse(x,y+3,12*w.zoom,5*w.zoom,0,0,Math.PI*2);ctx.stroke()}
  if (a.affix) {
    ctx.fillStyle = "#d4a017"
    ctx.font = "11px Outfit, sans-serif"
    ctx.textAlign = "center"
    ctx.fillText(a.rank==="guardian"?a.name:a.name.split(" ")[0] ?? "", x, y - 40)
  }
}

function bar(ctx: CanvasRenderingContext2D, x: number, y: number, value: number, max: number, color: string) {
  const w = 28
  const r = Math.max(0, Math.min(1, max === 1 ? value : value / max))
  ctx.fillStyle = "rgba(0,0,0,0.55)"
  ctx.fillRect(x - w / 2, y, w, 4)
  ctx.fillStyle = color
  ctx.fillRect(x - w / 2, y, w * r, 4)
}

function drawFigure(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  color: string,
  flash: number,
  zoom: number,
  kind: string,
  time: number,
  scale = 1,
) {
  const s = (zoom || 1) * scale
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(s, s)
  ctx.fillStyle = "rgba(0,0,0,0.35)"
  ctx.beginPath()
  ctx.ellipse(0, 2, 10, 4, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = flash ? "#fff6ea" : color
  if (kind === "crypt_bat") {
    ctx.beginPath()
    ctx.ellipse(0, -10, 7, 5, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.beginPath()
    ctx.moveTo(-6, -10)
    ctx.quadraticCurveTo(-16, -18 + Math.sin(time * 14) * 3, -4, -6)
    ctx.fill()
    ctx.beginPath()
    ctx.moveTo(6, -10)
    ctx.quadraticCurveTo(16, -18 + Math.sin(time * 14) * 3, 4, -6)
    ctx.fill()
  } else if (kind === "mournful_sacristan") {
    ctx.fillRect(-8, -36, 16, 28)
    ctx.beginPath()
    ctx.arc(0, -40, 8, Math.PI, 0)
    ctx.fill()
    ctx.fillStyle = flash ? "#fff" : "#1a120c"
    ctx.beginPath()
    ctx.arc(0, -30, 6, 0, Math.PI * 2)
    ctx.fill()
  } else if (kind === "grave_brute") {
    ctx.fillRect(-11, -28, 22, 24)
    ctx.fillRect(-4, -36, 8, 10)
  } else if (kind === "ash_cultist" || kind === "lector") {
    ctx.beginPath()
    ctx.moveTo(0, -34)
    ctx.lineTo(-9, -6)
    ctx.lineTo(9, -6)
    ctx.fill()
    ctx.fillStyle = flash ? "#fff" : "#e07a3d"
    ctx.fillRect(8, -16, 3, 8)
  } else if (kind === "sexton") {
    ctx.fillRect(-5, -26, 10, 20)
    ctx.beginPath()
    ctx.arc(0, -30, 5, 0, Math.PI * 2)
    ctx.fill()
  } else if(kind==="ashen"){ctx.fillRect(-8,-27,16,20);ctx.fillStyle=flash?"#fff":"#82786b";ctx.fillRect(-12,-27,7,9);ctx.fillRect(5,-27,7,9);ctx.fillRect(-5,-36,10,10);ctx.fillStyle="#211b1b";ctx.fillRect(-3,-32,6,2);ctx.fillRect(9,-17,3,15);ctx.fillStyle="#a49b88";ctx.fillRect(8,-21,12,8)
  } else if(kind==="nightwire"){ctx.beginPath();ctx.moveTo(0,-36);ctx.lineTo(-8,-24);ctx.lineTo(-10,-5);ctx.lineTo(10,-5);ctx.lineTo(8,-24);ctx.closePath();ctx.fill();ctx.fillStyle="#29252a";ctx.fillRect(-4,-29,8,7);ctx.fillStyle="#c7d0cd";ctx.fillRect(-13,-12,8,2);ctx.fillRect(6,-16,8,2)
  } else if(kind==="bone_thrall"){ctx.fillRect(-3,-27,6,19);ctx.fillRect(-6,-34,12,10);ctx.fillStyle="#322d2b";ctx.fillRect(-4,-31,3,3);ctx.fillRect(1,-31,3,3);ctx.fillRect(-5,-23,10,2);ctx.fillRect(-5,-19,10,2);ctx.fillStyle=color;ctx.fillRect(-7,-12,3,12);ctx.fillRect(4,-12,3,12)
  } else if(kind==="well"){ctx.fillStyle="#68717a";ctx.beginPath();ctx.ellipse(0,-5,13,7,0,0,Math.PI*2);ctx.fill();ctx.fillStyle="#182c35";ctx.beginPath();ctx.ellipse(0,-5,9,4,0,0,Math.PI*2);ctx.fill()
  } else if(kind==="gate"){ctx.fillStyle="#5c5144";ctx.fillRect(-13,-14,26,15);ctx.strokeStyle="#b7a283";for(let i=-9;i<=9;i+=6){ctx.beginPath();ctx.moveTo(i,-14);ctx.lineTo(i,1);ctx.stroke()}
  } else if (kind === "prop") {
    ctx.fillRect(-6, -16, 12, 12)
  } else {
    ctx.fillRect(-6, -26, 12, 20)
    ctx.beginPath()
    ctx.arc(0, -30, 5.5, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = flash ? "#fff" : "#1a120c"
    ctx.fillRect(6, -18, 10, 3)
  }
  ctx.restore()
}

function drawMinimap(ctx: CanvasRenderingContext2D, w: World) {
  if (w.town || w.mapW === 0) return
  const size = Math.min(132, Math.floor(w.viewW * 0.22))
  const ox = w.viewW - size - 12
  const oy = 56
  ctx.fillStyle = "rgba(14,12,16,0.72)"
  ctx.fillRect(ox - 4, oy - 4, size + 8, size + 8)
  const cw = size / w.mapW
  const ch = size / w.mapH
  for (let z = 0; z < w.mapH; z++) {
    for (let x = 0; x < w.mapW; x++) {
      if (!w.revealed[z * w.mapW + x]) continue
      const t = w.tiles[z * w.mapW + x]
      ctx.fillStyle = t === 1 ? "#4a4038" : t === 3 ? "#8f2d2d" : "#1a1614"
      ctx.fillRect(ox + x * cw, oy + z * ch, cw + 0.2, ch + 0.2)
    }
  }
  for(const [point,color] of [[w.gate,"#9a9086"],[w.stairs,w.objectiveDead?"#d4a017":"#8f2d2d"]] as const){const x=Math.floor(point.x/TILE),z=Math.floor(point.z/TILE);if(w.revealed[z*w.mapW+x]){ctx.fillStyle=color;ctx.fillRect(ox+x*cw-1,oy+z*ch-1,Math.max(3,cw+1),Math.max(3,ch+1))}}
  const pt = { x: Math.floor(w.player.x / TILE), z: Math.floor(w.player.z / TILE) }
  ctx.fillStyle = "#efe6d6"
  ctx.fillRect(ox + pt.x * cw, oy + pt.z * ch, Math.max(2, cw), Math.max(2, ch))
}
