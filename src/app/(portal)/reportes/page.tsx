import ProtectedView from "@/components/cotizador/ProtectedView";
import ReportesManager from "@/components/cotizador/ReportesManager";

export default function ReportesPage() {
  return (
    <ProtectedView permiso="finanzas.reportes" modulo="Reportes & Libros Fiscales">
      <ReportesManager />
    </ProtectedView>
  );
}
