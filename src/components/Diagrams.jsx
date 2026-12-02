import { useEffect, useRef, useState } from 'react'
import { rich } from './ui.jsx'

// Why a chunk boundary can split an idea, and how overlap fixes it. Interactive.
export function BoundaryDiagram() {
  const [overlap, setOverlap] = useState(false)
  return (
    <figure className="diagram">
      <svg viewBox="0 0 340 150" role="img" aria-label={overlap ? 'With overlap, the second chunk starts inside the first sentence and holds both sentences.' : 'Without overlap, each sentence is in its own chunk.'}>
        <rect className="dg-s" x="8" y="10" width="160" height="44" rx="6" />
        <text className="svg-text" x="88" y="29" textAnchor="middle">Refunds are allowed</text>
        <text className="svg-text" x="88" y="46" textAnchor="middle">within 30 days.</text>
        <rect className="dg-s" x="172" y="10" width="160" height="44" rx="6" />
        <text className="svg-text" x="252" y="29" textAnchor="middle">Exceptions need</text>
        <text className="svg-text" x="252" y="46" textAnchor="middle">manager approval.</text>
        <line className="dg-line" x1="170" y1="4" x2="170" y2="104" />
        <rect className="dg-c1" x="8" y="66" width="160" height="22" rx="5" />
        <text className="svg-text-2" x="88" y="81" textAnchor="middle">Chunk 1</text>
        {overlap ? (
          <g>
            <rect className="dg-c2" x="90" y="92" width="242" height="22" rx="5" />
            <rect className="dg-ov" x="90" y="92" width="78" height="22" rx="5" />
            <text className="svg-text-2" x="251" y="107" textAnchor="middle">Chunk 2 (starts early)</text>
          </g>
        ) : (
          <g>
            <rect className="dg-c2" x="172" y="92" width="160" height="22" rx="5" />
            <text className="svg-text-2" x="252" y="107" textAnchor="middle">Chunk 2</text>
          </g>
        )}
        <text className="svg-text-2" x="170" y="140" textAnchor="middle">
          {overlap ? 'Both sentences now sit together in chunk 2.' : 'The rule and its exception end up in different chunks.'}
        </text>
      </svg>
      <div className="diagram-controls">
        <button className="btn small" aria-pressed={overlap} onClick={() => setOverlap((o) => !o)}>
          Overlap: {overlap ? 'on' : 'off'}
        </button>
      </div>
    </figure>
  )
}

const TEXT = 'abcdefghij'

// Sliders for size and overlap, showing which chunks come out of ten letters.
export function ChunkExplorer() {
  const [size, setSize] = useState(4)
  const [overlap, setOverlap] = useState(1)
  const step = size - overlap
  const starts = []
  for (let s = 0; s < TEXT.length; s += step) starts.push(s)
  const H = 54 + starts.length * 22
  const cell = 30
  return (
    <figure className="diagram">
      <div className="explorer-controls">
        <label>
          Size: <b>{size}</b>
          <input
            type="range"
            min="2"
            max="6"
            step="1"
            value={size}
            onChange={(e) => {
              const s = Number(e.target.value)
              setSize(s)
              setOverlap((o) => Math.min(o, s - 1))
            }}
          />
        </label>
        <label>
          Overlap: <b>{overlap}</b>
          <input type="range" min="0" max={size - 1} step="1" value={overlap} onChange={(e) => setOverlap(Number(e.target.value))} />
        </label>
      </div>
      <p className="center mono">
        step = {size} - {overlap} = <b>{step}</b>
      </p>
      <svg viewBox={`0 0 340 ${H}`} role="img" aria-label={`Chunks of the letters a to j with size ${size} and overlap ${overlap}.`}>
        {TEXT.split('').map((ch, i) => (
          <g key={i}>
            <rect className="dg-s" x={20 + i * cell} y="8" width={cell - 2} height="28" rx="4" />
            <text className="svg-text mono-svg" x={20 + i * cell + (cell - 2) / 2} y="27" textAnchor="middle">
              {ch}
            </text>
          </g>
        ))}
        {starts.map((s, i) => {
          const end = Math.min(s + size, TEXT.length)
          const prevEnd = i > 0 ? Math.min(starts[i - 1] + size, TEXT.length) : s
          const ovEnd = Math.min(prevEnd, end)
          return (
            <g key={s}>
              <rect className="dg-c1" x={20 + s * cell} y={46 + i * 22} width={(end - s) * cell - 2} height="18" rx="4" />
              {ovEnd > s && <rect className="dg-ov" x={20 + s * cell} y={46 + i * 22} width={(ovEnd - s) * cell - 2} height="18" rx="4" />}
              <text className="svg-text-2 mono-svg" x={20 + s * cell + 6} y={46 + i * 22 + 13}>
                {TEXT.slice(s, end)}
              </text>
            </g>
          )
        })}
      </svg>
      <p className="center small muted">The shaded part of a chunk is the overlap: text it shares with the chunk before it.</p>
    </figure>
  )
}

// Simple step-by-step flow: boxes joined by arrows. Used for pipelines and processes in lessons.
export function Flow({ steps }) {
  return (
    <ol className="flow">
      {steps.map((s, i) => (
        <li key={i}>
          <span className="flow-box">
            <b>{rich(s.title)}</b>
            {s.sub && <span className="small muted">{rich(s.sub)}</span>}
          </span>
        </li>
      ))}
    </ol>
  )
}

// A small table for comparisons. On a phone, three or more columns are given a
// readable minimum width and the table scrolls sideways instead of squeezing
// every cell into two words per line. The hint only appears when it scrolls.
export function DataTable({ head, rows }) {
  const wrap = useRef(null)
  const [scrolls, setScrolls] = useState(false)
  useEffect(() => {
    const el = wrap.current
    if (!el) return
    const measure = () => setScrolls(el.scrollWidth > el.clientWidth + 2)
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [head, rows])
  return (
    <div className="table-block">
      <div className={`table-wrap cols-${head.length}`} ref={wrap} tabIndex={scrolls ? 0 : undefined} role={scrolls ? 'region' : undefined} aria-label={scrolls ? 'Table, scrolls sideways' : undefined}>
        <table className="data-table">
          <thead>
            <tr>{head.map((h) => <th key={h}>{rich(h)}</th>)}</tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i}>{r.map((c, j) => <td key={j}>{rich(c)}</td>)}</tr>
            ))}
          </tbody>
        </table>
      </div>
      {scrolls && <p className="table-hint small muted">Scroll the table sideways to see the rest.</p>}
    </div>
  )
}

// Named, hand-built diagrams that lessons can use. Add new ones here.
const NAMED = { boundary: BoundaryDiagram, explorer: ChunkExplorer }

export function Diagram({ name }) {
  const C = NAMED[name]
  return C ? <C /> : null
}
