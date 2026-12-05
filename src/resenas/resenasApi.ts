import { api } from '../api.ts'

// Reseñas de sets: GET /api/catalogo/{id}/resenas (público), POST /api/resenas y DELETE /api/resenas/{id} (con token).

export interface Resena {
  id: number
  setId: number
  autor: string // nombre público de quien la escribió
  rating: number // 1 a 5
  comentario: string
  mia: boolean // la escribió el usuario del token (sin token siempre es false)
}

export interface CrearResenaRequest {
  setId: number
  rating: number
  comentario: string
}

export const MAX_COMENTARIO = 1000

// Mismo contrato que `authFetch` de AuthContext: agrega el token y cierra sesión ante un 401
export type AuthFetch = <T>(path: string, options?: { method?: string; body?: unknown }) => Promise<T>

// Del más reciente al más antiguo. Es público, pero solo con token el servidor marca cuáles son tuyas
export const listarResenas = (setId: number, authFetch?: AuthFetch) => {
  const ruta = `/api/catalogo/${setId}/resenas`
  return authFetch ? authFetch<Resena[]>(ruta) : api<Resena[]>(ruta)
}

export const crearResena = (authFetch: AuthFetch, datos: CrearResenaRequest) =>
  authFetch<Resena>('/api/resenas', { method: 'POST', body: datos })

export const eliminarResena = (authFetch: AuthFetch, id: number) =>
  authFetch<null>(`/api/resenas/${id}`, { method: 'DELETE' })

// Validación del formulario (igual que la del backend). Devuelve un mensaje por campo con error.
export function validarResena(rating: number, comentario: string): Partial<Record<'rating' | 'comentario', string>> {
  const errores: Partial<Record<'rating' | 'comentario', string>> = {}
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) errores.rating = 'Elige una calificación de 1 a 5 estrellas.'
  if (!comentario.trim()) errores.comentario = 'Escribe un comentario.'
  else if (comentario.length > MAX_COMENTARIO) errores.comentario = `El comentario no puede pasar de ${MAX_COMENTARIO} caracteres.`
  return errores
}

// Promedio y cantidad calculados aquí: el backend no los entrega
export function resumenResenas(resenas: Resena[]) {
  const cantidad = resenas.length
  const promedio = cantidad ? resenas.reduce((suma, r) => suma + r.rating, 0) / cantidad : 0
  return { cantidad, promedio }
}
