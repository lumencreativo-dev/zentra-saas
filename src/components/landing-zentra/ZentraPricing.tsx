import Link from "next/link";
import { Check, Sparkles } from "lucide-react";
import ScrollReveal from "./ScrollReveal";

const PLANES = [
  {
    id: "basico",
    nombre: "Básico",
    precio: 25,
    desc: "Ideal para comercios pequeños, abastos o emprendedores que quieren ordenar sus ventas.",
    destacado: false,
    features: [
      "Hasta 3 usuarios activos",
      "POS y Facturación rápida",
      "Control de Inventario",
      "Monitor de tasa BCV en vivo",
      "PDFs y tickets con tu logo y RIF",
    ],
  },
  {
    id: "pyme_pro",
    nombre: "PyME Pro",
    precio: 40,
    desc: "El favorito de ferreterías, repuestos y distribuidoras en crecimiento.",
    destacado: true,
    features: [
      "Hasta 10 usuarios activos",
      "Roles y Permisos granulares",
      "Kardex y Movimientos de almacén",
      "Proveedores & Registro de Compras",
      "Finanzas completas (CxC, CxP, Bancos/Cajas)",
      "CRM y Cotizaciones con seguimiento",
    ],
  },
  {
    id: "corporativo",
    nombre: "Corporativo",
    precio: 80,
    desc: "Para empresas consolidadas con alto volumen de operaciones y sucursales.",
    destacado: false,
    features: [
      "Usuarios ilimitados",
      "Múltiples sucursales y almacenes",
      "Todo lo incluido en PyME Pro",
      "Soporte prioritario dedicado",
      "Acompañamiento en migración de datos",
    ],
  },
];

export default function ZentraPricing() {
  return (
    <section id="precios" className="border-t border-slate-800/80 bg-slate-900/40 py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center mb-14">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-3.5 py-1 text-xs font-bold text-amber-300 mb-3">
            <Sparkles className="h-3.5 w-3.5" />
            Plan Fundadores · Precio especial para primeros clientes
          </div>
          <h2 className="text-3xl font-black tracking-tight text-white sm:text-4xl">
            Planes transparentes en USD
          </h2>
          <p className="mt-3 text-slate-400">
            Empieza gratis con tu periodo de prueba y elige el plan que mejor se adapte al tamaño de tu negocio.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-3 items-stretch">
          {PLANES.map((plan, idx) => (
            <ScrollReveal key={plan.id} delayMs={idx * 120} className="flex">
            <div
              className={`w-full relative flex flex-col justify-between rounded-2xl p-7 transition-all duration-300 hover:-translate-y-1.5 ${
                plan.destacado
                  ? "border-2 border-blue-500 bg-slate-900 shadow-2xl shadow-blue-900/35"
                  : "border border-slate-800 bg-slate-950/70 hover:border-slate-700"
              }`}
            >
              {plan.destacado && (
                <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 rounded-full bg-blue-600 px-3.5 py-1 text-[11px] font-bold uppercase tracking-wider text-white shadow">
                  Recomendado
                </span>
              )}

              <div>
                <div className="flex items-center justify-between">
                  <h3 className="text-xl font-bold text-white">{plan.nombre}</h3>
                  <span className="rounded-md bg-slate-800 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                    Plan Fundadores
                  </span>
                </div>
                <p className="mt-2 text-sm text-slate-400 min-h-[40px]">{plan.desc}</p>

                <div className="mt-6 flex items-baseline gap-1">
                  <span className="text-4xl font-black text-white">${plan.precio}</span>
                  <span className="text-sm text-slate-400">/ mes</span>
                </div>

                <ul className="mt-6 space-y-3 text-sm text-slate-300">
                  {plan.features.map((f, idx) => (
                    <li key={idx} className="flex items-start gap-2.5">
                      <Check className="h-4 w-4 shrink-0 text-emerald-400 mt-0.5" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-8">
                <Link
                  href={`/registro?plan=${plan.id}`}
                  className={`block w-full rounded-xl py-3 text-center text-sm font-bold transition-all ${
                    plan.destacado
                      ? "bg-blue-600 text-white hover:bg-blue-500 shadow-lg shadow-blue-600/25"
                      : "bg-slate-800 text-white hover:bg-slate-700"
                  }`}
                >
                  Comenzar con {plan.nombre}
                </Link>
              </div>
            </div>
            </ScrollReveal>
          ))}
        </div>
      </div>
    </section>
  );
}
