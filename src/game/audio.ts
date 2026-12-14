let ctx: AudioContext | null = null

export function unlockAudio() {
  if (ctx) return
  const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
  if (!AC) return
  ctx = new AC()
}

export function blip(freq: number, dur = 0.08, gain = 0.04, type: OscillatorType = "square") {
  if (!ctx) return
  if (ctx.state === "suspended") void ctx.resume()
  const o = ctx.createOscillator()
  const g = ctx.createGain()
  o.type = type
  o.frequency.value = freq
  g.gain.value = gain
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur)
  o.connect(g)
  g.connect(ctx.destination)
  o.start()
  o.stop(ctx.currentTime + dur)
}
