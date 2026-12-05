import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { MessageSquareOff, Star, Trash2 } from 'lucide-react'
import { ApiError } from '../../../../api.ts'
import { useAuth } from '../../../../auth/AuthContext.tsx'
import { MAX_COMENTARIO, resumenResenas, validarResena } from '../../../../resenas/resenasApi.ts'
import type { useResenas } from '../../../../resenas/useResenas.ts'
import { useToast } from '../../../../toast/ToastContext.tsx'
import './ProductReviews.css'

interface Props {
  nombreSet: string
  datos: ReturnType<typeof useResenas>
}

const iniciales = (nombre: string) =>
  nombre
    .split(/[\s@.]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((parte) => parte[0])
    .join('')
    .toUpperCase()

function Estrellas({ valor, tamano = 22 }: { valor: number; tamano?: number }) {
  return (
    <span className="product-reviews__estrellas" role="img" aria-label={`Calificación ${valor} de 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} size={tamano} className={n <= valor ? 'product-reviews__estrella--llena' : undefined} />
      ))}
    </span>
  )
}

export default function ProductReviews({ nombreSet, datos }: Props) {
  const { user } = useAuth()
  const toast = useToast()
  const { resenas, cargando, error, reintentar, crear, eliminar, yaReseno } = datos
  const { cantidad, promedio } = resumenResenas(resenas)

  const [rating, setRating] = useState(0)
  const [comentario, setComentario] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [erroresCampo, setErroresCampo] = useState<Record<string, string>>({})
  const [errorForm, setErrorForm] = useState('')
  // Un 409 "no comprado" solo muestra su mensaje en el formulario; el duplicado lo oculta (lo cubre yaReseno)
  const [confirmando, setConfirmando] = useState<number | null>(null)
  const [eliminando, setEliminando] = useState<number | null>(null)

  const erroresLocales = validarResena(rating, comentario)
  const invalido = Object.keys(erroresLocales).length > 0

  async function enviar(e: FormEvent) {
    e.preventDefault()
    if (invalido || enviando) return
    setEnviando(true)
    setErroresCampo({})
    setErrorForm('')
    try {
      await crear({ rating, comentario: comentario.trim() })
      setRating(0)
      setComentario('')
      toast.exito('¡Gracias! Tu reseña ya está publicada.')
    } catch (err) {
      if (err instanceof ApiError && err.status === 400 && Object.keys(err.errors).length > 0) {
        setErroresCampo(err.errors)
      } else if (err instanceof ApiError && err.status === 401) {
        setErrorForm('Tu sesión expiró. Inicia sesión de nuevo para dejar tu reseña.')
      } else {
        setErrorForm((err as Error).message)
      }
    } finally {
      setEnviando(false)
    }
  }

  async function borrar(id: number) {
    setEliminando(id)
    try {
      await eliminar(id)
      setConfirmando(null)
      toast.exito('Tu reseña se eliminó.')
    } catch (err) {
      setConfirmando(null)
      if (err instanceof ApiError && err.status === 401) toast.error('Tu sesión expiró. Inicia sesión de nuevo.')
      else toast.error((err as Error).message)
    } finally {
      setEliminando(null)
    }
  }

  return (
    <section className="product-reviews" aria-labelledby="resenas-titulo">
      <header className="product-reviews__header">
        <div>
          <h2 id="resenas-titulo">Reseñas de la Comunidad</h2>
          <p>Opiniones verificadas de coleccionistas</p>
        </div>

        {cantidad > 0 && (
          <div className="product-reviews__resumen">
            <strong>{promedio.toFixed(1)}</strong>
            <Estrellas valor={Math.round(promedio)} tamano={18} />
            <span>
              {cantidad} {cantidad === 1 ? 'reseña' : 'reseñas'}
            </span>
          </div>
        )}
      </header>

      {/* Formulario */}
      <div className="product-reviews__nueva">
        {!user ? (
          <p className="product-reviews__aviso">
            <Link to="/login">Inicia sesión</Link> para dejar tu reseña de {nombreSet}.
          </p>
        ) : yaReseno ? (
          <p className="product-reviews__aviso" role="status">
            Ya dejaste una reseña para este set. Si quieres cambiarla, elimínala y escribe otra.
          </p>
        ) : (
          <form onSubmit={enviar} noValidate>
            <h3>Escribe tu reseña</h3>

            <fieldset className="product-reviews__calificar" disabled={enviando}>
              <legend>Tu calificación</legend>
              <div className="product-reviews__opciones">
                {[1, 2, 3, 4, 5].map((n) => (
                  <label key={n} className={n <= rating ? 'product-reviews__opcion--llena' : undefined}>
                    <input
                      type="radio"
                      name="rating"
                      value={n}
                      checked={rating === n}
                      onChange={() => setRating(n)}
                      aria-label={`${n} ${n === 1 ? 'estrella' : 'estrellas'}`}
                    />
                    <Star size={30} aria-hidden="true" />
                  </label>
                ))}
              </div>
              {erroresCampo.rating && <p className="product-reviews__campo-error">{erroresCampo.rating}</p>}
            </fieldset>

            <div className="product-reviews__campo">
              <label htmlFor="resena-comentario">Comentario</label>
              <textarea
                id="resena-comentario"
                value={comentario}
                onChange={(e) => setComentario(e.target.value)}
                rows={4}
                maxLength={MAX_COMENTARIO}
                disabled={enviando}
                placeholder="Cuéntanos qué te pareció el set"
                aria-invalid={!!erroresCampo.comentario}
                aria-describedby="resena-contador"
              />
              <small id="resena-contador">
                {comentario.length}/{MAX_COMENTARIO}
              </small>
              {erroresCampo.comentario && <p className="product-reviews__campo-error">{erroresCampo.comentario}</p>}
            </div>

            {erroresCampo.setId && <p className="product-reviews__campo-error">{erroresCampo.setId}</p>}
            {errorForm && (
              <p className="error" role="alert">
                {errorForm}
              </p>
            )}

            <button type="submit" className="product-reviews__enviar" disabled={invalido || enviando}>
              {enviando ? 'Publicando…' : 'Publicar reseña'}
            </button>
          </form>
        )}
      </div>

      {/* Lista */}
      <div className="product-reviews__lista-caja">
        {cargando ? (
          <p className="muted" role="status">
            Cargando reseñas…
          </p>
        ) : error ? (
          <p className="error" role="alert">
            {error}{' '}
            <button type="button" className="product-reviews__reintentar" onClick={reintentar}>
              Reintentar
            </button>
          </p>
        ) : resenas.length === 0 ? (
          <div className="product-reviews__vacio">
            <MessageSquareOff size={28} aria-hidden="true" />
            <strong>Aún no hay reseñas</strong>
          </div>
        ) : (
          <ul className="product-reviews__lista">
            {resenas.map((r) => {
              return (
                <li key={r.id} className="product-reviews__item">
                  <div className="product-reviews__autor">
                    <span className="product-reviews__avatar" aria-hidden="true">
                      {iniciales(r.autor)}
                    </span>
                    <div>
                      <strong>{r.autor}</strong>
                    </div>
                    <Estrellas valor={r.rating} />
                  </div>
                  <p className="product-reviews__comentario">"{r.comentario}"</p>

                  {r.mia &&
                    (confirmando === r.id ? (
                      <div className="product-reviews__confirmar" role="alertdialog" aria-label="Confirmar eliminación">
                        <span>¿Eliminar tu reseña?</span>
                        <button
                          type="button"
                          className="product-reviews__eliminar product-reviews__eliminar--si"
                          disabled={eliminando === r.id}
                          onClick={() => borrar(r.id)}
                        >
                          {eliminando === r.id ? 'Eliminando…' : 'Sí, eliminar'}
                        </button>
                        <button
                          type="button"
                          className="product-reviews__eliminar"
                          disabled={eliminando === r.id}
                          onClick={() => setConfirmando(null)}
                        >
                          Cancelar
                        </button>
                      </div>
                    ) : (
                      <button type="button" className="product-reviews__eliminar" onClick={() => setConfirmando(r.id)}>
                        <Trash2 size={16} aria-hidden="true" />
                        Eliminar mi reseña
                      </button>
                    ))}
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </section>
  )
}
