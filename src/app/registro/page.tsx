"use client";

import { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Building2,
  User,
  Phone,
  Mail,
  FileBadge,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  Sparkles,
  Wallet,
  TrendingUp,
} from "lucide-react";
import { ZentraLogo } from "@/components/brand/ZentraLogo";
import { normalizarTelefono, normalizarDocumentoFiscal } from "@/lib/formatters";
import TurnstileWidget from "@/components/auth/TurnstileWidget";
import WorkspaceProvisioningLoader from "@/components/auth/WorkspaceProvisioningLoader";

const DOLORES_OPTIONS = [
  { id: "bcv", label: "La tasa BCV me descuadra los precios y vueltos" },
  { id: "inventario", label: "No tengo control real de mi inventario o lotes" },
  { id: "cajas", label: "Necesito controlar cajas, cajeros y cierres de turno" },
  { id: "cotizaciones", label: "Pierdo ventas por tardar en cotizar o hacer seguimiento" },
  { id: "seniat", label: "Quiero llevar libros SENIAT y retenciones sin estrés" },
];

const RUBROS = [
  { id: "Ferretería", label: "Ferretería / Materiales", cats: ["Herramientas", "Electricidad", "Plomería", "Construcción", "Pinturas"] },
  { id: "Abasto / Bodegón", label: "Abasto / Bodegón / Minimarket", cats: ["Víveres", "Bebidas", "Charcutería", "Limpieza", "Snacks"] },
  { id: "Distribuidora", label: "Distribuidora / Mayorista", cats: ["Mayor", "Paletas", "Importados", "Embalaje"] },
  { id: "Servicios / Taller", label: "Servicios / Taller / Proyectos", cats: ["Repuestos", "Insumos", "Accesorios"] },
];

const BANCOS_VENEZUELA = [
  "0102 — Banco de Venezuela",
  "0134 — Banesco",
  "0108 — BBVA Provincial",
  "0105 — Mercantil",
  "0191 — BNC (Banco Nacional de Crédito)",
  "0172 — Bancamiga",
  "0114 — Bancaribe",
  "0174 — Banplus",
  "0115 — Banco Exterior",
  "0151 — BFC (Banco Fondo Común)",
  "0163 — Banco del Tesoro",
  "0138 — Banco Plaza",
  "0128 — Banco Caroní",
  "0137 — Sofitasa",
  "0104 — Venezolano de Crédito",
  "0156 — 100% Banco",
  "0157 — DelSur",
  "0171 — Banco Activo",
  "0168 — Bancrecer",
  "0169 — R4 (Mi Banco)",
  "0175 — Banco Digital de los Trabajadores (Bicentenario)",
  "0177 — BANFANB",
  "0178 — N58 Banco Digital",
  "0146 — Bangente",
  "0166 — Banco Agrícola de Venezuela",
];

const CUENTAS_INICIALES = [
  { id: "banco_bs", label: "Banco Nacional (Bs)", tipo: "banco_bs", moneda: "VES" },
  { id: "efectivo_usd", label: "Efectivo USD (Caja)", tipo: "efectivo_usd", moneda: "USD" },
  { id: "binance", label: "Binance Pay (USDT)", tipo: "binance", moneda: "USD" },
  { id: "zelle", label: "Zelle (USD)", tipo: "zelle", moneda: "USD" },
];

const CANALES = [
  "Instagram",
  "TikTok",
  "YouTube",
  "Google",
  "Un amigo",
  "ChatGPT / IA",
  "Otro",
];

