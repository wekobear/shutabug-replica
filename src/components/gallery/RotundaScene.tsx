import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { resolveAssetUrl } from '../../lib/assets'
import { useData } from '../../lib/data'
import { useStore } from '../../state/store'
import { mountWalkway } from './walkway'
import './rotunda.css'

export default function RotundaScene() {
  const { collections, artist } = useData('home-rotunda')
  const [index, setIndex] = useState(0)
  const [focus, setFocus] = useState<string | null>(null)
  const [fallback, setFallback] = useState(false)
  const host = useRef<HTMLDivElement>(null)
  const tip = useRef<HTMLSpanElement>(null)
  const engine = useRef<ReturnType<typeof mountWalkway> | null>(null)
  const navigate = useNavigate()
  const { overlay } = useStore()
  const blocked = useRef(false)
  useEffect(() => {
    blocked.current = !!overlay
  }, [overlay])
  useEffect(() => {
    const element = host.current!
    try {
      engine.current = mountWalkway(element, collections, artist, {
        collection: setIndex,
        focus: setFocus,
        open: navigate,
        blocked: () => blocked.current,
        tooltip(x, y, text) {
          const el = tip.current
          if (!el) return
          el.hidden = !text
          if (el.textContent !== text) el.textContent = text
          if (text)
            el.style.transform =
              'translate(' +
              Math.min(x + 14, window.innerWidth - el.offsetWidth - 6) +
              'px,' +
              (y + 14) +
              'px)'
        },
      })
    } catch {
      setFallback(true)
    }
    return () => {
      engine.current?.dispose()
      engine.current = null
    }
  }, [collections, artist, navigate])
  const collection = collections[index]
  const step = (delta: number) => {
    if (engine.current) engine.current.jump(delta)
    else setIndex((index + delta + collections.length) % collections.length)
  }
  return (
    <section className="rotunda" aria-label="Museum rotunda">
      <div ref={host} className="rotunda-stage" />
      {fallback && (
        <div className="rotunda-fallback">
          {collection.prints.slice(0, 3).map((p) => (
            <Link key={p.href} to={p.href}>
              <img src={resolveAssetUrl(p.localPath ?? p.src)} alt={p.title} />
              <i>{p.title}</i>
            </Link>
          ))}
        </div>
      )}
      <span className="rotunda-tip" ref={tip} hidden aria-hidden="true" />
      {!focus && (
        <div className="rotunda-caption" aria-live="polite">
          <span>You are walking past</span>
          <h1>{collection.title.replaceAll("'", '’')}</h1>
          <Link to={'/shop/prints/' + collection.slug}>
            Enter the collection →
          </Link>
        </div>
      )}
      <div className="rotunda-controls">
        {!focus && (
          <div>
            <button
              className="round"
              aria-label="Previous collection"
              onClick={() => step(-1)}
            >
              ←
            </button>
            <button
              className="round"
              aria-label="Next collection"
              onClick={() => step(1)}
            >
              →
            </button>
          </div>
        )}
        <p>
          {focus
            ? focus.split('/').length === 4
              ? 'Click the plaque to open it'
              : 'Click the painting to open it'
            : 'Scroll or drag to walk round'}
          <br />
          <span>
            {focus
              ? 'Esc or click away to step back'
              : 'Click a painting to look closer'}
          </span>
        </p>
      </div>
    </section>
  )
}
