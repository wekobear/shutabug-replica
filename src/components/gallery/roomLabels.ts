import { CanvasTexture, SRGBColorSpace } from 'three'
import type { Collection, Print } from '../../lib/data'

function surface(width: number, height: number) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  return canvas.getContext('2d')!
}
function texture(context: CanvasRenderingContext2D) {
  const result = new CanvasTexture(context.canvas)
  result.colorSpace = SRGBColorSpace
  return result
}
function fitLine(ctx: CanvasRenderingContext2D, value: string, width: number) {
  if (ctx.measureText(value).width <= width) return value
  while (value.length && ctx.measureText(value + '…').width > width)
    value = value.slice(0, -1)
  return value + '…'
}
export function museumLabel(
  artist: string,
  collection: Collection,
  print?: Print,
) {
  const ctx = surface(512, print ? 256 : 640)
  ctx.fillStyle = print ? '#f7f6f2' : '#efede7'
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height)
  ctx.fillStyle = '#1a1a1a'
  ctx.textBaseline = 'top'
  if (print) {
    ctx.font = '52px Kalice, Georgia, serif'
    ctx.fillText(artist, 18, 23)
    ctx.font = 'italic 49px Kalice, Georgia, serif'
    ctx.fillText(fitLine(ctx, print.title, 478), 18, 85)
    ctx.font = '21px monospace'
    ctx.letterSpacing = '2px'
    ctx.fillText(fitLine(ctx, collection.title.toUpperCase(), 478), 18, 177)
  } else {
    ctx.font =
      '66px ' +
      getComputedStyle(document.documentElement).getPropertyValue('--display')
    let line = ''
    let y = 70
    for (const word of collection.title.toUpperCase().split(' ')) {
      if (line && ctx.measureText(line + ' ' + word).width > 430) {
        ctx.fillText(line, 40, y)
        y += 70
        line = ''
      }
      line += (line ? ' ' : '') + word
    }
    ctx.fillText(line, 40, y)
    ctx.font = '23px monospace'
    ctx.fillText(collection.count + ' PRINTS', 40, y + 103)
  }
  return texture(ctx)
}
export function lampTexture() {
  const ctx = surface(256, 256)
  const gradient = ctx.createRadialGradient(128, 128, 0, 128, 128, 128)
  gradient.addColorStop(0, '#fff4e2')
  gradient.addColorStop(0.4, 'rgba(255,244,226,.72)')
  gradient.addColorStop(0.72, 'rgba(255,244,226,.21)')
  gradient.addColorStop(1, 'rgba(255,244,226,0)')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, 256, 256)
  return texture(ctx)
}
