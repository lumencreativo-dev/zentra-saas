"use client";

import { useState, useRef, useEffect, useMemo } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTheme } from "next-themes";
import Image from "next/image";
import Link from "next/link";
import {
  LayoutDashboard, FileEdit, Receipt, History,
  Kanban, Users, Package, UploadCloud,
  Sparkles, Globe, Plus, LayoutGrid,
  Settings, LogOut, ChevronDown, ChevronRight, Sun, Moon, Monitor,
  Repeat, Wrench, Wallet, BarChart3, Clock, UserCheck, X, Menu,
  Calendar, ClipboardCheck, HardHat, Boxes, User as UserIcon,
  CreditCard, Truck, ArrowUpDown, LifeBuoy, Ticket, ShieldCheck,
  BookOpen, Megaphone, Send, MessageSquare, Search, Zap,
  Calculator, AlertOctagon, PhoneCall, Radio, Eye
} from "lucide-react";
import { useUsuario } from "@/hooks/useUsuario";
import { useEmpresa } from "@/hooks/useEmpresa";
import { supabase } from "@/lib/supabase/client";
import { GuidedTourTrigger } from "@/components/cotizador/GuidedTour";
import { ZentraLogo } from "@/components/brand/ZentraLogo";
import { calcularEstadoCobranza } from "@/lib/saasBilling";

import { tienePermiso } from "@/lib/permissions";

// ── Tipos ────────────────────────────────────────────────────────
export interface PlaceholderInfo {
  title: string;
  description: string;
  icon: any;
}

export interface SidebarItem {
  href: string;
  icon: any;
  label: string;
  badge?: string;
  permiso?: string;
  isPlaceholder?: boolean;
  placeholder?: PlaceholderInfo;
}

export interface SidebarSection {
  id: string;
  title: string;
  badge?: string;
  badgeColor?: "amber" | "emerald" | "gray";
  permisoGrupo?: string;
  items: SidebarItem[];
}

const MODULE_COLORS: Record<string, { bg: string; text: string; border: string }> = {
  "/dashboard": { bg: "bg-blue-500/15", text: "text-blue-400", border: "border-blue-500/30" },
  "/crm": { bg: "bg-amber-500/15", text: "text-amber-400", border: "border-amber-500/30" },
  "/facturacion": { bg: "bg-emerald-500/15", text: "text-emerald-400", border: "border-emerald-500/30" },
  "/historial-facturas": { bg: "bg-teal-500/15", text: "text-teal-400", border: "border-teal-500/30" },
  "/clientes": { bg: "bg-cyan-500/15", text: "text-cyan-400", border: "border-cyan-500/30" },
  "/inventario": { bg: "bg-blue-500/15", text: "text-blue-400", border: "border-blue-500/30" },
  "/servicios": { bg: "bg-violet-500/15", text: "text-violet-400", border: "border-violet-500/30" },
  "/importar": { bg: "bg-slate-500/15", text: "text-slate-300", border: "border-slate-500/30" },
  "/proveedores": { bg: "bg-orange-500/15", text: "text-orange-400", border: "border-orange-500/30" },
  "/kardex": { bg: "bg-indigo-500/15", text: "text-indigo-400", border: "border-indigo-500/30" },
  "/almacenes": { bg: "bg-sky-500/15", text: "text-sky-400", border: "border-sky-500/30" },
  "/reportes": { bg: "bg-purple-500/15", text: "text-purple-400", border: "border-purple-500/30" },
  "/finanzas": { bg: "bg-emerald-500/15", text: "text-emerald-400", border: "border-emerald-500/30" },
  "/marketing": { bg: "bg-pink-500/15", text: "text-pink-400", border: "border-pink-500/30" },
  "/equipo": { bg: "bg-yellow-500/15", text: "text-yellow-400", border: "border-yellow-500/30" },
  "/novedades": { bg: "bg-cyan-500/15", text: "text-cyan-400", border: "border-cyan-500/30" },
  "/perfil": { bg: "bg-gray-500/15", text: "text-gray-300", border: "border-gray-500/30" },
};

// ── Configuración Maestra de Módulos (Sidebar ERP Desktop & Móvil) ─
const SIDEBAR_SECTIONS: SidebarSection[] = [
  // ── 1. PANEL PRINCIPAL ───────────────────────────────
  {
    id: "inicio",
    title: "PANEL PRINCIPAL",
    items: [
      { href: "/dashboard", icon: LayoutDashboard, label: "Dashboard General" },
    ],
  },

  // ── 2. ÁREA DE VENTAS & FACTURACIÓN ─────────────────────
  {
    id: "ventas",
    title: "VENTAS & FACTURACIÓN",
    permisoGrupo: "ventas",
    items: [
      { href: "/crm",                icon: FileEdit, label: "Cotizaciones & CRM", permiso: "ventas.cotizar" },
      { href: "/facturacion",        icon: Receipt,  label: "Facturación / POS",  permiso: "ventas.facturar" },
      { href: "/historial-facturas", icon: History,  label: "Historial de Facturas", permiso: "ventas.ver_global" },
      { href: "/clientes",          icon: Users,    label: "Directorio de Clientes", permiso: "ventas.clientes" },
    ],
  },

  // ── 3. ALMACÉN & CATÁLOGO ───────────────────────────────
  {
    id: "inventario",
    title: "ALMACÉN & CATÁLOGO",
    permisoGrupo: "inventario",
    items: [
      { href: "/inventario", icon: Package,     label: "Inventario de Productos", permiso: "inventario.ver" },
      { href: "/servicios",  icon: Wrench,      label: "Servicios", permiso: "inventario.ver" },
      { href: "/importar",   icon: UploadCloud, label: "Carga Masiva (CSV)", permiso: "inventario.importar" },
      {
        href: "/kardex",
        icon: ArrowUpDown,
        label: "Kardex & Movimientos",
        permiso: "inventario.gestionar",
      },
      {
        href: "/proveedores",
        icon: Truck,
        label: "Proveedores & Compras",
        permiso: "inventario.gestionar",
      },
      {
        href: "/almacenes",
        icon: Boxes,
        label: "Multi-Almacén",
        permiso: "inventario.gestionar",
      },
    ],
  },

  // ── 4. FINANZAS & TESORERÍA ──────────────────────────
  {
    id: "finanzas",
    title: "FINANZAS & TESORERÍA",
    badge: "ACTIVO",
    badgeColor: "emerald",
    permisoGrupo: "finanzas",
    items: [
      { href: "/finanzas?tab=resumen",     icon: BarChart3,  label: "Resumen & Tasas BCV", permiso: "finanzas.dashboard" },
      { href: "/finanzas?tab=cuentas",     icon: Wallet,     label: "Cuentas, Cajas & Bancos", permiso: "finanzas.cajas" },
      { href: "/finanzas?tab=cxc",         icon: Clock,      label: "Cuentas por Cobrar (CxC)", permiso: "finanzas.cxc" },
      { href: "/finanzas?tab=cxp",         icon: CreditCard, label: "Cuentas por Pagar (CxP)", permiso: "finanzas.cxp" },
      { href: "/finanzas?tab=movimientos", icon: ArrowUpDown,label: "Libro de Movimientos", permiso: "finanzas.dashboard" },
      { href: "/reportes",                 icon: ClipboardCheck, label: "Reportes & Libros SENIAT", permiso: "finanzas.reportes" },
    ],
  },

  // ── 5. ADMINISTRACIÓN & SISTEMA ───────────────────────
  {
    id: "configuracion",
    title: "ADMINISTRACIÓN",
    items: [
      { href: "/equipo",         icon: UserCheck,  label: "Mi Equipo & Roles", permiso: "administracion.roles" },
      { href: "/menu",           icon: Settings,   label: "Ajustes de Empresa", permiso: "administracion.configuracion" },
      { href: "/mi-suscripcion", icon: CreditCard, label: "Mi Suscripción y Pagos", permiso: "administracion.configuracion" },
      { href: "/perfil",         icon: UserIcon,   label: "Mi Perfil" },
      { href: "/novedades",      icon: Sparkles,   label: "Novedades & Versiones" },
    ],
  },
];

