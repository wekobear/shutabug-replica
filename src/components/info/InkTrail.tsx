import { useEffect, useRef } from 'react'

export function InkTrail() {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const element = canvas.current!
    if (
      !matchMedia('(pointer:fine) and (prefers-reduced-motion:no-preference)')
        .matches
    )
      return
    const ctx = element.getContext('2d')
    if (!ctx) return
    const points: { x: number; y: number; time: number; width: number }[] = []
    let frame = 0
    function resize() {
      const scale = Math.min(devicePixelRatio, 2)
      element.width = innerWidth * scale
      element.height = innerHeight * scale
      ctx!.setTransform(scale, 0, 0, scale, 0, 0)
    }
    function paint(now: number) {
      frame = 0
      ctx!.clearRect(0, 0, innerWidth, innerHeight)
      while (points.length && now - points[0].time > 900) points.shift()
      ctx!.lineCap = 'round'
      for (let i = 1; i < points.length - 1; i++) {
        const [prev, p, next] = [points[i - 1], points[i], points[i + 1]]
        if (next.time - prev.time > 160) continue
        ctx!.strokeStyle =
          'rgba(255,255,255,' + (1 - (now - p.time) / 900) + ')'
        ctx!.lineWidth = p.width
        ctx!.beginPath()
        ctx!.moveTo((prev.x + p.x) / 2, (prev.y + p.y) / 2)
        ctx!.quadraticCurveTo(p.x, p.y, (p.x + next.x) / 2, (p.y + next.y) / 2)
        ctx!.stroke()
      }
      if (points.length) frame = requestAnimationFrame(paint)
    }
    function move(e: PointerEvent) {
      if (e.pointerType !== 'mouse') return
      const time = performance.now()
      const last = points.at(-1)
      const speed = last
        ? Math.hypot(e.clientX - last.x, e.clientY - last.y) /
          Math.max(1, time - last.time)
        : 0
      points.push({
        x: e.clientX,
        y: e.clientY,
        time,
        width: 3.2 - 2.3 * Math.min(1, speed / 1.8),
      })
      if (!frame) frame = requestAnimationFrame(paint)
    }
    resize()
    window.addEventListener('pointermove', move)
    window.addEventListener('resize', resize)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('resize', resize)
    }
  }, [])
  return <canvas ref={canvas} className="ink-trail" aria-hidden="true" />
}
