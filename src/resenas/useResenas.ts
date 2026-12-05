import { useCallback, useEffect, useRef, useState } from 'react'
import { ApiError } from '../api.ts'
import { useAuth } from '../auth/AuthContext.tsx'
import { crearResena, eliminarResena, listarResenas, type CrearResenaRequest, type Resena } from './resenasApi.ts'

interface Carga {
  setId: number
  // Con qué sesión se pidió: de eso depende cuáles vienen marcadas como `mia`
  usuario: string | null
  resenas: Resena[] | null
  error: string | null
}

// Reseñas de un set: lista, y crear / eliminar sin recargar. Los errores de crear/eliminar se lanzan (ApiError)
// para que quien llama los muestre; aquí solo se mantiene la lista y si el usuario ya reseñó este set.
export function useResenas(setId: number) {
  const { user, authFetch } = useAuth()
  const [carga, setCarga] = useState<Carga | null>(null)
  const [intento, setIntento] = useState(0)
  // Un 409 "Ya dejaste una reseña…" aunque la lista no lo muestre (p. ej. otra pestaña)
  const [duplicadoEn, setDuplicadoEn] = useState<number | null>(null)
  const usuario = user?.username ?? null

  // authFetch cambia en cada render del AuthProvider: se usa la versión más reciente
  const fetchRef = useRef(authFetch)
  useEffect(() => {
    fetchRef.current = authFetch
  }, [authFetch])

  useEffect(() => {
    let vigente = true
    listarResenas(setId, usuario ? fetchRef.current : undefined)
      .then((resenas) => vigente && setCarga({ setId, usuario, resenas, error: null }))
      .catch((err: Error) => vigente && setCarga({ setId, usuario, resenas: null, error: err.message }))
    return () => {
      vigente = false
    }
  }, [setId, usuario, intento])

  // Mientras la carga guardada sea de otro set o de otra sesión (o no haya), se está cargando
  const actual = carga?.setId === setId && carga.usuario === usuario ? carga : null
  const resenas = actual?.resenas ?? []

  const reintentar = useCallback(() => {
    setCarga(null)
    setIntento((n) => n + 1)
  }, [])

  const crear = useCallback(
    async (datos: Omit<CrearResenaRequest, 'setId'>) => {
      try {
        const nueva = await crearResena(authFetch, { setId, ...datos })
        setCarga((c) => (c?.setId === setId && c.resenas ? { ...c, resenas: [nueva, ...c.resenas] } : c))
      } catch (err) {
        if (err instanceof ApiError && err.status === 409 && err.message.startsWith('Ya dejaste')) setDuplicadoEn(setId)
        throw err
      }
    },
    [authFetch, setId],
  )

  const eliminar = useCallback(
    async (id: number) => {
      await eliminarResena(authFetch, id)
      setCarga((c) => (c?.resenas ? { ...c, resenas: c.resenas.filter((r) => r.id !== id) } : c))
      setDuplicadoEn(null) // al borrarla se puede escribir otra
    },
    [authFetch],
  )

  const yaReseno = duplicadoEn === setId || resenas.some((r) => r.mia)

  return {
    resenas,
    cargando: actual === null,
    error: actual?.error ?? null,
    reintentar,
    crear,
    eliminar,
    yaReseno,
  }
}
