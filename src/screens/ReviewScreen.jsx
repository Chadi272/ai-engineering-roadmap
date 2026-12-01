import { useState } from 'react'
import { QUESTIONS } from '../content/index.js'
import { todayStr } from '../backup.js'
import { useStore } from '../state.jsx'
import { go } from '../router.js'
import { Exercise } from '../components/Exercises.jsx'
import { Icon, PageHeader, ProgressBar } from '../components/ui.jsx'

export default function ReviewScreen() {
  const { state, dispatch, play } = useStore()
  const [queue, setQueue] = useState(null) // null = home, array = running a session
  const [pos, setPos] = useState(0)
  const [right, setRight] = useState(0)

  const known = Object.keys(state.review).filter((q) => QUESTIONS[q])
  const today = todayStr()
  const due = known.filter((q) => state.review[q].due <= today)

  const start = (list) => {
    play('click')
    setQueue([...list].sort(() => Math.random() - 0.5))
    setPos(0)
    setRight(0)
  }

  if (queue && pos >= queue.length) {
    return (
      <div className="screen narrow">
        <div className="celebrate pop">
          <span className="big-icon"><Icon name="check" size={36} /></span>
          <h1>Review done</h1>
          <p className="muted">{right} of {queue.length} right on the first try.</p>
          <p className="small muted">Questions you got wrong come back sooner. Questions you got right come back after a longer gap.</p>
        </div>
        <button className="btn primary block" onClick={() => setQueue(null)}>Back to Review</button>
      </div>
    )
  }

  if (queue) {
    const qid = queue[pos]
    const q = QUESTIONS[qid]
    return (
      <div className="screen">
        <div className="lesson-top">
          <button className="icon-btn" onClick={() => setQueue(null)} aria-label="Stop review"><Icon name="x" /></button>
          <ProgressBar value={pos} max={queue.length} label="Review progress" />
          <span className="small muted nowrap">{pos + 1} / {queue.length}</span>
        </div>
        <div className="narrow">
          <Exercise
            key={`${qid}-${pos}`}
            item={q.item}
            continueLabel={pos + 1 < queue.length ? 'Next question' : 'Finish'}
            onComplete={({ firstTry, revealed }) => {
              const ok = firstTry && !revealed
              dispatch({ type: 'review', qid, correct: ok })
              if (ok) setRight((r) => r + 1)
              setPos((p) => p + 1)
            }}
          />
        </div>
      </div>
    )
  }

  return (
    <div className="screen narrow">
      <PageHeader title="Review" sub="Questions come back at growing gaps so you keep what you learn." />
      {known.length === 0 ? (
        <section className="card empty">
          <h2>Finish a lesson to fill your review</h2>
          <p className="muted">Every question from the lessons you complete lands here and comes back at the right moment.</p>
          <button className="btn primary" onClick={() => go('/module/genai')}>Open Generative AI</button>
        </section>
      ) : (
        <>
          <div className="stat-grid">
            <div className="stat"><b>{due.length}</b><span>due now</span></div>
            <div className="stat"><b>{known.length}</b><span>in your review</span></div>
          </div>
          <button className="btn primary block" onClick={() => start(due)} disabled={due.length === 0}>
            {due.length ? `Review ${due.length} due now` : 'Nothing due right now'}
          </button>
          <button className="btn ghost block" onClick={() => start(known)}>Practice all {known.length} questions</button>
        </>
      )}
    </div>
  )
}
