import { useListas } from '../listas/listasContext.ts'
import { useListaAlDia } from '../listas/useListaAlDia.ts'

// Sets que el usuario ya tiene
export function useColection() {
  return useListaAlDia(useListas().coleccion)
}
