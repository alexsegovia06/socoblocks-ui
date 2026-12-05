import { useState } from 'react'
import { Link } from 'react-router'
import { Package } from 'lucide-react'
import ErrorCarga from '../../../components/ErrorCarga/ErrorCarga.tsx'
import OrderStatus from '../../../components/OrderStatus/OrderStatus.tsx'
import { formatoPrecio } from '../../../data/sets.ts'
import { useRecurso } from '../../../datos/useRecurso.ts'
import { RUTA_ORDENES, formatoFecha, type Orden } from '../../../pedidos/pedidosApi.ts'
import './UserOrders.css'

export default function UserOrders() {
  const { datos, cargando, error, reintentar } = useRecurso<Orden[]>(RUTA_ORDENES)
  const pedidos = datos ?? []

  return (
    <>
      <header className="pedidos__head">
        <h1>Mis pedidos</h1>
        <p className="muted">
          {pedidos.length === 0
            ? 'Aquí verás tus compras.'
            : `${pedidos.length} ${pedidos.length === 1 ? 'pedido realizado' : 'pedidos realizados'}`}
        </p>
      </header>

      {cargando ? (
        <p className="muted" role="status">
          Cargando tus pedidos…
        </p>
      ) : error ? (
        <ErrorCarga mensaje={error} onReintentar={reintentar} />
      ) : pedidos.length === 0 ? (
        <section className="pedidos__vacio">
          <Package size={36} />
          <strong>Todavía no tienes pedidos</strong>
          <p>Cuando compres un set aparecerá aquí con su número y estado.</p>
          <Link to="/" className="pedidos__boton">
            Explorar el catálogo
          </Link>
        </section>
      ) : (
        <ul className="pedidos__lista">
          {pedidos.map((p) => (
            <Pedido key={p.id} resumen={p} />
          ))}
        </ul>
      )}
    </>
  )
}

function Pedido({ resumen }: { resumen: Orden }) {
  const [abierto, setAbierto] = useState(false)
  // Al desplegarlo se pide su detalle, para ver el estado al día
  const detalle = useRecurso<Orden>(abierto ? `${RUTA_ORDENES}/${resumen.id}` : null)
  const p = detalle.datos ?? resumen

  return (
    <li className="pedido">
      {/* <details>: el resumen siempre se ve y el detalle se despliega al tocarlo */}
      <details onToggle={(e) => setAbierto(e.currentTarget.open)}>
        <summary className="pedido__resumen">
          <div className="pedido__id">
            <strong>Pedido #{p.id}</strong>
            <small>{formatoFecha(p.createdAt)}</small>
          </div>
          <span className="pedido__cuenta">
            {p.totalItems} {p.totalItems === 1 ? 'producto' : 'productos'}
          </span>
          <strong className="pedido__total">{formatoPrecio(p.total)}</strong>
          <OrderStatus estado={p.status} />
        </summary>

        <div className="pedido__detalle">
          {detalle.error && <ErrorCarga mensaje={detalle.error} onReintentar={detalle.reintentar} />}
          <ul className="pedido__lineas">
            {p.items.map((l) => (
              <li key={l.id}>
                <Link to={`/products/${l.productId}`}>{l.productName}</Link>
                <span>× {l.quantity}</span>
                <strong>{formatoPrecio(l.subtotal)}</strong>
              </li>
            ))}
          </ul>
        </div>
      </details>
    </li>
  )
}
