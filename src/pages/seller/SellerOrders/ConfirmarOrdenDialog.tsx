import { useRef, useState } from 'react'
import { ApiError } from '../../../api.ts'
import { useAuth } from '../../../auth/AuthContext.tsx'
import Dialogo from '../../../components/Dialogo/Dialogo.tsx'
import { RUTA_ORDENES_VENDEDOR, type Orden } from '../../../pedidos/pedidosApi.ts'

interface Props {
  orden: Orden
  onConfirmada: (orden: Orden) => void
  onCerrar: () => void
}

export default function ConfirmarOrdenDialog({ orden, onConfirmada, onCerrar }: Props) {
  const { authFetch } = useAuth()
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)
  const enviandoRef = useRef(false)

  async function confirmar() {
    if (enviandoRef.current) return
    enviandoRef.current = true
    setEnviando(true)
    setError('')
    try {
      onConfirmada(await authFetch<Orden>(`${RUTA_ORDENES_VENDEDOR}/${orden.id}/confirmar`, { method: 'PATCH' }))
    } catch (err) {
      // Un 404 que no habla de la orden es que la API todavía no tiene esta ruta
      const sinRuta = err instanceof ApiError && err.status === 404 && !err.message.includes('orden con el id')
      setError(sinRuta ? 'El servidor todavía no permite confirmar órdenes.' : (err as Error).message)
      enviandoRef.current = false
      setEnviando(false)
    }
  }

  return (
    <Dialogo titulo="Confirmar orden" onCerrar={() => !enviando && onCerrar()}>
      <p>
        ¿Confirmar el <strong>pedido #{orden.id}</strong> de {orden.buyer}? No se puede deshacer.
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
        <button type="button" disabled={enviando} onClick={() => void confirmar()}>
          {enviando ? 'Confirmando…' : 'Sí, confirmar'}
        </button>
      </div>
    </Dialogo>
  )
}
