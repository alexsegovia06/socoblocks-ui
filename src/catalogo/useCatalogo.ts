import { useCallback, useEffect, useSyncExternalStore } from 'react'
import { api } from '../api.ts'
import type { ApiError } from '../api.ts'
import { toSet } from '../data/mapSet.ts'
import type { SetApi } from '../data/mapSet.ts'
import type { SetColeccionable } from '../data/sets.ts'

// Única fuente de los sets publicados: el catálogo del backend (/api/catalogo).
// Es un almacén compartido: cuando llega una respuesta, todos los componentes ven los mismos datos.
//
// La última respuesta se guarda en memoria: al pasar del catálogo al detalle el set se muestra
// al instante y, por detrás, se vuelve a pedir para tener el stock al día.

interface Estado {
  sets: SetColeccionable[] | null
  error: string | null
}

let estado: Estado = { sets: null, error: null }
let enCurso: Promise<void> | null = null
// Número de la petición vigente: la respuesta de una anterior se ignora
let vigente = 0
const oyentes = new Set<() => void>()

function suscribirse(avisar: () => void) {
  oyentes.add(avisar)
  return () => {
    oyentes.delete(avisar)
  }
}

function publicar(siguiente: Estado) {
  estado = siguiente
  oyentes.forEach((avisar) => avisar())
}

// Si varios componentes piden el catálogo a la vez, comparten la misma petición
function pedirCatalogo(): Promise<void> {
  if (!enCurso) {
    const numero = ++vigente
    enCurso = api<SetApi[]>('/api/catalogo')
      .then((data) => {
        if (numero === vigente) publicar({ sets: data.map(toSet), error: null })
      })
      .catch((e: ApiError) => {
        if (numero === vigente) publicar({ sets: estado.sets, error: e.message })
      })
      .finally(() => {
        if (numero === vigente) enCurso = null
      })
  }
  return enCurso
}

// Después de algo que cambia el catálogo (una compra, un cambio del vendedor):
// la petición que ya estuviera en camino puede traer datos viejos, así que se pide otra.
export function refrescarCatalogo() {
  enCurso = null
  return pedirCatalogo()
}

export function useCatalogo() {
  const { sets, error } = useSyncExternalStore(suscribirse, () => estado)

  useEffect(() => {
    void pedirCatalogo()
  }, [])

  const recargar = useCallback(() => {
    publicar({ sets: estado.sets, error: null })
    void pedirCatalogo()
  }, [])

  return {
    sets: sets ?? [],
    // Solo está "cargando" la primera vez; si ya hay datos guardados se muestran mientras se actualizan
    cargando: sets === null && error === null,
    error,
    recargar,
  }
}
