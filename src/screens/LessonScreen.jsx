import { useEffect, useState } from 'react'
import { LESSONS, qidOf } from '../content/index.js'
import { getModule } from '../content/modules.js'
import { useStore } from '../state.jsx'
import { back, go } from '../router.js'
import { Exercise } from '../components/Exercises.jsx'
import { DataTable, Diagram, Flow } from '../components/Diagrams.jsx'
import { Code, Deep, GoDeeper, Icon, PageHeader, ProgressBar, rich } from '../components/ui.jsx'

function Teach({ teach }) {
  return (
    <article className="teach">
      <h2>{teach.title}</h2>
      {teach.blocks.map((b, i) => {
        if (b.t === 'p') return <p key={i}>{rich(b.text)}</p>
        if (b.t === 'code') return <Code key={i}>{b.code}</Code>
        if (b.t === 'diagram') return <Diagram key={i} name={b.name} />
        if (b.t === 'flow') return <Flow key={i} steps={b.steps} />
        if (b.t === 'table') return <DataTable key={i} head={b.head} rows={b.rows} />
        if (b.t === 'list') return <ul key={i} className="bullets">{b.items.map((it, k) => <li key={k}>{rich(it)}</li>)}</ul>
        if (b.t === 'callout') return <p key={i} className="callout"><Icon name="info" size={18} /> <span>{rich(b.text)}</span></p>
        return null
      })}
      {teach.deepDive && (
        <Deep>
          {teach.deepDive.map((t, i) => <p key={i}>{rich(t)}</p>)}
        </Deep>
      )}
      <GoDeeper links={teach.goDeeper} />
    </article>
  )
}

export default function LessonScreen({ id }) {
  const lesson = LESSONS[id]
  const { state, dispatch, play, flash } = useStore()
  const [i, setI] = useState(0)
  const [earned, setEarned] = useState(0)
  const [firstTries, setFirstTries] = useState(0)
  const [finished, setFinished] = useState(false)
  // Remembered at the start: finishing the lesson changes the saved state, but points are decided by this.
  const [alreadyDone] = useState(() => !!state.lessons[id])

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [i, finished])

  if (!lesson) return <div className="screen"><PageHeader title="Lesson not found" onBack={() => back('/')} /></div>
  const mod = getModule(lesson.module)
  const total = lesson.pieces.length

  const onComplete = ({ firstTry, revealed }) => {
    const pts = revealed ? 0 : firstTry ? 10 : 5
    const sum = earned + pts
    const ft = firstTries + (firstTry ? 1 : 0)
    setEarned(sum)
    setFirstTries(ft)
    if (i + 1 < total) return setI(i + 1)
    const bonus = alreadyDone ? 0 : 20
    dispatch({ type: 'lesson', id, points: sum + bonus, qids: lesson.pieces.map((p) => qidOf(id, p.exercise)) })
    if (!alreadyDone) flash(`Lesson complete: +${sum + bonus} points`, 'points')
    play('complete')
    setFinished(true)
  }

  if (finished) {
    const gained = alreadyDone ? 0 : earned + 20
    return (
      <div className="screen narrow">
        <div className="celebrate pop">
          <span className="big-icon"><Icon name="check" size={36} /></span>
          <h1>Lesson complete</h1>
          <p className="muted">{lesson.title}</p>
          <p className="points-line"><Icon name="star" size={18} /> {alreadyDone ? 'Points are only awarded the first time you finish a lesson.' : `+${gained} points`}</p>
          <p className="small muted">You got {firstTries} of {total} on the first try. All {total} questions are now in your Review.</p>
        </div>
        <section className="card">
          <h2>What you learned</h2>
          <ul className="bullets">
            {lesson.summary.map((s, k) => <li key={k}>{rich(s)}</li>)}
          </ul>
        </section>
        <GoDeeper links={lesson.goDeeper} />
        <div className="row stack-mobile">
          <button className="btn primary grow" onClick={() => go(`/module/${lesson.module}`)}>Back to {mod?.name}</button>
          <button className="btn ghost" onClick={() => go('/review')}>Open Review</button>
        </div>
      </div>
    )
  }

  const piece = lesson.pieces[i]
  return (
    <div className="screen lesson">
      <div className="lesson-top">
        <button className="icon-btn" onClick={() => back(`/module/${lesson.module}`)} aria-label="Leave lesson"><Icon name="x" /></button>
        <ProgressBar value={i} max={total} label="Lesson progress" />
        <span className="small muted nowrap">{i + 1} / {total}</span>
      </div>
      <div className="lesson-grid pop" key={i}>
        <Teach teach={piece.teach} />
        <Exercise key={`${id}-${i}`} item={piece.exercise} onComplete={onComplete} continueLabel={i + 1 < total ? 'Continue' : 'Finish lesson'} />
      </div>
    </div>
  )
}
