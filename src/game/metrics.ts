// Local gameplay counters; no external telemetry or account integration.
export type RunMetrics = {
  activeSeconds: number
  kills: number
  guardians: number
  bosses: number
  damageTaken: number
  deaths: number
  retreats: number
  dodges: number
  potions: number
  goldCollected: number
}
export function freshMetrics(): RunMetrics {
  return {activeSeconds:0,kills:0,guardians:0,bosses:0,damageTaken:0,deaths:0,retreats:0,dodges:0,potions:0,goldCollected:0}
}
export const METRIC_KEYS = Object.keys(freshMetrics()) as (keyof RunMetrics)[]
export function validMetrics(value: unknown): value is RunMetrics {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false
  const v = value as Record<string,unknown>
  return METRIC_KEYS.every(k => typeof v[k] === "number" && Number.isFinite(v[k]) && (v[k] as number) >= 0)
}
