import {exportCheckpoint,importCheckpoint} from "@/game/portable"
import {NATIVE_CRAFT} from "@/game/muse-content"
import {atForge,SETS,CONTRACTS,chooseContract,claimContract,contractProgress,chooseSpecialization,salvage,forge,inscribe,type ContractId,type SigilId} from "@/game/rpg"
import { useEffect, useRef, useState } from "react"
import { audioFrame, blip, resetAudioState, unlockAudio } from "@/game/audio"
import {
  AFFIX_MAP,
  BASE_MAP,
  CLASSES,
  ENEMIES,
  FLOORS,
  MUTATORS,
  RARITY_COLOR,
  RARITY_NAME,
  SHRINES,
  SKILLS,
  SKILL_MAP,
  SLOT_NAME,
  xpToNext,
} from "@/game/data"
import { describeAffix } from "@/game/loot"
import { lineOfSight,tileAt } from "@/game/path"
import { CLASS_TRAITS, FLOOR_INTENT, maxSkillRank, skillUnlockLevel } from "@/game/design"
import { decodeSave, encodeSave } from "@/game/save"
import { parseSettings, SETTINGS_KEY } from "@/game/settings"
import { LORE_MAP, FLOOR_INTROS } from "@/game/narrative"
import { renderWorld } from "@/game/render"
import {
  abandon,
  applySave,
  bossAlive,
  buyPotion,
  castSkill,
  requestSkill,
  resetSkills,
  transferGold,
  clickAt,
  createWorld,
  startChallenge,
  canStartTownChallenge,
  derive,
  descend,
  nextDescent,
  enterTown,
  equipItem,
  healTown,
  interact,
  itemName,
  pointer,
  restartFloor,
  sellItem,
  setBar,
  shrineChoice,
  spendAttr,
  spendSkill,
  stashMove,
  step,
  toSave,
  unequip,
  usePotion,
  worldToScreen,
  type Equip,
  type SaveBlob,
  type World,
} from "@/game/world"
import type { ClassId, Item } from "@/game/types"

declare global {
  interface Window {
    __controlsTest?: {
      getYaw: () => number
      getSpeed: () => number
      inspect: () => {position:number[];floor:number;overlay:string;gate:number[];gateDistance:number;stamina:number;dodge:number;primaryCooldown:number;view:number[];dest:number[]|null}
      setKeys: (codes: string[]) => void
    }
  }
}

const SAVE_KEY = "sota-save-v1"
const BACKUP_KEY = "sota-save-v1-backup"
const memorySaves = new Map<string,string>()
const volatileKeys=new Set<string>()
function getStored(key:string){if(volatileKeys.has(key))return memorySaves.get(key)??null;try{return localStorage.getItem(key)??memorySaves.get(key)??null}catch{return memorySaves.get(key)??null}}
function setStored(key:string,value:string){memorySaves.set(key,value);try{localStorage.setItem(key,value);volatileKeys.delete(key);return true}catch{volatileKeys.add(key);return false}}
function saveNotice(){return volatileKeys.has(SAVE_KEY)?"Sauvegarde de session seulement. Exporte ta partie.":"Sauvegarde écrite."}
function loadSettings(w: World) {try {Object.assign(w,parseSettings(localStorage.getItem(SETTINGS_KEY)))}catch{}}
function storeSettings(w: World) {try {localStorage.setItem(SETTINGS_KEY,JSON.stringify({thick:w.thick,useHitstop:w.useHitstop,reduceMotion:w.reduceMotion,sfx:w.sfx,music:w.music,volume:w.volume}))}catch{}}

function readSave(): SaveBlob | null {
  try {
    const raw = getStored(SAVE_KEY)
    return (raw ? decodeSave(raw) : null) ?? decodeSave(getStored(BACKUP_KEY) ?? "")
  } catch {
    return null
  }
}

function writeSave(w: World): boolean {
  if (w.mode === "dead") return false
  try {
    const encoded=encodeSave(toSave(w))
    const previous=getStored(SAVE_KEY)
    if(previous && decodeSave(previous)) setStored(BACKUP_KEY,previous)
    if(!setStored(SAVE_KEY,encoded)){w.log="Stockage indisponible : sauvegarde de session seulement. Exporte ta partie."}
    return true
  } catch {
    w.log = "Sauvegarde impossible. La partie précédente est conservée."
    return false
  }
}

