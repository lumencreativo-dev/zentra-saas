import ProtectedView from "@/components/cotizador/ProtectedView";
import AlmacenesManager from "@/components/cotizador/AlmacenesManager";

export default function AlmacenesPage() {
  return (
    <ProtectedView permiso="inventario.gestionar" modulo="Multi-Almacén">
      <AlmacenesManager />
    </ProtectedView>
  );
}
