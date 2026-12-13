// Fuentes del catálogo (portada, separadores, productos, imagen para redes). Cada una se carga
// bajo demanda (import dinámico: su propio CSS + woff2), así el visor sólo baja la que eligió
// el catálogo y el bundle público no crece.

export type CategoriaFuente = 'Moderna y urbana' | 'Elegante y editorial' | 'Manuscrita y retro' | 'Temática y creativa'

export const CATEGORIAS_FUENTE: CategoriaFuente[] = [
  'Moderna y urbana',
  'Elegante y editorial',
  'Manuscrita y retro',
  'Temática y creativa',
]

export interface Fuente {
  id: string
  nombre: string
  categoria: CategoriaFuente
  /** familia CSS (con comillas si lleva espacios) */
  familia: string
  cargar: () => Promise<unknown>
}

export const FUENTES: Fuente[] = [
  // Moderna y urbana
  { id: 'bebas', nombre: 'Bebas Neue', categoria: 'Moderna y urbana', familia: "'Bebas Neue'", cargar: () => import('@fontsource/bebas-neue') },
  { id: 'anton', nombre: 'Anton', categoria: 'Moderna y urbana', familia: "'Anton'", cargar: () => import('@fontsource/anton') },
  { id: 'oswald', nombre: 'Oswald', categoria: 'Moderna y urbana', familia: "'Oswald'", cargar: () => import('@fontsource/oswald') },
  { id: 'montserrat', nombre: 'Montserrat', categoria: 'Moderna y urbana', familia: "'Montserrat'", cargar: () => import('@fontsource/montserrat') },
  { id: 'poppins', nombre: 'Poppins', categoria: 'Moderna y urbana', familia: "'Poppins'", cargar: () => import('@fontsource/poppins') },
  { id: 'syne', nombre: 'Syne', categoria: 'Moderna y urbana', familia: "'Syne'", cargar: () => import('@fontsource/syne') },
  { id: 'righteous', nombre: 'Righteous', categoria: 'Moderna y urbana', familia: "'Righteous'", cargar: () => import('@fontsource/righteous') },
  { id: 'bungee', nombre: 'Bungee', categoria: 'Moderna y urbana', familia: "'Bungee'", cargar: () => import('@fontsource/bungee') },
  { id: 'rubikmono', nombre: 'Rubik Mono One', categoria: 'Moderna y urbana', familia: "'Rubik Mono One'", cargar: () => import('@fontsource/rubik-mono-one') },
  { id: 'marker', nombre: 'Permanent Marker', categoria: 'Moderna y urbana', familia: "'Permanent Marker'", cargar: () => import('@fontsource/permanent-marker') },

  // Elegante y editorial
  { id: 'playfair', nombre: 'Playfair Display', categoria: 'Elegante y editorial', familia: "'Playfair Display'", cargar: () => import('@fontsource/playfair-display') },
  { id: 'cinzel', nombre: 'Cinzel', categoria: 'Elegante y editorial', familia: "'Cinzel'", cargar: () => import('@fontsource/cinzel') },
  { id: 'abril', nombre: 'Abril Fatface', categoria: 'Elegante y editorial', familia: "'Abril Fatface'", cargar: () => import('@fontsource/abril-fatface') },

  // Manuscrita y retro
  { id: 'pacifico', nombre: 'Pacifico', categoria: 'Manuscrita y retro', familia: "'Pacifico'", cargar: () => import('@fontsource/pacifico') },
  { id: 'lobster', nombre: 'Lobster', categoria: 'Manuscrita y retro', familia: "'Lobster'", cargar: () => import('@fontsource/lobster') },
  { id: 'dancing', nombre: 'Dancing Script', categoria: 'Manuscrita y retro', familia: "'Dancing Script'", cargar: () => import('@fontsource/dancing-script') },
  { id: 'satisfy', nombre: 'Satisfy', categoria: 'Manuscrita y retro', familia: "'Satisfy'", cargar: () => import('@fontsource/satisfy') },
  { id: 'caveat', nombre: 'Caveat', categoria: 'Manuscrita y retro', familia: "'Caveat'", cargar: () => import('@fontsource/caveat') },
  { id: 'shrikhand', nombre: 'Shrikhand', categoria: 'Manuscrita y retro', familia: "'Shrikhand'", cargar: () => import('@fontsource/shrikhand') },

  // Temática y creativa
  { id: 'gotica', nombre: 'UnifrakturMaguntia', categoria: 'Temática y creativa', familia: "'UnifrakturMaguntia'", cargar: () => import('@fontsource/unifrakturmaguntia') },
  { id: 'bangers', nombre: 'Bangers', categoria: 'Temática y creativa', familia: "'Bangers'", cargar: () => import('@fontsource/bangers') },
  { id: 'monoton', nombre: 'Monoton', categoria: 'Temática y creativa', familia: "'Monoton'", cargar: () => import('@fontsource/monoton') },
  { id: 'creepster', nombre: 'Creepster', categoria: 'Temática y creativa', familia: "'Creepster'", cargar: () => import('@fontsource/creepster') },
  { id: 'navidad', nombre: 'Mountains of Christmas', categoria: 'Temática y creativa', familia: "'Mountains of Christmas'", cargar: () => import('@fontsource/mountains-of-christmas') },
  { id: 'pixel', nombre: 'Press Start 2P', categoria: 'Temática y creativa', familia: "'Press Start 2P'", cargar: () => import('@fontsource/press-start-2p') },
]

const listas = new Map<string, Promise<string | undefined>>()

/** Carga la fuente (una vez) y espera a que el navegador la tenga para el canvas. Devuelve su
 *  familia CSS, o undefined si no existe o no cargó (entonces se usa la del tema). */
export function cargarFuente(id: string | undefined): Promise<string | undefined> {
  const f = FUENTES.find((x) => x.id === id)
  if (!f) return Promise.resolve(undefined)
  if (!listas.has(f.id))
    listas.set(
      f.id,
      f
        .cargar()
        .then(() => document.fonts.load(`400 48px ${f.familia}`))
        .then(() => f.familia)
        .catch(() => undefined),
    )
  return listas.get(f.id)!
}
