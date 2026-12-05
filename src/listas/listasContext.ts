import { createContext, useContext } from 'react'
import type { SetColeccionable } from '../data/sets.ts'

export interface Lista {
  // Del más reciente al más antiguo, tal como los manda el servidor
  sets: SetColeccionable[]
  cargando: boolean
  error: string | null
  recargar: () => void
  // Hay un cambio de ese set en camino (para deshabilitar sus botones)
  pendiente: (id: number) => boolean
  // Lanzan ApiError con el mensaje del backend para que quien llama lo muestre
  agregar: (id: number) => Promise<void>
  quitar: (id: number) => Promise<void> // la colección no lo permite en la API
}

export interface Listas {
  wishlist: Lista
  coleccion: Lista
}

export const ListasContext = createContext<Listas | null>(null)

export function useListas() {
  const value = useContext(ListasContext)
  if (!value) throw new Error('useListas debe usarse dentro de <ListasProvider>')
  return value
}
