import '@fontsource-variable/funnel-display'
import '@fontsource-variable/funnel-sans'
import { PROJECTS } from './projects'
import './styles.css'

const items = [...document.querySelectorAll<HTMLLIElement>('#projects > li')]
const buttons = items.map((li) => li.querySelector('button')!)
const root = document.documentElement
let scene: Awaited<ReturnType<typeof load>> = null

function select(index: number, updateAddress = true) {
  const project = PROJECTS[index]
  items.forEach((li, i) => {
    buttons[i].setAttribute('aria-expanded', String(i === index))
    // Lo que está plegado no debe recibir el foco del teclado.
    li.querySelector<HTMLElement>('.more')!.inert = i !== index
  })
  root.style.setProperty('--ground', project.ground)
  root.style.setProperty('--ink', project.ink)
  root.style.setProperty('--accent', project.accent)
  document.querySelector('meta[name=theme-color]')!.setAttribute('content', project.ground)
  if (updateAddress) history.replaceState(null, '', `#${project.id}`)
  scene?.show(project.id)
}

buttons.forEach((button, index) => {
  button.addEventListener('click', () => select(index))
  button.addEventListener('keydown', (e) => {
    const move = { ArrowDown: 1, ArrowUp: -1 }[e.key]
    if (!move) return
    e.preventDefault()
    const next = (index + move + buttons.length) % buttons.length
    buttons[next].focus()
    select(next)
  })
})

async function load() {
  try {
    const { createScene } = await import('./scene')
    return createScene(document.querySelector<HTMLCanvasElement>('#scene')!, matchMedia('(prefers-reduced-motion: reduce)').matches)
  } catch {
    // Sin WebGL, cada proyecto muestra su captura.
    root.classList.add('flat')
    return null
  }
}

const start = Math.max(0, PROJECTS.findIndex((p) => p.id === location.hash.slice(1)))
select(start, false)
scene = await load()
scene?.show(PROJECTS[start].id)
scene?.preload()
