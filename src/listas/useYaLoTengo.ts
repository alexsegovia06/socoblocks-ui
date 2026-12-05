import { useColection } from '../colection/useColection.ts'
import type { SetColeccionable } from '../data/sets.ts'
import { useToast } from '../toast/ToastContext.tsx'
import { useWishlist } from '../wishlist/useWishlist.ts'

// "Ya lo tengo": pasa un set a la colección. El servidor solo lo acepta si hay una compra;
// únicamente cuando lo acepta, el set sale de la wishlist.
export function useYaLoTengo() {
  const wishlist = useWishlist()
  const coleccion = useColection()
  const toast = useToast()

  return async function yaLoTengo(set: SetColeccionable) {
    try {
      await coleccion.agregar(set.id)
      toast.exito(`¡${set.nombre} ya es parte de tu colección!`)
      if (wishlist.has(set.id)) await wishlist.quitar(set.id)
    } catch (err) {
      toast.error((err as Error).message)
    }
  }
}
