import { useState } from 'react'
import { useAuth } from '../../../../auth/AuthContext.tsx'
import Dialogo from '../../../../components/Dialogo/Dialogo.tsx'
import type { SetApi } from '../../../../data/mapSet.ts'
import { RUTA_SETS_VENDEDOR } from '../../../../vendedor/vendedorApi.ts'

interface Props {
  set: SetApi
  onEliminado: () => void
  onCerrar: () => void
}

export default function EliminarSetDialog({ set, onEliminado, onCerrar }: Props) {
  const { authFetch } = useAuth()
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)

  async function eliminar() {
    setEnviando(true)
    setError('')
    try {
      await authFetch<null>(`${RUTA_SETS_VENDEDOR}/${set.id}`, { method: 'DELETE' })
      onEliminado()
    } catch (err) {
      // P. ej. el set tiene órdenes: el backend explica que se puede desactivar
      setError((err as Error).message)
      setEnviando(false)
    }
  }

  return (
    <Dialogo titulo="Eliminar set" onCerrar={() => !enviando && onCerrar()}>
      <p>
        ¿Eliminar <strong>{set.name}</strong>? Esta acción no se puede deshacer.
      </p>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <div className="dialogo__acciones">
        <button type="button" className="dialogo__cancelar" disabled={enviando} onClick={onCerrar}>
          Cancelar
        </button>
        <button type="button" disabled={enviando} onClick={() => void eliminar()}>
          {enviando ? 'Eliminando…' : 'Sí, eliminar'}
        </button>
      </div>
    </Dialogo>
  )
}
