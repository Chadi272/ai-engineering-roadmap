// Progress shape, validation and manual export/import (file or text code).
export const STORAGE_KEY = 'aier:v1'
export const INTERVALS = [0, 1, 3, 7, 16, 35] // review gaps in days, by box

const pad = (n) => String(n).padStart(2, '0')
export const fmtDay = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const todayStr = () => fmtDay(new Date())
export const addDays = (s, n) => {
  const d = new Date(`${s}T00:00:00`)
  d.setDate(d.getDate() + n)
  return fmtDay(d)
}
export const dayDiff = (a, b) => Math.round((new Date(`${b}T00:00:00`) - new Date(`${a}T00:00:00`)) / 86400000)

export const defaultState = () => ({
  version: 1,
  settings: { theme: 'system', textSize: 'normal', sound: true },
  points: 0,
  streak: { count: 0, last: null },
  lessons: {},
  challenges: {},
  review: {},
  notes: {},
  badges: {},
  stats: { reviewed: 0 },
})

const DAY = /^\d{4}-\d{2}-\d{2}$/
const SAFE_KEY = /^[A-Za-z0-9:._-]{1,80}$/
const BLOCKED = new Set(['__proto__', 'constructor', 'prototype'])
const okKey = (k) => SAFE_KEY.test(k) && !BLOCKED.has(k)
const int = (v, min, max, fallback) => (Number.isFinite(v) ? Math.min(max, Math.max(min, Math.floor(v))) : fallback)
const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v)

// Turn anything (stored data, an imported file) into a safe, complete state.
export function sanitize(raw) {
  const d = defaultState()
  if (!isObj(raw)) return d
  const out = d
  const st = isObj(raw.settings) ? raw.settings : {}
  out.settings = {
    theme: ['system', 'light', 'dark'].includes(st.theme) ? st.theme : 'system',
    textSize: ['small', 'normal', 'large'].includes(st.textSize) ? st.textSize : 'normal',
    sound: typeof st.sound === 'boolean' ? st.sound : true,
  }
  out.points = int(raw.points, 0, 1e9, 0)
  const sk = isObj(raw.streak) ? raw.streak : {}
  out.streak = { count: int(sk.count, 0, 100000, 0), last: DAY.test(sk.last || '') ? sk.last : null }
  for (const [k, v] of Object.entries(isObj(raw.lessons) ? raw.lessons : {})) {
    if (okKey(k) && isObj(v)) out.lessons[k] = { done: true, date: DAY.test(v.date || '') ? v.date : todayStr(), points: int(v.points, 0, 100000, 0) }
  }
  for (const [k, v] of Object.entries(isObj(raw.challenges) ? raw.challenges : {})) {
    if (okKey(k) && isObj(v)) {
      out.challenges[k] = {
        done: v.done === true,
        kind: v.kind === 'detective' ? 'detective' : 'builder',
        date: DAY.test(v.date || '') ? v.date : todayStr(),
        points: int(v.points, 0, 100000, 0),
      }
    }
  }
  for (const [k, v] of Object.entries(isObj(raw.review) ? raw.review : {})) {
    if (okKey(k) && isObj(v)) out.review[k] = { box: int(v.box, 0, INTERVALS.length - 1, 0), due: DAY.test(v.due || '') ? v.due : todayStr() }
  }
  for (const [k, v] of Object.entries(isObj(raw.notes) ? raw.notes : {})) {
    if (okKey(k) && Array.isArray(v)) out.notes[k] = v.filter((x) => typeof x === 'string' && x.length <= 120).slice(0, 100)
  }
  for (const [k, v] of Object.entries(isObj(raw.badges) ? raw.badges : {})) {
    if (okKey(k) && typeof v === 'string' && DAY.test(v)) out.badges[k] = v
  }
  out.stats = { reviewed: int(isObj(raw.stats) ? raw.stats.reviewed : 0, 0, 1e9, 0) }
  return out
}

export function loadState() {
  try {
    const txt = localStorage.getItem(STORAGE_KEY)
    if (txt) return sanitize(JSON.parse(txt))
  } catch {
    // storage blocked or corrupted: start fresh
  }
  return defaultState()
}

export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // ignore: the app still works for this session
  }
}

const APP_ID = 'ai-engineering-roadmap'

export const makeExportObject = (state) => ({ app: APP_ID, version: 1, exportedAt: new Date().toISOString(), state })
export const makeExportText = (state) => JSON.stringify(makeExportObject(state), null, 2)

// Short text code that can be pasted on the other device.
export function makeCode(state) {
  const json = JSON.stringify(makeExportObject(state))
  const bytes = new TextEncoder().encode(json)
  let bin = ''
  bytes.forEach((b) => (bin += String.fromCharCode(b)))
  return `AIER1.${btoa(bin)}`
}

export function parseImport(text) {
  const t = (text || '').trim()
  if (!t) return { ok: false, error: 'Nothing to import. Choose a file or paste a code first.' }
  let obj
  try {
    if (t.startsWith('AIER1.')) {
      const bin = atob(t.slice(6))
      const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0))
      obj = JSON.parse(new TextDecoder().decode(bytes))
    } else {
      obj = JSON.parse(t)
    }
  } catch {
    return { ok: false, error: "That doesn't look like a progress file or code from this app." }
  }
  if (!isObj(obj) || obj.app !== APP_ID || !isObj(obj.state)) {
    return { ok: false, error: "That file isn't a progress backup from AI Engineering Roadmap." }
  }
  return { ok: true, state: sanitize(obj.state) }
}

export function downloadExport(state) {
  const blob = new Blob([makeExportText(state)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `ai-engineering-roadmap-progress-${todayStr()}.json`
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
