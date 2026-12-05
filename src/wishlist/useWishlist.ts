import { useListas } from '../listas/listasContext.ts'
import { useListaAlDia } from '../listas/useListaAlDia.ts'

// Sets que el usuario quiere conseguir
export function useWishlist() {
  return useListaAlDia(useListas().wishlist)
}
