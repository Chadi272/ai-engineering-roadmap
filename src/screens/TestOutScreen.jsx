import { useMemo, useState } from 'react'
import { buildTestOut, PER_TOPIC } from '../content/testout.js'
import { qidOf } from '../content/index.js'
import { getModule } from '../content/modules.js'
import { useStore } from '../state.jsx'
import { back, go } from '../router.js'
import { Exercise } from '../components/Exercises.jsx'
import { Icon, PageHeader, ProgressBar } from '../components/ui.jsx'

export default function TestOutScreen({ id }) {
  const { state, dispatch } = useStore()
  const m = getModule(id)
  const check = useMemo(() => buildTestOut(id), [id])
  const flat = useMemo(
    () => (check ? check.topics.flatMap((t) => t.questions.map((q) => ({ ...q, topicId: t.id, topicName: t.name }))) : []),
    [check],
  )

  const [i, setI] = useState(0)
  const [results, setResults] = useState({}) // topicId -> array of booleans
  const [done, setDone] = useState(false)

  if (!m || !check || flat.length === 0) {
    return (
      <div className="screen">
        <PageHeader title="Test-out check" sub="Not available for this module yet." onBack={() => go('/')} />
      </div>
    )
  }

  const onComplete = ({ firstTry, revealed }) => {
    const q = flat[i]
    const passed = !!firstTry && !revealed
    setResults((r) => ({ ...r, [q.topicId]: [...(r[q.topicId] || []), passed] }))
    if (i + 1 < flat.length) setI(i + 1)
    else setDone(true)
  }

  if (done) {
    const passedTopics = check.topics.filter((t) => {
      const r = results[t.id] || []
      return r.length === t.questions.length && r.every(Boolean)
    })
    const skippable = passedTopics.flatMap((t) => t.lessonIds).filter((lid) => !state.lessons[lid])
    const total = check.topics.length

    const skip = () => {
      for (const t of passedTopics) {
        for (const lid of t.lessonIds) {
          if (state.lessons[lid]) continue
          dispatch({ type: 'lesson', id: lid, points: 0, qids: [] })
        }
      }
      go(`/module/${id}`)
    }

    return (
      <div className="screen">
        <PageHeader title="Test-out result" sub={`${m.num}. ${m.name}`} onBack={() => go(`/module/${id}`)} />
        <section className="card">
          <h2>{passedTopics.length} of {total} topics passed</h2>
          <p className="muted">
            A topic passes when both of its questions are right first time. Passing marks its lessons as known, so they stop
            appearing as unfinished. You can still open any of them whenever you like, and the boss levels always count.
          </p>
        </section>

        <h2 className="section-title">By topic</h2>
        <div className="list">
          {check.topics.map((t) => {
            const r = results[t.id] || []
            const ok = r.length === t.questions.length && r.every(Boolean)
            return (
              <div key={t.id} className="list-row soon">
                <span className={`row-icon ${ok ? 'done' : ''}`}><Icon name={ok ? 'check' : 'x'} size={18} /></span>
                <span className="grow">
                  <span className="row-title">{t.name}</span>
                  <span className="row-sub">
                    {r.filter(Boolean).length} of {t.questions.length} right first time ·{' '}
                    {ok ? `${t.lessonIds.length} lessons can be skipped` : 'worth working through'}
                  </span>
                </span>
              </div>
            )
          })}
        </div>

        <div className="row stack-mobile">
          {skippable.length > 0 && (
            <button className="btn primary grow" onClick={skip}>
              Mark {skippable.length} lesson{skippable.length === 1 ? '' : 's'} as known
            </button>
          )}
          <button className="btn ghost" onClick={() => go(`/module/${id}`)}>
            {skippable.length > 0 ? 'No thanks, keep them' : 'Back to the module'}
          </button>
        </div>
      </div>
    )
  }

  const q = flat[i]
  return (
    <div className="screen lesson">
      <div className="lesson-top">
        <button className="icon-btn" onClick={() => back(`/module/${id}`)} aria-label="Leave the check"><Icon name="x" /></button>
        <ProgressBar value={i} max={flat.length} label="Check progress" />
        <span className="small muted nowrap">{i + 1} / {flat.length}</span>
      </div>
      <div className="lesson-grid pop" key={i}>
        <section className="card">
          <span className="tag">{q.topicName}</span>
          <p className="small muted">
            Answer from what you already know. There is no teaching here: that is the point. Both questions in a topic must be
            right first time for it to pass.
          </p>
        </section>
        <Exercise
          key={`${id}-${i}`}
          item={q.exercise}
          onComplete={onComplete}
          continueLabel={i + 1 < flat.length ? 'Next question' : 'See the result'}
        />
      </div>
    </div>
  )
}

export { PER_TOPIC }
