import { useEffect, useMemo, useState } from 'react'
import { BUILDERS } from '../content/index.js'
import { getModule } from '../content/modules.js'
import { useStore } from '../state.jsx'
import { back, go } from '../router.js'
import { Exercise } from '../components/Exercises.jsx'
import { GoDeeper, Icon, PageHeader, rich } from '../components/ui.jsx'

const sign = (n) => (n > 0 ? `+${n}` : n === 0 ? '0' : `${n}`)

function Sheet({ title, onClose, children }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet pop" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div className="sheet-head">
          <h2>{title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close"><Icon name="x" /></button>
        </div>
        {children}
      </div>
    </div>
  )
}

function Stepper({ label, value, values, suffix = '', onChange }) {
  const idx = values.indexOf(value)
  return (
    <div className="stepper">
      <span>{label}</span>
      <div className="stepper-ctl">
        <button className="icon-btn" aria-label={`Decrease ${label}`} disabled={idx <= 0} onClick={() => onChange(values[idx - 1])}>−</button>
        <b>{value}{suffix}</b>
        <button className="icon-btn" aria-label={`Increase ${label}`} disabled={idx >= values.length - 1} onClick={() => onChange(values[idx + 1])}>+</button>
      </div>
    </div>
  )
}

// A generic Builder: everything specific to a challenge (slots, options, scoring rules, goals) lives in its content file.
export default function BuilderScreen({ id }) {
  const def = BUILDERS[id]
  const { state, dispatch, play, flash } = useStore()
  const [cfg, setCfg] = useState(def ? def.defaults : {})
  const [sheet, setSheet] = useState(null)
  const [result, setResult] = useState(null)
  const [reflected, setReflected] = useState(false)
  // Remembered at the start: passing changes the saved state, but points are decided by this.
  const [alreadyDone] = useState(() => !!state.challenges[id]?.done)
  const live = useMemo(() => (def ? def.evaluate(cfg) : null), [def, cfg])
  if (!def) return <div className="screen"><PageHeader title="Challenge not found" onBack={() => back('/')} /></div>

  const mod = getModule(def.module)
  const home = `/module/${def.module}`
  const passes = (scores) => def.metrics.every((m) => scores[m.id] >= m.goal)
  const slotText = (slot) => {
    if (def.slotText) return def.slotText(slot.id, cfg)
    return slot.options.find((o) => o.id === cfg[slot.id])?.label
  }

  const change = (patch) => {
    setCfg((c) => ({ ...c, ...patch }))
    setResult(null)
    setReflected(false)
  }
  const run = () => {
    play('click')
    const passed = passes(live.scores)
    setResult({ cfg: { ...cfg }, scores: live.scores, lines: live.lines, passed })
    play(passed ? 'correct' : 'wrong')
  }
  const reflection = result?.passed ? def.reflections.find((r) => r.when(result.cfg)) : null
  const reflectionItem = reflection && { type: 'choice', prompt: reflection.prompt, options: reflection.options, answer: reflection.answer, explain: reflection.explain }

  const finish = ({ firstTry, revealed }) => {
    const pts = def.points.pass + (revealed ? 0 : firstTry ? def.points.reflection : Math.round(def.points.reflection / 2))
    dispatch({ type: 'challenge', id, kind: 'builder', done: true, points: pts })
    if (!alreadyDone) flash(`Challenge passed: +${pts} points`, 'points')
    play('complete')
    setReflected(true)
  }

  const slotSheet = def.slots.find((s) => s.id === sheet)
  const goalText = def.metrics.map((m) => `${m.label.toLowerCase()} ${m.goal}+`).join(', ')
  return (
    <div className="screen builder">
      <PageHeader title={def.title} sub={`Goals: ${goalText}`} onBack={() => back(home)} />
      <p>{rich(def.brief)}</p>

      <div className="builder-grid">
        <div>
          <div className="pills" aria-live="polite">
            {def.metrics.map((m) => (
              <span key={m.id} className={`pill ${live.scores[m.id] >= m.goal ? 'ok' : ''}`}>
                {m.label} <b>{live.scores[m.id]}</b>
                <span className="pill-goal">/ {m.goal}</span>
              </span>
            ))}
          </div>
          <div className="pipeline">
            {def.slots.map((s, idx) => (
              <div key={s.id} className="pipe-item">
                {idx > 0 && <span className="pipe-arrow" aria-hidden="true" />}
                {s.fixed ? (
                  <div className="slot fixed">
                    <span className="slot-label">{s.label}</span>
                    <span className="slot-value">{s.value}</span>
                  </div>
                ) : (
                  <button className="slot" aria-label={`${s.label}: ${slotText(s)}. Change it.`} onClick={() => { play('click'); setSheet(s.id) }}>
                    <span className="slot-label">{s.label}</span>
                    <span className="slot-value">{slotText(s)}</span>
                    <Icon name="chevron" size={18} className="muted" />
                  </button>
                )}
              </div>
            ))}
          </div>
          <div className="row">
            <button className="btn ghost" onClick={() => change(def.defaults)}>Reset</button>
            <button className="btn primary grow" onClick={run}><Icon name="play" size={18} /> Run</button>
          </div>
          <p className="small muted note">{rich(def.note)}</p>
        </div>

        <div>
          {!result && (
            <section className="card">
              <h2>How this works</h2>
              <p className="muted">Tap a part of the system to change it. The scores above update as you go. When you think it meets every goal, press Run to see exactly why you got these numbers.</p>
            </section>
          )}
          {result && (
            <section className={`card result ${result.passed ? 'good' : 'bad'} pop`}>
              <h2>{result.passed ? 'All goals met' : 'Not there yet'}</h2>
              <ul className="goal-list">
                {def.metrics.map((m) => {
                  const ok = result.scores[m.id] >= m.goal
                  return (
                    <li key={m.id} className={ok ? 'ok' : 'miss'}>
                      <Icon name={ok ? 'check' : 'x'} size={16} /> {m.label}: {result.scores[m.id]} (goal {m.goal})
                    </li>
                  )
                })}
              </ul>
              {!result.passed && (
                <div className="hints">
                  {def.metrics.filter((m) => result.scores[m.id] < m.goal).map((m) => (
                    <p key={m.id}><Icon name="bulb" size={16} /> <span>{rich(def.hints[m.id])}</span></p>
                  ))}
                </div>
              )}
              <h3>Why you got these scores</h3>
              <table className="why">
                <thead>
                  <tr>
                    <th>Part</th>
                    {def.metrics.map((m) => <th key={m.id}>{m.short || m.label.split(' ')[0]}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {result.lines.map((l) => (
                    <tr key={l.slot}>
                      <td>
                        <b>{l.slot}</b>
                        <span className="small muted">{rich(l.text)}</span>
                      </td>
                      {def.metrics.map((m) => <td key={m.id}>{sign(l.d[m.id] ?? 0)}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="small muted">{rich(def.baseNote)}</p>
            </section>
          )}
          {reflectionItem && !reflected && (
            <section className="card pop">
              <h2>One more check</h2>
              <p className="muted">Your build passes. Show that you understand why.</p>
              <Exercise key={reflection.prompt} item={reflectionItem} onComplete={finish} continueLabel="Finish challenge" />
            </section>
          )}
          {reflected && (
            <section className="card celebrate pop">
              <span className="big-icon"><Icon name="check" size={32} /></span>
              <h2>Challenge complete</h2>
              <p className="muted">{alreadyDone ? 'Points are only awarded the first time you pass.' : 'Points added to your total.'}</p>
              <GoDeeper links={def.goDeeper} />
              <button className="btn primary block" onClick={() => go(home)}>Back to {mod?.name}</button>
            </section>
          )}
        </div>
      </div>

      {slotSheet && (
        <Sheet title={slotSheet.label} onClose={() => setSheet(null)}>
          {slotSheet.steppers && (
            <div className="sheet-steppers">
              {slotSheet.steppers.map((s) => (
                <Stepper key={s.key} label={s.label} value={cfg[s.key]} values={s.values} suffix={s.suffix} onChange={(v) => change({ [s.key]: v })} />
              ))}
            </div>
          )}
          <div className="options" role="radiogroup" aria-label={slotSheet.label}>
            {slotSheet.options.map((o) => (
              <button
                key={o.id}
                role="radio"
                aria-checked={cfg[slotSheet.id] === o.id}
                aria-label={`${o.label}. ${o.desc}`}
                className={`option stack ${cfg[slotSheet.id] === o.id ? 'sel' : ''}`}
                onClick={() => { play('click'); change({ [slotSheet.id]: o.id }) }}
              >
                <b>{o.label}</b>
                <span className="small muted">{rich(o.desc)}</span>
              </button>
            ))}
          </div>
          <button className="btn primary block" onClick={() => setSheet(null)}>Done</button>
        </Sheet>
      )}
    </div>
  )
}
