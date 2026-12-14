import type { World } from "./world"

let ctx: AudioContext | null = null
let master: GainNode | null = null
let nextMusic = 0
let beat = 0
let lastFloor = -1
export function unlockAudio() {
  try {
    if (!ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      if (!AC) return
      ctx = new AC()
      master = ctx.createGain()
      master.gain.value = 0.6
      master.connect(ctx.destination)
    }
    if(ctx.state==="suspended")void ctx.resume().catch(()=>{})
  } catch { /* audio is optional */ }
}
export function blip(freq: number, dur = 0.08, gain = 0.04, type: OscillatorType = "sine", end = freq, delay=0) {
  if (!ctx || !master || ctx.state!=="running") return
  const time=ctx.currentTime+delay
  const o = ctx.createOscillator()
  const g = ctx.createGain()
  o.type = type
  o.frequency.setValueAtTime(Math.max(20,freq),time)
  o.frequency.exponentialRampToValueAtTime(Math.max(20,end),time+dur)
  g.gain.setValueAtTime(0.0001,time)
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002,gain),time+Math.min(0.025,dur/4))
  g.gain.exponentialRampToValueAtTime(0.0001,time+dur)
  o.connect(g);g.connect(master)
  o.start(time);o.stop(time+dur+0.01)
  o.onended=()=>{o.disconnect();g.disconnect()}
}
export type Cue = "warning"|"hit"|"hurt"|"dodge"|"loot"|"guardian"|"boss"|"level"|"potion"|"death"|"descent"
export function cue(name:Cue) {
  switch(name){
    case "warning":blip(240,0.16,0.055,"triangle",390);break
    case "hit":blip(130,0.09,0.04,"triangle",60);break
    case "hurt":blip(85,0.18,0.065,"sawtooth",45);break
    case "dodge":blip(440,0.14,0.025,"sine",100);break
    case "loot":blip(740,0.13,0.045,"sine");blip(990,0.2,0.025,"sine",990,0.07);break
    case "guardian":blip(165,0.45,0.06,"triangle",110);blip(330,0.65,0.03,"sine");break
    case "boss":blip(98,1.3,0.06,"triangle");blip(147,1.5,0.03,"sine");break
    case "level":for(const [i,n] of [220,330,440].entries())blip(n,0.25,0.035,"sine",n,i*0.1);break
    case "potion":blip(300,0.2,0.035,"sine",620);break
    case "death":blip(160,0.7,0.06,"triangle",40);break
    case "descent":blip(110,0.65,0.05,"triangle",82);break
  }
}
type AudioState={floor:number;damage:number;kills:number;guardians:number;bosses:number;dodges:number;potions:number;deaths:number;level:number;gold:number;items:number;warnings:WeakSet<object>;lastWarning:number;lastHit:number}
const states=new WeakMap<World,AudioState>()
export function resetAudioState(w:World){states.delete(w);lastFloor=-1;nextMusic=0}
export function audioFrame(w:World){
  if(!ctx||!master||ctx.state!=="running")return
  master.gain.setTargetAtTime(w.volume,ctx.currentTime,0.04)
  const m=w.metrics
  const items=w.player.inv.filter(Boolean).length
  let s=states.get(w)
  if(!s){s={floor:w.floorIndex,damage:m.damageTaken,kills:m.kills,guardians:m.guardians,bosses:m.bosses,dodges:m.dodges,potions:m.potions,deaths:m.deaths,level:w.player.level,gold:m.goldCollected,items,warnings:new WeakSet(),lastWarning:-10,lastHit:-10};states.set(w,s)}
  const emit=(c:Cue)=>{if(w.sfx)cue(c)}
  if(s.floor!==w.floorIndex){emit("descent");s.floor=w.floorIndex}
  if(m.damageTaken>s.damage)emit("hurt")
  if(m.bosses>s.bosses)emit("boss");else if(m.guardians>s.guardians)emit("guardian");else if(m.kills>s.kills)emit("hit")
  if(m.dodges>s.dodges)emit("dodge")
  if(m.potions>s.potions)emit("potion")
  if(m.deaths>s.deaths)emit("death")
  if(w.player.level>s.level)emit("level")
  if(m.goldCollected>s.gold||items>s.items)emit("loot")
  for(const p of w.packets){if(s.warnings.has(p))continue;s.warnings.add(p);if(!p.applied&&Math.hypot(p.x-w.player.x,p.z-w.player.z)<9&&w.time-s.lastWarning>0.25){emit("warning");s.lastWarning=w.time}}
  if(w.actors.some(x=>x.hurt>0)&&w.time-s.lastHit>0.15){emit("hit");s.lastHit=w.time}
  Object.assign(s,{damage:m.damageTaken,kills:m.kills,guardians:m.guardians,bosses:m.bosses,dodges:m.dodges,potions:m.potions,deaths:m.deaths,level:w.player.level,gold:m.goldCollected,items})
  if(!w.music||w.mode!=="play"||w.overlay!=="none"){nextMusic=0;return}
  // Original sparse ambient motif, not sampled or copied from existing music.
  const motifs=[[110,164.81,130.81,146.83],[98,146.83,116.54,130.81],[82.41,123.47,110,98],[110,130.81,155.56,98],[73.42,110,87.31,82.41]]
  if(lastFloor!==w.floorIndex){lastFloor=w.floorIndex;nextMusic=0;beat=0}
  if(ctx.currentTime>=nextMusic){const motif=motifs[w.floorIndex]??motifs[0]!;const note=motif[beat++%motif.length]!;blip(note,2.1,0.022,"sine");blip(note*1.5,1.8,0.009,"triangle");nextMusic=ctx.currentTime+(w.locked?1.1:2.5)}
}
