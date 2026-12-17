"use client";

import { useState, useEffect } from "react";
import {
  Truck,
  Plus,
  ShoppingCart,
  Search,
  Trash2,
  CheckCircle2,
  Building2,
  Phone,
  FileText,
  X,
} from "lucide-react";
import { supabase, isSupabaseConfigured } from "@/lib/supabase/client";
import { isDemoMode, DEMO_PROVEEDORES, DEMO_PRODUCTOS, DEMO_COMPRAS } from "@/lib/demoData";
import { useEmpresa } from "@/hooks/useEmpresa";
import { useUsuario } from "@/hooks/useUsuario";
import { normalizarTelefono, normalizarDocumentoFiscal } from "@/lib/formatters";

interface Proveedor {
  id: string;
  nombre: string;
  rif: string;
  telefono: string;
  email: string;
  direccion: string;
  categoria: string;
  dias_credito: number;
}

interface ProductoItem {
  id: string;
  nombre: string;
  codigo_sku?: string;
  stock?: number;
  stock_actual?: number;
  precio_costo?: number;
  costo_usd?: number;
}

interface CompraItem {
  producto_id: string;
  nombre: string;
  cantidad: number;
  costo_unitario_usd: number;
}

export default function ProveedoresManager() {
  const { empresa } = useEmpresa();
  const { usuario } = useUsuario();
  const [tab, setTab] = useState<"proveedores" | "compras" | "ordenes">("proveedores");
  const [ordenesCompra, setOrdenesCompra] = useState<Array<{
    id: string;
    numero_oc: string;
    proveedor_id: string;
    proveedor_nombre: string;
    fecha: string;
    total_usd: number;
    estado: "pendiente" | "recibida";
    items: CompraItem[];
  }>>(() => {
    if (typeof window !== "undefined") {
      try {
        const raw = localStorage.getItem("zentra_ordenes_compra");
        if (raw) return JSON.parse(raw);
      } catch {}
    }
    return [];
  });

  const [proveedores, setProveedores] = useState<Proveedor[]>([]);
  const [productos, setProductos] = useState<ProductoItem[]>([]);
  const [compras, setCompras] = useState<Array<{
    id: string;
    numero_factura: string;
    fecha_compra: string;
    condicion_pago: string;
    total_usd: number;
    proveedores?: { nombre: string } | null;
  }>>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  // Modal nuevo proveedor
  const [showProvModal, setShowProvModal] = useState(false);
  const [provForm, setProvForm] = useState({
    nombre: "",
    rif: "",
    telefono: "",
    email: "",
    direccion: "",
    categoria: "General",
    dias_credito: 0,
  });

  // Modal nueva compra
  const [showCompraModal, setShowCompraModal] = useState(false);
  const [compraForm, setCompraForm] = useState({
    proveedor_id: "",
    numero_factura: "",
    condicion_pago: "contado" as "contado" | "credito",
    fecha_vencimiento: "",
    notas: "",
  });
  const [compraItems, setCompraItems] = useState<CompraItem[]>([]);
  const [prodSelectId, setProdSelectId] = useState("");
  const [prodCant, setProdCant] = useState(1);
  const [prodCosto, setProdCosto] = useState(0);
  const [savingCompra, setSavingCompra] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const cargarDatos = async () => {
    if (isDemoMode()) {
      setProveedores(DEMO_PROVEEDORES);
      setProductos(DEMO_PRODUCTOS);
      setCompras(DEMO_COMPRAS);
      setLoading(false);
      return;
    }
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const [resProv, resProd, resComp] = await Promise.all([
      supabase.from("proveedores").select("*").order("nombre"),
      supabase.from("productos").select("*").order("nombre").limit(500),
      supabase.from("compras").select("*, proveedores(nombre)").order("created_at", { ascending: false }).limit(50),
    ]);
    if (resProv.data) setProveedores(resProv.data);
    if (resProd.data) setProductos(resProd.data);
    if (resComp.data) setCompras(resComp.data);
    setLoading(false);
  };

  useEffect(() => {
    cargarDatos();
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const handleCrearProveedor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSupabaseConfigured) return;

    const payload: Record<string, unknown> = {
      ...provForm,
      rif: provForm.rif.toUpperCase(),
    };
    if (empresa.id) payload.empresa_id = empresa.id;

    const { error } = await supabase.from("proveedores").insert([payload]);
    if (error) {
      alert(error.message);
      return;
    }
    setShowProvModal(false);
    setProvForm({ nombre: "", rif: "", telefono: "", email: "", direccion: "", categoria: "General", dias_credito: 0 });
    showToast("Proveedor registrado correctamente.");
    cargarDatos();
  };

  const agregarItemCompra = () => {
    const prod = productos.find((p) => p.id === prodSelectId);
    if (!prod || prodCant <= 0) return;

    setCompraItems((prev) => [
      ...prev,
      {
        producto_id: prod.id,
        nombre: prod.nombre,
        cantidad: prodCant,
        costo_unitario_usd: prodCosto || prod.precio_costo || prod.costo_usd || 0,
      },
    ]);
    setProdSelectId("");
    setProdCant(1);
    setProdCosto(0);
  };

  const totalCompra = compraItems.reduce((acc, it) => acc + it.cantidad * it.costo_unitario_usd, 0);

  const handleRegistrarCompra = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSupabaseConfigured || compraItems.length === 0) return;

    setSavingCompra(true);
    try {
      const empresaId = empresa.id || usuario?.empresa_id;
      const provObj = proveedores.find((p) => p.id === compraForm.proveedor_id);

      const compraPayload: Record<string, unknown> = {
        proveedor_id: compraForm.proveedor_id || null,
        numero_factura: compraForm.numero_factura.trim(),
        condicion_pago: compraForm.condicion_pago,
        fecha_vencimiento: compraForm.fecha_vencimiento || null,
        items: compraItems,
        subtotal_usd: totalCompra,
        iva_usd: 0,
        total_usd: totalCompra,
        notas: compraForm.notas,
        usuario_id: usuario?.id || null,
      };
      if (empresaId) compraPayload.empresa_id = empresaId;

      const { data: compraCreada, error: compErr } = await supabase
        .from("compras")
        .insert([compraPayload])
        .select("*")
        .single();

      if (compErr) throw compErr;

      // Sumar stock y registrar en Kardex por cada ítem
      for (const item of compraItems) {
        const prod = productos.find((p) => p.id === item.producto_id);
        const stockAnt = Number(prod?.stock ?? prod?.stock_actual ?? 0);
        const stockNuevo = stockAnt + item.cantidad;

        await supabase
          .from("productos")
          .update({
            stock: stockNuevo,
            precio_costo: item.costo_unitario_usd,
          })
          .eq("id", item.producto_id);

        const kardexRow: Record<string, unknown> = {
          producto_id: item.producto_id,
          tipo: "entrada_compra",
          cantidad: item.cantidad,
          stock_anterior: stockAnt,
          stock_nuevo: stockNuevo,
          costo_unitario_usd: item.costo_unitario_usd,
          referencia: `Compra #${compraForm.numero_factura}`,
          notas: provObj ? `Proveedor: ${provObj.nombre}` : "Compra directa",
          usuario_id: usuario?.id || null,
        };
        if (empresaId) kardexRow.empresa_id = empresaId;

        await supabase.from("kardex_movimientos").insert([kardexRow]);
      }

      // Si es a crédito, generar Cuenta por Pagar (CxP)
      if (compraForm.condicion_pago === "credito") {
        const cxpRow: Record<string, unknown> = {
          proveedor_id: compraForm.proveedor_id || null,
          proveedor_nombre: provObj?.nombre || "Proveedor General",
          compra_id: compraCreada?.id || null,
          concepto: `Factura Compra #${compraForm.numero_factura}`,
          monto_total_usd: totalCompra,
          monto_abonado_usd: 0,
          fecha_vencimiento: compraForm.fecha_vencimiento || null,
          estado: "pendiente",
        };
        if (empresaId) cxpRow.empresa_id = empresaId;
        await supabase.from("cuentas_por_pagar").insert([cxpRow]);
      }

      setShowCompraModal(false);
      setCompraItems([]);
      setCompraForm({
        proveedor_id: "",
        numero_factura: "",
        condicion_pago: "contado",
        fecha_vencimiento: "",
        notas: "",
      });
      showToast("Compra registrada: stock actualizado y movimiento guardado en Kardex.");
      cargarDatos();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Error al registrar compra.");
    } finally {
      setSavingCompra(false);
    }
  };

  const handleCrearOC = () => {
    if (compraItems.length === 0) return;
    const provObj = proveedores.find((p) => p.id === compraForm.proveedor_id);
    const tot = compraItems.reduce((s, it) => s + it.cantidad * it.costo_unitario_usd, 0);
    const nueva = {
      id: `oc-${Date.now()}`,
      numero_oc: `OC-${Date.now().toString().slice(-5)}`,
      proveedor_id: compraForm.proveedor_id,
      proveedor_nombre: provObj?.nombre || "Proveedor General",
      fecha: new Date().toISOString().slice(0, 10),
      total_usd: tot,
      estado: "pendiente" as const,
      items: compraItems,
    };
    const next = [nueva, ...ordenesCompra];
    setOrdenesCompra(next);
    try { localStorage.setItem("zentra_ordenes_compra", JSON.stringify(next)); } catch {}
    setShowCompraModal(false);
    setCompraItems([]);
    showToast(`Orden de Compra ${nueva.numero_oc} creada.`);
    setTab("ordenes");
  };

  const handleRecibirOC = async (ocId: string) => {
    const oc = ordenesCompra.find((o) => o.id === ocId);
    if (!oc || oc.estado === "recibida") return;
    if (!isDemoMode() && isSupabaseConfigured) {
      for (const it of oc.items) {
        const { data: prod } = await supabase
          .from("productos")
          .select("stock, precio_costo")
          .eq("id", it.producto_id)
          .maybeSingle();
        const stockAnt = Number(prod?.stock || 0);
        const costoAnt = Number(prod?.precio_costo || 0);
        const stockNuevo = stockAnt + it.cantidad;
        const cmp = stockNuevo > 0 ? ((stockAnt * costoAnt) + (it.cantidad * it.costo_unitario_usd)) / stockNuevo : it.costo_unitario_usd;
        await supabase
          .from("productos")
          .update({ stock: stockNuevo, precio_costo: Number(cmp.toFixed(2)) })
          .eq("id", it.producto_id);
        await supabase.from("kardex_movimientos").insert([{
          producto_id: it.producto_id,
          tipo: "entrada_compra",
          cantidad: it.cantidad,
          stock_anterior: stockAnt,
          stock_nuevo: stockNuevo,
          referencia: oc.numero_oc,
          notas: `Recepción OC ${oc.numero_oc} (CMP: $${cmp.toFixed(2)})`,
        }]);
      }
    }
    const nextOC = ordenesCompra.map((o) => (o.id === ocId ? { ...o, estado: "recibida" as const } : o));
    setOrdenesCompra(nextOC);
    try { localStorage.setItem("zentra_ordenes_compra", JSON.stringify(nextOC)); } catch {}
    setCompras((prev) => [
      {
        id: `comp-${Date.now()}`,
        numero_factura: oc.numero_oc,
        fecha_compra: new Date().toISOString().slice(0, 10),
        condicion_pago: "contado",
        total_usd: oc.total_usd,
        proveedores: { nombre: oc.proveedor_nombre },
      },
      ...prev,
    ]);
    showToast(`Mercancía de ${oc.numero_oc} recibida en almacén con Costo Promedio Ponderado actualizado.`);
  };

  const proveedoresFiltrados = proveedores.filter(
    (p) =>
      !search ||
      p.nombre.toLowerCase().includes(search.toLowerCase()) ||
      p.rif.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="max-w-7xl mx-auto p-4 sm:p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-[var(--ts-text-primary)] flex items-center gap-2">
            <Truck className="w-6 h-6 text-orange-500" />
            Proveedores & Compras
          </h1>
          <p className="text-xs text-[var(--ts-text-muted)] mt-1">
            Registra compras que suman stock automáticamente al inventario, alimentan el Kardex y generan CxP si son a crédito.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowProvModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--ts-border)] bg-[var(--ts-surface)] text-xs font-bold text-[var(--ts-text-primary)] hover:bg-[var(--ts-surface-2)] transition"
          >
            <Plus className="w-4 h-4" />
            Nuevo Proveedor
          </button>
          <button
            type="button"
            onClick={() => setShowCompraModal(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-xs font-bold text-white shadow transition"
          >
            <ShoppingCart className="w-4 h-4" />
            Registrar Compra
          </button>
        </div>
      </div>

      {toast && (
        <div className="rounded-xl bg-emerald-500/15 border border-emerald-500/30 px-4 py-2.5 text-xs font-semibold text-emerald-400 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          {toast}
        </div>
      )}

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-[var(--ts-border)] pb-2">
        <button
          type="button"
          onClick={() => setTab("proveedores")}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
            tab === "proveedores"
              ? "bg-blue-600 text-white"
              : "text-[var(--ts-text-muted)] hover:bg-[var(--ts-surface-2)]"
          }`}
        >
          Directorio de Proveedores ({proveedores.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("compras")}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
            tab === "compras"
              ? "bg-blue-600 text-white"
              : "text-[var(--ts-text-muted)] hover:bg-[var(--ts-surface-2)]"
          }`}
        >
          Historial de Compras ({compras.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("ordenes")}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
            tab === "ordenes"
              ? "bg-amber-600 text-white"
              : "text-[var(--ts-text-muted)] hover:bg-[var(--ts-surface-2)]"
          }`}
        >
          Órdenes de Compra ({ordenesCompra.filter((o) => o.estado === "pendiente").length})
        </button>
      </div>

      {tab === "ordenes" ? (
        <div className="rounded-2xl border border-[var(--ts-border)] bg-[var(--ts-surface)] overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[var(--ts-surface-2)] text-[var(--ts-text-muted)] uppercase text-[10px]">
              <tr>
                <th className="px-4 py-3">N° Orden</th>
                <th className="px-4 py-3">Proveedor</th>
                <th className="px-4 py-3">Fecha</th>
                <th className="px-4 py-3 text-right">Total Est.</th>
                <th className="px-4 py-3 text-center">Estado</th>
                <th className="px-4 py-3 text-right">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--ts-border)]">
              {ordenesCompra.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-[var(--ts-text-muted)]">
                    No hay órdenes de compra. Usa &quot;Registrar Compra&quot; y elige &quot;Guardar como Orden de Compra&quot;.
                  </td>
                </tr>
              ) : (
                ordenesCompra.map((oc) => (
                  <tr key={oc.id}>
                    <td className="px-4 py-3 font-mono font-bold text-amber-400">{oc.numero_oc}</td>
                    <td className="px-4 py-3 font-semibold">{oc.proveedor_nombre}</td>
                    <td className="px-4 py-3">{oc.fecha}</td>
                    <td className="px-4 py-3 text-right font-bold">${oc.total_usd.toFixed(2)}</td>
                    <td className="px-4 py-3 text-center">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${oc.estado === "recibida" ? "bg-emerald-500/15 text-emerald-400" : "bg-amber-500/15 text-amber-400"}`}>
                        {oc.estado}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {oc.estado === "pendiente" && (
                        <button
                          type="button"
                          onClick={() => handleRecibirOC(oc.id)}
                          className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold"
                        >
                          Recibir en Almacén (CMP)
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      ) : tab === "proveedores" ? (
        <div className="space-y-4">
          <div className="relative max-w-sm">
            <Search className="w-4 h-4 text-[var(--ts-text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar proveedor por nombre o RIF..."
              className="w-full h-10 pl-9 pr-3 rounded-xl bg-[var(--ts-surface)] border border-[var(--ts-border)] text-xs text-[var(--ts-text-primary)]"
            />
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {loading ? (
              <p className="text-xs text-[var(--ts-text-muted)]">Cargando proveedores...</p>
            ) : proveedoresFiltrados.length === 0 ? (
              <div className="col-span-full rounded-2xl border border-dashed border-[var(--ts-border)] p-8 text-center text-xs text-[var(--ts-text-muted)]">
                No hay proveedores registrados aún. Crea el primero con &ldquo;Nuevo Proveedor&rdquo;.
              </div>
            ) : (
              proveedoresFiltrados.map((p) => (
                <div
                  key={p.id}
                  className="rounded-2xl border border-[var(--ts-border)] bg-[var(--ts-surface)] p-4 space-y-2"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2">
                      <Building2 className="w-4 h-4 text-orange-500" />
                      <h3 className="text-sm font-bold text-[var(--ts-text-primary)]">{p.nombre}</h3>
                    </div>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-[var(--ts-surface-2)] text-[var(--ts-text-muted)]">
                      {p.categoria}
                    </span>
                  </div>
                  <p className="text-xs font-mono text-[var(--ts-text-muted)]">RIF: {p.rif || "—"}</p>
                  <p className="text-xs text-[var(--ts-text-muted)] flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5" /> {p.telefono || "Sin teléfono"}
                  </p>
                  <p className="text-[11px] text-blue-400 font-semibold">
                    Crédito: {p.dias_credito > 0 ? `${p.dias_credito} días` : "Contado"}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-[var(--ts-border)] bg-[var(--ts-surface)] overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-[var(--ts-surface-2)] text-[var(--ts-text-muted)] uppercase text-[10px]">
              <tr>
                <th className="px-4 py-3">Factura</th>
                <th className="px-4 py-3">Proveedor</th>
                <th className="px-4 py-3">Fecha</th>
                <th className="px-4 py-3">Condición</th>
                <th className="px-4 py-3 text-right">Total USD</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--ts-border)]">
              {compras.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-[var(--ts-text-muted)]">
                    Aún no hay facturas de compra registradas.
                  </td>
                </tr>
              ) : (
                compras.map((c) => (
                  <tr key={c.id} className="hover:bg-[var(--ts-surface-2)]/50">
                    <td className="px-4 py-3 font-mono font-bold text-[var(--ts-text-primary)]">
                      <FileText className="w-3.5 h-3.5 inline mr-1.5 text-blue-500" />
                      {c.numero_factura}
                    </td>
                    <td className="px-4 py-3 text-[var(--ts-text-primary)]">
                      {c.proveedores?.nombre || "Proveedor General"}
                    </td>
                    <td className="px-4 py-3 text-[var(--ts-text-muted)]">{c.fecha_compra}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          c.condicion_pago === "credito"
                            ? "bg-amber-500/15 text-amber-400"
                            : "bg-emerald-500/15 text-emerald-400"
                        }`}
                      >
                        {c.condicion_pago}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-[var(--ts-text-primary)]">
                      ${Number(c.total_usd).toFixed(2)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal Nuevo Proveedor */}
      {showProvModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleCrearProveedor}
            className="w-full max-w-md rounded-2xl border border-[var(--ts-border)] bg-[var(--ts-surface)] p-6 space-y-3"
          >
            <div className="flex items-center justify-between pb-2 border-b border-[var(--ts-border)]">
              <h2 className="text-sm font-bold text-[var(--ts-text-primary)]">Nuevo Proveedor</h2>
              <button type="button" onClick={() => setShowProvModal(false)}>
                <X className="w-4 h-4 text-[var(--ts-text-muted)]" />
              </button>
            </div>
            <input
              type="text"
              required
              placeholder="Razón Social / Nombre *"
              value={provForm.nombre}
              onChange={(e) => setProvForm({ ...provForm, nombre: e.target.value })}
              className="w-full h-10 px-3 rounded-xl bg-[var(--ts-surface-2)] border border-[var(--ts-border)] text-xs"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                placeholder="RIF (J-...)"
                value={provForm.rif}
                onChange={(e) => setProvForm({ ...provForm, rif: e.target.value })}
                onBlur={() => setProvForm({ ...provForm, rif: normalizarDocumentoFiscal(provForm.rif, "rif") })}
                className="w-full h-10 px-3 rounded-xl bg-[var(--ts-surface-2)] border border-[var(--ts-border)] text-xs uppercase"
              />
              <input
                type="tel"
                placeholder="Teléfono"
                value={provForm.telefono}
                onChange={(e) => setProvForm({ ...provForm, telefono: e.target.value })}
                onBlur={() => setProvForm({ ...provForm, telefono: normalizarTelefono(provForm.telefono) })}
                className="w-full h-10 px-3 rounded-xl bg-[var(--ts-surface-2)] border border-[var(--ts-border)] text-xs"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                placeholder="Categoría (Ferretería, Víveres...)"
                value={provForm.categoria}
                onChange={(e) => setProvForm({ ...provForm, categoria: e.target.value })}
                className="w-full h-10 px-3 rounded-xl bg-[var(--ts-surface-2)] border border-[var(--ts-border)] text-xs"
              />
              <input
                type="number"
                placeholder="Días de crédito"
                value={provForm.dias_credito}
                onChange={(e) => setProvForm({ ...provForm, dias_credito: Number(e.target.value) || 0 })}
                className="w-full h-10 px-3 rounded-xl bg-[var(--ts-surface-2)] border border-[var(--ts-border)] text-xs"
              />
            </div>
            <button
              type="submit"
              className="w-full h-10 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold"
            >
              Guardar Proveedor
            </button>
          </form>
        </div>
      )}

      {/* Modal Registrar Compra */}
      {showCompraModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleRegistrarCompra}
            className="w-full max-w-2xl rounded-2xl border border-[var(--ts-border)] bg-[var(--ts-surface)] p-6 space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between pb-2 border-b border-[var(--ts-border)]">
              <h2 className="text-sm font-bold text-[var(--ts-text-primary)]">
                Registrar Factura de Compra (Suma Stock + Kardex)
              </h2>
              <button type="button" onClick={() => setShowCompraModal(false)}>
                <X className="w-4 h-4 text-[var(--ts-text-muted)]" />
              </button>
            </div>

            <div className="grid sm:grid-cols-3 gap-3">
              <select
                value={compraForm.proveedor_id}
                onChange={(e) => setCompraForm({ ...compraForm, proveedor_id: e.target.value })}
                className="h-10 px-3 rounded-xl bg-[var(--ts-surface-2)] border border-[var(--ts-border)] text-xs"
              >
                <option value="">Proveedor General</option>
                {proveedores.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nombre}
                  </option>
                ))}
              </select>

              <input
                type="text"
                required
                placeholder="N° Factura Compra *"
                value={compraForm.numero_factura}
                onChange={(e) => setCompraForm({ ...compraForm, numero_factura: e.target.value })}
                className="h-10 px-3 rounded-xl bg-[var(--ts-surface-2)] border border-[var(--ts-border)] text-xs"
              />

              <select
                value={compraForm.condicion_pago}
                onChange={(e) =>
                  setCompraForm({
                    ...compraForm,
                    condicion_pago: e.target.value as "contado" | "credito",
                  })
                }
                className="h-10 px-3 rounded-xl bg-[var(--ts-surface-2)] border border-[var(--ts-border)] text-xs"
              >
                <option value="contado">Contado</option>
                <option value="credito">Crédito (Genera CxP)</option>
              </select>
            </div>

            {/* Agregar productos */}
            <div className="p-3 rounded-xl bg-[var(--ts-surface-2)] border border-[var(--ts-border)] space-y-2">
              <p className="text-[11px] font-bold text-[var(--ts-text-muted)] uppercase">
                Agregar mercancía recibida
              </p>
              <div className="grid sm:grid-cols-12 gap-2">
                <select
                  value={prodSelectId}
                  onChange={(e) => {
                    const id = e.target.value;
                    setProdSelectId(id);
                    const p = productos.find((pr) => pr.id === id);
                    if (p) setProdCosto(Number(p.precio_costo ?? p.costo_usd ?? 0));
                  }}
                  className="sm:col-span-6 h-9 px-2.5 rounded-lg bg-[var(--ts-surface)] border border-[var(--ts-border)] text-xs"
                >
                  <option value="">Seleccionar producto...</option>
                  {productos.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.codigo_sku ? `[${p.codigo_sku}] ` : ""}
                      {p.nombre}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min={1}
                  placeholder="Cant."
                  value={prodCant}
                  onChange={(e) => setProdCant(Number(e.target.value) || 1)}
                  className="sm:col-span-2 h-9 px-2.5 rounded-lg bg-[var(--ts-surface)] border border-[var(--ts-border)] text-xs"
                />
                <input
                  type="number"
                  step="0.01"
                  placeholder="Costo $"
                  value={prodCosto}
                  onChange={(e) => setProdCosto(Number(e.target.value) || 0)}
                  className="sm:col-span-2 h-9 px-2.5 rounded-lg bg-[var(--ts-surface)] border border-[var(--ts-border)] text-xs"
                />
                <button
                  type="button"
                  onClick={agregarItemCompra}
                  className="sm:col-span-2 h-9 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold"
                >
                  + Añadir
                </button>
              </div>
            </div>

            {/* Lista de items */}
            <div className="space-y-1.5">
              {compraItems.map((it, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between px-3 py-2 rounded-lg bg-[var(--ts-surface-2)] text-xs"
                >
                  <span className="font-medium">
                    {it.cantidad}x {it.nombre} (${it.costo_unitario_usd.toFixed(2)} c/u)
                  </span>
                  <div className="flex items-center gap-3">
                    <span className="font-bold">
                      ${(it.cantidad * it.costo_unitario_usd).toFixed(2)}
                    </span>
                    <button
                      type="button"
                      onClick={() => setCompraItems((prev) => prev.filter((_, i) => i !== idx))}
                      className="text-red-400 hover:text-red-300"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--ts-border)]">
              <span className="text-sm font-black">Total Compra: ${totalCompra.toFixed(2)}</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={savingCompra || compraItems.length === 0}
                  onClick={handleCrearOC}
                  className="px-3.5 py-2.5 rounded-xl bg-amber-600/20 hover:bg-amber-600/30 border border-amber-500/40 text-amber-400 text-xs font-bold disabled:opacity-50"
                >
                  Guardar como OC
                </button>
                <button
                  type="submit"
                  disabled={savingCompra || compraItems.length === 0}
                  className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold disabled:opacity-50"
                >
                  {savingCompra ? "Procesando..." : "Confirmar y Sumar Stock"}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
