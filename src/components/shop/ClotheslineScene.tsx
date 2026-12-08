import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import type { CatalogueItem } from '../gallery/IndexListView'
import { useStore } from '../../state/store'
import '../../styles/clothesline.css'

interface Props {
  items: CatalogueItem[]
  collection?: { title: string; description: string | null }
}
const wrap = (n: number, count: number) => ((n % count) + count) % count
const twoDigits = (n: number) => String(n).padStart(2, '0')

export default function ClotheslineScene({ items, collection }: Props) {
  const stage = useRef<HTMLDivElement>(null)
  const meter = useRef<HTMLSpanElement>(null)
  const slideTo = useRef<(index: number) => void>(() => {})
  const blockClick = useRef(false)
  const [active, setActive] = useState(0)
  const [expanded, setExpanded] = useState(false)
  const [size, setSize] = useState({
    width: window.innerWidth,
    height: window.innerHeight - 67,
  })
  const { overlay } = useStore()
  const blocked = useRef(overlay !== null)
  blocked.current = overlay !== null

  const count = items.length
  const mobile = size.width <= 720
  const edge = Math.min(size.width * (mobile ? 0.77 : 0.27), size.height * 0.47)
  const peg = mobile ? 21 : 24
  const sag = Math.min(67, size.height * 0.09)
  const wireMiddle =
    size.height * (mobile ? 0.132 : 0.228) +
    (collection ? (mobile ? 145 : 30) : 0)
  // A hanging, uniform cable follows cosh(x). Use the same curve for each peg and the wire.
  const heightAt = (x: number) =>
    wireMiddle -
    (sag * (Math.cosh((2 * x) / size.width) - 1)) / (Math.cosh(1) - 1)
  const wire = Array.from({ length: 65 }, (_, i) => {
    const x = (size.width * i) / 64
    return (
      (i ? 'L' : 'M') +
      x.toFixed(2) +
      ' ' +
      heightAt(x - size.width / 2).toFixed(2)
    )
  }).join(' ')

  useEffect(() => {
    const el = stage.current!
    const observer = new ResizeObserver(([entry]) =>
      setSize({
        width: entry.contentRect.width,
        height: entry.contentRect.height,
      }),
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  // Keep pointer-frequency updates on the elements. React only updates the caption at a new sheet.
  const ratios = items.map((item) => item.ratio).join(',')
  const restingIndex = useRef(0)
  useEffect(() => {
    const el = stage.current!
    const sheets = [...el.querySelectorAll<HTMLAnchorElement>('.hanging-sheet')]
    const gap = size.width * (mobile ? 0.22 : 0.065)
    const widths = ratios
      .split(',')
      .map((value) => edge * Math.min(1, Number(value)))
    const centers = [0]
    for (let i = 0; i < count; i++)
      centers.push(centers[i] + (widths[i] + widths[(i + 1) % count]) / 2 + gap)
    const period = centers[count]
    const angles = Array(count).fill(0) as number[]
    const speeds = Array(count).fill(0) as number[]
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
    let position = centers[restingIndex.current]
    let target = position
    let pointer: {
      id: number
      start: number
      last: number
      time: number
      velocity: number
    } | null = null
    let lastFrame = 0
    let frame = 0
    let wheelTimer: ReturnType<typeof setTimeout>
    const offset = (x: number) => wrap(x + period / 2, period) - period / 2
    function nearest(x: number) {
      let nearestIndex = 0
      for (let i = 1; i < count; i++) {
        if (
          Math.abs(offset(centers[i] - x)) <
          Math.abs(offset(centers[nearestIndex] - x))
        )
          nearestIndex = i
      }
      return nearestIndex
    }
    function draw(now: number) {
      frame = 0
      const dt = lastFrame ? Math.min((now - lastFrame) / 1000, 0.032) : 1 / 60
      lastFrame = now
      const previous = position
      position +=
        (target - position) *
        (reduce ? 1 : 1 - Math.exp(-dt * (pointer ? 32 : 10)))
      const velocity = (position - previous) / Math.max(0.001, dt)
      const selected = nearest(position)
      if (selected !== restingIndex.current) {
        restingIndex.current = selected
        setActive(selected)
      }
      let moving = Math.abs(target - position) > 0.05
      for (let i = 0; i < count; i++) {
        const x = offset(centers[i] - position)
        const spring = 36 + (i % 5) * 3
        const equilibrium = reduce
          ? 0
          : Math.max(-15, Math.min(15, -velocity * 0.016))
        speeds[i] += ((equilibrium - angles[i]) * spring - speeds[i] * 5) * dt
        angles[i] += speeds[i] * dt
        moving ||= Math.abs(speeds[i]) + Math.abs(angles[i]) > 0.06
        const slope = reduce
          ? 0
          : Math.max(-4, Math.min(4, (x / size.width) * 6))
        sheets[i].hidden = Math.abs(x) > size.width / 2 + edge
        if (sheets[i].hidden) continue
        sheets[i].style.transform =
          'translate(' +
          (size.width / 2 + x - widths[i] / 2) +
          'px,' +
          heightAt(x) +
          'px) rotate(' +
          (angles[i] + slope) +
          'deg)'
        sheets[i].style.opacity = collection
          ? String(1 - Math.min(0.62, Math.abs(x) / size.width))
          : '1'
        sheets[i].tabIndex = i === selected ? 0 : -1
      }
      if (meter.current)
        meter.current.style.transform =
          'scaleX(' +
          Math.min(
            1,
            0.14 + Math.abs(velocity) / 1500 + Math.abs(angles[selected]) / 25,
          ) +
          ')'
      if (moving) schedule()
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(draw)
    }
    function snap(x: number) {
      target = x + offset(centers[nearest(x)] - x)
      schedule()
    }
    slideTo.current = (i) => {
      target += offset(centers[wrap(i, count)] - target)
      schedule()
    }
    function start(event: PointerEvent) {
      if (blocked.current || event.button !== 0 || pointer) return
      clearTimeout(wheelTimer)
      blockClick.current = false
      pointer = {
        id: event.pointerId,
        start: event.clientX,
        last: event.clientX,
        time: event.timeStamp,
        velocity: 0,
      }
    }
    function move(event: PointerEvent) {
      if (!pointer || pointer.id !== event.pointerId) return
      const delta = pointer.last - event.clientX
      if (Math.abs(event.clientX - pointer.start) > 5) {
        blockClick.current = true
        el.setPointerCapture(event.pointerId)
      }
      target += delta
      pointer.velocity = delta / Math.max(5, event.timeStamp - pointer.time)
      pointer.time = event.timeStamp
      pointer.last = event.clientX
      schedule()
    }
    function finish(event: PointerEvent) {
      if (!pointer || pointer.id !== event.pointerId) return
      const fling =
        event.type === 'pointerup' && event.timeStamp - pointer.time < 100
          ? Math.max(-edge, Math.min(edge, pointer.velocity * 120))
          : 0
      pointer = null
      if (el.hasPointerCapture(event.pointerId))
        el.releasePointerCapture(event.pointerId)
      snap(target + fling)
    }
    function wheel(event: WheelEvent) {
      if (blocked.current || event.ctrlKey || count < 2) return
      event.preventDefault()
      const delta =
        Math.abs(event.deltaX) > Math.abs(event.deltaY)
          ? event.deltaX
          : event.deltaY
      target +=
        delta *
        (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? size.height : 1)
      clearTimeout(wheelTimer)
      wheelTimer = setTimeout(() => snap(target), 130)
      schedule()
    }
    function keydown(event: KeyboardEvent) {
      if (
        blocked.current ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        (event.target instanceof HTMLElement &&
          event.target.closest('input,select,textarea,[role="dialog"]'))
      )
        return
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
      event.preventDefault()
      slideTo.current(nearest(target) + (event.key === 'ArrowLeft' ? -1 : 1))
    }
    draw(performance.now())
    el.addEventListener('pointerdown', start)
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', finish)
    window.addEventListener('pointercancel', finish)
    el.addEventListener('wheel', wheel, { passive: false })
    window.addEventListener('keydown', keydown)
    return () => {
      clearTimeout(wheelTimer)
      cancelAnimationFrame(frame)
      el.removeEventListener('pointerdown', start)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', finish)
      window.removeEventListener('pointercancel', finish)
      el.removeEventListener('wheel', wheel)
      window.removeEventListener('keydown', keydown)
    }
  }, [ratios, count, size, edge, mobile, wireMiddle, sag, collection])

  const current = items[active]
  return (
    <main className="clothesline">
      <div className="line-stage" ref={stage} aria-label="Hanging artworks">
        <svg
          className="line-wire"
          width="100%"
          height="100%"
          aria-hidden="true"
        >
          <path d={wire} />
        </svg>
        {items.map((item, i) => (
          <Link
            to={item.href}
            key={item.href}
            className="hanging-sheet"
            aria-label={item.title}
            draggable={false}
            style={{ width: edge * Math.min(1, item.ratio), paddingTop: peg }}
            onClick={(event) => {
              if (blockClick.current && event.detail !== 0)
                event.preventDefault()
              else if (i !== active) {
                event.preventDefault()
                slideTo.current(i)
              }
            }}
          >
            <img
              alt=""
              src={item.image}
              loading={i < 3 || i >= count - 2 ? 'eager' : 'lazy'}
              style={{ aspectRatio: item.ratio }}
              draggable={false}
            />
          </Link>
        ))}
      </div>
      {collection && (
        <header className={'line-intro' + (expanded ? ' expanded' : '')}>
          <Link to="/shop/prints">← All collections</Link>
          <h1>{collection.title}</h1>
          {collection.description && (
            <div>
              <p>{collection.description}</p>
              <button
                aria-expanded={expanded}
                onClick={() => setExpanded(!expanded)}
              >
                {expanded ? 'Collapse −' : 'Read more +'}
              </button>
            </div>
          )}
        </header>
      )}
      <div className="line-caption" aria-live="polite">
        <h2>
          <Link to={current.href}>
            {current.title}
            {current.price && ' — ' + current.price}
          </Link>
        </h2>
        {current.caption && <p>{current.caption}</p>}
        <div className="line-sway">
          <i>
            <span ref={meter} />
          </i>
          Sway
        </div>
      </div>
      <div className="line-counter">
        <p>
          {twoDigits(active + 1)} <i /> {twoDigits(count)}
        </p>
        {collection ? 'Tap the middle sheet to buy' : 'Drag to run the line'}
      </div>
    </main>
  )
}
