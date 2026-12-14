import {readFileSync,writeFileSync} from "node:fs"
import {resolve} from "node:path"
const root=resolve(import.meta.dirname,".."),read=n=>JSON.parse(readFileSync(resolve(root,"godot/data/"+n+".json"),"utf8"))
const generate=(extra,exp,epi,classes,craft)=>{
const status=x=>x?{id:x.id,dps:0,slow:0,taken:0,armor:0,dmg:0,as:0,move:0,stun:0,fear:0,...x}:null
const skills=extra.skills.map(({unlock,maxRank,...s})=>({...s,status:status(s.status),buff:status(s.buff)}))
const floors=[...exp.floors,...epi.floors].map((f,i)=>({...f,index:i+5,trap:.03,boss:!!f.boss,mutator:f.boss?"mourning":null}))
const colors={drowned:"#7197a0",brine_oracle:"#4b9d92",tide_warden:"#467b91",name_eater:"#77658e",hollow_regent:"#b5a2c6",ink_wraith:"#51677d",iron_archivist:"#9cbbc5"}
const bosses=new Set(floors.filter(f=>f.boss).map(f=>f.guardian))
const enemies=Object.fromEntries(Object.entries({...exp.enemies,...epi.enemies}).map(([id,e])=>[id,{id,name:e.name,hp:e.hp,defense:e.defense,armor:e.armor,dmg:[e.damage*.85,e.damage*1.15],dmgType:e.type,move:e.speed,aggro:bosses.has(id)?30:8,range:e.range,home:e.home,xpRank:bosses.has(id)?25:1,attack:bosses.has(id)?"boss":id==="brine_oracle"?"projectile":"circle",telegraph:e.windup,recover:e.recovery,radius:bosses.has(id)?0.72:0.45,color:colors[id]}]))
const v=classes.vigile,cls={id:"vigile",name:"Vigile",blurb:"Masse, givre et garde du registre.",color:"#455b73",baseHp:v.base_hp,hpPerVit:v.hp_per_vit,baseMana:v.base_mana,manaPerNrg:v.mana_per_nrg,baseAr:v.base_ar,move:v.move,attrs:v.attrs,weapon:v.weapon,primary:v.primary,secondary:v.secondary}
const rows=[["NATIVE_CLASS",cls," as const"],["NATIVE_SKILLS",skills,""],["NATIVE_UNLOCKS",Object.fromEntries(extra.skills.map(s=>[s.id,s.unlock])),""],["NATIVE_FLOORS",floors,""],["NATIVE_ENEMIES",enemies,""],["NATIVE_CHAPTERS",[...exp.chapters,...epi.chapters],""],["NATIVE_LORE",[...exp.lore,...epi.lore],""],["NATIVE_ENDGAME",exp.endgame,""],["NATIVE_CRAFT",craft,""]]
return "// Generated from Godot data by scripts/sync-muse-content.mjs. Do not edit.\nimport type {SkillDef,EnemyDef} from './types'\n"+rows.map(([name,value,suffix])=>"export const "+name+(name==="NATIVE_SKILLS"?": SkillDef[]":name==="NATIVE_ENEMIES"?": Record<string,EnemyDef>":name==="NATIVE_UNLOCKS"?": Record<string,number>":"")+" = "+JSON.stringify(value,null,2)+suffix+"\n").join("")
}
const body=generate(read("native_classes"),read("expansion"),read("epilogue"),read("classes"),read("crafting"))
const path=resolve(root,"src/game/muse-content.ts")
if(process.argv.includes("--write"))writeFileSync(path,body)
else if(readFileSync(path,"utf8")!==body)throw Error("Native Muse content drift")
console.log("MUSE_SHARED_CONTENT_OK")
