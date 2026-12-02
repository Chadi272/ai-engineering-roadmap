import { useRef, useState } from 'react'
import { useStore } from '../state.jsx'
import { Code, Icon, rich } from './ui.jsx'

const KIND_LABEL = {
  choice: 'Question',
  predict: 'Predict the output',
  blank: 'Fill the blank',
  snippet: 'Write it',
  arrange: 'Arrange the lines',
  fixbug: 'Find and fix the bug',
}
const kindOf = (item) => item.kind || item.type

function solutionLabel(item) {
  if (item.type === 'choice') return item.options.find((o) => o.id === item.answer)?.text || ''
  if (item.type === 'blank') return item.accept[0]
  return item.solution || ''
}

/* ---------- Bodies: each one collects an answer and calls submit(ok, explanation) ---------- */

function ChoiceBody({ item, submit, locked }) {
  const [sel, setSel] = useState(null)
  const [err, setErr] = useState('')
  const { play } = useStore()
  const check = () => {
    if (!sel) return setErr('Choose an answer first.')
    const ok = sel === item.answer
    submit(ok, ok ? item.explain.correct : item.explain.wrong?.[sel] || item.explain.wrongDefault)
  }
  return (
    <>
      {item.code && <Code>{item.code}</Code>}
      <div className="options" role="radiogroup" aria-label="Answers">
        {item.options.map((o) => (
          <button
            key={o.id}
            role="radio"
            aria-checked={sel === o.id}
            className={`option ${sel === o.id ? 'sel' : ''} ${item.mono ? 'mono' : ''}`}
            disabled={locked}
            onClick={() => {
              play('click')
              setSel(o.id)
              setErr('')
            }}
          >
            {item.mono ? o.text : rich(o.text)}
          </button>
        ))}
      </div>
      {err && <p className="field-error" role="alert">{err}</p>}
      {!locked && <button className="btn primary block" onClick={check}>Check</button>}
    </>
  )
}

function BlankBody({ item, submit, locked }) {
  const [val, setVal] = useState('')
  const [err, setErr] = useState('')
  const [before, after] = item.code.split('___')
  const check = () => {
    const v = val.trim()
    if (!v) return setErr('Type your answer in the blank first.')
    const ok = item.accept.includes(item.ci ? v.toLowerCase() : v)
    submit(ok, ok ? item.explain.correct : item.explain.wrongDefault)
  }
  return (
    <>
      <pre className="code">
        <code>
          {before}
          <input
            className="blank-input"
            value={val}
            disabled={locked}
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            autoComplete="off"
            aria-label="Your answer"
            style={{ width: `${Math.max(5, val.length + 1)}ch` }}
            onChange={(e) => {
              setVal(e.target.value)
              setErr('')
            }}
            onKeyDown={(e) => e.key === 'Enter' && !locked && check()}
          />
          {after}
        </code>
      </pre>
      {err && <p className="field-error" role="alert">{err}</p>}
      {!locked && <button className="btn primary block" onClick={check}>Check</button>}
    </>
  )
}

function SnippetBody({ item, submit, locked }) {
  const [val, setVal] = useState('')
  const [err, setErr] = useState('')
  const [hint, setHint] = useState(false)
  const check = () => {
    if (!val.trim()) return setErr('Type your code first.')
    const norm = val.replace(/\s+/g, '')
    const ok = item.accept.includes(norm) || (item.acceptRegex || []).some((re) => re.test(norm))
    if (ok) return submit(true, item.explain.correct)
    const near = (item.nearMiss || []).find((n) => n.match.test(norm))
    submit(false, near ? near.text : item.explain.wrongDefault)
  }
  return (
    <>
      <input
        className="code-input"
        value={val}
        disabled={locked}
        placeholder={item.placeholder}
        spellCheck={false}
        autoCapitalize="off"
        autoCorrect="off"
        autoComplete="off"
        aria-label="Your code"
        onChange={(e) => {
          setVal(e.target.value)
          setErr('')
        }}
        onKeyDown={(e) => e.key === 'Enter' && !locked && check()}
      />
      {err && <p className="field-error" role="alert">{err}</p>}
      {item.hint && !locked && (
        <button className="btn ghost small" onClick={() => setHint((h) => !h)}>
          <Icon name="bulb" size={16} /> {hint ? 'Hide hint' : 'Show a hint'}
        </button>
      )}
      {hint && <p className="hint"><Icon name="bulb" size={16} /> <span>{rich(item.hint)}</span></p>}
      {!locked && <button className="btn primary block" onClick={check}>Check</button>}
    </>
  )
}

function LineView({ line, className = '', ...rest }) {
  return (
    <button className={`line ${className}`} style={{ paddingLeft: `${0.8 + line.indent * 1.4}rem` }} {...rest}>
      {line.text}
    </button>
  )
}

