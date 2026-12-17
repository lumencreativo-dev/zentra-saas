"use client";

import { useState, useEffect, useMemo } from "react";
import {
  Search, Trash2, AlertTriangle, Lock, CheckCircle,
  X, FileText, Download, XCircle, AlertCircle, RotateCcw
} from "lucide-react";
import { supabase } from "@/lib/supabase/client";
import { formatUSD, formatFecha } from "@/lib/utils";
import { isDemoMode, DEMO_FACTURAS } from "@/lib/demoData";
import { useEmpresa } from "@/hooks/useEmpresa";
import * as XLSX from "xlsx";

type Factura = any;

// ── Badge de estado ──────────────────────────────────────────
const EstadoBadge = ({ estado }: { estado: string }) => {
  if (estado === "anulada") {
    return (
      <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-red-100 text-red-700 border border-red-200">
        <XCircle className="w-3 h-3" /> Anulada
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 border border-emerald-200">
      <CheckCircle className="w-3 h-3" /> Activa
    </span>
  );
};

export default function HistorialFacturas() {
  const { empresa } = useEmpresa();
  const [facturas, setFacturas]       = useState<Factura[]>([]);
  const [loading, setLoading]         = useState(true);
  const [query, setQuery]             = useState("");

  // Drawer / Detalle
  const [selected, setSelected]       = useState<Factura | null>(null);
  const [detalles, setDetalles]       = useState<any[]>([]);
  const [loadingDetalles, setLoadingDetalles] = useState(false);

  // Modal eliminar
  const [deletingId, setDeletingId]   = useState<string | null>(null);
  const [password, setPassword]       = useState("");
  const [pwError, setPwError]         = useState(false);
  const [deleting, setDeleting]       = useState(false);
  const [deleteSuccess, setDeleteSuccess] = useState(false);

  // Modal anular
  const [anulandoId, setAnulandoId]   = useState<string | null>(null);
  const [motivoAnulacion, setMotivoAnulacion] = useState("");
  const [pwAnular, setPwAnular]       = useState("");
  const [pwAnularError, setPwAnularError] = useState(false);
  const [anulando, setAnulando]       = useState(false);
  const [anularSuccess, setAnularSuccess] = useState(false);

  // Re-descargar PDF
  const [regenerando, setRegenerando] = useState(false);

  // Devolución parcial
  const [devolviendoModal, setDevolviendoModal] = useState(false);
  const [devolucionCantidades, setDevolucionCantidades] = useState<Record<string, number>>({});
  const [motivoDevolucion, setMotivoDevolucion] = useState("");
  const [procesandoDevolucion, setProcesandoDevolucion] = useState(false);

  const cargarFacturas = async () => {
    setLoading(true);
    if (isDemoMode()) {
      setFacturas(
        DEMO_FACTURAS.map((f) => ({
          ...f,
          estado: "activa",
          total: f.total_usd,
          cotizaciones: {
            id: f.id,
            numero_cotizacion: f.numero_factura,
            total: f.total_usd,
            tasa_bcv: f.tasa_bcv,
            subtotal: f.total_usd,
            clientes: { empresa: f.cliente_nombre, rif_cedula: f.cliente_rif },
          },
        })) as any
      );
      setLoading(false);
      return;
    }
    const { data } = await supabase
      .from("facturas")
      .select(`
        *,
        cotizaciones (
          id, numero_cotizacion, total, tasa_bcv, subtotal, notas,
          clientes (id, empresa, contacto, rif_cedula, telefono, direccion)
        )
      `)
      .order("created_at", { ascending: false });

    if (data) setFacturas(data);
    setLoading(false);
  };

  const cargarDetalles = async (facturaId: string, facturaObj?: Factura) => {
    setLoadingDetalles(true);
    if (isDemoMode()) {
      const demoItems = Array.isArray(facturaObj?.items) && facturaObj.items.length > 0
        ? facturaObj.items.map((it: any, idx: number) => ({
            id: `demo-det-${idx}`,
            producto_id: it.producto_id || `demo-prod-${idx}`,
            descripcion: it.nombre || it.descripcion || "Producto",
            cantidad: Number(it.cantidad || 1),
            precio_unitario: Number(it.precio_usd || it.precio_unitario || 0),
          }))
        : [
            { id: "demo-det-1", producto_id: "demo-p1", descripcion: "Producto Facturado (Demo)", cantidad: 2, precio_unitario: Number(facturaObj?.total || 100) / 2 },
          ];
      setDetalles(demoItems);
      setLoadingDetalles(false);
      return;
    }
    const { data } = await supabase
      .from("factura_detalles")
      .select("*")
      .eq("factura_id", facturaId)
      .order("orden");
    if (data) setDetalles(data);
    setLoadingDetalles(false);
  };

  useEffect(() => { cargarFacturas(); }, []);

  const abrirDetalle = (f: Factura) => {
    setSelected(f);
    setDetalles([]);
    cargarDetalles(f.id, f);
  };

  const handleConfirmarDevolucion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || !motivoDevolucion.trim()) return;
    const itemsDevueltos = detalles
      .map((d) => ({ ...d, cantDev: Number(devolucionCantidades[d.id] || 0) }))
      .filter((d) => d.cantDev > 0);
    if (itemsDevueltos.length === 0) return;

    setProcesandoDevolucion(true);
    const totalDevueltoUsd = itemsDevueltos.reduce(
      (s, it) => s + it.cantDev * Number(it.precio_unitario || 0),
      0
    );

    try {
      if (!isDemoMode()) {
        for (const it of itemsDevueltos) {
          if (it.producto_id) {
            const { data: prod } = await supabase
              .from("productos")
              .select("stock")
              .eq("id", it.producto_id)
              .maybeSingle();
            const stockAnt = Number(prod?.stock || 0);
            const stockNuevo = stockAnt + it.cantDev;
            await supabase.from("productos").update({ stock: stockNuevo }).eq("id", it.producto_id);
            await supabase.from("kardex_movimientos").insert([{
              producto_id: it.producto_id,
              tipo: "entrada_devolucion",
              cantidad: it.cantDev,
              stock_anterior: stockAnt,
              stock_nuevo: stockNuevo,
              referencia: selected.numero_factura,
              notas: `Devolución parcial: ${motivoDevolucion.trim()}`,
            }]);
          }
        }
        await supabase
          .from("facturas")
          .update({ estado: "devolucion_parcial" })
          .eq("id", selected.id);
      }

      // Actualizar CxC o Log de Caja si aplica
      try {
        const cxcRaw = localStorage.getItem("zentra_cxc");
        if (cxcRaw) {
          const cxcList = JSON.parse(cxcRaw);
          const nextCxc = cxcList.map((c: any) => {
            if (c.documento !== selected.numero_factura) return c;
            const nuevoTotal = Math.max(0, Number(c.montoUSD || 0) - totalDevueltoUsd);
            return {
              ...c,
              montoUSD: nuevoTotal,
              estado: c.montoAbonadoUSD >= nuevoTotal ? "cobrado" : c.estado,
            };
          });
          localStorage.setItem("zentra_cxc", JSON.stringify(nextCxc));
        }

        const logRaw = JSON.parse(localStorage.getItem("zentra_pos_cajas_log") || "[]");
        logRaw.unshift({
          cajero_id: "devolucion",
          cajero_nombre: "Nota de Crédito",
          caja_nombre: "Devolución",
          numero_factura: `NC-${selected.numero_factura}`,
          metodo_pago: "devolucion_parcial",
          total_usd: -totalDevueltoUsd,
          fecha: new Date().toISOString(),
        });
        localStorage.setItem("zentra_pos_cajas_log", JSON.stringify(logRaw.slice(0, 200)));
      } catch {}

      setFacturas((prev) =>
        prev.map((f) => (f.id === selected.id ? { ...f, estado: "devolucion_parcial" } : f))
      );
      setSelected((prev: any) => (prev ? { ...prev, estado: "devolucion_parcial" } : prev));
      setDevolviendoModal(false);
      setDevolucionCantidades({});
      setMotivoDevolucion("");
    } finally {
      setProcesandoDevolucion(false);
    }
  };

  // ── Filtrado ──────────────────────────────────────────────
  const facturasFiltradas = useMemo(() =>
    facturas.filter(f => {
      if (!query) return true;
      const q = query.toLowerCase();
      return (
        f.numero_factura?.toLowerCase().includes(q) ||
        f.cotizaciones?.numero_cotizacion?.toLowerCase().includes(q) ||
        f.cotizaciones?.clientes?.empresa?.toLowerCase().includes(q) ||
        f.cotizaciones?.clientes?.contacto?.toLowerCase().includes(q)
      );
    }), [facturas, query]);

  // ── Eliminar definitivo ───────────────────────────────────
  const handleDelete = async () => {
    const pinValido = empresa.supervisor_pin || "1234";
    if (password !== pinValido) { setPwError(true); setTimeout(() => setPwError(false), 2000); return; }
    setDeleting(true);
    await supabase.from("facturas").delete().eq("id", deletingId!);
    setFacturas(prev => prev.filter(f => f.id !== deletingId));
    if (selected?.id === deletingId) setSelected(null);
    setDeleteSuccess(true);
    setTimeout(() => { setDeletingId(null); setPassword(""); setDeleteSuccess(false); }, 1500);
    setDeleting(false);
  };

  // ── Anular factura (Nota de Crédito + Reintegro de Stock) ─
  const handleAnular = async () => {
    if (!motivoAnulacion.trim()) return;
    setAnulando(true);

    if (isDemoMode()) {
      setFacturas(prev => prev.map(f => f.id === anulandoId ? { ...f, estado: "anulada", motivo_anulacion: motivoAnulacion } : f));
      if (selected?.id === anulandoId) setSelected((prev: Factura | null) => prev ? { ...prev, estado: "anulada", motivo_anulacion: motivoAnulacion } : prev);
      setAnularSuccess(true);
      setTimeout(() => { setAnulandoId(null); setPwAnular(""); setMotivoAnulacion(""); setAnularSuccess(false); }, 1200);
      setAnulando(false);
      return;
    }

    const { error } = await supabase.from("facturas").update({
      estado: "anulada",
      motivo_anulacion: motivoAnulacion,
      anulada_at: new Date().toISOString(),
    }).eq("id", anulandoId!);

    if (!error) {
      const facObj = facturas.find(f => f.id === anulandoId);
      // Registrar Nota de Crédito y reintegrar stock si hay ítems asociados
      await supabase.from("notas_credito").insert([{
        factura_id: anulandoId,
        numero: `NC-${Date.now().toString().slice(-6)}`,
        motivo: motivoAnulacion,
        items: facObj?.items || [],
        total_usd: Number(facObj?.total_usd || facObj?.subtotal_usd || 0),
      }]);

      if (Array.isArray(facObj?.items)) {
        for (const it of facObj.items) {
          if (!it.producto_id || !it.cantidad) continue;
          const { data: prod } = await supabase.from("productos").select("stock").eq("id", it.producto_id).maybeSingle();
          const stockAnt = Number(prod?.stock || 0);
          const stockNuevo = stockAnt + Number(it.cantidad);
          await supabase.from("productos").update({ stock: stockNuevo }).eq("id", it.producto_id);
          await supabase.from("kardex_movimientos").insert([{
            producto_id: it.producto_id,
            tipo: "devolucion",
            cantidad: Number(it.cantidad),
            stock_anterior: stockAnt,
            stock_nuevo: stockNuevo,
            referencia: `NC Anulación ${facObj.numero_factura || anulandoId}`,
            notas: motivoAnulacion,
          }]);
        }
      }

      setFacturas(prev => prev.map(f => f.id === anulandoId ? { ...f, estado: "anulada", motivo_anulacion: motivoAnulacion } : f));
      if (selected?.id === anulandoId) setSelected((prev: Factura | null) => prev ? { ...prev, estado: "anulada", motivo_anulacion: motivoAnulacion } : prev);
      setAnularSuccess(true);
      setTimeout(() => { setAnulandoId(null); setPwAnular(""); setMotivoAnulacion(""); setAnularSuccess(false); }, 1500);
    }
    setAnulando(false);
  };

  // ── Re-descargar PDF ─────────────────────────────────────
  const handleRedescargar = async (f: Factura) => {
    setRegenerando(true);
    try {
      const cliente = f.cotizaciones?.clientes || {};
      let lineas = detalles;
      if (lineas.length === 0 || selected?.id !== f.id) {
        const { data: dts } = await supabase
          .from("factura_detalles")
          .select("*")
          .eq("factura_id", f.id)
          .order("orden");
        if (dts) lineas = dts;
      }

      const esUSD = f.moneda === "USD" || f.notas?.includes("[MONEDA:USD]");
      const esUsdBCV = f.notas?.includes("USD_BCV") || f.notas?.includes("Dólares Ref. BCV");
      const sinNotaBcv = f.notas?.includes("[SIN_NOTA_BCV]") || (esUSD && !esUsdBCV);
      const mostrarNotaBcv = !sinNotaBcv || esUsdBCV;
      const modoFactura = esUsdBCV ? "USD_BCV" : (esUSD ? "USD_DIVISAS" : "VES");

      const tasa = Number(f.tasa_bcv || 0);
      const subtotalUsd = Number(f.subtotal_usd || f.cotizaciones?.subtotal || f.cotizaciones?.total || 0);
      const ivaBs = Number(f.iva_bs || 0);
      const ivaUsd = tasa > 0 ? ivaBs / tasa : (f.aplica_iva !== false ? subtotalUsd * 0.16 : 0);
      const igtfBs = Number(f.igtf_bs || 0);
      const igtfUsd = tasa > 0 ? igtfBs / tasa : (f.aplica_igtf ? subtotalUsd * 0.03 : 0);
      const totalBs = Number(f.total_bs || 0);
      const totalUsd = tasa > 0 ? totalBs / tasa : subtotalUsd + ivaUsd + igtfUsd;

      const retencionIvaBs = Number(f.retencion_iva_bs || 0);
      const retencionIvaUsd = tasa > 0 ? retencionIvaBs / tasa : 0;
      const retencionIslrBs = Number(f.retencion_islr_bs || 0);
      const retencionIslrUsd = tasa > 0 ? retencionIslrBs / tasa : 0;
      const totalNetoBs = Number(f.total_neto_bs || f.total_bs || 0);
      const totalNetoUsd = tasa > 0 ? totalNetoBs / tasa : totalUsd - retencionIvaUsd - retencionIslrUsd;

      const { exportarFacturaFiscalPDF } = await import("@/components/pdf/FacturaFiscalPDF");
      await exportarFacturaFiscalPDF({
        numeroFactura:  f.numero_factura,
        numeroControl:  f.numero_control || `NC-${f.numero_factura}`,
        fecha:          new Date(f.fecha || f.created_at),
        cliente,
        lineas,
        moneda:         esUSD ? "USD" : "VES",
        modoFactura,
        mostrarNotaBcv,
        tasaBcv:        tasa,
        subtotalBs:     Number(f.subtotal_bs || 0),
        subtotalUsd,
        ivaBs,
        ivaUsd,
        igtfBs,
        igtfUsd,
        totalBs,
        totalUsd,
        aplicaIgtf:     Boolean(f.aplica_igtf),
        aplicaRetencionIva: Boolean(f.aplica_retencion_iva),
        retencionIvaPct:    Number(f.retencion_iva_pct || 75),
        retencionIvaBs,
        retencionIvaUsd,
        aplicaRetencionIslr:Boolean(f.aplica_retencion_islr),
        retencionIslrPct:   Number(f.retencion_islr_pct || 2),
        retencionIslrBs,
        retencionIslrUsd,
        totalNetoBs,
        totalNetoUsd,
      });
    } catch (e) {
      console.error("Error al re-generar PDF:", e);
      alert("No se pudo generar el PDF. Los datos de línea pueden estar incompletos.");
    }
    setRegenerando(false);
  };

  // ── Totales ───────────────────────────────────────────────
  const facturasActivas = facturas.filter(f => f.estado !== "anulada");
  
  const totalUsd = facturasActivas.reduce((s, f) => s + Number(f.subtotal_usd || f.cotizaciones?.total || 0), 0);
  const totalBs = facturasActivas.reduce((s, f) => s + Number(f.total_bs || 0), 0);

  return (
    <div className="space-y-5">

      {/* ── Stats ── */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
        <div className="bg-[var(--ts-surface)] rounded-xl border border-[var(--ts-border)] p-4 text-center">
          <p className="text-2xl font-extrabold text-[var(--ts-red)]">{facturasActivas.length}</p>
          <p className="text-xs text-[var(--ts-text-muted)] font-medium mt-0.5">Activas</p>
        </div>
        <div className="bg-[var(--ts-surface)] rounded-xl border border-[var(--ts-border)] p-4 text-center">
          <p className="text-2xl font-extrabold text-[var(--ts-text-primary)]">{formatUSD(totalUsd)}</p>
          <p className="text-xs text-[var(--ts-text-muted)] font-medium mt-0.5">Total Facturado (USD)</p>
          {totalBs > 0 && (
             <p className="text-[10px] font-bold text-[var(--ts-text-muted)] mt-1 bg-[var(--ts-surface-2)] inline-block px-2 py-0.5 rounded-full">
               Bs. {totalBs.toLocaleString("es-VE", { minimumFractionDigits: 2 })}
             </p>
          )}
        </div>
        <div className="bg-[var(--ts-surface)] rounded-xl border border-[var(--ts-border)] p-4 text-center col-span-2 sm:col-span-1 flex flex-col items-center justify-center gap-1.5">
          <p className="text-2xl font-extrabold text-red-600">{facturas.filter(f => f.estado === "anulada").length}</p>
          <p className="text-xs text-[var(--ts-text-muted)] font-medium">Anuladas</p>
          <button
            type="button"
            onClick={() => {
              const rows = facturas.map((f) => ({
                Numero: f.numero_factura,
                Control: f.numero_control || "",
                Cliente: f.cliente_nombre || f.cotizaciones?.clientes?.empresa || "Cliente",
                RIF: f.cliente_rif || f.cotizaciones?.clientes?.rif_cedula || "",
                Estado: f.estado,
                Total_USD: Number(f.total_usd || f.subtotal_usd || f.cotizaciones?.total || 0),
                Total_Bs: Number(f.total_bs || 0),
                Fecha: f.created_at ? new Date(f.created_at).toLocaleDateString("es-VE") : "",
              }));
              const ws = XLSX.utils.json_to_sheet(rows);
              const wb = XLSX.utils.book_new();
              XLSX.utils.book_append_sheet(wb, ws, "LibroVentas");
              XLSX.writeFile(wb, `Libro_Ventas_Zentra_${new Date().toISOString().slice(0, 10)}.xlsx`);
            }}
            className="mt-1 px-3 py-1 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-bold"
          >
            Exportar Libro Excel
          </button>
        </div>
      </div>

      {/* ── Buscador ── */}
      <div className="bg-[var(--ts-surface)] rounded-xl border border-[var(--ts-border)] p-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--ts-text-muted)]" />
          <input
            type="text"
            placeholder="Buscar por N° factura, cliente o cotización..."
            value={query}
            onChange={e => setQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 border border-[var(--ts-border)] rounded-lg text-sm focus:outline-none focus:border-[var(--ts-red)]"
          />
        </div>
      </div>

      {/* ── Tabla ── */}
      {loading ? (
        <div className="text-center py-16 text-[var(--ts-text-muted)]">
          <div className="w-8 h-8 border-2 border-[var(--ts-red)] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          Cargando facturas...
        </div>
      ) : (
        <div className="bg-[var(--ts-surface)] rounded-xl border border-[var(--ts-border)] overflow-hidden shadow-sm">
          {facturasFiltradas.length === 0 ? (
            <div className="py-16 text-center">
              <FileText className="w-10 h-10 text-[#d9d9d9] mx-auto mb-3" />
              <p className="text-sm font-medium text-[var(--ts-text-muted)]">No hay facturas emitidas aún.</p>
            </div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[var(--ts-surface-2)] text-[var(--ts-text-muted)] text-[10px] uppercase tracking-wider">
                  <th className="px-5 py-3 font-semibold border-b border-[var(--ts-border)]">N° Factura</th>
                  <th className="px-5 py-3 font-semibold border-b border-[var(--ts-border)]">Fecha</th>
                  <th className="px-5 py-3 font-semibold border-b border-[var(--ts-border)]">Cliente</th>
                  <th className="px-5 py-3 font-semibold border-b border-[var(--ts-border)] text-right">Total USD</th>
                  <th className="px-5 py-3 font-semibold border-b border-[var(--ts-border)] text-center">Estado</th>
                  <th className="px-5 py-3 font-semibold border-b border-[var(--ts-border)] text-center w-16">⋯</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--ts-border-2)]">
                {facturasFiltradas.map(f => {
                  const esUSD = f.moneda === "USD" || f.notas?.includes("[MONEDA:USD]");
                  return (
                    <tr
                      key={f.id}
                      className={`hover:bg-[var(--ts-surface-2)] transition-colors cursor-pointer group ${f.estado === "anulada" ? "opacity-60" : ""}`}
                      onClick={() => abrirDetalle(f)}
                    >
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-sm font-bold text-[var(--ts-red)]">{f.numero_factura}</span>
                          {esUSD ? (
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
                              USD ($)
                            </span>
                          ) : (
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-blue-500/10 text-blue-600 border border-blue-500/20">
                              VES (Bs)
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-5 py-3 text-xs text-[var(--ts-text-muted)]">{formatFecha(f.fecha || f.created_at)}</td>
                      <td className="px-5 py-3">
                        <p className="text-sm font-semibold text-[var(--ts-text-primary)]">
                          {f.cotizaciones?.clientes?.empresa || f.cotizaciones?.clientes?.contacto || f.cliente_nombre || "—"}
                        </p>
                      </td>
                      <td className="px-5 py-3 text-sm font-bold text-[var(--ts-text-primary)] text-right">
                        {esUSD ? (
                          <div>
                            <span>{formatUSD(Number(f.subtotal_usd || f.cotizaciones?.total || 0))}</span>
                          </div>
                        ) : (
                          <div>
                            <div>Bs. {Number(f.total_bs || 0).toLocaleString("es-VE", { minimumFractionDigits: 2 })}</div>
                            <div className="text-[10px] font-normal text-[var(--ts-text-muted)]">
                              {formatUSD(Number(f.subtotal_usd || f.cotizaciones?.total || 0))}
                            </div>
                          </div>
                        )}
                      </td>
                      <td className="px-5 py-3 text-center">
                        <EstadoBadge estado={f.estado || "activa"} />
                      </td>
                      <td className="px-5 py-3 text-center">
                        <button
                          onClick={e => { e.stopPropagation(); setDeletingId(f.id); setPassword(""); setPwError(false); }}
                          className="text-[#d9d9d9] group-hover:text-[var(--ts-red)] transition-colors p-1"
                          title="Eliminar"
                        >
                          <Trash2 className="w-4 h-4 mx-auto" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* ── DRAWER DETALLE ── */}
      {selected && (
        <div className="fixed inset-0 z-50 flex">
          <div className="flex-1 bg-black/40 backdrop-blur-sm" onClick={() => setSelected(null)} />
          <div className="w-full max-w-lg bg-[var(--ts-surface)] h-full overflow-y-auto shadow-2xl flex flex-col">

            {/* Header */}
            <div className={`px-6 py-5 border-b border-[var(--ts-border)] ${selected.estado === "anulada" ? "bg-red-50" : "bg-[var(--ts-surface-2)]"}`}>
              <div className="flex justify-between items-start">
                <div>
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <h2 className="text-xl font-extrabold text-[var(--ts-red)]">{selected.numero_factura}</h2>
                    <EstadoBadge estado={selected.estado || "activa"} />
                    {selected.moneda === "USD" || selected.notas?.includes("[MONEDA:USD]") ? (
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
                        USD ($)
                      </span>
                    ) : (
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-blue-500/10 text-blue-600 border border-blue-500/20">
                        VES (Bs)
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[var(--ts-text-muted)]">
                    Emitida: {formatFecha(selected.fecha || selected.created_at)}
                    {selected.cotizaciones?.numero_cotizacion && ` · Cot: ${selected.cotizaciones.numero_cotizacion}`}
                  </p>
                  {selected.estado === "anulada" && selected.motivo_anulacion && (
                    <p className="text-xs text-red-600 font-semibold mt-1">
                      Motivo: {selected.motivo_anulacion}
                    </p>
                  )}
                </div>
                <button onClick={() => setSelected(null)}>
                  <X className="w-5 h-5 text-[var(--ts-text-muted)] hover:text-[var(--ts-text-primary)]" />
                </button>
              </div>
            </div>

            <div className="flex-1 p-5 space-y-6 overflow-y-auto">

              {/* Cliente */}
              {selected.cotizaciones?.clientes && (
                <div>
                  <h3 className="text-[10px] font-bold text-[var(--ts-text-muted)] uppercase tracking-wide mb-2">Cliente</h3>
                  <div className="bg-[var(--ts-surface-2)] rounded-lg p-3 border border-[var(--ts-border)] space-y-1">
                    <p className="text-sm font-bold text-[var(--ts-text-primary)]">
                      {selected.cotizaciones.clientes.empresa || selected.cotizaciones.clientes.contacto}
                    </p>
                    {selected.cotizaciones.clientes.rif_cedula && (
                      <p className="text-xs text-[var(--ts-text-muted)]">RIF/Cédula: {selected.cotizaciones.clientes.rif_cedula}</p>
                    )}
                    {selected.cotizaciones.clientes.telefono && (
                      <p className="text-xs text-[var(--ts-text-muted)]">Tel: {selected.cotizaciones.clientes.telefono}</p>
                    )}
                    {selected.cotizaciones.clientes.direccion && (
                      <p className="text-xs text-[var(--ts-text-muted)]">{selected.cotizaciones.clientes.direccion}</p>
                    )}
                  </div>
                </div>
              )}

              {/* Detalles / Líneas */}
              <div>
                <h3 className="text-[10px] font-bold text-[var(--ts-text-muted)] uppercase tracking-wide mb-2">
                  Productos y Servicios Facturados
                </h3>
                {loadingDetalles ? (
                  <div className="py-4 text-center text-xs text-[var(--ts-text-muted)]">Cargando líneas...</div>
                ) : detalles.length === 0 ? (
                  <p className="text-xs text-[var(--ts-text-muted)] italic">No hay detalles registrados para esta factura.</p>
                ) : (
                  <div className="border border-[var(--ts-border)] rounded-lg overflow-hidden">
                    <table className="w-full border-collapse text-xs">
                      <thead>
                        <tr className="bg-[var(--ts-surface-2)] text-[var(--ts-text-muted)] text-[9px] uppercase">
                          <th className="px-3 py-2 text-left border-b border-[var(--ts-border)]">Descripción</th>
                          <th className="px-3 py-2 text-center border-b border-[var(--ts-border)]">Cant.</th>
                          <th className="px-3 py-2 text-right border-b border-[var(--ts-border)]">P.U.</th>
                          <th className="px-3 py-2 text-right border-b border-[var(--ts-border)]">Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--ts-border-2)]">
                        {detalles.map(d => (
                          <tr key={d.id}>
                            <td className="px-3 py-2 text-[var(--ts-text-primary)]">{d.descripcion}</td>
                            <td className="px-3 py-2 text-center text-[var(--ts-text-muted)]">{d.cantidad}</td>
                            <td className="px-3 py-2 text-right text-[var(--ts-text-muted)]">{formatUSD(d.precio_unitario)}</td>
                            <td className="px-3 py-2 text-right font-bold text-[var(--ts-text-primary)]">{formatUSD(d.subtotal)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Resumen Fiscal */}
              <div>
                <h3 className="text-[10px] font-bold text-[var(--ts-text-muted)] uppercase tracking-wide mb-2">Resumen Fiscal</h3>
                <div className="bg-[var(--ts-surface-2)] rounded-lg p-4 border border-[var(--ts-border)] space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-[var(--ts-text-muted)]">Moneda</span>
                    <span className="font-semibold">
                      {selected.moneda === "USD" || selected.notas?.includes("[MONEDA:USD]") ? "Dólares Americanos (USD)" : "Bolívares (VES)"}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-[var(--ts-text-muted)]">Subtotal (USD)</span>
                    <span className="font-semibold">{formatUSD(Number(selected.subtotal_usd || selected.cotizaciones?.subtotal || 0))}</span>
                  </div>
                  {!(selected.moneda === "USD" || selected.notas?.includes("[MONEDA:USD]")) && (
                    <>
                      <div className="flex justify-between text-sm">
                        <span className="text-[var(--ts-text-muted)]">Subtotal (Bs.)</span>
                        <span className="font-semibold">Bs. {Number(selected.subtotal_bs || 0).toLocaleString("es-VE", { minimumFractionDigits: 2 })}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-[var(--ts-text-muted)]">IVA ({selected.iva_bs > 0 ? "16%" : "0%"}) en Bs.</span>
                        <span className="font-semibold">Bs. {Number(selected.iva_bs || 0).toLocaleString("es-VE", { minimumFractionDigits: 2 })}</span>
                      </div>
                      {selected.aplica_igtf && (
                        <div className="flex justify-between text-sm">
                          <span className="text-[var(--ts-text-muted)]">IGTF (3%) en Bs.</span>
                          <span className="font-semibold">Bs. {Number(selected.igtf_bs || 0).toLocaleString("es-VE", { minimumFractionDigits: 2 })}</span>
                        </div>
                      )}
                      <div className="flex justify-between text-sm border-t border-[var(--ts-border)] pt-2">
                        <span className="text-[var(--ts-text-muted)]">Total en Bs.</span>
                        <span className="font-extrabold text-[var(--ts-text-primary)]">Bs. {Number(selected.total_bs || 0).toLocaleString("es-VE", { minimumFractionDigits: 2 })}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-[var(--ts-text-muted)]">Tasa BCV</span>
                        <span className="font-semibold text-[var(--ts-text-muted)]">Bs. {Number(selected.tasa_bcv || 0).toFixed(2)} / USD</span>
                      </div>
                    </>
                  )}
                  {(selected.moneda === "USD" || selected.notas?.includes("[MONEDA:USD]")) && (
                    <>
                      <div className="flex justify-between text-sm border-t border-[var(--ts-border)] pt-2">
                        <span className="text-[var(--ts-text-muted)]">Total en USD</span>
                        <span className="font-extrabold text-[var(--ts-text-primary)]">
                          {formatUSD(Number(selected.subtotal_usd || selected.cotizaciones?.subtotal || selected.cotizaciones?.total || 0))}
                        </span>
                      </div>
                      <div className="flex justify-between text-xs text-amber-700 dark:text-amber-400 bg-amber-500/10 p-2 rounded">
                        <span>Aviso Legal BCV:</span>
                        <span className="font-bold">Omitido en PDF (Divisas)</span>
                      </div>
                    </>
                  )}
                  <div className="flex justify-between text-sm">
                    <span className="text-[var(--ts-text-muted)]">Método de pago</span>
                    <span className="font-semibold capitalize">{selected.metodo_pago || "—"}</span>
                  </div>
                </div>
              </div>

            </div>

            {/* Acciones del drawer */}
            <div className="p-5 border-t border-[var(--ts-border)] space-y-2">
              <button
                onClick={() => handleRedescargar(selected)}
                disabled={regenerando}
                className="w-full flex items-center justify-center gap-2 bg-[#111] hover:bg-black text-[var(--ts-text-primary)] text-sm font-bold py-2.5 rounded-xl transition-colors"
              >
                <Download className="w-4 h-4" />
                {regenerando ? "Generando PDF..." : "Descargar PDF"}
              </button>

              {selected.estado !== "anulada" && (
                <>
                  <button
                    onClick={() => {
                      setDevolucionCantidades({});
                      setMotivoDevolucion("");
                      setDevolviendoModal(true);
                    }}
                    disabled={detalles.length === 0}
                    className="w-full flex items-center justify-center gap-2 bg-amber-500/15 hover:bg-amber-500/25 text-amber-400 text-sm font-bold py-2.5 rounded-xl border border-amber-500/30 transition-colors disabled:opacity-40"
                  >
                    <RotateCcw className="w-4 h-4" />
                    Devolución Parcial (Reingresar Stock)
                  </button>
                  <button
                    onClick={() => { setAnulandoId(selected.id); setMotivoAnulacion(""); setPwAnular(""); }}
                    className="w-full flex items-center justify-center gap-2 bg-red-50 hover:bg-red-100 text-red-700 text-sm font-bold py-2.5 rounded-xl border border-red-200 transition-colors"
                  >
                    <XCircle className="w-4 h-4" />
                    Anular Factura (Nota de Crédito)
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── Modal Eliminar ── */}
      {deletingId && (
        <div className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[var(--ts-surface)] rounded-2xl shadow-2xl max-w-sm w-full p-6">
            {deleteSuccess ? (
              <div className="text-center py-4">
                <CheckCircle className="w-14 h-14 text-emerald-500 mx-auto mb-3" />
                <p className="font-bold text-[var(--ts-text-primary)]">Factura eliminada</p>
              </div>
            ) : (
              <>
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 bg-red-100 rounded-full flex items-center justify-center shrink-0">
                    <Lock className="w-5 h-5 text-[var(--ts-red)]" />
                  </div>
                  <div>
                    <h2 className="font-bold text-[var(--ts-text-primary)]">Eliminar Factura</h2>
                    <p className="text-xs text-[var(--ts-text-muted)]">Requiere contraseña de administrador.</p>
                  </div>
                </div>
                <input
                  type="password"
                  value={password}
                  onChange={e => { setPassword(e.target.value); setPwError(false); }}
                  onKeyDown={e => e.key === "Enter" && handleDelete()}
                  placeholder="••••••••••••"
                  autoFocus
                  className={`w-full px-3 py-2.5 border rounded-lg text-sm focus:outline-none mb-1 ${pwError ? "border-red-400 bg-red-50" : "border-[var(--ts-border)] focus:border-[var(--ts-red)]"}`}
                />
                {pwError && <p className="text-xs text-red-600 mb-3 font-semibold">⚠ Contraseña incorrecta</p>}
                <div className="flex gap-3 mt-4">
                  <button onClick={() => setDeletingId(null)} className="flex-1 py-2.5 text-sm font-semibold border border-[var(--ts-border)] rounded-xl hover:bg-[var(--ts-bg)]">Cancelar</button>
                  <button onClick={handleDelete} disabled={deleting || !password} className="flex-1 py-2.5 text-sm font-bold bg-[var(--ts-red)] hover:bg-red-700 disabled:opacity-50 text-[var(--ts-text-primary)] rounded-xl">
                    {deleting ? "Eliminando..." : "Eliminar"}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* ── Modal Anular (Nota de Crédito) ── */}
      {anulandoId && (
        <div className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[var(--ts-surface)] rounded-2xl shadow-2xl max-w-sm w-full p-6">
            {anularSuccess ? (
              <div className="text-center py-4">
                <CheckCircle className="w-14 h-14 text-emerald-500 mx-auto mb-3" />
                <p className="font-bold text-[var(--ts-text-primary)]">Factura anulada</p>
              </div>
            ) : (
              <>
                <div className="flex items-center gap-3 mb-1">
                  <div className="w-10 h-10 bg-amber-100 rounded-full flex items-center justify-center shrink-0">
                    <AlertCircle className="w-5 h-5 text-amber-600" />
                  </div>
                  <div>
                    <h2 className="font-bold text-[var(--ts-text-primary)]">Anular Factura</h2>
                    <p className="text-xs text-[var(--ts-text-muted)]">Genera una Nota de Crédito SENIAT.</p>
                  </div>
                </div>

                {/* Nota legal */}
                <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 my-3">
                  <p className="text-[10px] text-amber-800 font-medium leading-relaxed">
                    Según la Providencia 00071 del SENIAT, una factura <strong>no puede eliminarse</strong>.
                    En su lugar, se emite una <strong>Nota de Crédito</strong> que la anula contablemente.
                    Esta acción marcará la factura como "Anulada" y quedará registrada en el historial.
                  </p>
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-[var(--ts-text-muted)] mb-1">Motivo de Anulación *</label>
                    <textarea
                      value={motivoAnulacion}
                      onChange={e => setMotivoAnulacion(e.target.value)}
                      placeholder="Ej: Error en datos del cliente, devolución parcial, monto incorrecto..."
                      rows={3}
                      className="w-full px-3 py-2 border border-[var(--ts-border)] rounded-lg text-sm focus:outline-none focus:border-[var(--ts-red)] resize-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[var(--ts-text-muted)] mb-1">Contraseña de Admin *</label>
                    <input
                      type="password"
                      value={pwAnular}
                      onChange={e => { setPwAnular(e.target.value); setPwAnularError(false); }}
                      placeholder="••••••••••••"
                      className={`w-full px-3 py-2 border rounded-lg text-sm focus:outline-none ${pwAnularError ? "border-red-400 bg-red-50" : "border-[var(--ts-border)] focus:border-[var(--ts-red)]"}`}
                    />
                    {pwAnularError && <p className="text-xs text-red-600 mt-1 font-semibold">⚠ Contraseña incorrecta</p>}
                  </div>
                </div>

                <div className="flex gap-3 mt-4">
                  <button onClick={() => setAnulandoId(null)} className="flex-1 py-2.5 text-sm font-semibold border border-[var(--ts-border)] rounded-xl hover:bg-[var(--ts-bg)]">Cancelar</button>
                  <button
                    onClick={handleAnular}
                    disabled={anulando || !motivoAnulacion.trim()}
                    className="flex-1 py-2.5 text-sm font-bold bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-[var(--ts-text-primary)] rounded-xl"
                  >
                    {anulando ? "Anulando..." : "Anular Factura"}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* ── Modal Devolución Parcial ── */}
      {devolviendoModal && selected && (
        <div
          className="fixed inset-0 z-[60] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setDevolviendoModal(false)}
        >
          <form
            onSubmit={handleConfirmarDevolucion}
            onClick={(e) => e.stopPropagation()}
            className="bg-[var(--ts-surface)] border border-[var(--ts-border)] rounded-2xl shadow-2xl max-w-md w-full p-5 space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-[var(--ts-border)] pb-3">
              <div className="flex items-center gap-2">
                <RotateCcw className="w-5 h-5 text-amber-400" />
                <div>
                  <h3 className="text-sm font-extrabold text-[var(--ts-text-primary)]">
                    Devolución Parcial — {selected.numero_factura}
                  </h3>
                  <p className="text-[11px] text-[var(--ts-text-muted)]">
                    Selecciona las unidades que regresan al inventario
                  </p>
                </div>
              </div>
              <button type="button" onClick={() => setDevolviendoModal(false)}>
                <X className="w-4 h-4 text-[var(--ts-text-muted)]" />
              </button>
            </div>

            <div className="space-y-2 max-h-56 overflow-y-auto">
              {detalles.map((d) => {
                const maxCant = Number(d.cantidad || 1);
                const cantDev = Number(devolucionCantidades[d.id] || 0);
                return (
                  <div
                    key={d.id}
                    className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-[var(--ts-surface-2)] border border-[var(--ts-border)] text-xs"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-[var(--ts-text-primary)] truncate">{d.descripcion}</p>
                      <p className="text-[11px] text-[var(--ts-text-muted)]">
                        Facturado: {maxCant} · ${Number(d.precio_unitario || 0).toFixed(2)} c/u
                      </p>
                    </div>
                    <input
                      type="number"
                      min={0}
                      max={maxCant}
                      value={cantDev}
                      onChange={(e) =>
                        setDevolucionCantidades((prev) => ({
                          ...prev,
                          [d.id]: Math.min(maxCant, Math.max(0, Number(e.target.value) || 0)),
                        }))
                      }
                      className="w-16 h-8 px-2 rounded-lg bg-[var(--ts-surface)] border border-[var(--ts-border)] text-center font-bold"
                    />
                  </div>
                );
              })}
            </div>

            <div>
              <label className="block text-xs font-bold text-[var(--ts-text-secondary)] mb-1">
                Motivo de la devolución *
              </label>
              <input
                type="text"
                required
                value={motivoDevolucion}
                onChange={(e) => setMotivoDevolucion(e.target.value)}
                placeholder="Ej: Producto defectuoso, cambio de medida..."
                className="w-full h-9 px-3 rounded-lg bg-[var(--ts-surface-2)] border border-[var(--ts-border)] text-xs"
              />
            </div>

            <div className="flex justify-between items-center pt-2 border-t border-[var(--ts-border)] text-xs">
              <span className="text-[var(--ts-text-muted)]">Monto a acreditar / reintegrar:</span>
              <span className="font-black text-amber-400 text-sm">
                $
                {detalles
                  .reduce(
                    (s, d) => s + Number(devolucionCantidades[d.id] || 0) * Number(d.precio_unitario || 0),
                    0
                  )
                  .toFixed(2)}
              </span>
            </div>

            <div className="flex gap-2 justify-end">
              <button
                type="button"
                onClick={() => setDevolviendoModal(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold border border-[var(--ts-border)]"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={procesandoDevolucion || !motivoDevolucion.trim()}
                className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold disabled:opacity-50"
              >
                {procesandoDevolucion ? "Procesando..." : "Confirmar Devolución"}
              </button>
            </div>
          </form>
        </div>
      )}

    </div>
  );
}
