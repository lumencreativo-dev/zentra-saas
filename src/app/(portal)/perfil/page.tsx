import PerfilManager from "@/components/cotizador/PerfilManager";
import { UserCheck } from "lucide-react";

export const metadata = {
  title: "Mi Perfil | Zentra",
  description: "Perfil de usuario, insignias y datos de cuenta",
};

export default function PerfilPage() {
  return (
    <div className="min-h-[calc(100vh-140px)] bg-[var(--zentra-bg)]">
      {/* ── Banner/Header ── */}
      <div className="bg-[var(--zentra-surface-2)] border-b border-[var(--zentra-border)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-lg bg-[var(--zentra-primary-subtle)] flex items-center justify-center">
              <UserCheck className="w-5 h-5 text-[var(--zentra-primary)]" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-[var(--zentra-text-primary)] tracking-tight">Mi Perfil</h1>
              <p className="text-[var(--zentra-text-secondary)] text-sm">Gestiona tu identidad, credenciales e insignias en tu cuenta de Zentra.</p>
            </div>
          </div>
        </div>
      </div>

      {/* ── Contenedor principal ── */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <PerfilManager />
      </div>
    </div>
  );
}
