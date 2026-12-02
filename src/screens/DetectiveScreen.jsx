import { useMemo, useState } from 'react'
import { CASES } from '../content/index.js'
import { getModule } from '../content/modules.js'
import { useStore } from '../state.jsx'
import { back, go } from '../router.js'
import { Exercise } from '../components/Exercises.jsx'
import { GoDeeper, Icon, PageHeader, rich } from '../components/ui.jsx'

// Every pinnable clue, by id, with the text shown in the notes.
function buildClueIndex(c) {
  const idx = {}
  for (const ev of c.evidence) {
    if (ev.kind === 'table') {
      for (const r of ev.rows) idx[r.id] = { ev: ev.title, text: r.cells.map((cell, i) => `${ev.columns[i]}: ${cell}`).join(' | ') }
      continue
    }
    for (const r of ev.rows || []) idx[r.id] = { ev: ev.title, text: `${r.k}: ${r.v}` }
    for (const l of ev.lines || []) idx[l.id] = { ev: ev.title, text: l.text }
  }
  return idx
}

function EvidenceView({ ev, pinned, onPin, onClose }) {
  const PinBtn = ({ id, children }) => (
    <button className={`clue ${pinned.includes(id) ? 'pinned' : ''}`} aria-pressed={pinned.includes(id)} onClick={() => onPin(id)}>
      {children}
      <Icon name="pin" size={16} className="pin-icon" />
    </button>
  )
  return (
    <section className="card evidence-view pop">
      <div className="row between">
        <div>
          <h2>{ev.title}</h2>
          <p className="muted small">Tap anything suspicious to pin it to your notes.</p>
        </div>
        <button className="btn ghost small" onClick={onClose}>Back to case file</button>
      </div>
      {ev.kind === 'rows' && (
        <div className="clues">
          {ev.rows.map((r) => (
            <PinBtn key={r.id} id={r.id}>
              <span className="clue-k">{r.k}</span>
              <span className="clue-v">{r.v}</span>
            </PinBtn>
          ))}
        </div>
      )}
      {ev.kind === 'bars' && (
        <div className="clues">
          {ev.rows.map((r) => (
            <PinBtn key={r.id} id={r.id}>
              <span className="clue-k">{r.k}</span>
              <span className="clue-bar"><span style={{ width: `${r.v * 100}%` }} /></span>
              <span className="clue-v">{r.v.toFixed(2)}</span>
            </PinBtn>
          ))}
        </div>
      )}
      {ev.kind === 'table' && (
        <div className="clues table-clues">
          <div className="clue-head" style={{ gridTemplateColumns: `repeat(${ev.columns.length}, minmax(0, 1fr)) 16px` }}>
            {ev.columns.map((c) => <span key={c}>{c}</span>)}
            <span aria-hidden="true" />
          </div>
          {ev.rows.map((r) => (
            <button key={r.id} className={`clue table-row ${pinned.includes(r.id) ? 'pinned' : ''}`} aria-pressed={pinned.includes(r.id)} onClick={() => onPin(r.id)} style={{ gridTemplateColumns: `repeat(${ev.columns.length}, minmax(0, 1fr)) 16px` }}>
              {r.cells.map((cell, i) => <span key={i} className="cell">{cell}</span>)}
              <Icon name="pin" size={16} className="pin-icon" />
            </button>
          ))}
        </div>
      )}
      {ev.kind === 'code' && (
        <div className="code clues-code">
          {ev.lines.map((l, i) => (
            <button key={l.id} className={`line numbered ${pinned.includes(l.id) ? 'pinned' : ''}`} aria-pressed={pinned.includes(l.id)} onClick={() => onPin(l.id)}>
              <span className="ln">{i + 1}</span>
              {l.text}
            </button>
          ))}
        </div>
      )}
    </section>
  )
}

