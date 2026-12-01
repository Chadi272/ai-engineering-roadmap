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
    return () => window.removeEventListener('hashchange', onChange)
  }, [])
  return path
}

export const go = (path) => {
  window.location.hash = path
}
export const back = (fallback = '/') => {
  if (window.history.length > 1) window.history.back()
  else go(fallback)
}
