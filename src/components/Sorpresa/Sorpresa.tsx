import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'
import { Link } from 'react-router'
import { Gift, RotateCw, ShoppingBag, Sparkles, X } from 'lucide-react'
import { CATEGORIAS, formatoPrecio, type SetColeccionable } from '../../data/sets.ts'
import './Sorpresa.css'

// "Sorpréndeme": una caja misteriosa que tiembla, se abre con una explosión de bloques
// y revela un set al azar (solo publicados y con stock). Todo sale del catálogo que ya está cargado.

interface Props {
  // Sets publicados del catálogo; aquí se filtran los que tienen stock
  sets: SetColeccionable[]
  onAgregar: (set: SetColeccionable) => void
}

type Fase = 'cerrada' | 'abriendo' | 'revelada'

// Cuánto tiembla la caja antes de abrirse (con movimiento reducido es casi inmediato)
const DURACION_ABRIR = 1300
const DURACION_ABRIR_REDUCIDO = 150

const COLORES_BLOQUE = ['#d83a34', '#f5b301', '#2b6fd6', '#2f9a63', '#ffffff', '#f07c1b']

// Piezas que salen volando: cada una con su ángulo, distancia, giro y color
const PIEZAS = Array.from({ length: 16 }, (_, i) => {
  const angulo = (i / 16) * Math.PI * 2 + (i % 2 ? 0.2 : -0.2)
  const distancia = 110 + (i % 4) * 28
  return {
    x: Math.round(Math.cos(angulo) * distancia),
    y: Math.round(Math.sin(angulo) * distancia - 40),
    giro: (i % 2 ? 1 : -1) * (180 + i * 25),
    color: COLORES_BLOQUE[i % COLORES_BLOQUE.length],
    ancho: i % 3 === 0 ? 2 : 1, // algunos bloques son de 2 botones
  }
})

const prefiereMenosMovimiento = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

// Elige uno al azar sin repetir el anterior (si hay más de uno)
function elegir(candidatos: SetColeccionable[], anteriorId: number | null) {
  const opciones = candidatos.length > 1 ? candidatos.filter((s) => s.id !== anteriorId) : candidatos
  return opciones[Math.floor(Math.random() * opciones.length)] ?? null
}

