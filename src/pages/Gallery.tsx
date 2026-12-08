import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
} from 'react'
import { Link } from 'react-router-dom'
import { useData, type Print } from '../lib/data'
import { resolveAssetUrl } from '../lib/assets'
import { useStore } from '../state/store'

// Each wall plane is projected between its left and right vertical edges.
type Plane = [
  xLeft: number,
  xRight: number,
  topLeft: number,
  topRight: number,
  bottomLeft: number,
  bottomRight: number,
]
const planes: Plane[] = [
  [1204, 1600, 202, 80, 517, 626],
  [918, 1126, 272, 223, 458, 500],
  [756, 882, 299, 279, 436, 451],
  [631, 730, 313, 303, 422, 431],
  [517, 608, 321, 315, 415, 420],
  [422, 474, 328, 326, 415, 416],
  [306, 357, 328, 327, 410, 410],
  [169, 275, 198, 260, 518, 465],
]
function project([left, right, top, farTop, bottom, farBottom]: Plane) {
  const depth = (bottom - top) / (farBottom - farTop)
  const matrix = [
    (right * depth - left) / 200,
    (farTop * depth - top) / 200,
    0,
    (depth - 1) / 200,
    0,
    (bottom - top) / 150,
    0,
    0,
    0,
    0,
    1,
    0,
    left,
    top,
    0,
    1,
  ]
  return 'matrix3d(' + matrix.join(',') + ')'
}
export default function Gallery() {
  const { collections, artist } = useData('home-rotunda')
  const { overlay } = useStore()
  const [section, setSection] = useState(0)
  const [focused, focus] = useState<Print | null>(null)
  const ref = useRef<HTMLElement>(null)
  const [size, resize] = useState([1425, 833])
  const drag = useRef<number | null>(null)
  const ignoreClick = useRef(false)
  const lastWheel = useRef(0)
  const current = collections[section]
  const next = collections[(section + 1) % collections.length]
  const step = (dir: number) => {
    focus(null)
    setSection((n) => (n + dir + collections.length) % collections.length)
  }
  useLayoutEffect(() => {
    const observer = new ResizeObserver(([entry]) =>
      resize([entry.contentRect.width, entry.contentRect.height]),
    )
    observer.observe(ref.current!)
    return () => observer.disconnect()
  }, [])
  useEffect(() => {
    const handle = (e: KeyboardEvent) => {
      if (
        overlay ||
        (e.target instanceof Element &&
          e.target.closest('input,select,textarea'))
      )
        return
      if (e.key === 'Escape') focus(null)
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault()
        step(e.key === 'ArrowRight' ? 1 : -1)
      }
    }
    window.addEventListener('keydown', handle)
    return () => window.removeEventListener('keydown', handle)
  }, [overlay, collections.length])
  const sy = size[1] / 833
  const sx = size[0] < 850 ? sy : size[0] / 1425
  const offset = size[0] / 2 - (size[0] < 850 ? 795 : 712.5) * sx
  const picture = (i: number) =>
    i === 6
      ? next.prints[0]
      : current.prints[(i === 7 ? 6 : i) % current.prints.length]
  return (
    <section className="gallery" ref={ref} aria-label="Rotunda gallery">
      <div
        className="gallery-scene"
        onPointerDown={(e) => {
          drag.current = e.clientX
          ignoreClick.current = false
        }}
        onPointerUp={(e) => {
          if (
            drag.current !== null &&
            Math.abs(e.clientX - drag.current) > 30
          ) {
            step(e.clientX < drag.current ? 1 : -1)
            ignoreClick.current = true
          }
          drag.current = null
        }}
        onPointerCancel={() => {
          drag.current = null
        }}
        onWheel={(e) => {
          if (
            Math.max(Math.abs(e.deltaX), Math.abs(e.deltaY)) < 6 ||
            performance.now() - lastWheel.current < 550
          )
            return
          lastWheel.current = performance.now()
          step(
            (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) > 0
              ? 1
              : -1,
          )
        }}
      >
        <div
          className="projection"
          style={{
            transform:
              'translateX(' + offset + 'px) scale(' + sx + ',' + sy + ')',
          }}
        >
          <div className="room-wall" />
          <div className="room-ceiling" />
          <div className="room-floor" />
          <div className="near-wall" />
          {planes.map((plane, i) => (
            <div
              aria-hidden="true"
              key={i}
              className="plane light-plane"
              style={
                {
                  transform: project(plane),
                  '--halo': i === 7 ? '.34' : '1',
                } as CSSProperties
              }
            >
              <div className="spotlight" />
            </div>
          ))}
          {planes.map((plane, i) => {
            const print = picture(i)
            const isTitle = i === 5
            return (
              <div
                key={i}
                className="plane"
                style={{ transform: project(plane) }}
              >
                {isTitle ? (
                  <Link className="wall-card" to={'/shop/prints/' + next.slug}>
                    <strong>{next.title}</strong>
                    <small>{next.count} prints</small>
                  </Link>
                ) : (
                  <>
                    <button
                      tabIndex={focused ? -1 : 0}
                      className="painting"
                      onClick={() => {
                        if (!ignoreClick.current) focus(print)
                      }}
                      aria-label={'Look closer at ' + print.title}
                    >
                      <img
                        draggable={false}
                        src={resolveAssetUrl(print.localPath ?? print.src)}
                        alt={print.title}
                      />
                    </button>
                    <div className="placard">
                      {artist}
                      <i>{print.title}</i>
                      <small>{i === 6 ? next.title : current.title}</small>
                    </div>
                  </>
                )}
              </div>
            )
          })}
        </div>
      </div>
      <nav className="view-switch" aria-label="Gallery view">
        <span>Gallery</span>
        <Link to="/index?view=list">List</Link>
      </nav>
      {focused && (
        <div className="closer" onClick={() => focus(null)}>
          <button
            className="round"
            aria-label="Step back"
            onClick={() => focus(null)}
          >
            ×
          </button>
          <Link to={focused.href} onClick={(e) => e.stopPropagation()}>
            <img src={resolveAssetUrl(focused.large)} alt={focused.title} />
            <p>
              {artist}
              <i>{focused.title}</i>
              <span className="text-cta">Open the print →</span>
            </p>
          </Link>
        </div>
      )}
      {!focused && (
        <div className="gallery-hud" aria-live="polite">
          <span className="meta">You are walking past</span>
          <h1>{current.title.replaceAll("'", '’')}</h1>
          <Link className="text-cta" to={'/shop/prints/' + current.slug}>
            Enter the collection →
          </Link>
        </div>
      )}
      {!focused && (
        <div className="walk-controls">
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
          <p className="meta">
            Scroll or drag to walk round
            <br />
            <span>Click a painting to look closer</span>
          </p>
        </div>
      )}
    </section>
  )
}
