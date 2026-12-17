"use client";

import { useState, Suspense } from "react";
import Link from "next/link";
import { FileCheck, History, ShoppingBag, FileText } from "lucide-react";
import FacturadorWizard from "@/components/cotizador/FacturadorWizard";
import PosRapido from "@/components/cotizador/PosRapido";
import ProtectedView from "@/components/cotizador/ProtectedView";

export default function FacturacionPage() {
  const [modo, setModo] = useState<"pos" | "fiscal">("pos");

  return (
    <ProtectedView permiso="ventas.facturar" modulo="Facturación & POS">
      <div className="min-h-[calc(100vh-56px)] bg-[var(--ts-bg)]">
        <div className="bg-[var(--ts-surface-2)] border-b border-[var(--ts-border)]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-emerald-500/15 flex items-center justify-center">
                  <FileCheck className="w-5 h-5 text-emerald-500" />
                </div>
                <div>
                  <h1 className="text-xl font-bold text-[var(--ts-text-primary)] tracking-tight">
                    Ventas, POS Rápido & Facturación
                  </h1>
                  <p className="text-[var(--ts-text-muted)] text-xs">
                    Cobra por mostrador (ticket 80mm) o emite facturas fiscales desde cotizaciones.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <div className="inline-flex rounded-xl bg-[var(--ts-surface)] p-1 border border-[var(--ts-border)]">
                  <button
                    type="button"
                    onClick={() => setModo("pos")}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                      modo === "pos"
                        ? "bg-emerald-600 text-white"
                        : "text-[var(--ts-text-muted)] hover:text-[var(--ts-text-primary)]"
                    }`}
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    Venta Rápida (POS)
                  </button>
                  <button
                    type="button"
                    onClick={() => setModo("fiscal")}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                      modo === "fiscal"
                        ? "bg-blue-600 text-white"
                        : "text-[var(--ts-text-muted)] hover:text-[var(--ts-text-primary)]"
                    }`}
                  >
                    <FileText className="w-3.5 h-3.5" />
                    Facturación Fiscal
                  </button>
                </div>

                <Link
                  href="/historial-facturas"
                  className="flex items-center gap-2 bg-[var(--ts-surface)] hover:bg-[var(--ts-surface-2)] text-[var(--ts-text-primary)] text-xs font-bold px-3.5 py-2 rounded-xl transition-colors border border-[var(--ts-border)]"
                >
                  <History className="w-4 h-4" />
                  Historial
                </Link>
              </div>
            </div>
          </div>
        </div>

        <div className={`${modo === "pos" ? "max-w-7xl" : "max-w-4xl"} mx-auto px-4 sm:px-6 py-6`}>
          {modo === "pos" ? (
            <PosRapido />
          ) : (
            <Suspense fallback={<div className="p-8 text-center text-[var(--ts-text-muted)]">Cargando Facturador...</div>}>
              <FacturadorWizard />
            </Suspense>
          )}
        </div>
      </div>
    </ProtectedView>
  );
}