function ArrangeBody({ item, submit, locked }) {
  const [placed, setPlaced] = useState([])
  const [err, setErr] = useState('')
  const { play } = useStore()
  const byId = Object.fromEntries(item.lines.map((l) => [l.id, l]))
  const pool = item.shuffle.filter((id) => !placed.includes(id))
  const check = () => {
    if (placed.length < item.lines.length) return setErr('Place every line first.')
    if (item.solutions.some((s) => s.join() === placed.join())) return submit(true, item.explain.correct)
    const best = Math.max(...item.solutions.map((s) => s.filter((id, i) => placed[i] === id).length))
    const score = best === 1 ? `1 of ${item.lines.length} lines is` : `${best} of ${item.lines.length} lines are`
    submit(false, `${item.explain.wrongDefault} ${score} in the right place.`)
  }
  return (
    <>
      <p className="label">Your function</p>
      <div className="code arrange-answer" aria-live="polite">
        {placed.length === 0 && <span className="muted">Tap the lines below to place them here, in order.</span>}
        {placed.map((id) => (
          <LineView key={id} line={byId[id]} className="placed" disabled={locked} onClick={() => { play('click'); setPlaced((p) => p.filter((x) => x !== id)); setErr('') }} />
        ))}
      </div>
      <p className="label">Lines to place</p>
      <div className="code arrange-pool">
        {pool.map((id) => (
          <LineView key={id} line={byId[id]} disabled={locked} onClick={() => { play('click'); setPlaced((p) => [...p, id]); setErr('') }} />
        ))}
        {pool.length === 0 && <span className="muted">All lines placed. Tap one above to take it back.</span>}
      </div>
      {err && <p className="field-error" role="alert">{err}</p>}
      {!locked && (
        <div className="row">
          <button className="btn ghost" onClick={() => { setPlaced([]); setErr('') }}>Clear</button>
          <button className="btn primary grow" onClick={check}>Check</button>
        </div>
      )}
    </>
  )
}

function FixBugBody({ item, submit, locked }) {
  const [step, setStep] = useState(1)
  const [line, setLine] = useState(null)
  const [fix, setFix] = useState(null)
  const [err, setErr] = useState('')
  const { play } = useStore()
  const checkLine = () => {
    if (!line) return setErr('Tap the line you think has the bug first.')
    if (line !== item.buggy) {
      const text = item.explain.wrongLine?.[line] || item.explain.wrongLineDefault
      setLine(null)
      return submit(false, text)
    }
    play('correct')
    setStep(2)
    setErr('')
  }
  const checkFix = () => {
    if (!fix) return setErr('Choose a fix first.')
    const ok = fix === item.answer
    submit(ok, ok ? item.explain.correct : item.explain.wrong?.[fix] || item.explain.wrongDefault)
  }
  return (
    <>
      <div className="code fix-code">
        {item.lines.map((l, i) => (
          <button
            key={l.id}
            className={`line numbered ${line === l.id ? 'sel' : ''} ${step === 2 && l.id === item.buggy ? 'bug' : ''}`}
            style={{ paddingLeft: `${0.8 + l.indent * 1.4}rem` }}
            disabled={locked || step === 2}
            onClick={() => { play('click'); setLine(l.id); setErr('') }}
          >
            <span className="ln">{i + 1}</span>
            {l.text}
          </button>
        ))}
      </div>
      {step === 1 && (
        <>
          {err && <p className="field-error" role="alert">{err}</p>}
          {!locked && <button className="btn primary block" onClick={checkLine}>This line has the bug</button>}
        </>
      )}
      {step === 2 && (
        <>
          <p className="label good-text"><Icon name="check" size={16} /> That is the line. Now choose the fix.</p>
          <div className="options" role="radiogroup" aria-label="Fixes">
            {item.fixes.map((f) => (
              <button key={f.id} role="radio" aria-checked={fix === f.id} className={`option mono ${fix === f.id ? 'sel' : ''}`} disabled={locked} onClick={() => { play('click'); setFix(f.id); setErr('') }}>
                {f.text}
              </button>
            ))}
          </div>
          {err && <p className="field-error" role="alert">{err}</p>}
          {!locked && <button className="btn primary block" onClick={checkFix}>Check fix</button>}
        </>
      )}
    </>
  )
}

const BODIES = { choice: ChoiceBody, blank: BlankBody, snippet: SnippetBody, arrange: ArrangeBody, fixbug: FixBugBody }

/* ---------- Wrapper: feedback, retry, reveal ---------- */

export function Exercise({ item, onComplete, continueLabel = 'Continue' }) {
  const { play } = useStore()
  const [phase, setPhase] = useState('ask') // ask | right | wrong | shown
  const [feedback, setFeedback] = useState('')
  const attempts = useRef(0)
  const Body = BODIES[item.type]

  const submit = (ok, text) => {
    attempts.current += 1
    setFeedback(text)
    setPhase(ok ? 'right' : 'wrong')
    play(ok ? 'correct' : 'wrong')
  }
  const reveal = () => {
    setFeedback(`The answer: ${solutionLabel(item)}\n${item.explain.correct || ''}`)
    setPhase('shown')
  }
  const good = phase === 'right' || phase === 'shown'

  return (
    <section className={`exercise ${phase}`}>
      <span className="kind">{KIND_LABEL[kindOf(item)]}</span>
      <p className="prompt">{rich(item.prompt)}</p>
      <Body item={item} submit={submit} locked={phase !== 'ask'} />
      {phase !== 'ask' && (
        <div className={`feedback ${good ? 'good' : 'bad'} pop`} role="status" aria-live="polite">
          <strong className="fb-title">
            <Icon name={good ? 'check' : 'x'} size={18} />
            {phase === 'right' ? 'Correct' : phase === 'shown' ? 'Here is the answer' : 'Not quite'}
          </strong>
          {feedback.split('\n').map((t, i) => (
            <p key={i}>{rich(t)}</p>
          ))}
          <div className="row">
            {phase === 'wrong' && (
              <button className="btn primary grow" onClick={() => setPhase('ask')}>Try again</button>
            )}
            {phase === 'wrong' && attempts.current >= 2 && (
              <button className="btn ghost" onClick={reveal}>Show the answer</button>
            )}
            {good && (
              <button className="btn primary grow" onClick={() => onComplete({ firstTry: phase === 'right' && attempts.current === 1, revealed: phase === 'shown' })}>
                {continueLabel}
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  )
}
