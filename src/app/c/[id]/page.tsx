"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { CheckCircle2, FileText, ShieldCheck } from "lucide-react";
import { supabase, isSupabaseConfigured } from "@/lib/supabase/client";
import { DEMO_COTIZACIONES } from "@/lib/demoData";

export default function PublicCotizacionPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id || "";
  const [cot, setCot] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [aprobada, setAprobada] = useState(false);
  const [aprobando, setAprobando] = useState(false);

  useEffect(() => {
    const cargar = async () => {
      setLoading(true);
      const demoMatch = DEMO_COTIZACIONES.find((c) => c.id === id);
      if (demoMatch) {
        const aprobadasLocal = JSON.parse(localStorage.getItem("zentra_cotizaciones_aprobadas") || "[]");
        const yaAprobada = demoMatch.estado === "aprobada" || aprobadasLocal.includes(id);
        setCot(demoMatch);
        setAprobada(yaAprobada);
        setLoading(false);
        return;
      }
      if (isSupabaseConfigured && id) {
        const { data } = await supabase
          .from("cotizaciones")
          .select("*, clientes(empresa, contacto, rif_cedula)")
          .eq("id", id)
          .maybeSingle();
        if (data) {
          setCot(data);
          setAprobada(data.estado === "aprobada" || data.estado === "facturada");
        }
      }
      setLoading(false);
    };
    cargar();
  }, [id]);

  const handleAprobar = async () => {
    if (!cot) return;
    setAprobando(true);
    try {
      if (isSupabaseConfigured && !cot.id.startsWith("demo-")) {
        await supabase.from("cotizaciones").update({ estado: "aprobada" }).eq("id", cot.id);
      }
      try {
        const prev = JSON.parse(localStorage.getItem("zentra_cotizaciones_aprobadas") || "[]");
        if (!prev.includes(cot.id)) {
          localStorage.setItem("zentra_cotizaciones_aprobadas", JSON.stringify([...prev, cot.id]));
        }
      } catch {}
      setAprobada(true);
    } finally {
      setAprobando(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center text-sm">
        Cargando cotización...
      </div>
    );
  }

  if (!cot) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-6 text-center">
        <div className="max-w-md space-y-2">
          <FileText className="w-10 h-10 text-slate-500 mx-auto" />
          <h1 className="text-lg font-bold">Cotización no encontrada</h1>
          <p className="text-xs text-slate-400">El enlace puede haber expirado o no ser válido.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-4">
      <div className="w-full max-w-lg rounded-2xl border border-slate-800 bg-slate-900 p-6 space-y-5 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-600 flex items-center justify-center font-black">Z</div>
            <div>
              <h1 className="text-sm font-black">Cotización {cot.numero_cotizacion}</h1>
              <p className="text-[11px] text-slate-400">Portal de Aprobación Online</p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-1 rounded-full bg-blue-500/15 text-blue-400">
            <ShieldCheck className="w-3.5 h-3.5" /> Documento Verificado
          </span>
        </div>

        <div className="space-y-1 text-xs">
          <p className="text-slate-400">Cliente</p>
          <p className="text-sm font-bold">{cot.clientes?.empresa || cot.clientes?.contacto || "Cliente"}</p>
          {cot.clientes?.rif_cedula && <p className="font-mono text-slate-400">{cot.clientes.rif_cedula}</p>}
        </div>

        <div className="rounded-xl bg-slate-950 border border-slate-800 p-4 flex items-center justify-between">
          <span className="text-xs text-slate-400 font-semibold">Total Cotizado</span>
          <span className="text-2xl font-black text-emerald-400">
            ${Number(cot.total_usd ?? cot.total ?? 0).toFixed(2)} USD
          </span>
        </div>

        {aprobada ? (
          <div className="p-4 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-bold flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-400" />
            <span>¡Cotización aprobada! Nuestro equipo ha sido notificado para proceder con la facturación.</span>
          </div>
        ) : (
          <button
            type="button"
            disabled={aprobando}
            onClick={handleAprobar}
            className="w-full h-11 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-bold transition disabled:opacity-50"
          >
            {aprobando ? "Aprobando..." : "Aprobar Cotización Online"}
          </button>
        )}
      </div>
    </div>
  );
}
