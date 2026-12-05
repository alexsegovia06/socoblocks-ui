import { ClipboardCheck, DollarSign, MessageSquareWarning, Users } from "lucide-react";
import { useCatalogo } from "../../../catalogo/useCatalogo.ts";
import ActionCard from "../../../components/ActionCard/ActionCard.tsx";
import ErrorCarga from "../../../components/ErrorCarga/ErrorCarga.tsx";
import NoDisponible from "../../../components/NoDisponible/NoDisponible.tsx";
import StatCard from "../../../components/StatCard/StatCard.tsx";
import StockAlert from "../../../components/StockAlert/StockAlert.tsx";
import "./AdminDashboard.css";

const SIN_DATOS = { value: "—", unit: "", footer: "No disponible todavía" };

export default function AdminDashboard() {
  const { sets, error, recargar } = useCatalogo();
  // El admin no tiene endpoint de inventario: se revisa el catálogo publicado
  const pocoStock = sets.filter((s) => s.stock <= 5);

  return (
    <div className="admin-dashboard">
      <header className="admin-dashboard__header">
        <h1>Panel de Administración</h1>
        <p>Vista general de la tienda: usuarios, ventas y lo que espera tu revisión</p>
      </header>

      <section className="admin-dashboard__stats">
        <StatCard label="Usuarios" {...SIN_DATOS} tone="slate" icon={<Users size={28} />} />
        <StatCard label="Ventas totales" {...SIN_DATOS} tone="green" icon={<DollarSign size={30} />} />
        <StatCard label="Sets por aprobar" {...SIN_DATOS} tone="amber" icon={<ClipboardCheck size={28} />} />
      </section>

      {error && sets.length === 0 ? (
        <ErrorCarga mensaje={error} onReintentar={recargar} />
      ) : (
        <StockAlert sets={pocoStock} />
      )}

      <section className="admin-dashboard__actions">
        {/* Sin `to`: las tarjetas de funciones sin endpoint no llevan a ningún lado */}
        <ActionCard
          title="Usuarios y roles"
          description="No disponible todavía."
          tone="slate"
          icon={<Users size={28} />}
        />
        <ActionCard
          title="Aprobación de sets"
          description="No disponible todavía."
          tone="red"
          icon={<ClipboardCheck size={28} />}
        />
        <ActionCard
          title="Moderación de reseñas"
          description="Oculta las reseñas que no respeten las reglas de la comunidad."
          tone="slate"
          icon={<MessageSquareWarning size={28} />}
          to="/admin/reviews"
        />
      </section>

      <section aria-labelledby="admin-pedidos-titulo">
        <h2 id="admin-pedidos-titulo" className="admin-dashboard__subtitulo">
          Pedidos recientes
        </h2>
        <NoDisponible motivo="El servidor aún no permite consultar los pedidos de toda la tienda." />
      </section>
    </div>
  );
}
