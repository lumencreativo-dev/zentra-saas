"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Calculator,
  CheckCircle2,
  ChevronDown,
  Plus,
  Minus,
  Trash2,
  Sparkles,
  ArrowRight,
  XCircle,
} from "lucide-react";
import ScrollReveal from "./ScrollReveal";

const DEMO_ITEMS = [
  { id: "1", nombre: "Taladro Percutor 650W", precio: 48.0 },
  { id: "2", nombre: "Saco Cemento Gris 42.5kg", precio: 9.5 },
  { id: "3", nombre: "Tubo PVC 1/2\" x 3m", precio: 3.2 },
  { id: "4", nombre: "Juego Destornilladores 6pz", precio: 12.0 },
];

const RUBROS = [
  {
    id: "ferreteria",
    label: "Ferreterías",
    desc: "Control de medidas, marcas, combos de materiales, venta por metro/unidad y cotizaciones PDF para obras.",
    bullets: ["Variantes y medidas (1/2\", 3/4\")", "Cotizaciones con validez BCV", "Descuento de stock por sucursal"],
  },
  {
    id: "abasto",
    label: "Abastos & Bodegones",
    desc: "Cobro ultrarrápido con cámara del teléfono, vuelto mixto USD/Bs, control de lotes y alertas de vencimiento.",
    bullets: ["Escáner con cámara iPhone/Android", "Calculadora de vuelto USD ↔ Bs", "Alertas de productos por vencer"],
  },
  {
    id: "distribuidora",
    label: "Distribuidoras",
    desc: "Precios al mayor por cantidad, órdenes de compra, multi-almacén con traslados y cuentas por cobrar por cuotas.",
    bullets: ["Precios al mayor automáticos", "Órdenes de compra + CMP", "Libros SENIAT y retenciones TXT"],
  },
  {
    id: "servicios",
    label: "Empresas de Servicios",
    desc: "Tarifario por hora, punto o proyecto, CRM Pipeline arrastrable, link de aprobación online y seguimiento +5 días.",
    bullets: ["Pipeline Kanban con seguimiento", "Aprobación online por enlace", "Cláusulas editables en PDF"],
  },
];

const FAQS = [
  {
    q: "¿Cómo funciona la tasa BCV en Zentra?",
    a: "Zentra consulta automáticamente la tasa oficial BCV Dólar y Euro para mostrar precios, totales y vueltos en paralelo ($ y Bs), permitiéndote también usar una tasa manual si lo necesitas.",
  },
  {
    q: "¿Puedo usarlo desde mi iPhone, Android o tablet?",
    a: "Sí. Zentra es 100% web y funciona como App instalable (PWA). Incluso puedes usar la cámara de tu teléfono para escanear códigos de barra directo en el POS.",
  },
  {
    q: "¿Sirve para declarar ante el SENIAT en Venezuela?",
    a: "Sí. Genera Libro de Ventas y Libro de Compras en Excel con columnas fiscales (Base 16%, IVA, IGTF 3%, N° Control), comprobantes de retención IVA/ISLR en PDF y archivo TXT listo para el portal.",
  },
  {
    q: "¿Cómo pago mi mensualidad?",
    a: "Puedes reportar tu pago en Bolívares (Pago Móvil o Transferencia BBVA calculados a tasa BCV real) o en USDT vía Binance Pay directo desde tu panel.",
  },
];

