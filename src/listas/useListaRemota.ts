import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ApiError } from '../api.ts'
import { useAuth } from '../auth/AuthContext.tsx'
import { toSet, type SetApi } from '../data/mapSet.ts'
import type { SetColeccionable } from '../data/sets.ts'
import type { Lista } from './listasContext.ts'

interface ItemApi {
  id: number
  product: SetApi
}

interface Carga {
  dueno: string
  sets: SetColeccionable[] | null
  error: string | null
}

// Una lista de sets del usuario guardada en el backend (/api/wishlist o /api/coleccion).
export function useListaRemota(ruta: string): Lista {
  const { user, authFetch } = useAuth()
  // Solo el coleccionista usa estas listas en la UI; para los demás no se pide nada
  const dueno = user?.role === 'COLECCIONISTA' ? user.username : null
  const [carga, setCarga] = useState<Carga | null>(null)
  const [intento, setIntento] = useState(0)
  const [enCamino, setEnCamino] = useState<number[]>([])

  // authFetch cambia en cada render del AuthProvider: se usa la versión más reciente
  const fetchRef = useRef(authFetch)
  const duenoRef = useRef(dueno)
  useEffect(() => {
    fetchRef.current = authFetch
    duenoRef.current = dueno
  }, [authFetch, dueno])

  const enCaminoRef = useRef(new Set<number>())
  // Cuenta los cambios hechos: una lista pedida antes de un cambio ya está vieja
  const cambiosRef = useRef(0)

  useEffect(() => {
    if (!dueno) return
    let vigente = true
    const cambios = cambiosRef.current
    fetchRef
      .current<ItemApi[]>(ruta)
      .then((items) => {
        if (!vigente) return
        if (cambios !== cambiosRef.current) return setIntento((n) => n + 1)
        setCarga({ dueno, sets: items.map((i) => toSet(i.product)), error: null })
      })
      .catch((e: Error) => {
        if (vigente) setCarga((c) => ({ dueno, sets: c?.dueno === dueno ? c.sets : null, error: e.message }))
      })
    return () => {
      vigente = false
    }
  }, [dueno, ruta, intento])

  const actual = dueno && carga?.dueno === dueno ? carga : null

  const recargar = useCallback(() => {
    setCarga((c) => (c?.sets ? { ...c, error: null } : null))
    setIntento((n) => n + 1)
  }, [])

  // Un cambio por set a la vez: así un doble clic no manda dos peticiones
  const cambiar = useCallback(
    async (id: number, peticion: () => Promise<(sets: SetColeccionable[]) => SetColeccionable[]>) => {
      if (enCaminoRef.current.has(id)) return
      const quien = duenoRef.current
      enCaminoRef.current.add(id)
      setEnCamino([...enCaminoRef.current])
      try {
        const aplicar = await peticion()
        cambiosRef.current++
        setCarga((c) => (c && c.dueno === quien && c.sets ? { ...c, sets: aplicar(c.sets) } : c))
      } catch (e) {
        // La pantalla no coincidía con el servidor (ya estaba o ya no está): se vuelve a pedir
        if (e instanceof ApiError && (e.status === 404 || e.status === 409)) recargar()
        throw e
      } finally {
        enCaminoRef.current.delete(id)
        setEnCamino([...enCaminoRef.current])
      }
    },
    [recargar],
  )

  const agregar = useCallback(
    (id: number) =>
      cambiar(id, async () => {
        const item = await fetchRef.current<ItemApi>(`${ruta}/${id}`, { method: 'POST' })
        return (sets) => [toSet(item.product), ...sets.filter((s) => s.id !== id)]
      }),
    [cambiar, ruta],
  )

  const quitar = useCallback(
    (id: number) =>
      cambiar(id, async () => {
        await fetchRef.current<null>(`${ruta}/${id}`, { method: 'DELETE' })
        return (sets) => sets.filter((s) => s.id !== id)
      }),
    [cambiar, ruta],
  )

  return useMemo(
    () => ({
      sets: actual?.sets ?? [],
      cargando: dueno !== null && actual === null,
      error: actual?.error ?? null,
      recargar,
      pendiente: (id: number) => enCamino.includes(id),
      agregar,
      quitar,
    }),
    [actual, dueno, enCamino, recargar, agregar, quitar],
  )
}
