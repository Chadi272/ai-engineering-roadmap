import { MODULES, moduleLessonCount } from '../content/modules.js'
import { readyItems } from '../content/index.js'
import { useStore } from '../state.jsx'
import { go } from '../router.js'
import { Icon } from '../components/ui.jsx'

const POS = MODULES.map((_, i) => ({ x: i % 2 === 0 ? 92 : 268, y: 76 + i * 100 }))

export default function MapScreen() {
  const { state, play } = useStore()
  const status = (m) => {
    const items = readyItems(m.id, state)
    const planned = moduleLessonCount(m) + 4
    if (items.length === 0) return { kind: 'soon', text: 'Not written yet' }
    if (items.length >= planned && items.every((i) => i.done)) return { kind: 'done', text: 'Complete' }
    return { kind: 'ready', text: `${items.length} of ${planned} written` }
  }
  return (
    <div className="screen map-screen">
      <div className="map-head">
        <div>
          <h1>Neural map</h1>
          <p className="muted">Six modules. Tap one to open it.</p>
        </div>
        <div className="chips">
          <span className="chip" title="Daily streak"><Icon name="flame" size={16} /> {state.streak.count}</span>
          <span className="chip" title="Points"><Icon name="star" size={16} /> {state.points}</span>
        </div>
      </div>
      <svg className="neural" viewBox="0 0 360 640" role="group" aria-label="Map of the six modules">
        {POS.slice(0, -2).map((p, i) => (
          <line key={`x${i}`} className="link cross" x1={p.x} y1={p.y} x2={POS[i + 2].x} y2={POS[i + 2].y} />
        ))}
        {POS.slice(0, -1).map((p, i) => (
          <line key={`m${i}`} className="link" x1={p.x} y1={p.y} x2={POS[i + 1].x} y2={POS[i + 1].y} />
        ))}
        {MODULES.map((m, i) => {
          const { x, y } = POS[i]
          const st = status(m)
          const r = st.kind === 'ready' ? 25 : 21
          const left = i % 2 === 0
          const open = () => {
            play('click')
            go(`/module/${m.id}`)
          }
          return (
            <g
              key={m.id}
              className={`node ${st.kind}`}
              role="link"
              tabIndex={0}
              aria-label={`Module ${m.num}: ${m.name}. ${st.text}.`}
              onClick={open}
              onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), open())}
            >
              {st.kind === 'ready' && <rect className="pulse" x={x - r} y={y - r} width={r * 2} height={r * 2} rx="5" transform={`rotate(45 ${x} ${y})`} />}
              <rect className="diamond" x={x - r * 0.72} y={y - r * 0.72} width={r * 1.44} height={r * 1.44} rx="4" transform={`rotate(45 ${x} ${y})`} />
              <text className="num" x={x} y={y + 5} textAnchor="middle">{m.num}</text>
              <text className="label" x={left ? x + r + 14 : x - r - 14} y={y - 2} textAnchor={left ? 'start' : 'end'}>{m.name}</text>
              <text className="sub" x={left ? x + r + 14 : x - r - 14} y={y + 15} textAnchor={left ? 'start' : 'end'}>{st.text}</text>
            </g>
          )
        })}
      </svg>
      <p className="legend muted small">
        <span className="dot ready" /> being written <span className="dot done" /> complete <span className="dot soon" /> not written yet
      </p>
      <p className="signature center">AI Engineering Roadmap · by Chadi Ghosn</p>
    </div>
  )
}