export default function NavShell({ children }: { children: React.ReactNode }) {
  const pathname  = usePathname();
  const router    = useRouter();
  const searchParams = useSearchParams();
  const { theme, setTheme } = useTheme();
  const {
    usuario,
    usuarioReal,
    rolSimulado,
    setRolSimulado,
    esSimulando,
    loading: cargandoUsuario
  } = useUsuario();
  const { empresa } = useEmpresa();
  const [mounted, setMounted] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerSearch, setDrawerSearch] = useState("");
  const [quickActionsOpen, setQuickActionsOpen] = useState(false);
  const [activePlaceholder, setActivePlaceholder] = useState<PlaceholderInfo | null>(null);
  const [soporteOpen, setSoporteOpen] = useState(false);
  const [soporteAsunto, setSoporteAsunto] = useState("");
  const [soporteMensaje, setSoporteMensaje] = useState("");
  const [soporteEnviando, setSoporteEnviando] = useState(false);
  const [soporteEnviado, setSoporteEnviado] = useState(false);

  // Secciones expandidas en el Sidebar Desktop
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
    inicio: true,
    ventas: true,
    inventario: true,
    finanzas: false,
    marketing: false,
    configuracion: true,
  });

  // Permisos efectivos del usuario activo
  const permisosUsuario: string[] = usuario?.roles?.permisos || (usuario?.rol_id === "admin" ? ["*"] : []);

  const seccionesActivas = SIDEBAR_SECTIONS;

  const esSuperAdminReal = usuarioReal?.rol_id === "admin" || (usuarioReal?.roles?.permisos || []).includes("*");

  // Evitar hydration mismatch
  useEffect(() => {
    setMounted(true);
  }, []);

  // Cerrar Drawer y Quick Actions automáticamente al cambiar de ruta
  useEffect(() => {
    setDrawerOpen(false);
    setQuickActionsOpen(false);
    setDrawerSearch("");
  }, [pathname, searchParams]);

  // Auto-expandir la sección correspondiente a la ruta activa
  useEffect(() => {
    for (const section of seccionesActivas) {
      const match = section.items.some(it => {
        if (it.isPlaceholder) return false;
        const [cleanHref] = it.href.split("?");
        return pathname.startsWith(cleanHref);
      });
      if (match) {
        setExpandedSections(prev => ({ ...prev, [section.id]: true }));
      }
    }
  }, [pathname]);

  const toggleSection = (sectionId: string) => {
    setExpandedSections(prev => ({ ...prev, [sectionId]: !prev[sectionId] }));
  };

  const handleLogout = async () => {
    try {
      localStorage.removeItem("zentra_demo_session");
      document.cookie = "zentra_demo=; path=/; max-age=0";
      await supabase.auth.signOut();
    } catch (e) {
      console.error(e);
    }
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
  };

  const isActive = (href: string) => {
    if (href === "/dashboard") return pathname === "/dashboard" || pathname === "/";
    if (href === "/crm" && pathname === "/nueva") return true;
    const [pathPart, queryPart] = href.split("?");
    const pathMatches = pathname === pathPart || (pathPart !== "/dashboard" && pathname.startsWith(pathPart));
    if (!pathMatches) return false;

    // Distinción precisa para CRM Pipeline vs Historial de Cotizaciones
    if (pathPart === "/crm") {
      const currentView = searchParams ? searchParams.get("view") : null;
      if (queryPart === "view=list") {
        return currentView === "list";
      }
      if (queryPart === "view=kanban") {
        return currentView === "kanban" || !currentView;
      }
      // Enlace general a /crm (ej: pestaña móvil "Ventas")
      return true;
    }

    // Distinción precisa para pestañas de Suscripciones
    if (pathPart === "/suscripciones") {
      const currentTab = searchParams ? searchParams.get("tab") : null;
      if (queryPart) {
        const expectedTab = queryPart.replace("tab=", "");
        if (currentTab) return currentTab === expectedTab;
        return expectedTab === "starlink";
      }
      return !currentTab || currentTab === "starlink";
    }

    if (queryPart && searchParams) {
      const currentQuery = searchParams.toString();
      return currentQuery.includes(queryPart);
    }
    return true;
  };

  const isLoginPage = pathname === "/login";

  const THEME_OPTIONS = [
    { key: "light",  icon: Sun,     label: "Claro" },
    { key: "dark",   icon: Moon,    label: "Oscuro" },
    { key: "system", icon: Monitor, label: "Automático" },
  ];

  // Acciones Rápidas para el Botón Central Flotante Móvil (+)
  const ACCIONES_RAPIDAS = [
    {
      label: "Nueva Cotización",
      desc: "Crear propuesta comercial",
      href: "/nueva",
      icon: FileEdit,
      color: "bg-blue-500/10 text-blue-500 border-blue-500/20",
      permiso: "ventas.cotizar",
    },
    {
      label: "Facturación / POS",
      desc: "Emitir factura o venta rápida",
      href: "/facturacion",
      icon: Receipt,
      color: "bg-emerald-500/10 text-emerald-500 border-emerald-500/20",
      permiso: "ventas.facturar",
    },
    {
      label: "Registrar Cliente",
      desc: "Alta de contacto o empresa",
      href: "/clientes",
      icon: Users,
      color: "bg-cyan-500/10 text-cyan-500 border-cyan-500/20",
      permiso: "ventas.clientes",
    },
    {
      label: "Consultar Stock",
      desc: "Ver precios y existencias",
      href: "/inventario",
      icon: Package,
      color: "bg-purple-500/10 text-purple-500 border-purple-500/20",
      permiso: "inventario.ver",
    },
  ];

  const badgeStyles = (badgeColor?: string) => {
    switch (badgeColor) {
      case "amber":
        return "bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 border-amber-300 dark:border-amber-800";
      case "emerald":
        return "bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800";
      default:
        return "bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 border-gray-300 dark:border-gray-700";
    }
  };

  return (
    <div className={`min-h-screen bg-[var(--ts-bg)] transition-colors duration-200 ${!isLoginPage ? "pb-24 md:pb-0" : ""}`}>

      {!isLoginPage ? (
        <div className="flex min-h-screen">

          {/* ══════════════════════════════════════════════
              SIDEBAR DESKTOP (ERP MODULAR · HUB & SPOKE)
          ══════════════════════════════════════════════ */}
          <aside className="hidden md:flex flex-col w-64 bg-[var(--ts-surface)] border-r border-[var(--ts-border)] fixed top-0 bottom-0 left-0 z-40 shadow-[var(--ts-shadow)]">
            
            {/* Header del Sidebar: Logo */}
            <div className="p-4 flex items-center justify-between border-b border-[var(--ts-border)]">
              <Link href="/dashboard" className="flex items-center gap-2.5 group">
                {empresa.logo_url ? (
                  <img
                    src={empresa.logo_url}
                    alt={empresa.nombre}
                    className="w-8 h-8 rounded-lg object-contain bg-white p-0.5 shadow-sm"
                  />
                ) : (
                  <ZentraLogo variant="icon" size={32} />
                )}
                <div className="flex flex-col leading-none min-w-0">
                  <div className="flex items-center gap-1">
                    <span className="font-black text-sm tracking-tight text-[var(--ts-text-primary)] truncate max-w-[125px]">
                      {empresa.nombre || "Zentra"}
                    </span>
                    <span className="px-1.5 py-0.5 rounded text-[8px] font-black uppercase tracking-widest ml-1 bg-blue-500/15 text-blue-500">
                      ERP
                    </span>
                  </div>
                  <span className="text-[9px] text-[var(--ts-text-muted)] font-semibold mt-0.5 truncate">
                    {empresa.rif || "Zentra SaaS"}
                  </span>
                </div>
              </Link>
            </div>

            {/* Botón CTA Superior: + Nueva Cotización */}
            {tienePermiso(permisosUsuario, "ventas.cotizar") && (
              <div className="p-3 pb-2">
                <Link
                  href="/nueva"
                  className="w-full flex items-center justify-center gap-2 bg-[var(--ts-red)] hover:bg-red-700 text-white font-bold text-xs py-2.5 px-4 rounded-xl transition-all shadow-md active:scale-95"
                >
                  <Plus className="w-4 h-4" />
                  <span>Nueva Cotización</span>
                </Link>
              </div>
            )}

            {/* Navegación Modular por Categorías (Acordeón ERP / Campo) */}
            <div className="flex-1 overflow-y-auto px-3 py-2 space-y-2.5 scrollbar-thin">
              {seccionesActivas.map((section) => {
                const itemsVisibles = section.items.filter((item) => {
                  if (!item.permiso) return true;
                  return tienePermiso(permisosUsuario, item.permiso);
                });

                if (itemsVisibles.length === 0) return null;

                const isExpanded = expandedSections[section.id] ?? true;
                const sectionHasActive = itemsVisibles.some(it => !it.isPlaceholder && isActive(it.href));

                return (
                  <div key={section.id} className="rounded-xl transition-colors">
                    {/* Header de Categoría Clicable para Colapsar/Expandir */}
                    <button
                      type="button"
                      onClick={() => toggleSection(section.id)}
                      className="w-full flex items-center justify-between px-2.5 py-1.5 text-left rounded-lg hover:bg-[var(--ts-surface-2)] transition-colors group"
                    >
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className={`text-[10px] font-black tracking-wider uppercase transition-colors truncate ${
                          sectionHasActive ? "text-[var(--ts-red)]" : "text-[var(--ts-text-muted)] group-hover:text-[var(--ts-text-primary)]"
                        }`}>
                          {section.title}
                        </span>
                        {section.badge && (
                          <span className={`text-[7px] font-black uppercase px-1.5 py-0.2 border rounded-full shrink-0 ${badgeStyles(section.badgeColor)}`}>
                            {section.badge}
                          </span>
                        )}
                      </div>
                      <ChevronDown className={`w-3 h-3 text-[var(--ts-text-muted)] transition-transform duration-200 shrink-0 ${
                        isExpanded ? "rotate-0" : "-rotate-90 opacity-60"
                      }`} />
                    </button>

                    {/* Sub-módulos Desplegables */}
                    {isExpanded && (
                      <div className="mt-1 space-y-0.5 pl-1 border-l-2 border-[var(--ts-border-2)] ml-2.5">
                        {itemsVisibles.map((item, itemIdx) => {
                          const Icon = item.icon;
                          const isPlaceholder = Boolean(item.isPlaceholder);
                          const active = !isPlaceholder && isActive(item.href);

                          if (isPlaceholder) {
                            return (
                              <button
                                key={itemIdx}
                                onClick={() => setActivePlaceholder(item.placeholder || null)}
                                className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-medium text-[var(--ts-text-muted)] hover:bg-[var(--ts-surface-2)] hover:text-[var(--ts-text-primary)] transition-all text-left group"
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  <Icon className="w-3.5 h-3.5 opacity-60 group-hover:opacity-100 transition-opacity shrink-0" />
                                  <span className="truncate">{item.label}</span>
                                </div>
                                <span className="text-[7px] font-black uppercase px-1 py-0.2 rounded bg-[var(--ts-border)] text-[var(--ts-text-muted)] shrink-0 ml-1">
                                  {item.badge || "Próx"}
                                </span>
                              </button>
                            );
                          }

                          return (
                            <Link
                              key={itemIdx}
                              href={item.href}
                              className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs transition-all ${
                                active
                                  ? "bg-[var(--ts-red-subtle)] text-[var(--ts-red)] font-bold shadow-xs"
                                  : "font-medium text-[var(--ts-text-muted)] hover:bg-[var(--ts-surface-2)] hover:text-[var(--ts-text-primary)]"
                              }`}
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <Icon className={`w-3.5 h-3.5 shrink-0 ${active ? "text-[var(--ts-red)]" : "opacity-70"}`} />
                                <span className="truncate">{item.label}</span>
                              </div>
                              {active && (
                                <span className="w-1.5 h-1.5 rounded-full bg-[var(--ts-red)] shrink-0" />
                              )}
                            </Link>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Footer del Sidebar: Perfil y Salir */}
            <div className="p-3 border-t border-[var(--ts-border)] bg-[var(--ts-surface-2)]">
              <div className="flex items-center justify-between">
                <Link
                  href="/perfil"
                  className="flex items-center gap-2.5 min-w-0 p-1 rounded-xl hover:bg-[var(--ts-surface)] transition-all flex-1 group"
                  title="Ver Mi Perfil"
                >
                  <div
                    className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-black shrink-0 overflow-hidden shadow-2xs"
                    style={{ backgroundColor: usuario?.roles?.color || "var(--ts-red)" }}
                  >
                    {usuario?.avatar_url ? (
                      <img src={usuario.avatar_url} alt={usuario.nombre} className="w-full h-full object-cover" />
                    ) : (
                      <span>{usuario?.nombre ? usuario.nombre.substring(0, 2).toUpperCase() : "TS"}</span>
                    )}
                  </div>
                  {cargandoUsuario ? (
                    <div className="space-y-1 py-1">
                      <div className="h-3 w-20 bg-[var(--ts-border)] rounded animate-pulse" />
                      <div className="h-2 w-14 bg-[var(--ts-border)]/60 rounded animate-pulse" />
                    </div>
                  ) : (
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[var(--ts-text-primary)] truncate group-hover:text-[var(--ts-red)] transition-colors">
                        {usuario?.nombre || "Usuario"}
                      </p>
                      <p className="text-[10px] text-[var(--ts-text-muted)] truncate flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                        <span>{usuario?.roles?.nombre || "Personal"}</span>
                      </p>
                    </div>
                  )}
                </Link>

                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
                    className="p-1.5 rounded-lg text-[var(--ts-text-muted)] hover:text-[var(--ts-text-primary)] hover:bg-[var(--ts-surface)] transition-colors"
                    title="Alternar tema"
                  >
                    {mounted ? (
                      theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />
                    ) : (
                      <div className="w-4 h-4" />
                    )}
                  </button>
                  <button
                    onClick={handleLogout}
                    className="p-1.5 rounded-lg text-[var(--ts-text-muted)] hover:text-[var(--ts-red)] hover:bg-[var(--ts-surface)] transition-colors"
                    title="Cerrar sesión"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

          </aside>

          {/* ══════════════════════════════════════════════
              CONTENIDO CENTRAL CON HEADERS (DESKTOP & MÓVIL)
          ══════════════════════════════════════════════ */}
          <div className="flex-1 md:pl-64 flex flex-col min-w-0">
            
            {/* Header Móvil Superior (Sticky) */}
            <header className="flex md:hidden h-14 bg-[var(--ts-surface)] border-b border-[var(--ts-border)] px-3 items-center justify-between sticky top-0 z-30 shadow-xs">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setDrawerOpen(true)}
                  className="p-2 -ml-1 text-[var(--ts-text-muted)] hover:text-[var(--ts-text-primary)] hover:bg-[var(--ts-surface-2)] rounded-xl transition-colors active:scale-95"
                  aria-label="Abrir menú de navegación"
                >
                  <Menu className="w-5 h-5" />
                </button>
                <Link href="/dashboard" className="flex items-center gap-1.5">
                  {empresa.logo_url ? (
                    <img
                      src={empresa.logo_url}
                      alt={empresa.nombre}
                      className="w-6 h-6 rounded-md object-contain bg-white p-0.5 shadow-sm"
                    />
                  ) : (
                    <ZentraLogo variant="icon" size={24} />
                  )}
                  <span className="font-black text-sm tracking-tight text-[var(--zentra-text-primary)] truncate max-w-[130px]">
                    {empresa.nombre || "Zentra"}
                  </span>
                  <span className="px-1.5 py-0.5 rounded text-[8px] font-black uppercase tracking-widest bg-blue-500/15 text-blue-500">
                    ERP
                  </span>
                </Link>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setSoporteEnviado(false);
                    setSoporteOpen(true);
                  }}
                  className="p-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 active:scale-95 transition"
                  title="Soporte Zentra"
                  aria-label="Soporte Zentra"
                >
                  <LifeBuoy className="w-4 h-4" />
                </button>

                {/* Avatar Perfil Móvil */}
                <Link
                  href="/perfil"
                  className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-black shrink-0 overflow-hidden shadow-2xs border border-[var(--ts-border)]"
                  style={{ backgroundColor: usuario?.roles?.color || "var(--ts-red)" }}
                  title="Mi Perfil"
                >
                  {usuario?.avatar_url ? (
                    <img src={usuario.avatar_url} alt={usuario.nombre} className="w-full h-full object-cover" />
                  ) : (
                    <span>{usuario?.nombre ? usuario.nombre.substring(0, 2).toUpperCase() : "TS"}</span>
                  )}
                </Link>
              </div>
            </header>

            {/* Header Desktop Minimalista */}
            <header className="hidden md:flex h-14 bg-[var(--ts-surface)] border-b border-[var(--ts-border)] px-6 items-center justify-between sticky top-0 z-30 shadow-xs">
              <div className="flex items-center gap-2 text-xs text-[var(--ts-text-muted)] font-medium">
                <span>Zentra ERP</span>
                <span>/</span>
                <span className="text-[var(--ts-text-primary)] font-bold capitalize">
                  {pathname.split("/").filter(Boolean).pop() || "Dashboard"}
                </span>
              </div>

              <div className="flex items-center gap-3">
                <GuidedTourTrigger pathname={pathname} />
                <button
                  type="button"
                  onClick={() => {
                    setSoporteEnviado(false);
                    setSoporteOpen(true);
                  }}
                  className="flex items-center gap-1.5 text-xs font-semibold text-emerald-400 hover:text-emerald-300 px-2.5 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 transition-colors"
                  title="Enviar ticket de soporte a Zentra"
                >
                  <LifeBuoy className="w-3.5 h-3.5" />
                  <span className="hidden lg:inline">Soporte Zentra</span>
                </button>

                {/* CONMUTADOR / SIMULADOR DE ROLES (Exclusivo Super Admin) */}
                {esSuperAdminReal && (
                  <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-xl border text-xs transition-all ${
                    esSimulando
                      ? "bg-amber-500/15 border-amber-500/40 text-amber-500"
                      : "bg-[var(--ts-surface-2)] border-[var(--ts-border)] text-[var(--ts-text-muted)] hover:border-[var(--ts-red)]/50"
                  }`}>
                    <Eye className={`w-3.5 h-3.5 ${esSimulando ? "animate-pulse text-amber-500" : "text-[var(--ts-red)]"}`} />
                    <span className="text-[10px] font-black uppercase tracking-wider hidden lg:inline">
                      {esSimulando ? "Simulando:" : "Vista:"}
                    </span>
                    <select
                      value={rolSimulado || "real"}
                      onChange={(e) => setRolSimulado(e.target.value === "real" ? null : e.target.value)}
                      className="bg-transparent text-xs font-bold text-[var(--ts-text-primary)] focus:outline-none cursor-pointer"
                      title="Probar cómo ve el ERP cada rol de la empresa"
                    >
                      <option value="real">Super Admin (Real)</option>
                      <option value="administrador">Administración & Finanzas</option>
                      <option value="vendedor">Asesor Comercial</option>
                      <option value="almacen">Encargado de Almacén</option>
                    </select>
                    {esSimulando && (
                      <button
                        onClick={() => setRolSimulado(null)}
                        className="ml-0.5 p-0.5 rounded hover:bg-amber-500/20 text-amber-500 hover:text-white transition-colors"
                        title="Restablecer a Super Admin"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                )}

                <Link
                  href="/novedades"
                  className="flex items-center gap-1.5 text-xs text-[var(--ts-text-muted)] hover:text-cyan-600 dark:hover:text-cyan-400 px-2.5 py-1.5 rounded-lg hover:bg-[var(--ts-surface-2)] transition-colors"
                  title="Historial de Novedades y Versiones del Sistema"
                >
                  <Sparkles className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                  <span className="hidden lg:inline font-medium">Novedades</span>
                </Link>

                <div className="h-4 w-[1px] bg-[var(--ts-border)] hidden lg:block" />

                <Link
                  href="/"
                  target="_blank"
                  className="flex items-center gap-1.5 text-xs text-[var(--ts-text-muted)] hover:text-[var(--ts-text-primary)] px-2.5 py-1.5 rounded-lg hover:bg-[var(--ts-surface-2)] transition-colors"
                >
                  <Globe className="w-3.5 h-3.5" />
                  <span>Ver Web Pública</span>
                </Link>

                <div className="h-4 w-[1px] bg-[var(--ts-border)]" />

                {/* Theme Selector Rápido */}
                <div className="flex gap-0.5 bg-[var(--ts-surface-2)] p-0.5 rounded-lg border border-[var(--ts-border)]">
                  {THEME_OPTIONS.map(({ key, icon: Icon, label }) => {
                    const isSelected = mounted && theme === key;
                    return (
                      <button
                        key={key}
                        onClick={() => setTheme(key)}
                        title={label}
                        className={`p-1 rounded-md transition-all ${
                          isSelected ? "bg-[var(--ts-surface)] shadow-xs text-[var(--ts-red)]" : "text-[var(--ts-text-muted)] hover:text-[var(--ts-text-primary)]"
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                      </button>
                    );
                  })}
                </div>
              </div>
            </header>

            {/* Franja de Alerta de Simulación Activa */}
            {esSimulando && (
              <div className="bg-gradient-to-r from-amber-600 to-amber-700 text-white px-4 py-2 text-xs font-bold flex items-center justify-between sticky top-14 z-20 shadow-md">
                <div className="flex items-center gap-2">
                  <Eye className="w-4 h-4 animate-pulse shrink-0" />
                  <span>
                    Modo Simulación Activo: Estás navegando como <strong>{usuario?.roles?.nombre}</strong>. El menú y las rutas están restringidas a lo que este rol puede ver.
                  </span>
                </div>
                <button
                  onClick={() => setRolSimulado(null)}
                  className="bg-black/30 hover:bg-black/50 px-3 py-1 rounded-lg text-[11px] font-black transition-all cursor-pointer shrink-0"
                >
                  ✕ Salir de Simulación
                </button>
              </div>
            )}

            {/* Banner de Morosidad / Período de Gracia */}
            {(() => {
              const cob = calcularEstadoCobranza(empresa.plan, empresa.fecha_corte, empresa.estado_suscripcion);
              if (cob.estado === "en_gracia" || cob.estado === "mora_con_recargo") {
                return (
                  <div
                    className={`px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs font-bold ${
                      cob.estado === "mora_con_recargo"
                        ? "bg-red-600 text-white"
                        : "bg-amber-500 text-slate-950"
                    }`}
                  >
                    <span>{cob.mensaje}</span>
                    <Link
                      href="/mi-suscripcion"
                      className="px-3 py-1 rounded-lg bg-black/20 hover:bg-black/30 text-white text-[11px] font-black"
                    >
                      Reportar Pago (${cob.totalPagarUsd.toFixed(2)}) →
                    </Link>
                  </div>
                );
              }
              return null;
            })()}

            {/* Main Content Area */}
            <main className="flex-1 min-w-0 pb-24 md:pb-8">
              {(() => {
                const cob = calcularEstadoCobranza(empresa.plan, empresa.fecha_corte, empresa.estado_suscripcion);
                if (cob.estado === "suspendido" && pathname !== "/mi-suscripcion") {
                  return (
                    <div className="max-w-lg mx-auto my-16 p-8 rounded-2xl border border-red-500/30 bg-[var(--ts-surface)] text-center space-y-4">
                      <AlertOctagon className="w-12 h-12 text-red-500 mx-auto" />
                      <h2 className="text-xl font-black text-[var(--ts-text-primary)]">
                        Servicio Suspendido por Mora
                      </h2>
                      <p className="text-xs text-[var(--ts-text-muted)] leading-relaxed">
                        {cob.mensaje}
                      </p>
                      <Link
                        href="/mi-suscripcion"
                        className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold"
                      >
                        Ir a Mi Suscripción y Reportar Pago (${cob.totalPagarUsd.toFixed(2)})
                      </Link>
                    </div>
                  );
                }
                return children;
              })()}
            </main>

          </div>

        </div>
      ) : (
        /* Login directo sin Sidebar */
        <main>{children}</main>
      )}

      {/* ══════════════════════════════════════════════
          MENÚ MÓVIL ADAPTADO (APP LAUNCHER NATIVO)
      ══════════════════════════════════════════════ */}
      {drawerOpen && (
        <div className="md:hidden fixed inset-0 z-50 bg-[var(--ts-bg)]/98 backdrop-blur-2xl flex flex-col h-full w-full overflow-hidden animate-in fade-in zoom-in-95 duration-200">
          {/* Header Superior del Menú Móvil */}
          <div className="p-4 border-b border-[var(--ts-border)] bg-[var(--ts-surface)]/90 backdrop-blur-md flex items-center justify-between shrink-0">
            {/* Perfil & Rol Activo */}
            <div className="flex items-center gap-3 min-w-0">
              <div
                className="w-10 h-10 rounded-2xl flex items-center justify-center text-white text-xs font-black shrink-0 overflow-hidden shadow-sm border border-white/10"
                style={{ backgroundColor: usuario?.roles?.color || "var(--ts-red)" }}
              >
                {usuario?.avatar_url ? (
                  <img src={usuario.avatar_url} alt={usuario.nombre} className="w-full h-full object-cover" />
                ) : (
                  <span>{usuario?.nombre ? usuario.nombre.substring(0, 2).toUpperCase() : "TS"}</span>
                )}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-black text-[var(--ts-text-primary)] truncate leading-tight">
                  {usuario?.nombre || "Usuario Zentra"}
                </p>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span
                    className="text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full text-white"
                    style={{ backgroundColor: usuario?.roles?.color || "var(--ts-red)" }}
                  >
                    {usuario?.roles?.nombre || usuario?.rol_id || "Personal"}
                  </span>
                  {esSimulando && (
                    <span className="text-[9px] font-bold text-amber-400 bg-amber-500/15 border border-amber-500/30 px-1.5 py-0.2 rounded-full">
                      Simulado
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Botón Cerrar (X) con área táctil cómoda */}
            <button
              onClick={() => setDrawerOpen(false)}
              className="w-10 h-10 rounded-2xl bg-[var(--ts-surface-2)] border border-[var(--ts-border)] flex items-center justify-center text-[var(--ts-text-muted)] hover:text-white transition-all active:scale-90"
              aria-label="Cerrar menú"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Buscador & Simulador de Rol (Super Admin) */}
          <div className="p-3.5 border-b border-[var(--ts-border)] bg-[var(--ts-surface-2)]/60 space-y-2 shrink-0">
            <div className="relative flex items-center">
              <Search className="w-4 h-4 text-[var(--ts-text-muted)] absolute left-3.5 pointer-events-none" />
              <input
                type="text"
                value={drawerSearch}
                onChange={(e) => setDrawerSearch(e.target.value)}
                placeholder="Buscar módulo, función o herramienta..."
                className="w-full text-xs pl-10 pr-4 py-2.5 rounded-xl border border-[var(--ts-border)] bg-[var(--ts-surface)] text-[var(--ts-text-primary)] placeholder:text-[var(--ts-text-muted)] focus:outline-none focus:border-[var(--ts-red)] shadow-xs"
              />
              {drawerSearch && (
                <button
                  onClick={() => setDrawerSearch("")}
                  className="absolute right-3 text-xs text-[var(--ts-text-muted)] hover:text-white"
                >
                  ✕
                </button>
              )}
            </div>

            {/* Simulador de Rol en Móvil (Exclusivo Super Admin) */}
            {esSuperAdminReal && (
              <div className={`p-2.5 rounded-xl border text-xs flex items-center justify-between gap-2 ${
                esSimulando ? "bg-amber-500/15 border-amber-500/40" : "bg-[var(--ts-surface)] border-[var(--ts-border)]"
              }`}>
                <div className="flex items-center gap-2 min-w-0">
                  <Eye className={`w-4 h-4 shrink-0 ${esSimulando ? "text-amber-400 animate-pulse" : "text-[var(--ts-red)]"}`} />
                  <span className="text-[10px] font-bold text-[var(--ts-text-muted)] uppercase shrink-0">Simulador de Rol:</span>
                  <select
                    value={rolSimulado || "real"}
                    onChange={(e) => setRolSimulado(e.target.value === "real" ? null : e.target.value)}
                    className="bg-transparent text-xs font-bold text-[var(--ts-text-primary)] focus:outline-none min-w-0 truncate cursor-pointer"
                  >
                    <option value="real">Super Admin (Real)</option>
                    <option value="administrador">Administración & Finanzas</option>
                    <option value="vendedor">Asesor Comercial</option>
                    <option value="almacen">Encargado de Almacén</option>
                  </select>
                </div>
                {esSimulando && (
                  <button
                    onClick={() => setRolSimulado(null)}
                    className="text-[10px] font-black text-amber-400 px-2 py-0.5 rounded-md bg-amber-500/20 shrink-0"
                  >
                    Reset
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Cuadrícula de Aplicaciones (App Launcher Grid Nativo) */}
          <div className="flex-1 overflow-y-auto p-4 space-y-5 scrollbar-thin">
            {seccionesActivas.map((section) => {
              const itemsVisibles = section.items.filter((item) => {
                if (item.permiso && !tienePermiso(permisosUsuario, item.permiso)) return false;
                if (!drawerSearch) return true;
                const term = drawerSearch.toLowerCase();
                return item.label.toLowerCase().includes(term) || section.title.toLowerCase().includes(term);
              });

              if (itemsVisibles.length === 0) return null;

              return (
                <div key={section.id} className="space-y-2.5">
                  <div className="flex items-center justify-between px-1">
                    <span className="text-[10px] font-black tracking-widest text-[var(--ts-text-muted)] uppercase">
                      {section.title}
                    </span>
                    {section.badge && (
                      <span className={`text-[8px] font-black uppercase px-2 py-0.5 border rounded-full ${badgeStyles(section.badgeColor)}`}>
                        {section.badge}
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                    {itemsVisibles.map((item, itemIdx) => {
                      const Icon = item.icon;
                      const isPlaceholder = Boolean(item.isPlaceholder);
                      const active = !isPlaceholder && isActive(item.href);
                      const colorStyle = MODULE_COLORS[item.href] || { bg: "bg-red-500/10", text: "text-red-400", border: "border-red-500/20" };

                      if (isPlaceholder) {
                        return (
                          <button
                            key={itemIdx}
                            onClick={() => {
                              setDrawerOpen(false);
                              setActivePlaceholder(item.placeholder || null);
                            }}
                            className="bg-[var(--ts-surface)] border border-[var(--ts-border)] hover:border-[var(--ts-red)]/50 rounded-2xl p-3 flex flex-col justify-between text-left transition-all active:scale-95 shadow-xs group min-h-[96px]"
                          >
                            <div className="flex items-center justify-between w-full">
                              <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-[var(--ts-text-muted)] group-hover:text-white transition-colors">
                                <Icon className="w-5 h-5" />
                              </div>
                              <span className="text-[8px] font-black uppercase px-1.5 py-0.5 rounded bg-white/5 text-[var(--ts-text-muted)]">
                                {item.badge || "Próx"}
                              </span>
                            </div>
                            <span className="text-xs font-bold text-[var(--ts-text-muted)] group-hover:text-[var(--ts-text-primary)] mt-2 line-clamp-2">
                              {item.label}
                            </span>
                          </button>
                        );
                      }

                      return (
                        <Link
                          key={itemIdx}
                          href={item.href}
                          onClick={() => setDrawerOpen(false)}
                          className={`rounded-2xl p-3 flex flex-col justify-between text-left transition-all active:scale-95 shadow-xs border ${
                            active
                              ? "bg-gradient-to-b from-[var(--ts-surface-2)] to-[var(--ts-surface)] border-[var(--ts-red)] ring-1 ring-[var(--ts-red)]/50"
                              : "bg-[var(--ts-surface)] border-[var(--ts-border)] hover:border-[var(--ts-red)]/40 hover:bg-[var(--ts-surface-2)]"
                          } min-h-[96px]`}
                        >
                          <div className="flex items-center justify-between w-full">
                            <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${colorStyle.bg} ${colorStyle.text} ${colorStyle.border}`}>
                              <Icon className="w-5 h-5" />
                            </div>
                            {active ? (
                              <span className="w-2 h-2 rounded-full bg-[var(--ts-red)] shadow-sm animate-pulse" />
                            ) : item.badge ? (
                              <span className="text-[8px] font-black uppercase px-1.5 py-0.5 rounded bg-[var(--ts-surface-2)] text-[var(--ts-text-muted)] border border-[var(--ts-border)]">
                                {item.badge}
                              </span>
                            ) : null}
                          </div>
                          <span className={`text-xs mt-2 line-clamp-2 ${active ? "font-black text-white" : "font-bold text-[var(--ts-text-primary)]"}`}>
                            {item.label}
                          </span>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Footer de Utilidades Móvil */}
          <div className="p-3.5 border-t border-[var(--ts-border)] bg-[var(--ts-surface)]/95 backdrop-blur-md shrink-0 flex items-center justify-between gap-3">
            <Link
              href="/perfil"
              onClick={() => setDrawerOpen(false)}
              className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[var(--ts-surface-2)] border border-[var(--ts-border)] text-xs font-bold text-[var(--ts-text-primary)] hover:border-[var(--ts-red)] transition-all active:scale-95"
            >
              <UserIcon className="w-4 h-4 text-[var(--ts-red)]" />
              <span>Mi Perfil</span>
            </Link>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
                className="p-2.5 rounded-xl bg-[var(--ts-surface-2)] border border-[var(--ts-border)] text-[var(--ts-text-muted)] hover:text-white transition-all active:scale-95"
                title="Cambiar tema claro/oscuro"
              >
                {theme === "dark" ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-blue-400" />}
              </button>

              <button
                type="button"
                onClick={handleLogout}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-red-500/10 border border-red-500/20 text-xs font-bold text-red-400 hover:bg-red-500/20 transition-all active:scale-95"
              >
                <LogOut className="w-4 h-4" />
                <span>Salir</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════
          BOTTOM NAV MÓVIL (ERGONOMÍA CON ACCIONES RÁPIDAS)
      ══════════════════════════════════════════════ */}
      {!isLoginPage && (() => {
        const tab2 = usuario?.rol_id === "cajero"
          ? { href: "/facturacion", icon: Receipt, label: "POS / Caja", permiso: "ventas.facturar" }
          : { href: "/crm", icon: Kanban, label: "Ventas", permiso: "ventas.crm" };
        const tab4 = { href: "/inventario", icon: Package, label: "Stock", permiso: "inventario.ver" };

        return (
          <nav className="md:hidden fixed bottom-0 left-0 w-full bg-[var(--ts-surface)]/95 backdrop-blur-md border-t border-[var(--ts-border)] z-40 shadow-[var(--ts-shadow)] pb-[env(safe-area-inset-bottom)]">
            <div className="flex items-end justify-around h-16 px-2">

              {/* Tab 1: Inicio */}
              <Link
                href="/dashboard"
                className="flex flex-col items-center justify-center flex-1 h-full gap-0.5 transition-colors"
              >
                <div className={`p-1.5 rounded-xl transition-all ${isActive("/dashboard") ? "bg-[var(--ts-red-subtle)]" : ""}`}>
                  <LayoutDashboard className={`w-5 h-5 transition-colors ${isActive("/dashboard") ? "text-[var(--ts-red)]" : "text-[var(--ts-text-muted)]"}`} />
                </div>
                <span className={`text-[9px] font-bold transition-colors ${isActive("/dashboard") ? "text-[var(--ts-red)]" : "text-[var(--ts-text-muted)]"}`}>
                  Inicio
                </span>
              </Link>

              {/* Tab 2: Ventas */}
              <Link
                href={tab2.href}
                className="flex flex-col items-center justify-center flex-1 h-full gap-0.5 transition-colors"
              >
                <div className={`p-1.5 rounded-xl transition-all ${isActive(tab2.href) ? "bg-[var(--ts-red-subtle)]" : ""}`}>
                  <tab2.icon className={`w-5 h-5 transition-colors ${isActive(tab2.href) ? "text-[var(--ts-red)]" : "text-[var(--ts-text-muted)]"}`} />
                </div>
                <span className={`text-[9px] font-bold transition-colors ${isActive(tab2.href) ? "text-[var(--ts-red)]" : "text-[var(--ts-text-muted)]"}`}>
                  {tab2.label}
                </span>
              </Link>

              {/* Botón Central Flotante [+] (Abre Hoja de Acciones Rápidas) */}
              <div className="flex flex-col items-center justify-end flex-1 h-full pb-2.5">
                <button
                  type="button"
                  onClick={() => setQuickActionsOpen(true)}
                  className="w-[52px] h-[52px] bg-[var(--ts-red)] hover:bg-red-700 active:scale-95 text-white rounded-full flex items-center justify-center shadow-lg shadow-red-500/30 transition-all -mt-5"
                  aria-label="Acciones Rápidas"
                >
                  <Plus className="w-6 h-6 stroke-[2.5]" />
                </button>
                <span className="text-[9px] font-black text-[var(--ts-red)] mt-0.5">Acción</span>
              </div>

              {/* Tab 4: Stock */}
              <Link
                href={tab4.href}
                className="flex flex-col items-center justify-center flex-1 h-full gap-0.5 transition-colors"
              >
                <div className={`p-1.5 rounded-xl transition-all ${isActive(tab4.href) ? "bg-[var(--ts-red-subtle)]" : ""}`}>
                  <tab4.icon className={`w-5 h-5 transition-colors ${isActive(tab4.href) ? "text-[var(--ts-red)]" : "text-[var(--ts-text-muted)]"}`} />
                </div>
                <span className={`text-[9px] font-bold transition-colors ${isActive(tab4.href) ? "text-[var(--ts-red)]" : "text-[var(--ts-text-muted)]"}`}>
                  {tab4.label}
                </span>
              </Link>

              {/* Tab 5: Menú / Drawer */}
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                className="flex flex-col items-center justify-center flex-1 h-full gap-0.5 transition-colors"
                aria-label="Abrir Menú"
              >
                <div className="p-1.5 rounded-xl">
                  <LayoutGrid className="w-5 h-5 text-[var(--ts-text-muted)]" />
                </div>
                <span className="text-[9px] font-bold text-[var(--ts-text-muted)]">
                  Módulos
                </span>
              </button>

            </div>
          </nav>
        );
      })()}

      {/* ══════════════════════════════════════════════
          ACTION SHEET: ACCIONES RÁPIDAS MÓVIL
      ══════════════════════════════════════════════ */}
      {quickActionsOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center">
          <div
            onClick={() => setQuickActionsOpen(false)}
            className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity animate-in fade-in duration-200"
          />

          <div className="relative w-full max-w-lg bg-[var(--ts-surface)] border-t border-[var(--ts-border)] rounded-t-3xl p-5 shadow-2xl z-50 animate-in slide-in-from-bottom duration-250">
            <div className="w-12 h-1 bg-[var(--ts-border)] rounded-full mx-auto mb-4" />

            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Zap className="w-5 h-5 text-[var(--ts-red)]" />
                <h3 className="text-sm font-black text-[var(--ts-text-primary)]">Acciones Rápidas</h3>
              </div>
              <button
                onClick={() => setQuickActionsOpen(false)}
                className="p-1 rounded-lg text-[var(--ts-text-muted)] hover:text-[var(--ts-text-primary)] hover:bg-[var(--ts-surface-2)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {ACCIONES_RAPIDAS.map((action, i) => {
                if (action.permiso && !tienePermiso(permisosUsuario, action.permiso)) return null;
                const Icon = action.icon;
                return (
                  <Link
                    key={i}
                    href={action.href}
                    onClick={() => setQuickActionsOpen(false)}
                    className="flex items-center gap-3 p-3 rounded-2xl border border-[var(--ts-border)] bg-[var(--ts-surface-2)]/60 hover:bg-[var(--ts-surface-2)] active:scale-95 transition-all group"
                  >
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${action.color}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[var(--ts-text-primary)] group-hover:text-[var(--ts-red)] transition-colors truncate">
                        {action.label}
                      </p>
                      <p className="text-[10px] text-[var(--ts-text-muted)] truncate">
                        {action.desc}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════
          MODAL ESTILO RIAL: MÓDULO EN DESARROLLO
      ══════════════════════════════════════════════ */}
      {activePlaceholder && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-[var(--ts-surface)] border border-[var(--ts-border)] rounded-2xl max-w-sm w-full p-6 shadow-2xl relative text-center">
            
            <button
              onClick={() => setActivePlaceholder(null)}
              className="absolute top-4 right-4 text-[var(--ts-text-muted)] hover:text-[var(--ts-text-primary)] p-1 rounded-lg"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Icono temático */}
            <div className="w-12 h-12 rounded-full bg-[var(--ts-red-subtle)] text-[var(--ts-red)] flex items-center justify-center mx-auto mb-4">
              <activePlaceholder.icon className="w-6 h-6" />
            </div>

            <h3 className="text-base font-bold text-[var(--ts-text-primary)] mb-2">
              {activePlaceholder.title}
            </h3>

            <p className="text-xs text-[var(--ts-text-muted)] leading-relaxed mb-6">
              {activePlaceholder.description}
            </p>

            <button
              onClick={() => setActivePlaceholder(null)}
              className="w-full py-2.5 px-4 bg-[var(--ts-surface-2)] hover:bg-[var(--ts-border)] border border-[var(--ts-border)] text-[var(--ts-text-primary)] text-xs font-bold rounded-xl transition-all active:scale-95"
            >
              Entendido
            </button>

          </div>
        </div>
      )}

      {/* Modal Soporte Zentra SaaS */}
      {soporteOpen && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl border border-[var(--ts-border)] bg-[var(--ts-surface)] p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-[var(--ts-border)] pb-3">
              <h3 className="text-sm font-black text-[var(--ts-text-primary)] flex items-center gap-2">
                <LifeBuoy className="w-4 h-4 text-emerald-500" />
                Soporte Técnico Zentra
              </h3>
              <button type="button" onClick={() => setSoporteOpen(false)}>
                <X className="w-4 h-4 text-[var(--ts-text-muted)]" />
              </button>
            </div>

            {soporteEnviado ? (
              <div className="py-4 text-center space-y-3">
                <p className="text-sm font-bold text-emerald-400">
                  ¡Ticket enviado correctamente!
                </p>
                <p className="text-xs text-[var(--ts-text-muted)]">
                  Nuestro equipo de soporte revisará tu caso pronto.
                </p>
                <button
                  type="button"
                  onClick={() => setSoporteOpen(false)}
                  className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold"
                >
                  Cerrar
                </button>
              </div>
            ) : (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setSoporteEnviando(true);
                  try {
                    await fetch("/api/soporte-saas", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        empresaId: empresa.id || null,
                        asunto: soporteAsunto,
                        mensaje: soporteMensaje,
                      }),
                    });
                    setSoporteAsunto("");
                    setSoporteMensaje("");
                    setSoporteEnviado(true);
                  } finally {
                    setSoporteEnviando(false);
                  }
                }}
                className="space-y-3"
              >
                <input
                  type="text"
                  required
                  placeholder="Asunto (ej. Ayuda con carga masiva o impresora)"
                  value={soporteAsunto}
                  onChange={(e) => setSoporteAsunto(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl bg-[var(--ts-surface-2)] border border-[var(--ts-border)] text-xs"
                />
                <textarea
                  rows={4}
                  required
                  placeholder="Describe tu duda o inconveniente..."
                  value={soporteMensaje}
                  onChange={(e) => setSoporteMensaje(e.target.value)}
                  className="w-full p-3 rounded-xl bg-[var(--ts-surface-2)] border border-[var(--ts-border)] text-xs"
                />
                <button
                  type="submit"
                  disabled={soporteEnviando}
                  className="w-full h-10 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold disabled:opacity-50"
                >
                  {soporteEnviando ? "Enviando..." : "Enviar Ticket de Soporte"}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

    </div>
  );
}