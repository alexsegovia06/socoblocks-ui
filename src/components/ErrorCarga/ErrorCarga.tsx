import { AlertTriangle, RotateCw } from 'lucide-react'
import './ErrorCarga.css'

interface Props {
  mensaje: string
  onReintentar: () => void
}

// Error al pedir datos al servidor, con su botón para volver a intentarlo
export default function ErrorCarga({ mensaje, onReintentar }: Props) {
  return (
    <div className="error-carga" role="alert">
      <AlertTriangle size={24} aria-hidden="true" />
      <p>{mensaje}</p>
      <button type="button" onClick={onReintentar}>
        <RotateCw size={15} />
        Reintentar
      </button>
    </div>
  )
}