export default function Sorpresa({ sets, onAgregar }: Props) {
  const candidatos = sets.filter((s) => s.stock > 0)
  const [abierto, setAbierto] = useState(false)
  const [fase, setFase] = useState<Fase>('cerrada')
  const [elegido, setElegido] = useState<SetColeccionable | null>(null)
  const [sinImagen, setSinImagen] = useState(false)
  const timerRef = useRef<number | undefined>(undefined)
  const cerrarRef = useRef<HTMLButtonElement>(null)
  const disparadorRef = useRef<HTMLButtonElement>(null)

  const cerrar = useCallback(() => {
    window.clearTimeout(timerRef.current)
    setAbierto(false)
    setFase('cerrada')
  }, [])

  // Abre la caja: tiembla, explota y muestra el set
  const destapar = useCallback(() => {
    const set = elegir(candidatos, elegido?.id ?? null)
    if (!set) return
    window.clearTimeout(timerRef.current)
    setElegido(set)
    setSinImagen(false)
    setFase('abriendo')
    timerRef.current = window.setTimeout(
      () => setFase('revelada'),
      prefiereMenosMovimiento() ? DURACION_ABRIR_REDUCIDO : DURACION_ABRIR,
    )
  }, [candidatos, elegido])

  // Al abrir el modal: foco en "cerrar", Esc cierra y la página de atrás no se desplaza
  useEffect(() => {
    if (!abierto) return
    const disparador = disparadorRef.current
    cerrarRef.current?.focus()
    const alTeclear = (e: KeyboardEvent) => {
      if (e.key === 'Escape') cerrar()
    }
    document.addEventListener('keydown', alTeclear)
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', alTeclear)
      document.body.style.overflow = overflow
      disparador?.focus()
    }
  }, [abierto, cerrar])

  useEffect(() => () => window.clearTimeout(timerRef.current), [])

  const categoria = elegido ? CATEGORIAS.find((c) => c.id === elegido.categoria) : undefined
  const sinSets = candidatos.length === 0

  return (
    <>
      <section className="sorpresa-franja" aria-labelledby="sorpresa-titulo">
        <div className="sorpresa-franja__mini" aria-hidden="true">
          <span>?</span>
        </div>
        <div className="sorpresa-franja__texto">
          <h2 id="sorpresa-titulo">¿No sabes cuál armar?</h2>
          <p>Abre la caja misteriosa y deja que el destino elija tu próximo momento viral.</p>
        </div>
        <button
          ref={disparadorRef}
          type="button"
          className="sorpresa-franja__boton"
          disabled={sinSets}
          title={sinSets ? 'No hay sets con stock por ahora' : undefined}
          onClick={() => {
            setFase('cerrada')
            setAbierto(true)
          }}
        >
          <Sparkles size={18} />
          Sorpréndeme
        </button>
      </section>

      {abierto && (
        <div className="sorpresa" role="presentation">
          <div className="sorpresa__fondo" onClick={cerrar} />
          <div className="sorpresa__panel" role="dialog" aria-modal="true" aria-labelledby="sorpresa-dialogo">
            <button ref={cerrarRef} type="button" className="sorpresa__cerrar" aria-label="Cerrar" onClick={cerrar}>
              <X size={20} />
            </button>

            {fase !== 'revelada' ? (
              <div className="sorpresa__escena">
                <h2 id="sorpresa-dialogo" className="sorpresa__titulo">
                  {fase === 'cerrada' ? 'Tu caja misteriosa' : '¡Ahí viene!'}
                </h2>
                <p className="sorpresa__sub">
                  {fase === 'cerrada'
                    ? `Hay ${candidatos.length} ${candidatos.length === 1 ? 'set esperando' : 'sets esperando'} adentro.`
                    : 'Armando tu sorpresa…'}
                </p>

                <button
                  type="button"
                  className={`sorpresa-caja${fase === 'abriendo' ? ' sorpresa-caja--abriendo' : ''}`}
                  onClick={destapar}
                  disabled={fase === 'abriendo'}
                  aria-label="Abrir la caja misteriosa"
                >
                  <span className="sorpresa-caja__tapa" aria-hidden="true">
                    <i />
                    <i />
                    <i />
                  </span>
                  <span className="sorpresa-caja__cuerpo" aria-hidden="true">
                    <span className="sorpresa-caja__lazo" />
                    <span className="sorpresa-caja__signo">?</span>
                  </span>
                  {fase === 'abriendo' && (
                    <span className="sorpresa-caja__piezas" aria-hidden="true">
                      {PIEZAS.map((p, i) => (
                        <span
                          key={i}
                          className="sorpresa-pieza"
                          style={
                            {
                              '--x': `${p.x}px`,
                              '--y': `${p.y}px`,
                              '--giro': `${p.giro}deg`,
                              '--color': p.color,
                              '--ancho': p.ancho,
                            } as CSSProperties
                          }
                        />
                      ))}
                    </span>
                  )}
                </button>

                {fase === 'cerrada' && (
                  <button type="button" className="sorpresa__accion sorpresa__accion--principal" onClick={destapar}>
                    <Gift size={18} />
                    Abrir la caja
                  </button>
                )}
              </div>
            ) : (
              elegido && (
                <div className="sorpresa__revelado" aria-live="polite">
                  <span className="sorpresa__etiqueta">
                    <Sparkles size={14} />
                    Te tocó
                  </span>
                  <div className="sorpresa__media">
                    {elegido.imagen && !sinImagen ? (
                      <img src={elegido.imagen} alt={elegido.nombre} onError={() => setSinImagen(true)} />
                    ) : (
                      <span className="sorpresa__visual" aria-hidden="true">
                        {elegido.visual[0]}
                      </span>
                    )}
                  </div>
                  {categoria && <span className="sorpresa__categoria">{categoria.etiqueta}</span>}
                  <h2 id="sorpresa-dialogo" className="sorpresa__nombre">
                    {elegido.nombre}
                  </h2>
                  <p className="sorpresa__datos">
                    <strong>{formatoPrecio(elegido.precio)} MXN</strong>
                    <span>·</span>
                    {elegido.piezas} piezas
                    <span>·</span>
                    {elegido.stock <= 5 ? `¡Solo quedan ${elegido.stock}!` : `${elegido.stock} disponibles`}
                  </p>

                  <div className="sorpresa__acciones">
                    <button
                      type="button"
                      className="sorpresa__accion sorpresa__accion--principal"
                      onClick={() => {
                        onAgregar(elegido)
                        cerrar()
                      }}
                    >
                      <ShoppingBag size={18} />
                      Agregar al carrito
                    </button>
                    <Link to={`/products/${elegido.id}`} className="sorpresa__accion" onClick={cerrar}>
                      Ver el set
                    </Link>
                  </div>
                  {candidatos.length > 1 && (
                    <button type="button" className="sorpresa__otra" onClick={destapar}>
                      <RotateCw size={16} />
                      Abrir otra caja
                    </button>
                  )}
                </div>
              )
            )}
          </div>
        </div>
      )}
    </>
  )
}
