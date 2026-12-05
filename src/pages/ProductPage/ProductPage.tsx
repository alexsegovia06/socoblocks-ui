import { useEffect } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router'
import { useAuth } from '../../auth/AuthContext.tsx'
import { CATEGORIAS } from '../../data/sets.ts'
import { useCatalogo } from '../../catalogo/useCatalogo.ts'
import { resumenResenas } from '../../resenas/resenasApi.ts'
import { useResenas } from '../../resenas/useResenas.ts'
import { useColection } from '../../colection/useColection.ts'
import ErrorCarga from '../../components/ErrorCarga/ErrorCarga.tsx'
import { useYaLoTengo } from '../../listas/useYaLoTengo.ts'
import { useAgregarAlCarrito } from '../../carrito/useAgregarAlCarrito.ts'
import { useToast } from '../../toast/ToastContext.tsx'
import { useWishlist } from '../../wishlist/useWishlist.ts'
import ProductGallery from './components/ProductGallery/ProductGallery.tsx'
import ProductInfo from './components/ProductInfo/ProductInfo.tsx'
import ProductReviews from './components/ProductReviews/ProductReviews.tsx'
import RelatedSets from './components/RelatedSets/RelatedSets.tsx'
import './ProductPage.css'

export default function ProductPage() {
  const { id } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const wishlist = useWishlist()
  const coleccion = useColection()
  const yaLoTengo = useYaLoTengo()
  const { sets, cargando, error } = useCatalogo()
  // Reseñas reales del backend (hook antes de los returns tempranos)
  const datosResenas = useResenas(Number(id))
  const agregarAlCarrito = useAgregarAlCarrito()
  const toast = useToast()

  // Al pasar de un set a otro (p. ej. desde "También te puede gustar") se vuelve al inicio de la página.
  // El scroll lo lleva el contenedor del Layout, no la ventana.
  useEffect(() => {
    document.querySelector('.layout__content')?.scrollTo({ top: 0 })
  }, [id])

  // Mismos datos que el catálogo: el set se busca por su id del backend
  const set = sets.find((s) => s.id === Number(id))

  // Mientras llega el catálogo, o si falló, no sabemos si el set existe: no redirigimos todavía
  if (!set) {
    if (cargando) return <main className="producto"><p className="muted">Cargando set…</p></main>
    if (error) return <main className="producto"><p className="error">{error}</p></main>
    return <Navigate to="/" replace />
  }

  const categoria = CATEGORIAS.find((c) => c.id === set.categoria)
  const resumen = resumenResenas(datosResenas.resenas)
  const setId = set.id
  const nombre = set.nombre

  function agregar(cantidad: number) {
    if (set) agregarAlCarrito(set, cantidad)
  }

  async function alternarFavorito() {
    if (!user) {
      navigate('/login')
      return
    }
    const fallo = (err: Error) => toast.error(err.message)
    try {
      if (wishlist.has(setId)) {
        await wishlist.quitar(setId)
        toast.info(`${nombre} se quitó de tu wishlist.`, {
          accion: { texto: 'Deshacer', onClick: () => void wishlist.agregar(setId).catch(fallo) },
        })
      } else {
        await wishlist.agregar(setId)
        toast.exito(`${nombre} se guardó en tu wishlist.`)
      }
    } catch (err) {
      fallo(err as Error)
    }
  }

  function marcarComoTengo() {
    if (!user) {
      navigate('/login')
      return
    }
    if (set) void yaLoTengo(set)
  }

  // Vendedores y admins no tienen wishlist ni colección: para ellos los botones no se muestran
  const puedeGuardar = !user || user.role === 'COLECCIONISTA'
  const enColeccion = coleccion.has(set.id)
  const errorListas = wishlist.error ?? coleccion.error

  return (
    <main className="producto">
      <nav className="producto__migas" aria-label="Ruta de navegación">
        <Link to="/">Catálogo</Link>
        <span>/</span>
        <span>{categoria?.etiqueta}</span>
        <span>/</span>
        <span className="producto__migas-actual" aria-current="page">{set.nombre}</span>
      </nav>

      <section className="producto__card">
        <ProductGallery key={`galeria-${set.id}`} set={set} />
        <ProductInfo
          key={`info-${set.id}`}
          set={set}
          promedio={resumen.promedio}
          cantidadResenas={resumen.cantidad}
          categoria={categoria?.etiqueta}
          onAgregar={agregar}
          favorito={wishlist.has(set.id)}
          // Un set que ya tienes no se guarda como deseo, por eso se oculta el corazón
          onToggleFavorito={puedeGuardar && (!enColeccion || wishlist.has(set.id)) ? alternarFavorito : undefined}
          favoritoOcupado={wishlist.cargando || !!wishlist.error || wishlist.pendiente(set.id)}
          enColeccion={enColeccion}
          onMarcarTengo={puedeGuardar ? marcarComoTengo : undefined}
          coleccionOcupada={coleccion.cargando || !!coleccion.error || coleccion.pendiente(set.id)}
        />
      </section>

      {errorListas && (
        <ErrorCarga
          mensaje={errorListas}
          onReintentar={() => {
            wishlist.recargar()
            coleccion.recargar()
          }}
        />
      )}

      <ProductReviews nombreSet={set.nombre} datos={datosResenas} />

      <RelatedSets set={set} catalogo={sets} onAgregar={(s) => agregarAlCarrito(s)} />
    </main>
  )
}
