"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Upload, Palette, Building2, ArrowRight, CheckCircle2 } from "lucide-react";
import { useEmpresa } from "@/hooks/useEmpresa";
import { supabase, isSupabaseConfigured } from "@/lib/supabase/client";
import { ZentraLogo } from "@/components/brand/ZentraLogo";

export default function OnboardingPage() {
  const router = useRouter();
  const { empresa, updateEmpresaLocal, refreshEmpresa } = useEmpresa();

  const [direccion, setDireccion] = useState(empresa.direccion || "");
  const [colorPrimario, setColorPrimario] = useState(empresa.color_primario || "#2563eb");
  const [logoPreview, setLogoPreview] = useState<string | null>(empresa.logo_url);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLogoFile(file);
    setLogoPreview(URL.createObjectURL(file));
  };

  const handleFinish = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      let uploadedUrl = empresa.logo_url;

      if (isSupabaseConfigured && empresa.id) {
        if (logoFile) {
          const ext = logoFile.name.split(".").pop() || "png";
          const path = `${empresa.id}/logo-${Date.now()}.${ext}`;
          const { error: upErr } = await supabase.storage
            .from("logos-empresas")
            .upload(path, logoFile, { upsert: true });

          if (!upErr) {
            const { data: pub } = supabase.storage.from("logos-empresas").getPublicUrl(path);
            uploadedUrl = pub.publicUrl;
          }
        }

        await supabase
          .from("empresas")
          .update({
            direccion: direccion.trim(),
            color_primario: colorPrimario,
            logo_url: uploadedUrl,
          })
          .eq("id", empresa.id);

        await refreshEmpresa();
      } else {
        updateEmpresaLocal({
          direccion: direccion.trim(),
          color_primario: colorPrimario,
          logo_url: uploadedUrl,
        });
      }

      router.push("/dashboard");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--zentra-bg)] text-[var(--zentra-text-primary)] flex flex-col items-center justify-center p-4">
      <div className="mb-6">
        <ZentraLogo variant="full" theme="auto" size="md" subtitle="ERP SaaS" />
      </div>
      <div className="w-full max-w-lg rounded-2xl border border-[var(--zentra-border)] bg-[var(--zentra-surface)] p-6 sm:p-8 shadow-[var(--zentra-shadow-lg)] space-y-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-500 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-black">Personaliza tu marca (Línea Blanca)</h1>
            <p className="text-xs text-[var(--zentra-text-secondary)]">
              Tu logo y color aparecerán en el portal, cotizaciones y facturas PDF.
            </p>
          </div>
        </div>

        <form onSubmit={handleFinish} className="space-y-5">
          <div>
            <label className="block text-xs font-semibold text-[var(--zentra-text-secondary)] mb-2">
              Logo de tu negocio (opcional)
            </label>
            <label className="flex items-center gap-4 p-4 rounded-xl border border-dashed border-[var(--zentra-border)] bg-[var(--zentra-surface-2)] hover:border-blue-500 cursor-pointer transition">
              {logoPreview ? (
                <img src={logoPreview} alt="Logo" className="h-12 w-12 rounded-lg object-contain bg-white p-1" />
              ) : (
                <div className="h-12 w-12 rounded-lg bg-[var(--zentra-surface)] border border-[var(--zentra-border)] flex items-center justify-center text-[var(--zentra-text-muted)]">
                  <Upload className="w-5 h-5" />
                </div>
              )}
              <div className="text-xs">
                <p className="font-semibold text-[var(--zentra-text-primary)]">Haz clic para subir tu logo</p>
                <p className="text-[var(--zentra-text-muted)]">PNG o JPG recomendado (máx. 2 MB)</p>
              </div>
              <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
            </label>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--zentra-text-secondary)] mb-1.5">
              Color corporativo
            </label>
            <div className="flex flex-wrap items-center gap-3">
              <Palette className="w-4 h-4 text-[var(--zentra-text-muted)]" />
              <input
                type="color"
                value={colorPrimario}
                onChange={(e) => setColorPrimario(e.target.value)}
                className="h-9 w-14 rounded cursor-pointer bg-transparent border-0"
              />
              <span className="text-xs font-mono tabular-nums text-[var(--zentra-text-secondary)]">{colorPrimario}</span>
              <div className="flex items-center gap-1.5 ml-auto">
                {["#2563eb", "#4f46e5", "#10b981", "#0ea5e9", "#0f172a"].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setColorPrimario(preset)}
                    className={`w-6 h-6 rounded-full border-2 transition ${
                      colorPrimario.toLowerCase() === preset ? "border-white ring-2 ring-blue-500 scale-110" : "border-transparent opacity-80 hover:opacity-100"
                    }`}
                    style={{ backgroundColor: preset }}
                    title={preset}
                  />
                ))}
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--zentra-text-secondary)] mb-1.5">
              Dirección fiscal del negocio
            </label>
            <div className="relative">
              <Building2 className="w-4 h-4 text-[var(--zentra-text-muted)] absolute left-3 top-3" />
              <textarea
                rows={2}
                value={direccion}
                onChange={(e) => setDireccion(e.target.value)}
                placeholder="Av. Bolívar, Local 12, Valencia, Carabobo"
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-[var(--zentra-surface-2)] border border-[var(--zentra-border)] text-sm text-[var(--zentra-text-primary)] placeholder-[var(--zentra-text-muted)] focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={() => router.push("/dashboard")}
              className="px-4 py-2.5 rounded-xl text-xs font-semibold text-[var(--zentra-text-secondary)] hover:text-[var(--zentra-text-primary)]"
            >
              Omitir por ahora
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[var(--zentra-primary)] hover:bg-[var(--zentra-primary-hover)] text-sm font-bold text-white transition"
            >
              {saving ? "Guardando..." : "Ir al Dashboard"}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
