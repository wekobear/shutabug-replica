import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { resolveAssetUrl } from '../../lib/assets'

export function Bust({ model }: { model: string }) {
  const canvas = useRef<HTMLCanvasElement>(null)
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
      return
    }
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
    const scene = new THREE.Scene()
    const camera = new THREE.OrthographicCamera(-1, 1, 0.54, -0.29, 0.1, 10)
    camera.position.z = 3
    const key = new THREE.DirectionalLight(0xffffff, 2.5)
    key.position.set(3, 3, 2)
    scene.add(key, new THREE.AmbientLight(0xffffff, 0.45))
    const pigment = new THREE.MeshStandardMaterial({
      color: 0x555452,
      roughness: 1,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    })
    const chalk = new THREE.LineBasicMaterial({
      color: 0xc9c8c4,
      transparent: true,
      opacity: 0.62,
    })
    const bust = new THREE.Group()
    scene.add(bust)
    let active = true
    let visible = true
    let frame = 0
    let pointerX = 0
    let pointerY = 0
    let rotation = (-18 * Math.PI) / 180
    const draw = () => {
      frame = 0
      if (!active || !visible) return
      const progress = Math.max(0, Math.min(1, scrollY / (innerHeight * 1.18)))
      const angle = ((-18 + progress * 80) * Math.PI) / 180 + pointerX
      rotation += (angle - rotation) * 0.16
      bust.rotation.set(pointerY, rotation, 0)
      renderer.render(scene, camera)
      if (bust.children.length) element.dataset.ready = 'true'
      if (Math.abs(angle - rotation) > 0.0003) requestDraw()
    }
    function requestDraw() {
      if (active && visible && !frame) frame = requestAnimationFrame(draw)
    }
    function resize() {
      const { width, height } = element.getBoundingClientRect()
      if (!height || !width) return
      const mobile = matchMedia('(max-width:720px)').matches
      chalk.color.set(mobile ? 0x111110 : 0xc9c8c4)
      chalk.opacity = mobile ? 0.85 : 0.62
      pigment.color.set(mobile ? 0x8d8c88 : 0x555452)
      const halfWidth = ((camera.top - camera.bottom) * width) / height / 2
      camera.left = -halfWidth
      camera.right = halfWidth
      camera.updateProjectionMatrix()
      renderer.setSize(width, height, false)
      requestDraw()
    }
    function tilt(event: PointerEvent) {
      if (event.pointerType !== 'mouse') return
      pointerX = (event.clientX / innerWidth - 0.5) * 0.09
      pointerY = (event.clientY / innerHeight - 0.5) * 0.04
      requestDraw()
    }
    const resizeObserver = new ResizeObserver(resize)
    resizeObserver.observe(element)
    const visibility = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      requestDraw()
    })
    visibility.observe(element)
    const geometries = new Set<THREE.BufferGeometry>()
    new GLTFLoader()
      .setMeshoptDecoder(MeshoptDecoder)
      .load(resolveAssetUrl(model), ({ scene: sculpture }) => {
        sculpture.traverse((part) => {
          if (!(part instanceof THREE.Mesh || part instanceof THREE.Line))
            return
          const originals = Array.isArray(part.material)
            ? part.material
            : [part.material]
          originals.forEach((material) => material.dispose())
          if (!active) {
            part.geometry.dispose()
            return
          }
          geometries.add(part.geometry)
          part.material = part instanceof THREE.Line ? chalk : pigment
        })
        if (active) {
          bust.add(sculpture)
          requestDraw()
        }
      })
    const lost = () => {
      delete element.dataset.ready
    }
    element.addEventListener('webglcontextlost', lost)
    element.addEventListener('webglcontextrestored', requestDraw)
    resize()
    window.addEventListener('pointermove', tilt, { passive: true })
    window.addEventListener('scroll', requestDraw, { passive: true })
    return () => {
      active = false
      delete element.dataset.ready
      element.removeEventListener('webglcontextlost', lost)
      element.removeEventListener('webglcontextrestored', requestDraw)
      cancelAnimationFrame(frame)
      resizeObserver.disconnect()
      visibility.disconnect()
      window.removeEventListener('pointermove', tilt)
      window.removeEventListener('scroll', requestDraw)
      geometries.forEach((g) => g.dispose())
      pigment.dispose()
      chalk.dispose()
      renderer.dispose()
    }
  }, [model])
  return (
    <canvas
      className="info-bust"
      ref={canvas}
      style={{
        backgroundImage:
          'url(' + resolveAssetUrl('models/about-head-still.webp') + ')',
      }}
      aria-label="Sculpted portrait of Mayowa Alabi"
      role="img"
    />
  )
}
