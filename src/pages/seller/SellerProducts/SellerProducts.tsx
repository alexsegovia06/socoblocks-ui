import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Pencil, Plus, Search, Trash2 } from 'lucide-react'
import { useAuth } from '../../../auth/AuthContext.tsx'
import { refrescarCatalogo } from '../../../catalogo/useCatalogo.ts'
import ErrorCarga from '../../../components/ErrorCarga/ErrorCarga.tsx'
import { toSet, type SetApi } from '../../../data/mapSet.ts'
import { CATEGORIAS, formatoPrecio, type CategoriaId } from '../../../data/sets.ts'
import { useRecurso } from '../../../datos/useRecurso.ts'
import { useToast } from '../../../toast/ToastContext.tsx'
import { RUTA_SETS_VENDEDOR } from '../../../vendedor/vendedorApi.ts'
import EliminarSetDialog from './components/EliminarSetDialog.tsx'
import SetFormDialog from './components/SetFormDialog.tsx'
import StockEditor from './components/StockEditor.tsx'
import './SellerProducts.css'

type FiltroStock = 'todos' | 'bajo' | 'agotado'
type FiltroEstado = 'todos' | 'activos' | 'inactivos'

const etiquetaCategoria = (id: CategoriaId) => CATEGORIAS.find((c) => c.id === id)?.etiqueta ?? id

