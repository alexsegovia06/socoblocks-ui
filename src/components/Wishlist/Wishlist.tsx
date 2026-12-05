import { Heart, PackageCheck, X } from 'lucide-react'
import ErrorCarga from '../ErrorCarga/ErrorCarga.tsx'
import StockTag from '../StockTag/StockTag.tsx'
import ProfileSection, { FilaSet } from '../ProfileSection/ProfileSection.tsx'
import type { SetColeccionable } from '../../data/sets.ts'
import { useColection } from '../../colection/useColection.ts'
import { useYaLoTengo } from '../../listas/useYaLoTengo.ts'
import { useWishlist } from '../../wishlist/useWishlist.ts'
import { useToast } from '../../toast/ToastContext.tsx'

export default function Wishlist() {
  const wishlist = useWishlist()
  const coleccion = useColection()
  const yaLoTengo = useYaLoTengo()
  const toast = useToast()
  const { sets, cargando, error, recargar } = wishlist

  async function quitar(set: SetColeccionable) {
    const fallo = (err: Error) => toast.error(err.message)
    try {
      await wishlist.quitar(set.id)
      toast.info(`${set.nombre} se quitó de tu wishlist.`, {
        accion: { texto: 'Deshacer', onClick: () => void wishlist.agregar(set.id).catch(fallo) },
      })
    } catch (err) {
      fallo(err as Error)
    }
  }

  return (
    <ProfileSection
      id="wishlist-titulo"
      titulo="Mi wishlist"
      icono={<Heart size={18} />}
      contador={cargando ? '…' : `${sets.length} ${sets.length === 1 ? 'set' : 'sets'}`}
    >
      {cargando ? (
        <p className="muted">Cargando tu wishlist…</p>
      ) : error ? (
        <ErrorCarga mensaje={error} onReintentar={recargar} />
      ) : sets.length === 0 ? (
        <div className="seccion-perfil__vacio">
          <p>Aún no has guardado ningún set.</p>
          <p>Toca el corazón en la página de un set para tenerlo aquí.</p>
        </div>
      ) : (
        <ul className="seccion-perfil__lista">
          {sets.map((set) => {
            const ocupado = wishlist.pendiente(set.id) || coleccion.pendiente(set.id)
            return (
              <FilaSet key={set.id} set={set}>
                <StockTag stock={set.stock} />
                <div className="fila-set__acciones">
                  <button
                    type="button"
                    className="fila-set__boton fila-set__boton--texto fila-set__boton--ok"
                    aria-label={`Ya tengo ${set.nombre}: pasarlo a mi colección`}
                    disabled={ocupado}
                    onClick={() => void yaLoTengo(set)}
                  >
                    <PackageCheck size={15} />
                    Ya lo tengo
                  </button>
                  <button
                    type="button"
                    className="fila-set__boton"
                    aria-label={`Quitar ${set.nombre} de mi wishlist`}
                    disabled={ocupado}
                    onClick={() => void quitar(set)}
                  >
                    <X size={16} />
                  </button>
                </div>
              </FilaSet>
            )
          })}
        </ul>
      )}
    </ProfileSection>
  )
}
