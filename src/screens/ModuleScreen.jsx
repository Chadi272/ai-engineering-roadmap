import { BOSSES, getModule } from '../content/modules.js'
import { BUILDERS, CASES, LESSONS } from '../content/index.js'
import { buildTestOut, PER_TOPIC } from '../content/testout.js'
import { useStore } from '../state.jsx'
import { back, go } from '../router.js'
import { Icon, PageHeader } from '../components/ui.jsx'

function Row({ icon, title, sub, route, done, soon }) {
  const inner = (
    <>
      <span className={`row-icon ${done ? 'done' : soon ? 'soon' : ''}`}><Icon name={done ? 'check' : icon} size={18} /></span>
      <span className="grow">
        <span className="row-title">{title}</span>
        {sub && <span className="row-sub">{sub}</span>}
      </span>
      {!soon && <Icon name="chevron" size={18} className="muted" />}
    </>
  )
  if (soon) return <div className="list-row soon">{inner}</div>
  return (
    <button className="list-row" onClick={() => go(route)}>
      {inner}
    </button>
  )
}

export default function ModuleScreen({ id }) {
  const { state } = useStore()
  const m = getModule(id)
  if (!m) return <div className="screen"><PageHeader title="Module not found" onBack={() => back('/')} /></div>
  const boss = BOSSES[m.id]
  const bossIds = [...boss.builder, ...boss.detective].map((b) => b.id)
  const written = m.topics.reduce((n, t) => n + t.lessons.filter((l) => LESSONS[l.id]).length, 0)
  const lessonsDone = m.topics.reduce((n, t) => n + t.lessons.filter((l) => LESSONS[l.id] && state.lessons[l.id]).length, 0)
  const bossesDone = bossIds.filter((b) => state.challenges[b]?.done).length
  const testOut = buildTestOut(m.id)
  const topicComplete = (t) => {
    const ls = t.lessons.filter((l) => LESSONS[l.id])
    return ls.length > 0 && ls.every((l) => state.lessons[l.id])
  }
  // Open the topic you are on, so the page is not six long lists at once.
  const openTopic = (m.topics.find((t) => !topicComplete(t)) || m.topics[0])?.id

  const bossRow = (kind, b, n) => {
    const data = kind === 'builder' ? BUILDERS[b.id] : CASES[b.id]
    const icon = kind === 'builder' ? 'wrench' : 'case'
    if (!data) return <Row key={b.id} icon={icon} title={b.title} sub={`Not written yet. ${b.blurb}`} soon />
    return (
      <Row
        key={b.id}
        icon={icon}
        title={data.title}
        sub={`${kind === 'builder' ? 'Builder' : 'Detective'} · about ${data.minutes} min`}
        route={kind === 'builder' ? `/builder/${b.id}` : `/case/${b.id}`}
        done={!!state.challenges[b.id]?.done}
      />
    )
  }

  return (
    <div className="screen">
      <PageHeader title={`${m.num}. ${m.name}`} sub={m.blurb} onBack={() => go('/')} />
      <p className="small muted">
        {m.topics.length} topics · {lessonsDone} of {written} lessons done · {bossesDone} of {bossIds.length} boss levels passed
      </p>

      <section className="card">
        <h2>Test-out check</h2>
        <p className="muted">A short check at the start of a module. Pass it and you can skip the lessons you already know. Boss levels still count.</p>
        <p className="small muted">
          {testOut.questionCount} questions, {PER_TOPIC} per topic, drawn from this module's own lessons. Both must be right
          first time for a topic to pass.
        </p>
        <div className="row">
          <button className="btn primary grow" onClick={() => go(`/testout/${m.id}`)}>Take the check</button>
        </div>
      </section>

      <h2 className="section-title">Topics</h2>
      <div className="list">
        {m.topics.map((t) => {
          const here = t.lessons.filter((l) => LESSONS[l.id])
          const done = here.filter((l) => state.lessons[l.id]).length
          return (
            <details key={t.id} className="topic" open={t.id === openTopic}>
              <summary>
                <span className="grow">
                  <span className="topic-name">{t.name}{t.added && <span className="tag">added</span>}</span>
                  <span className="row-sub">{done} of {here.length} lessons done</span>
                </span>
              </summary>
              <div className="list topic-lessons">
                {t.lessons.map((l) => {
                  const data = LESSONS[l.id]
                  return data ? (
                    <Row key={l.id} icon="play" title={l.title} sub={`Lesson · about ${data.minutes} min`} route={`/lesson/${l.id}`} done={!!state.lessons[l.id]} />
                  ) : (
                    <Row key={l.id} icon="play" title={l.title} sub="Not written yet" soon />
                  )
                })}
              </div>
            </details>
          )
        })}
      </div>

      <h2 className="section-title">Boss levels</h2>
      <p className="muted">Every module ends with 2 Builder challenges and 2 Detective cases.</p>
      <div className="list">
        {boss.builder.map((b, i) => bossRow('builder', b, i + 1))}
        {boss.detective.map((b, i) => bossRow('detective', b, i + 1))}
      </div>
    </div>
  )
}
