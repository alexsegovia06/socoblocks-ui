import type { CategoriaId, SetColeccionable } from './sets.ts'

export interface SetApi {
  id: number
  name: string
  description: string
  price: number
  pieceCount: number
  imageUrl: string
  category: string
  stock: number
  active: boolean
}

const CATEGORIAS_API: Record<string, CategoriaId> = {
  TV_NACIONAL: 'tv',
  CLASICO_INTERNET: 'clasicos',
  ENTREVISTAS: 'entrevistas'
}

export const CATEGORIA_A_API: Record<CategoriaId, string> = {
  tv: 'TV_NACIONAL',
  clasicos: 'CLASICO_INTERNET',
  entrevistas: 'ENTREVISTAS',
}

export function toSet(s: SetApi): SetColeccionable {
  return {
    id: s.id,
    nombre: s.name,
    descripcion: s.description,
    precio: s.price,
    piezas: s.pieceCount,
    imagen: s.imageUrl,
    categoria: CATEGORIAS_API[s.category] ?? 'clasicos',
    stock: s.stock,
    activo: s.active !== false, // si el backend no lo manda, se considera publicado
    rating: 0,
    resenas: 0,
    visual: ['🧱', '🧱'],
  }
}
