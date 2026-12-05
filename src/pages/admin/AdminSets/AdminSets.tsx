import { useState } from 'react'
import { Link } from 'react-router'
import { EyeOff, PackageSearch, Search } from 'lucide-react'
import { useCatalogo } from '../../../catalogo/useCatalogo.ts'
import ErrorCarga from '../../../components/ErrorCarga/ErrorCarga.tsx'
import NoDisponible from '../../../components/NoDisponible/NoDisponible.tsx'
import { CATEGORIAS, formatoPrecio } from '../../../data/sets.ts'
import '../admin.css'

// La API no tiene aprobación de sets para el admin: se listan los publicados, sin acciones.
export default function AdminSets() {
  const { sets, cargando, error, recargar } = useCatalogo()
  const [busqueda, setBusqueda] = useState('')

  const texto = busqueda.trim().toLowerCase()
  const visibles = sets.filter((s) => !texto || s.nombre.toLowerCase().includes(texto))

  return (
    <div className="admin-page">
      <header className="admin-page__header">
        <h1>Aprobación de sets</h1>
        <p>Sets publicados en la tienda</p>
      </header>

      <NoDisponible motivo="El servidor aún no permite aprobar ni retirar sets. Abajo puedes consultar los publicados." />

      <div className="admin-page__barra">
        <label className="admin-page__buscar">
          <Search size={16} />
          <input
            type="search"
            placeholder="Buscar set…"
            aria-label="Buscar set"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
          />
        </label>
      </div>

      <div className="admin-page__card">
        {cargando ? (
          <p className="admin-page__vacio">Cargando sets…</p>
        ) : error && sets.length === 0 ? (
          <ErrorCarga mensaje={error} onReintentar={recargar} />
        ) : visibles.length === 0 ? (
          <div className="admin-page__vacio">
            <PackageSearch size={32} />
            <strong>{sets.length === 0 ? 'No hay sets publicados' : 'Ningún set coincide'}</strong>
          </div>
        ) : (
          <table className="admin-page__tabla">
            <thead>
              <tr>
                <th>Set</th>
                <th>Categoría</th>
                <th>Precio</th>
                <th>Stock</th>
                <th>Estado</th>
                <th className="admin-page__derecha">Acción</th>
              </tr>
            </thead>
            <tbody>
              {visibles.map((s) => (
                <tr key={s.id}>
                  <td>
                    <div className="admin-page__usuario">
                      <span className="admin-page__miniatura" aria-hidden="true">
                        {s.imagen ? <img src={s.imagen} alt="" loading="lazy" /> : s.visual[0]}
                      </span>
                      <span>
                        <Link to={`/products/${s.id}`}>{s.nombre}</Link>
                        <br />
                        <span className="admin-page__tenue">{s.piezas} piezas</span>
                      </span>
                    </div>
                  </td>
                  <td className="admin-page__tenue">{CATEGORIAS.find((c) => c.id === s.categoria)?.etiqueta}</td>
                  <td>{formatoPrecio(s.precio)} MXN</td>
                  <td>{s.stock === 0 ? 'Agotado' : s.stock}</td>
                  <td>
                    <span className="admin-page__etiqueta admin-page__etiqueta--ok">Publicado</span>
                  </td>
                  <td className="admin-page__derecha">
                    <button
                      type="button"
                      className="admin-page__boton admin-page__boton--suave"
                      disabled
                      title="No disponible todavía"
                    >
                      <EyeOff size={15} />
                      Retirar
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
