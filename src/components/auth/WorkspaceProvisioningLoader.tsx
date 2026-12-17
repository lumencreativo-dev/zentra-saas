"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Loader2, ShieldCheck, Database, Wallet, Sparkles } from "lucide-react";

const PASOS_PROVISION = [
  { icon: ShieldCheck, label: "Validando credenciales y seguridad Cloudflare..." },
  { icon: Database, label: "Creando espacio multi-tenant y roles de equipo..." },
  { icon: Wallet, label: "Configurando tu cuenta receptora y tasa BCV en vivo..." },
  { icon: Sparkles, label: "Preparando catálogo, POS móvil y libros SENIAT..." },
];

export default function WorkspaceProvisioningLoader({
  nombreNegocio,
  rubro,
}: {
  nombreNegocio: string;
  rubro: string;
}) {
  const [stepIdx, setStepIdx] = useState(0);

  useEffect(() => {
    const t = setInterval(() => {
      setStepIdx((prev) => (prev < PASOS_PROVISION.length - 1 ? prev + 1 : prev));
    }, 650);
    return () => clearInterval(t);
  }, []);

  const progress = Math.min(100, Math.round(((stepIdx + 1) / PASOS_PROVISION.length) * 100));

  return (
    <div className="fixed inset-0 z-[100] bg-[#060911]/95 backdrop-blur-xl flex items-center justify-center p-4 animate-fade-in">
      <div className="w-full max-w-md rounded-3xl border border-blue-500/30 bg-slate-900/90 p-7 sm:p-8 shadow-2xl shadow-blue-900/30 space-y-6 text-center">
        <div className="relative mx-auto w-16 h-16 flex items-center justify-center">
          <div className="absolute inset-0 rounded-2xl bg-blue-600/30 animate-ping" />
          <div className="relative w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white font-black text-2xl flex items-center justify-center shadow-lg">
            Z
          </div>
        </div>

        <div className="space-y-1.5">
          <h2 className="text-lg font-black text-white">
            Construyendo {nombreNegocio || "tu espacio Zentra"}
          </h2>
          <p className="text-xs text-slate-400">
            Rubro <span className="text-blue-400 font-semibold">{rubro}</span> · Por favor no cierres esta ventana
          </p>
        </div>

        <div className="w-full h-2 rounded-full bg-slate-950 border border-slate-800 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-blue-500 via-cyan-400 to-emerald-400 transition-all duration-500"
            style={{ width: `${progress}%` }}
          />
        </div>

        <div className="space-y-2.5 text-left">
          {PASOS_PROVISION.map((p, idx) => {
            const Icon = p.icon;
            const done = idx < stepIdx;
            const active = idx === stepIdx;
            return (
              <div
                key={p.label}
                className={`flex items-center gap-3 p-2.5 rounded-xl border text-xs transition-all duration-300 ${
                  done
                    ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                    : active
                    ? "bg-blue-600/15 border-blue-500/40 text-white scale-[1.01]"
                    : "bg-slate-950/60 border-slate-800/80 text-slate-500"
                }`}
              >
                {done ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                ) : active ? (
                  <Loader2 className="w-4 h-4 text-blue-400 animate-spin shrink-0" />
                ) : (
                  <Icon className="w-4 h-4 shrink-0 opacity-50" />
                )}
                <span className="font-semibold">{p.label}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
