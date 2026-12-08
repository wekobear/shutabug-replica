import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import * as THREE from 'three'

// Paper dimensions are millimetres. Keep the long edge on the long axis of the artwork.
const millimetres: Record<string, number> = {
  a3: 420,
  a2: 594,
  a1: 841,
  a0: 1189,
}

export default function WallPreview({
  image,
  title,
  href,
  size,
}: {
  image: string
  title: string
  href: string
  size: string
}) {
  const host = useRef<HTMLDivElement>(null)
  const mesh = useRef<THREE.Mesh<
    THREE.PlaneGeometry,
    THREE.MeshStandardMaterial
  > | null>(null)
  const session = useRef<XRSession | null>(null)
  const [usdz, setUsdz] = useState('')
  const [canPlace, setCanPlace] = useState(false)
  const [message, setMessage] = useState('')
  useEffect(() => {
    let active = true,
      url = ''
    const load = async () => {
      const texture = await new THREE.TextureLoader().loadAsync(image)
      if (!active) {
        texture.dispose()
        return
      }
      texture.colorSpace = THREE.SRGBColorSpace
      const ratio = texture.image.width / texture.image.height
      const length = (millimetres[size] || 420) / 1000
      const plane = new THREE.Mesh(
        new THREE.PlaneGeometry(
          length * Math.min(ratio, 1),
          length / Math.max(ratio, 1),
        ),
        new THREE.MeshStandardMaterial({
          map: texture,
          side: THREE.DoubleSide,
        }),
      )
      mesh.current = plane
      if (document.createElement('a').relList.supports('ar')) {
        const { USDZExporter } =
          await import('three/examples/jsm/exporters/USDZExporter.js')
        const data = await new USDZExporter().parseAsync(plane, {
          quickLookCompatible: true,
          ar: {
            anchoring: { type: 'plane' },
            planeAnchoring: { alignment: 'vertical' },
          },
        })
        if (active) {
          url = URL.createObjectURL(
            new Blob([data], { type: 'model/vnd.usdz+zip' }),
          )
          setUsdz(url)
        }
      } else if (
        active &&
        (await navigator.xr?.isSessionSupported('immersive-ar'))
      )
        setCanPlace(true)
      else if (active)
        setMessage(
          'Open this page in an AR-capable mobile browser to place the print.',
        )
    }
    load().catch(() => {
      if (active) setMessage('The room preview is unavailable on this device.')
    })
    return () => {
      active = false
      void session.current?.end()
      if (url) URL.revokeObjectURL(url)
      mesh.current?.geometry.dispose()
      mesh.current?.material.map?.dispose()
      mesh.current?.material.dispose()
    }
  }, [size, image])
  async function place() {
    if (!mesh.current || !navigator.xr || session.current) return
    let renderer: THREE.WebGLRenderer | undefined
    try {
      const xr = await navigator.xr.requestSession('immersive-ar', {
        requiredFeatures: ['hit-test'],
      })
      session.current = xr
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true })
      const view = renderer
      view.xr.enabled = true
      view.xr.setReferenceSpaceType('local')
      host.current?.appendChild(view.domElement)
      xr.addEventListener(
        'end',
        () => {
          view.setAnimationLoop(null)
          view.dispose()
          view.domElement.remove()
          session.current = null
        },
        { once: true },
      )
      await view.xr.setSession(xr)
      const space = await xr.requestReferenceSpace('viewer')
      const hits = await xr.requestHitTestSource!({ space })
      const scene = new THREE.Scene()
      const camera = new THREE.PerspectiveCamera()
      const print = mesh.current
      if (!print) return
      print.visible = false
      scene.add(print, new THREE.HemisphereLight(0xffffff, 0xe2d9d2, 2.2))
      let placed = false
      xr.addEventListener('select', () => {
        if (print.visible) placed = !placed
      })
      view.setAnimationLoop((_, frame) => {
        const ref = view.xr.getReferenceSpace()
        const hit =
          ref && frame && hits && frame.getHitTestResults(hits)[0]?.getPose(ref)
        if (hit && !placed) {
          const pos = hit.transform.position
          print.position.set(pos.x, pos.y, pos.z)
          const eye = new THREE.Vector3().setFromMatrixPosition(
            view.xr.getCamera().matrixWorld,
          )
          print.lookAt(eye.x, pos.y, eye.z)
          print.visible = true
        }
        view.render(scene, camera)
      })
    } catch {
      await session.current?.end().catch(() => {})
      renderer?.dispose()
      setMessage('Allow camera access in an AR-capable browser and try again.')
    }
  }
  return (
    <main className="pdp-wall" ref={host}>
      <Link to={href}>← Back to the print</Link>
      <h1>See it on your wall</h1>
      <img src={image} alt={title} />
      <p>
        {title} · {size.toUpperCase()}
      </p>
      {usdz && (
        <a
          className="pdp-solid"
          rel="ar"
          href={usdz + '#allowsContentScaling=0'}
        >
          <img width="1" height="1" alt="" src={image} />
          Place on your wall
        </a>
      )}
      {canPlace && (
        <button className="pdp-solid" onClick={place}>
          Place on your wall
        </button>
      )}
      {message && <p role="status">{message}</p>}
    </main>
  )
}
