import { useState } from 'react'
import { useCatalogo } from '../../catalogo/useCatalogo.ts'
import { useAgregarAlCarrito } from '../../carrito/useAgregarAlCarrito.ts'
import Hero from '../../components/Hero/Hero.tsx'
import Filters from '../../components/Filters/Filters.tsx'
import SetsSection from '../../components/SetsSection/SetsSection.tsx'
import Sorpresa from '../../components/Sorpresa/Sorpresa.tsx'
import { FILTROS_INICIALES, HERO_DESTACADO, topeDePrecio } from '../../data/sets.ts'
import type { FiltrosState, SetColeccionable } from '../../data/sets.ts'
import './CatalogPage.css'

export default function CatalogPage() {
  const [filtros, setFiltros] = useState<FiltrosState>(FILTROS_INICIALES)
  // El servidor solo manda los sets publicados
  const { sets, cargando, error, recargar } = useCatalogo()
  const agregarAlCarrito = useAgregarAlCarrito()

  const destacado = sets.find((s) => s.id === HERO_DESTACADO.setId)

  const visibles = sets.filter(
    (s) =>
      (filtros.categorias.length === 0 || filtros.categorias.includes(s.categoria)) &&
      (filtros.precioMax === null || s.precio <= filtros.precioMax) &&
      (!filtros.soloStock || s.stock > 0),
  )

  return (
    <main className="catalogo">
      {destacado && <Hero set={destacado} />}

      {/* Caja misteriosa: aparece cuando ya hay catálogo */}
      {!cargando && sets.length > 0 && <Sorpresa sets={sets} onAgregar={(set) => agregarAlCarrito(set)} />}

      <div className="catalogo__cuerpo">
        <Filters filtros={filtros} tope={topeDePrecio(sets)} onChange={setFiltros} onLimpiar={() => setFiltros(FILTROS_INICIALES)} />
        <SetsSection
          sets={visibles}
          onAgregar={(set: SetColeccionable) => agregarAlCarrito(set)}
          cargando={cargando}
          // Si ya había sets guardados y solo falló la actualización, se siguen mostrando
          error={sets.length === 0 ? error : null}
          onReintentar={recargar}
        />
      </div>
    </main>
  )
}
