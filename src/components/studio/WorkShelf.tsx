import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { resolveAssetUrl } from '../../lib/assets'
import '../../styles/works.css'

export interface Piece {
  kind: string
  face: { kind: string; localPath: string }
  spine?: string
  spineWide?: number
  w: number
  h: number
}
interface Work {
  title: string
  piece: Piece
}

export function PieceFace({
  piece,
  controls = false,
}: {
  piece: Piece
  controls?: boolean
}) {
  const src = resolveAssetUrl(piece.face.localPath)
  return piece.face.kind === 'video' ? (
    <video src={src} autoPlay muted loop playsInline controls={controls} />
  ) : (
    <img src={src} alt="" draggable={false} />
  )
}

export function WorkShelf({
  works,
  onOpen,
  shelf = false,
}: {
  works: Work[]
  onOpen: (index: number) => void
  shelf?: boolean
}) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const target = useRef(0)
  const open = useRef(onOpen)
  open.current = onOpen
  const [index, setIndex] = useState(0)
  const [fallback, setFallback] = useState(false)
  const fallbackDrag = useRef<{
    x: number
    pos: number
    moved: boolean
  } | null>(null)
  const [flatPosition, setFlatPosition] = useState(0)
  const count = works.length
  function go(next: number) {
    const position = shelf ? Math.max(0, Math.min(count - 1, next)) : next
    target.current = position
    if (fallback) setFlatPosition(position)
    setIndex(((Math.round(position) % count) + count) % count)
  }
  useEffect(() => {
    const element = canvas.current!
    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({
        canvas: element,
        alpha: true,
        antialias: true,
      })
    } catch {
      setFallback(true)
      return
    }
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
    renderer.setClearColor(0, 0)
    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100)
    const textures: THREE.Texture[] = []
    const videos: HTMLVideoElement[] = []
    const loader = new THREE.TextureLoader()
    const loadTexture = (input: string) => {
      const texture = loader.load(resolveAssetUrl(input))
      texture.colorSpace = THREE.SRGBColorSpace
      textures.push(texture)
      return texture
    }
    const meshes = works.map(({ piece }, i) => {
      const framed = !shelf && piece.kind === 'screen'
      const ratio = framed ? 4 / 3 : piece.w / piece.h
      let face: THREE.Texture
      if (piece.face.kind === 'video') {
        const video = document.createElement('video')
        video.muted = video.loop = video.playsInline = true
        if (framed) {
          video.addEventListener('loadedmetadata', () => {
            const sourceRatio = video.videoWidth / video.videoHeight
            if (!sourceRatio) return
            face.repeat.set(Math.min(1, ratio / sourceRatio), Math.min(1, sourceRatio / ratio))
            face.offset.set((1 - face.repeat.x) / 2, (1 - face.repeat.y) / 2)
          }, { once: true })
        }
        video.src = resolveAssetUrl(piece.face.localPath)
        videos.push(video)
        face = new THREE.VideoTexture(video)
        face.colorSpace = THREE.SRGBColorSpace
        textures.push(face)
      } else {
        face = loadTexture(piece.face.localPath)
      }
      const height = ratio > 1.1 ? 1.99 : 2.65
      const width = height * ratio
      const depth =
        piece.kind === 'book'
          ? width * Math.max(shelf ? 0 : 0.09, (piece.spineWide ?? 1) / piece.w)
          : 0.045
      const spine = piece.spine ? loadTexture(piece.spine) : null
      const edge = new THREE.MeshBasicMaterial({ color: 0x181817 })
      const cover = new THREE.MeshBasicMaterial({ map: face })
      const binding = spine ? new THREE.MeshBasicMaterial({ map: spine }) : edge
      const page =
        piece.kind === 'book'
          ? new THREE.MeshBasicMaterial({ color: 0xc9c1b1 })
          : edge
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), [
        page,
        binding,
        page,
        page,
        framed ? edge : cover,
        edge,
      ])
      if (framed) {
        const aperture = new THREE.Mesh(new THREE.PlaneGeometry(width - 0.055 * ratio, height - 0.055), cover)
        aperture.position.z = depth / 2 + 0.001
        mesh.add(aperture)
      }
      mesh.userData.index = i
      scene.add(mesh)
      return mesh
    })
    let position = target.current
    let frame = 0
    let visible = false
    function render() {
      position += (target.current - position) * 0.15
      const narrow = camera.aspect < 1.25
      camera.position.set(0, 0.14, narrow ? 9.15 : 8.4)
      camera.lookAt(0, 0, 0)
      meshes.forEach((mesh, i) => {
        const offset = i - position
        const angle = (offset * Math.PI * 2) / count
        if (shelf) {
          mesh.position.set(
            offset * 3.8,
            0,
            1.4 - Math.min(Math.abs(offset) * 0.5, 1.2),
          )
          mesh.rotation.y = -0.25 - Math.max(-1, Math.min(1, offset)) * 0.35
        } else {
          mesh.position.set(
            Math.sin(angle) * (narrow ? 2.8 : 3.05) + Math.cos(angle) * 0.12,
            (Math.cos(angle) - 1) * 0.32,
            Math.cos(angle) * 2.6,
          )
          mesh.rotation.y = 0.29 * Math.cos(angle) + Math.sin(angle) * 0.62
        }
      })
      renderer.render(scene, camera)
      if (visible) frame = requestAnimationFrame(render)
    }
    const resize = new ResizeObserver(() => {
      const { width, height } = element.getBoundingClientRect()
      if (!width || !height) return
      renderer.setSize(width, height, false)
      camera.aspect = width / height
      camera.updateProjectionMatrix()
      if (!visible) render()
    })
    resize.observe(element)
    const visibility = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      cancelAnimationFrame(frame)
      for (const video of videos) {
        if (visible) void video.play().catch(() => {})
        else video.pause()
      }
      if (visible) render()
    })
    visibility.observe(element)
    let drag: {
      id: number
      start: number
      position: number
      moved: boolean
    } | null = null
    function start(event: PointerEvent) {
      if (drag || event.button !== 0) return
      drag = {
        id: event.pointerId,
        start: event.clientX,
        position: target.current,
        moved: false,
      }
      element.setPointerCapture(event.pointerId)
    }
    function move(event: PointerEvent) {
      if (!drag || event.pointerId !== drag.id) return
      const delta = event.clientX - drag.start
      if (Math.abs(delta) > 5) drag.moved = true
      if (drag.moved)
        go(drag.position - delta / Math.min(300, element.clientWidth * 0.55))
    }
    function end(event: PointerEvent) {
      if (!drag || event.pointerId !== drag.id) return
      if (!drag.moved && event.type === 'pointerup') {
        const rect = element.getBoundingClientRect()
        const ray = new THREE.Raycaster()
        ray.setFromCamera(
          new THREE.Vector2(
            ((event.clientX - rect.left) / rect.width) * 2 - 1,
            1 - ((event.clientY - rect.top) / rect.height) * 2,
          ),
          camera,
        )
        const hit = ray.intersectObjects(meshes, false)[0]
        if (hit) open.current(hit.object.userData.index)
      }
      go(Math.round(target.current))
      drag = null
    }
    element.addEventListener('pointerdown', start)
    element.addEventListener('pointermove', move)
    element.addEventListener('pointerup', end)
    element.addEventListener('pointercancel', end)
    return () => {
      element.removeEventListener('pointerdown', start)
      element.removeEventListener('pointermove', move)
      element.removeEventListener('pointerup', end)
      element.removeEventListener('pointercancel', end)
      resize.disconnect()
      visibility.disconnect()
      cancelAnimationFrame(frame)
      videos.forEach((v) => {
        v.pause()
        v.removeAttribute('src')
        v.load()
      })
      textures.forEach((t) => t.dispose())
      meshes.forEach((m) => {
        for (const child of m.children) {
          if (child instanceof THREE.Mesh) {
            child.geometry.dispose()
            child.material.dispose()
          }
        }
        m.geometry.dispose()
        new Set(m.material).forEach((mat) => mat.dispose())
      })
      renderer.dispose()
    }
  }, [works, shelf, count])
  return (
    <>
      <div className="work-stage">
        <canvas ref={canvas} hidden={fallback} aria-hidden="true" />
        {fallback ? (
          <div
            className="work-fallback"
            onPointerDown={(event) => {
              fallbackDrag.current = {
                x: event.clientX,
                pos: target.current,
                moved: false,
              }
            }}
            onPointerMove={(event) => {
              const drag = fallbackDrag.current
              if (!drag) return
              const dx = event.clientX - drag.x
              if (Math.abs(dx) > 5) {
                drag.moved = true
                event.currentTarget.setPointerCapture(event.pointerId)
                go(
                  drag.pos -
                    dx / Math.min(300, event.currentTarget.clientWidth * 0.55),
                )
              }
            }}
            onPointerUp={() => {
              go(Math.round(target.current))
              fallbackDrag.current = null
            }}
            onPointerCancel={() => {
              go(Math.round(target.current))
              fallbackDrag.current = null
            }}
          >
            {works.map((work, i) => {
              const offset = i - flatPosition
              const angle = (offset * 2 * Math.PI) / count
              const depth = shelf
                ? 1 - Math.min(2, Math.abs(offset)) * 0.4
                : Math.cos(angle)
              const x = shelf ? offset * 30 : Math.sin(angle) * 27
              const rotation = shelf ? -18 : 16 * Math.cos(angle) + Math.sin(angle) * 36
              return (
                <button
                  key={work.title}
                  className="work-fallback-piece"
                  aria-label={work.title}
                  style={{
                    aspectRatio: !shelf && work.piece.kind === 'screen' ? 4 / 3 : work.piece.w / work.piece.h,
                    zIndex: Math.round(depth * 10 + 12),
                    transform: `translate(-50%,-50%) translateX(${x}vw) translateY(${(1 - depth) * 3}vh) scale(${0.74 + depth * 0.26}) rotateY(${rotation}deg)`,
                  }}
                  tabIndex={index === i ? 0 : -1}
                  onClick={() => onOpen(i)}
                >
                  <PieceFace piece={work.piece} />
                  {work.piece.spine && (
                    <img
                      className="work-fallback-spine"
                      src={resolveAssetUrl(work.piece.spine)}
                      alt=""
                    />
                  )}
                </button>
              )
            })}
          </div>
        ) : (
          <button className="work-keyboard" onClick={() => onOpen(index)}>
            {works[index].title}
          </button>
        )}
      </div>
      {shelf && (
        <button className="work-shelf-label" onClick={() => onOpen(index)}>
          <strong>{works[index].title}</strong>
          <span className="meta">
            {'countLabel' in works[index]
              ? String(works[index].countLabel)
              : ''}
          </span>
        </button>
      )}
      <div className="work-controls">
        <button
          className="round"
          aria-label="Previous work"
          disabled={shelf && index === 0}
          onClick={() => go(Math.round(target.current) - 1)}
        >
          ←
        </button>
        <span className="meta">
          {shelf ? 'Drag along the shelf' : 'Drag to turn'}
        </span>
        <button
          className="round"
          aria-label="Next work"
          disabled={shelf && index === count - 1}
          onClick={() => go(Math.round(target.current) + 1)}
        >
          →
        </button>
      </div>
    </>
  )
}
