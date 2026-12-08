import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'

type Mode = 'gallery' | 'list'
const storageKey = 'shuta-gallery-view'

export function useGalleryMode(): [Mode, (next: Mode) => void] {
  const [params, setParams] = useSearchParams()
  const [stored, setStored] = useState<Mode>(() => {
    try {
      return localStorage.getItem(storageKey) === 'list' ? 'list' : 'gallery'
    } catch {
      return 'gallery'
    }
  })
  const requested = params.get('view')
  const mode =
    requested === 'list' || requested === 'gallery' ? requested : stored
  function change(next: Mode) {
    setStored(next)
    try {
      localStorage.setItem(storageKey, next)
    } catch {
      /* The switch still works for this visit. */
    }
    if (params.has('view')) {
      const search = new URLSearchParams(params)
      search.delete('view')
      setParams(search, { replace: true })
    }
    window.scrollTo(0, 0)
  }
  return [mode, change]
}

export function GallerySwitch({
  mode,
  onChange,
}: {
  mode: Mode
  onChange: (mode: Mode) => void
}) {
  return (
    <nav className="gallery-switch" aria-label="Exhibition view">
      {(['gallery', 'list'] as const).map((item) => (
        <button
          key={item}
          aria-pressed={mode === item}
          onClick={() => onChange(item)}
        >
          {item}
        </button>
      ))}
    </nav>
  )
}
