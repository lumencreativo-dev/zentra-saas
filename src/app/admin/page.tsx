"use client";

import { useState, useEffect } from "react";
import {
  TrendingUp,
  Building2,
  UserPlus,
  LifeBuoy,
  PhoneCall,
  Link2,
  Copy,
  CheckCircle2,
  LogOut,
  Lock,
  Mail,
  ArrowRight,
  Ban,
  PlayCircle,
  CalendarPlus,
  Send,
  CreditCard,
  Megaphone,
  BarChart3,
  AlertTriangle,
  Eye,
  Plus,
  LayoutGrid,
  List,
  X,
  Shield,
  Sliders,
  Sparkles,
  ExternalLink,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { supabase, isSupabaseConfigured } from "@/lib/supabase/client";
import {
  DEMO_SOLICITUDES_SAAS,
  DEMO_EMPRESAS_SAAS,
  DEMO_PAGOS_SAAS,
  DEMO_COMUNICADOS_SAAS,
  DEMO_EQUIPO,
} from "@/lib/demoData";
import { telefonoParaWhatsApp } from "@/lib/formatters";
import {
  calcularEstadoCobranza,
  PRECIOS_PLAN_USD,
  DATOS_PAGO_SAAS_DEFAULT,
  DatosPagoSaas,
} from "@/lib/saasBilling";
import { GRUPOS_PERMISOS } from "@/lib/permissions";

interface SolicitudSaas {
  id: string;
  nombre_dueno: string;
  nombre_negocio: string;
  rif?: string;
  telefono: string;
  email: string;
  rubro?: string;
  plan: string;
  estado: string;
  token_activacion?: string;
  notas?: string;
  created_at: string;
}

interface EmpresaSaas {
  id: string;
  nombre: string;
  rif: string;
  telefono?: string;
  plan: string;
  estado_suscripcion: string;
  usuarios_activos?: number;
  limite_usuarios?: number;
  fecha_corte?: string;
}

interface PagoSaas {
  id: string;
  empresa_id: string;
  empresa_nombre?: string;
  monto_usd: number;
  monto_bs?: number;
  metodo: string;
  referencia: string;
  estado?: string;
  dias_extendidos: number;
  created_at: string;
}

interface ComunicadoSaas {
  id: string;
  titulo: string;
  mensaje: string;
  tipo: string;
  activo: boolean;
  created_at: string;
}

interface SoporteTicket {
  id: string;
  empresa_id?: string | null;
  empresa_nombre?: string;
  asunto: string;
  mensaje: string;
  prioridad?: "baja" | "media" | "alta" | "urgente";
  categoria?: string;
  estado: string;
  respuesta?: string;
  nota_interna?: string;
  hilo?: Array<{ autor: string; texto: string; fecha: string }>;
  created_at: string;
}

const ETAPAS_EMBUDO = [
  { id: "pendiente", label: "Nuevo Lead", color: "border-slate-700" },
  { id: "contactado", label: "Contactado", color: "border-amber-500/40" },
  { id: "demo", label: "Demo Agendada", color: "border-cyan-500/40" },
  { id: "negociacion", label: "Negociación", color: "border-purple-500/40" },
  { id: "vendido", label: "Vendido ✓", color: "border-emerald-500/40" },
];

const MACROS_SOPORTE = [
  {
    label: "Impresora 80mm",
    texto: "Para ajustar el ticket 80mm en Chrome, en el diálogo de impresión desactiva 'Encabezados y pies de página' y selecciona Márgenes: Ninguno.",
  },
  {
    label: "Subir Logo",
    texto: "Puedes subir el logo de tu empresa entrando a Administración → Ajustes de Empresa (Línea Blanca) y haciendo clic en 'Subir / Cambiar Logo'.",
  },
  {
    label: "Tasa BCV",
    texto: "La tasa BCV se actualiza automáticamente cada día desde la API oficial. Si deseas refrescarla al instante, presiona el botón de recargar en el Dashboard.",
  },
];

const DEMO_TICKETS: SoporteTicket[] = [
  {
    id: "tck-1",
    empresa_nombre: "Ferretería El Progreso C.A.",
    asunto: "Duda con impresora térmica 80mm",
    mensaje: "Hola, al imprimir el ticket desde Chrome nos sale un margen grande arriba. ¿Cómo lo ajustamos?",
    prioridad: "alta",
    categoria: "POS / Impresora",
    estado: "abierto",
    hilo: [
      {
        autor: "Carlos Mendoza (Cliente)",
        texto: "Hola, al imprimir el ticket desde Chrome nos sale un margen grande arriba. ¿Cómo lo ajustamos?",
        fecha: new Date(Date.now() - 3600000 * 4).toISOString(),
      },
    ],
    created_at: new Date(Date.now() - 3600000 * 4).toISOString(),
  },
  {
    id: "tck-2",
    empresa_nombre: "Abasto Don Pepe",
    asunto: "Ampliar plan de Básico a PyME Pro",
    mensaje: "Queremos agregar 2 cajeros más esta semana.",
    prioridad: "media",
    categoria: "Suscripción",
    estado: "resuelto",
    respuesta: "Plan actualizado a PyME Pro (hasta 10 usuarios).",
    hilo: [
      {
        autor: "Pepe Morales (Cliente)",
        texto: "Queremos agregar 2 cajeros más esta semana.",
        fecha: new Date(Date.now() - 86400000 * 2).toISOString(),
      },
      {
        autor: "Soporte Zentra",
        texto: "Plan actualizado a PyME Pro (hasta 10 usuarios).",
        fecha: new Date(Date.now() - 86400000 * 1).toISOString(),
      },
    ],
    created_at: new Date(Date.now() - 86400000 * 2).toISOString(),
  },
];

export default function AdminSaasConsolePage() {
  const [autenticado, setAutenticado] = useState(false);
  const [esDemo, setEsDemo] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);
  const [loadingAuth, setLoadingAuth] = useState(false);

  const [tab, setTab] = useState<
    "analytics" | "solicitudes" | "empresas" | "pagos" | "soporte" | "comunicados" | "partners" | "auditoria"
  >("analytics");

  const [featureFlags, setFeatureFlags] = useState<Record<string, Record<string, boolean>>>(() => {
    if (typeof window !== "undefined") {
      try {
        const raw = localStorage.getItem("zentra_feature_flags");
        if (raw) return JSON.parse(raw);
      } catch {}
    }
    return {};
  });
  const [cupones, setCupones] = useState<Array<{ id: string; codigo: string; descuento_pct: number; partner: string; comision_pct: number; usos: number }>>(() => {
    if (typeof window !== "undefined") {
      try {
        const raw = localStorage.getItem("zentra_cupones_partners");
        if (raw) return JSON.parse(raw);
      } catch {}
    }
    return [
      { id: "cup-1", codigo: "ZENTRA20", descuento_pct: 20, partner: "Canal Valencia", comision_pct: 20, usos: 3 },
    ];
  });
  const [cuponForm, setCuponForm] = useState({ codigo: "", descuento_pct: 15, partner: "", comision_pct: 20 });
  const [auditLogs, setAuditLogs] = useState<Array<{ id: string; accion: string; detalle: string; fecha: string }>>(() => {
    if (typeof window !== "undefined") {
      try {
        const raw = localStorage.getItem("zentra_admin_audit_logs");
        if (raw) return JSON.parse(raw);
      } catch {}
    }
    return [];
  });

  const registrarAudit = (accion: string, detalle: string) => {
    const nuevo = { id: `aud-${Date.now()}`, accion, detalle, fecha: new Date().toISOString() };
    setAuditLogs((prev) => {
      const next = [nuevo, ...prev].slice(0, 100);
      try { localStorage.setItem("zentra_admin_audit_logs", JSON.stringify(next)); } catch {}
      return next;
    });
  };

  const [vistaEmbudo, setVistaEmbudo] = useState<"kanban" | "tabla">("kanban");
  const [leadSelected, setLeadSelected] = useState<SolicitudSaas | null>(null);
  const [leadNota, setLeadNota] = useState("");

  const [empresaSelected, setEmpresaSelected] = useState<EmpresaSaas | null>(null);
  const [empresaUsers, setEmpresaUsers] = useState<Array<{
    id: string;
    nombre: string;
    email: string;
    rol_id: string;
    permisos_custom?: string[];
  }>>([]);
  const [userPoderSelected, setUserPoderSelected] = useState<string | null>(null);

  const [ticketSelected, setTicketSelected] = useState<SoporteTicket | null>(null);
  const [ticketReply, setTicketReply] = useState("");
  const [ticketNotaInterna, setTicketNotaInterna] = useState("");

  const [solicitudes, setSolicitudes] = useState<SolicitudSaas[]>([]);
  const [empresas, setEmpresas] = useState<EmpresaSaas[]>([]);
  const [pagos, setPagos] = useState<PagoSaas[]>([]);
  const [tickets, setTickets] = useState<SoporteTicket[]>([]);
  const [comunicados, setComunicados] = useState<ComunicadoSaas[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Config cuentas receptoras SaaS
  const [datosPagoSaas, setDatosPagoSaas] = useState<DatosPagoSaas>(DATOS_PAGO_SAAS_DEFAULT);
  const [pagoConfigSaved, setPagoConfigSaved] = useState(false);

  // Form nuevo pago manual
  const [pagoForm, setPagoForm] = useState({
    empresa_id: "",
    monto_usd: 40,
    metodo: "zelle",
    referencia: "",
    dias_extendidos: 30,
  });

  // Form nuevo comunicado
  const [comForm, setComForm] = useState({
    titulo: "",
    mensaje: "",
    tipo: "novedad",
  });

  useEffect(() => {
    try {
      if (localStorage.getItem("zentra_saas_admin_demo") === "1") {
        setEsDemo(true);
        setAutenticado(true);
      }
      const savedPagoCfg = localStorage.getItem("zentra_datos_pago_saas");
      if (savedPagoCfg) {
        setDatosPagoSaas({ ...DATOS_PAGO_SAAS_DEFAULT, ...JSON.parse(savedPagoCfg) });
      }
    } catch {
      // ignorar
    }
  }, []);

  useEffect(() => {
    if (!autenticado) return;
    const cargar = async () => {
      if (esDemo || !isSupabaseConfigured) {
        setSolicitudes(DEMO_SOLICITUDES_SAAS);
        setEmpresas(DEMO_EMPRESAS_SAAS);
        setPagos(DEMO_PAGOS_SAAS.map((p) => ({ ...p, estado: "aprobado" })));
        setTickets(DEMO_TICKETS);
        setComunicados(DEMO_COMUNICADOS_SAAS);
        return;
      }

      const [resSol, resEmp, resPag, resTck, resCom] = await Promise.all([
        supabase.from("solicitudes_saas").select("*").order("created_at", { ascending: false }),
        supabase.from("empresas").select("*").order("created_at", { ascending: false }),
        supabase.from("pagos_saas").select("*").order("created_at", { ascending: false }),
        supabase.from("soporte_saas").select("*").order("created_at", { ascending: false }),
        supabase.from("comunicados_saas").select("*").order("created_at", { ascending: false }),
      ]);
      if (resSol.data) setSolicitudes(resSol.data);
      if (resEmp.data) setEmpresas(resEmp.data);
      if (resPag.data) setPagos(resPag.data);
      if (resTck.data) setTickets(resTck.data);
      if (resCom.data) setComunicados(resCom.data);
    };
    cargar();
  }, [autenticado, esDemo]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setLoadingAuth(true);
    try {
      const superEmail = process.env.NEXT_PUBLIC_SUPERADMIN_EMAIL?.toLowerCase();
      if (superEmail && email.trim().toLowerCase() !== superEmail) {
        setAuthError("Este correo no tiene privilegios de Super Admin de Zentra.");
        setLoadingAuth(false);
        return;
      }

      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ usuario: email.trim(), clave: password }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setAuthError(data.error || "Credenciales inválidas.");
        setLoadingAuth(false);
        return;
      }
      setEsDemo(false);
      setAutenticado(true);
    } catch {
      setAuthError("Error de conexión.");
    } finally {
      setLoadingAuth(false);
    }
  };

  const handleDemoEnter = () => {
    localStorage.setItem("zentra_saas_admin_demo", "1");
    setEsDemo(true);
    setAutenticado(true);
  };

  const handleLogout = () => {
    localStorage.removeItem("zentra_saas_admin_demo");
    setAutenticado(false);
    setEsDemo(false);
  };

  const moverEtapaLead = async (sol: SolicitudSaas, nuevaEtapa: string) => {
    setSolicitudes((prev) => prev.map((s) => (s.id === sol.id ? { ...s, estado: nuevaEtapa } : s)));
    if (leadSelected?.id === sol.id) setLeadSelected({ ...sol, estado: nuevaEtapa });
    if (!esDemo && isSupabaseConfigured) {
      await supabase.from("solicitudes_saas").update({ estado: nuevaEtapa }).eq("id", sol.id);
    }
  };

  const guardarNotaLead = async () => {
    if (!leadSelected || !leadNota.trim()) return;
    const prevNotas = leadSelected.notas ? `${leadSelected.notas}\n` : "";
    const nueva = `${prevNotas}[${new Date().toLocaleDateString("es-VE")}] ${leadNota.trim()}`;
    setSolicitudes((prev) => prev.map((s) => (s.id === leadSelected.id ? { ...s, notas: nueva } : s)));
    setLeadSelected({ ...leadSelected, notas: nueva });
    setLeadNota("");
    if (!esDemo && isSupabaseConfigured) {
      await supabase.from("solicitudes_saas").update({ notas: nueva }).eq("id", leadSelected.id);
    }
  };

  const generarEnlaceActivacion = async (sol: SolicitudSaas) => {
    const token = sol.token_activacion || `ZNT-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
    setSolicitudes((prev) =>
      prev.map((s) => (s.id === sol.id ? { ...s, estado: "vendido", token_activacion: token } : s))
    );

    if (!esDemo && isSupabaseConfigured) {
      await supabase
        .from("solicitudes_saas")
        .update({ estado: "vendido", token_activacion: token })
        .eq("id", sol.id);
    }

    const origin =
      typeof window !== "undefined"
        ? window.location.origin.replace("://admin.", "://")
        : "http://localhost:8000";
    const params = new URLSearchParams({
      token,
      plan: sol.plan,
      negocio: sol.nombre_negocio,
      dueno: sol.nombre_dueno,
      email: sol.email,
      tel: sol.telefono,
      rif: sol.rif || "",
    });
    const url = `${origin}/activar?${params.toString()}`;

    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(sol.id);
      setTimeout(() => setCopiedId(null), 3000);
    } catch {
      alert(`Enlace especial de activación:\n${url}`);
    }
  };

  const abrirFichaEmpresa = async (emp: EmpresaSaas) => {
    setEmpresaSelected(emp);
    setUserPoderSelected(null);
    if (esDemo || !isSupabaseConfigured) {
      setEmpresaUsers(
        DEMO_EQUIPO.map((u) => ({
          id: u.id,
          nombre: u.nombre,
          email: u.email,
          rol_id: u.rol_id,
          permisos_custom: [],
        }))
      );
      return;
    }
    const { data } = await supabase.from("perfiles").select("id, nombre, email, rol_id, permisos_custom").eq("empresa_id", emp.id);
    if (data) setEmpresaUsers(data);
  };

  const togglePoderUsuario = async (userId: string, permisoId: string) => {
    const user = empresaUsers.find((u) => u.id === userId);
    if (!user) return;
    const actuales = user.permisos_custom || [];
    const nuevos = actuales.includes(permisoId)
      ? actuales.filter((p) => p !== permisoId)
      : [...actuales, permisoId];

    setEmpresaUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, permisos_custom: nuevos } : u)));
    if (!esDemo && isSupabaseConfigured) {
      await supabase.from("perfiles").update({ permisos_custom: nuevos }).eq("id", userId);
    }
  };

  const cambiarEstadoEmpresa = async (emp: EmpresaSaas, nuevoEstado: "activo" | "suspendido") => {
    setEmpresas((prev) =>
      prev.map((e) => (e.id === emp.id ? { ...e, estado_suscripcion: nuevoEstado } : e))
    );
    if (empresaSelected?.id === emp.id) setEmpresaSelected({ ...emp, estado_suscripcion: nuevoEstado });
    if (!esDemo && isSupabaseConfigured) {
      await supabase.from("empresas").update({ estado_suscripcion: nuevoEstado }).eq("id", emp.id);
    }
  };

  const cambiarPlanEmpresa = async (emp: EmpresaSaas, nuevoPlan: string) => {
    setEmpresas((prev) => prev.map((e) => (e.id === emp.id ? { ...e, plan: nuevoPlan } : e)));
    if (!esDemo && isSupabaseConfigured) {
      await supabase.from("empresas").update({ plan: nuevoPlan }).eq("id", emp.id);
    }
  };

  const extenderCorte = async (emp: EmpresaSaas, dias = 30) => {
    const base = emp.fecha_corte ? new Date(emp.fecha_corte) : new Date();
    base.setDate(base.getDate() + dias);
    const iso = base.toISOString();
    setEmpresas((prev) =>
      prev.map((e) => (e.id === emp.id ? { ...e, fecha_corte: iso, estado_suscripcion: "activo" } : e))
    );
    if (!esDemo && isSupabaseConfigured) {
      await supabase
        .from("empresas")
        .update({ fecha_corte: iso, estado_suscripcion: "activo" })
        .eq("id", emp.id);
    }
  };

  const aprobarPago = async (p: PagoSaas) => {
    setPagos((prev) => prev.map((item) => (item.id === p.id ? { ...item, estado: "aprobado" } : item)));
    const emp = empresas.find((e) => e.id === p.empresa_id);
    if (emp) await extenderCorte(emp, p.dias_extendidos || 30);
    if (!esDemo && isSupabaseConfigured) {
      await supabase.from("pagos_saas").update({ estado: "aprobado" }).eq("id", p.id);
    }
  };

  const handleRegistrarPago = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pagoForm.empresa_id) return;
    const emp = empresas.find((em) => em.id === pagoForm.empresa_id);
    const nuevo: PagoSaas = {
      id: `pago-${Date.now()}`,
      empresa_id: pagoForm.empresa_id,
      empresa_nombre: emp?.nombre || "Empresa",
      monto_usd: pagoForm.monto_usd,
      metodo: pagoForm.metodo,
      referencia: pagoForm.referencia,
      estado: "aprobado",
      dias_extendidos: pagoForm.dias_extendidos,
      created_at: new Date().toISOString(),
    };
    setPagos((prev) => [nuevo, ...prev]);
    if (emp) await extenderCorte(emp, pagoForm.dias_extendidos);

    if (!esDemo && isSupabaseConfigured) {
      await supabase.from("pagos_saas").insert([
        {
          empresa_id: pagoForm.empresa_id,
          monto_usd: pagoForm.monto_usd,
          metodo: pagoForm.metodo,
          referencia: pagoForm.referencia,
          estado: "aprobado",
          dias_extendidos: pagoForm.dias_extendidos,
        },
      ]);
    }
    setPagoForm({ empresa_id: "", monto_usd: 40, metodo: "zelle", referencia: "", dias_extendidos: 30 });
  };

  const guardarDatosPagoSaas = async (e: React.FormEvent) => {
    e.preventDefault();
    localStorage.setItem("zentra_datos_pago_saas", JSON.stringify(datosPagoSaas));
    if (!esDemo && isSupabaseConfigured) {
      await supabase.from("config_saas").upsert([{ clave: "datos_pago", valor: datosPagoSaas }]);
    }
    setPagoConfigSaved(true);
    setTimeout(() => setPagoConfigSaved(false), 3000);
  };

  const handlePublicarComunicado = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!comForm.titulo || !comForm.mensaje) return;
    const nuevo: ComunicadoSaas = {
      id: `com-${Date.now()}`,
      titulo: comForm.titulo,
      mensaje: comForm.mensaje,
      tipo: comForm.tipo,
      activo: true,
      created_at: new Date().toISOString(),
    };
    setComunicados((prev) => [nuevo, ...prev]);
    if (!esDemo && isSupabaseConfigured) {
      await supabase.from("comunicados_saas").insert([comForm]);
    }
    setComForm({ titulo: "", mensaje: "", tipo: "novedad" });
  };

  const enviarRespuestaHilo = async (cerrar = false) => {
    if (!ticketSelected || !ticketReply.trim()) return;
    const nuevoMsg = {
      autor: "Soporte Zentra",
      texto: ticketReply.trim(),
      fecha: new Date().toISOString(),
    };
    const nuevoHilo = [...(ticketSelected.hilo || []), nuevoMsg];
    const nuevoEstado = cerrar ? "resuelto" : "en_proceso";

    const actualizado: SoporteTicket = {
      ...ticketSelected,
      estado: nuevoEstado,
      respuesta: ticketReply.trim(),
      nota_interna: ticketNotaInterna || ticketSelected.nota_interna,
      hilo: nuevoHilo,
    };

    setTickets((prev) => prev.map((t) => (t.id === ticketSelected.id ? actualizado : t)));
    setTicketSelected(actualizado);
    setTicketReply("");

    if (!esDemo && isSupabaseConfigured) {
      await supabase
        .from("soporte_saas")
        .update({
          estado: nuevoEstado,
          respuesta: nuevoMsg.texto,
          nota_interna: actualizado.nota_interna,
        })
        .eq("id", ticketSelected.id);
    }
  };

  const entrarComoSoporte = async (empId?: string, empNombre?: string) => {
    await fetch("/api/auth/demo", { method: "POST" });
    localStorage.setItem("zentra_demo_session", "1");
    if (empId && empNombre) {
      localStorage.setItem("zentra_impersonation", JSON.stringify({ empresa_id: empId, nombre: empNombre }));
      registrarAudit("Impersonación", `Sesión de soporte iniciada como ${empNombre}`);
    }
    const target =
      typeof window !== "undefined"
        ? `${window.location.origin.replace("://admin.", "://")}/dashboard`
        : "/dashboard";
    window.open(target, "_blank");
  };

  const toggleFeatureFlag = (empId: string, flagKey: string) => {
    setFeatureFlags((prev) => {
      const empMap = { ...(prev[empId] || { pos_rapido: true, multi_almacen: true, seniat_reportes: true, compras_proveedores: true }) };
      empMap[flagKey] = !empMap[flagKey];
      const next = { ...prev, [empId]: empMap };
      try { localStorage.setItem("zentra_feature_flags", JSON.stringify(next)); } catch {}
      registrarAudit("Feature Flag", `${flagKey} -> ${empMap[flagKey] ? "ON" : "OFF"} (${empId})`);
      return next;
    });
  };

  if (!autenticado) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950">
        <div className="w-full max-w-sm space-y-6">
          <div className="text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-blue-600 text-white font-black text-xl flex items-center justify-center mx-auto shadow-lg shadow-blue-600/30">
              Z
            </div>
            <h1 className="text-xl font-black">Zentra SaaS Console</h1>
            <p className="text-xs text-slate-400">
              Acceso exclusivo para administración del SaaS (admin.localhost:8000)
            </p>
          </div>

          <form
            onSubmit={handleLogin}
            className="rounded-2xl border border-slate-800 bg-slate-900/90 p-6 space-y-4 shadow-2xl"
          >
            <div>
              <label className="block text-xs text-slate-300 mb-1">Correo Super Admin</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@zentra.app"
                  className="w-full h-10 pl-9 pr-3 rounded-xl bg-slate-950 border border-slate-700 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs text-slate-300 mb-1">Contraseña</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full h-10 pl-9 pr-3 rounded-xl bg-slate-950 border border-slate-700 text-sm"
                />
              </div>
            </div>
            {authError && (
              <p className="text-xs text-red-400 bg-red-500/10 border border-red-500/30 p-2.5 rounded-xl">
                {authError}
              </p>
            )}
            <button
              type="submit"
              disabled={loadingAuth}
              className="w-full h-10 rounded-xl bg-blue-600 hover:bg-blue-500 text-xs font-bold flex items-center justify-center gap-2"
            >
              {loadingAuth ? "Verificando..." : "Entrar a Consola SaaS"}
              <ArrowRight className="w-4 h-4" />
            </button>

            {process.env.NODE_ENV !== "production" && (
              <button
                type="button"
                onClick={handleDemoEnter}
                className="w-full h-10 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200"
              >
                Entrar en Modo Demo (Local)
              </button>
            )}
          </form>
        </div>
      </div>
    );
  }

  const mrr = empresas
    .filter((e) => e.estado_suscripcion === "activo")
    .reduce((acc, e) => acc + (PRECIOS_PLAN_USD[e.plan] || 0), 0);
  const arr = mrr * 12;
  const activas = empresas.filter((e) => e.estado_suscripcion === "activo").length;
  const vendidas = solicitudes.filter((s) => s.estado === "vendido").length;
  const conversion = solicitudes.length > 0 ? Math.round((vendidas / solicitudes.length) * 100) : 0;
  const ticketsAbiertos = tickets.filter((t) => t.estado !== "resuelto").length;

  const porVencerOMorosas = empresas.filter((e) => {
    const cob = calcularEstadoCobranza(e.plan, e.fecha_corte, e.estado_suscripcion);
    return cob.estado !== "al_dia" || cob.diasRestantes <= 7;
  });

  const mrrChart = [
    { mes: "Jul", MRR: 40 },
    { mes: "Ago", MRR: 65 },
    { mes: "Sep", MRR: 80 },
    { mes: "Oct", MRR: 105 },
    { mes: "Nov", MRR: mrr },
  ];

  return (
    <div className="min-h-screen bg-slate-950">
      <header className="border-b border-slate-800 bg-slate-900/70 backdrop-blur sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-blue-600 text-white font-black flex items-center justify-center">
              Z
            </div>
            <div>
              <h1 className="text-sm font-black tracking-tight flex items-center gap-2">
                Zentra SaaS Owner Console
                {esDemo && (
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-400 border border-amber-500/30">
                    DEMO
                  </span>
                )}
              </h1>
              <p className="text-[11px] text-slate-400">
                Pipeline CRM, Soporte Nivel 2, Cobranza 5/5%/10d y SLA
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-300"
          >
            <LogOut className="w-3.5 h-3.5" />
            Salir
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* KPIs SaaS */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
            <p className="text-[11px] font-bold uppercase text-slate-400 flex items-center gap-1.5">
              <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
              MRR / ARR
            </p>
            <p className="text-2xl font-black text-emerald-400 mt-1">${mrr}/m</p>
            <p className="text-[11px] text-slate-500">ARR proyectado: ${arr}/año</p>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
            <p className="text-[11px] font-bold uppercase text-slate-400 flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5 text-blue-400" />
              Empresas Activas
            </p>
            <p className="text-2xl font-black text-white mt-1">
              {activas} <span className="text-xs font-normal text-slate-400">/ {empresas.length}</span>
            </p>
            <p className="text-[11px] text-slate-500">{porVencerOMorosas.length} en seguimiento de cobro</p>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
            <p className="text-[11px] font-bold uppercase text-slate-400 flex items-center gap-1.5">
              <UserPlus className="w-3.5 h-3.5 text-amber-400" />
              Conversión Embudo
            </p>
            <p className="text-2xl font-black text-amber-400 mt-1">{conversion}%</p>
            <p className="text-[11px] text-slate-500">
              {vendidas} vendidas de {solicitudes.length} leads
            </p>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
            <p className="text-[11px] font-bold uppercase text-slate-400 flex items-center gap-1.5">
              <LifeBuoy className="w-3.5 h-3.5 text-cyan-400" />
              Tickets Abiertos
            </p>
            <p className="text-2xl font-black text-cyan-400 mt-1">{ticketsAbiertos}</p>
            <p className="text-[11px] text-slate-500">{comunicados.length} comunicados activos</p>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex flex-nowrap overflow-x-auto gap-2 border-b border-slate-800 pb-2">
          {[
            { id: "analytics", label: "Analytics & Vencimientos", icon: BarChart3 },
            { id: "solicitudes", label: `Embudo Pipeline (${solicitudes.length})`, icon: UserPlus },
            { id: "empresas", label: `Empresas & Soporte N2 (${empresas.length})`, icon: Building2 },
            { id: "pagos", label: `Pagos SaaS (${pagos.length})`, icon: CreditCard },
            { id: "soporte", label: `Mesa de Ayuda (${ticketsAbiertos})`, icon: LifeBuoy },
            { id: "comunicados", label: "Comunicados", icon: Megaphone },
            { id: "partners", label: `Cupones & Partners (${cupones.length})`, icon: Sparkles },
            { id: "auditoria", label: `Radar & Audit Log`, icon: Shield },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id as typeof tab)}
                className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition ${
                  tab === t.id ? "bg-blue-600 text-white" : "text-slate-400 hover:bg-slate-900"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>

        {/* TAB: ANALYTICS */}
        {tab === "analytics" && (
          <div className="grid lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 rounded-2xl border border-slate-800 bg-slate-900/70 p-5 space-y-3">
              <h2 className="text-sm font-bold">Crecimiento MRR (USD/mes)</h2>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={mrrChart}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="mes" stroke="#94a3b8" fontSize={12} />
                    <YAxis stroke="#94a3b8" fontSize={12} />
                    <Tooltip contentStyle={{ backgroundColor: "#0f172a", borderColor: "#1e293b", borderRadius: 12 }} />
                    <Area type="monotone" dataKey="MRR" stroke="#10b981" fill="#10b981" fillOpacity={0.2} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="lg:col-span-5 rounded-2xl border border-slate-800 bg-slate-900/70 p-5 space-y-3">
              <h2 className="text-sm font-bold flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-400" />
                Radar de Cobranza (5d Gracia / +5% / 10d)
              </h2>
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {porVencerOMorosas.length === 0 ? (
                  <p className="text-xs text-slate-400 py-8 text-center">
                    Todas las empresas están al día.
                  </p>
                ) : (
                  porVencerOMorosas.map((e) => {
                    const cob = calcularEstadoCobranza(e.plan, e.fecha_corte, e.estado_suscripcion);
                    return (
                      <div
                        key={e.id}
                        className="flex items-center justify-between p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs"
                      >
                        <div>
                          <p className="font-bold">{e.nombre}</p>
                          <p className="text-[11px] text-amber-400">
                            {cob.estado.replace(/_/g, " ").toUpperCase()} · ${cob.totalPagarUsd.toFixed(2)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => extenderCorte(e, 30)}
                          className="px-2.5 py-1.5 rounded-lg bg-emerald-600/20 text-emerald-400 font-bold"
                        >
                          Renovar +30d
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB: EMBUDO PIPELINE (KANBAN + TABLA + FICHA 360) */}
        {tab === "solicitudes" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-xs text-slate-400">
                Haz clic en cualquier tarjeta para abrir su Ficha 360°, notas y enlace de activación.
              </p>
              <div className="inline-flex rounded-xl bg-slate-900 p-1 border border-slate-800">
                <button
                  type="button"
                  onClick={() => setVistaEmbudo("kanban")}
                  className={`inline-flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-bold ${
                    vistaEmbudo === "kanban" ? "bg-blue-600 text-white" : "text-slate-400"
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" /> Kanban
                </button>
                <button
                  type="button"
                  onClick={() => setVistaEmbudo("tabla")}
                  className={`inline-flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-bold ${
                    vistaEmbudo === "tabla" ? "bg-blue-600 text-white" : "text-slate-400"
                  }`}
                >
                  <List className="w-3.5 h-3.5" /> Tabla
                </button>
              </div>
            </div>

            {vistaEmbudo === "kanban" ? (
              <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-3">
                {ETAPAS_EMBUDO.map((etapa) => {
                  const items = solicitudes.filter((s) => s.estado === etapa.id);
                  return (
                    <div
                      key={etapa.id}
                      className={`rounded-2xl border ${etapa.color} bg-slate-900/50 p-3 space-y-2.5`}
                    >
                      <div className="flex items-center justify-between text-xs font-black uppercase text-slate-300">
                        <span>{etapa.label}</span>
                        <span className="px-2 py-0.5 rounded-full bg-slate-800 text-[10px]">{items.length}</span>
                      </div>

                      <div className="space-y-2">
                        {items.map((s) => (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => setLeadSelected(s)}
                            className="w-full text-left rounded-xl border border-slate-800 bg-slate-950 hover:border-blue-500 p-3 space-y-1.5 transition"
                          >
                            <p className="text-xs font-bold text-white truncate">{s.nombre_negocio}</p>
                            <p className="text-[11px] text-slate-400 truncate">{s.nombre_dueno}</p>
                            <div className="flex items-center justify-between pt-1">
                              <span className="text-[10px] font-bold text-blue-400 uppercase">{s.plan}</span>
                              <span className="text-[10px] text-slate-500">{s.rubro}</span>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-2xl border border-slate-800 bg-slate-900/70 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-900 text-slate-400 uppercase text-[10px]">
                    <tr>
                      <th className="px-4 py-3">Negocio</th>
                      <th className="px-4 py-3">Dueño</th>
                      <th className="px-4 py-3">Teléfono</th>
                      <th className="px-4 py-3">Plan</th>
                      <th className="px-4 py-3">Etapa</th>
                      <th className="px-4 py-3 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800">
                    {solicitudes.map((s) => (
                      <tr key={s.id} className="hover:bg-slate-800/40">
                        <td className="px-4 py-3 font-bold">{s.nombre_negocio}</td>
                        <td className="px-4 py-3">{s.nombre_dueno}</td>
                        <td className="px-4 py-3">{s.telefono}</td>
                        <td className="px-4 py-3 uppercase text-blue-400 font-bold">{s.plan}</td>
                        <td className="px-4 py-3 uppercase">{s.estado}</td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => setLeadSelected(s)}
                            className="px-3 py-1 rounded-lg bg-blue-600/20 text-blue-400 font-bold"
                          >
                            Abrir Ficha
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* TAB: EMPRESAS + SOPORTE N2 */}
        {tab === "empresas" && (
          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-900 text-slate-400 uppercase text-[10px]">
                <tr>
                  <th className="px-4 py-3">Empresa</th>
                  <th className="px-4 py-3">Plan</th>
                  <th className="px-4 py-3">Estado / Cobranza</th>
                  <th className="px-4 py-3">Corte</th>
                  <th className="px-4 py-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {empresas.map((e) => {
                  const cob = calcularEstadoCobranza(e.plan, e.fecha_corte, e.estado_suscripcion);
                  return (
                    <tr key={e.id}>
                      <td className="px-4 py-3">
                        <p className="font-bold">{e.nombre}</p>
                        <p className="text-[10px] font-mono text-slate-400">{e.rif || "Sin RIF"}</p>
                      </td>
                      <td className="px-4 py-3">
                        <select
                          value={e.plan}
                          onChange={(ev) => cambiarPlanEmpresa(e, ev.target.value)}
                          className="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-xs font-bold text-blue-400"
                        >
                          <option value="basico">Básico ($25)</option>
                          <option value="pyme_pro">PyME Pro ($40)</option>
                          <option value="corporativo">Corporativo ($80)</option>
                        </select>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            cob.estado === "al_dia"
                              ? "bg-emerald-500/15 text-emerald-400"
                              : cob.estado === "suspendido"
                              ? "bg-red-500/15 text-red-400"
                              : "bg-amber-500/15 text-amber-400"
                          }`}
                        >
                          {cob.estado.replace(/_/g, " ")}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-400">
                        {e.fecha_corte ? new Date(e.fecha_corte).toLocaleDateString("es-VE") : "—"}
                      </td>
                      <td className="px-4 py-3 text-right space-x-1.5 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => abrirFichaEmpresa(e)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-600/20 text-indigo-300 font-bold hover:bg-indigo-600/30"
                        >
                          <Sliders className="w-3.5 h-3.5" />
                          Ficha & Poderes
                        </button>
                        <button
                          type="button"
                          onClick={() => entrarComoSoporte()}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 text-slate-200 font-semibold hover:bg-slate-700"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Ver ERP
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* TAB: PAGOS SAAS + CONFIG CUENTAS */}
        {tab === "pagos" && (
          <div className="space-y-6">
            <div className="grid lg:grid-cols-12 gap-6">
              <form
                onSubmit={handleRegistrarPago}
                className="lg:col-span-4 rounded-2xl border border-slate-800 bg-slate-900/70 p-5 space-y-3 h-fit"
              >
                <h2 className="text-sm font-bold flex items-center gap-2">
                  <Plus className="w-4 h-4 text-emerald-400" />
                  Registrar Pago Manual
                </h2>
                <select
                  required
                  value={pagoForm.empresa_id}
                  onChange={(e) => setPagoForm({ ...pagoForm, empresa_id: e.target.value })}
                  className="w-full h-10 px-3 rounded-xl bg-slate-950 border border-slate-700 text-xs"
                >
                  <option value="">Seleccionar empresa...</option>
                  {empresas.map((em) => (
                    <option key={em.id} value={em.id}>
                      {em.nombre} ({em.plan})
                    </option>
                  ))}
                </select>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    required
                    value={pagoForm.monto_usd}
                    onChange={(e) => setPagoForm({ ...pagoForm, monto_usd: Number(e.target.value) || 0 })}
                    className="h-10 px-3 rounded-xl bg-slate-950 border border-slate-700 text-xs"
                  />
                  <select
                    value={pagoForm.metodo}
                    onChange={(e) => setPagoForm({ ...pagoForm, metodo: e.target.value })}
                    className="h-10 px-3 rounded-xl bg-slate-950 border border-slate-700 text-xs"
                  >
                    <option value="zelle">Zelle</option>
                    <option value="pago_movil">Pago Móvil</option>
                    <option value="binance">Binance Pay</option>
                    <option value="transferencia">Transferencia</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    required
                    placeholder="Referencia"
                    value={pagoForm.referencia}
                    onChange={(e) => setPagoForm({ ...pagoForm, referencia: e.target.value })}
                    className="h-10 px-3 rounded-xl bg-slate-950 border border-slate-700 text-xs"
                  />
                  <select
                    value={pagoForm.dias_extendidos}
                    onChange={(e) => setPagoForm({ ...pagoForm, dias_extendidos: Number(e.target.value) })}
                    className="h-10 px-3 rounded-xl bg-slate-950 border border-slate-700 text-xs"
                  >
                    <option value={30}>+30 días</option>
                    <option value={90}>+90 días</option>
                    <option value={365}>+365 días</option>
                  </select>
                </div>
                <button type="submit" className="w-full h-10 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-bold">
                  Registrar y Renovar
                </button>
              </form>

              <div className="lg:col-span-8 rounded-2xl border border-slate-800 bg-slate-900/70 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-900 text-slate-400 uppercase text-[10px]">
                    <tr>
                      <th className="px-4 py-3">Empresa</th>
                      <th className="px-4 py-3">Método</th>
                      <th className="px-4 py-3">Referencia</th>
                      <th className="px-4 py-3">Monto</th>
                      <th className="px-4 py-3">Estado</th>
                      <th className="px-4 py-3 text-right">Acción</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800">
                    {pagos.map((p) => (
                      <tr key={p.id}>
                        <td className="px-4 py-3 font-bold">{p.empresa_nombre || p.empresa_id}</td>
                        <td className="px-4 py-3 uppercase text-slate-300">{p.metodo}</td>
                        <td className="px-4 py-3 font-mono">{p.referencia}</td>
                        <td className="px-4 py-3 font-black text-emerald-400">
                          ${p.monto_usd}
                          {p.monto_bs ? ` (Bs.${p.monto_bs})` : ""}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                              p.estado === "aprobado"
                                ? "bg-emerald-500/15 text-emerald-400"
                                : "bg-amber-500/15 text-amber-400"
                            }`}
                          >
                            {(p.estado || "aprobado").replace("_", " ")}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          {p.estado === "por_verificar" && (
                            <button
                              type="button"
                              onClick={() => aprobarPago(p)}
                              className="px-3 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-bold"
                            >
                              Aprobar y Activar
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Configurar tus Cuentas Receptoras SaaS */}
            <form
              onSubmit={guardarDatosPagoSaas}
              className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold">Cuentas Receptoras de Pagos Zentra SaaS</h2>
                {pagoConfigSaved && (
                  <span className="text-xs font-bold text-emerald-400">✓ Cuentas guardadas</span>
                )}
              </div>
              <div className="grid sm:grid-cols-3 gap-3 text-xs">
                <input
                  placeholder="Pago Móvil: Banco"
                  value={datosPagoSaas.pagoMovilBanco}
                  onChange={(e) => setDatosPagoSaas({ ...datosPagoSaas, pagoMovilBanco: e.target.value })}
                  className="h-9 px-3 rounded-xl bg-slate-950 border border-slate-700"
                />
                <input
                  placeholder="Pago Móvil: Teléfono"
                  value={datosPagoSaas.pagoMovilTelefono}
                  onChange={(e) => setDatosPagoSaas({ ...datosPagoSaas, pagoMovilTelefono: e.target.value })}
                  className="h-9 px-3 rounded-xl bg-slate-950 border border-slate-700"
                />
                <input
                  placeholder="Pago Móvil: Cédula / RIF"
                  value={datosPagoSaas.pagoMovilCedula}
                  onChange={(e) => setDatosPagoSaas({ ...datosPagoSaas, pagoMovilCedula: e.target.value })}
                  className="h-9 px-3 rounded-xl bg-slate-950 border border-slate-700"
                />
                <input
                  placeholder="Zelle: Correo"
                  value={datosPagoSaas.zelleCorreo}
                  onChange={(e) => setDatosPagoSaas({ ...datosPagoSaas, zelleCorreo: e.target.value })}
                  className="h-9 px-3 rounded-xl bg-slate-950 border border-slate-700"
                />
                <input
                  placeholder="Zelle: Titular"
                  value={datosPagoSaas.zelleTitular}
                  onChange={(e) => setDatosPagoSaas({ ...datosPagoSaas, zelleTitular: e.target.value })}
                  className="h-9 px-3 rounded-xl bg-slate-950 border border-slate-700"
                />
                <input
                  placeholder="Binance Pay ID / Correo"
                  value={datosPagoSaas.binanceId}
                  onChange={(e) => setDatosPagoSaas({ ...datosPagoSaas, binanceId: e.target.value })}
                  className="h-9 px-3 rounded-xl bg-slate-950 border border-slate-700"
                />
              </div>
              <button type="submit" className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-xs font-bold">
                Guardar Cuentas de Cobro
              </button>
            </form>
          </div>
        )}

        {/* TAB: MESA DE AYUDA SLA (CON HILO Y MACROS) */}
        {tab === "soporte" && (
          <div className="grid lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 space-y-2.5">
              {tickets.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setTicketSelected(t);
                    setTicketNotaInterna(t.nota_interna || "");
                  }}
                  className={`w-full text-left rounded-2xl border p-4 space-y-1.5 transition ${
                    ticketSelected?.id === t.id
                      ? "border-blue-500 bg-slate-900"
                      : "border-slate-800 bg-slate-900/60 hover:border-slate-700"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase text-blue-400">
                      {t.empresa_nombre || "Empresa Cliente"} · {t.categoria || "General"}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                        t.estado === "resuelto"
                          ? "bg-emerald-500/15 text-emerald-400"
                          : t.prioridad === "urgente" || t.prioridad === "alta"
                          ? "bg-red-500/15 text-red-400"
                          : "bg-amber-500/15 text-amber-400"
                      }`}
                    >
                      {t.prioridad || "media"} · {t.estado}
                    </span>
                  </div>
                  <p className="text-sm font-bold text-white">{t.asunto}</p>
                  <p className="text-xs text-slate-400 line-clamp-1">{t.mensaje}</p>
                </button>
              ))}
            </div>

            <div className="lg:col-span-7 rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
              {!ticketSelected ? (
                <div className="py-16 text-center text-xs text-slate-400">
                  Selecciona un ticket a la izquierda para abrir la conversación, aplicar macros y notas internas.
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                    <div>
                      <h3 className="text-sm font-black">{ticketSelected.asunto}</h3>
                      <p className="text-[11px] text-slate-400">
                        {ticketSelected.empresa_nombre || "Cliente"} · Categoría: {ticketSelected.categoria || "General"}
                      </p>
                    </div>
                    <span className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase bg-slate-800">
                      {ticketSelected.estado}
                    </span>
                  </div>

                  {/* Hilo de mensajes */}
                  <div className="space-y-2 max-h-60 overflow-y-auto">
                    {(ticketSelected.hilo || [
                      {
                        autor: "Cliente",
                        texto: ticketSelected.mensaje,
                        fecha: ticketSelected.created_at,
                      },
                    ]).map((m, idx) => (
                      <div
                        key={idx}
                        className={`p-3 rounded-xl text-xs ${
                          m.autor.includes("Zentra")
                            ? "bg-blue-600/15 border border-blue-500/30 ml-6"
                            : "bg-slate-950 border border-slate-800 mr-6"
                        }`}
                      >
                        <p className="font-bold text-[10px] text-slate-400 mb-1">{m.autor}</p>
                        <p className="text-slate-200">{m.texto}</p>
                      </div>
                    ))}
                  </div>

                  {/* Macros rápidas */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[10px] font-bold uppercase text-slate-500">Macros:</span>
                    {MACROS_SOPORTE.map((m) => (
                      <button
                        key={m.label}
                        type="button"
                        onClick={() => setTicketReply(m.texto)}
                        className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-semibold text-blue-300"
                      >
                        + {m.label}
                      </button>
                    ))}
                  </div>

                  <textarea
                    rows={3}
                    placeholder="Escribe tu respuesta al cliente..."
                    value={ticketReply}
                    onChange={(e) => setTicketReply(e.target.value)}
                    className="w-full p-3 rounded-xl bg-slate-950 border border-slate-700 text-xs"
                  />

                  <input
                    type="text"
                    placeholder="Nota interna privada (solo visible para ti)..."
                    value={ticketNotaInterna}
                    onChange={(e) => setTicketNotaInterna(e.target.value)}
                    className="w-full h-9 px-3 rounded-xl bg-amber-500/5 border border-amber-500/20 text-xs text-amber-200"
                  />

                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => enviarRespuestaHilo(false)}
                      className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-xs font-bold"
                    >
                      Responder
                    </button>
                    <button
                      type="button"
                      onClick={() => enviarRespuestaHilo(true)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-bold"
                    >
                      <Send className="w-3.5 h-3.5" />
                      Responder y Resolver
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB: COMUNICADOS */}
        {tab === "comunicados" && (
          <div className="grid lg:grid-cols-12 gap-6">
            <form
              onSubmit={handlePublicarComunicado}
              className="lg:col-span-5 rounded-2xl border border-slate-800 bg-slate-900/70 p-5 space-y-3 h-fit"
            >
              <h2 className="text-sm font-bold">Publicar Comunicado Global</h2>
              <input
                type="text"
                required
                placeholder="Título del aviso"
                value={comForm.titulo}
                onChange={(e) => setComForm({ ...comForm, titulo: e.target.value })}
                className="w-full h-10 px-3 rounded-xl bg-slate-950 border border-slate-700 text-xs"
              />
              <select
                value={comForm.tipo}
                onChange={(e) => setComForm({ ...comForm, tipo: e.target.value })}
                className="w-full h-10 px-3 rounded-xl bg-slate-950 border border-slate-700 text-xs"
              >
                <option value="novedad">Novedad / Nueva función</option>
                <option value="info">Aviso informativo</option>
                <option value="alerta">Mantenimiento / Alerta</option>
              </select>
              <textarea
                rows={3}
                required
                placeholder="Mensaje para todas las empresas..."
                value={comForm.mensaje}
                onChange={(e) => setComForm({ ...comForm, mensaje: e.target.value })}
                className="w-full p-3 rounded-xl bg-slate-950 border border-slate-700 text-xs"
              />
              <button type="submit" className="w-full h-10 rounded-xl bg-blue-600 hover:bg-blue-500 text-xs font-bold">
                Publicar Comunicado
              </button>
            </form>

            <div className="lg:col-span-7 space-y-3">
              {comunicados.map((c) => (
                <div key={c.id} className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 space-y-1">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold">{c.titulo}</h3>
                    <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-full bg-blue-500/15 text-blue-400">
                      {c.tipo}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300">{c.mensaje}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB: CUPONES & PARTNERS */}
        {tab === "partners" && (
          <div className="grid lg:grid-cols-12 gap-5">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!cuponForm.codigo.trim()) return;
                const nuevo = { id: `cup-${Date.now()}`, ...cuponForm, codigo: cuponForm.codigo.toUpperCase(), usos: 0 };
                const next = [nuevo, ...cupones];
                setCupones(next);
                try { localStorage.setItem("zentra_cupones_partners", JSON.stringify(next)); } catch {}
                registrarAudit("Cupón Creado", `${nuevo.codigo} (${nuevo.descuento_pct}% desc · Partner: ${nuevo.partner || "Directo"})`);
                setCuponForm({ codigo: "", descuento_pct: 15, partner: "", comision_pct: 20 });
              }}
              className="lg:col-span-5 rounded-2xl border border-slate-800 bg-slate-900/70 p-5 space-y-3"
            >
              <h3 className="text-sm font-black">Nuevo Cupón / Partner (Canal Saint)</h3>
              <input
                type="text"
                required
                placeholder="Código promo (ej: LANZAMIENTO30)"
                value={cuponForm.codigo}
                onChange={(e) => setCuponForm({ ...cuponForm, codigo: e.target.value.toUpperCase() })}
                className="w-full h-10 px-3 rounded-xl bg-slate-950 border border-slate-700 text-xs font-mono"
              />
              <input
                type="text"
                placeholder="Nombre del Partner / Vendedor (opcional)"
                value={cuponForm.partner}
                onChange={(e) => setCuponForm({ ...cuponForm, partner: e.target.value })}
                className="w-full h-10 px-3 rounded-xl bg-slate-950 border border-slate-700 text-xs"
              />
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] text-slate-400 block mb-1">% Descuento Cliente</label>
                  <input
                    type="number"
                    value={cuponForm.descuento_pct}
                    onChange={(e) => setCuponForm({ ...cuponForm, descuento_pct: Number(e.target.value) || 0 })}
                    className="w-full h-9 px-3 rounded-xl bg-slate-950 border border-slate-700 text-xs"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-400 block mb-1">% Comisión Partner</label>
                  <input
                    type="number"
                    value={cuponForm.comision_pct}
                    onChange={(e) => setCuponForm({ ...cuponForm, comision_pct: Number(e.target.value) || 0 })}
                    className="w-full h-9 px-3 rounded-xl bg-slate-950 border border-slate-700 text-xs"
                  />
                </div>
              </div>
              <button type="submit" className="w-full h-10 rounded-xl bg-blue-600 hover:bg-blue-500 text-xs font-bold">
                Crear Cupón / Partner
              </button>
            </form>

            <div className="lg:col-span-7 space-y-3">
              {cupones.map((c) => (
                <div key={c.id} className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 flex items-center justify-between text-xs">
                  <div>
                    <p className="font-mono font-black text-emerald-400 text-sm">{c.codigo}</p>
                    <p className="text-slate-400">Partner: {c.partner || "Directo"} · Comisión: {c.comision_pct}%</p>
                  </div>
                  <div className="text-right">
                    <span className="px-2.5 py-1 rounded-full bg-blue-500/15 text-blue-400 font-bold">
                      -{c.descuento_pct}% OFF
                    </span>
                    <p className="text-[11px] text-slate-500 mt-1">{c.usos} usos registrados</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB: RADAR DE RIESGO & AUDIT LOG */}
        {tab === "auditoria" && (
          <div className="grid lg:grid-cols-2 gap-5">
            <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 space-y-3">
              <h3 className="text-sm font-black text-amber-400">Radar de Riesgo & Adopción</h3>
              <p className="text-xs text-slate-400">Empresas en trial o con cobranza vencida que requieren contacto preventivo:</p>
              <div className="space-y-2">
                {empresas
                  .filter((e) => e.estado_suscripcion !== "activo" || porVencerOMorosas.some((m) => m.id === e.id))
                  .map((e) => (
                    <div key={e.id} className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between text-xs">
                      <div>
                        <p className="font-bold">{e.nombre}</p>
                        <p className="text-[11px] text-slate-400">Plan {e.plan} · Estado: {e.estado_suscripcion}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setEmpresaSelected(e)}
                        className="px-3 py-1 rounded-lg bg-amber-600/20 text-amber-400 font-bold"
                      >
                        Gestionar
                      </button>
                    </div>
                  ))}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 space-y-3">
              <h3 className="text-sm font-black text-indigo-400">Audit Log de Super Admin</h3>
              {auditLogs.length === 0 ? (
                <p className="text-xs text-slate-500">Las acciones administrativas (impersonación, feature flags, cupones) quedarán registradas aquí.</p>
              ) : (
                <div className="space-y-2 max-h-72 overflow-y-auto">
                  {auditLogs.map((a) => (
                    <div key={a.id} className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs">
                      <div className="flex justify-between">
                        <span className="font-bold text-indigo-300">{a.accion}</span>
                        <span className="text-[10px] text-slate-500">{new Date(a.fecha).toLocaleString("es-VE")}</span>
                      </div>
                      <p className="text-slate-300 mt-0.5">{a.detalle}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {/* DRAWER FICHA 360 PROSPECTO */}
      {leadSelected && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex justify-end">
          <div className="w-full max-w-md bg-slate-900 border-l border-slate-800 p-6 h-full overflow-y-auto space-y-5">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h2 className="text-base font-black">{leadSelected.nombre_negocio}</h2>
                <p className="text-xs text-slate-400">{leadSelected.nombre_dueno} · {leadSelected.rubro}</p>
              </div>
              <button type="button" onClick={() => setLeadSelected(null)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>

            <div className="space-y-2 text-xs">
              <p><strong>Teléfono:</strong> {leadSelected.telefono}</p>
              <p><strong>Correo:</strong> {leadSelected.email}</p>
              <p><strong>RIF:</strong> {leadSelected.rif || "No indicado"}</p>
              <p><strong>Plan de interés:</strong> {leadSelected.plan.toUpperCase()}</p>
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1.5">
                Mover etapa del Pipeline
              </label>
              <select
                value={leadSelected.estado}
                onChange={(e) => moverEtapaLead(leadSelected, e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-slate-950 border border-slate-700 text-xs font-bold"
              >
                {ETAPAS_EMBUDO.map((et) => (
                  <option key={et.id} value={et.id}>{et.label}</option>
                ))}
              </select>
            </div>

            <div className="flex gap-2">
              <a
                href={`https://wa.me/${telefonoParaWhatsApp(leadSelected.telefono)}?text=${encodeURIComponent(
                  `Hola ${leadSelected.nombre_dueno}, te contactamos de Zentra ERP por ${leadSelected.nombre_negocio}.`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 h-10 rounded-xl bg-emerald-600/20 border border-emerald-500/30 text-emerald-400 text-xs font-bold flex items-center justify-center gap-1.5"
              >
                <PhoneCall className="w-3.5 h-3.5" /> WhatsApp
              </a>
              <button
                type="button"
                onClick={() => generarEnlaceActivacion(leadSelected)}
                className="flex-1 h-10 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold flex items-center justify-center gap-1.5"
              >
                {copiedId === leadSelected.id ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5" /> ¡Copiado!
                  </>
                ) : (
                  <>
                    <Link2 className="w-3.5 h-3.5" /> Copiar Enlace
                  </>
                )}
              </button>
            </div>

            <div className="space-y-2 pt-2 border-t border-slate-800">
              <p className="text-[11px] font-bold uppercase text-slate-400">Bitácora de seguimiento</p>
              <div className="rounded-xl bg-slate-950 border border-slate-800 p-3 text-xs text-slate-300 whitespace-pre-line min-h-[70px]">
                {leadSelected.notas || "Sin notas de seguimiento aún."}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Agregar nota de llamada..."
                  value={leadNota}
                  onChange={(e) => setLeadNota(e.target.value)}
                  className="flex-1 h-9 px-3 rounded-xl bg-slate-950 border border-slate-700 text-xs"
                />
                <button
                  type="button"
                  onClick={guardarNotaLead}
                  className="px-3 h-9 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold"
                >
                  Guardar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* DRAWER FICHA 360 EMPRESA + PODERES (SOPORTE NIVEL 2) */}
      {empresaSelected && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex justify-end">
          <div className="w-full max-w-lg bg-slate-900 border-l border-slate-800 p-6 h-full overflow-y-auto space-y-5">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h2 className="text-base font-black">{empresaSelected.nombre}</h2>
                <p className="text-xs font-mono text-slate-400">{empresaSelected.rif || "Sin RIF"}</p>
              </div>
              <button type="button" onClick={() => setEmpresaSelected(null)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => entrarComoSoporte(empresaSelected.id, empresaSelected.nombre)}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold"
              >
                <ExternalLink className="w-3.5 h-3.5" /> Impersonar (Ver como Empresa)
              </button>
              <button
                type="button"
                onClick={() => extenderCorte(empresaSelected, 30)}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-blue-600/20 text-blue-400 text-xs font-bold"
              >
                <CalendarPlus className="w-3.5 h-3.5" /> +30 días
              </button>
              {empresaSelected.estado_suscripcion !== "suspendido" ? (
                <button
                  type="button"
                  onClick={() => cambiarEstadoEmpresa(empresaSelected, "suspendido")}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-red-600/20 text-red-400 text-xs font-bold"
                >
                  <Ban className="w-3.5 h-3.5" /> Suspender
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => cambiarEstadoEmpresa(empresaSelected, "activo")}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-emerald-600/20 text-emerald-400 text-xs font-bold"
                >
                  <PlayCircle className="w-3.5 h-3.5" /> Reactivar
                </button>
              )}
            </div>

            {/* Feature Flags por Empresa */}
            <div className="space-y-2 pt-2 border-t border-slate-800">
              <h3 className="text-xs font-black uppercase text-slate-300">Feature Flags (Módulos Activos)</h3>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { key: "pos_rapido", label: "POS / Caja Rápida" },
                  { key: "multi_almacen", label: "Multi-Almacén" },
                  { key: "seniat_reportes", label: "Libros SENIAT" },
                  { key: "compras_proveedores", label: "Compras & CxP" },
                ].map((f) => {
                  const flagsEmp = featureFlags[empresaSelected.id] || { pos_rapido: true, multi_almacen: true, seniat_reportes: true, compras_proveedores: true };
                  const activo = flagsEmp[f.key] !== false;
                  return (
                    <label key={f.key} className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs cursor-pointer">
                      <span>{f.label}</span>
                      <input
                        type="checkbox"
                        checked={activo}
                        onChange={() => toggleFeatureFlag(empresaSelected.id, f.key)}
                      />
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="space-y-3 pt-2 border-t border-slate-800">
              <h3 className="text-xs font-black uppercase text-slate-300 flex items-center gap-1.5">
                <Shield className="w-4 h-4 text-indigo-400" />
                Usuarios & Poderes Directos (Soporte N2)
              </h3>
              <div className="space-y-2">
                {empresaUsers.map((u) => (
                  <div key={u.id} className="rounded-xl bg-slate-950 border border-slate-800 p-3 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <div>
                        <p className="font-bold">{u.nombre}</p>
                        <p className="text-[11px] text-slate-400">{u.email} · Rol: {u.rol_id}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setUserPoderSelected(userPoderSelected === u.id ? null : u.id)}
                        className="px-2.5 py-1 rounded-lg bg-indigo-600/20 text-indigo-300 text-[11px] font-bold"
                      >
                        {userPoderSelected === u.id ? "Cerrar Poderes" : "Editar Poderes"}
                      </button>
                    </div>

                    {userPoderSelected === u.id && (
                      <div className="pt-2 border-t border-slate-800 grid grid-cols-1 gap-1.5 max-h-48 overflow-y-auto">
                        {GRUPOS_PERMISOS.flatMap((g) => g.permisos).map((perm) => {
                          const activo = (u.permisos_custom || []).includes(perm.id);
                          return (
                            <label
                              key={perm.id}
                              className="flex items-center justify-between text-[11px] px-2 py-1 rounded bg-slate-900 cursor-pointer"
                            >
                              <span>{perm.nombre}</span>
                              <input
                                type="checkbox"
                                checked={activo}
                                onChange={() => togglePoderUsuario(u.id, perm.id)}
                              />
                            </label>
                          );
                        })}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