export function AbyssGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const worldRef = useRef<World | null>(null)
  const [screen, setScreen] = useState<"title" | "play">("title")
  const [klass, setKlass] = useState<ClassId>("ashen")
  const [seedText, setSeedText] = useState("1")
  const [hasSave, setHasSave] = useState(false)
  const [ready,setReady]=useState(false)
  const [transferText,setTransferText]=useState("")
  const [transferNote,setTransferNote]=useState("")
  const [pendingCheckpoint,setPendingCheckpoint]=useState<SaveBlob|null>(null)
  const [, bump] = useState(0)
  const joy = useRef({ x: 0, y: 0, id: -1 })

  useEffect(() => {
    setHasSave(!!readSave())
    setReady(true)
    const qa = new URLSearchParams(window.location.search).get("qa")
    if (qa) start("ashen", 1)
    // start() sets state; intentional one-shot
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (screen !== "play") return
    const canvas = canvasRef.current
    const world = worldRef.current
    if (!canvas || !world) return
    let raf = 0
    let last = performance.now()
    let acc = 0
    let ui = 0
    let saveClock = 0
    let savedFloor = world.floorIndex
    let savedLevel = world.player.level
    let renderScale = 1, frameSamples = 0, frameTotal = 0
    const frame = (now: number) => {
      if(document.hidden){last=now;acc=0;frameSamples=0;frameTotal=0;raf=requestAnimationFrame(frame);return}
      const elapsed=Math.max(0,now-last)
      if(elapsed>0&&elapsed<200){frameSamples++;frameTotal+=elapsed}
      if(frameSamples>=90){const mean=frameTotal/frameSamples;if(mean>24)renderScale=Math.max(.6,renderScale-.1);else if(mean<19)renderScale=Math.min(1,renderScale+.05);frameSamples=0;frameTotal=0}
      const dt = Math.min(0.05, elapsed / 1000)
      last = now
      acc += dt
      world.joyX = joy.current.x
      world.joyY = joy.current.y
      while (acc >= 1 / 60) {
        step(world, 1 / 60)
        acc -= 1 / 60
      }
      saveClock += dt
      if (world.mode === "play" && (saveClock >= 20 || savedFloor !== world.floorIndex || savedLevel !== world.player.level)) {
        if (writeSave(world)) { savedFloor = world.floorIndex; savedLevel = world.player.level }
        saveClock = 0
      }
      audioFrame(world)
      const rect = canvas.getBoundingClientRect()
      const dpr = Math.min(window.matchMedia("(pointer: coarse)").matches?1.5:2, window.devicePixelRatio || 1, Math.sqrt(2500000/Math.max(1,rect.width*rect.height)))*renderScale
      const w = Math.max(1, Math.floor(rect.width * dpr))
      const h = Math.max(1, Math.floor(rect.height * dpr))
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w
        canvas.height = h
      }
      const ctx = canvas.getContext("2d")
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
        world.viewW = rect.width
        world.viewH = rect.height
        renderWorld(ctx, world)
      }
      ui += dt
      if (ui > 0.12) {
        ui = 0
        bump((n) => n + 1)
      }
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)

    const onKey = (e: KeyboardEvent, down: boolean) => {
      const t = e.target as HTMLElement | null
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA")) return
      if (down && (e.code === "Space" || e.code.startsWith("Arrow") || e.code === "KeyE" || e.code === "Tab"))
        e.preventDefault()
      if (down) {
        if (e.code === "F5" || e.code === "F9") {
          e.preventDefault()
          if (e.repeat) return
          if (e.code === "F5") {
            if (writeSave(world)) world.log = saveNotice()
          } else {
            const saved = readSave()
            if (saved) {
              Object.assign(world, applySave(saved))
              loadSettings(world)
              resetAudioState(world)
              world.log = "Sauvegarde chargée."
            } else world.log = "Sauvegarde illisible ou absente."
          }
          bump(n => n + 1)
          return
        }
        world.keys.add(e.code)
        if(e.repeat)return
        world.edge.add(e.code)
        if (e.code === "KeyI" || e.code === "Tab") world.overlay = world.overlay === "inv" ? "none" : "inv"
        if (e.code === "KeyC") world.overlay = world.overlay === "char" ? "none" : "char"
        if (e.code === "KeyM") world.overlay = world.overlay === "map" ? "none" : "map"
        if (e.code === "Escape") world.overlay = world.overlay === "pause" ? "none" : "pause"
        if (e.code === "KeyF" && world.overlay !== "none" && world.overlay !== "pause") {
          /* interact only in play */
        }
      } else world.keys.delete(e.code)
      bump((n) => n + 1)
    }
    const down = (e: KeyboardEvent) => onKey(e, true)
    const up = (e: KeyboardEvent) => onKey(e, false)
    window.addEventListener("keydown", down)
    window.addEventListener("keyup", up)
    const clear = () => {world.keys.clear();world.edge.clear();world.click=null;world.skillBuffer=null;world.dodgeBuffer=0;joy.current={x:0,y:0,id:-1}; if(world.mode==="play"&&world.overlay==="none")world.overlay="pause"}
    window.addEventListener("blur", clear)
    const hide=()=>{if(document.hidden){clear();writeSave(world)}}
    const pagehide=()=>{clear();writeSave(world)}
    document.addEventListener("visibilitychange",hide)
    window.addEventListener("pagehide",pagehide)

    window.__controlsTest = {
      getYaw: () => world.player.facing,
      getSpeed: () => world.player.speed,
      inspect:()=>{const gate=worldToScreen(world,world.townGate.x,world.townGate.z);return {position:[world.player.x,world.player.z],floor:world.floorIndex,overlay:world.overlay,gate:[gate.x,gate.y],gateDistance:Math.hypot(world.player.x-world.townGate.x,world.player.z-world.townGate.z),stamina:world.player.stamina,dodge:world.player.dodgeT,primaryCooldown:world.player.cds[world.player.bar.primary]??0,view:[world.viewW,world.viewH],dest:world.dest?[world.dest.x,world.dest.z]:null}},
      setKeys: (codes: string[]) => {
        world.qa = new Set(codes)
      },
    }

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener("keydown", down)
      window.removeEventListener("keyup", up)
      window.removeEventListener("blur", clear)
      document.removeEventListener("visibilitychange",hide)
      window.removeEventListener("pagehide",pagehide)
      delete window.__controlsTest
    }
  }, [screen])

  function start(classId: ClassId, seed: number, saved?: SaveBlob) {
    unlockAudio()
    const world = saved ? applySave(saved) : createWorld(classId, seed,true)
    loadSettings(world)
    if(world.sfx)blip(180,0.12,0.05,"triangle")
    worldRef.current = world
    setScreen("play")
  }

  function begin() {
    const n = Number(seedText)
    const seed = Number.isSafeInteger(n) && n > 0 ? n : 1
    start(klass, seed)
  }

  const world = worldRef.current
  const d = world ? derive(world) : null

  return (
    <main data-game-ready={ready?"true":"false"} className="sota-root relative h-dvh w-full overflow-hidden bg-bg text-fg">
      <canvas
        ref={canvasRef}
        className="absolute inset-0 h-full w-full touch-none" aria-label="Vue du donjon de Veyre"
        onContextMenu={(e) => e.preventDefault()}
        onPointerDown={(e) => {
          const w = worldRef.current
          const c = canvasRef.current
          if (!w || !c || w.overlay !== "none") return
          unlockAudio()
          const rect = c.getBoundingClientRect()
          pointer(w, e.clientX - rect.left, e.clientY - rect.top, rect.width, rect.height)
          clickAt(w, e.button)
        }}
        onPointerMove={(e) => {
          if(e.pointerType==="touch")return
          const w = worldRef.current
          const c = canvasRef.current
          if (!w || !c) return
          const rect = c.getBoundingClientRect()
          pointer(w, e.clientX - rect.left, e.clientY - rect.top, rect.width, rect.height)
        }}
        onWheel={(e) => {
          const w = worldRef.current
          if (!w) return
          w.zoom = Math.max(0.75, Math.min(1.45, w.zoom + (e.deltaY > 0 ? -0.06 : 0.06)))
        }}
      />

      {screen === "title" && (
        <section className="sota-title absolute inset-0 flex flex-col overflow-y-auto bg-bg">
          <div className="sota-title-content mx-auto flex w-full max-w-3xl flex-1 flex-col justify-start gap-4 px-5 py-5 sm:justify-end sm:gap-6 sm:pb-8">
            <p className="font-display text-gold text-lg tracking-wide">Descente de Veyre</p>
            <h1 className="font-display text-5xl leading-none sm:text-7xl">Ombres de l’Abîme</h1>
            <p className="max-w-xl text-muted">
              Dix étages sous le cimetière. Les coups se lisent au sol. Le butin change la main. La graine se partage.
            </p>
            <div className="sota-class-grid grid gap-3 sm:grid-cols-2">
              {(Object.keys(CLASSES) as ClassId[]).map((id) => {
                const c = CLASSES[id]
                const on = klass === id
                return (
                  <button
                    key={id}
                    aria-pressed={on} className={`btn text-left ${on ? "btn-blood" : ""}`}
                    disabled={!ready}
                    onClick={() => setKlass(id)}
                  >
                    <span className="font-display block text-2xl">{c.name}</span>
                    <span className="mt-1 block text-sm opacity-80">{c.blurb}</span>
                    <span className="mt-2 block text-xs text-gold">{CLASS_TRAITS[id].name} — {CLASS_TRAITS[id].description}</span>
                  </button>
                )
              })}
            </div>
            <label className="flex items-center gap-3 text-muted">
              Graine
              <input
                aria-label="Graine de l’expédition"
                className="btn w-28 bg-surface"
                value={seedText}
                inputMode="numeric"
                onChange={(e) => setSeedText(e.target.value)}
              />
              <button className="btn" onClick={() => setSeedText(String(1 + Math.floor(Math.random() * 999983)))}>
                Au hasard
              </button>
            </label>
            <div className="sota-title-actions flex flex-wrap gap-3">
              <button className="btn btn-blood" disabled={!ready} onClick={begin}>
                Descendre
              </button>
              <button
                className="btn btn-gold"
                disabled={!hasSave}
                onClick={() => {
                  const s = readSave()
                  if (s) start(s.classId, s.seed, s)
                }}
              >
                Reprendre
              </button>
            </div>
            <details className="text-sm text-muted"><summary>Importer une sauvegarde</summary><textarea aria-label="Code de sauvegarde" className="btn mt-2 w-full" rows={3} value={transferText} onChange={e=>{setTransferText(e.target.value);setPendingCheckpoint(null);setTransferNote("")}}/><button className="btn mt-2" onClick={async()=>{const s=decodeSave(transferText);if(s){start(s.classId,s.seed,s);setTransferNote("");return}const w=await importCheckpoint(transferText);if(!w){setTransferNote("Code invalide.");return}setPendingCheckpoint(toSave(w));setTransferNote("Point de reprise 2D/3D : le donjon est recréé, les points d’attributs sont à répartir, les fioles sont adaptées.")}}>Importer et jouer</button><p role="status">{transferNote}</p>{pendingCheckpoint&&<div className="flex flex-wrap gap-2"><button className="btn btn-gold" onClick={()=>{const s=pendingCheckpoint;setPendingCheckpoint(null);setTransferNote("");start(s.classId,s.seed,s)}}>Confirmer le point de reprise</button><button className="btn" onClick={()=>{setPendingCheckpoint(null);setTransferNote("")}}>Annuler</button></div>}</details>
            <p className="text-sm text-muted">
              ZQSD ou WASD selon le clavier. Clic gauche pour marcher ou frapper. Clic droit : sort. Espace : esquive. E : second sort. F : parler, coffre, escalier.
            </p>
          </div>
        </section>
      )}

      {screen === "play" && world && d && (
        <>
          <header className="sota-header pointer-events-none absolute top-0 left-0 right-36 p-3">
            <p className="font-display text-2xl leading-none">{world.town ? "Veyre" : world.floorName}</p>
            <p className="text-sm text-muted">
              {world.mutator ? MUTATORS.find((m) => m.id === world.mutator)?.name : "Sans mutateur"} · graine {world.seed}
              {world.questDone ? " · cloche brisée" : ""}{world.vow ? " · Serment du fer" : ""}
            </p>
            <p className="mt-1 text-xs text-gold">{world.town?"F près du Sexton, du coffre ou de la trappe":world.objectiveDead?"Objectif vaincu · sortie ouverte":"Trouve et vaincs le "+(world.floorIndex===4?"Sacristain":"gardien")}</p>
            <p className="mt-1 max-w-md text-sm">{world.log}</p>
          </header>

          <div className="sota-vitals pointer-events-none absolute bottom-3 left-3 flex items-end gap-3">
            <Orb label="Vie" value={world.player.hp} max={d.maxHp} tone="blood" />
            <Orb label="Mana" value={world.player.mana} max={d.maxMana} tone="line" />
            <div className="w-16">
              <p className="text-xs text-muted">Souffle</p>
              <div className="mt-1 h-2 bg-surface">
                <div className="h-2 bg-gold" style={{ width: `${world.player.stamina}%` }} />
              </div>
            </div>
          </div>

          <div className="sota-skills pointer-events-none absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-2">
            <SkillChip label="Clic droit" name={SKILL_MAP[world.player.bar.primary]?.name ?? "—"} cd={world.player.cds[world.player.bar.primary] ?? 0} />
            <SkillChip label="E" name={SKILL_MAP[world.player.bar.secondary]?.name ?? "—"} cd={world.player.cds[world.player.bar.secondary] ?? 0} />
          </div>

          <div className="sota-nav absolute top-3 right-3 flex gap-2">
            <HudButton label="Sac" onClick={() => setOverlay(world, "inv", bump)} />
            <HudButton label="Âme" onClick={() => setOverlay(world, "char", bump)} />
            <HudButton label="Carte" onClick={() => setOverlay(world,"map",bump)} />
            {canStartTownChallenge(world)&&<HudButton label="Épreuve" onClick={()=>{if(startChallenge(world)){writeSave(world);bump(n=>n+1)}}}/>}
            {world.town&&<HudButton label="Trappe" onClick={()=>act(world,()=>{world.aimX=world.townGate.x;world.aimZ=world.townGate.z;clickAt(world,0)})}/> }
            <HudButton label="Pause" onClick={() => setOverlay(world, "pause", bump)} />
          </div>

          <p className="sota-gold pointer-events-none absolute right-4 bottom-4 text-gold">
            {world.gold} or · niv. {world.player.level}
          </p>

          {world.locked && bossAlive(world) && (
            <div className="sota-boss pointer-events-none absolute top-16 left-1/2 w-64 -translate-x-1/2">
              <p className="text-center font-display text-lg">Sacristain</p>
              <div className="h-2 bg-surface">
                <div
                  className="h-2 bg-blood"
                  style={{ width: `${(bossAlive(world)!.hp / bossAlive(world)!.maxHp) * 100}%` }}
                />
              </div>
            </div>
          )}

          <div className="sota-touch-actions absolute right-3 bottom-16 flex flex-col gap-2 md:hidden" aria-label="Commandes tactiles">
            <Touch on={() => act(world, () => {aimForTouch(world);castSkill(world,"basic")})}>Frappe</Touch>
            <Touch on={() => act(world, () => {aimForTouch(world);requestSkill(world,"primary")})}>Sort</Touch>
            <Touch on={() => act(world, () => {aimForTouch(world);requestSkill(world,"secondary")})}>Geste</Touch>
            <Touch on={() => act(world, () => world.edge.add("Space"))}>Esquive</Touch>
            <Touch on={() => act(world, () => usePotion(world, 0))}>Fiole 1</Touch>
            <Touch on={() => act(world, () => usePotion(world, 1))}>Fiole 2</Touch>
            <Touch on={() => act(world, () => interact(world))}>Main</Touch>
          </div>

          <div
            aria-label="Joystick de déplacement" data-testid="sota-joystick" className="sota-joystick absolute bottom-28 left-4 h-28 w-28 rounded-full border border-line bg-surface/80 md:hidden"
            onPointerDown={(e) => {
              if(joy.current.id!==-1)return
              joy.current.id = e.pointerId
              e.currentTarget.setPointerCapture(e.pointerId)
              const r=e.currentTarget.getBoundingClientRect();const x=(e.clientX-r.left-r.width/2)/(r.width/2),y=(e.clientY-r.top-r.height/2)/(r.height/2);const m=Math.max(1,Math.hypot(x,y));joy.current.x=x/m;joy.current.y=-y/m
            }}
            onPointerMove={(e) => {
              if (joy.current.id !== e.pointerId) return
              const r = e.currentTarget.getBoundingClientRect()
              const x = (e.clientX - r.left - r.width / 2) / (r.width / 2)
              const y = (e.clientY - r.top - r.height / 2) / (r.height / 2)
              const m = Math.hypot(x, y) || 1
              const k = Math.min(1, m)
              joy.current.x = (x / m) * k
              joy.current.y = -(y / m) * k
            }}
            onPointerUp={e => {if(joy.current.id===e.pointerId)joy.current = { x: 0, y: 0, id: -1 }}}
            onPointerCancel={e=>{if(joy.current.id===e.pointerId)joy.current={x:0,y:0,id:-1}}}
            onLostPointerCapture={e=>{if(joy.current.id===e.pointerId)joy.current={x:0,y:0,id:-1}}}
          ><span aria-hidden="true" className="sota-joystick-knob" style={{transform:`translate(${joy.current.x*24}px,${-joy.current.y*24}px)`}}>✥</span></div>

          {world.overlay !== "none" && (
            <div className="absolute inset-0 flex items-end justify-center bg-bg/70 p-3 sm:items-center">
              <div className="panel max-h-[92dvh] w-full max-w-3xl overflow-y-auto p-4">
                {world.overlay === "descent" && (() => {
                  const next = nextDescent(world)
                  const mutator = MUTATORS.find(m => m.id === next?.mutator)
                  return next && <div>
                    <p className="text-sm text-gold">Étage {next.index} / {world.challengeTier>0?8:world.campaignLength}{world.challengeTier>0?` · Épreuve ${world.challengeTier}/20`:""}</p>
                    <h2 className="font-display text-4xl">{FLOORS[next.index - 1]?.name}</h2>
                    <p className="mt-3 italic text-gold">{FLOOR_INTROS[next.index - 1]}</p>
                    <p className="mt-2">{FLOOR_INTENT[next.index - 1]}</p>
                    <p className="mt-2 text-gold">{mutator?.name ?? "Sans mutateur"}</p>
                    <p className="text-muted">{mutator?.line ?? "Aucune malédiction supplémentaire."}</p>
                    <div className="mt-4 border border-gold/40 p-3"><p className="text-gold font-display text-xl">Serment du fer (facultatif)</p><p className="text-sm">Subis 20 % de dégâts supplémentaires durant cet étage. Reçois 25 % d’or de plus sur les ennemis et +25 points de découverte magique.</p></div>
                    <div className="mt-4 flex flex-wrap gap-2"><button className="btn btn-blood" onClick={() => { descend(world); bump(n => n + 1) }}>Descendre</button><button className="btn btn-gold" onClick={() => { descend(world,true); bump(n => n + 1) }}>Prêter serment</button>{world.floorIndex===8&&world.challengeTier===0&&world.campaignLength===10&&<button className="btn" onClick={()=>{if(startChallenge(world)){writeSave(world);bump(n=>n+1)}}}>Épreuves (acte IV facultatif)</button>}<button className="btn" onClick={() => close(world, bump)}>Revenir</button></div>
                  </div>
                })()}
                {world.overlay==="lore"&&world.currentLore&&LORE_MAP[world.currentLore]&&<div><p className="text-gold text-sm">Fragment de Veyre · {world.loreSeen.length}/{world.campaignLength===10?18:12}</p><h2 className="font-display text-4xl">{LORE_MAP[world.currentLore]!.title}</h2><p className="mt-4 text-lg">{LORE_MAP[world.currentLore]!.body}</p><button className="btn mt-4" onClick={()=>close(world,bump)}>Refermer</button></div>}
                {world.overlay === "pause" && (
                  <Pause
                    world={world}
                    onClose={() => close(world, bump)}
                    onSave={() => {
                      if (writeSave(world)) world.log = saveNotice()
                      bump((n) => n + 1)
                    }}
                    onAbandon={() => {
                      abandon(world)
                      bump((n) => n + 1)
                    }}
                    onTitle={() => {
                      if (!writeSave(world)) { bump(n => n + 1); return }
                      worldRef.current = null
                      setScreen("title")
                      setHasSave(true)
                    }}
                  />
                )}
                {world.overlay === "inv" && (
                  <Inventory world={world} town={world.town} onChange={() => bump((n) => n + 1)} onClose={() => close(world, bump)} />
                )}
                {world.overlay === "stash" && (
                  <Stash world={world} onChange={() => bump((n) => n + 1)} onClose={() => close(world, bump)} />
                )}
                {world.overlay === "char" && (
                  <Character world={world} onChange={() => bump((n) => n + 1)} onClose={() => close(world, bump)} />
                )}
                {world.overlay === "level" && (
                  <div>
                    <h2 className="font-display text-4xl">Niveau {world.player.level}</h2>
                    <p className="mt-2 text-muted">Cinq points de corps. Un point de geste. La vie est pleine.</p>
                    <button className="btn btn-blood mt-4" onClick={() => { world.overlay = "char"; bump((n) => n + 1) }}>
                      Répartir
                    </button>
                  </div>
                )}
                {world.overlay === "talk" && (
                  <div>
                    <h2 className="font-display text-4xl">Le Sexton</h2>
                    <p className="mt-3 text-lg">{world.bark}</p>
                    <div className="mt-4 flex flex-wrap gap-2">
                      <button className="btn" onClick={() => { healTown(world); bump((n) => n + 1) }}>Soigner</button>
                      <button className="btn" onClick={() => { buyPotion(world, "hp"); bump((n) => n + 1) }}>Fiole de vie · 20</button>
                      <button className="btn" onClick={() => { buyPotion(world, "mana"); bump((n) => n + 1) }}>Fiole de mana · 20</button>
                      <button className="btn btn-gold" onClick={() => close(world, bump)}>Partir</button>
                    </div>
                  </div>
                )}
                {world.overlay === "shrine" && world.shrine && (
                  <ShrineBox world={world} onDone={() => bump((n) => n + 1)} />
                )}
                {world.overlay === "map" && <MapBox world={world} onClose={() => close(world, bump)} />}
              </div>
            </div>
          )}

          {world.mode === "dead" && (
            <div className="absolute inset-0 flex items-center justify-center bg-bg/80 p-6">
              <div className="panel max-w-md p-6">
                <h2 className="font-display text-5xl">Tu es resté</h2>
                <p className="mt-2 text-muted">L’étage recommence sur la même graine. Dix pour cent de l’or porté manque.</p>
                <p className="mt-2 text-gold">Dernière menace : {world.deathCause || "inconnue"}</p>
                <RunSummary world={world} />
                <button className="btn btn-blood mt-4" onClick={() => { restartFloor(world); bump((n) => n + 1) }}>
                  Reprendre l’étage
                </button>
              </div>
            </div>
          )}
          {world.mode === "win" && (
            <div className="absolute inset-0 flex items-center justify-center bg-bg/80 p-6">
              <div className="panel max-w-md p-6">
                <h2 className="font-display text-5xl">{world.challengeTier?`Palier ${world.challengeTier} vaincu`:"Les noms sont rendus"}</h2>
                <p className="mt-2">Veyre se souviendra de ton expédition.</p>
                {world.campaignLength===10&&world.challengeTier<20&&<button className="btn btn-blood mt-2" onClick={()=>{if(startChallenge(world)){writeSave(world);bump(n=>n+1)}}}>Épreuve {world.challengeTier+1}/20</button>}
                <button className="btn mt-2" onClick={()=>{writeSave(world);bump(n=>n+1)}}>Sauver la victoire</button>
                <RunSummary world={world} />
                <button
                  className="btn btn-gold mt-4"
                  onClick={() => {
                    world.mode = "play"
                    world.cleared[world.floorIndex] = true
                    enterTown(world)
                    bump((n) => n + 1)
                  }}
                >
                  Remonter
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </main>
  )
}

function enterTownSafe(world: World) {
  world.mode = "play"
  world.overlay = "none"
  const idx = world.floorIndex
  void idx
  world.town = true
  world.floorIndex = 0
  world.floorName = "Cimetière de Veyre"
  world.actors = []
  world.log = "Tu remets les pieds sur l’herbe morte."
}

function setOverlay(w: World, id: World["overlay"], bump: (fn: (n: number) => number) => void) {
  w.overlay = w.overlay === id ? "none" : id
  bump((n) => n + 1)
}
function close(w: World, bump: (fn: (n: number) => number) => void) {
  w.overlay = "none"
  bump((n) => n + 1)
}
function aimForTouch(w:World){
  const p=w.player;let distance=8;let x=p.x-Math.sin(p.facing)*4,z=p.z-Math.cos(p.facing)*4
  for(const a of w.actors){if(a.dead)continue;const d=Math.hypot(a.x-p.x,a.z-p.z);const t=tileAt(a.x,a.z);if(d<distance&&w.revealed[t.tz*w.mapW+t.tx]&&lineOfSight(w.tiles,w.mapW,w.mapH,tileAt(p.x,p.z),t)){distance=d;x=a.x;z=a.z}}
  w.aimX=x;w.aimZ=z
}
function act(w: World, fn: () => void) {
  if (w.overlay !== "none" || w.mode !== "play") return
  unlockAudio()
  fn()
}

function Orb({ label, value, max, tone }: { label: string; value: number; max: number; tone: "blood" | "line" }) {
  const r = Math.max(0, Math.min(1, value / Math.max(1, max)))
  return (
    <div className="w-16">
      <p className="text-xs text-muted">{label}</p>
      <div className="mt-1 h-2 bg-surface">
        <div className={`h-2 ${tone === "blood" ? "bg-blood" : "bg-fg"}`} style={{ width: `${r * 100}%` }} />
      </div>
      <p className="text-xs">{Math.ceil(value)}</p>
    </div>
  )
}

function SkillChip({ label, name, cd }: { label: string; name: string; cd: number }) {
  return (
    <div className="panel pointer-events-none px-3 py-2">
      <p className="text-xs text-muted">{label}</p>
      <p>{name}</p>
      {cd > 0.05 && <p className="text-xs text-gold">{cd.toFixed(1)} s</p>}
    </div>
  )
}

function HudButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button className="btn pointer-events-auto px-3" onClick={onClick}>
      {label}
    </button>
  )
}
function Touch({ children, on }: { children: string; on: () => void }) {
  return (
    <button className="btn pointer-events-auto min-w-24" onPointerDown={(e) => { e.stopPropagation(); e.preventDefault(); on() }} onClick={e=>{if(e.detail===0)on()}}>
      {children}
    </button>
  )
}

function RunSummary({ world }: { world: World }) {
  const m = world.metrics
  const minutes = Math.floor(m.activeSeconds / 60)
  const seconds = Math.floor(m.activeSeconds % 60)
  const rows = [["Essence",world.essence],["Épreuve maximale",world.highestChallenge],["Temps actif en donjon",`${minutes}:${String(seconds).padStart(2,"0")}`],["Ennemis vaincus",m.kills],["Gardiens / boss",`${m.guardians} / ${m.bosses}`],["Dégâts reçus",Math.round(m.damageTaken)],["Morts / replis",`${m.deaths} / ${m.retreats}`],["Esquives",m.dodges],["Fioles utilisées",m.potions],["Or ramassé",m.goldCollected]]
  return <section className="mt-4"><h3 className="font-display text-xl text-gold">Chronique de la descente</h3><dl className="mt-2 grid grid-cols-2 gap-2 text-sm">{rows.map(([name,value])=><div key={name}><dt className="text-muted">{name}</dt><dd>{value}</dd></div>)}</dl><details className="mt-3"><summary className="text-gold">Hauts faits</summary>{[["Premier sang",Object.values(world.bestiary).some(n=>n>0)],["Cent créatures",Object.values(world.bestiary).reduce((a,b)=>a+b,0)>=100],["Acte I",world.cleared[4]],["Acte III",world.cleared[8]||world.highestChallenge>0],["Acte IV",world.cleared[10]],["Palier 10",world.highestChallenge>=10],["Palier 20",world.highestChallenge>=20]].map(([name,done])=><p key={String(name)}>{done?"Accompli":"À faire"} — {name}</p>)}</details><details className="mt-3"><summary className="text-gold">Bestiaire</summary>{Object.entries(world.bestiary).map(([id,count])=><p key={id}>{ENEMIES[id]?.name}: {count}</p>)}</details></section>
}

function Pause({
  world,
  onClose,
  onSave,
  onAbandon,
  onTitle,
}: {
  world: World
  onClose: () => void
  onSave: () => void
  onAbandon: () => void
  onTitle: () => void
}) {
  return (
    <div>
      <h2 className="font-display text-4xl">Pause</h2>
      <p className="mt-2 text-muted">Étage {world.floorIndex || "ville"} · {FLOORS[world.floorIndex - 1]?.name ?? "Veyre"} · graine {world.seed}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <button className="btn btn-blood" onClick={onClose}>Reprendre</button>
        <button className="btn" onClick={onSave}>Sauver</button>
        {!world.town && <button className="btn" onClick={onAbandon}>Abandonner l’étage</button>}
        <button className="btn btn-gold" onClick={onTitle}>Titre</button>
      </div>
      <SaveTransfer world={world}/>
      <RunSummary world={world} />
      <details className="mt-4"><summary className="text-gold">Registre des morts · {world.loreSeen.length}/{world.campaignLength===10?18:12}</summary>{world.loreSeen.map(id=>LORE_MAP[id]).filter(Boolean).map(l=><div key={l!.id} className="mt-2"><p>{l!.title}</p><p className="text-sm text-muted">{l!.body}</p></div>)}</details>
      <label className="mt-4 flex items-center gap-2">
        <input type="checkbox" checked={world.thick} onChange={(e) => { world.thick = e.target.checked;storeSettings(world) }} />
        Télégraphes épais
      </label>
      <label className="mt-2 flex items-center gap-2">
        <input type="checkbox" checked={world.useHitstop} onChange={(e) => { world.useHitstop = e.target.checked;storeSettings(world) }} />
        Coup qui arrête le temps
      </label>
      <label className="mt-2 flex items-center gap-2"><input type="checkbox" checked={world.reduceMotion} onChange={e=>{world.reduceMotion=e.target.checked;storeSettings(world)}}/> Réduire les secousses</label>
      <label className="mt-2 flex items-center gap-2"><input type="checkbox" checked={world.sfx} onChange={e=>{unlockAudio();world.sfx=e.target.checked;storeSettings(world)}}/> Effets sonores</label>
      <label className="mt-2 flex items-center gap-2"><input type="checkbox" checked={world.music} onChange={e=>{unlockAudio();world.music=e.target.checked;storeSettings(world)}}/> Musique d’ambiance</label>
      <label className="mt-2 flex items-center gap-2">Volume <input aria-label="Volume général" type="range" min="0" max="1" step="0.05" value={world.volume} onChange={e=>{world.volume=Number(e.target.value);storeSettings(world)}}/></label>
    </div>
  )
}

function SaveTransfer({world}:{world:World}){const [code,setCode]=useState("");const [note,setNote]=useState("");return <details className="mt-4"><summary className="text-gold">Exporter la sauvegarde (PC / mobile)</summary><button className="btn mt-2" onClick={()=>{setCode(encodeSave(toSave(world)));setNote("Copie ce code pour le réimporter sur un autre appareil.")}}>Générer le code</button><button className="btn mt-2" onClick={async()=>{try{const portable=await exportCheckpoint(world);if(!portable){setNote("Point de reprise disponible en ville ou au départ d’un étage intact.");return}setCode(portable);setNote("Code 2D/3D : donjon recréé, attributs à répartir, fioles adaptées. Conserve aussi ta sauvegarde complète.")}catch{setNote("Transfert indisponible : vérification cryptographique non supportée.")}}}>Générer le point de reprise 2D / 3D</button>{code&&<><textarea aria-label="Sauvegarde exportée" className="btn mt-2 w-full" rows={4} readOnly value={code} onFocus={e=>e.target.select()}/><button className="btn" onClick={async()=>{try{await navigator.clipboard.writeText(code);setNote("Code copié.")}catch{setNote("Sélectionne le code et copie-le manuellement.")}}}>Copier</button></>}<p role="status">{note}</p></details>}

function ItemButton({ it, on }: { it: Item | null; on: () => void }) {
  if (!it) return <button className="btn h-12 w-full bg-bg" onClick={on} />
  return (
    <button className="btn h-12 w-full truncate text-left text-sm" style={{ color: RARITY_COLOR[it.rarity] }} onClick={on}>
      {RARITY_NAME[it.rarity]} {itemName(it)}
    </button>
  )
}

function Inventory({ world, town, onChange, onClose }: { world: World; town: boolean; onChange: () => void; onClose: () => void }) {
  const [sel, setSel] = useState<number | null>(null)
  const it = sel !== null ? world.player.inv[sel] : null
  const current = derive(world)
  const base = it ? BASE_MAP[it.baseId] : undefined
  const slot = base?.slot === "ring" && world.player.equip.ring && !world.player.equip.ring2 ? "ring2" : base?.slot
  const comparison = it && slot ? derive({...world,player:{...world.player,equip:{...world.player.equip,[slot]:it}}}) : null
  return (
    <div>
      <div className="flex items-center justify-between">
        <h2 className="font-display text-4xl">Sac</h2>
        <button className="btn" onClick={onClose}>Fermer</button>
      </div>
      <p className="mt-2 text-gold">Essence : {world.essence} · voie : {NATIVE_CRAFT.specializations.find(s=>s.id===world.specialization)?.name??"aucune"}</p>
      {atForge(world)&&<details className="mt-2"><summary className="text-gold">Forge et voies avancées</summary><p className="text-sm text-muted">Niveau 7 et 3 rangs dans la voie pour choisir une spécialisation. Sélectionne un objet pour les recettes.</p><div className="flex flex-wrap gap-2 mt-2">{NATIVE_CRAFT.specializations.filter(s=>s.classId===world.classId).map(s=><button key={s.id} className="btn" onClick={()=>{chooseSpecialization(world,s.id);onChange()}}>{s.name} · {s.price} or</button>)}</div>{!world.town&&!world.floorContract&&<div className="mt-2">{(Object.keys(CONTRACTS) as ContractId[]).map(id=><button className="btn" key={id} onClick={()=>{chooseContract(world,id);onChange()}}>{CONTRACTS[id].name}</button>)}</div>}</details>}
      {world.floorContract&&!world.town&&<p className="mt-2">{CONTRACTS[world.floorContract.id].name} : {contractProgress(world)}/{CONTRACTS[world.floorContract.id].target} {world.floorContract.claimed?"— reçu":<button className="btn" onClick={()=>{claimContract(world);onChange()}}>Réclamer</button>}</p>}
      <p className="text-sm text-muted">{Object.entries(current.sets).map(([id,n])=>`${SETS[id as SigilId]?.name}: ${n}/3`).join(" · ")}</p>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        {(Object.keys(world.player.equip) as (keyof Equip)[]).map((slot) => (
          <button key={slot} className="btn justify-between text-left" onClick={() => { unequip(world, slot); onChange() }}>
            <span className="text-muted">{SLOT_NAME[slot === "ring2" ? "ring" : slot]}</span>
            <span className={world.player.equip[slot] && !current.activeSlots.includes(slot) ? "opacity-50" : ""}>{world.player.equip[slot] ? itemName(world.player.equip[slot]!) : "—"}{world.player.equip[slot] && !current.activeSlots.includes(slot) ? " · inactif" : ""}</span>
          </button>
        ))}
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {world.player.inv.map((item, i) => (
          <ItemButton key={i} it={item} on={() => setSel(i)} />
        ))}
      </div>
      {it && (
        <div className="mt-3">
          <p style={{ color: RARITY_COLOR[it.rarity] }} className="font-display text-2xl">{itemName(it)}</p>
          <p className="text-sm text-muted">{RARITY_NAME[it.rarity]} · objet niv. {it.ilvl}{it.sigil?` · ${SETS[it.sigil].name}`:""}</p>
          {atForge(world)&&it.rarity!=="legendary"&&<div className="mt-2 flex flex-wrap gap-2"><button className="btn" onClick={()=>{salvage(world,sel!);onChange()}}>Recycler</button>{it.affixes.map((a,i)=><button key={i} className="btn" onClick={()=>{forge(world,sel!,"enchant",i);onChange()}}>Enchanter {AFFIX_MAP[a.id]?.name??a.id} · 25 or/5 essence</button>)}{["normal","magic"].includes(it.rarity)&&<button className="btn" onClick={()=>{forge(world,sel!,"promote");onChange()}}>Promouvoir · 65 or/12 essence</button>}{!it.sigil&&(Object.keys(SETS) as SigilId[]).map(id=><button key={id} className="btn" onClick={()=>{inscribe(world,sel!,id);onChange()}}>{SETS[id].name} · 70 or/12 essence</button>)}</div>}
          {comparison && slot && <div className="mt-2 text-sm"><p className="text-gold">Comparaison après équipement</p>{!comparison.activeSlots.includes(slot) && <p className="text-blood">Prérequis non satisfaits : objet inactif.</p>}{(["maxHp","maxMana","armor","dmin","dmax"] as const).map(key => { const delta=comparison[key]-current[key]; return delta !== 0 && <p key={key}>{({maxHp:"Vie",maxMana:"Mana",armor:"Armure",dmin:"Dégâts min.",dmax:"Dégâts max."})[key]} : {delta>0?"+":""}{delta}</p> })}</div>}
          {it.affixes.map((a, i) => (
            <p key={i}>{describeAffix(a.id, a.value)}</p>
          ))}
          <div className="mt-2 flex gap-2">
            <button className="btn btn-blood" onClick={() => { equipItem(world, "inv", sel!); onChange() }}>Équiper</button>
            {town && it.rarity !== "legendary" && (
              <button className="btn" onClick={() => { sellItem(world, sel!); setSel(null); onChange() }}>Vendre</button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

function Stash({ world, onChange, onClose }: { world: World; onChange: () => void; onClose: () => void }) {
  return (
    <div>
      <div className="flex items-center justify-between">
        <h2 className="font-display text-4xl">Coffre</h2>
        <button className="btn" onClick={onClose}>Fermer</button>
      </div>
      <p className="text-sm text-muted">Un clic envoie l’objet de l’autre côté.</p>
      <p className="mt-2 text-gold">Or protégé : {world.stashGold} · porté : {world.gold}</p><div className="flex flex-wrap gap-2"><button className="btn" disabled={!world.gold} onClick={()=>{transferGold(world,world.gold,true);onChange()}}>Déposer tout</button><button className="btn" disabled={!world.stashGold} onClick={()=>{transferGold(world,world.stashGold,false);onChange()}}>Retirer tout</button></div>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {world.player.inv.map((item, i) => (
          <ItemButton key={`i${i}`} it={item} on={() => { stashMove(world, "inv", i); onChange() }} />
        ))}
      </div>
      <h3 className="mt-4 font-display text-2xl">Dans le bois</h3>
      <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {world.player.stash.map((item, i) => (
          <ItemButton key={`s${i}`} it={item} on={() => { stashMove(world, "stash", i); onChange() }} />
        ))}
      </div>
    </div>
  )
}

function Character({ world, onChange, onClose }: { world: World; onChange: () => void; onClose: () => void }) {
  const d = derive(world)
  const mine = SKILLS.filter((s) => s.classId === world.classId)
  const trees = [...new Set(mine.map((s) => s.tree))]
  return (
    <div>
      <div className="flex items-center justify-between">
        <h2 className="font-display text-4xl">{CLASSES[world.classId].name}</h2>
        <button className="btn" onClick={onClose}>Fermer</button>
      </div>
      <p className="text-muted">
        Niveau {world.player.level} · {world.player.xp}/{xpToNext(world.player.level)} · {world.player.unspent} points · {world.player.skillPoints} gestes
      </p>
      {world.town && <button className="btn mt-2" onClick={()=>{if(!resetSkills(world))world.log="Or insuffisant pour oublier.";onChange()}}>Réinitialiser les gestes ({world.player.level<=4?"gratuit":30*world.player.level+" or"})</button>}
      <p className="mt-2 text-gold">{CLASS_TRAITS[world.classId].name} — {CLASS_TRAITS[world.classId].description}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {(["str", "dex", "int", "vit", "nrg"] as const).map((k) => (
          <button key={k} className="btn" onClick={() => { spendAttr(world, k); onChange() }}>
            {k} {d[k]} {world.player.unspent > 0 ? "+" : ""}
          </button>
        ))}
      </div>
      <p className="mt-3 text-sm text-muted">
        Vie {d.maxHp} · mana {d.maxMana} · armure {Math.round(d.armor)} · crit {(d.crit * 100).toFixed(0)} % · pas {d.move.toFixed(1)}
      </p>
      {trees.map((tree) => (
        <div key={tree} className="mt-4">
          <h3 className="font-display text-2xl">{tree}</h3>
          {mine.filter((s) => s.tree === tree).map((s) => {
            const rank = world.player.ranks[s.id] ?? 0
            return (
              <div key={s.id} className="mt-2 flex flex-wrap items-center gap-2">
                <div className="min-w-40 flex-1">
                  <p>{s.name} · {rank}/{maxSkillRank(s)} {s.passive ? "· passif" : ""} {world.player.level < skillUnlockLevel(s) ? `· niveau ${skillUnlockLevel(s)} requis` : ""}</p>
                  <p className="text-sm text-muted">{s.desc}</p>
                </div>
                <button className="btn" disabled={world.player.level < skillUnlockLevel(s) || world.player.skillPoints <= 0 || rank >= maxSkillRank(s)} onClick={() => { spendSkill(world, s.id); onChange() }}>+</button>
                {!s.passive && rank > 0 && (
                  <>
                    <button className="btn" onClick={() => { setBar(world, s.id, "primary"); onChange() }}>Droit</button>
                    <button className="btn" onClick={() => { setBar(world, s.id, "secondary"); onChange() }}>E</button>
                  </>
                )}
              </div>
            )
          })}
        </div>
      ))}
      <p className="mt-3 text-xs text-muted">
        Arme : {world.player.equip.weapon ? itemName(world.player.equip.weapon) : "poings"}
        {BASE_MAP[world.player.equip.weapon?.baseId ?? ""] ? "" : ""}
      </p>
    </div>
  )
}

function ShrineBox({ world, onDone }: { world: World; onDone: () => void }) {
  const s = SHRINES.find((x) => x.id === world.shrine?.id)
  return (
    <div>
      <h2 className="font-display text-4xl">{s?.name ?? "Sanctuaire"}</h2>
      <p className="mt-2">{s?.cost}</p>
      <p className="text-gold">{s?.gain}</p>
      <div className="mt-4 flex gap-2">
        <button className="btn btn-blood" onClick={() => { shrineChoice(world, true); onDone() }}>Accepter</button>
        <button className="btn" onClick={() => { shrineChoice(world, false); onDone() }}>Laisser</button>
      </div>
    </div>
  )
}

function MapBox({ world, onClose }: { world: World; onClose: () => void }) {
  return (
    <div>
      <div className="flex items-center justify-between">
        <h2 className="font-display text-4xl">Carte</h2>
        <button className="btn" onClick={onClose}>Fermer</button>
      </div>
      <div className="mt-3 grid gap-px bg-line" style={{ gridTemplateColumns: `repeat(${world.mapW}, minmax(0, 1fr))` }}>
        {Array.from(world.tiles).map((t, i) => {
          const seen = world.revealed[i]
          const x = i % world.mapW
          const z = Math.floor(i / world.mapW)
          const here = Math.floor(world.player.x / 2) === x && Math.floor(world.player.z / 2) === z
          return (
            <div
              key={i}
              className="aspect-square"
              style={{ background: !seen ? "#0e0c10" : here ? "#efe6d6" : t === 1 ? "#4a4038" : "#1a1614" }}
            />
          )
        })}
      </div>
    </div>
  )
}

void AFFIX_MAP
