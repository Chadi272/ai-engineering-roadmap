// Small synthesized sound effects (no audio files). Browsers only allow sound after a first tap,
// so the audio context is created lazily on the first effect.
let ctx = null

function getCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext
    if (!AC) return null
    ctx = new AC()
  }
  if (ctx.state === 'suspended') ctx.resume()
  return ctx
}

function tone(c, freq, start, dur, type = 'sine', gain = 0.07) {
  const o = c.createOscillator()
  const g = c.createGain()
  o.type = type
  o.frequency.setValueAtTime(freq, c.currentTime + start)
  g.gain.setValueAtTime(0.0001, c.currentTime + start)
  g.gain.exponentialRampToValueAtTime(gain, c.currentTime + start + 0.015)
  g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + start + dur)
  o.connect(g).connect(c.destination)
  o.start(c.currentTime + start)
  o.stop(c.currentTime + start + dur + 0.05)
}

const EFFECTS = {
  click: (c) => tone(c, 520, 0, 0.06, 'triangle', 0.04),
  correct: (c) => {
    tone(c, 523.25, 0, 0.12)
    tone(c, 783.99, 0.1, 0.2)
  },
  wrong: (c) => {
    tone(c, 220, 0, 0.18, 'sawtooth', 0.04)
    tone(c, 196, 0.12, 0.22, 'sawtooth', 0.04)
  },
  pin: (c) => tone(c, 660, 0, 0.09, 'square', 0.03),
  complete: (c) => {
    ;[523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(c, f, i * 0.1, 0.22))
  },
  badge: (c) => {
    ;[784, 988, 1175].forEach((f, i) => tone(c, f, i * 0.08, 0.2, 'triangle', 0.06))
  },
}

export function play(name, enabled = true) {
  if (!enabled) return
  try {
    const c = getCtx()
    if (c && EFFECTS[name]) EFFECTS[name](c)
  } catch {
    // sound is optional
  }
}
