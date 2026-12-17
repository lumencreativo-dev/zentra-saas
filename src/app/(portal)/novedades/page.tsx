"use client";

import { Sparkles, CheckCircle2, Rocket, ShieldCheck, ShoppingBag } from "lucide-react";

const VERSIONES = [
  {
    version: "v1.0.0 — Lanzamiento Zentra SaaS",
    fecha: "Noviembre 2026",
    items: [
      {
        icon: Rocket,
        titulo: "Arquitectura Multi-Tenant Línea Blanca",
        desc: "Cada empresa opera con sus datos aislados por RLS, logo propio, eslogan, color corporativo y PDFs personalizados.",
      },
      {
        icon: ShoppingBag,
        titulo: "Modo Venta Rápida (POS) + Ticket Térmico 80mm",
        desc: "Búsqueda instantánea por nombre, SKU o código de barras, cálculo automático USD/Bs con tasa BCV y corte de caja diario.",
      },
      {
        icon: CheckCircle2,
        titulo: "Proveedores, Compras y Kardex Auditable",
        desc: "Registro de facturas de compra que suman stock automáticamente, crean CxP si son a crédito y registran trazabilidad en Kardex.",
      },
      {
        icon: ShieldCheck,
        titulo: "Vista Guiada y Control de Roles",
        desc: "Mini tutorial interactivo la primera vez que abres cada módulo y permisos granulares por rol.",
      },
    ],
  },
];

export default function NovedadesPage() {
  return (
    <div className="max-w-4xl mx-auto p-4 sm:p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-black text-[var(--ts-text-primary)] flex items-center gap-2">
          <Sparkles className="w-6 h-6 text-cyan-500" />
          Novedades & Versiones de Zentra
        </h1>
        <p className="text-xs text-[var(--ts-text-muted)] mt-1">
          Historial de mejoras y nuevas funcionalidades de la plataforma.
        </p>
      </div>

      {VERSIONES.map((v) => (
        <div
          key={v.version}
          className="rounded-2xl border border-[var(--ts-border)] bg-[var(--ts-surface)] p-6 space-y-4"
        >
          <div className="flex items-center justify-between border-b border-[var(--ts-border)] pb-3">
            <h2 className="text-base font-black text-[var(--ts-text-primary)]">{v.version}</h2>
            <span className="text-xs font-semibold text-blue-400 bg-blue-500/10 px-3 py-1 rounded-full">
              {v.fecha}
            </span>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            {v.items.map((it, idx) => {
              const Icon = it.icon;
              return (
                <div
                  key={idx}
                  className="p-4 rounded-xl bg-[var(--ts-surface-2)] border border-[var(--ts-border)] space-y-1.5"
                >
                  <div className="flex items-center gap-2 text-xs font-bold text-[var(--ts-text-primary)]">
                    <Icon className="w-4 h-4 text-blue-500" />
                    {it.titulo}
                  </div>
                  <p className="text-xs text-[var(--ts-text-muted)] leading-relaxed">{it.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
