"use client";

import { useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  Building2,
  Upload,
  Palette,
  User,
  Users,
  Plus,
  Trash2,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  Sparkles,
} from "lucide-react";
import { normalizarTelefono, normalizarDocumentoFiscal } from "@/lib/formatters";

const LIMITES_PLAN: Record<string, { nombre: string; max: number }> = {
  basico: { nombre: "Básico ($25/mes)", max: 3 },
  pyme_pro: { nombre: "PyME Pro ($40/mes)", max: 10 },
  corporativo: { nombre: "Corporativo ($80/mes)", max: 999 },
};

interface UsuarioExtra {
  nombre: string;
  email: string;
  password: string;
  rol_id: string;
}

function ActivarWizard() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const token = searchParams.get("token") || "";
  const planParam = searchParams.get("plan") || "pyme_pro";
  const planInfo = LIMITES_PLAN[planParam] || LIMITES_PLAN.pyme_pro;

  const [step, setStep] = useState(1);

  // Paso 1: Marca & Datos
  const [nombreNegocio, setNombreNegocio] = useState(searchParams.get("negocio") || "");
  const [eslogan, setEslogan] = useState("");
  const [rif, setRif] = useState(searchParams.get("rif") || "");
  const [telefono, setTelefono] = useState(searchParams.get("tel") || "");
  const [direccion, setDireccion] = useState("");
  const [colorPrimario, setColorPrimario] = useState("#2563eb");
  const [logoPreview, setLogoPreview] = useState<string | null>(null);

  // Paso 2: Dueño Admin
  const [nombreDueno, setNombreDueno] = useState(searchParams.get("dueno") || "");
  const [emailDueno, setEmailDueno] = useState(searchParams.get("email") || "");
  const [passwordDueno, setPasswordDueno] = useState("");

  // Paso 3: Usuarios y Roles
  const [usuariosExtra, setUsuariosExtra] = useState<UsuarioExtra[]>([]);
  const [nuevoUser, setNuevoUser] = useState<UsuarioExtra>({
    nombre: "",
    email: "",
    password: "",
    rol_id: "vendedor",
  });

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [completado, setCompletado] = useState(false);

  const cuposRestantes = planInfo.max - 1 - usuariosExtra.length;

  const handleLogo = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setLogoPreview(reader.result as string);
    reader.readAsDataURL(file);
  };

  const agregarUsuario = () => {
    if (!nuevoUser.nombre || !nuevoUser.email || nuevoUser.password.length < 6) {
      setError("Completa nombre, correo y contraseña (mín. 6 caracteres) para el usuario.");
      return;
    }
    if (cuposRestantes <= 0) {
      setError(`Has alcanzado el límite de ${planInfo.max} usuarios de tu plan.`);
      return;
    }
    setError(null);
    setUsuariosExtra((prev) => [...prev, nuevoUser]);
    setNuevoUser({ nombre: "", email: "", password: "", rol_id: "vendedor" });
  };

  const handleFinalizar = async () => {
    setError(null);
    setSaving(true);
    try {
      const res = await fetch("/api/auth/activar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token,
          nombreNegocio,
          eslogan,
          rif,
          telefono,
          direccion,
          colorPrimario,
          logoDataUrl: logoPreview,
          plan: planParam,
          nombreDueno,
          emailDueno,
          passwordDueno,
          usuariosAdicionales: usuariosExtra,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || "Error al activar.");
      setCompletado(true);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Error al activar cuenta.");
    } finally {
      setSaving(false);
    }
  };

  if (completado) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-4">
        <div className="max-w-md w-full rounded-2xl border border-emerald-500/30 bg-slate-900 p-8 text-center space-y-4">
          <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto" />
          <h1 className="text-xl font-black">¡{nombreNegocio} ya está listo!</h1>
          <p className="text-xs text-slate-300">
            Tu ERP Línea Blanca fue configurado con tu marca, {1 + usuariosExtra.length} usuario(s) y tus cajas iniciales.
          </p>
          <button
            type="button"
            onClick={() => router.push("/login")}
            className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-xs font-bold"
          >
            Ir a Iniciar Sesión
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-4 py-10">
      <div className="w-full max-w-2xl space-y-6">
        <div className="flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-blue-600 text-white font-black flex items-center justify-center">
              Z
            </div>
            <div>
              <span className="font-black text-base">Activación Zentra ERP</span>
              <span className="block text-[11px] text-blue-400 font-semibold">
                Plan {planInfo.nombre} · {planInfo.max === 999 ? "Usuarios ilimitados" : `Hasta ${planInfo.max} usuarios`}
              </span>
            </div>
          </Link>
          <span className="text-xs font-bold px-3 py-1 rounded-full bg-slate-900 border border-slate-800">
            Paso {step} de 3
          </span>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-6 sm:p-8 space-y-5 shadow-2xl">
          {step === 1 && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-blue-400 text-xs font-bold uppercase">
                <Sparkles className="w-4 h-4" />
                Paso 1: Identidad de tu negocio (Línea Blanca)
              </div>

              <label className="flex items-center gap-4 p-4 rounded-xl border border-dashed border-slate-700 bg-slate-950/60 hover:border-blue-500 cursor-pointer">
                {logoPreview ? (
                  <img src={logoPreview} alt="Logo" className="h-14 w-14 rounded-lg object-contain bg-white p-1" />
                ) : (
                  <div className="h-14 w-14 rounded-lg bg-slate-800 flex items-center justify-center text-slate-400">
                    <Upload className="w-5 h-5" />
                  </div>
                )}
                <div className="text-xs">
                  <p className="font-bold text-slate-200">Subir logo de tu empresa</p>
                  <p className="text-slate-500">Aparecerá en el portal, tickets 80mm y PDFs</p>
                </div>
                <input type="file" accept="image/*" onChange={handleLogo} className="hidden" />
              </label>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Nombre de la empresa *</label>
                  <input
                    type="text"
                    required
                    value={nombreNegocio}
                    onChange={(e) => setNombreNegocio(e.target.value)}
                    placeholder="Ferretería El Progreso C.A."
                    className="w-full h-10 px-3 rounded-xl bg-slate-950 border border-slate-700 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Eslogan (opcional)</label>
                  <input
                    type="text"
                    value={eslogan}
                    onChange={(e) => setEslogan(e.target.value)}
                    placeholder="Todo para tu obra en un solo lugar"
                    className="w-full h-10 px-3 rounded-xl bg-slate-950 border border-slate-700 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">RIF</label>
                  <input
                    type="text"
                    value={rif}
                    onChange={(e) => setRif(e.target.value)}
                    onBlur={() => setRif(normalizarDocumentoFiscal(rif, "rif"))}
                    placeholder="J-12345678-9"
                    className="w-full h-10 px-3 rounded-xl bg-slate-950 border border-slate-700 text-sm uppercase"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Teléfono / WhatsApp *</label>
                  <input
                    type="tel"
                    required
                    value={telefono}
                    onChange={(e) => setTelefono(e.target.value)}
                    onBlur={() => setTelefono(normalizarTelefono(telefono))}
                    placeholder="0412-0000000"
                    className="w-full h-10 px-3 rounded-xl bg-slate-950 border border-slate-700 text-sm"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-3 items-end">
                <div className="sm:col-span-2">
                  <label className="block text-xs text-slate-300 mb-1">Dirección fiscal</label>
                  <input
                    type="text"
                    value={direccion}
                    onChange={(e) => setDireccion(e.target.value)}
                    placeholder="Av. Bolívar, Local 12, Valencia"
                    className="w-full h-10 px-3 rounded-xl bg-slate-950 border border-slate-700 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Color de marca</label>
                  <div className="flex items-center gap-2 h-10 px-3 rounded-xl bg-slate-950 border border-slate-700">
                    <Palette className="w-4 h-4 text-slate-400" />
                    <input
                      type="color"
                      value={colorPrimario}
                      onChange={(e) => setColorPrimario(e.target.value)}
                      className="h-6 w-10 bg-transparent border-0 cursor-pointer"
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={() => {
                    if (!nombreNegocio) {
                      setError("Ingresa el nombre de tu empresa.");
                      return;
                    }
                    setError(null);
                    setStep(2);
                  }}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-xs font-bold"
                >
                  Siguiente: Cuenta Principal
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-blue-400 text-xs font-bold uppercase">
                <User className="w-4 h-4" />
                Paso 2: Tu usuario Administrador (Dueño)
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Nombre completo *</label>
                  <input
                    type="text"
                    required
                    value={nombreDueno}
                    onChange={(e) => setNombreDueno(e.target.value)}
                    placeholder="Carlos Mendoza"
                    className="w-full h-10 px-3 rounded-xl bg-slate-950 border border-slate-700 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Correo de acceso *</label>
                  <input
                    type="email"
                    required
                    value={emailDueno}
                    onChange={(e) => setEmailDueno(e.target.value)}
                    placeholder="admin@minegocio.com"
                    className="w-full h-10 px-3 rounded-xl bg-slate-950 border border-slate-700 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Contraseña *</label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={passwordDueno}
                    onChange={(e) => setPasswordDueno(e.target.value)}
                    placeholder="Mínimo 6 caracteres"
                    className="w-full h-10 px-3 rounded-xl bg-slate-950 border border-slate-700 text-sm"
                  />
                </div>
              </div>

              <div className="flex justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-700 text-xs font-semibold"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Atrás
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!nombreDueno || !emailDueno || passwordDueno.length < 6) {
                      setError("Completa tu nombre, correo y contraseña (mín. 6 caracteres).");
                      return;
                    }
                    setError(null);
                    setStep(3);
                  }}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-xs font-bold"
                >
                  Siguiente: Equipo y Roles
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-blue-400 text-xs font-bold uppercase">
                  <Users className="w-4 h-4" />
                  Paso 3: Usuarios iniciales y Roles
                </div>
                <span className="text-[11px] font-bold text-emerald-400">
                  {planInfo.max === 999 ? "Cupos ilimitados" : `${cuposRestantes} cupos disponibles`}
                </span>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2.5">
                <p className="text-[11px] text-slate-400">
                  Agrega a tus cajeros, vendedores o encargados de almacén (también podrás hacerlo luego en Equipo & Roles).
                </p>
                <div className="grid sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    placeholder="Nombre del empleado"
                    value={nuevoUser.nombre}
                    onChange={(e) => setNuevoUser({ ...nuevoUser, nombre: e.target.value })}
                    className="h-9 px-3 rounded-lg bg-slate-900 border border-slate-700 text-xs"
                  />
                  <input
                    type="email"
                    placeholder="Correo electrónico"
                    value={nuevoUser.email}
                    onChange={(e) => setNuevoUser({ ...nuevoUser, email: e.target.value })}
                    className="h-9 px-3 rounded-lg bg-slate-900 border border-slate-700 text-xs"
                  />
                  <input
                    type="password"
                    placeholder="Contraseña inicial (mín 6)"
                    value={nuevoUser.password}
                    onChange={(e) => setNuevoUser({ ...nuevoUser, password: e.target.value })}
                    className="h-9 px-3 rounded-lg bg-slate-900 border border-slate-700 text-xs"
                  />
                  <div className="flex gap-2">
                    <select
                      value={nuevoUser.rol_id}
                      onChange={(e) => setNuevoUser({ ...nuevoUser, rol_id: e.target.value })}
                      className="flex-1 h-9 px-2.5 rounded-lg bg-slate-900 border border-slate-700 text-xs"
                    >
                      <option value="administrador">Administración & Finanzas</option>
                      <option value="vendedor">Asesor Comercial / Caja</option>
                      <option value="almacen">Encargado de Almacén</option>
                    </select>
                    <button
                      type="button"
                      onClick={agregarUsuario}
                      className="px-3 h-9 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-bold flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Añadir
                    </button>
                  </div>
                </div>
              </div>

              {usuariosExtra.length > 0 && (
                <div className="space-y-1.5">
                  {usuariosExtra.map((u, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs"
                    >
                      <div>
                        <span className="font-bold">{u.nombre}</span>{" "}
                        <span className="text-slate-400">({u.email})</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded-full bg-blue-500/15 text-blue-400 text-[10px] font-bold uppercase">
                          {u.rol_id}
                        </span>
                        <button
                          type="button"
                          onClick={() => setUsuariosExtra((prev) => prev.filter((_, i) => i !== idx))}
                          className="text-red-400"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-700 text-xs font-semibold"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Atrás
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleFinalizar}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-bold"
                >
                  <Building2 className="w-4 h-4" />
                  {saving ? "Configurando ERP..." : "Finalizar y Activar ERP"}
                </button>
              </div>
            </div>
          )}

          {error && (
            <div className="rounded-xl bg-red-500/15 border border-red-500/30 p-3 text-xs text-red-300">
              {error}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ActivarPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-950" />}>
      <ActivarWizard />
    </Suspense>
  );
}
