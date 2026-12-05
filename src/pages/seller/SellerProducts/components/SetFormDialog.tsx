import { useRef, useState, type FormEvent } from 'react'
import { ApiError } from '../../../../api.ts'
import { useAuth } from '../../../../auth/AuthContext.tsx'
import Dialogo from '../../../../components/Dialogo/Dialogo.tsx'
import { CATEGORIA_A_API, type SetApi } from '../../../../data/mapSet.ts'
import { CATEGORIAS } from '../../../../data/sets.ts'
import {
  FORM_VACIO,
  RUTA_SETS_VENDEDOR,
  aForm,
  aRequest,
  validarSet,
  type ErroresSet,
  type SetForm,
} from '../../../../vendedor/vendedorApi.ts'

interface Props {
  // null = set nuevo
  set: SetApi | null
  onGuardado: (set: SetApi) => void
  onCerrar: () => void
}

export default function SetFormDialog({ set, onGuardado, onCerrar }: Props) {
  const { authFetch } = useAuth()
  const [form, setForm] = useState<SetForm>(() => (set ? aForm(set) : FORM_VACIO))
  const [errores, setErrores] = useState<ErroresSet>({})
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)
  const enviandoRef = useRef(false)

  async function guardar(e: FormEvent) {
    e.preventDefault()
    if (enviandoRef.current) return
    const problemas = validarSet(form)
    setErrores(problemas)
    setError('')
    if (Object.keys(problemas).length > 0) return

    enviandoRef.current = true
    setEnviando(true)
    try {
      const guardado = await authFetch<SetApi>(set ? `${RUTA_SETS_VENDEDOR}/${set.id}` : RUTA_SETS_VENDEDOR, {
        method: set ? 'PUT' : 'POST',
        body: aRequest(form),
      })
      onGuardado(guardado)
    } catch (err) {
      // Errores por campo del backend: se pintan junto a su input
      if (err instanceof ApiError) setErrores(err.errors)
      setError((err as Error).message)
    } finally {
      enviandoRef.current = false
      setEnviando(false)
    }
  }

  // Lo común a todos los campos
  const campo = (nombre: keyof SetForm) => ({
    name: nombre,
    value: form[nombre],
    'aria-invalid': errores[nombre] ? true : undefined,
    onChange: (e: { target: { value: string } }) => setForm((f) => ({ ...f, [nombre]: e.target.value })),
  })
  const aviso = (nombre: keyof SetForm) =>
    errores[nombre] && <small className="set-form__error">{errores[nombre]}</small>

  return (
    <Dialogo titulo={set ? 'Editar set' : 'Nuevo set'} onCerrar={() => !enviando && onCerrar()}>
      <form className="set-form" onSubmit={guardar} noValidate>
        <label className="set-form__ancho">
          Nombre
          <input {...campo('name')} maxLength={255} />
          {aviso('name')}
        </label>
        <label className="set-form__ancho">
          Descripción
          <textarea {...campo('description')} rows={4} maxLength={2000} />
          {aviso('description')}
        </label>
        <label>
          Precio (MXN)
          <input {...campo('price')} inputMode="decimal" />
          {aviso('price')}
        </label>
        <label>
          Número de piezas
          <input {...campo('pieceCount')} inputMode="numeric" />
          {aviso('pieceCount')}
        </label>
        <label>
          Categoría
          <select {...campo('category')}>
            <option value="">Elige una…</option>
            {CATEGORIAS.map((c) => (
              <option key={c.id} value={CATEGORIA_A_API[c.id]}>
                {c.nombre}
              </option>
            ))}
          </select>
          {aviso('category')}
        </label>
        <label>
          Stock
          <input {...campo('stock')} inputMode="numeric" />
          {aviso('stock')}
        </label>
        <label className="set-form__ancho">
          URL de la imagen
          <input {...campo('imageUrl')} type="url" maxLength={255} />
          {aviso('imageUrl')}
        </label>

        {error && (
          <p className="error set-form__ancho" role="alert">
            {error}
          </p>
        )}

        <div className="dialogo__acciones set-form__ancho">
          <button type="button" className="dialogo__cancelar" disabled={enviando} onClick={onCerrar}>
            Cancelar
          </button>
          <button type="submit" disabled={enviando}>
            {enviando ? 'Guardando…' : set ? 'Guardar cambios' : 'Crear set'}
          </button>
        </div>
      </form>
    </Dialogo>
  )
}
