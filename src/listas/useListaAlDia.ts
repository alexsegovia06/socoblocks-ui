import { useMemo } from 'react'
import { useCatalogo } from '../catalogo/useCatalogo.ts'
import type { Lista } from './listasContext.ts'

// La lista con el precio y stock más recientes del catálogo. Un set que ya no está publicado
// se queda con los datos que mandó el servidor junto a la lista.
export function useListaAlDia(lista: Lista) {
  const catalogo = useCatalogo()
  const sets = useMemo(
    () => lista.sets.map((set) => catalogo.sets.find((s) => s.id === set.id) ?? set),
    [lista.sets, catalogo.sets],
  )
  const has = (id: number) => sets.some((s) => s.id === id)

  return { ...lista, sets, has }
}
