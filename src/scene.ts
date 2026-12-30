import {
  AmbientLight, BoxGeometry, BufferGeometry, Color, DirectionalLight, Group, InstancedMesh, Line, LineBasicMaterial, LinearFilter,
  MathUtils, Mesh, MeshBasicMaterial, MeshStandardMaterial, Object3D, OrthographicCamera, PlaneGeometry, Scene, SphereGeometry,
  SRGBColorSpace, TextureLoader, Vector3, WebGLRenderer, type Texture,
} from 'three'
import { PROJECTS, type Project } from './projects'

const W = 6
const D = 3.9
const LEVELS = { screen: 2.35, logic: 0, data: -2.35 }
const COLUMNS = 6
const ROWS = 4
const PACKETS = 26

/** Tres capas de un sistema: la pantalla arriba, las reglas en medio y los datos abajo. */
export function createScene(canvas: HTMLCanvasElement, still: boolean) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true })
  renderer.outputColorSpace = SRGBColorSpace
  const scene = new Scene()
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 100)
  camera.position.set(0, 9, 14)
  camera.lookAt(0, 0, 0)
  scene.add(new AmbientLight('#ffffff', 1.5))
  const sun = new DirectionalLight('#ffffff', 2.2)
  sun.position.set(-5, 9, 6)
  scene.add(sun)
  const stack = new Group()
  scene.add(stack)

  const loader = new TextureLoader()
  const textures = new Map<string, Texture>()
  const texture = (id: string) => {
    let t = textures.get(id)
    if (!t) {
      t = loader.load(`./img/${id}.webp`, () => (dirty = true))
      t.colorSpace = SRGBColorSpace
      t.anisotropy = renderer.capabilities.getMaxAnisotropy()
      t.minFilter = LinearFilter
      t.generateMipmaps = false
      textures.set(id, t)
    }
    return t
  }

  // Dos pantallas: mientras una sube y se desvanece, la otra ocupa su lugar.
  const screens = [0, 1].map(() => {
    const group = new Group()
    const face = new Mesh(new PlaneGeometry(W, D), new MeshBasicMaterial({ transparent: true, opacity: 0 }))
    face.rotation.x = -Math.PI / 2
    face.position.y = 0.071
    const slab = new Mesh(new BoxGeometry(W, 0.14, D), new MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0 }))
    group.add(slab, face)
    stack.add(group)
    return { group, face, slab }
  })
  let front = 0

  const glass = (y: number) => {
    const mesh = new Mesh(new BoxGeometry(W, 0.1, D), new MeshStandardMaterial({ transparent: true, opacity: 0.32, depthWrite: false }))
    mesh.position.y = y
    stack.add(mesh)
    return mesh
  }
  const panes = [glass(LEVELS.logic), glass(LEVELS.data)]

  const nodes = Array.from({ length: 9 }, (_, i) => new Vector3(((i % 3) - 1) * 1.9 + (i % 2 ? 0.35 : -0.2), LEVELS.logic + 0.16, (Math.floor(i / 3) - 1) * 1.2 + (i % 2 ? -0.18 : 0.12)))
  const nodeMaterial = new MeshStandardMaterial()
  const nodeMeshes = nodes.map((p) => {
    const m = new Mesh(new BoxGeometry(0.62, 0.22, 0.42), nodeMaterial)
    m.position.copy(p)
    stack.add(m)
    return m
  })
  const lineMaterial = new LineBasicMaterial({ transparent: true, opacity: 0.8 })
  for (const [a, b] of [[0, 1], [1, 2], [0, 3], [1, 4], [4, 5], [2, 5], [3, 6], [4, 7], [6, 7], [7, 8], [5, 8]]) {
    stack.add(new Line(new BufferGeometry().setFromPoints([nodes[a], nodes[b]]), lineMaterial))
  }

  const barMaterial = new MeshStandardMaterial()
  const total = COLUMNS * ROWS
  const bars = new InstancedMesh(new BoxGeometry(0.62, 1, 0.56), barMaterial, total)
  stack.add(bars)
  const heights = new Float32Array(total).fill(0.02)
  const helper = new Object3D()

  const packetMaterial = new MeshBasicMaterial()
  const packets = new InstancedMesh(new SphereGeometry(0.075, 12, 10), packetMaterial, PACKETS)
  stack.add(packets)
  const spots = Array.from({ length: PACKETS }, (_, i) => ({
    x: Math.sin(i * 12.9898) * W * 0.44, z: Math.cos(i * 78.233) * D * 0.42, start: (i * 0.618034) % 1, speed: 0.09 + ((i * 0.37) % 1) * 0.08, up: i % 2 === 0,
  }))

  let project: Project = PROJECTS[0]
  let changed = -10
  let dirty = true
  const target = { ink: new Color(), accent: new Color(), soft: new Color() }

  const show = (id: string) => {
    project = PROJECTS.find((p) => p.id === id)!
    changed = performance.now() / 1000
    front = 1 - front
    screens[front].face.material.map = texture(id)
    screens[front].face.material.needsUpdate = true
    target.accent.set(project.accent)
    target.soft.set(project.soft)
    dirty = true
  }

  let spin = 0
  const pointer = { x: 0, y: 0, down: false, last: 0 }
  addEventListener('pointermove', (e) => {
    if (pointer.down) spin += (e.clientX - pointer.last) * 0.006
    pointer.last = e.clientX
    if (e.pointerType === 'mouse') { pointer.x = e.clientX / innerWidth - 0.5; pointer.y = e.clientY / innerHeight - 0.5 }
  })
  canvas.addEventListener('pointerdown', (e) => { pointer.down = true; pointer.last = e.clientX; canvas.dataset.drag = '' })
  for (const name of ['pointerup', 'pointercancel']) addEventListener(name, () => { pointer.down = false; delete canvas.dataset.drag })

  const resize = () => {
    const { clientWidth: w, clientHeight: h } = canvas
    if (!w || !h) return
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
    renderer.setSize(w, h, false)
    const half = Math.max(4.55, (4.5 * h) / w)
    camera.top = half
    camera.bottom = -half
    camera.left = (-half * w) / h
    camera.right = (half * w) / h
    camera.updateProjectionMatrix()
    dirty = true
  }
  new ResizeObserver(resize).observe(canvas)

  const ease = (t: number) => 1 - (1 - MathUtils.clamp(t, 0, 1)) ** 3
  let previous = 0
  const frame = (ms: number) => {
    const now = ms / 1000
    const step = Math.min(0.05, now - previous)
    previous = now
    const since = now - changed
    if (still && !dirty && since > 0.3 && !pointer.down) return
    dirty = false
    const t = still ? 1 : ease(since / 0.9)
    const follow = still ? 1 : 1 - Math.exp(-step * 5)

    screens.forEach((s, i) => {
      const inFront = i === front
      s.group.position.y = LEVELS.screen + (inFront ? (1 - t) * -1.1 : t * 1.5) + (still ? 0 : Math.sin(now * 0.8) * 0.05)
      const opacity = inFront ? t : (1 - t) * (s.face.material.map ? 1 : 0)
      s.face.material.opacity = opacity
      s.slab.material.opacity = opacity
      s.group.visible = opacity > 0.01
    })
    nodeMaterial.color.lerp(target.accent, follow)
    lineMaterial.color.lerp(target.accent, follow)
    packetMaterial.color.lerp(target.accent, follow)
    barMaterial.color.lerp(target.soft, follow)
    for (const pane of panes) pane.material.color.lerp(target.soft, follow)
    nodeMeshes.forEach((m, i) => { m.scale.setScalar(still ? 1 : 0.4 + 0.6 * ease((since - i * 0.05) / 0.6)) })

    for (let i = 0; i < total; i++) {
      const goal = 0.08 + (project.bars[i % project.bars.length] / 100) * (i < 12 ? 1.25 : 0.7)
      heights[i] += (goal - heights[i]) * (still ? 1 : 1 - Math.exp(-step * (3 + (i % 5))))
      helper.position.set(((i % COLUMNS) - (COLUMNS - 1) / 2) * 0.94, LEVELS.data + 0.05 + heights[i] / 2, (Math.floor(i / COLUMNS) - (ROWS - 1) / 2) * 0.92)
      helper.scale.set(1, heights[i], 1)
      helper.updateMatrix()
      bars.setMatrixAt(i, helper.matrix)
    }
    bars.instanceMatrix.needsUpdate = true

    spots.forEach((spot, i) => {
      const progress = still ? spot.start : (spot.start + now * spot.speed) % 1
      const y = MathUtils.lerp(LEVELS.data + 0.2, LEVELS.screen - 0.1, spot.up ? progress : 1 - progress)
      helper.position.set(spot.x, y, spot.z)
      helper.scale.setScalar(Math.min(1, Math.sin(progress * Math.PI) * 3))
      helper.updateMatrix()
      packets.setMatrixAt(i, helper.matrix)
    })
    packets.instanceMatrix.needsUpdate = true

    const angle = 0.5 + spin + pointer.x * 0.3 + (still ? 0 : Math.sin(now * 0.22) * 0.07)
    stack.rotation.y += (angle - stack.rotation.y) * follow
    stack.rotation.x += (pointer.y * 0.12 - stack.rotation.x) * follow
    renderer.render(scene, camera)
  }
  renderer.setAnimationLoop(frame)
  document.addEventListener('visibilitychange', () => renderer.setAnimationLoop(document.hidden ? null : frame))
  return { show, preload: () => PROJECTS.forEach((p) => texture(p.id)) }
}
