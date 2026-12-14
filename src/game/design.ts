import {NATIVE_UNLOCKS,NATIVE_CHAPTERS} from "./muse-content"
import { CLASSES, FLOORS, MUTATORS, SKILLS } from "./data"
import { fnv1a32, makeRng } from "./rng"
import type { ClassId, SkillDef } from "./types"

export const CLASS_TRAITS: Record<ClassId, { name: string; description: string }> = {
  ashen: { name: "Souffle de fer", description: "Une attaque de base réussie rend 4 souffle. Alterne coups et grands gestes." },
  lector: { name: "Lecture du sang", description: "Une attaque de base réussie rend 6 mana, même sous Silence." },
  vigile: {name:"Garde du registre",description:"Une attaque de base réussie rend 2 souffle et 3 mana."},
  nightwire: { name: "Angle mort", description: "Une attaque de base dans le dos inflige 20 % de dégâts de plus et rend 5 souffle." },
}
export function basicReward(classId: ClassId, hit: boolean, rear: boolean) {
  return {
    stamina: hit ? classId === "vigile" ? 2 : classId === "ashen" ? 4 : classId === "nightwire" && rear ? 5 : 0 : 0,
    mana: hit ? classId === "lector" ? 6 : classId === "vigile" ? 3 : 0 : 0,
  }
}
export function skillUnlockLevel(skill: SkillDef): number {
  if(skill.classId==="vigile")return NATIVE_UNLOCKS[skill.id]??7
  const c = CLASSES[skill.classId]
  if (skill.id === c.primary || skill.id === c.secondary) return 1
  const tree = SKILLS.filter(s => s.classId === skill.classId && s.tree === skill.tree)
  return [2, 3, 5, 7][Math.max(0, tree.findIndex(s => s.id === skill.id))] ?? 7
}
export function maxSkillRank(skill: SkillDef): number { return skill.passive ? 1 : 5 }
export function floorMutator(seed: number, floor: number): string | null {
  let previous: string | null = null
  for (let i = 1; i <= floor; i++) {
    const definition = FLOORS[i - 1]
    if (!definition) return null
    if (i === 1 || definition.mutator) previous = definition.mutator
    else {
      const pool = MUTATORS.filter(m => m.id !== "mourning" && m.id !== previous)
      previous = makeRng(fnv1a32(`mutator:${seed}:${i}`)).pick(pool).id
    }
  }
  return previous
}
export const FLOOR_INTENT = [
  "Apprendre les coups annoncés, puis affronter le gardien de la porte.",
  "Combiner placement et vitesse face aux chauves-cryptes.",
  "Utiliser les couloirs, les distances et le contrôle face aux cultistes.",
  "Lire la cloche, les pièges et les invocations. Briser le nom du Sacristain.",
  ...NATIVE_CHAPTERS.map(c=>c.hint),
]

// Combat timing is independent of visual accessibility settings.
export const FEEL = {skillBuffer:0.15,dodgeBuffer:0.12,dodgeRecovery:0.48,dodgeDuration:0.32,immunity:0.16,dodgeCost:25}
export const VOW_RULE = {damage:1.2,gold:1.25,magicFind:25}
export const UNIQUE_GUIDANCE: Record<ClassId,string> = {ashen:"ashen_bell",lector:"unwritten_page",nightwire:"hem_thread",vigile:"ashen_bell"}
