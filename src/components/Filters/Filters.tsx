import { useState } from 'react'
import { ChevronDown, SlidersHorizontal } from 'lucide-react'
import OpcionList from '../OpcionList/OpcionList.tsx'
import { CATEGORIAS, PRECIO_MIN, PRECIO_PASO, formatoPrecio } from '../../data/sets.ts'
import type { CategoriaId, FiltrosState } from '../../data/sets.ts'
import './Filters.css'

interface Props {
  filtros: FiltrosState
  // Calculado a partir del catálogo cargado
  tope: number
  onChange: (filtros: FiltrosState) => void
  onLimpiar: () => void
}

const OPCIONES_CATEGORIA = [
  { value: 'todas', label: 'Todas las categorías' },
  ...CATEGORIAS.map((c) => ({ value: c.id, label: c.nombre })),
]

export default function Filters({ filtros, tope, onChange, onLimpiar }: Props) {
  const precio = Math.min(filtros.precioMax ?? tope, tope)
  // "Todas" está marcada cuando no hay ninguna categoría elegida.
  const seleccionadas = filtros.categorias.length === 0 ? ['todas'] : filtros.categorias
  // En teléfono los filtros van plegados para no ocupar media pantalla
  const [abierto, setAbierto] = useState(false)
  const activos =
    filtros.categorias.length +
    (filtros.precioMax !== null ? 1 : 0) +
    (filtros.soloStock ? 1 : 0)

  function toggleCategoria(value: string) {
    if (value === 'todas') {
      onChange({ ...filtros, categorias: [] })
      return
    }
    const id = value as CategoriaId
    const categorias = filtros.categorias.includes(id)
      ? filtros.categorias.filter((c) => c !== id)
      : [...filtros.categorias, id]
    onChange({ ...filtros, categorias })
  }

  return (
    <aside className={`filtros${abierto ? '' : ' filtros--cerrado'}`}>
      <div className="filtros__head">
        <h2 className="filtros__titulo">
          <SlidersHorizontal size={16} />
          Filtros
        </h2>
        {/* Solo se ve en teléfono */}
        <button
          type="button"
          className="filtros__toggle"
          aria-expanded={abierto}
          onClick={() => setAbierto((v) => !v)}
        >
          <SlidersHorizontal size={16} />
          Filtros
          {activos > 0 && <span className="filtros__contador">{activos}</span>}
          <ChevronDown size={16} className="filtros__chevron" />
        </button>
        <button type="button" className="filtros__limpiar" onClick={onLimpiar}>
          Limpiar
        </button>
      </div>

      <OpcionList
        titulo="Categoría"
        opciones={OPCIONES_CATEGORIA}
        seleccionadas={seleccionadas}
        onToggle={toggleCategoria}
      />

      <div className="filtros__precio">
        <div className="filtros__precio-head">
          <label className="filtros__label" htmlFor="filtro-precio">
            Precio máximo
          </label>
          <span className="filtros__valor">{formatoPrecio(precio)} MXN</span>
        </div>
        <input
          id="filtro-precio"
          className="filtros__range"
          type="range"
          min={PRECIO_MIN}
          max={tope}
          step={PRECIO_PASO}
          value={precio}
          // En el extremo derecho no hay tope: así un set más caro que llegue después tampoco se oculta
          onChange={(e) => {
            const valor = Number(e.target.value)
            onChange({ ...filtros, precioMax: valor >= tope ? null : valor })
          }}
        />
        <div className="filtros__rango">
          <span>{formatoPrecio(PRECIO_MIN)} MXN</span>
          <span>{formatoPrecio(tope)} MXN</span>
        </div>
      </div>

      <OpcionList
        titulo="Disponibilidad"
        opciones={[{ value: 'stock', label: 'Solo sets en stock' }]}
        seleccionadas={filtros.soloStock ? ['stock'] : []}
        onToggle={() => onChange({ ...filtros, soloStock: !filtros.soloStock })}
      />
    </aside>
  )
}
