import { useMemo, type ReactNode } from 'react'
import { ListasContext } from './listasContext.ts'
import { useListaRemota } from './useListaRemota.ts'

// Wishlist y colección en un solo lugar, para que todos los componentes vean lo mismo
export default function ListasProvider({ children }: { children: ReactNode }) {
  const wishlist = useListaRemota('/api/wishlist')
  const coleccion = useListaRemota('/api/coleccion')
  const value = useMemo(() => ({ wishlist, coleccion }), [wishlist, coleccion])
  return <ListasContext.Provider value={value}>{children}</ListasContext.Provider>
}
