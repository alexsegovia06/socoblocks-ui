import { ESTADO_ORDEN, type EstadoOrden } from '../../pedidos/pedidosApi.ts'
import './OrderStatus.css'

// Etiqueta de color con el estado de una orden
export default function OrderStatus({ estado }: { estado: EstadoOrden }) {
  return (
    <span className={`order-status order-status--${estado.toLowerCase()}`}>{ESTADO_ORDEN[estado] ?? estado}</span>
  )
}
