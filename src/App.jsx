import { useEffect, useState } from 'react'
import { useRoute } from './router.js'
import { useStore } from './state.jsx'
import { Icon } from './components/ui.jsx'
import MapScreen from './screens/MapScreen.jsx'
import ModuleScreen from './screens/ModuleScreen.jsx'
import LessonScreen from './screens/LessonScreen.jsx'
import BuilderScreen from './screens/BuilderScreen.jsx'
import DetectiveScreen from './screens/DetectiveScreen.jsx'
import ReviewScreen from './screens/ReviewScreen.jsx'
import ProgressScreen from './screens/ProgressScreen.jsx'
import LibraryScreen from './screens/LibraryScreen.jsx'
import SettingsScreen from './screens/SettingsScreen.jsx'
import MoreScreen from './screens/MoreScreen.jsx'
import TestOutScreen from './screens/TestOutScreen.jsx'

function Splash({ onDone }) {
  const [leaving, setLeaving] = useState(false)
  useEffect(() => {
    const t1 = setTimeout(() => setLeaving(true), 2300)
    const t2 = setTimeout(onDone, 2800)
    return () => {
      clearTimeout(t1)
      clearTimeout(t2)
    }
  }, [onDone])
  return (
    <div className={`splash ${leaving ? 'leaving' : ''}`} onClick={onDone} role="presentation">
      <svg className="splash-logo" viewBox="0 0 120 120" aria-hidden="true">
        <g className="splash-lines">
          <line x1="34" y1="30" x2="84" y2="48" />
          <line x1="84" y1="48" x2="36" y2="74" />
          <line x1="36" y1="74" x2="82" y2="96" />
        </g>
        <rect className="n1" x="22" y="18" width="24" height="24" rx="4" transform="rotate(45 34 30)" />
        <rect className="n2" x="68" y="32" width="32" height="32" rx="4" transform="rotate(45 84 48)" />
        <rect className="n3" x="26" y="64" width="20" height="20" rx="3" transform="rotate(45 36 74)" />
        <rect className="n3" x="72" y="86" width="20" height="20" rx="3" transform="rotate(45 82 96)" />
      </svg>
      <h1>AI Engineering Roadmap</h1>
      <p className="by">by Chadi Ghosn</p>
      <p className="tap">Tap to start</p>
    </div>
  )
}

const NAV = [
  { path: '/', label: 'Map', icon: 'map' },
  { path: '/review', label: 'Review', icon: 'review' },
  { path: '/progress', label: 'Progress', icon: 'progress' },
  { path: '/library', label: 'Library', icon: 'library', desktopOnly: true },
  { path: '/settings', label: 'Settings', icon: 'settings', desktopOnly: true },
]
const TABS = [
  { path: '/', label: 'Map', icon: 'map', match: (p) => p === '/' || p.startsWith('/module') },
  { path: '/review', label: 'Review', icon: 'review', match: (p) => p === '/review' },
  { path: '/progress', label: 'Progress', icon: 'progress', match: (p) => p === '/progress' },
  { path: '/more', label: 'More', icon: 'more', match: (p) => ['/more', '/library', '/settings'].includes(p) },
]

function Screen({ path }) {
  const parts = path.split('/').filter(Boolean)
  const [head, arg] = parts
  switch (head) {
    case undefined: return <MapScreen />
    case 'module': return <ModuleScreen id={arg} />
    case 'testout': return <TestOutScreen id={arg} />
    case 'lesson': return <LessonScreen id={arg} />
    case 'builder': return <BuilderScreen id={arg} />
    case 'case': return <DetectiveScreen id={arg} />
    case 'review': return <ReviewScreen />
    case 'progress': return <ProgressScreen />
    case 'library': return <LibraryScreen />
    case 'settings': return <SettingsScreen />
    case 'more': return <MoreScreen />
    default: return <MapScreen />
  }
}

export default function App() {
  const path = useRoute()
  const { state, dispatch, toasts } = useStore()
  const [splash, setSplash] = useState(true)
  const focus = /^\/(lesson|builder|case|testout)\//.test(path)
  const soundOn = state.settings.sound

  return (
    <>
      {splash && <Splash onDone={() => setSplash(false)} />}
      <div className={`app ${focus ? 'focus' : ''}`}>
        <aside className="sidebar" aria-label="Main navigation">
          <div className="brand">
            <Icon name="diamond" size={22} />
            <span>AI Engineering Roadmap</span>
          </div>
          <nav>
            {NAV.map((n) => {
              const active = n.path === '/' ? path === '/' || path.startsWith('/module') || focus : path === n.path
              return (
                <a key={n.path} href={`#${n.path}`} className={`side-link ${active ? 'active' : ''}`} aria-current={active ? 'page' : undefined}>
                  <Icon name={n.icon} size={20} /> {n.label}
                </a>
              )
            })}
          </nav>
          <p className="side-sign">by Chadi Ghosn</p>
        </aside>

        <div className="main">
          <header className="topbar">
            <span className="topbar-title">AI Engineering Roadmap</span>
            <button
              className="icon-btn"
              aria-label={soundOn ? 'Mute sound effects' : 'Turn sound effects on'}
              aria-pressed={!soundOn}
              onClick={() => {
                dispatch({ type: 'setting', key: 'sound', value: !soundOn })
              }}
            >
              <Icon name={soundOn ? 'volume' : 'mute'} />
            </button>
          </header>
          <main id="content" key={path} className="fade-in">
            <Screen path={path} />
          </main>
        </div>

        {!focus && (
          <nav className="tabbar" aria-label="Main navigation">
            {TABS.map((t) => {
              const active = t.match(path)
              return (
                <a key={t.path} href={`#${t.path}`} className={`tab ${active ? 'active' : ''}`} aria-current={active ? 'page' : undefined}>
                  <Icon name={t.icon} size={22} />
                  <span>{t.label}</span>
                </a>
              )
            })}
          </nav>
        )}
      </div>

      <div className="toasts" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast ${t.kind} pop`}>{t.text}</div>
        ))}
      </div>
    </>
  )
}