export default function ZentraShowcase() {
  const [tasa, setTasa] = useState(42.5);
  const [cart, setCart] = useState<Array<{ id: string; nombre: string; precio: number; qty: number }>>([
    { id: "1", nombre: "Taladro Percutor 650W", precio: 48.0, qty: 1 },
    { id: "2", nombre: "Saco Cemento Gris 42.5kg", precio: 9.5, qty: 2 },
  ]);
  const [rubroActivo, setRubroActivo] = useState(RUBROS[0].id);
  const [faqOpen, setFaqOpen] = useState<number | null>(0);

  const addItem = (item: (typeof DEMO_ITEMS)[0]) => {
    setCart((prev) => {
      const idx = prev.findIndex((c) => c.id === item.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = { ...copy[idx], qty: copy[idx].qty + 1 };
        return copy;
      }
      return [...prev, { ...item, qty: 1 }];
    });
  };

  const totalUsd = cart.reduce((s, c) => s + c.precio * c.qty, 0);
  const totalBs = totalUsd * tasa;
  const rubroObj = RUBROS.find((r) => r.id === rubroActivo) || RUBROS[0];

  return (
    <section className="py-20 px-4 sm:px-6 max-w-7xl mx-auto space-y-24">
      {/* 1. Simulador POS + BCV Interactivo */}
      <ScrollReveal>
      <div className="rounded-3xl border border-slate-800 bg-slate-900/60 p-6 sm:p-10 grid lg:grid-cols-12 gap-8 items-center shadow-2xl shadow-blue-950/20">
        <div className="lg:col-span-5 space-y-4">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-500/15 text-blue-400 text-xs font-bold">
            <Sparkles className="w-3.5 h-3.5" /> Pruébalo en vivo sin registrarte
          </span>
          <h2 className="text-2xl sm:text-3xl font-black tracking-tight">
            Vende en Dólares y Bolívares sin calculadora aparte
          </h2>
          <p className="text-sm text-slate-400">
            Haz clic en los productos de prueba y ajusta la tasa BCV para ver cómo Zentra calcula al instante el ticket bimoneda de tus clientes.
          </p>
          <div className="flex items-center gap-3 pt-1">
            <label className="text-xs font-bold text-slate-300">Tasa BCV simulada:</label>
            <input
              type="number"
              step="0.1"
              value={tasa}
              onChange={(e) => setTasa(Math.max(1, parseFloat(e.target.value) || 42.5))}
              className="w-24 h-9 px-3 rounded-xl bg-slate-950 border border-slate-700 text-xs font-mono font-bold text-emerald-400"
            />
          </div>
          <Link
            href="/registro"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition"
          >
            Probar gratis 14 días <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="lg:col-span-7 grid sm:grid-cols-2 gap-4">
          <div className="space-y-2.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Toca para agregar al ticket</p>
            <div className="grid grid-cols-1 gap-2">
              {DEMO_ITEMS.map((it) => (
                <button
                  key={it.id}
                  type="button"
                  onClick={() => addItem(it)}
                  className="flex items-center justify-between p-3 rounded-xl bg-slate-950 border border-slate-800 hover:border-blue-500 text-left transition"
                >
                  <span className="text-xs font-bold text-slate-100">{it.nombre}</span>
                  <span className="text-xs font-mono font-black text-emerald-400">${it.precio.toFixed(2)}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl bg-slate-950 border border-slate-800 p-4 flex flex-col justify-between space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <span className="text-xs font-bold flex items-center gap-1.5">
                  <Calculator className="w-4 h-4 text-blue-400" /> Ticket Simulado
                </span>
                <button type="button" onClick={() => setCart([])} className="text-[11px] text-slate-500 hover:text-rose-400 inline-flex items-center gap-1">
                  <Trash2 className="w-3 h-3" /> Limpiar
                </button>
              </div>
              {cart.length === 0 ? (
                <p className="text-xs text-slate-500 py-6 text-center">Toca un producto de la izquierda</p>
              ) : (
                <div className="space-y-1.5 max-h-40 overflow-y-auto">
                  {cart.map((c) => (
                    <div key={c.id} className="flex items-center justify-between text-xs">
                      <span className="truncate flex-1 pr-2">{c.nombre}</span>
                      <div className="flex items-center gap-1.5">
                        <button type="button" onClick={() => setCart((p) => p.map((x) => (x.id === c.id ? { ...x, qty: x.qty - 1 } : x)).filter((x) => x.qty > 0))} className="p-0.5 rounded bg-slate-800">
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-4 text-center font-bold">{c.qty}</span>
                        <button type="button" onClick={() => addItem(c)} className="p-0.5 rounded bg-slate-800">
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="border-t border-slate-800 pt-3 space-y-1">
              <div className="flex justify-between text-sm font-black">
                <span>Total USD</span>
                <span className="text-emerald-400">${totalUsd.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-xs font-bold text-blue-400">
                <span>Total Bolívares (BCV)</span>
                <span>Bs. {totalBs.toLocaleString("es-VE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
      </ScrollReveal>

      {/* 2. Adaptado a tu Rubro */}
      <ScrollReveal>
      <div className="space-y-6">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <h2 className="text-2xl sm:text-3xl font-black">Diseñado para cada tipo de negocio</h2>
          <p className="text-sm text-slate-400">Al registrarte, Zentra preconfigura tus categorías, unidades y flujos según tu industria.</p>
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          {RUBROS.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setRubroActivo(r.id)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
                rubroActivo === r.id ? "bg-blue-600 text-white" : "bg-slate-900 border border-slate-800 text-slate-400 hover:text-white"
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
        <div key={rubroActivo} className="max-w-3xl mx-auto rounded-2xl border border-slate-800 bg-slate-900/70 p-6 space-y-4 animate-fade-up">
          <h3 className="text-lg font-black text-white">{rubroObj.label}</h3>
          <p className="text-sm text-slate-300">{rubroObj.desc}</p>
          <div className="grid sm:grid-cols-3 gap-3 pt-2">
            {rubroObj.bullets.map((b) => (
              <div key={b} className="flex items-center gap-2 text-xs font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-3">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{b}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
      </ScrollReveal>

      {/* 3. Comparativa Zentra vs Excel / Sistemas Tradicionales */}
      <ScrollReveal>
      <div className="rounded-3xl border border-slate-800 bg-slate-900/50 p-6 sm:p-8 space-y-5">
        <h2 className="text-xl sm:text-2xl font-black text-center">¿Por qué migrar de Excel o sistemas locales a Zentra?</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-800 text-slate-400 uppercase text-[10px]">
              <tr>
                <th className="py-3 px-4">Capacidad</th>
                <th className="py-3 px-4 text-center">Excel / Cuaderno</th>
                <th className="py-3 px-4 text-center">Sistema Local PC</th>
                <th className="py-3 px-4 text-center text-blue-400">Zentra ERP Cloud</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {[
                ["Acceso desde iPhone, Android y Laptop", false, false, true],
                ["Tasa BCV USD/EUR automática en vivo", false, false, true],
                ["Escáner de código de barras con cámara del celular", false, false, true],
                ["Libros SENIAT (Ventas/Compras) + Retenciones TXT", false, true, true],
                ["Control de Cajeros con PIN de Supervisor y Cierre Z", false, true, true],
              ].map(([label, excel, local, zentra], idx) => (
                <tr key={idx}>
                  <td className="py-3 px-4 font-semibold text-slate-200">{String(label)}</td>
                  <td className="py-3 px-4 text-center">{excel ? <CheckCircle2 className="w-4 h-4 text-emerald-400 mx-auto" /> : <XCircle className="w-4 h-4 text-slate-600 mx-auto" />}</td>
                  <td className="py-3 px-4 text-center">{local ? <CheckCircle2 className="w-4 h-4 text-emerald-400 mx-auto" /> : <XCircle className="w-4 h-4 text-slate-600 mx-auto" />}</td>
                  <td className="py-3 px-4 text-center">{zentra ? <CheckCircle2 className="w-4 h-4 text-blue-400 mx-auto" /> : <XCircle className="w-4 h-4 text-slate-600 mx-auto" />}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      </ScrollReveal>

      {/* 4. FAQ */}
      <ScrollReveal>
      <div className="max-w-3xl mx-auto space-y-4">
        <h2 className="text-2xl font-black text-center">Preguntas Frecuentes</h2>
        <div className="space-y-2.5">
          {FAQS.map((f, idx) => (
            <div key={idx} className="rounded-2xl border border-slate-800 bg-slate-900/70 overflow-hidden">
              <button
                type="button"
                onClick={() => setFaqOpen(faqOpen === idx ? null : idx)}
                className="w-full px-5 py-4 flex items-center justify-between text-left text-sm font-bold text-white"
              >
                <span>{f.q}</span>
                <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${faqOpen === idx ? "rotate-180" : ""}`} />
              </button>
              {faqOpen === idx && (
                <div className="px-5 pb-4 text-xs text-slate-300 leading-relaxed">{f.a}</div>
              )}
            </div>
          ))}
        </div>
      </div>
      </ScrollReveal>
    </section>
  );
}
