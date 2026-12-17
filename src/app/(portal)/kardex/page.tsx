import ProtectedView from "@/components/cotizador/ProtectedView";
import KardexManager from "@/components/cotizador/KardexManager";

export default function KardexPage() {
  return (
    <ProtectedView permiso="inventario.gestionar" modulo="Kardex & Movimientos">
      <KardexManager />
    </ProtectedView>
  );
}
