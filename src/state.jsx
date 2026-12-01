import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState } from 'react'
import { INTERVALS, addDays, dayDiff, defaultState, loadState, sanitize, saveState, todayStr } from './backup.js'
import { play as playSound } from './sound.js'

export const BADGES = [
  { id: 'first-lesson', name: 'First lesson', desc: 'Finish your first lesson.', test: (s) => Object.keys(s.lessons).length >= 1 },
  { id: 'first-build', name: 'First build', desc: 'Pass a Builder challenge.', test: (s) => Object.values(s.challenges).some((c) => c.done && c.kind === 'builder') },
  { id: 'case-closed', name: 'Case closed', desc: 'Solve a Detective case.', test: (s) => Object.values(s.challenges).some((c) => c.done && c.kind === 'detective') },
  { id: 'streak-3', name: '3-day streak', desc: 'Practice three days in a row.', test: (s) => s.streak.count >= 3 },
  { id: 'reviewer', name: 'Good memory', desc: 'Answer 10 review questions.', test: (s) => s.stats.reviewed >= 10 },
  { id: 'points-100', name: '100 points', desc: 'Earn 100 points.', test: (s) => s.points >= 100 },
]

// Counts a day of practice towards the streak.
function touchStreak(state) {
  const today = todayStr()
  const { count, last } = state.streak
  if (last === today) return state.streak
  if (last && dayDiff(last, today) === 1) return { count: count + 1, last: today }
  return { count: 1, last: today }
}

function withBadges(state) {
  const badges = { ...state.badges }
  for (const b of BADGES) if (!badges[b.id] && b.test(state)) badges[b.id] = todayStr()
  return { ...state, badges }
}

function reducer(state, a) {
  switch (a.type) {
    case 'setting':
      return { ...state, settings: { ...state.settings, [a.key]: a.value } }
    case 'lesson': {
      const already = state.lessons[a.id]
      const review = { ...state.review }
      const tomorrow = addDays(todayStr(), 1)
      for (const q of a.qids) if (!review[q]) review[q] = { box: 1, due: tomorrow }
      const next = { ...state, review }
      if (!already) {
        next.lessons = { ...state.lessons, [a.id]: { done: true, date: todayStr(), points: a.points } }
        next.points = state.points + a.points
        next.streak = touchStreak(state)
      }
      return withBadges(next)
    }
    case 'challenge': {
      const prev = state.challenges[a.id]
      if (prev && prev.done) return state
      const gain = a.points
      return withBadges({
        ...state,
        challenges: { ...state.challenges, [a.id]: { done: a.done, kind: a.kind, date: todayStr(), points: (prev ? prev.points : 0) + gain } },
        points: state.points + gain,
        streak: touchStreak(state),
      })
    }
    case 'review': {
      const cur = state.review[a.qid] || { box: 0, due: todayStr() }
      const box = a.correct ? Math.min(INTERVALS.length - 1, cur.box + 1) : 0
      const due = a.correct ? addDays(todayStr(), INTERVALS[box]) : addDays(todayStr(), 1)
      return withBadges({
        ...state,
        review: { ...state.review, [a.qid]: { box, due } },
        stats: { reviewed: state.stats.reviewed + 1 },
        points: state.points + (a.correct ? 5 : 0),
        streak: touchStreak(state),
      })
    }
    case 'note': {
      const list = state.notes[a.caseId] || []
      const has = list.includes(a.clueId)
      return { ...state, notes: { ...state.notes, [a.caseId]: has ? list.filter((x) => x !== a.clueId) : [...list, a.clueId] } }
    }
    case 'replace':
      return withBadges(sanitize(a.state))
    case 'reset':
      return { ...defaultState(), settings: state.settings }
    default:
      return state
  }
}

const Ctx = createContext(null)
export const useStore = () => useContext(Ctx)

export function StoreProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, undefined, loadState)
  const [toasts, setToasts] = useState([])
  const toastId = useRef(0)
  const seenBadges = useRef(new Set(Object.keys(state.badges)))

  // Save on every change.
  useEffect(() => {
    saveState(state)
  }, [state])

  // Apply theme and text size to the page.
  useEffect(() => {
    const root = document.documentElement
    if (state.settings.theme === 'system') root.removeAttribute('data-theme')
    else root.setAttribute('data-theme', state.settings.theme)
    root.setAttribute('data-text', state.settings.textSize)
  }, [state.settings.theme, state.settings.textSize])

  const soundOn = state.settings.sound
  const play = useCallback((name) => playSound(name, soundOn), [soundOn])

  const flash = useCallback((text, kind = 'info') => {
    const id = ++toastId.current
    setToasts((t) => [...t.slice(-2), { id, text, kind }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 2600)
  }, [])

  // Announce new badges.
  useEffect(() => {
    for (const id of Object.keys(state.badges)) {
      if (!seenBadges.current.has(id)) {
        seenBadges.current.add(id)
        const b = BADGES.find((x) => x.id === id)
        if (b) {
          flash(`Badge unlocked: ${b.name}`, 'badge')
          playSound('badge', soundOn)
        }
      }
    }
  }, [state.badges, flash, soundOn])

  const value = useMemo(() => ({ state, dispatch, play, flash, toasts }), [state, play, flash, toasts])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
