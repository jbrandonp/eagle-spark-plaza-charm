export type GameSettings = { thick: boolean; useHitstop: boolean; reduceMotion: boolean; sfx: boolean; music: boolean; volume: number }
export const DEFAULT_SETTINGS: GameSettings = {thick:false,useHitstop:true,reduceMotion:false,sfx:true,music:false,volume:0.6}
export const SETTINGS_KEY = "sota-settings-v1"
export function parseSettings(raw: string | null): GameSettings {
  try {
    const v = JSON.parse(raw ?? "{}")
    if (!v || typeof v !== "object") return {...DEFAULT_SETTINGS}
    const result = {...DEFAULT_SETTINGS}
    for (const k of ["thick","useHitstop","reduceMotion","sfx","music"] as const) if(typeof v[k]==="boolean") result[k]=v[k]
    if(typeof v.volume==="number"&&Number.isFinite(v.volume))result.volume=Math.max(0,Math.min(1,v.volume))
    return result
  } catch { return {...DEFAULT_SETTINGS} }
}
