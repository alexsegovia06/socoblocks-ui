import { useState } from 'react'
import { Link } from 'react-router'
import { Star } from 'lucide-react'
import StockTag from '../StockTag/StockTag.tsx'
import AddButton from '../AddButton/AddButton.tsx'
import { CATEGORIAS, formatoPrecio } from '../../data/sets.ts'
import type { SetColeccionable } from '../../data/sets.ts'
import { useResumenResenas } from '../../resenas/useResumenResenas.ts'
import './SetCard.css'

interface Props {
  set: SetColeccionable
  onAgregar: (set: SetColeccionable) => void
}

export default function SetCard({ set, onAgregar }: Props) {
  // Si la imagen no existe o falla, el espacio queda en blanco.
  const [sinImagen, setSinImagen] = useState(false)
  const categoria = CATEGORIAS.find((c) => c.id === set.categoria)
  const { resumen, cargando } = useResumenResenas(set.id)
  const promedio = resumen?.promedio ?? 0
  // Sin dato (cargando o falló) no se muestra un 0.0 que parezca una mala calificación
  const textoPromedio = resumen ? promedio.toFixed(1) : cargando ? '…' : '—'
  const descripcion = resumen
    ? `Calificación ${textoPromedio} de 5, ${resumen.cantidad} ${resumen.cantidad === 1 ? 'reseña' : 'reseñas'}`
    : 'Calificación no disponible'

  return (
      <article className="set-card">
        <div className="set-card__media">
          {set.imagen && !sinImagen && (
              <img src={set.imagen} alt={set.nombre} onError={() => setSinImagen(true)} />
          )}
          <div className="set-card__stock">
            <StockTag stock={set.stock} />
          </div>
          <span className="set-card__piezas">{set.piezas} pcs</span>
        </div>

        <div className="set-card__body">
          <span className="set-card__categoria">{categoria?.etiqueta}</span>
          <h3 className="set-card__nombre">
            <Link to={`/products/${set.id}`}>{set.nombre}</Link>
          </h3>

          <div className="set-card__rating" role="img" aria-label={descripcion}>
            {[1, 2, 3, 4, 5].map((n) => (
                <Star
                    key={n}
                    size={14}
                    className={n <= Math.round(promedio) ? 'set-card__star set-card__star--llena' : 'set-card__star'}
                />
            ))}
            <span>
              {textoPromedio}
              {resumen && ` (${resumen.cantidad})`}
            </span>
          </div>

          <div className="set-card__footer">
            <div className="set-card__precio">
              <small>Precio</small>
              <strong>
                {formatoPrecio(set.precio)} <span>MXN</span>
              </strong>
            </div>
            <AddButton disabled={set.stock === 0} onClick={() => onAgregar(set)} />
          </div>
        </div>
      </article>
  )
}