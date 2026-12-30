export interface Project {
  id: string
  /** Color de fondo, tinta y acento de la escena. */
  ground: string
  ink: string
  accent: string
  soft: string
  /** Alturas de los bloques de la capa de datos. */
  bars: number[]
}

export const PROJECTS: Project[] = [
  { id: 'mining', ground: '#0f3a42', ink: '#ffffff', accent: '#f0a500', soft: '#5c97a3', bars: [31, 19, 17, 8, 5, 4, 4, 3, 3, 2, 2, 1] },
  { id: 'projects', ground: '#1f3a93', ink: '#ffffff', accent: '#ff8a5c', soft: '#8ea6ee', bars: [100, 100, 100, 85, 60, 40, 35, 20, 10, 6, 4, 2] },
  { id: 'inventory', ground: '#0e4d3a', ink: '#ffffff', accent: '#ffd166', soft: '#6db497', bars: [42, 55, 38, 61, 72, 90, 84, 47, 52, 58, 77, 95] },
  { id: 'sql', ground: '#171f36', ink: '#ffffff', accent: '#ff6a2b', soft: '#7d93ba', bars: [100, 92, 50, 26, 26, 25, 25, 19, 19, 12, 8, 5] },
  { id: 'study', ground: '#b8480a', ink: '#ffffff', accent: '#ffd9a8', soft: '#f0a06a', bars: [58, 59, 60, 61, 61, 61, 63, 64, 66, 70, 76, 100] },
  { id: 'expenses', ground: '#ffcf33', ink: '#1d1a26', accent: '#e4572e', soft: '#c79a10', bars: [100, 14, 34, 36, 89, 50, 20, 60, 30, 75, 40, 24] },
]
