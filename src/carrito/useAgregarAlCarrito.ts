import { useCallback } from 'react'
import { useNavigate } from 'react-router'
import { useAuth } from '../auth/AuthContext.tsx'
import type { SetColeccionable } from '../data/sets.ts'
import { useToast } from '../toast/ToastContext.tsx'
import { useCarrito } from './CarritoContext.tsx'

// "Agregar al carrito" con su aviso. Lo usan el catálogo y el detalle del set.
// Sin sesión manda a iniciar sesión. Si el servidor lo rechaza, el carrito ya muestra el error.
export function useAgregarAlCarrito() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const carrito = useCarrito()
  const toast = useToast()

  return useCallback(
    async (set: SetColeccionable, cantidad = 1) => {
      if (!user) {
        navigate('/login')
        return
      }
      if (!carrito.disponible) {
        toast.info('La cuenta de administrador no puede hacer compras.')
        return
      }
      const verCarrito = { texto: 'Ver carrito', onClick: carrito.abrir }
      const yaTenia = carrito.items.find((i) => i.setId === set.id)?.cantidad ?? 0

      if (yaTenia >= set.stock) {
        toast.info(`Ya tienes en tu carrito todo el stock de ${set.nombre}.`, { accion: verCarrito })
        return
      }

      const agregadas = await carrito.agregar(set, cantidad)
      if (agregadas === 0) return // falló: el carrito ya avisó el motivo

      if (agregadas < cantidad) {
        toast.info(`Solo había stock para ${agregadas} más de ${set.nombre}.`, { accion: verCarrito })
      } else {
        const unidades = agregadas > 1 ? ` (${agregadas})` : ''
        toast.exito(`${set.nombre}${unidades} se agregó al carrito.`, { accion: verCarrito })
      }
    },
    [user, navigate, carrito, toast],
  )
}
