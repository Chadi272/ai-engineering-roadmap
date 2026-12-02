import { useState } from 'react'
import { CHEATSHEETS, GLOSSARY } from '../content/index.js'
import { Icon, PageHeader, Segmented, rich } from '../components/ui.jsx'

export default function LibraryScreen() {
  const [tab, setTab] = useState('glossary')
  const [q, setQ] = useState('')
  const terms = GLOSSARY.filter((g) => (g.term + ' ' + g.def).toLowerCase().includes(q.trim().toLowerCase())).sort((a, b) => a.term.localeCompare(b.term))
  return (
    <div className="screen narrow">
      <PageHeader title="Library" sub={`${GLOSSARY.length} terms from across the course, and ${CHEATSHEETS.length} one-page summaries.`} />
      <Segmented
        label="Library section"
        value={tab}
        onChange={setTab}
        options={[
          { value: 'glossary', label: 'Glossary' },
          { value: 'sheets', label: 'Cheat sheets' },
        ]}
      />
      {tab === 'glossary' && (
        <>
          <label className="search">
            <Icon name="search" size={18} />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search terms" aria-label="Search terms" />
          </label>
          <dl className="glossary">
            {terms.map((g) => (
              <div key={g.term} className="gloss-item">
                <dt>{g.term}</dt>
                <dd>{rich(g.def)}</dd>
              </div>
            ))}
            {terms.length === 0 && <p className="muted">No terms match "{q}".</p>}
          </dl>
        </>
      )}
      {tab === 'sheets' &&
        CHEATSHEETS.map((s) => (
          <article key={s.id} className="card sheet-card">
            <span className="tag">{s.module}</span>
            <h2>{s.title}</h2>
            {s.sections.map((sec) => (
              <div key={sec.h}>
                <h3>{sec.h}</h3>
                <ul className="bullets">
                  {sec.items.map((it) => <li key={it}>{rich(it)}</li>)}
                </ul>
              </div>
            ))}
          </article>
        ))}
    </div>
  )
}
