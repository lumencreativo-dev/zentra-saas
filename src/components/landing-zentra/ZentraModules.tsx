import {
  Receipt,
  Package,
  RefreshCw,
  Wallet,
  Users,
  Truck,
  Clock,
  FileSpreadsheet,
  Shield,
} from "lucide-react";
import ScrollReveal from "./ScrollReveal";

const BENEFICIOS = [
  {
    icon: Clock,
    title: "Cobra en segundos, sin enredos",
    desc: "Busca por nombre, SKU o lector de código de barras y calcula al instante el total en USD y Bolívares.",
  },
  {
    icon: Shield,
    title: "Tu marca al frente (Línea Blanca)",
    desc: "Cotizaciones, facturas PDF y tickets 80mm salen con tu logo, RIF, dirección y color corporativo.",
  },
  {
    icon: Users,
    title: "Control total de tu equipo",
    desc: "Define qué puede ver y hacer cada cajero, vendedor o encargado de almacén con permisos granulares.",
  },
];

const MODULOS = [
  {
    icon: Receipt,
    title: "Ventas & POS Rápido",
    desc: "Modo punto de venta ágil, cotizaciones convertibles a factura, tickets térmicos de 80mm y notas de entrega PDF.",
    color: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20",
  },
  {
    icon: Package,
    title: "Inventario & Kardex",
    desc: "Control de existencias por unidad, kg, metro, litro o caja. Trazabilidad auditable de entradas, salidas y ajustes.",
    color: "text-blue-400 bg-blue-500/10 border-blue-500/20",
  },
  {
    icon: RefreshCw,
    title: "Monitor BCV & Paralelo",
    desc: "Tasas cambiarias actualizadas en vivo para recalcular precios y cobros en Bolívares sin errores manuales.",
    color: "text-cyan-400 bg-cyan-500/10 border-cyan-500/20",
  },
  {
    icon: Wallet,
    title: "Cuentas por Cobrar y Pagar",
    desc: "Lleva el control exacto de créditos a clientes (CxC), deudas con proveedores (CxP), cajas, Zelle y bancos.",
    color: "text-amber-400 bg-amber-500/10 border-amber-500/20",
  },
  {
    icon: Truck,
    title: "Proveedores & Compras",
    desc: "Registra facturas de compra que suman stock automáticamente al inventario y generan cuentas por pagar si son a crédito.",
    color: "text-purple-400 bg-purple-500/10 border-purple-500/20",
  },
  {
    icon: FileSpreadsheet,
    title: "Reportes & Roles de Equipo",
    desc: "Dashboard con utilidad estimada, productos más vendidos, carga masiva desde Excel/CSV y control de accesos.",
    color: "text-rose-400 bg-rose-500/10 border-rose-500/20",
  },
];

export default function ZentraModules() {
  return (
    <>
      {/* Beneficios */}
      <section id="beneficios" className="border-t border-slate-800/80 bg-slate-900/30 py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-8 md:grid-cols-3">
            {BENEFICIOS.map((b, i) => {
              const Icon = b.icon;
              return (
                <ScrollReveal key={i} delayMs={i * 100} className="group flex gap-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400 group-hover:scale-110 group-hover:bg-blue-500/20 transition-all duration-300">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-white">{b.title}</h3>
                    <p className="mt-1 text-sm text-slate-400 leading-relaxed">{b.desc}</p>
                  </div>
                </ScrollReveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* Módulos Clave */}
      <section id="modulos" className="py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center mb-14">
            <span className="text-xs font-bold uppercase tracking-widest text-blue-400">
              Todo en un solo sistema
            </span>
            <h2 className="mt-2 text-3xl font-black tracking-tight text-white sm:text-4xl">
              Módulos pensados para el día a día comercial
            </h2>
            <p className="mt-3 text-slate-400">
              Desde una ferretería o abasto hasta una distribuidora con vendedores y múltiples cajas.
            </p>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {MODULOS.map((m, i) => {
              const Icon = m.icon;
              return (
                <ScrollReveal key={i} delayMs={i * 80}>
                  <div className="group h-full rounded-2xl border border-slate-800 bg-slate-900/60 p-6 hover:border-blue-500/40 hover:-translate-y-1.5 hover:shadow-xl hover:shadow-blue-950/30 transition-all duration-300">
                    <div
                      className={`mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl border group-hover:scale-110 group-hover:rotate-3 transition-transform duration-300 ${m.color}`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="text-lg font-bold text-white">{m.title}</h3>
                    <p className="mt-2 text-sm text-slate-400 leading-relaxed">{m.desc}</p>
                  </div>
                </ScrollReveal>
              );
            })}
          </div>
        </div>
      </section>
    </>
  );
}
