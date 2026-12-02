import { BOSSES, MODULES, moduleLessonCount } from '../content/modules.js'
import { moduleProgress } from '../content/index.js'
import { BADGES, useStore } from '../state.jsx'
import { Icon, PageHeader, ProgressBar } from '../components/ui.jsx'

export default function ProgressScreen() {
  const { state } = useStore()
  const lessons = Object.keys(state.lessons).length
  const challenges = Object.values(state.challenges).filter((c) => c.done).length
  return (
    <div className="screen narrow">
      <PageHeader title="Progress" sub="Your points, streak and badges." />
      <div className="stat-grid four">
        <div className="stat"><b>{state.points}</b><span>points</span></div>
        <div className="stat"><b>{state.streak.count}</b><span>day streak</span></div>
        <div className="stat"><b>{lessons}</b><span>lessons</span></div>
        <div className="stat"><b>{challenges}</b><span>boss levels</span></div>
      </div>

      <h2 className="section-title">Badges</h2>
      <div className="badges">
        {BADGES.map((b) => {
          const got = state.badges[b.id]
          return (
            <div key={b.id} className={`badge ${got ? 'got' : ''}`}>
              <span className="badge-icon"><Icon name={got ? 'star' : 'lock'} size={20} /></span>
              <b>{b.name}</b>
              <span className="small muted">{got ? `Earned ${got}` : b.desc}</span>
            </div>
          )
        })}
      </div>

      <h2 className="section-title">By module</h2>
      <p className="small muted">Every lesson and boss level in the module counts. Topics you pass in a test-out check count as done.</p>
      <div className="list">
        {MODULES.map((m) => {
          const bossIds = [...BOSSES[m.id].builder, ...BOSSES[m.id].detective].map((b) => b.id)
          const p = moduleProgress(m, state, moduleLessonCount(m), bossIds)
          const done = p.lessonsDone + p.bossesDone
          const total = p.lessonsTotal + p.bossesTotal
          return (
            <div key={m.id} className="mod-progress">
              <div className="row between">
                <b>{m.num}. {m.name}</b>
                <span className="small muted">{p.lessonsDone} of {p.lessonsTotal} lessons · {p.bossesDone} of {p.bossesTotal} boss levels</span>
              </div>
              <ProgressBar value={done} max={total} label={`${m.name} progress`} />
            </div>
          )
        })}
      </div>
    </div>
  )
}
