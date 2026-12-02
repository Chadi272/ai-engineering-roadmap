import { useRef, useState } from 'react'
import { downloadExport, makeCode, parseImport } from '../backup.js'
import { useStore } from '../state.jsx'
import { Icon, PageHeader, Segmented } from '../components/ui.jsx'

export default function SettingsScreen() {
  const { state, dispatch, flash, play } = useStore()
  const s = state.settings
  const set = (key, value) => dispatch({ type: 'setting', key, value })
  const [code, setCode] = useState('')
  const [shownCode, setShownCode] = useState('')
  const [msg, setMsg] = useState(null) // { ok, text }
  const [pending, setPending] = useState(null) // parsed import waiting for confirmation
  const [confirmReset, setConfirmReset] = useState(false)
  const fileRef = useRef(null)

  const copyCode = async () => {
    const c = makeCode(state)
    setShownCode(c)
    try {
      await navigator.clipboard.writeText(c)
      setMsg({ ok: true, text: 'Code copied. Paste it into Settings on your other device.' })
    } catch {
      setMsg({ ok: true, text: 'Select the code below and copy it, then paste it on your other device.' })
    }
  }

  const prepareImport = (text) => {
    const r = parseImport(text)
    if (!r.ok) {
      setPending(null)
      return setMsg({ ok: false, text: r.error })
    }
    setPending(r.state)
    setMsg(null)
  }
  const onFile = async (e) => {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    if (f.size > 2_000_000) return setMsg({ ok: false, text: 'That file is too large to be a progress backup.' })
    prepareImport(await f.text())
  }
  const confirmImport = () => {
    dispatch({ type: 'replace', state: pending })
    setPending(null)
    setCode('')
    setMsg({ ok: true, text: 'Progress imported on this device.' })
    flash('Progress imported', 'points')
  }

  return (
    <div className="screen narrow">
      <PageHeader title="Settings" />

      <section className="card">
        <h2>Appearance</h2>
        <div className="setting">
          <span>Theme</span>
          <Segmented label="Theme" value={s.theme} onChange={(v) => set('theme', v)} options={[{ value: 'system', label: 'Device' }, { value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }]} />
        </div>
        <div className="setting">
          <span>Text size</span>
          <Segmented label="Text size" value={s.textSize} onChange={(v) => set('textSize', v)} options={[{ value: 'small', label: 'Small' }, { value: 'normal', label: 'Normal' }, { value: 'large', label: 'Large' }]} />
        </div>
        <div className="setting">
          <span>Sound effects</span>
          <Segmented
            label="Sound effects"
            value={s.sound ? 'on' : 'off'}
            onChange={(v) => {
              set('sound', v === 'on')
              if (v === 'on') setTimeout(() => play('correct'), 50)
            }}
            options={[{ value: 'on', label: 'On' }, { value: 'off', label: 'Off' }]}
          />
        </div>
      </section>

      <section className="card">
        <h2>Move your progress</h2>
        <p className="muted">Progress is saved on this device only. To continue on another device, export it here and import it there. It also works as a backup.</p>
        <div className="row wrap">
          <button className="btn" onClick={() => downloadExport(state)}><Icon name="download" size={18} /> Export file</button>
          <button className="btn" onClick={copyCode}><Icon name="copy" size={18} /> Copy code</button>
          <button className="btn" onClick={() => fileRef.current?.click()}><Icon name="upload" size={18} /> Import file</button>
          <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={onFile} />
        </div>
        {shownCode && <textarea className="code-box" readOnly value={shownCode} rows={3} aria-label="Your progress code" onFocus={(e) => e.target.select()} />}
        <label className="label" htmlFor="paste">Or paste a code from another device</label>
        <textarea id="paste" className="code-box" rows={3} value={code} onChange={(e) => { setCode(e.target.value); setMsg(null) }} placeholder="AIER1...." spellCheck={false} />
        <button className="btn" onClick={() => prepareImport(code)}>Import code</button>
        {msg && <p className={msg.ok ? 'good-text' : 'field-error'} role="status">{msg.text}</p>}
        {pending && (
          <div className="feedback bad pop">
            <strong>Replace the progress on this device?</strong>
            <p>The imported progress has {pending.points} points and {Object.keys(pending.lessons).length} finished lessons. It replaces what is saved here. Export this device first if you want to keep it.</p>
            <div className="row">
              <button className="btn primary grow" onClick={confirmImport}>Replace progress</button>
              <button className="btn ghost" onClick={() => setPending(null)}>Cancel</button>
            </div>
          </div>
        )}
        <hr />
        {!confirmReset ? (
          <button className="btn ghost" onClick={() => setConfirmReset(true)}><Icon name="trash" size={18} /> Reset progress on this device</button>
        ) : (
          <div className="feedback bad pop">
            <strong>Reset all progress on this device?</strong>
            <p>Points, streak, badges and review history are deleted. This cannot be undone, so export first if you might want it back.</p>
            <div className="row">
              <button className="btn primary grow" onClick={() => { dispatch({ type: 'reset' }); setConfirmReset(false); setMsg({ ok: true, text: 'Progress reset.' }) }}>Reset everything</button>
              <button className="btn ghost" onClick={() => setConfirmReset(false)}>Cancel</button>
            </div>
          </div>
        )}
      </section>

      <section className="card about">
        <h2>About</h2>
        <p><b>AI Engineering Roadmap</b></p>
        <p className="signature-line">by Chadi Ghosn</p>
        <p className="muted small">
          Six modules: 247 lessons, 12 Builder challenges and 12 Detective cases. Everything is written in original words,
          based on your learning folder, your own web links and official documentation.
        </p>
        <p className="muted small">The whole course is stored on this device, so it works with no connection.</p>
      </section>
    </div>
  )
}
