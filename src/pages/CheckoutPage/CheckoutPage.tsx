import { useRef, useState, type FormEvent } from 'react'
import { Link, Navigate } from 'react-router'
import { ArrowLeft, CheckCircle2, Lock } from 'lucide-react'
import { useAuth } from '../../auth/AuthContext.tsx'
import { useCarrito } from '../../carrito/CarritoContext.tsx'
import { useLineasCarrito } from '../../carrito/useLineasCarrito.ts'
import { refrescarCatalogo, useCatalogo } from '../../catalogo/useCatalogo.ts'
import ErrorCarga from '../../components/ErrorCarga/ErrorCarga.tsx'
import { formatoPrecio } from '../../data/sets.ts'
import { RUTA_ORDENES, type Orden } from '../../pedidos/pedidosApi.ts'
import { useToast } from '../../toast/ToastContext.tsx'
import '../CartPage/CartPage.css'
import './CheckoutPage.css'

export default function CheckoutPage() {
  const { user, authFetch } = useAuth()
  const carrito = useCarrito()
  const catalogo = useCatalogo()
  const toast = useToast()
  const { lineas, subtotal, puedePagar, cargando } = useLineasCarrito()
  const [confirmada, setConfirmada] = useState<Orden | null>(null)
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState('')
  // El ref bloquea el doble envío aunque el botón todavía no se haya vuelto a pintar deshabilitado
  const enviandoRef = useRef(false)

  if (confirmada) {
    return (
      <main className="carrito-pagina">
        <section className="checkout__exito" aria-live="polite">
          <CheckCircle2 size={56} />
          <h1>¡Pedido confirmado!</h1>
          <p>
            Tu número de pedido es <strong>#{confirmada.id}</strong>.
          </p>
          <p className="checkout__exito-total">
            {confirmada.totalItems} {confirmada.totalItems === 1 ? 'producto' : 'productos'} · Total:{' '}
            <strong>{formatoPrecio(confirmada.total)} MXN</strong>
          </p>
          <div className="checkout__exito-acciones">
            {user?.role === 'COLECCIONISTA' && (
              <Link to="/user/orders" className="carrito-pagina__boton checkout__exito-boton">
                Ver mis pedidos
              </Link>
            )}
            <Link to="/" className="checkout__exito-secundario">
              Volver al catálogo
            </Link>
          </div>
        </section>
      </main>
    )
  }

  if (cargando) {
    return (
      <main className="carrito-pagina">
        <p className="muted">Cargando tu pedido…</p>
      </main>
    )
  }

  const errorCarga =
    (carrito.items.length === 0 ? carrito.error : null) ?? (catalogo.sets.length === 0 ? catalogo.error : null)
  if (errorCarga) {
    return (
      <main className="carrito-pagina">
        <ErrorCarga
          mensaje={errorCarga}
          onReintentar={() => {
            catalogo.recargar()
            void carrito.recargar()
          }}
        />
      </main>
    )
  }

  // Sin productos (o con stock insuficiente) no hay nada que pagar: de regreso al carrito
  if (!puedePagar) return <Navigate to="/cart" replace />

  async function confirmar(e: FormEvent) {
    e.preventDefault()
    if (enviandoRef.current) return
    enviandoRef.current = true
    setEnviando(true)
    setError('')
    try {
      // La orden se arma con el carrito del servidor: primero deben llegar los cambios en camino
      if (!(await carrito.esperarPendientes())) {
        setError('Un cambio del carrito no se pudo guardar. Revisa tu pedido y vuelve a confirmar.')
        return
      }
      const orden = await authFetch<Orden>(RUTA_ORDENES, { method: 'POST' })
      setConfirmada(orden)
      toast.exito(`Pedido #${orden.id} confirmado.`)
      // El servidor ya vació el carrito y descontó el stock
      void carrito.recargar()
      void refrescarCatalogo()
    } catch (err) {
      const mensaje = (err as Error).message
      setError(mensaje)
      toast.error(mensaje)
      // El rechazo suele ser por stock o por un set retirado: se actualiza lo que se ve
      void carrito.recargar()
      void refrescarCatalogo()
    } finally {
      enviandoRef.current = false
      setEnviando(false)
    }
  }

  return (
    <main className="carrito-pagina">
      <header className="carrito-pagina__head">
        <div>
          <h1>Finalizar compra</h1>
          <p>Revisa tu pedido y confírmalo</p>
        </div>
        <Link to="/cart" className="carrito-pagina__seguir">
          <ArrowLeft size={16} />
          Volver al carrito
        </Link>
      </header>

      <form
        className="carrito-pagina__card carrito-pagina__resumen checkout__confirmar"
        onSubmit={confirmar}
        aria-labelledby="checkout-resumen"
      >
        <h2 id="checkout-resumen">Tu pedido</h2>
        <ul className="checkout__items">
          {lineas.map(({ set, cantidad }) => (
            <li key={set.id}>
              <span>
                {set.nombre} <small>× {cantidad}</small>
              </span>
              <strong>{formatoPrecio(set.precio * cantidad)}</strong>
            </li>
          ))}
        </ul>
        <dl>
          <div>
            <dt>Envío</dt>
            <dd className="carrito-pagina__gratis">Gratis</dd>
          </div>
          <div className="carrito-pagina__total">
            <dt>Total</dt>
            <dd>{formatoPrecio(subtotal)} MXN</dd>
          </div>
        </dl>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <button type="submit" className="carrito-pagina__boton" disabled={enviando}>
          {enviando ? 'Confirmando…' : 'Confirmar pedido'}
        </button>
        <p className="checkout__simulado">
          <Lock size={14} />
          Pago simulado: todavía no hay pasarela de pago, no se cobra nada.
        </p>
      </form>
    </main>
  )
}
