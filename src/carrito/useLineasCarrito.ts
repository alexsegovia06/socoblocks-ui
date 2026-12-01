import { useCatalogo } from '../catalogo/useCatalogo.ts'
import type { SetColeccionable } from '../data/sets.ts'
import { useCarrito, type ItemCarrito } from './CarritoContext.tsx'

export interface LineaCarrito {
  set: SetColeccionable
  cantidad: number
  // Hay menos stock que lo que está en el carrito (el stock bajó después de agregarlo)
  sinStockSuficiente: boolean
}

// Un set que está en el carrito del servidor pero ya no en el catálogo (lo desactivaron):
// se muestra con los datos del carrito y sin stock, para que se pueda quitar y no bloquee el pago a ciegas.
function setNoDisponible(item: ItemCarrito): SetColeccionable {
  return {
    id: item.setId,
    nombre: item.nombre,
    descripcion: '',
    precio: item.precio,
    piezas: 0,
    categoria: 'clasicos',
    stock: 0,
    activo: false,
    rating: 0,
    resenas: 0,
    visual: ['🧱', '🧱'],
  }
}

// Une los items del carrito con los datos actuales del catálogo (nombre, precio, stock, imagen).
export function useLineasCarrito() {
  const carrito = useCarrito()
  const { sets, cargando: cargandoCatalogo } = useCatalogo()
  const cargando = carrito.cargando || cargandoCatalogo

  const lineas: LineaCarrito[] = cargandoCatalogo
    ? []
    : carrito.items.map((item) => {
        const set = sets.find((s) => s.id === item.setId) ?? setNoDisponible(item)
        return { set, cantidad: item.cantidad, sinStockSuficiente: item.cantidad > set.stock }
      })

  const subtotal = lineas.reduce((suma, l) => suma + l.set.precio * l.cantidad, 0)
  const puedePagar = lineas.length > 0 && lineas.every((l) => !l.sinStockSuficiente)

  return { lineas, subtotal, puedePagar, cargando }
}
