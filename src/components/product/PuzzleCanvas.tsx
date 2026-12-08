import { useEffect, useRef } from 'react'

const width = 720
const height = 1008
type Piece = {
  path: Path2D
  x: number
  y: number
  tx: number
  ty: number
  angle: number
}
function pieces(count: number) {
  const cols = count === 54 ? 6 : count === 1000 ? 25 : 20
  const rows = count / cols
  const w = width / cols
  const h = height / rows
  const result: Piece[] = []
  // Both cells sharing an edge trace the same symmetric neck and bulb in reverse.
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const path = new Path2D()
      path.moveTo(0, 0)
      const edge = (
        x: number,
        y: number,
        dx: number,
        dy: number,
        sign: number,
      ) => {
        const point = (a: number, b: number): [number, number] => [
          x + a * dx - b * dy * sign,
          y + a * dy + b * dx * sign,
        ]
        if (sign) {
          path.lineTo(...point(0.42, 0))
          path.bezierCurveTo(
            ...point(0.48, 0),
            ...point(0.32, 0.23),
            ...point(0.5, 0.23),
          )
          path.bezierCurveTo(
            ...point(0.68, 0.23),
            ...point(0.52, 0),
            ...point(0.58, 0),
          )
        }
        path.lineTo(x + dx, y + dy)
      }
      const sign = (r + c) % 2 ? 1 : -1
      edge(0, 0, w, 0, r ? sign : 0)
      edge(w, 0, 0, h, c < cols - 1 ? sign : 0)
      edge(w, h, -w, 0, r < rows - 1 ? sign : 0)
      edge(0, h, 0, -h, c ? sign : 0)
      path.closePath()
      result.push({ path, x: c * w, y: r * h, tx: c * w, ty: r * h, angle: 0 })
    }
  }
  return result
}

export default function PuzzleCanvas({
  image,
  title,
  count = 500,
  broken = false,
}: {
  image: string
  title: string
  count?: number
  broken?: boolean
}) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current!
    const ctx = canvas.getContext('2d')!
    const sheet = document.createElement('canvas')
    sheet.width = width
    sheet.height = height
    const art = sheet.getContext('2d')!
    const tiles = pieces(count)
    const img = new Image()
    let frame = 0
    let ready = false
    let held: Piece | undefined
    let offset = [0, 0]
    let start = 0
    const motion = !matchMedia('(prefers-reduced-motion: reduce)').matches
    const draw = (now: number) => {
      if (!ready) return
      const progress = motion && broken ? Math.min(1, (now - start) / 600) : 1
      const ease = 1 - Math.pow(1 - progress, 3)
      ctx.fillStyle = '#4b433b'
      ctx.fillRect(0, 0, width, height)
      ctx.drawImage(sheet, 0, 0)
      if (broken) {
        ctx.fillStyle = 'rgba(62,51,41,.89)'
        ctx.fillRect(0, 0, width, height)
      }
      for (const tile of tiles) {
        ctx.save()
        ctx.translate(
          tile.x + (tile.tx - tile.x) * ease,
          tile.y + (tile.ty - tile.y) * ease,
        )
        ctx.rotate(tile.angle * ease)
        if (broken) {
          ctx.save()
          ctx.clip(tile.path)
          ctx.drawImage(sheet, -tile.x, -tile.y)
          ctx.restore()
        }
        ctx.strokeStyle = '#1517139e'
        ctx.lineWidth = 1.5
        ctx.stroke(tile.path)
        ctx.translate(1, 1)
        ctx.strokeStyle = '#ffffff65'
        ctx.lineWidth = 1
        ctx.stroke(tile.path)
        ctx.restore()
      }
      if (progress < 1) frame = requestAnimationFrame(draw)
    }
    img.onload = () => {
      const scale = Math.max(width / img.width, height / img.height)
      art.drawImage(
        img,
        (width - img.width * scale) / 2,
        (height - img.height * scale) / 2,
        img.width * scale,
        img.height * scale,
      )
      if (broken)
        for (const piece of tiles) {
          piece.tx = 10 + Math.random() * (width - 50)
          piece.ty = 10 + Math.random() * (height - 55)
          piece.angle = (Math.random() - 0.5) * Math.PI
        }
      ready = true
      start = performance.now()
      draw(start)
    }
    img.src = image
    const pointer = (event: PointerEvent) => {
      const box = canvas.getBoundingClientRect()
      return [
        ((event.clientX - box.left) * width) / box.width,
        ((event.clientY - box.top) * height) / box.height,
      ]
    }
    const down = (event: PointerEvent) => {
      if (!broken || !ready) return
      const [x, y] = pointer(event)
      for (let i = tiles.length - 1; i >= 0; i--) {
        const p = tiles[i],
          dx = x - p.tx,
          dy = y - p.ty
        const cs = Math.cos(p.angle),
          sn = Math.sin(p.angle)
        if (ctx.isPointInPath(p.path, dx * cs + dy * sn, dy * cs - dx * sn)) {
          held = p
          offset = [dx, dy]
          tiles.push(...tiles.splice(i, 1))
          canvas.setPointerCapture(event.pointerId)
          break
        }
      }
    }
    const move = (event: PointerEvent) => {
      if (!held) return
      const [x, y] = pointer(event)
      held.tx = Math.min(width - 12, Math.max(8, x - offset[0]))
      held.ty = Math.min(height - 12, Math.max(8, y - offset[1]))
      draw(performance.now())
    }
    const release = () => {
      held = undefined
    }
    canvas.addEventListener('pointerdown', down)
    canvas.addEventListener('pointermove', move)
    canvas.addEventListener('lostpointercapture', release)
    return () => {
      cancelAnimationFrame(frame)
      img.onload = null
      canvas.removeEventListener('pointerdown', down)
      canvas.removeEventListener('pointermove', move)
      canvas.removeEventListener('lostpointercapture', release)
    }
  }, [image, count, broken])
  return (
    <canvas
      className={'puzzle-canvas' + (broken ? ' scattered' : '')}
      ref={ref}
      width={width}
      height={height}
      role="img"
      aria-label={
        count === 54
          ? title + ' — jigsaw preview'
          : title +
            ' — ' +
            count +
            ' piece jigsaw' +
            (broken ? ', scattered' : '')
      }
    />
  )
}
