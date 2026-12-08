import { useEffect, useMemo, useRef } from 'react'
import QRCode from '../../../vendor/qr-encoder'

export default function RoomPanel({
  href,
  copy,
  onClose,
}: {
  href: string
  copy: { title: string; body: string; note: string; closeLabel: string }
  onClose: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const qr = useMemo(() => {
    const code = new QRCode(-1, 1)
    code.addData(href)
    code.make()
    const count = code.getModuleCount()
    const squares = []
    for (let y = 0; y < count; y++)
      for (let x = 0; x < count; x++)
        if (code.isDark(y, x))
          squares.push('M' + (x + 4) + ' ' + (y + 4) + 'h1v1h-1z')
    return { dimension: count + 8, path: squares.join('') }
  }, [href])
  useEffect(() => {
    const el = dialog.current!
    el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog
      className="pdp-room"
      ref={dialog}
      onCancel={onClose}
      onClick={(event) => {
        if (event.target !== event.currentTarget) return
        const rect = event.currentTarget.getBoundingClientRect()
        if (
          event.clientX < rect.left ||
          event.clientX > rect.right ||
          event.clientY < rect.top ||
          event.clientY > rect.bottom
        )
          onClose()
      }}
      aria-labelledby="room-title"
    >
      <h2 id="room-title">{copy.title}</h2>
      <p>{copy.body}</p>
      <a href={href} aria-label="Open the room preview">
        <svg
          role="img"
          aria-label="Scan to view this print in your room"
          viewBox={`0 0 ${qr.dimension} ${qr.dimension}`}
          shapeRendering="crispEdges"
        >
          <rect width="100%" height="100%" fill="white" />
          <path fill="black" d={qr.path} />
        </svg>
      </a>
      <p>{copy.note}</p>
      <button autoFocus className="pdp-solid" onClick={onClose}>
        {copy.closeLabel}
      </button>
    </dialog>
  )
}
