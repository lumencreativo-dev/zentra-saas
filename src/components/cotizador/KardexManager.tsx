"use client";

import { useState, useEffect } from "react";
import { ArrowUpDown, Plus, Search, ArrowDownRight, ArrowUpRight, X } from "lucide-react";
import { supabase, isSupabaseConfigured } from "@/lib/supabase/client";
import { isDemoMode, DEMO_KARDEX, DEMO_PRODUCTOS } from "@/lib/demoData";
import { useEmpresa } from "@/hooks/useEmpresa";
import { useUsuario } from "@/hooks/useUsuario";

interface KardexRow {
  id: string;
  producto_id: string;
  tipo: string;
  cantidad: number;
  stock_anterior: number;
  stock_nuevo: number;
  costo_unitario_usd: number;
  referencia: string;
  notas: string;
  created_at: string;
  productos?: { nombre: string; codigo_sku?: string } | null;
}

interface ProdOption {
  id: string;
  nombre: string;
  codigo_sku?: string;
  stock?: number;
  stock_actual?: number;
}

export default function KardexManager() {
  const { empresa } = useEmpresa();
  const { usuario } = useUsuario();

  const [movimientos, setMovimientos] = useState<KardexRow[]>([]);
  const [productos, setProductos] = useState<ProdOption[]>([]);
  const [filtroTipo, setFiltroTipo] = useState("todos");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  // Ajuste manual
  const [showModal, setShowModal] = useState(false);
  const [ajusteForm, setAjusteForm] = useState({
    producto_id: "",
    tipo: "ajuste_positivo" as "ajuste_positivo" | "ajuste_negativo" | "devolucion",
    cantidad: 1,
    referencia: "Ajuste físico de almacén",
    notas: "",
  });

  const cargar = async () => {
    if (isDemoMode()) {
      setMovimientos(DEMO_KARDEX);
      setProductos(DEMO_PRODUCTOS);
      setLoading(false);
      return;
    }
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const [resMov, resProd] = await Promise.all([
      supabase
        .from("kardex_movimientos")
        .select("*, productos(nombre, codigo_sku)")
        .order("created_at", { ascending: false })
        .limit(200),
      supabase.from("productos").select("id, nombre, codigo_sku, stock").order("nombre").limit(500),
    ]);
    if (resMov.data) setMovimientos(resMov.data);
    if (resProd.data) setProductos(resProd.data);
    setLoading(false);
  };

  useEffect(() => {
    cargar();
  }, []);

  const handleAjuste = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSupabaseConfigured || !ajusteForm.producto_id || ajusteForm.cantidad <= 0) return;

    const prod = productos.find((p) => p.id === ajusteForm.producto_id);
    const stockAnt = Number(prod?.stock ?? prod?.stock_actual ?? 0);
    const esSalida = ajusteForm.tipo === "ajuste_negativo";
    const stockNuevo = esSalida ? Math.max(0, stockAnt - ajusteForm.cantidad) : stockAnt + ajusteForm.cantidad;

    await supabase.from("productos").update({ stock: stockNuevo }).eq("id", ajusteForm.producto_id);

    const row: Record<string, unknown> = {
      producto_id: ajusteForm.producto_id,
      tipo: ajusteForm.tipo,
      cantidad: ajusteForm.cantidad,
      stock_anterior: stockAnt,
      stock_nuevo: stockNuevo,
      referencia: ajusteForm.referencia,
      notas: ajusteForm.notas,
      usuario_id: usuario?.id || null,
    };
    if (empresa.id || usuario?.empresa_id) row.empresa_id = empresa.id || usuario?.empresa_id;

    await supabase.from("kardex_movimientos").insert([row]);

    setShowModal(false);
    setAjusteForm({
      producto_id: "",
      tipo: "ajuste_positivo",
      cantidad: 1,
      referencia: "Ajuste físico de almacén",
      notas: "",
    });
    cargar();
  };

  const filtrados = movimientos.filter((m) => {
    const matchTipo = filtroTipo === "todos" || m.tipo === filtroTipo;
    const matchSearch =
      !search ||
      m.productos?.nombre?.toLowerCase().includes(search.toLowerCase()) ||
      m.referencia?.toLowerCase().includes(search.toLowerCase());
    return matchTipo && matchSearch;
  });

  return (
    <div className="max-w-7xl mx-auto p-4 sm:p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-[var(--ts-text-primary)] flex items-center gap-2">
            <ArrowUpDown className="w-6 h-6 text-indigo-500" />
            Kardex & Movimientos de Almacén
          </h1>
          <p className="text-xs text-[var(--ts-text-muted)] mt-1">
            Trazabilidad auditable de entradas por compra, salidas por venta y ajustes de inventario.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowModal(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow transition"
        >
          <Plus className="w-4 h-4" />
          Registrar Ajuste Manual
        </button>
      </div>

      {/* Filtros */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-[var(--ts-text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por producto o referencia..."
            className="w-full h-10 pl-9 pr-3 rounded-xl bg-[var(--ts-surface)] border border-[var(--ts-border)] text-xs"
          />
        </div>
        <select
          value={filtroTipo}
          onChange={(e) => setFiltroTipo(e.target.value)}
          className="h-10 px-3 rounded-xl bg-[var(--ts-surface)] border border-[var(--ts-border)] text-xs"
        >
          <option value="todos">Todos los movimientos</option>
          <option value="entrada_compra">Entradas por Compra</option>
          <option value="salida_venta">Salidas por Venta</option>
          <option value="ajuste_positivo">Ajuste Positivo (+)</option>
          <option value="ajuste_negativo">Ajuste Negativo / Merma (-)</option>
          <option value="devolucion">Devolución (+)</option>
        </select>
      </div>

      {/* Tabla Kardex */}
      <div className="rounded-2xl border border-[var(--ts-border)] bg-[var(--ts-surface)] overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-[var(--ts-surface-2)] text-[var(--ts-text-muted)] uppercase text-[10px]">
            <tr>
              <th className="px-4 py-3">Fecha</th>
              <th className="px-4 py-3">Producto</th>
              <th className="px-4 py-3">Tipo</th>
              <th className="px-4 py-3 text-right">Cantidad</th>
              <th className="px-4 py-3 text-right">Stock Ant.</th>
              <th className="px-4 py-3 text-right">Stock Nuevo</th>
              <th className="px-4 py-3">Referencia</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--ts-border)]">
            {loading ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-[var(--ts-text-muted)]">
                  Cargando movimientos...
                </td>
              </tr>
            ) : filtrados.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-[var(--ts-text-muted)]">
                  No hay movimientos registrados en el Kardex aún.
                </td>
              </tr>
            ) : (
              filtrados.map((m) => {
                const esSalida = m.tipo === "salida_venta" || m.tipo === "ajuste_negativo";
                return (
                  <tr key={m.id} className="hover:bg-[var(--ts-surface-2)]/40">
                    <td className="px-4 py-3 text-[var(--ts-text-muted)]">
                      {new Date(m.created_at).toLocaleString("es-VE")}
                    </td>
                    <td className="px-4 py-3 font-semibold text-[var(--ts-text-primary)]">
                      {m.productos?.nombre || "Producto"}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          esSalida
                            ? "bg-red-500/15 text-red-400"
                            : "bg-emerald-500/15 text-emerald-400"
                        }`}
                      >
                        {esSalida ? (
                          <ArrowUpRight className="w-3 h-3" />
                        ) : (
                          <ArrowDownRight className="w-3 h-3" />
                        )}
                        {m.tipo.replace("_", " ")}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-bold">
                      {esSalida ? `-${m.cantidad}` : `+${m.cantidad}`}
                    </td>
                    <td className="px-4 py-3 text-right text-[var(--ts-text-muted)]">
                      {m.stock_anterior}
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-[var(--ts-text-primary)]">
                      {m.stock_nuevo}
                    </td>
                    <td className="px-4 py-3 text-[var(--ts-text-muted)]">{m.referencia}</td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Modal Ajuste Manual */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleAjuste}
            className="w-full max-w-md rounded-2xl border border-[var(--ts-border)] bg-[var(--ts-surface)] p-6 space-y-3"
          >
            <div className="flex items-center justify-between pb-2 border-b border-[var(--ts-border)]">
              <h2 className="text-sm font-bold">Ajuste Manual de Inventario</h2>
              <button type="button" onClick={() => setShowModal(false)}>
                <X className="w-4 h-4 text-[var(--ts-text-muted)]" />
              </button>
            </div>
            <select
              required
              value={ajusteForm.producto_id}
              onChange={(e) => setAjusteForm({ ...ajusteForm, producto_id: e.target.value })}
              className="w-full h-10 px-3 rounded-xl bg-[var(--ts-surface-2)] border border-[var(--ts-border)] text-xs"
            >
              <option value="">Seleccionar producto...</option>
              {productos.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nombre} (Stock: {p.stock ?? p.stock_actual ?? 0})
                </option>
              ))}
            </select>
            <div className="grid grid-cols-2 gap-3">
              <select
                value={ajusteForm.tipo}
                onChange={(e) =>
                  setAjusteForm({
                    ...ajusteForm,
                    tipo: e.target.value as "ajuste_positivo" | "ajuste_negativo" | "devolucion",
                  })
                }
                className="h-10 px-3 rounded-xl bg-[var(--ts-surface-2)] border border-[var(--ts-border)] text-xs"
              >
                <option value="ajuste_positivo">Entrada / Ajuste (+)</option>
                <option value="ajuste_negativo">Salida / Merma (-)</option>
                <option value="devolucion">Devolución (+)</option>
              </select>
              <input
                type="number"
                min={1}
                required
                value={ajusteForm.cantidad}
                onChange={(e) => setAjusteForm({ ...ajusteForm, cantidad: Number(e.target.value) || 1 })}
                className="h-10 px-3 rounded-xl bg-[var(--ts-surface-2)] border border-[var(--ts-border)] text-xs"
              />
            </div>
            <input
              type="text"
              placeholder="Motivo / Referencia"
              value={ajusteForm.referencia}
              onChange={(e) => setAjusteForm({ ...ajusteForm, referencia: e.target.value })}
              className="w-full h-10 px-3 rounded-xl bg-[var(--ts-surface-2)] border border-[var(--ts-border)] text-xs"
            />
            <button
              type="submit"
              className="w-full h-10 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold"
            >
              Aplicar Ajuste al Stock
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
