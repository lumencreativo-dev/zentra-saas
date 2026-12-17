"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock, User, Eye, EyeOff, ArrowRight } from "lucide-react";
import { supabase, isSupabaseConfigured } from "@/lib/supabase/client";
import { ZentraLogo } from "@/components/brand/ZentraLogo";
import TurnstileWidget from "@/components/auth/TurnstileWidget";

export default function LoginPage() {
  const router = useRouter();
  const [usuario, setUsuario] = useState("");
  const [clave, setClave] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ usuario: usuario.trim(), clave, turnstileToken }),
      });

      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error || "Credenciales inválidas.");
        setLoading(false);
        return;
      }

      // Sincronizar sesión en el cliente Supabase del navegador
      try {
        localStorage.removeItem("zentra_demo_session");
      } catch {
        // ignorar
      }
      if (isSupabaseConfigured && data.user?.email) {
        await supabase.auth.signInWithPassword({
          email: data.user.email,
          password: clave,
        });
      }

      router.push("/dashboard");
      router.refresh();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Error de conexión con el servidor.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async () => {
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/demo", { method: "POST" });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error || "No se pudo iniciar el modo demo.");
        setLoading(false);
        return;
      }
      localStorage.setItem("zentra_demo_session", "1");
      window.location.href = "/dashboard";
    } catch {
      setError("Error al iniciar modo demo.");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--zentra-bg)] text-[var(--zentra-text-primary)] flex items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-96 h-96 bg-blue-600/10 dark:bg-blue-600/15 rounded-full blur-3xl" />
        <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-indigo-600/10 rounded-full blur-3xl" />
      </div>

      <div className="relative w-full max-w-sm">
        <div className="text-center mb-8">
          <Link href="/" className="inline-flex items-center justify-center">
            <ZentraLogo variant="full" theme="auto" size="lg" subtitle="ERP SaaS" />
          </Link>
          <p className="text-[var(--zentra-text-secondary)] text-xs mt-3">
            El centro de operaciones de tu negocio
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="bg-[var(--zentra-surface)] backdrop-blur-xl rounded-2xl border border-[var(--zentra-border)] shadow-[var(--zentra-shadow-lg)] p-6 space-y-4"
        >
          <div className="text-center pb-1">
            <h1 className="text-base font-bold text-[var(--zentra-text-primary)]">Iniciar Sesión</h1>
            <p className="text-xs text-[var(--zentra-text-secondary)] mt-0.5">
              Ingresa con tu correo o usuario de empresa
            </p>
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--zentra-text-secondary)] mb-1.5">
              Correo electrónico o usuario
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-[var(--zentra-text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={usuario}
                onChange={(e) => setUsuario(e.target.value)}
                placeholder="dueño@minegocio.com"
                required
                autoFocus
                className="w-full h-11 pl-10 pr-4 rounded-xl bg-[var(--zentra-surface-2)] border border-[var(--zentra-border)] text-[var(--zentra-text-primary)] placeholder-[var(--zentra-text-muted)] text-sm focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--zentra-text-secondary)] mb-1.5">
              Contraseña
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[var(--zentra-text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type={showPass ? "text" : "password"}
                value={clave}
                onChange={(e) => setClave(e.target.value)}
                placeholder="••••••••"
                required
                className="w-full h-11 pl-10 pr-10 rounded-xl bg-[var(--zentra-surface-2)] border border-[var(--zentra-border)] text-[var(--zentra-text-primary)] placeholder-[var(--zentra-text-muted)] text-sm focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition"
              />
              <button
                type="button"
                onClick={() => setShowPass(!showPass)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--zentra-text-muted)] hover:text-[var(--zentra-text-primary)] transition"
              >
                {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {error && (
            <div className="bg-red-500/10 border border-red-500/30 text-red-600 dark:text-red-300 text-xs font-medium px-3 py-2.5 rounded-xl text-center">
              {error}
            </div>
          )}

          <TurnstileWidget onToken={setTurnstileToken} />

          <button
            type="submit"
            disabled={loading}
            className="w-full h-11 bg-[var(--zentra-primary)] hover:bg-[var(--zentra-primary-hover)] text-white font-semibold text-sm rounded-xl transition-all shadow-lg shadow-blue-600/25 flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {loading ? "Verificando..." : "Entrar al Portal"}
            {!loading && <ArrowRight className="w-4 h-4" />}
          </button>

          {process.env.NODE_ENV !== "production" && (
            <button
              type="button"
              disabled={loading}
              onClick={handleDemoLogin}
              className="w-full h-10 bg-[var(--zentra-surface-2)] hover:opacity-90 border border-[var(--zentra-border)] text-[var(--zentra-text-primary)] font-semibold text-xs rounded-xl transition-all flex items-center justify-center gap-2"
            >
              Entrar como Empresa Demo (Ferretería El Progreso)
            </button>
          )}

          <div className="pt-2 text-center border-t border-[var(--zentra-border)]">
            <p className="text-xs text-[var(--zentra-text-secondary)]">
              ¿Aún no tienes cuenta para tu negocio?{" "}
              <Link href="/registro" className="text-[var(--zentra-primary)] hover:underline font-semibold">
                Crear cuenta gratis
              </Link>
            </p>
          </div>
        </form>
      </div>
    </div>
  );
}
