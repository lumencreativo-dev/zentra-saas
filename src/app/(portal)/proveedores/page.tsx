import ProtectedView from "@/components/cotizador/ProtectedView";
import ProveedoresManager from "@/components/cotizador/ProveedoresManager";

export default function ProveedoresPage() {
  return (
    <ProtectedView permiso="inventario.gestionar" modulo="Proveedores & Compras">
      <ProveedoresManager />
    </ProtectedView>
  );
}
