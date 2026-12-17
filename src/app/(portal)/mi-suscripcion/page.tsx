"use client";

import { useState, useEffect } from "react";
import {
  CreditCard,
  Calendar,
  AlertTriangle,
  CheckCircle2,
  Send,
  RefreshCw,
  ShieldAlert,
  Clock,
  Copy,
  Upload,
  FileText,
  QrCode,
  ZoomIn,
  X,
} from "lucide-react";
import ProtectedView from "@/components/cotizador/ProtectedView";
import { useEmpresa } from "@/hooks/useEmpresa";
import {
  calcularEstadoCobranza,
  DATOS_PAGO_SAAS_DEFAULT,
  DatosPagoSaas,
} from "@/lib/saasBilling";
import { supabase, isSupabaseConfigured } from "@/lib/supabase/client";
import { isDemoMode, DEMO_PAGOS_SAAS } from "@/lib/demoData";

export default function MiSuscripcionPage() {
  const { empresa } = useEmpresa();
  const [tasaBcv, setTasaBcv] = useState<number>(0);
  const [cargandoTasa, setCargandoTasa] = useState(true);
  const [datosPago, setDatosPago] = useState<DatosPagoSaas>(DATOS_PAGO_SAAS_DEFAULT);
  const [metodo, setMetodo] = useState<"pago_movil" | "transferencia" | "binance" | "zelle">("pago_movil");
  const [referencia, setReferencia] = useState("");
  const [notas, setNotas] = useState("");
  const [comprobanteNombre, setComprobanteNombre] = useState<string | null>(null);
  const [comprobanteDataUrl, setComprobanteDataUrl] = useState<string | null>(null);
  const [copiadoTodo, setCopiadoTodo] = useState(false);
  const [qrZoom, setQrZoom] = useState<{ src: string; title: string } | null>(null);

  const [enviando, setEnviando] = useState(false);
  const [enviadoOk, setEnviadoOk] = useState(false);
  const [historial, setHistorial] = useState<Array<{
    id: string;
    monto_usd: number;
    monto_bs?: number;
    metodo: string;
    referencia: string;
    comprobante_url?: string;
    estado?: string;
    created_at: string;
  }>>([]);

  const cobranza = calcularEstadoCobranza(
    empresa.plan,
    empresa.fecha_corte,
    empresa.estado_suscripcion
  );

  const esBs = metodo === "pago_movil" || metodo === "transferencia";
  const montoBsExacto = tasaBcv > 0 ? Math.round(cobranza.totalPagarUsd * tasaBcv * 100) / 100 : 0;

  useEffect(() => {
    const cargar = async () => {
      setCargandoTasa(true);
      try {
        const res = await fetch("/api/tasas", { cache: "no-store" });
        if (res.ok) {
          const d = await res.json();
          const bcv = Number(d?.bcv?.promedio || d?.bcv?.precio || d?.bcv || 0);
          if (bcv > 0) setTasaBcv(bcv);
        }
      } catch {
        // ignorar
      } finally {
        setCargandoTasa(false);
      }

      try {
        const saved = localStorage.getItem("zentra_datos_pago_saas");
        if (saved) setDatosPago({ ...DATOS_PAGO_SAAS_DEFAULT, ...JSON.parse(saved) });
      } catch {
        // ignorar
      }

      if (isDemoMode()) {
        setHistorial(
          DEMO_PAGOS_SAAS.filter((p) => p.empresa_id === "demo-empresa-001").map((p) => ({
            ...p,
            estado: "aprobado",
          }))
        );
        return;
      }

      if (isSupabaseConfigured && empresa.id) {
        const [{ data: cfg }, { data: pags }] = await Promise.all([
          supabase.from("config_saas").select("valor").eq("clave", "datos_pago").maybeSingle(),
          supabase.from("pagos_saas").select("*").eq("empresa_id", empresa.id).order("created_at", { ascending: false }),
        ]);
        if (cfg?.valor) setDatosPago({ ...DATOS_PAGO_SAAS_DEFAULT, ...(cfg.valor as Partial<DatosPagoSaas>) });
        if (pags) setHistorial(pags);
      }
    };
    cargar();
  }, [empresa.id]);

  const handleComprobanteFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setComprobanteNombre(file.name);
    const reader = new FileReader();
    reader.onload = () => setComprobanteDataUrl(reader.result as string);
    reader.readAsDataURL(file);
  };

  const copiarTodosLosDatos = async () => {
    let texto = "";
    if (metodo === "pago_movil") {
      texto = `Pago Móvil Zentra\nBanco: ${datosPago.pagoMovilBanco}\nTeléfono: ${datosPago.pagoMovilTelefono}\nCédula/RIF: ${datosPago.pagoMovilCedula}\nMonto: Bs. ${montoBsExacto.toFixed(2)}`;
    } else if (metodo === "transferencia") {
      texto = `Transferencia Zentra\nBanco: ${datosPago.transferenciaBanco}\nCuenta: ${datosPago.transferenciaCuenta}\nTitular: ${datosPago.transferenciaTitular}\nMonto: Bs. ${montoBsExacto.toFixed(2)}`;
    } else if (metodo === "binance") {
      texto = `Binance Pay Zentra\nUsuario / ID: ${datosPago.binanceId}\nMonto: ${cobranza.totalPagarUsd.toFixed(2)} USDT`;
    } else {
      texto = `Zelle Zentra\nCorreo: ${datosPago.zelleCorreo}\nTitular: ${datosPago.zelleTitular}\nMonto: $${cobranza.totalPagarUsd.toFixed(2)} USD`;
    }
    try {
      await navigator.clipboard.writeText(texto);
      setCopiadoTodo(true);
      setTimeout(() => setCopiadoTodo(false), 2500);
    } catch {
      alert(texto);
    }
  };

  const handleReportarPago = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!referencia.trim()) return;
    setEnviando(true);
    try {
      const res = await fetch("/api/pagos-saas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          empresaId: empresa.id || "demo-empresa-001",
          montoUsd: cobranza.totalPagarUsd,
          montoBs: esBs ? montoBsExacto : 0,
          tasaBcv: esBs ? tasaBcv : 0,
          recargoUsd: cobranza.recargoUsd,
          metodo,
          referencia,
          comprobanteUrl: comprobanteDataUrl || "",
          notas,
        }),
      });
      if (res.ok) {
        setHistorial((prev) => [
          {
            id: `local-${Date.now()}`,
            monto_usd: cobranza.totalPagarUsd,
            monto_bs: esBs ? montoBsExacto : 0,
            metodo,
            referencia: referencia.trim(),
            comprobante_url: comprobanteDataUrl || undefined,
            estado: "por_verificar",
            created_at: new Date().toISOString(),
          },
          ...prev,
        ]);
        setReferencia("");
        setNotas("");
        setComprobanteNombre(null);
        setComprobanteDataUrl(null);
        setEnviadoOk(true);
        setTimeout(() => setEnviadoOk(false), 5000);
      }
    } finally {
      setEnviando(false);
    }
  };

  return (
    <ProtectedView permiso="administracion.configuracion" modulo="Mi Suscripción y Pagos">
      <div className="max-w-5xl mx-auto p-4 sm:p-6 space-y-6">
        <div>
          <h1 className="text-2xl font-black text-[var(--ts-text-primary)] flex items-center gap-2">
            <CreditCard className="w-6 h-6 text-blue-500" />
            Mi Suscripción & Pagos Zentra
          </h1>
          <p className="text-xs text-[var(--ts-text-muted)] mt-1">
            Gestiona tu mensualidad, consulta la conversión automática a Bolívares (BCV real) y reporta tu pago con comprobante.
          </p>
        </div>

        {/* Estado actual y reglas */}
        <div
          className={`rounded-2xl border p-5 space-y-3 ${
            cobranza.estado === "suspendido"
              ? "border-red-500/40 bg-red-500/10"
              : cobranza.estado === "mora_con_recargo"
              ? "border-red-500/30 bg-red-500/5"
              : cobranza.estado === "en_gracia"
              ? "border-amber-500/30 bg-amber-500/10"
              : "border-emerald-500/30 bg-emerald-500/5"
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-sm font-black uppercase text-[var(--ts-text-primary)]">
                  Plan {empresa.plan.replace("_", " ")} (${cobranza.montoBaseUsd}/mes)
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-[var(--ts-surface)] border border-[var(--ts-border)]">
                  {cobranza.estado.replace(/_/g, " ")}
                </span>
              </div>
              <p className="text-xs text-[var(--ts-text-secondary)] flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5" />
                Fecha de corte:{" "}
                <strong>
                  {empresa.fecha_corte
                    ? new Date(empresa.fecha_corte).toLocaleDateString("es-VE")
                    : "Trial 14 días"}
                </strong>
              </p>
            </div>

            <div className="text-left sm:text-right">
              <p className="text-[11px] uppercase font-bold text-[var(--ts-text-muted)]">Total a Pagar</p>
              <p className="text-2xl font-black text-[var(--ts-text-primary)]">
                ${cobranza.totalPagarUsd.toFixed(2)} USD
              </p>
              <p className="text-xs font-bold text-blue-400">
                {cargandoTasa
                  ? "Consultando BCV en vivo..."
                  : tasaBcv > 0
                  ? `≈ Bs. ${montoBsExacto.toLocaleString("es-VE", { minimumFractionDigits: 2 })} (BCV: Bs. ${tasaBcv.toFixed(2)})`
                  : "Tasa BCV no disponible"}
              </p>
            </div>
          </div>

          <p className="text-xs font-semibold flex items-center gap-2">
            {cobranza.estado === "al_dia" ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : cobranza.estado === "suspendido" ? (
              <ShieldAlert className="w-4 h-4 text-red-400 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
            )}
            <span>{cobranza.mensaje}</span>
          </p>

          <div className="grid sm:grid-cols-3 gap-2 pt-2 border-t border-[var(--ts-border)] text-[11px] text-[var(--ts-text-muted)]">
            <div className="flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span><strong>Días 1-5 de atraso:</strong> Período de gracia sin recargo.</span>
            </div>
            <div className="flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 text-orange-400 shrink-0" />
              <span><strong>Días 6-9 de atraso:</strong> Multa automática del <strong>+5%</strong>.</span>
            </div>
            <div className="flex items-center gap-1.5">
              <ShieldAlert className="w-3.5 h-3.5 text-red-400 shrink-0" />
              <span><strong>Día 10+ de atraso:</strong> Suspensión automática del servicio.</span>
            </div>
          </div>
        </div>

        {/* Datos para transferir + QR + Reporte */}
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 rounded-2xl border border-[var(--ts-border)] bg-[var(--ts-surface)] p-5 space-y-4">
            <h2 className="text-sm font-bold">1. Selecciona cómo pagar</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {[
                { id: "pago_movil", label: "Pago Móvil (Bs)", enabled: Boolean(datosPago.pagoMovilTelefono) },
                { id: "transferencia", label: "Transferencia (Bs)", enabled: Boolean(datosPago.transferenciaCuenta) },
                { id: "binance", label: "Binance Pay (USDT)", enabled: Boolean(datosPago.binanceId) },
                { id: "zelle", label: "Zelle (USD)", enabled: Boolean(datosPago.zelleCorreo) },
              ]
                .filter((m) => m.enabled)
                .map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMetodo(m.id as typeof metodo)}
                    className={`py-2.5 px-3 rounded-xl text-xs font-bold border transition ${
                      metodo === m.id
                        ? "bg-blue-600 text-white border-blue-500"
                        : "bg-[var(--ts-surface-2)] border-[var(--ts-border)] text-[var(--ts-text-primary)]"
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
            </div>

            <div className="rounded-xl bg-[var(--ts-surface-2)] border border-[var(--ts-border)] p-4 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <p className="font-bold text-blue-400 uppercase text-[11px]">
                  Datos de la cuenta receptora:
                </p>
                <button
                  type="button"
                  onClick={copiarTodosLosDatos}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-bold transition"
                >
                  {copiadoTodo ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiadoTodo ? "¡Datos Copiados!" : "Copiar Datos"}
                </button>
              </div>

              {metodo === "pago_movil" && (
                <div className="space-y-3">
                  <div className="space-y-1">
                    <p><strong>Banco:</strong> {datosPago.pagoMovilBanco}</p>
                    <p><strong>Teléfono:</strong> {datosPago.pagoMovilTelefono}</p>
                    <p><strong>Cédula / RIF:</strong> {datosPago.pagoMovilCedula}</p>
                    <p className="pt-1 font-bold text-emerald-400 text-sm">
                      Monto exacto: {tasaBcv > 0 ? `Bs. ${montoBsExacto.toLocaleString("es-VE", { minimumFractionDigits: 2 })}` : "Cargando BCV..."}
                    </p>
                  </div>
                  <div className="pt-2 border-t border-[var(--ts-border)] flex flex-col items-center gap-1.5">
                    <span className="text-[10px] font-bold uppercase text-[var(--ts-text-muted)] flex items-center gap-1">
                      <QrCode className="w-3.5 h-3.5 text-blue-400" />
                      Escanea con BBVA Dinero Rápido
                    </span>
                    <button
                      type="button"
                      onClick={() => setQrZoom({ src: "/qr/bbva-qr.jpg", title: "QR Dinero Rápido BBVA Provincial" })}
                      className="group relative w-44 h-44 rounded-xl border border-[var(--ts-border)] bg-white overflow-hidden cursor-zoom-in shadow-sm"
                    >
                      <img
                        src="/qr/bbva-qr.jpg"
                        alt="QR Pago Móvil BBVA"
                        className="w-full h-full object-cover object-center scale-110"
                      />
                      <span className="absolute inset-x-0 bottom-0 bg-black/70 text-white text-[10px] font-bold py-1 flex items-center justify-center gap-1 opacity-90 group-hover:opacity-100">
                        <ZoomIn className="w-3 h-3" /> Toca para ampliar
                      </span>
                    </button>
                  </div>
                </div>
              )}

              {metodo === "transferencia" && (
                <div className="space-y-1">
                  <p><strong>Banco:</strong> {datosPago.transferenciaBanco}</p>
                  <p><strong>Cuenta:</strong> <span className="font-mono">{datosPago.transferenciaCuenta}</span></p>
                  <p><strong>Titular:</strong> {datosPago.transferenciaTitular}</p>
                  <p className="pt-2 font-bold text-emerald-400 text-sm">
                    Monto exacto: {tasaBcv > 0 ? `Bs. ${montoBsExacto.toLocaleString("es-VE", { minimumFractionDigits: 2 })}` : "Cargando BCV..."}
                  </p>
                </div>
              )}

              {metodo === "binance" && (
                <div className="space-y-3">
                  <div className="space-y-1">
                    <p><strong>Binance ID / Usuario:</strong> {datosPago.binanceId}</p>
                    <p className="pt-1 font-bold text-emerald-400 text-sm">
                      Monto exacto: {cobranza.totalPagarUsd.toFixed(2)} USDT
                    </p>
                  </div>
                  <div className="pt-2 border-t border-[var(--ts-border)] flex flex-col items-center gap-1.5">
                    <span className="text-[10px] font-bold uppercase text-[var(--ts-text-muted)] flex items-center gap-1">
                      <QrCode className="w-3.5 h-3.5 text-amber-400" />
                      Escanea con tu App de Binance
                    </span>
                    <button
                      type="button"
                      onClick={() => setQrZoom({ src: "/qr/binance-qr.jpg", title: "QR Binance Pay — Saehgang" })}
                      className="group relative w-44 h-44 rounded-xl border border-[var(--ts-border)] bg-white overflow-hidden cursor-zoom-in shadow-sm"
                    >
                      <img
                        src="/qr/binance-qr.jpg"
                        alt="QR Binance Pay Saehgang"
                        className="w-full h-full object-cover object-center scale-125"
                      />
                      <span className="absolute inset-x-0 bottom-0 bg-black/70 text-white text-[10px] font-bold py-1 flex items-center justify-center gap-1 opacity-90 group-hover:opacity-100">
                        <ZoomIn className="w-3 h-3" /> Toca para ampliar
                      </span>
                    </button>
                  </div>
                </div>
              )}

              {metodo === "zelle" && (
                <div className="space-y-1">
                  <p><strong>Correo Zelle:</strong> {datosPago.zelleCorreo}</p>
                  <p><strong>Titular:</strong> {datosPago.zelleTitular}</p>
                  <p className="pt-2 font-bold text-emerald-400 text-sm">
                    Monto exacto: ${cobranza.totalPagarUsd.toFixed(2)} USD
                  </p>
                </div>
              )}
            </div>
          </div>

          <form
            onSubmit={handleReportarPago}
            className="lg:col-span-6 rounded-2xl border border-[var(--ts-border)] bg-[var(--ts-surface)] p-5 space-y-4 h-fit"
          >
            <h2 className="text-sm font-bold">2. Reportar tu comprobante</h2>

            <div>
              <label className="block text-xs font-semibold text-[var(--ts-text-muted)] mb-1">
                Número de Referencia / Confirmación *
              </label>
              <input
                type="text"
                required
                value={referencia}
                onChange={(e) => setReferencia(e.target.value)}
                placeholder="Ej. 00482910 o BIN-19283"
                className="w-full h-10 px-3 rounded-xl bg-[var(--ts-surface-2)] border border-[var(--ts-border)] text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--ts-text-muted)] mb-1.5">
                Captura de pantalla o PDF del comprobante *
              </label>
              <label className="flex items-center gap-3 p-3.5 rounded-xl border border-dashed border-[var(--ts-border)] bg-[var(--ts-surface-2)] hover:border-blue-500 cursor-pointer transition">
                <div className="w-9 h-9 rounded-lg bg-blue-500/15 text-blue-400 flex items-center justify-center shrink-0">
                  {comprobanteNombre?.endsWith(".pdf") ? (
                    <FileText className="w-4 h-4" />
                  ) : (
                    <Upload className="w-4 h-4" />
                  )}
                </div>
                <div className="min-w-0 flex-1 text-xs">
                  <p className="font-semibold text-[var(--ts-text-primary)] truncate">
                    {comprobanteNombre || "Subir captura (JPG, PNG) o comprobante PDF"}
                  </p>
                  <p className="text-[11px] text-[var(--ts-text-muted)]">
                    Haz clic para adjuntar el capture de tu transferencia
                  </p>
                </div>
                <input
                  type="file"
                  accept="image/*,application/pdf"
                  onChange={handleComprobanteFile}
                  className="hidden"
                />
              </label>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--ts-text-muted)] mb-1">
                Nota adicional (opcional)
              </label>
              <textarea
                rows={2}
                value={notas}
                onChange={(e) => setNotas(e.target.value)}
                placeholder="Banco emisor o titular de la cuenta..."
                className="w-full p-3 rounded-xl bg-[var(--ts-surface-2)] border border-[var(--ts-border)] text-sm"
              />
            </div>

            {enviadoOk && (
              <div className="rounded-xl bg-emerald-500/15 border border-emerald-500/30 p-3 text-xs text-emerald-400 font-semibold">
                ¡Pago reportado con comprobante! Nuestro equipo lo verificará para extender tu servicio +30 días.
              </div>
            )}

            <button
              type="submit"
              disabled={enviando}
              className="w-full h-11 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {enviando ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              {enviando ? "Enviando..." : "Reportar Pago"}
            </button>
          </form>
        </div>

        {/* Historial */}
        <div className="rounded-2xl border border-[var(--ts-border)] bg-[var(--ts-surface)] overflow-x-auto">
          <div className="p-4 border-b border-[var(--ts-border)]">
            <h3 className="text-sm font-bold">Historial de Pagos Reportados</h3>
          </div>
          <table className="w-full text-left text-xs">
            <thead className="bg-[var(--ts-surface-2)] text-[var(--ts-text-muted)] uppercase text-[10px]">
              <tr>
                <th className="px-4 py-3">Fecha</th>
                <th className="px-4 py-3">Método</th>
                <th className="px-4 py-3">Referencia</th>
                <th className="px-4 py-3">Comprobante</th>
                <th className="px-4 py-3">Monto</th>
                <th className="px-4 py-3">Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--ts-border)]">
              {historial.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-[var(--ts-text-muted)]">
                    Aún no hay pagos reportados.
                  </td>
                </tr>
              ) : (
                historial.map((h) => (
                  <tr key={h.id}>
                    <td className="px-4 py-3">{new Date(h.created_at).toLocaleDateString("es-VE")}</td>
                    <td className="px-4 py-3 uppercase">{h.metodo.replace("_", " ")}</td>
                    <td className="px-4 py-3 font-mono font-bold">{h.referencia}</td>
                    <td className="px-4 py-3">
                      {h.comprobante_url ? (
                        <a
                          href={h.comprobante_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-blue-400 hover:underline font-semibold"
                        >
                          Ver capture
                        </a>
                      ) : (
                        <span className="text-[var(--ts-text-muted)]">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 font-bold">
                      ${Number(h.monto_usd).toFixed(2)}
                      {h.monto_bs ? ` (Bs. ${Number(h.monto_bs).toFixed(2)})` : ""}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          h.estado === "aprobado"
                            ? "bg-emerald-500/15 text-emerald-400"
                            : "bg-amber-500/15 text-amber-400"
                        }`}
                      >
                        {(h.estado || "aprobado").replace("_", " ")}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Lightbox QR Ampliado */}
      {qrZoom && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setQrZoom(null)}
        >
          <div
            className="bg-[var(--ts-surface)] border border-[var(--ts-border)] rounded-2xl max-w-md w-full p-5 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[var(--ts-text-primary)]">{qrZoom.title}</h3>
              <button
                type="button"
                onClick={() => setQrZoom(null)}
                className="p-1.5 rounded-lg hover:bg-[var(--ts-surface-2)] text-[var(--ts-text-muted)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="bg-white rounded-xl p-3 flex items-center justify-center">
              <img src={qrZoom.src} alt={qrZoom.title} className="max-h-[70vh] w-auto object-contain rounded-lg" />
            </div>
            <p className="text-[11px] text-center text-[var(--ts-text-muted)]">
              Toca fuera de la imagen para cerrar
            </p>
          </div>
        </div>
      )}
    </ProtectedView>
  );
}
