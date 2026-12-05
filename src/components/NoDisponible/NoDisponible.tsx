import { Clock } from 'lucide-react'
import './NoDisponible.css'

// Para las vistas que todavía no tienen endpoint en el backend: mejor decirlo que mostrar ceros
export default function NoDisponible({ motivo }: { motivo: string }) {
  return (
    <section className="no-disponible">
      <Clock size={32} aria-hidden="true" />
      <strong>No disponible todavía</strong>
      <p>{motivo}</p>
    </section>
  )
}
