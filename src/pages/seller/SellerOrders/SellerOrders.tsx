import { useState } from 'react'
import { Check, Truck } from 'lucide-react'
import ErrorCarga from '../../../components/ErrorCarga/ErrorCarga.tsx'
import NoDisponible from '../../../components/NoDisponible/NoDisponible.tsx'
import OrderStatus from '../../../components/OrderStatus/OrderStatus.tsx'
import { formatoPrecio } from '../../../data/sets.ts'
import { useRecurso } from '../../../datos/useRecurso.ts'
import { useToast } from '../../../toast/ToastContext.tsx'
import { RUTA_ORDENES_VENDEDOR, formatoFecha, type Orden } from '../../../pedidos/pedidosApi.ts'
import ConfirmarOrdenDialog from './ConfirmarOrdenDialog.tsx'
import './SellerOrders.css'

export default function SellerOrders() {
  const { datos, cargando, error, noExiste, reintentar, actualizar } = useRecurso<Orden[]>(RUTA_ORDENES_VENDEDOR)
  const pedidos = datos ?? []
  const toast = useToast()
  const [porConfirmar, setPorConfirmar] = useState<Orden | null>(null)

  return (
    <div className="seller-orders">
      <header className="seller-orders__header">
        <h1>Órdenes Recibidas</h1>
        <p>Compras que incluyen tus sets</p>
      </header>

      {cargando ? (
        <p className="muted" role="status">
          Cargando órdenes…
        </p>
      ) : noExiste ? (
        <NoDisponible motivo="El servidor aún no permite consultar las órdenes que recibe un vendedor." />
      ) : error ? (
        <ErrorCarga mensaje={error} onReintentar={reintentar} />
      ) : pedidos.length === 0 ? (
        <section className="seller-orders__vacio">
          <Truck size={36} />
          <strong>Aún no hay órdenes</strong>
          <p>Cuando un coleccionista compre uno de tus sets, aparecerá aquí.</p>
        </section>
      ) : (
        <ul className="seller-orders__lista">
          {pedidos.map((p) => (
            <li key={p.id} className="seller-orders__pedido">
              <div className="seller-orders__fila">
                <div className="seller-orders__id">
                  <strong>Pedido #{p.id}</strong>
                  <small>
                    {formatoFecha(p.createdAt)} · {p.buyer}
                  </small>
                </div>
                <span className="seller-orders__unidades">
                  {p.totalItems} {p.totalItems === 1 ? 'producto' : 'productos'}
                </span>
                <strong className="seller-orders__total">{formatoPrecio(p.total)} MXN</strong>
                <OrderStatus estado={p.status} />
              </div>

              {p.status === 'PENDIENTE' && (
                <button
                  type="button"
                  className="seller-orders__confirmar"
                  aria-label={`Confirmar el pedido #${p.id}`}
                  onClick={() => setPorConfirmar(p)}
                >
                  <Check size={15} />
                  Confirmar orden
                </button>
              )}

              <details className="seller-orders__detalle">
                <summary>Ver detalle</summary>
                <ul className="seller-orders__lineas">
                  {p.items.map((l) => (
                    <li key={l.id}>
                      <span>{l.productName}</span>
                      <span>× {l.quantity}</span>
                      <strong>{formatoPrecio(l.subtotal)}</strong>
                    </li>
                  ))}
                </ul>
              </details>
            </li>
          ))}
        </ul>
      )}

      {porConfirmar && (
        <ConfirmarOrdenDialog
          orden={porConfirmar}
          onCerrar={() => setPorConfirmar(null)}
          onConfirmada={(orden) => {
            actualizar((lista) => lista.map((o) => (o.id === orden.id ? orden : o)))
            toast.exito(`Pedido #${orden.id} confirmado.`)
            setPorConfirmar(null)
          }}
        />
      )}
    </div>
  )
}
