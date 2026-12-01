import { useState } from 'react'

const ICONS = {
  map: (<><circle cx="6" cy="6" r="2.3" /><circle cx="18" cy="9" r="2.3" /><circle cx="8" cy="18" r="2.3" /><path d="M8 7l8 1.3M17 11.2L9.2 16.4" /></>),
  review: (<><path d="M4 12a8 8 0 0 1 14-5l2 2M20 12a8 8 0 0 1-14 5l-2-2" /><path d="M20 4v5h-5M4 20v-5h5" /></>),
  progress: <path d="M5 20v-9M12 20V5M19 20v-7" />,
  more: (<><circle cx="5" cy="12" r="1.4" /><circle cx="12" cy="12" r="1.4" /><circle cx="19" cy="12" r="1.4" /></>),
  library: (<><path d="M5 4h10a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z" /><path d="M5 17a3 3 0 0 1 3-3h10" /></>),
  settings: (<><path d="M4 7h9M19 7h1M4 17h1M11 17h9" /><circle cx="16" cy="7" r="2.2" /><circle cx="8" cy="17" r="2.2" /></>),
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  x: <path d="M6 6l12 12M18 6L6 18" />,
  lock: (<><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></>),
  bulb: (<><path d="M9 18h6M10 21h4" /><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z" /></>),
  pin: <path d="M12 21v-6M8 4h8l-1 6 3 3H6l3-3z" />,
  volume: (<><path d="M4 10v4h4l5 4V6L8 10z" /><path d="M16.5 9a4 4 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11" /></>),
  mute: (<><path d="M4 10v4h4l5 4V6L8 10z" /><path d="M17 9.5l4 5M21 9.5l-4 5" /></>),
  back: <path d="M15 5l-7 7 7 7" />,
  chevron: <path d="M9 5l7 7-7 7" />,
  flame: <path d="M12 3c1 3.5 5 5.3 5 10a5 5 0 0 1-10 0c0-2 1-3.2 2-4.2 0 2 1 3 2 3-.2-3-.8-5 1-8.8z" />,
  star: <path d="M12 4l2.4 5 5.5.7-4 3.8 1 5.5L12 16.4 7.1 19l1-5.5-4-3.8 5.5-.7z" />,
  search: (<><circle cx="11" cy="11" r="6" /><path d="M20 20l-4.5-4.5" /></>),
  copy: (<><rect x="8" y="8" width="11" height="11" rx="2" /><path d="M5 15V6a2 2 0 0 1 2-2h9" /></>),
  upload: <path d="M12 16V5M7 10l5-5 5 5M5 19h14" />,
  download: <path d="M12 5v11M7 11l5 5 5-5M5 19h14" />,
  info: (<><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8h.01" /></>),
  play: <path d="M8 5l11 7-11 7z" />,
  diamond: <path d="M12 3l9 9-9 9-9-9z" />,
  link: (<><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" /><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" /></>),
  trash: <path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13" />,
  wrench: <path d="M14.5 6.5a4 4 0 0 0-5 5L4 17l3 3 5.5-5.5a4 4 0 0 0 5-5L15 12l-3-3z" />,
  case: (<><rect x="4" y="8" width="16" height="12" rx="2" /><path d="M9 8V5h6v3M4 13h16" /></>),
}

export function Icon({ name, size = 22, className = '' }) {
  return (
    <svg className={`icon ${className}`} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {ICONS[name]}
    </svg>
  )
}

// **bold** and `code` inside plain strings.
export function rich(text) {
  return String(text)
    .split(/(\*\*[^*]+\*\*|`[^`]+`)/g)
    .map((part, i) => {
      if (part.startsWith('**') && part.endsWith('**')) return <strong key={i}>{part.slice(2, -2)}</strong>
      if (part.startsWith('`') && part.endsWith('`')) return <code key={i}>{part.slice(1, -1)}</code>
      return part
    })
}

export function Code({ children }) {
  return (
    <pre className="code" tabIndex={0}>
      <code>{children}</code>
    </pre>
  )
}

export function ProgressBar({ value, max = 100, label }) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100))
  return (
    <div className="bar" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
      <div className="bar-fill" style={{ width: `${pct}%` }} />
    </div>
  )
}

export function Deep({ title = 'Deep dive', children }) {
  return (
    <details className="deep">
      <summary>{title}</summary>
      <div className="deep-body">{children}</div>
    </details>
  )
}

export function GoDeeper({ links }) {
  if (!links || !links.length) return null
  return (
    <details className="deep">
      <summary>Go deeper</summary>
      <ul className="deep-body links">
        {links.map((l) => (
          <li key={l.label}>
            {l.url ? (
              <a href={l.url} target="_blank" rel="noopener noreferrer">
                {l.label}
              </a>
            ) : (
              <span>
                {l.label}
                <span className="muted small"> (in your learning folder: {l.local})</span>
              </span>
            )}
          </li>
        ))}
      </ul>
    </details>
  )
}

export function PageHeader({ title, sub, onBack, right }) {
  return (
    <header className="page-header">
      {onBack && (
        <button className="icon-btn" onClick={onBack} aria-label="Back">
          <Icon name="back" />
        </button>
      )}
      <div className="page-title">
        <h1>{title}</h1>
        {sub && <p className="muted">{sub}</p>}
      </div>
      {right}
    </header>
  )
}

export function Segmented({ value, options, onChange, label }) {
  return (
    <div className="segmented" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button key={o.value} role="radio" aria-checked={value === o.value} className={value === o.value ? 'on' : ''} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function useToggle(initial = false) {
  const [on, setOn] = useState(initial)
  return [on, () => setOn((v) => !v), setOn]
}
