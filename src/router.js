import { useEffect, useState } from 'react'

// Tiny hash router: works offline, on any host, and the phone's back button just works.
const read = () => (window.location.hash.replace(/^#/, '') || '/')

export function useRoute() {
  const [path, setPath] = useState(read)
  useEffect(() => {
    const onChange = () => {
      setPath(read())
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', onChange)
    window.addEventListener('popstate', onChange)
    return () => {
      window.removeEventListener('hashchange', onChange)
      window.removeEventListener('popstate', onChange)
    }
  }, [])
  return path
}

// How deep inside the app this history entry is. It is stored on the history
// entry itself, so the browser's own back and forward buttons keep it right.
// `history.length` could not be used: it counts pages visited before the app,
// so a lesson opened straight from a bookmark would close the app on Back.
const depth = () => (window.history.state && window.history.state.aierDepth) || 0

export const go = (path) => {
  if (read() === path) return
  window.history.pushState({ aierDepth: depth() + 1 }, '', `#${path}`)
  window.dispatchEvent(new HashChangeEvent('hashchange'))
}

export const back = (fallback = '/') => {
  if (depth() > 0) window.history.back()
  else go(fallback)
}
