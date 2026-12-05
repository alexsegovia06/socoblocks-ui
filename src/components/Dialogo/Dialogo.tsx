import { useEffect, useId, useRef, type ReactNode } from 'react'
import './Dialogo.css'

interface Props {
  titulo: string
  // Esc o "Cancelar". Mientras algo se está enviando, quien lo usa puede ignorarlo
  onCerrar: () => void
  children: ReactNode
}

// Ventana modal sobre el <dialog> nativo: atrapa el foco y se cierra con Esc
export default function Dialogo({ titulo, onCerrar, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()

  useEffect(() => {
    const dialogo = ref.current
    if (dialogo && !dialogo.open) dialogo.showModal()
    return () => dialogo?.close()
  }, [])

  return (
    <dialog
      ref={ref}
      className="dialogo"
      aria-labelledby={id}
      onCancel={(e) => {
        e.preventDefault()
        onCerrar()
      }}
    >
      <h2 id={id}>{titulo}</h2>
      {children}
    </dialog>
  )
}
