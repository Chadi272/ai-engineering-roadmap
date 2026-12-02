import { useState } from 'react'
import { QUESTIONS } from '../content/index.js'
import { todayStr } from '../backup.js'
import { useStore } from '../state.jsx'
import { go } from '../router.js'
import { Exercise } from '../components/Exercises.jsx'
import { TeachBlocks } from '../components/Teach.jsx'
import { Deep, Icon, PageHeader, ProgressBar } from '../components/ui.jsx'

// One sitting, so a review never turns into hundreds of questions in a row.
const SESSION = 20

export default function ReviewScreen() {
  const { state, dispatch, play } = useStore()
  const [queue, setQueue] = useState(null) // null = home, array = running a session
  const [pos, setPos] = useState(0)
  const [right, setRight] = useState(0)

  const known = Object.keys(state.review).filter((q) => QUESTIONS[q])
  const today = todayStr()
  const due = known.filter((q) => state.review[q].due <= today)
  // The ones waiting longest come first, so nothing sits due for weeks.
  const oldestFirst = [...due].sort((a, b) => (state.review[a].due < state.review[b].due ? -1 : 1))

  const start = (list) => {
    play('click')
    setQueue([...list].sort(() => Math.random() - 0.5).slice(0, SESSION))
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
          {q.teach && (
            <Deep title={`Remind me: ${q.teach.title}`}>
              <p className="small muted">From the lesson "{q.lessonTitle}". Trying to recall it first is what makes the review work.</p>
              <TeachBlocks blocks={q.teach.blocks} />
            </Deep>
          )}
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
          <button className="btn primary" onClick={() => go('/module/foundation')}>Start with Foundation</button>
        </section>
      ) : (
        <>
          <div className="stat-grid">
            <div className="stat"><b>{due.length}</b><span>due now</span></div>
            <div className="stat"><b>{known.length}</b><span>in your review</span></div>
          </div>
          <button className="btn primary block" onClick={() => start(oldestFirst.slice(0, SESSION))} disabled={due.length === 0}>
            {due.length ? `Review ${Math.min(due.length, SESSION)} due now` : 'Nothing due right now'}
          </button>
          <button className="btn ghost block" onClick={() => start(known)}>Practice {Math.min(known.length, SESSION)} at random</button>
          <p className="small muted center">
            {due.length > SESSION
              ? `${due.length} are due in total. A session is ${SESSION} questions, longest-waiting first, so come back for the rest.`
              : `A session is at most ${SESSION} questions.`}
          </p>
        </>
      )}
    </div>
  )
}
