import type { DamageType } from "./types"
export const PALETTES = [
 {sky:"#1a2636",floor:["#3b4039","#353a34","#48473d"],wall:"#222b33",trim:"#69746a",accent:"#d4b674"},
 {sky:"#1b2029",floor:["#36373d","#2c3036","#454750"],wall:"#171d26",trim:"#606678",accent:"#d8cbb1"},
 {sky:"#211c29",floor:["#39323c","#2d2834","#48404a"],wall:"#211a2a",trim:"#6c586f",accent:"#a8a0c9"},
 {sky:"#301c17",floor:["#40312c","#302621","#534038"],wall:"#241a17",trim:"#805144",accent:"#e59460"},
 {sky:"#171922",floor:["#31323b","#292b33","#40424e"],wall:"#191a22",trim:"#6c6d81",accent:"#bdac85"},
] as const
export const DAMAGE_RGB: Record<DamageType,string>={physical:"224,94,83",fire:"255,153,75",cold:"143,193,239",poison:"137,194,88",shadow:"186,137,231",lightning:"255,221,110"}
export function paletteFor(floor:number){return PALETTES[floor]??PALETTES[0]}
