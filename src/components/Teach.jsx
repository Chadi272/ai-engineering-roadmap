import { DataTable, Diagram, Flow } from './Diagrams.jsx'
import { Code, Deep, GoDeeper, Icon, rich } from './ui.jsx'

// The teaching half of a lesson piece. Used by the lesson itself, and by
// Review, where it sits behind a tap as a reminder.
export function TeachBlocks({ blocks }) {
  return blocks.map((b, i) => {
    if (b.t === 'p') return <p key={i}>{rich(b.text)}</p>
    if (b.t === 'code') return <Code key={i}>{b.code}</Code>
    if (b.t === 'diagram') return <Diagram key={i} name={b.name} />
    if (b.t === 'flow') return <Flow key={i} steps={b.steps} />
    if (b.t === 'table') return <DataTable key={i} head={b.head} rows={b.rows} />
    if (b.t === 'list') return <ul key={i} className="bullets">{b.items.map((it, k) => <li key={k}>{rich(it)}</li>)}</ul>
    if (b.t === 'callout') return <p key={i} className="callout"><Icon name="info" size={18} /> <span>{rich(b.text)}</span></p>
    return null
  })
}

export default function Teach({ teach }) {
  return (
    <article className="teach">
      <h2>{teach.title}</h2>
      <TeachBlocks blocks={teach.blocks} />
      {teach.deepDive && (
        <Deep>
          {teach.deepDive.map((t, i) => <p key={i}>{rich(t)}</p>)}
        </Deep>
      )}
      <GoDeeper links={teach.goDeeper} />
    </article>
  )
}
