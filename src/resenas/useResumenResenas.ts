import { useEffect, useState } from 'react'
import { listarResenas, resumenResenas } from './resenasApi.ts'

type Resumen = ReturnType<typeof resumenResenas>

// Promedio y cantidad de reseñas de un set, para las tarjetas del catálogo.
// El catálogo de la API no los trae: se calculan con las reseñas de cada set (una petición por tarjeta).
//
// Lo último que se supo queda en memoria para no parpadear al volver al catálogo, y se vuelve a pedir.

const conocidos = new Map<number, Resumen>()
const enCurso = new Map<number, Promise<Resumen>>()

function pedirResumen(setId: number): Promise<Resumen> {
  let peticion = enCurso.get(setId)
  if (!peticion) {
    peticion = listarResenas(setId)
      .then((resenas) => {
        const resumen = resumenResenas(resenas)
        conocidos.set(setId, resumen)
        return resumen
      })
      .finally(() => enCurso.delete(setId))
    enCurso.set(setId, peticion)
  }
  return peticion
}

export function useResumenResenas(setId: number) {
  const [carga, setCarga] = useState<{ setId: number; resumen: Resumen | null; fallo: boolean } | null>(null)

  useEffect(() => {
    let vigente = true
    pedirResumen(setId)
      .then((resumen) => vigente && setCarga({ setId, resumen, fallo: false }))
      .catch(() => vigente && setCarga({ setId, resumen: null, fallo: true }))
    return () => {
      vigente = false
    }
  }, [setId])

  const actual = carga?.setId === setId ? carga : null
  const resumen = actual?.resumen ?? conocidos.get(setId) ?? null

  return { resumen, cargando: !resumen && !actual?.fallo }
}
