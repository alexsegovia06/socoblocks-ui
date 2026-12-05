export type CategoriaId = 'clasicos' | 'tv' | 'entrevistas'

export interface Categoria {
  id: CategoriaId
  nombre: string
  etiqueta: string
}

export interface SetColeccionable {
  id: number
  nombre: string
  categoria: CategoriaId
  piezas: number
  precio: number
  stock: number
  // Publicado en la tienda. Uno inactivo no aparece en el catálogo público
  activo: boolean
  rating: number
  resenas: number
  descripcion: string
  // Emojis que representan el set mientras no hay fotos del modelo.
  visual: [string, string]
  imagen?: string
}

export interface FiltrosState {
  categorias: CategoriaId[]
  // null = sin tope de precio
  precioMax: number | null
  soloStock: boolean
}

export const PRECIO_MIN = 500
export const PRECIO_PASO = 50

// Extremo derecho del filtro de precio: el set más caro del catálogo, redondeado a un paso del control
export function topeDePrecio(sets: { precio: number }[]) {
  const mayor = Math.max(PRECIO_MIN, ...sets.map((s) => s.precio))
  return PRECIO_MIN + Math.ceil((mayor - PRECIO_MIN) / PRECIO_PASO) * PRECIO_PASO
}

export const FILTROS_INICIALES: FiltrosState = {
  categorias: [],
  precioMax: null,
  soloStock: false,
}

export const CATEGORIAS: Categoria[] = [
  { id: 'clasicos', nombre: 'Clásicos de Internet', etiqueta: 'Clásicos' },
  { id: 'tv', nombre: 'TV Nacional', etiqueta: 'TV Nacional' },
  { id: 'entrevistas', nombre: 'Entrevistas de Leyenda', etiqueta: 'Entrevistas' },
]

export type { Resena } from '../resenas/resenasApi.ts'
import type { Resena } from '../resenas/resenasApi.ts'

// Solo lo usa la moderación del admin (no hay endpoint para listar todas las reseñas).
// El detalle del set ya usa las reseñas reales: /api/catalogo/{id}/resenas.
export const RESENAS: Resena[] = [
  {
    id: 1,
    setId: 1,
    autor: 'Juan Pérez',
    rating: 5,
    comentario: '¡Idéntico al video, me encantaron los detalles de la rama rota! Quedó genial en mi repisa de cultura pop.',
    mia: false,
  },
]

// Textos del banner principal. Se editan aquí.
export const HERO_DESTACADO = {
  setId: 4,
  etiqueta: 'Set del año 2026 • Edición limitada',
  frase: '"¡Ya güey, por favor!"',
  titulo: 'La Caída de Edgar',
  descripcion:
    'Revive el video que inauguró el internet moderno en México. Incluye el puente de ramas quebradizas, el río de aguas turbias con piezas translúcidas, y la minifigura con playera de rayas lista para caer.',
  numero: 'Set No. 001 Oficial',
  ubicacion: 'San Socorro',
  cita: '"¡Ya güey, por favor... te vas a caer!"',
}

export const formatoPrecio = (n: number) => `$${n.toLocaleString('es-MX')}`
