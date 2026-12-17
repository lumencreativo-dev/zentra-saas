import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  TrendingUp,
  DollarSign,
  PackageCheck,
  ShieldCheck,
} from "lucide-react";

export default function ZentraHero() {
  return (
    <section className="relative overflow-hidden pt-14 pb-20 sm:pt-20 sm:pb-28">
      {/* Glow decorativo animado */}
      <div className="pointer-events-none absolute -top-24 left-1/2 h-[420px] w-[760px] rounded-full bg-gradient-to-r from-blue-600/20 via-cyan-500/15 to-indigo-600/20 blur-3xl animate-aura-pulse" />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          {/* Columna Izquierda: Propuesta de Valor */}
          <div className="lg:col-span-6 space-y-6 text-center lg:text-left animate-fade-up">
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-500/30 bg-blue-500/10 px-3.5 py-1.5 text-xs font-semibold text-blue-300">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              Diseñado para Ferreterías, Abastos, Comercios y Distribuidoras
            </div>

            <h1 className="text-4xl font-black tracking-tight text-white sm:text-5xl lg:text-6xl leading-[1.08]">
              Zentra: el centro de{" "}
              <span className="bg-gradient-to-r from-blue-400 via-cyan-300 to-indigo-400 bg-clip-text text-transparent">
                operaciones
              </span>{" "}
              de tu negocio
            </h1>

            <p className="mx-auto max-w-xl text-base text-slate-300 sm:text-lg lg:mx-0">
              Olvídate de los cuadernos y hojas de Excel desactualizadas. Controla tu{" "}
              <strong className="text-white">inventario en tiempo real</strong>, cobra rápido en{" "}
              <strong className="text-white">USD y Bolívares (tasa BCV al día)</strong> y mantén tus
              cuentas por cobrar y pagar en orden desde cualquier dispositivo.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3.5 pt-2">
              <Link
                href="/registro"
                className="group w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-600 animate-shimmer-btn px-6 py-3.5 text-sm font-bold text-white shadow-xl shadow-blue-600/30 hover:shadow-blue-500/50 hover:scale-[1.02] active:scale-[0.98] transition-all"
              >
                Crear cuenta gratis
                <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
              </Link>
              <a
                href="#precios"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900/70 px-6 py-3.5 text-sm font-semibold text-slate-200 hover:bg-slate-800 transition-all"
              >
                Ver planes desde $25/mes
              </a>
            </div>

            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-x-6 gap-y-2 pt-2 text-xs text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                Línea Blanca con tu logo y RIF
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                Tasa BCV / Paralelo en vivo
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                Sin instalaciones locales
              </span>
            </div>
          </div>

          {/* Columna Derecha: Mockup Visual del ERP */}
          <div className="lg:col-span-6 animate-fade-up delay-200">
            <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-5 shadow-2xl shadow-blue-950/40 backdrop-blur animate-float-slow">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
                <div className="flex items-center gap-2">
                  <span className="h-3 w-3 rounded-full bg-rose-500/80" />
                  <span className="h-3 w-3 rounded-full bg-amber-400/80" />
                  <span className="h-3 w-3 rounded-full bg-emerald-500/80" />
                  <span className="ml-2 text-xs font-semibold text-slate-400">
                    Ferretería El Progreso C.A. · Zentra ERP
                  </span>
                </div>
                <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-400 border border-emerald-500/30">
                  BCV En Vivo
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 mb-4">
                <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5">
                  <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
                    <span>Ventas del día</span>
                    <TrendingUp className="h-4 w-4 text-emerald-400" />
                  </div>
                  <p className="text-2xl font-black font-mono tabular-nums text-white">$1,840.50</p>
                  <p className="text-[11px] text-emerald-400 font-medium mt-0.5 tabular-nums">
                    +18.4% vs ayer · 42 tickets
                  </p>
                </div>

                <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5">
                  <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
                    <span>Valor de Inventario</span>
                    <PackageCheck className="h-4 w-4 text-blue-400" />
                  </div>
                  <p className="text-2xl font-black text-white">2,418 SKU</p>
                  <p className="text-[11px] text-amber-400 font-medium mt-0.5">
                    6 productos con stock bajo
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-300">
                  <span className="inline-flex items-center gap-1.5">
                    <DollarSign className="h-3.5 w-3.5 text-cyan-400" />
                    Últimos movimientos en caja
                  </span>
                  <span className="text-slate-500">Multimoneda</span>
                </div>
                {[
                  { item: "Venta POS #0482 · Taladro Percutor + Brocas", monto: "$128.00", tipo: "Pago Móvil / Bs" },
                  { item: "Abono CxC · Constructora Los Andes", monto: "$450.00", tipo: "Zelle" },
                  { item: "Compra Proveedor · Cemento Gris (50 sacos)", monto: "-$390.00", tipo: "Stock +50" },
                ].map((row, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between rounded-lg bg-slate-900/80 px-3 py-2 text-xs"
                  >
                    <div>
                      <p className="font-medium text-slate-200">{row.item}</p>
                      <p className="text-[10px] text-slate-500">{row.tipo}</p>
                    </div>
                    <span
                      className={`font-bold ${
                        row.monto.startsWith("-") ? "text-amber-400" : "text-emerald-400"
                      }`}
                    >
                      {row.monto}
                    </span>
                  </div>
                ))}
              </div>

              <div className="mt-4 flex items-center justify-between text-[11px] text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-blue-400" />
                  Tus datos aislados por empresa en la nube
                </span>
                <span className="text-blue-400 font-semibold">100% Web & Móvil</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
