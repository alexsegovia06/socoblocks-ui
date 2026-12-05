import { useState, type FormEvent } from 'react'
import { Check } from 'lucide-react'
import { useAuth } from '../../../../auth/AuthContext.tsx'
import type { SetApi } from '../../../../data/mapSet.ts'
import { useToast } from '../../../../toast/ToastContext.tsx'
import { RUTA_SETS_VENDEDOR, esEntero } from '../../../../vendedor/vendedorApi.ts'

interface Props {
  set: SetApi
  onGuardado: (set: SetApi) => void
}

// Stock editable en la tabla. Se monta de nuevo cuando cambia el stock (ver `key` en la tabla)
export default function StockEditor({ set, onGuardado }: Props) {
  const { authFetch } = useAuth()
  const toast = useToast()
  const [valor, setValor] = useState(String(set.stock))
  const [enviando, setEnviando] = useState(false)
  const cambiado = valor.trim() !== String(set.stock)

  async function guardar(e: FormEvent) {
    e.preventDefault()
    if (enviando || !cambiado) return
    if (!esEntero(valor, 0)) {
      toast.error('El stock debe ser un número entero, cero o mayor.')
      return
    }
    setEnviando(true)
    try {
      const guardado = await authFetch<SetApi>(`${RUTA_SETS_VENDEDOR}/${set.id}/stock`, {
        method: 'PATCH',
        body: { stock: Number(valor) },
      })
      toast.exito(`Stock de ${set.name}: ${guardado.stock}.`)
      onGuardado(guardado)
    } catch (err) {
      toast.error((err as Error).message)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <form className="seller-products__stock-form" onSubmit={guardar} noValidate>
      <input
        className={`seller-products__stock${set.stock <= 5 ? ' seller-products__stock--low' : ''}`}
        type="number"
        min={0}
        step={1}
        aria-label={`Stock de ${set.name}`}
        value={valor}
        disabled={enviando}
        onChange={(e) => setValor(e.target.value)}
      />
      {cambiado && (
        <button type="submit" aria-label={`Guardar stock de ${set.name}`} disabled={enviando}>
          <Check size={16} />
        </button>
      )}
    </form>
  )
}