export default function DetectiveScreen({ id }) {
  const c = CASES[id]
  const { state, dispatch, play, flash } = useStore()
  const [opened, setOpened] = useState([])
  const [openId, setOpenId] = useState(null)
  const [hints, setHints] = useState(0)
  const [stage, setStage] = useState('file') // file | cause | fix | result
  const [pts, setPts] = useState({ cause: 0, fix: 0 })
  const clueIndex = useMemo(() => (c ? buildClueIndex(c) : {}), [c])
  const [alreadyDone] = useState(() => !!state.challenges[id]?.done)
  if (!c) return <div className="screen"><PageHeader title="Case not found" onBack={() => back('/')} /></div>

  const pinned = state.notes[id] || []
  const open = (evId) => {
    play('click')
    setOpenId(evId)
    setOpened((o) => (o.includes(evId) ? o : [...o, evId]))
  }
  const pin = (clueId) => {
    play('pin')
    dispatch({ type: 'note', caseId: id, clueId })
  }
  const award = (key, { firstTry, revealed }) => {
    const full = c.points[key]
    const v = revealed ? 0 : firstTry ? full : Math.round(full / 2)
    return v
  }
  const onCause = (r) => {
    setPts((p) => ({ ...p, cause: award('cause', r) }))
    setStage('fix')
  }
  const onFix = (r) => {
    const fix = award('fix', r)
    const total = pts.cause + fix
    setPts((p) => ({ ...p, fix }))
    dispatch({ type: 'challenge', id, kind: 'detective', done: true, points: total })
    if (!alreadyDone) flash(`Case closed: +${total} points`, 'points')
    play('complete')
    setStage('result')
  }

  const openEv = c.evidence.find((e) => e.id === openId)

  return (
    <div className="screen detective">
      <PageHeader title={c.title} sub="Detective case" onBack={() => (stage === 'file' ? back(`/module/${c.module}`) : setStage('file'))} />

      {stage === 'file' && (
        <>
          <p>{rich(c.brief)}</p>
          {openEv ? (
            <EvidenceView ev={openEv} pinned={pinned} onPin={pin} onClose={() => setOpenId(null)} />
          ) : (
            <div className="case-grid">
              <section>
                <h2 className="section-title">Evidence</h2>
                <div className="evidence-list">
                  {c.evidence.map((e) => (
                    <button key={e.id} className={`evidence ${opened.includes(e.id) ? 'opened' : ''}`} onClick={() => open(e.id)}>
                      <span className="grow">
                        <span className="row-title">{e.title}</span>
                        <span className="row-sub">{e.sub}</span>
                      </span>
                      <span className="tag">{opened.includes(e.id) ? 'Opened' : 'New'}</span>
                    </button>
                  ))}
                </div>
              </section>
              <section>
                <h2 className="section-title">Notes</h2>
                <div className="card notes">
                  {pinned.length === 0 && <p className="muted">Nothing pinned yet. Open some evidence and pin what looks odd.</p>}
                  <ul>
                    {pinned.map((p) => (
                      <li key={p}>
                        <Icon name="pin" size={16} />
                        <span>
                          <span className="small muted">{clueIndex[p]?.ev}</span>
                          <span className="mono-text">{clueIndex[p]?.text}</span>
                        </span>
                        <button className="icon-btn" aria-label="Unpin" onClick={() => pin(p)}><Icon name="x" size={16} /></button>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="hint-box">
                  {c.hints.slice(0, hints).map((h, i) => (
                    <p key={i} className="hint"><Icon name="bulb" size={16} /> <span>{rich(h)}</span></p>
                  ))}
                  {hints < c.hints.length && (
                    <button className="btn ghost small" onClick={() => { play('click'); setHints((n) => n + 1) }}>
                      <Icon name="bulb" size={16} /> {hints === 0 ? 'Need a hint?' : 'Another hint'}
                    </button>
                  )}
                  <span className="small muted"> Hints are free.</span>
                </div>
              </section>
            </div>
          )}
          <button className="btn primary block" onClick={() => { play('click'); setOpenId(null); setStage('cause') }}>Give verdict</button>
        </>
      )}

      {stage === 'cause' && (
        <section className="card">
          <h2>Verdict, part 1 of 2</h2>
          <Exercise key="cause" item={{ type: 'choice', ...c.verdict.cause }} onComplete={onCause} continueLabel="Next: the fix" />
        </section>
      )}
      {stage === 'fix' && (
        <section className="card">
          <h2>Verdict, part 2 of 2</h2>
          <Exercise key="fix" item={{ type: 'choice', ...c.verdict.fix }} onComplete={onFix} continueLabel="Close the case" />
        </section>
      )}

      {stage === 'result' && (
        <>
          <div className="celebrate pop">
            <span className="big-icon"><Icon name="check" size={36} /></span>
            <h1>Case closed</h1>
            <p className="points-line"><Icon name="star" size={18} /> {alreadyDone ? 'Points are only awarded the first time you close a case.' : `+${pts.cause + pts.fix} points`}</p>
          </div>
          <section className="card">
            <h2>The key clues</h2>
            <ul className="goal-list">
              {c.keyClues.map((k) => {
                const got = pinned.includes(k.id)
                return (
                  <li key={k.id} className={got ? 'ok' : 'miss'}>
                    <Icon name={got ? 'check' : 'pin'} size={16} />
                    <span>
                      <b>{clueIndex[k.id]?.text}</b>
                      <span className="small muted">{got ? 'You pinned this. ' : 'Worth pinning. '}{rich(k.why)}</span>
                    </span>
                  </li>
                )
              })}
            </ul>
          </section>
          <section className="card">
            <h2>The lesson</h2>
            <p>{rich(c.lesson)}</p>
          </section>
          <GoDeeper links={c.goDeeper} />
          <button className="btn primary block" onClick={() => go(`/module/${c.module}`)}>Back to {getModule(c.module)?.name}</button>
        </>
      )}
    </div>
  )
}
