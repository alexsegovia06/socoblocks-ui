import { useCallback, useEffect, useRef, useState } from 'react'
import { ApiError } from '../api.ts'
import { useAuth } from '../auth/AuthContext.tsx'

interface Carga<T> {
  clave: string
  datos: T | null
  error: string | null
  // El servidor respondió 404: esa ruta o ese recurso no existen
  noExiste?: boolean
}

// GET de un recurso protegido, con estados de carga, error y reintento.
// Con path null no pide nada. Cambiar de ruta o de usuario vuelve a empezar de cero.
export function useRecurso<T>(path: string | null) {
  const { user, authFetch } = useAuth()
  const clave = path && user ? `${user.username} ${path}` : null
  const [carga, setCarga] = useState<Carga<T> | null>(null)
  const [intento, setIntento] = useState(0)

  // authFetch cambia en cada render del AuthProvider: se usa la versión más reciente
  const fetchRef = useRef(authFetch)
  useEffect(() => {
    fetchRef.current = authFetch
  }, [authFetch])

  useEffect(() => {
    if (!clave || !path) return
    let vigente = true
    fetchRef
      .current<T>(path)
      .then((datos) => vigente && setCarga({ clave, datos, error: null }))
      .catch(
        (e: Error) =>
          vigente &&
          setCarga((c) => ({
            clave,
            datos: c?.clave === clave ? c.datos : null,
            error: e.message,
            noExiste: e instanceof ApiError && e.status === 404,
          })),
      )
    return () => {
      vigente = false
    }
  }, [clave, path, intento])

  const actual = carga && carga.clave === clave ? carga : null

  const reintentar = useCallback(() => {
    setCarga((c) => (c?.datos ? { ...c, error: null, noExiste: false } : null))
    setIntento((n) => n + 1)
  }, [])

  // Para reflejar en pantalla lo que respondió un cambio, sin volver a pedir todo
  const actualizar = useCallback((cambio: (datos: T) => T) => {
    setCarga((c) => (c && c.datos !== null ? { ...c, datos: cambio(c.datos) } : c))
  }, [])

  return {
    datos: actual?.datos ?? null,
    cargando: clave !== null && actual === null,
    error: actual?.error ?? null,
    noExiste: actual?.noExiste ?? false,
    reintentar,
    actualizar,
  }
}
