import { Clock, DollarSign, Package, Truck } from "lucide-react";
import ErrorCarga from "../../../components/ErrorCarga/ErrorCarga.tsx";
import StatCard from "../../../components/StatCard/StatCard.tsx";
import StockAlert from "../../../components/StockAlert/StockAlert.tsx";
import ActionCard from "../../../components/ActionCard/ActionCard.tsx";
import { toSet, type SetApi } from "../../../data/mapSet.ts";
import { useRecurso } from "../../../datos/useRecurso.ts";
import { RUTA_SETS_VENDEDOR } from "../../../vendedor/vendedorApi.ts";
import { RUTA_ORDENES_VENDEDOR, type Orden } from "../../../pedidos/pedidosApi.ts";
import "./SellerDashboard.css";

// Los ingresos todavía no tienen endpoint
const SIN_DATOS = { value: "—", unit: "", footer: "No disponible todavía" };

export default function SellerDashboard() {
  const mios = useRecurso<SetApi[]>(RUTA_SETS_VENDEDOR);
  const bajos = useRecurso<SetApi[]>(`${RUTA_SETS_VENDEDOR}/bajo-inventario`);

  const ordenes = useRecurso<Orden[]>(RUTA_ORDENES_VENDEDOR);
  const pendientes = (ordenes.datos ?? []).filter((o) => o.status === "PENDIENTE").length;
  const sets = mios.datos ?? [];
  const activos = sets.filter((s) => s.active).length;
  const ocultos = sets.length - activos;
  const error = mios.error ?? bajos.error;

  function pieActivos() {
    if (mios.cargando) return "Cargando…";
    if (mios.error) return "No se pudo cargar";
    if (sets.length === 0) return "Todavía no tienes sets";
    return ocultos > 0 ? `${ocultos} ocultos del catálogo` : "Todos publicados";
  }

  function pieOrdenes() {
    if (ordenes.cargando) return "Cargando…";
    if (ordenes.noExiste) return "No disponible todavía";
    if (ordenes.error) return "No se pudieron cargar";
    return `${ordenes.datos?.length ?? 0} órdenes en total`;
  }

  return (
    <div className="seller-dashboard">
      <header className="seller-dashboard__header">
        <h1>Panel de Control del Vendedor</h1>
        <p>Monitoreo de ingresos, inventario y rendimiento de tus MOCs</p>
      </header>

      <section className="seller-dashboard__stats">
        <StatCard label="Ingresos del mes" {...SIN_DATOS} tone="green" icon={<DollarSign size={30} />} />
        <StatCard
          label="Sets activos"
          value={mios.cargando ? "…" : mios.error ? "—" : String(activos)}
          unit={activos === 1 ? "diseño" : "diseños"}
          tone="slate"
          icon={<Package size={28} />}
          footer={pieActivos()}
        />
        <StatCard
          label="Órdenes pendientes"
          value={ordenes.cargando ? "…" : ordenes.error ? "—" : String(pendientes)}
          unit={ordenes.datos ? "por atender" : ""}
          tone="amber"
          icon={<Clock size={28} />}
          footer={pieOrdenes()}
        />
      </section>

      {ordenes.error && !ordenes.noExiste && (
        <ErrorCarga mensaje={ordenes.error} onReintentar={ordenes.reintentar} />
      )}

      {error ? (
        <ErrorCarga
          mensaje={error}
          onReintentar={() => {
            mios.reintentar();
            bajos.reintentar();
          }}
        />
      ) : (
        <StockAlert sets={(bajos.datos ?? []).map(toSet)} to="/seller/products?stock=bajo" />
      )}

      <section className="seller-dashboard__actions">
        <ActionCard
          title="Gestión de Catálogo"
          description="Busca tus sets, revisa su stock y publícalos u ocúltalos de la tienda."
          tone="red"
          icon={<Package size={28} />}
          to="/seller/products"
        />
        <ActionCard
          title="Órdenes Recibidas"
          description="Consulta las compras que incluyen tus sets."
          tone="slate"
          icon={<Truck size={28} />}
          to="/seller/orders"
        />
      </section>
    </div>
  );
}
