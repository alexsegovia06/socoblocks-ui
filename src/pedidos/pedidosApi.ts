// Órdenes del usuario con sesión: /api/coleccionista/ordenes

export type EstadoOrden = 'PENDIENTE' | 'CONFIRMADA'

export interface LineaOrden {
  id: number
  productId: number
  productName: string
  unitPrice: number // precio al momento de la compra
  quantity: number
  subtotal: number
}

export interface Orden {
  id: number
  buyer: string
  status: EstadoOrden
  createdAt: string // ISO
  items: LineaOrden[]
  totalItems: number
  total: number
}

export const RUTA_ORDENES = '/api/coleccionista/ordenes'

// Órdenes que incluyen sets del vendedor. Misma forma que Orden, pero `items`, `totalItems` y `total`
// cuentan solo sus sets. Si la API todavía no la tiene responde 404 y la UI lo dice.
export const RUTA_ORDENES_VENDEDOR = '/api/vendedor/ordenes'

// Cómo se muestra cada estado en pantalla
export const ESTADO_ORDEN: Record<EstadoOrden, string> = {
  PENDIENTE: 'Pendiente',
  CONFIRMADA: 'Confirmada',
}

export const formatoFecha = (iso: string) =>
  new Date(iso).toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' })