function SolicitudRegistroForm({ initialPlan }: { initialPlan: string }) {
  const [paso, setPaso] = useState<1 | 2 | 3 | 4 | 5>(1);

  // Pasos previos al registro (Metodología RIAL)
  const [dolores, setDolores] = useState<string[]>(["bcv"]);
  const [rubro, setRubro] = useState("Ferretería");
  const [tipoCuentaInicial, setTipoCuentaInicial] = useState("banco_bs");
  const [bancoSeleccionado, setBancoSeleccionado] = useState(BANCOS_VENEZUELA[0]);
  const [canalOrigen, setCanalOrigen] = useState("");
  const cuentaInicial =
    tipoCuentaInicial === "banco_bs"
      ? `${bancoSeleccionado} (Bs)`
      : (CUENTAS_INICIALES.find((c) => c.id === tipoCuentaInicial)?.label || "Efectivo USD (Caja)");

  // Paso final: Guardar control / Registro
  const [nombreDueno, setNombreDueno] = useState("");
  const [nombreNegocio, setNombreNegocio] = useState("");
  const [rif, setRif] = useState("");
  const [telefono, setTelefono] = useState("");
  const [email, setEmail] = useState("");
  const [plan, setPlan] = useState(initialPlan || "pyme_pro");
  const [modo, setModo] = useState<"trial" | "asistido">("trial");
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);

  const [loading, setLoading] = useState(false);
  const [provisioning, setProvisioning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [enviado, setEnviado] = useState(false);

  const toggleDolor = (id: string) => {
    setDolores((prev) =>
      prev.includes(id) ? prev.filter((d) => d !== id) : [...prev, id]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/solicitudes-saas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nombreDueno,
          nombreNegocio,
          rif,
          telefono,
          email,
          rubro,
          plan,
          turnstileToken,
          canalOrigen,
          dolores,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "No se pudo enviar la solicitud.");
      }

      if (modo === "trial") {
        setProvisioning(true);
        const rubroObj = RUBROS.find((r) => r.id === rubro) || RUBROS[0];
        const cuentaObj = CUENTAS_INICIALES.find((c) => c.id === tipoCuentaInicial) || CUENTAS_INICIALES[0];
        const trialEnd = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString();

        localStorage.setItem(
          "zentra_empresa_config",
          JSON.stringify({
            nombre: nombreNegocio.trim(),
            rif: rif.trim().toUpperCase(),
            telefono: telefono.trim(),
            email: email.trim(),
            plan,
            estado_suscripcion: "trial",
            fecha_corte: trialEnd,
            categorias_productos: rubroObj.cats,
          })
        );
        // Pre-cargar su primera cuenta bancaria / caja para que no vea la app vacía
        localStorage.setItem(
          "ts_cuentas_bancarias",
          JSON.stringify([
            {
              id: `c-${Date.now()}`,
              nombre: cuentaInicial,
              tipo: cuentaObj.tipo,
              moneda: cuentaObj.moneda,
              saldo: 0,
              titular: nombreNegocio.trim(),
              identificador: telefono.trim() || "Cuenta Principal",
            },
          ])
        );
        localStorage.setItem("zentra_demo_session", "1");
        await Promise.all([
          fetch("/api/auth/demo", { method: "POST" }),
          new Promise((r) => setTimeout(r, 2600)),
        ]);
        window.location.href = "/dashboard";
        return;
      }

      setEnviado(true);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Error al enviar solicitud.");
    } finally {
      setLoading(false);
    }
  };

  if (enviado) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-4">
        <div className="max-w-md w-full rounded-2xl border border-emerald-500/30 bg-slate-900 p-8 text-center space-y-4 shadow-2xl">
          <div className="w-14 h-14 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-7 h-7" />
          </div>
          <h1 className="text-xl font-black">¡Solicitud recibida con éxito!</h1>
          <p className="text-xs text-slate-300 leading-relaxed">
            Gracias, <strong>{nombreDueno}</strong>. Un asesor de <strong>Zentra</strong> se pondrá
            en contacto contigo al <strong>{telefono}</strong> para activar{" "}
            <strong>{nombreNegocio}</strong> y enviarte tu enlace especial de configuración inicial.
          </p>
          <div className="pt-2 flex flex-col gap-2">
            <Link
              href="/"
              className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-xs font-bold text-white transition"
            >
              Volver al inicio
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-4 py-10">
      <div className="w-full max-w-xl space-y-5">
        {/* Header + Barra de progreso */}
        <div className="text-center space-y-3">
          <Link href="/" className="inline-flex justify-center">
            <ZentraLogo size="md" variant="full" />
          </Link>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-bold text-slate-400 px-1">
              {paso > 1 ? (
                <button
                  type="button"
                  onClick={() => setPaso((p) => (p > 1 ? ((p - 1) as any) : p))}
                  className="inline-flex items-center gap-1 text-slate-300 hover:text-white"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Atrás
                </button>
              ) : (
                <span />
              )}
              <span>Paso {paso} de 5</span>
            </div>
            <div className="w-full h-2 rounded-full bg-slate-900 border border-slate-800 overflow-hidden">
              <div
                className="h-full bg-blue-600 transition-all duration-300"
                style={{ width: `${(paso / 5) * 100}%` }}
              />
            </div>
          </div>
        </div>

        {/* Card Principal */}
        <div key={paso} className="rounded-2xl border border-slate-800 bg-slate-900/90 p-6 sm:p-8 shadow-2xl animate-step-enter">
          {/* PASO 1: ¿Qué te está pasando? */}
          {paso === 1 && (
            <div className="space-y-5">
              <div>
                <h1 className="text-xl font-black">¿Qué te está pasando hoy en tu negocio?</h1>
                <p className="text-xs text-slate-400 mt-1">
                  Elige lo que más te urge resolver. Zentra se adaptará automáticamente para ayudarte.
                </p>
              </div>
              <div className="space-y-2.5">
                {DOLORES_OPTIONS.map((d) => {
                  const active = dolores.includes(d.id);
                  return (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => toggleDolor(d.id)}
                      className={`w-full text-left p-3.5 rounded-xl border text-xs font-semibold flex items-center justify-between gap-3 transition ${
                        active
                          ? "bg-blue-600/15 border-blue-500 text-white"
                          : "bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700"
                      }`}
                    >
                      <span>{d.label}</span>
                      <span className={`w-5 h-5 rounded-full flex items-center justify-center border ${active ? "bg-blue-600 border-blue-500 text-white" : "border-slate-700"}`}>
                        {active && <CheckCircle2 className="w-3.5 h-3.5" />}
                      </span>
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={() => setPaso(2)}
                className="w-full h-11 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm flex items-center justify-center gap-2"
              >
                Continuar <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* PASO 2: Rubro y Primera Cuenta */}
          {paso === 2 && (
            <div className="space-y-5">
              <div>
                <h1 className="text-xl font-black">Prepara tu entorno en 10 segundos</h1>
                <p className="text-xs text-slate-400 mt-1">
                  Selecciona tu rubro y tu cuenta principal de cobro para que no empieces con la app vacía.
                </p>
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-300 block">¿Cuál es el rubro de tu empresa?</label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {RUBROS.map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => setRubro(r.id)}
                      className={`p-3 rounded-xl border text-left text-xs font-bold transition ${
                        rubro === r.id
                          ? "bg-blue-600/15 border-blue-500 text-white"
                          : "bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700"
                      }`}
                    >
                      {r.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="space-y-2.5">
                <label className="text-xs font-bold text-slate-300 block">Tu primera cuenta o caja receptora:</label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {CUENTAS_INICIALES.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setTipoCuentaInicial(c.id)}
                      className={`p-2.5 rounded-xl border text-left text-xs font-semibold flex items-center gap-2 transition ${
                        tipoCuentaInicial === c.id
                          ? "bg-emerald-500/15 border-emerald-500 text-emerald-300"
                          : "bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700"
                      }`}
                    >
                      <Wallet className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{c.label}</span>
                    </button>
                  ))}
                </div>
                {tipoCuentaInicial === "banco_bs" && (
                  <div className="pt-1">
                    <label className="block text-[11px] font-semibold text-emerald-400 mb-1">
                      Selecciona tu banco venezolano:
                    </label>
                    <select
                      value={bancoSeleccionado}
                      onChange={(e) => setBancoSeleccionado(e.target.value)}
                      className="w-full h-10 px-3 rounded-xl bg-slate-950 border border-emerald-500/40 text-xs font-semibold text-white focus:outline-none focus:border-emerald-500"
                    >
                      {BANCOS_VENEZUELA.map((b) => (
                        <option key={b} value={b}>{b}</option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => setPaso(3)}
                className="w-full h-11 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm flex items-center justify-center gap-2"
              >
                Continuar <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* PASO 3: ¿Cómo conociste Zentra? */}
          {paso === 3 && (
            <div className="space-y-5">
              <div>
                <h1 className="text-xl font-black">¿Cómo conociste Zentra?</h1>
                <p className="text-xs text-slate-400 mt-1">
                  Nos ayuda a seguir creando contenido útil para negocios como el tuyo.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                {CANALES.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => {
                      setCanalOrigen(c);
                      setPaso(4);
                    }}
                    className={`p-3.5 rounded-xl border text-xs font-bold transition ${
                      canalOrigen === c
                        ? "bg-blue-600/20 border-blue-500 text-white"
                        : "bg-slate-950 border-slate-800 text-slate-200 hover:border-blue-500/60"
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setPaso(4)}
                className="w-full py-2 text-xs text-slate-400 hover:text-white font-semibold"
              >
                Omitir este paso
              </button>
            </div>
          )}

          {/* PASO 4: Vista Previa de Valor antes del Registro */}
          {paso === 4 && (
            <div className="space-y-5">
              <div className="text-center space-y-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-400 text-xs font-bold">
                  <Sparkles className="w-3.5 h-3.5" /> ¡Tu entorno está listo!
                </span>
                <h1 className="text-xl font-black">Así arrancará tu centro de operaciones</h1>
                <p className="text-xs text-slate-400">
                  Ya preconfiguramos tu negocio para que empieces a vender y controlar hoy mismo sin pantallas vacías.
                </p>
              </div>

              <div className="rounded-2xl bg-slate-950 border border-slate-800 p-4 space-y-3 text-xs">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
                  <span className="font-bold text-slate-300">Rubro configurado</span>
                  <span className="font-extrabold text-blue-400">{rubro}</span>
                </div>
                <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
                  <span className="font-bold text-slate-300">Cuenta / Caja inicial</span>
                  <span className="font-extrabold text-emerald-400">{cuentaInicial}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-300 flex items-center gap-1.5">
                    <TrendingUp className="w-3.5 h-3.5 text-cyan-400" /> Sincronización BCV + Libros SENIAT
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 font-bold text-[10px]">
                    ACTIVO
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setPaso(5)}
                className="w-full h-11 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg"
              >
                Guardar mi configuración y Entrar <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* PASO 5: Registro Final (El registro va al final) */}
          {paso === 5 && (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <h1 className="text-xl font-black">Guarda tu control</h1>
                <p className="text-xs text-slate-400 mt-0.5">
                  Crea tu acceso para no perder esta configuración inicial.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-950 border border-slate-800 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setModo("trial")}
                  className={`py-2 rounded-lg transition ${modo === "trial" ? "bg-blue-600 text-white" : "text-slate-400 hover:text-white"}`}
                >
                  Probar Gratis 14 Días (Ya)
                </button>
                <button
                  type="button"
                  onClick={() => setModo("asistido")}
                  className={`py-2 rounded-lg transition ${modo === "asistido" ? "bg-blue-600 text-white" : "text-slate-400 hover:text-white"}`}
                >
                  Activación Asistida
                </button>
              </div>

              <div className="grid sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Tu nombre completo *</label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      value={nombreDueno}
                      onChange={(e) => setNombreDueno(e.target.value)}
                      placeholder="Ej. Carlos Mendoza"
                      className="w-full h-10 pl-9 pr-3 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Nombre del negocio *</label>
                  <div className="relative">
                    <Building2 className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      value={nombreNegocio}
                      onChange={(e) => setNombreNegocio(e.target.value)}
                      placeholder="Ej. Ferretería El Progreso"
                      className="w-full h-10 pl-9 pr-3 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">RIF / Cédula</label>
                  <div className="relative">
                    <FileBadge className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={rif}
                      onChange={(e) => setRif(e.target.value)}
                      onBlur={() => setRif(normalizarDocumentoFiscal(rif, "auto"))}
                      placeholder="J-40918273-5"
                      className="w-full h-10 pl-9 pr-3 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white uppercase focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">WhatsApp *</label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="tel"
                      required
                      value={telefono}
                      onChange={(e) => setTelefono(e.target.value)}
                      onBlur={() => setTelefono(normalizarTelefono(telefono))}
                      placeholder="+58 412-5550199"
                      className="w-full h-10 pl-9 pr-3 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Correo electrónico *</label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="gerencia@tuempresa.com"
                      className="w-full h-10 pl-9 pr-3 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Plan de interés</label>
                  <select
                    value={plan}
                    onChange={(e) => setPlan(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-blue-500"
                  >
                    <option value="basico">Básico — $25/mes</option>
                    <option value="pyme_pro">PyME Pro — $40/mes (Recomendado)</option>
                    <option value="corporativo">Corporativo — $80/mes</option>
                  </select>
                </div>
              </div>

              {error && (
                <div className="rounded-xl bg-red-500/15 border border-red-500/30 p-3 text-xs text-red-300">
                  {error}
                </div>
              )}

              <TurnstileWidget onToken={setTurnstileToken} />

              <button
                type="submit"
                disabled={loading}
                className="w-full h-11 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-blue-600/25 transition-all disabled:opacity-50"
              >
                {loading ? "Preparando tu espacio..." : modo === "trial" ? "Crear Espacio y Entrar Ahora" : "Solicitar Activación"}
                {!loading && <ArrowRight className="w-4 h-4" />}
              </button>
            </form>
          )}
        </div>

        <p className="text-center text-xs text-slate-400">
          ¿Ya tienes cuenta?{" "}
          <Link href="/login" className="text-blue-400 hover:text-blue-300 font-semibold">
            Inicia sesión aquí
          </Link>
        </p>
      </div>
      {provisioning && (
        <WorkspaceProvisioningLoader nombreNegocio={nombreNegocio} rubro={rubro} />
      )}
    </div>
  );
}

function RegistroContent() {
  const searchParams = useSearchParams();
  const initialPlan = searchParams.get("plan") || "pyme_pro";
  return <SolicitudRegistroForm initialPlan={initialPlan} />;
}

export default function RegistroPage() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center text-slate-400 text-xs">
        Cargando formulario...
      </div>
    );
  }

  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-950 flex items-center justify-center text-slate-400 text-xs">
          Cargando...
        </div>
      }
    >
      <RegistroContent />
    </Suspense>
  );
}
