"use client";

import { useState, useEffect } from "react";
import { Warehouse, Plus, ArrowLeftRight, MapPin, CheckCircle2, X } from "lucide-react";
import { supabase, isSupabaseConfigured } from "@/lib/supabase/client";
import { useEmpresa } from "@/hooks/useEmpresa";
import { useUsuario } from "@/hooks/useUsuario";
import { isDemoMode, DEMO_ALMACENES, DEMO_PRODUCTOS } from "@/lib/demoData";

interface Almacen {
  id: string;
  nombre: string;
  ubicacion: string;
  es_principal: boolean;
  activo: boolean;
  items_count?: number;
  valor_usd?: number;
}

export default function AlmacenesManager() {
  const { empresa } = useEmpresa();
  const { usuario } = useUsuario();
  const [almacenes, setAlmacenes] = useState<Almacen[]>([]);
  const [productos, setProductos] = useState<Array<{ id: string; nombre: string; stock: number }>>([]);
  const [stockAlmacen, setStockAlmacen] = useState<Record<string, Record<string, number>>>(() => {
    if (typeof window !== "undefined") {
      try {
        const raw = localStorage.getItem("zentra_stock_almacen");
        if (raw) return JSON.parse(raw);
      } catch {}
    }
    return {};
  });
  const [almacenFiltro, setAlmacenFiltro] = useState<string>("");
  const [showNew, setShowNew] = useState(false);
  const [showTraslado, setShowTraslado] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const [formAlm, setFormAlm] = useState({ nombre: "", ubicacion: "", es_principal: false });
  const [formTras, setFormTras] = useState({
    origen_id: "",
    destino_id: "",
    producto_id: "",
    cantidad: 1,
    notas: "",
  });

  const cargar = async () => {
    if (isDemoMode()) {
      setAlmacenes(DEMO_ALMACENES);
      setProductos(DEMO_PRODUCTOS);
      if (DEMO_ALMACENES.length > 0) setAlmacenFiltro((prev) => prev || DEMO_ALMACENES[0].id);
      return;
    }
    if (!isSupabaseConfigured) return;
    const [resA, resP] = await Promise.all([
      supabase.from("almacenes").select("*").order("es_principal", { ascending: false }),
      supabase.from("productos").select("id, nombre, stock").order("nombre").limit(400),
    ]);
    if (resA.data) {
      setAlmacenes(resA.data);
      if (resA.data.length > 0) setAlmacenFiltro((prev) => prev || resA.data[0].id);
    }
    if (resP.data) setProductos(resP.data);
  };

  useEffect(() => {
    cargar();
  }, []);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const handleCrearAlmacen = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formAlm.nombre) return;
    const nuevo: Almacen = {
      id: `alm-${Date.now()}`,
      nombre: formAlm.nombre,
      ubicacion: formAlm.ubicacion,
      es_principal: formAlm.es_principal,
      activo: true,
    };
    setAlmacenes((prev) => [...prev, nuevo]);
    if (!isDemoMode() && isSupabaseConfigured) {
      await supabase.from("almacenes").insert([
        {
          empresa_id: empresa.id || usuario?.empresa_id,
          ...formAlm,
        },
      ]);
    }
    setShowNew(false);
    setFormAlm({ nombre: "", ubicacion: "", es_principal: false });
    notify("Almacén / sucursal creado.");
  };

  const handleTraslado = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTras.origen_id || !formTras.destino_id || !formTras.producto_id) return;
    if (formTras.origen_id === formTras.destino_id) {
      alert("El almacén origen y destino deben ser distintos.");
      return;
    }

    if (!isDemoMode() && isSupabaseConfigured) {
      await supabase.from("traslados_almacen").insert([
        {
          empresa_id: empresa.id || usuario?.empresa_id,
          almacen_origen_id: formTras.origen_id,
          almacen_destino_id: formTras.destino_id,
          producto_id: formTras.producto_id,
          cantidad: formTras.cantidad,
          notas: formTras.notas,
          usuario_id: usuario?.id || null,
        },
      ]);
    }
    setStockAlmacen((prev) => {
      const next = { ...prev };
      const prodObj = productos.find((p) => p.id === formTras.producto_id);
      const baseStock = prodObj?.stock ?? 0;
      const origMap = { ...(next[formTras.origen_id] || {}) };
      const destMap = { ...(next[formTras.destino_id] || {}) };
      const origActual = origMap[formTras.producto_id] ?? (almacenes[0]?.id === formTras.origen_id ? baseStock : 0);
      const destActual = destMap[formTras.producto_id] ?? (almacenes[0]?.id === formTras.destino_id ? baseStock : 0);
      origMap[formTras.producto_id] = Math.max(0, origActual - formTras.cantidad);
      destMap[formTras.producto_id] = destActual + formTras.cantidad;
      next[formTras.origen_id] = origMap;
      next[formTras.destino_id] = destMap;
      try { localStorage.setItem("zentra_stock_almacen", JSON.stringify(next)); } catch {}
      return next;
    });

    setShowTraslado(false);
    setFormTras({ origen_id: "", destino_id: "", producto_id: "", cantidad: 1, notas: "" });
    notify("Traslado entre almacenes registrado correctamente.");
  };

  return (
    <div className="max-w-7xl mx-auto p-4 sm:p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-[var(--ts-text-primary)] flex items-center gap-2">
            <Warehouse className="w-6 h-6 text-blue-500" />
            Multi-Almacén & Sucursales
          </h1>
          <p className="text-xs text-[var(--ts-text-muted)] mt-1">
            Administra depósitos, tiendas y traslados internos de mercancía.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowTraslado(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--ts-border)] bg-[var(--ts-surface)] text-xs font-bold hover:bg-[var(--ts-surface-2)]"
          >
            <ArrowLeftRight className="w-4 h-4 text-emerald-500" />
            Trasladar Mercancía
          </button>
          <button
            type="button"
            onClick={() => setShowNew(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold"
          >
            <Plus className="w-4 h-4" />
            Nuevo Almacén
          </button>
        </div>
      </div>

      {toast && (
        <div className="rounded-xl bg-emerald-500/15 border border-emerald-500/30 px-4 py-2.5 text-xs font-semibold text-emerald-400 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          {toast}
        </div>
      )}

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {almacenes.map((a) => (
          <div
            key={a.id}
            className="rounded-2xl border border-[var(--ts-border)] bg-[var(--ts-surface)] p-5 space-y-2.5"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-[var(--ts-text-primary)]">{a.nombre}</h3>
              {a.es_principal && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-500/15 text-blue-400">
                  Principal
                </span>
              )}
            </div>
            <p className="text-xs text-[var(--ts-text-muted)] flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5" />
              {a.ubicacion || "Sin ubicación definida"}
            </p>
            {a.valor_usd !== undefined && (
              <div className="pt-2 border-t border-[var(--ts-border)] flex justify-between text-xs">
                <span className="text-[var(--ts-text-muted)]">{a.items_count || 0} SKUs</span>
                <span className="font-bold text-emerald-400">${a.valor_usd.toFixed(2)}</span>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Tabla de Stock Real por Almacén */}
      {almacenes.length > 0 && productos.length > 0 && (
        <div className="rounded-2xl border border-[var(--ts-border)] bg-[var(--ts-surface)] overflow-hidden">
          <div className="p-4 border-b border-[var(--ts-border)] flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-[var(--ts-text-primary)]">Existencias por Almacén / Sucursal</h2>
              <p className="text-[11px] text-[var(--ts-text-muted)]">
                Consulta el inventario disponible en cada ubicación y realiza traslados directos.
              </p>
            </div>
            <select
              value={almacenFiltro}
              onChange={(e) => setAlmacenFiltro(e.target.value)}
              className="h-9 px-3 rounded-xl bg-[var(--ts-surface-2)] border border-[var(--ts-border)] text-xs font-semibold"
            >
              {almacenes.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.nombre} {a.es_principal ? "(Principal)" : ""}
                </option>
              ))}
            </select>
          </div>
          <div className="overflow-x-auto max-h-72">
            <table className="w-full text-left text-xs">
              <thead className="bg-[var(--ts-surface-2)] text-[var(--ts-text-muted)] uppercase text-[10px]">
                <tr>
                  <th className="px-4 py-2.5">Producto</th>
                  <th className="px-4 py-2.5 text-right">Stock Global</th>
                  <th className="px-4 py-2.5 text-right">Stock en Almacén Seleccionado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--ts-border)]">
                {productos.slice(0, 20).map((p) => {
                  const almObj = almacenes.find((a) => a.id === almacenFiltro);
                  const cantAlm =
                    stockAlmacen[almacenFiltro]?.[p.id] ??
                    (almObj?.es_principal ? p.stock : 0);
                  return (
                    <tr key={p.id}>
                      <td className="px-4 py-2.5 font-semibold text-[var(--ts-text-primary)]">{p.nombre}</td>
                      <td className="px-4 py-2.5 text-right font-mono text-[var(--ts-text-muted)]">{p.stock}</td>
                      <td className="px-4 py-2.5 text-right font-mono font-bold text-emerald-400">{cantAlm}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal Nuevo Almacén */}
      {showNew && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleCrearAlmacen}
            className="w-full max-w-md rounded-2xl border border-[var(--ts-border)] bg-[var(--ts-surface)] p-6 space-y-3"
          >
            <div className="flex items-center justify-between pb-2 border-b border-[var(--ts-border)]">
              <h2 className="text-sm font-bold">Nuevo Almacén / Sucursal</h2>
              <button type="button" onClick={() => setShowNew(false)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              type="text"
              required
              placeholder="Nombre (ej. Depósito Norte)"
              value={formAlm.nombre}
              onChange={(e) => setFormAlm({ ...formAlm, nombre: e.target.value })}
              className="w-full h-10 px-3 rounded-xl bg-[var(--ts-surface-2)] border border-[var(--ts-border)] text-xs"
            />
            <input
              type="text"
              placeholder="Dirección o ubicación"
              value={formAlm.ubicacion}
              onChange={(e) => setFormAlm({ ...formAlm, ubicacion: e.target.value })}
              className="w-full h-10 px-3 rounded-xl bg-[var(--ts-surface-2)] border border-[var(--ts-border)] text-xs"
            />
            <label className="flex items-center gap-2 text-xs">
              <input
                type="checkbox"
                checked={formAlm.es_principal}
                onChange={(e) => setFormAlm({ ...formAlm, es_principal: e.target.checked })}
              />
              Marcar como almacén principal
            </label>
            <button type="submit" className="w-full h-10 rounded-xl bg-blue-600 text-white text-xs font-bold">
              Guardar Almacén
            </button>
          </form>
        </div>
      )}

      {/* Modal Traslado */}
      {showTraslado && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleTraslado}
            className="w-full max-w-md rounded-2xl border border-[var(--ts-border)] bg-[var(--ts-surface)] p-6 space-y-3"
          >
            <div className="flex items-center justify-between pb-2 border-b border-[var(--ts-border)]">
              <h2 className="text-sm font-bold">Traslado entre Almacenes</h2>
              <button type="button" onClick={() => setShowTraslado(false)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <select
              required
              value={formTras.origen_id}
              onChange={(e) => setFormTras({ ...formTras, origen_id: e.target.value })}
              className="w-full h-10 px-3 rounded-xl bg-[var(--ts-surface-2)] border border-[var(--ts-border)] text-xs"
            >
              <option value="">Almacén Origen...</option>
              {almacenes.map((a) => (
                <option key={a.id} value={a.id}>{a.nombre}</option>
              ))}
            </select>
            <select
              required
              value={formTras.destino_id}
              onChange={(e) => setFormTras({ ...formTras, destino_id: e.target.value })}
              className="w-full h-10 px-3 rounded-xl bg-[var(--ts-surface-2)] border border-[var(--ts-border)] text-xs"
            >
              <option value="">Almacén Destino...</option>
              {almacenes.map((a) => (
                <option key={a.id} value={a.id}>{a.nombre}</option>
              ))}
            </select>
            <select
              required
              value={formTras.producto_id}
              onChange={(e) => setFormTras({ ...formTras, producto_id: e.target.value })}
              className="w-full h-10 px-3 rounded-xl bg-[var(--ts-surface-2)] border border-[var(--ts-border)] text-xs"
            >
              <option value="">Seleccionar producto...</option>
              {productos.map((p) => (
                <option key={p.id} value={p.id}>{p.nombre}</option>
              ))}
            </select>
            <input
              type="number"
              min={1}
              required
              value={formTras.cantidad}
              onChange={(e) => setFormTras({ ...formTras, cantidad: Number(e.target.value) || 1 })}
              className="w-full h-10 px-3 rounded-xl bg-[var(--ts-surface-2)] border border-[var(--ts-border)] text-xs"
            />
            <button type="submit" className="w-full h-10 rounded-xl bg-emerald-600 text-white text-xs font-bold">
              Confirmar Traslado
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