export default function SellerProducts() {
  const { authFetch } = useAuth()
  const { datos, cargando, error, reintentar, actualizar } = useRecurso<SetApi[]>(RUTA_SETS_VENDEDOR)
  const toast = useToast()
  const sets = datos ?? []
  // Formulario abierto: 'nuevo' o el set que se edita
  const [editando, setEditando] = useState<SetApi | 'nuevo' | null>(null)
  const [eliminando, setEliminando] = useState<SetApi | null>(null)
  const [cambiandoEstado, setCambiandoEstado] = useState<number[]>([])

  // Los filtros viven en la URL: se pueden compartir y la alerta de stock del dashboard llega con ?stock=bajo
  const [params, setParams] = useSearchParams()
  const q = params.get('q') ?? ''
  const categoria = (params.get('categoria') ?? 'todas') as CategoriaId | 'todas'
  const stock = (params.get('stock') ?? 'todos') as FiltroStock
  const estado = (params.get('estado') ?? 'todos') as FiltroEstado

  function cambiarFiltro(nombre: string, valor: string, porDefecto: string) {
    setParams(
      (prev) => {
        const siguiente = new URLSearchParams(prev)
        if (valor === porDefecto) siguiente.delete(nombre)
        else siguiente.set(nombre, valor)
        return siguiente
      },
      { replace: true },
    )
  }

  const texto = q.trim().toLowerCase()
  const visibles = sets.filter((p) => {
    const s = toSet(p)
    return (
      (!texto || s.nombre.toLowerCase().includes(texto)) &&
      (categoria === 'todas' || s.categoria === categoria) &&
      (stock === 'todos' || (stock === 'agotado' ? s.stock === 0 : s.stock > 0 && s.stock <= 5)) &&
      (estado === 'todos' || (estado === 'activos') === s.activo)
    )
  })
  const hayFiltros = params.toString() !== ''

  // Pone en la tabla lo que respondió el servidor y actualiza la tienda
  function reflejar(guardado: SetApi) {
    actualizar((lista) =>
      lista.some((s) => s.id === guardado.id)
        ? lista.map((s) => (s.id === guardado.id ? guardado : s))
        : [...lista, guardado],
    )
    void refrescarCatalogo()
  }

  async function cambiarActivo(set: SetApi, activo: boolean) {
    setCambiandoEstado((ids) => [...ids, set.id])
    try {
      const guardado = await authFetch<SetApi>(`${RUTA_SETS_VENDEDOR}/${set.id}/estado`, {
        method: 'PATCH',
        body: { active: activo },
      })
      reflejar(guardado)
      toast.info(activo ? `${set.name} ya está publicado en la tienda.` : `${set.name} se ocultó del catálogo.`, {
        accion: { texto: 'Deshacer', onClick: () => void cambiarActivo(set, !activo) },
      })
    } catch (err) {
      toast.error((err as Error).message)
    } finally {
      setCambiandoEstado((ids) => ids.filter((id) => id !== set.id))
    }
  }

  return (
    <div className="seller-products">
      <header className="seller-products__header">
        <div>
          <h1>Gestión de Catálogo</h1>
          <p>Administra tus sets y publícalos u ocúltalos de la tienda</p>
        </div>

        <button
          type="button"
          className="seller-products__new"
          disabled={!datos}
          onClick={() => setEditando('nuevo')}
        >
          <Plus size={20} />
          Nuevo Set
        </button>
      </header>

      <div className="seller-products__filtros" role="search">
        <label className="seller-products__buscar">
          <Search size={16} />
          <input
            type="search"
            placeholder="Buscar por nombre…"
            aria-label="Buscar sets por nombre"
            value={q}
            onChange={(e) => cambiarFiltro('q', e.target.value, '')}
          />
        </label>

        <select
          aria-label="Categoría"
          value={categoria}
          onChange={(e) => cambiarFiltro('categoria', e.target.value, 'todas')}
        >
          <option value="todas">Todas las categorías</option>
          {CATEGORIAS.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nombre}
            </option>
          ))}
        </select>

        <select aria-label="Stock" value={stock} onChange={(e) => cambiarFiltro('stock', e.target.value, 'todos')}>
          <option value="todos">Todo el stock</option>
          <option value="bajo">Stock bajo (1–5)</option>
          <option value="agotado">Agotados</option>
        </select>

        <select aria-label="Estatus" value={estado} onChange={(e) => cambiarFiltro('estado', e.target.value, 'todos')}>
          <option value="todos">Activos e inactivos</option>
          <option value="activos">Solo activos</option>
          <option value="inactivos">Solo inactivos</option>
        </select>

        {hayFiltros && (
          <button type="button" className="seller-products__limpiar" onClick={() => setParams({}, { replace: true })}>
            Limpiar
          </button>
        )}
      </div>

      <div className="seller-products__card">
        {cargando ? (
          <p className="seller-products__estado">Cargando tus sets…</p>
        ) : error ? (
          <ErrorCarga mensaje={error} onReintentar={reintentar} />
        ) : visibles.length === 0 ? (
          <p className="seller-products__estado">
            {sets.length === 0 ? 'Todavía no tienes sets. Crea el primero con «Nuevo Set».' : 'Ningún set coincide con los filtros.'}
          </p>
        ) : (
          <table className="seller-products__table">
            <caption className="seller-products__caption">
              Mostrando {visibles.length} de {sets.length} sets
            </caption>
            <thead>
              <tr>
                <th>Visual</th>
                <th>Nombre del set</th>
                <th>Categoría</th>
                <th>Precio</th>
                <th>Stock</th>
                <th>Estatus</th>
                <th className="seller-products__actions-col">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {visibles.map((p) => {
                const s = toSet(p)
                return (
                  <tr key={p.id} className={s.activo ? undefined : 'seller-products__fila--inactiva'}>
                    <td>
                      <span className="seller-products__visual" aria-hidden="true">
                        {s.imagen ? <img src={s.imagen} alt="" loading="lazy" /> : <span>{s.visual[0]}</span>}
                      </span>
                    </td>
                    <td className="seller-products__name">
                      {/* Un set oculto no tiene página pública */}
                      {s.activo ? <Link to={`/products/${s.id}`}>{s.nombre}</Link> : s.nombre}
                    </td>
                    <td className="seller-products__category">{etiquetaCategoria(s.categoria)}</td>
                    <td className="seller-products__price">{formatoPrecio(s.precio)} MXN</td>
                    <td>
                      <StockEditor key={`${p.id}-${p.stock}`} set={p} onGuardado={reflejar} />
                    </td>
                    <td>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={s.activo}
                        aria-label={`Publicar ${s.nombre}`}
                        className={`seller-products__switch${s.activo ? ' seller-products__switch--on' : ''}`}
                        disabled={cambiandoEstado.includes(p.id)}
                        onClick={() => void cambiarActivo(p, !s.activo)}
                      >
                        <span className="seller-products__switch-pista" aria-hidden="true">
                          <span className="seller-products__switch-bola" />
                        </span>
                        {s.activo ? 'Activo' : 'Inactivo'}
                      </button>
                    </td>
                    <td className="seller-products__actions-col">
                      <div className="seller-products__actions">
                        <button type="button" aria-label={`Editar ${s.nombre}`} onClick={() => setEditando(p)}>
                          <Pencil size={20} />
                        </button>
                        <button type="button" aria-label={`Eliminar ${s.nombre}`} onClick={() => setEliminando(p)}>
                          <Trash2 size={20} />
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </div>

      {editando && (
        <SetFormDialog
          set={editando === 'nuevo' ? null : editando}
          onCerrar={() => setEditando(null)}
          onGuardado={(guardado) => {
            reflejar(guardado)
            toast.exito(editando === 'nuevo' ? `${guardado.name} se publicó.` : `${guardado.name} se actualizó.`)
            setEditando(null)
          }}
        />
      )}

      {eliminando && (
        <EliminarSetDialog
          set={eliminando}
          onCerrar={() => setEliminando(null)}
          onEliminado={() => {
            actualizar((lista) => lista.filter((s) => s.id !== eliminando.id))
            void refrescarCatalogo()
            toast.exito(`${eliminando.name} se eliminó.`)
            setEliminando(null)
          }}
        />
      )}
    </div>
  )
}
