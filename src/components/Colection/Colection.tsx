import { Link } from 'react-router'
import { Blocks } from 'lucide-react'
import ErrorCarga from '../ErrorCarga/ErrorCarga.tsx'
import ProfileSection, { FilaSet } from '../ProfileSection/ProfileSection.tsx'
import { formatoPrecio } from '../../data/sets.ts'
import { useCatalogo } from '../../catalogo/useCatalogo.ts'
import { useColection } from '../../colection/useColection.ts'
import './Colection.css'

export default function Colection() {
  const { sets, cargando, error, recargar } = useColection()
  const catalogo = useCatalogo()

  // El avance se mide contra lo publicado hoy; la lista muestra todo lo que tienes
  const total = catalogo.sets.length
  const delCatalogo = sets.filter((s) => catalogo.sets.some((c) => c.id === s.id)).length
  const porcentaje = total === 0 ? 0 : Math.round((delCatalogo / total) * 100)
  const piezas = sets.reduce((suma, s) => suma + s.piezas, 0)
  // Suma de los precios actuales, no de lo que se pagó
  const valor = sets.reduce((suma, s) => suma + s.precio, 0)

  return (
    <ProfileSection
      id="coleccion-titulo"
      titulo="Mi colección"
      icono={<Blocks size={18} />}
      contador={cargando ? '…' : `${sets.length} ${sets.length === 1 ? 'set' : 'sets'}`}
    >
      {cargando ? (
        <p className="muted">Cargando tu colección…</p>
      ) : error ? (
        <ErrorCarga mensaje={error} onReintentar={recargar} />
      ) : (
        <>
          <div className="coleccion__progreso">
            <div
              className="coleccion__barra"
              role="progressbar"
              aria-label="Sets del catálogo que ya tienes"
              aria-valuemin={0}
              aria-valuemax={total}
              aria-valuenow={delCatalogo}
            >
              <div className="coleccion__relleno" style={{ width: `${porcentaje}%` }} />
            </div>
            <span className="coleccion__porcentaje">{porcentaje}% del catálogo</span>
          </div>

          {sets.length === 0 ? (
            <div className="seccion-perfil__vacio">
              <p>Todavía no tienes sets en tu colección.</p>
              <p>Después de comprar un set, toca «Ya lo tengo» en su página o en tu wishlist.</p>
              <Link to="/" className="seccion-perfil__explorar">
                Explorar el catálogo
              </Link>
            </div>
          ) : (
            <>
              <dl className="coleccion__stats">
                <div className="coleccion__stat">
                  <dt>Piezas totales</dt>
                  <dd>{piezas.toLocaleString('es-MX')}</dd>
                </div>
                <div className="coleccion__stat">
                  <dt>Valor estimado</dt>
                  <dd>{formatoPrecio(valor)} MXN</dd>
                </div>
              </dl>

              <ul className="seccion-perfil__lista">
                {sets.map((set) => (
                  <FilaSet key={set.id} set={set} />
                ))}
              </ul>
            </>
          )}
        </>
      )}
    </ProfileSection>
  )
}
