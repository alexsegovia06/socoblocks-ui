import NoDisponible from '../../../components/NoDisponible/NoDisponible.tsx'
import '../admin.css'

export default function AdminUsers() {
  return (
    <div className="admin-page">
      <header className="admin-page__header">
        <h1>Usuarios</h1>
        <p>Cuentas de la tienda y sus roles</p>
      </header>

      <NoDisponible motivo="El servidor aún no permite listar usuarios ni cambiar sus roles." />
    </div>
  )
}
