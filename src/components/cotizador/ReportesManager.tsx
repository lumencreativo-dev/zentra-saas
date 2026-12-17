"use client";

import { useState, useEffect } from "react";
import { FileSpreadsheet, Download, TrendingUp, Receipt, Truck, ShieldCheck, Printer } from "lucide-react";
import * as XLSX from "xlsx";
import { supabase, isSupabaseConfigured } from "@/lib/supabase/client";
import { isDemoMode, DEMO_FACTURAS, DEMO_COMPRAS } from "@/lib/demoData";
import { useEmpresa } from "@/hooks/useEmpresa";

interface RetencionRegistro {
  id: string;
  numero_comprobante: string;
  fecha: string;
  proveedor_nombre: string;
  proveedor_rif: string;
  numero_factura: string;
  numero_control: string;
  base_imponible: number;
  iva_facturado: number;
  pct_ret_iva: number;
  iva_retenido: number;
  pct_ret_islr: number;
  islr_retenido: number;
}

export default function ReportesManager() {
  const { empresa } = useEmpresa();
  const [tab, setTab] = useState<"ventas" | "compras" | "retenciones" | "pyl">("ventas");
  const [facturas, setFacturas] = useState<Array<{ id: string; numero_factura?: string; numero_control?: string; cliente_nombre?: string; cliente_rif?: string; total_usd?: number; total_bs?: number; igtf_usd?: number; estado?: string; created_at?: string }>>([]);
  const [compras, setCompras] = useState<Array<{ id: string; numero_factura?: string; numero_control?: string; fecha_compra?: string; condicion_pago?: string; total_usd?: number; proveedores?: { nombre?: string; rif?: string } | null }>>([]);
  const [retenciones, setRetenciones] = useState<RetencionRegistro[]>(() => {
    if (typeof window !== "undefined") {
      try {
        const raw = localStorage.getItem("zentra_retenciones_seniat");
        if (raw) return JSON.parse(raw);
      } catch {}
    }
    return [];
  });
  const [retCompraId, setRetCompraId] = useState("");
  const [retControl, setRetControl] = useState("00-000145");
  const [retPctIva, setRetPctIva] = useState(75);
  const [retPctIslr, setRetPctIslr] = useState(2);

  useEffect(() => {
    const cargar = async () => {
      if (isDemoMode()) {
        setFacturas(DEMO_FACTURAS);
        setCompras(DEMO_COMPRAS);
        return;
      }
      if (!isSupabaseConfigured) return;
      const [resF, resC] = await Promise.all([
        supabase.from("facturas").select("*").order("created_at", { ascending: false }).limit(200),
        supabase.from("compras").select("*, proveedores(nombre)").order("created_at", { ascending: false }).limit(200),
      ]);
      if (resF.data) setFacturas(resF.data);
      if (resC.data) setCompras(resC.data);
    };
    cargar();
  }, []);

  const totalVentas = facturas.filter((f) => f.estado !== "anulada").reduce((a, f) => a + Number(f.total_usd || 0), 0);
  const totalCompras = compras.reduce((a, c) => a + Number(c.total_usd || 0), 0);
  const utilidadBruta = totalVentas - totalCompras;

  const exportarLibroVentas = () => {
    const rows = facturas.map((f, idx) => {
      const total = Number(f.total_usd || 0);
      const igtf = Number(f.igtf_usd || 0);
      const baseMasIva = Math.max(0, total - igtf);
      const base = baseMasIva / 1.16;
      const iva = baseMasIva - base;
      const esAnulada = f.estado === "anulada";
      return {
        Nro_Operacion: idx + 1,
        Fecha: f.created_at ? new Date(f.created_at).toLocaleDateString("es-VE") : "",
        RIF_Cedula: f.cliente_rif || "V-00000000",
        Cliente_Razon_Social: f.cliente_nombre || "Consumidor Final",
        Tipo_Doc: f.estado === "devolucion_parcial" ? "NC" : "FAC",
        Nro_Factura: f.numero_factura || "",
        Nro_Control: f.numero_control || `00-${String(idx + 1).padStart(6, "0")}`,
        Ventas_Exentas_USD: 0,
        Base_Imponible_16_USD: esAnulada ? 0 : Number(base.toFixed(2)),
        Alicuota_Pct: "16%",
        IVA_16_USD: esAnulada ? 0 : Number(iva.toFixed(2)),
        IGTF_3_USD: esAnulada ? 0 : Number(igtf.toFixed(2)),
        Total_Ventas_USD: esAnulada ? 0 : Number(total.toFixed(2)),
        Total_Bs: esAnulada ? 0 : Number(f.total_bs || 0),
        Estado: f.estado || "pagada",
      };
    });
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Libro_Ventas_SENIAT");
    XLSX.writeFile(wb, `Libro_Ventas_SENIAT_${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  const exportarLibroCompras = () => {
    const rows = compras.map((c, idx) => {
      const tot = Number(c.total_usd || 0);
      const base = tot / 1.16;
      const iva = tot - base;
      const ret = retenciones.find((r) => r.numero_factura === c.numero_factura);
      return {
        Nro_Operacion: idx + 1,
        Fecha: c.fecha_compra || "",
        RIF_Proveedor: c.proveedores?.rif || "J-00000000-0",
        Proveedor: c.proveedores?.nombre || "Proveedor General",
        Nro_Factura: c.numero_factura || "",
        Nro_Control: c.numero_control || ret?.numero_control || `00-${String(idx + 1).padStart(6, "0")}`,
        Base_Imponible_16_USD: Number(base.toFixed(2)),
        IVA_16_USD: Number(iva.toFixed(2)),
        IVA_Retenido_USD: ret ? ret.iva_retenido : 0,
        ISLR_Retenido_USD: ret ? ret.islr_retenido : 0,
        Total_Compra_USD: Number(tot.toFixed(2)),
        Condicion: c.condicion_pago || "contado",
      };
    });
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Libro_Compras_SENIAT");
    XLSX.writeFile(wb, `Libro_Compras_SENIAT_${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  const handleEmitirRetencion = (e: React.FormEvent) => {
    e.preventDefault();
    const c = compras.find((x) => x.id === retCompraId);
    if (!c) return;
    const tot = Number(c.total_usd || 0);
    const base = tot / 1.16;
    const iva = tot - base;
    const ym = new Date().toISOString().slice(0, 7).replace("-", "");
    const corr = String(retenciones.length + 1).padStart(8, "0");
    const nuevo: RetencionRegistro = {
      id: `ret-${Date.now()}`,
      numero_comprobante: `${ym}${corr}`,
      fecha: new Date().toISOString().slice(0, 10),
      proveedor_nombre: c.proveedores?.nombre || "Proveedor General",
      proveedor_rif: c.proveedores?.rif || "J-00000000-0",
      numero_factura: c.numero_factura || "",
      numero_control: retControl,
      base_imponible: Number(base.toFixed(2)),
      iva_facturado: Number(iva.toFixed(2)),
      pct_ret_iva: retPctIva,
      iva_retenido: Number((iva * (retPctIva / 100)).toFixed(2)),
      pct_ret_islr: retPctIslr,
      islr_retenido: Number((base * (retPctIslr / 100)).toFixed(2)),
    };
    const next = [nuevo, ...retenciones];
    setRetenciones(next);
    try { localStorage.setItem("zentra_retenciones_seniat", JSON.stringify(next)); } catch {}
    setRetCompraId("");
  };

  const exportarTxtSeniat = () => {
    const rifAgente = (empresa.rif || "J000000000").replace(/-/g, "");
    const periodo = new Date().toISOString().slice(0, 7).replace("-", "");
    const lines = retenciones.map((r) =>
      [
        rifAgente,
        periodo,
        r.fecha,
        "C",
        "01",
        r.proveedor_rif.replace(/-/g, ""),
        r.numero_factura,
        r.numero_control,
        (r.base_imponible + r.iva_facturado).toFixed(2),
        r.base_imponible.toFixed(2),
        r.iva_retenido.toFixed(2),
        "0",
        r.numero_comprobante,
        "0.00",
        "16.00",
        "0",
      ].join("\t")
    );
    const blob = new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `RET_IVA_SENIAT_${periodo}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const imprimirComprobanteRetencion = (r: RetencionRegistro) => {
    const w = window.open("", "_blank", "width=780,height=650");
    if (!w) return;
    w.document.write(`
      <html><head><title>Comprobante ${r.numero_comprobante}</title>
      <style>body{font-family:Arial,sans-serif;padding:28px;font-size:12px;color:#111}table{width:100%;border-collapse:collapse;margin-top:14px}th,td{border:1px solid #ccc;padding:6px;text-align:left}.right{text-align:right}</style>
      </head><body>
      <h2>COMPROBANTE DE RETENCIÓN DE IVA / ISLR</h2>
      <p><strong>N° Comprobante:</strong> ${r.numero_comprobante} &nbsp;|&nbsp; <strong>Fecha:</strong> ${r.fecha}</p>
      <p><strong>Agente de Retención:</strong> ${empresa.nombre} (${empresa.rif || "J-00000000-0"})</p>
      <p><strong>Sujeto Retenido (Proveedor):</strong> ${r.proveedor_nombre} (${r.proveedor_rif})</p>
      <table><thead><tr><th>Factura</th><th>N° Control</th><th class="right">Base Imp.</th><th class="right">IVA 16%</th><th class="right">Ret. IVA (${r.pct_ret_iva}%)</th><th class="right">Ret. ISLR (${r.pct_ret_islr}%)</th></tr></thead>
      <tbody><tr><td>${r.numero_factura}</td><td>${r.numero_control}</td><td class="right">$${r.base_imponible.toFixed(2)}</td><td class="right">$${r.iva_facturado.toFixed(2)}</td><td class="right"><strong>$${r.iva_retenido.toFixed(2)}</strong></td><td class="right"><strong>$${r.islr_retenido.toFixed(2)}</strong></td></tr></tbody></table>
      <br/><br/><p>____________________________<br/>Firma y Sello Agente de Retención</p>
      <script>window.print();</script></body></html>
    `);
    w.document.close();
  };

  return (
    <div className="max-w-7xl mx-auto p-4 sm:p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-[var(--ts-text-primary)] flex items-center gap-2">
            <FileSpreadsheet className="w-6 h-6 text-emerald-500" />
            Reportes Gerenciales & Fiscales (SENIAT)
          </h1>
          <p className="text-xs text-[var(--ts-text-muted)] mt-1">
            Libro de Ventas, Libro de Compras y Estado de Resultados (P&L) exportables a Excel.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={exportarLibroVentas}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold"
          >
            <Download className="w-3.5 h-3.5" />
            Libro Ventas Excel
          </button>
          <button
            type="button"
            onClick={exportarLibroCompras}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold"
          >
            <Download className="w-3.5 h-3.5" />
            Libro Compras Excel
          </button>
        </div>
      </div>

      <div className="flex gap-2 border-b border-[var(--ts-border)] pb-2">
        <button
          type="button"
          onClick={() => setTab("ventas")}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold ${
            tab === "ventas" ? "bg-emerald-600 text-white" : "text-[var(--ts-text-muted)]"
          }`}
        >
          <Receipt className="w-3.5 h-3.5" />
          Libro de Ventas ({facturas.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("compras")}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold ${
            tab === "compras" ? "bg-blue-600 text-white" : "text-[var(--ts-text-muted)]"
          }`}
        >
          <Truck className="w-3.5 h-3.5" />
          Libro de Compras ({compras.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("retenciones")}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold ${
            tab === "retenciones" ? "bg-amber-600 text-white" : "text-[var(--ts-text-muted)]"
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5" />
          Retenciones IVA/ISLR ({retenciones.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("pyl")}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold ${
            tab === "pyl" ? "bg-purple-600 text-white" : "text-[var(--ts-text-muted)]"
          }`}
        >
          <TrendingUp className="w-3.5 h-3.5" />
          Estado de Resultados (P&L)
        </button>
      </div>

      {tab === "ventas" && (
        <div className="rounded-2xl border border-[var(--ts-border)] bg-[var(--ts-surface)] overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[var(--ts-surface-2)] text-[var(--ts-text-muted)] uppercase text-[10px]">
              <tr>
                <th className="px-4 py-3">Factura</th>
                <th className="px-4 py-3">Cliente</th>
                <th className="px-4 py-3">RIF</th>
                <th className="px-4 py-3 text-right">Base Imp.</th>
                <th className="px-4 py-3 text-right">IVA 16%</th>
                <th className="px-4 py-3 text-right">Total USD</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--ts-border)]">
              {facturas.map((f) => {
                const tot = Number(f.total_usd || 0);
                const base = tot / 1.16;
                return (
                  <tr key={f.id}>
                    <td className="px-4 py-3 font-mono font-bold">{f.numero_factura}</td>
                    <td className="px-4 py-3">{f.cliente_nombre}</td>
                    <td className="px-4 py-3 font-mono">{f.cliente_rif}</td>
                    <td className="px-4 py-3 text-right">${base.toFixed(2)}</td>
                    <td className="px-4 py-3 text-right">${(tot - base).toFixed(2)}</td>
                    <td className="px-4 py-3 text-right font-bold text-emerald-400">${tot.toFixed(2)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {tab === "compras" && (
        <div className="rounded-2xl border border-[var(--ts-border)] bg-[var(--ts-surface)] overflow-x-auto">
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
              {compras.map((c) => (
                <tr key={c.id}>
                  <td className="px-4 py-3 font-mono font-bold">{c.numero_factura}</td>
                  <td className="px-4 py-3">{c.proveedores?.nombre || "Proveedor"}</td>
                  <td className="px-4 py-3">{c.fecha_compra}</td>
                  <td className="px-4 py-3 uppercase">{c.condicion_pago}</td>
                  <td className="px-4 py-3 text-right font-bold">${Number(c.total_usd || 0).toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === "retenciones" && (
        <div className="space-y-4">
          <form
            onSubmit={handleEmitirRetencion}
            className="rounded-2xl border border-[var(--ts-border)] bg-[var(--ts-surface)] p-4 grid sm:grid-cols-5 gap-3 items-end text-xs"
          >
            <div className="sm:col-span-2">
              <label className="block text-[10px] font-bold uppercase text-[var(--ts-text-muted)] mb-1">
                Factura de Compra *
              </label>
              <select
                required
                value={retCompraId}
                onChange={(e) => setRetCompraId(e.target.value)}
                className="w-full h-9 px-2.5 rounded-lg bg-[var(--ts-surface-2)] border border-[var(--ts-border)]"
              >
                <option value="">Seleccionar compra...</option>
                {compras.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.numero_factura} — {c.proveedores?.nombre || "Proveedor"} (${Number(c.total_usd || 0).toFixed(2)})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase text-[var(--ts-text-muted)] mb-1">N° Control</label>
              <input
                type="text"
                value={retControl}
                onChange={(e) => setRetControl(e.target.value)}
                className="w-full h-9 px-2.5 rounded-lg bg-[var(--ts-surface-2)] border border-[var(--ts-border)] font-mono"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] font-bold uppercase text-[var(--ts-text-muted)] mb-1">Ret. IVA</label>
                <select
                  value={retPctIva}
                  onChange={(e) => setRetPctIva(Number(e.target.value))}
                  className="w-full h-9 px-2 rounded-lg bg-[var(--ts-surface-2)] border border-[var(--ts-border)]"
                >
                  <option value={75}>75%</option>
                  <option value={100}>100%</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-[var(--ts-text-muted)] mb-1">ISLR</label>
                <select
                  value={retPctIslr}
                  onChange={(e) => setRetPctIslr(Number(e.target.value))}
                  className="w-full h-9 px-2 rounded-lg bg-[var(--ts-surface-2)] border border-[var(--ts-border)]"
                >
                  <option value={0}>0%</option>
                  <option value={1}>1%</option>
                  <option value={2}>2%</option>
                  <option value={3}>3%</option>
                  <option value={5}>5%</option>
                </select>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                type="submit"
                className="flex-1 h-9 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-bold"
              >
                Emitir
              </button>
              {retenciones.length > 0 && (
                <button
                  type="button"
                  onClick={exportarTxtSeniat}
                  className="h-9 px-3 rounded-lg bg-slate-700 hover:bg-slate-600 text-white font-bold"
                  title="Descargar archivo TXT para portal SENIAT"
                >
                  TXT
                </button>
              )}
            </div>
          </form>

          <div className="rounded-2xl border border-[var(--ts-border)] bg-[var(--ts-surface)] overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[var(--ts-surface-2)] text-[var(--ts-text-muted)] uppercase text-[10px]">
                <tr>
                  <th className="px-4 py-3">Comprobante</th>
                  <th className="px-4 py-3">Proveedor</th>
                  <th className="px-4 py-3">Factura</th>
                  <th className="px-4 py-3 text-right">Ret. IVA</th>
                  <th className="px-4 py-3 text-right">Ret. ISLR</th>
                  <th className="px-4 py-3 text-right">Imprimir</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--ts-border)]">
                {retenciones.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-[var(--ts-text-muted)]">
                      No hay comprobantes de retención emitidos aún.
                    </td>
                  </tr>
                ) : (
                  retenciones.map((r) => (
                    <tr key={r.id}>
                      <td className="px-4 py-3 font-mono font-bold text-amber-400">{r.numero_comprobante}</td>
                      <td className="px-4 py-3">{r.proveedor_nombre} ({r.proveedor_rif})</td>
                      <td className="px-4 py-3 font-mono">{r.numero_factura}</td>
                      <td className="px-4 py-3 text-right font-bold">${r.iva_retenido.toFixed(2)} ({r.pct_ret_iva}%)</td>
                      <td className="px-4 py-3 text-right font-bold">${r.islr_retenido.toFixed(2)} ({r.pct_ret_islr}%)</td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => imprimirComprobanteRetencion(r)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-600/20 text-blue-400 font-bold"
                        >
                          <Printer className="w-3.5 h-3.5" /> PDF
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "pyl" && (
        <div className="rounded-2xl border border-[var(--ts-border)] bg-[var(--ts-surface)] p-6 max-w-xl space-y-4">
          <h2 className="text-base font-black">Estado de Resultados Simplificado (P&L)</h2>
          <div className="space-y-2.5 text-sm">
            <div className="flex justify-between py-2 border-b border-[var(--ts-border)]">
              <span className="text-[var(--ts-text-muted)]">(+) Ingresos por Ventas</span>
              <span className="font-bold text-emerald-400">${totalVentas.toFixed(2)}</span>
            </div>
            <div className="flex justify-between py-2 border-b border-[var(--ts-border)]">
              <span className="text-[var(--ts-text-muted)]">(-) Compras de Mercancía</span>
              <span className="font-bold text-amber-400">-${totalCompras.toFixed(2)}</span>
            </div>
            <div className="flex justify-between pt-2 text-base font-black">
              <span>Utilidad Bruta Estimada</span>
              <span className={utilidadBruta >= 0 ? "text-emerald-400" : "text-red-400"}>
                ${utilidadBruta.toFixed(2)}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
