import * as T from 'three'
import { resolveAssetUrl } from '../../lib/assets'
import type { Collection, Print } from '../../lib/data'
import { lampTexture, museumLabel } from './roomLabels'

interface Bay {
  collection: number
  outer?: Print
  inner?: Print
}
interface Exhibit {
  href: string
  collection: number
  divider: boolean
  angle: number
  inner: boolean
}
const gap = 2.5 / 12
const mod = T.MathUtils.euclideanModulo
type Picture = T.Mesh<T.PlaneGeometry, T.MeshBasicMaterial>

export function mountWalkway(
  host: HTMLElement,
  collections: Collection[],
  artist: string,
  ui: {
    collection: (index: number) => void
    focus: (href: string | null) => void
    tooltip: (x: number, y: number, text: string) => void
    open: (href: string) => void
    blocked: () => boolean
  },
) {
  const renderer = new T.WebGLRenderer({
    antialias: true,
    powerPreference: 'low-power',
  })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  const canvas = renderer.domElement
  host.appendChild(canvas)
  const room = new T.Scene()
  const camera = new T.PerspectiveCamera(62, 1, 0.1, 60)
  const fog = new T.Fog('#f0efeb', 8, 24)
  room.fog = fog
  const solid = (geometry: T.BufferGeometry, color: string, side: T.Side) => {
    const mesh = new T.Mesh(geometry, new T.MeshBasicMaterial({ color, side }))
    room.add(mesh)
    return mesh
  }
  const floor = solid(
    new T.RingGeometry(7.2, 12.2, 160),
    '#d3d1cb',
    T.FrontSide,
  )
  floor.rotation.x = -Math.PI / 2
  const outer = solid(
    new T.CylinderGeometry(12, 12, 3.6, 160, 1, true),
    '#fbfaf7',
    T.BackSide,
  )
  const inner = solid(
    new T.CylinderGeometry(7.4, 7.4, 3.6, 120, 1, true),
    '#f4f3ef',
    T.FrontSide,
  )
  outer.position.y = inner.position.y = 1.8
  const lamp = lampTexture()
  const halo = new T.MeshBasicMaterial({
    map: lamp,
    blending: T.AdditiveBlending,
    transparent: true,
    depthWrite: false,
  })
  const pool = halo.clone()
  const theme = () => {
    const dark = document.documentElement.dataset.theme === 'dark'
    room.background = new T.Color(dark ? '#11151f' : '#f0efeb')
    fog.color.copy(room.background)
    floor.material.color.set(dark ? '#2a2a2e' : '#d3d1cb')
    outer.material.color.set(dark ? '#e9e7e1' : '#fbfaf7')
    inner.material.color.set(dark ? '#e2e0da' : '#f4f3ef')
    halo.opacity = dark ? 0.55 : 0.22
    pool.opacity = dark ? 0.16 : 0.05
  }
  theme()
  const observer = new MutationObserver(theme)
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme'],
  })

  const bays: Bay[] = []
  const starts: number[] = []
  collections.forEach((collection, index) => {
    bays.push({ collection: index })
    starts.push(bays.length)
    const count = Math.ceil(collection.prints.length * 0.625)
    const innerPrints = collection.prints.slice(count)
    // The first near-wall work hangs opposite the second bay on the outer wall.
    collection.prints.slice(0, count).forEach((print, i) => {
      const innerPrint =
        i < innerPrints.length
          ? innerPrints[(i + 1) % innerPrints.length]
          : undefined
      bays.push({ collection: index, outer: print, inner: innerPrint })
    })
  })
  const loader = new T.TextureLoader()
  const slots = new Map<number, { group: T.Group; clean: () => void }>()
  const targets = new Map<Picture, Exhibit>()
  // Bend flat decals onto the cylinder so their edges stay above the plaster.
  function sheet(
    w: number,
    h: number,
    material: T.MeshBasicMaterial,
    radius: number,
    convex: boolean,
  ) {
    const geometry = new T.PlaneGeometry(w, h, 14, 1)
    const points = geometry.attributes.position
    for (let i = 0; i < points.count; i++) {
      const a = points.getX(i) / radius
      points.setXYZ(
        i,
        Math.sin(a) * radius,
        points.getY(i),
        (convex ? -1 : 1) * radius * (1 - Math.cos(a)),
      )
    }
    geometry.computeBoundingSphere()
    return new T.Mesh(geometry, material)
  }
  function showBay(id: number) {
    const bay = bays[mod(id, bays.length)]
    const collection = collections[bay.collection]
    const group = new T.Group()
    const cleanups: (() => void)[] = []
    function hang(print: Print | undefined, convex: boolean) {
      const angle = (id + (convex ? 1.28 : 0)) * gap
      const radius = convex ? 7.43 : 11.97
      const mount = new T.Group()
      mount.position.set(
        radius * Math.sin(angle),
        1.6,
        radius * Math.cos(angle),
      )
      mount.rotation.y = angle + (convex ? 0 : Math.PI)
      group.add(mount)
      const width = print ? 1.45 * print.ratio : 1.16
      const height = 1.45
      const tex = print
        ? loader.load(resolveAssetUrl(print.localPath ?? print.src))
        : museumLabel(artist, collection)
      tex.colorSpace = T.SRGBColorSpace
      tex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy())
      const material = new T.MeshBasicMaterial({ map: tex })
      const picture = sheet(width, height, material, radius, convex)
      picture.position.z = 0.012
      mount.add(picture)
      targets.set(picture, {
        angle,
        inner: convex,
        collection: bay.collection,
        divider: !print,
        href: print?.href ?? '/shop/prints/' + collection.slug,
      })
      cleanups.push(() => {
        targets.delete(picture)
        tex.dispose()
        material.dispose()
      })
      if (print) {
        const label = museumLabel(artist, collection, print)
        const mat = new T.MeshBasicMaterial({ map: label })
        const tag = new T.Mesh(new T.PlaneGeometry(0.55, 0.275), mat)
        const side = (-width / 2 + 0.275) / radius
        tag.position.set(
          radius * Math.sin(side),
          -0.94,
          0.02 + (convex ? -1 : 1) * radius * (1 - Math.cos(side)),
        )
        tag.rotation.y = side * (convex ? 1 : -1)
        mount.add(tag)
        cleanups.push(() => {
          label.dispose()
          mat.dispose()
        })
      }
      const glow = sheet(Math.min(2.48, width + 1), 3.55, halo, radius, convex)
      glow.position.y = 0.19
      mount.add(glow)
      const light = new T.Mesh(new T.PlaneGeometry(2.3, 1.56), pool)
      light.rotation.x = -Math.PI / 2
      light.position.set(0, -1.596, 0.95)
      mount.add(light)
    }
    hang(bay.outer, false)
    if (bay.inner) hang(bay.inner, true)
    room.add(group)
    slots.set(id, {
      group,
      clean: () => {
        room.remove(group)
        group.traverse((child) => {
          if (child instanceof T.Mesh) child.geometry.dispose()
        })
        cleanups.forEach((fn) => fn())
      },
    })
  }

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  let position = starts[0],
    destination = position,
    velocity = 0
  let active = 0,
    focused: Exhibit | null = null
  let inside = false,
    pressing = false,
    dragged = false
  let downX = 0,
    downY = 0,
    lastX = 0,
    lastMove = 0,
    cursorX = 0,
    cursorY = 0
  const pointer = new T.Vector2()
  const ray = new T.Raycaster()
  const desired = new T.Vector3(),
    aim = new T.Vector3(),
    currentAim = new T.Vector3()
  function hit() {
    ray.setFromCamera(pointer, camera)
    const objects = ray.intersectObjects([...targets.keys()], false)
    const wall = ray.intersectObject(inner)[0]?.distance ?? Infinity
    for (const object of objects)
      if (object.distance < wall + 0.02)
        return targets.get(object.object as Picture)
    return undefined
  }
  function setFocus(exhibit: Exhibit | null) {
    focused = exhibit
    velocity = 0
    destination = position
    ui.focus(exhibit?.href ?? null)
    if (exhibit) ui.collection(exhibit.collection)
    else ui.collection(active)
  }
  function jump(direction: number) {
    setFocus(null)
    const next = mod(active + direction, collections.length)
    let distance = mod(starts[next] - destination, bays.length)
    if (direction < 0) distance -= bays.length
    destination += distance
  }
  function locate(e: PointerEvent) {
    const rect = canvas.getBoundingClientRect()
    cursorX = e.clientX
    cursorY = e.clientY
    pointer.set(
      ((cursorX - rect.left) / rect.width) * 2 - 1,
      1 - ((cursorY - rect.top) / rect.height) * 2,
    )
  }
  const events = new AbortController()
  const opts = { signal: events.signal }
  canvas.addEventListener(
    'pointerdown',
    (e) => {
      if (e.button !== 0) return
      locate(e)
      canvas.setPointerCapture(e.pointerId)
      downX = lastX = e.clientX
      downY = e.clientY
      pressing = true
      dragged = false
      velocity = 0
      lastMove = performance.now()
    },
    opts,
  )
  canvas.addEventListener(
    'pointermove',
    (e) => {
      locate(e)
      inside = e.pointerType !== 'touch'
      if (!pressing || focused) return
      dragged ||= Math.hypot(e.clientX - downX, e.clientY - downY) > 5
      const change = (lastX - e.clientX) * 0.006
      const now = performance.now()
      destination += change
      velocity = T.MathUtils.clamp(
        (change * 1000) / Math.max(8, now - lastMove),
        -13,
        13,
      )
      lastMove = now
      lastX = e.clientX
    },
    opts,
  )
  canvas.addEventListener(
    'pointerup',
    (e) => {
      if (!pressing) return
      pressing = false
      locate(e)
      if (performance.now() - lastMove > 90) velocity = 0
      if (dragged) return
      const target = hit()
      if (focused && target?.href === focused.href) ui.open(focused.href)
      else if (focused) setFocus(null)
      else if (target) setFocus(target)
    },
    opts,
  )
  canvas.addEventListener(
    'pointercancel',
    () => {
      pressing = false
      velocity = 0
    },
    opts,
  )
  canvas.addEventListener(
    'pointerleave',
    () => {
      inside = false
    },
    opts,
  )
  canvas.addEventListener(
    'wheel',
    (e) => {
      if (e.ctrlKey || ui.blocked()) return
      e.preventDefault()
      if (focused) return
      const delta =
        Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY
      destination += T.MathUtils.clamp(
        delta * (e.deltaMode === 1 ? 16 : 1) * 0.0022,
        -3,
        3,
      )
    },
    { ...opts, passive: false },
  )
  window.addEventListener(
    'keydown',
    (e) => {
      if (
        ui.blocked() ||
        (e.target instanceof HTMLElement &&
          e.target.closest('input,textarea,select,dialog'))
      )
        return
      if (e.key === 'Escape') setFocus(null)
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault()
        jump(e.key === 'ArrowLeft' ? -1 : 1)
      }
    },
    opts,
  )
  const resize = () => {
    const { clientWidth: w, clientHeight: h } = host
    camera.aspect = w / Math.max(1, h)
    camera.updateProjectionMatrix()
    renderer.setSize(w, h, false)
  }
  resize()
  const sizeObserver = new ResizeObserver(resize)
  sizeObserver.observe(host)
  const start = performance.now()
  let last = start,
    lastBay = Infinity,
    initialized = false,
    raf = 0
  function draw(now: number) {
    const dt = Math.min(0.065, (now - last) / 1000)
    last = now
    if (!pressing && !focused) {
      velocity *= Math.exp(-6 * dt)
      destination += velocity * dt
    }
    position = T.MathUtils.lerp(
      position,
      destination,
      reduced ? 1 : 1 - Math.exp(-9 * dt),
    )
    const base = Math.floor(position)
    if (base !== lastBay) {
      for (const [id, slot] of slots) {
        if (id < base - 3 || id > base + 11) {
          slot.clean()
          slots.delete(id)
        }
      }
      for (let id = base - 3; id <= base + 11; id++)
        if (!slots.has(id)) showBay(id)
      lastBay = base
    }
    const next = bays[mod(Math.round(position), bays.length)].collection
    if (next !== active) {
      active = next
      if (!focused) ui.collection(active)
    }
    const intro = reduced ? 0 : (1 - Math.min(1, (now - start) / 2100)) ** 3
    const angle = (position - 1.12) * gap - 0.48 * intro
    const s = Math.sin(angle),
      c = Math.cos(angle)
    const bob = reduced ? 0 : 0.012 * Math.sin(now / 710)
    desired.set(9.7 * s, 1.55 + bob + 0.55 * intro, 9.7 * c)
    const yaw = angle + Math.PI / 2 + 0.159 - (inside ? pointer.x * 0.014 : 0)
    aim.set(
      desired.x + Math.sin(yaw) * 4,
      desired.y - 0.056 + (inside ? pointer.y * 0.045 : 0) - intro * 0.44,
      desired.z + Math.cos(yaw) * 4,
    )
    if (focused) {
      const radius = focused.inner ? 7.43 : 11.97
      const viewDistance = T.MathUtils.clamp(1.97 / camera.aspect, 2.2, 4.25)
      const eye = radius + (focused.inner ? viewDistance : -viewDistance)
      desired.set(
        eye * Math.sin(focused.angle),
        1.51,
        eye * Math.cos(focused.angle),
      )
      aim.set(
        radius * Math.sin(focused.angle),
        1.51,
        radius * Math.cos(focused.angle),
      )
    }
    const ease = initialized && !reduced ? 1 - Math.exp(-7 * dt) : 1
    camera.position.lerp(desired, ease)
    currentAim.lerp(aim, ease)
    camera.lookAt(currentAim)
    initialized = true
    renderer.render(room, camera)
    const target = inside && !pressing && !ui.blocked() ? hit() : undefined
    const clickable = target && (!focused || target.href === focused.href)
    canvas.style.cursor = clickable ? 'pointer' : pressing ? 'grabbing' : 'grab'
    ui.tooltip(
      cursorX,
      cursorY,
      clickable
        ? focused
          ? target.divider
            ? 'OPEN THE COLLECTION'
            : 'OPEN THE PRINT'
          : 'LOOK CLOSER'
        : '',
    )
    raf = requestAnimationFrame(draw)
  }
  raf = requestAnimationFrame(draw)
  return {
    jump,
    dispose() {
      cancelAnimationFrame(raf)
      events.abort()
      observer.disconnect()
      sizeObserver.disconnect()
      slots.forEach((slot) => slot.clean())
      for (const mesh of [floor, outer, inner]) {
        mesh.geometry.dispose()
        mesh.material.dispose()
      }
      halo.dispose()
      pool.dispose()
      lamp.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
      canvas.remove()
    },
  }
}
