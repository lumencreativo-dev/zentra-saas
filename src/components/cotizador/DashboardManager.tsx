"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  DollarSign,
  Package,
  TrendingUp,
  AlertTriangle,
  ShoppingBag,
  Truck,
  ArrowUpDown,
  Wallet,
  Globe,
  RefreshCw,
  ArrowRight,
  FileEdit,
  Users,
  CheckCircle2,
  X,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { supabase, isSupabaseConfigured } from "@/lib/supabase/client";
import { useUsuario } from "@/hooks/useUsuario";
import { useEmpresa } from "@/hooks/useEmpresa";
import { tienePermiso } from "@/lib/permissions";
import {
  isDemoMode,
  DEMO_COTIZACIONES,
  DEMO_FACTURAS,
  DEMO_PRODUCTOS,
  DEMO_CLIENTES,
  DEMO_CUENTAS_BANCARIAS,
  DEMO_COMPRAS,
} from "@/lib/demoData";

export default function DashboardManager() {
  const router = useRouter();
  const { usuario } = useUsuario();
  const { empresa } = useEmpresa();

  const [hideChecklist, setHideChecklist] = useState<boolean>(() => {
    if (typeof window !== "undefined") return localStorage.getItem("zentra_checklist_done") === "1";
    return false;
  });

  useEffect(() => {
    if (usuario?.rol_id === "cajero") {
      router.replace("/facturacion");
    }
  }, [usuario?.rol_id, router]);

  const permisos = usuario?.roles?.permisos || (usuario?.rol_id === "admin" ? ["*"] : []);
  const esAdmin = usuario?.rol_id === "admin" || permisos.includes("*");
  const puedeVerFinanzas = esAdmin || tienePermiso(permisos, "finanzas.dashboard");
  const puedeFacturar = esAdmin || tienePermiso(permisos, "ventas.facturar");
  const puedeAlmacen = esAdmin || tienePermiso(permisos, "inventario.gestionar");

  const [loading, setLoading] = useState(true);
  const [facturas, setFacturas] = useState<Array<{ id: string; numero_factura?: string; numero?: string; cliente_nombre?: string; total_usd?: number; total?: number; created_at?: string; metodo_pago?: string }>>([]);
  const [cotizaciones, setCotizaciones] = useState<Array<{ id: string; numero_cotizacion?: string; total_usd?: number; total?: number; estado?: string; created_at?: string }>>([]);
  const [productos, setProductos] = useState<Array<{ id: string; nombre: string; codigo_sku?: string; stock: number; precio_venta: number; precio_costo?: number }>>([]);
  const [clientesCount, setClientesCount] = useState(0);
  const [cuentas, setCuentas] = useState<Array<{ id: string; nombre: string; moneda: string; saldo_actual: number }>>([]);
  const [tasas, setTasas] = useState<{ bcv?: number; paralelo?: number; euro?: number }>({});

  const cargar = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/tasas");
      if (res.ok) {
        const tData = await res.json();
        setTasas({
          bcv: Number(tData?.bcv?.promedio || tData?.bcv?.precio || tData?.bcv || 0),
          paralelo: Number(tData?.paralelo?.promedio || tData?.paralelo?.precio || tData?.paralelo || 0),
          euro: Number(tData?.euro?.promedio || tData?.euro?.precio || tData?.euro || 0),
        });
      }
    } catch {
      // ignorar
    }

    if (isDemoMode()) {
      setFacturas(DEMO_FACTURAS);
      setCotizaciones(DEMO_COTIZACIONES);
      setProductos(DEMO_PRODUCTOS);
      setClientesCount(DEMO_CLIENTES.length);
      setCuentas(DEMO_CUENTAS_BANCARIAS);
      setLoading(false);
      return;
    }

    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }

    try {
      const [resFac, resCot, resProd, resCli, resCtas] = await Promise.all([
        supabase.from("facturas").select("*").order("created_at", { ascending: false }).limit(50),
        supabase.from("cotizaciones").select("*").order("created_at", { ascending: false }).limit(50),
        supabase.from("productos").select("id, nombre, codigo_sku, stock, precio_venta, precio_costo").limit(300),
        supabase.from("clientes").select("id", { count: "exact", head: true }),
        supabase.from("cuentas_bancarias").select("id, nombre, moneda, saldo_actual").eq("activa", true),
      ]);
      if (resFac.data) setFacturas(resFac.data);
      if (resCot.data) setCotizaciones(resCot.data);
      if (resProd.data) setProductos(resProd.data);
      if (resCli.count !== null) setClientesCount(resCli.count);
      if (resCtas.data) setCuentas(resCtas.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargar();
  }, []);

  const totalFacturadoUsd = useMemo(
    () => facturas.reduce((acc, f) => acc + Number(f.total_usd ?? f.total ?? 0), 0),
    [facturas]
  );

  const valorInventarioUsd = useMemo(
    () => productos.reduce((acc, p) => acc + Number(p.stock || 0) * Number(p.precio_costo || p.precio_venta || 0), 0),
    [productos]
  );

  const stockCritico = useMemo(
    () => productos.filter((p) => Number(p.stock || 0) <= 5).sort((a, b) => a.stock - b.stock),
    [productos]
  );

  const cotizacionesPendientes = useMemo(
    () => cotizaciones.filter((c) => c.estado !== "facturada" && c.estado !== "anulada"),
    [cotizaciones]
  );

  const chartData = useMemo(() => {
    if (isDemoMode()) {
      const comprasTotal = DEMO_COMPRAS.reduce((a, c) => a + c.total_usd, 0);
      return [
        { mes: "Jul", Ventas: 2150, Compras: 1200 },
        { mes: "Ago", Ventas: 2680, Compras: 1450 },
        { mes: "Sep", Ventas: 2490, Compras: 1100 },
        { mes: "Oct", Ventas: 3120, Compras: 1680 },
        { mes: "Nov", Ventas: Math.round(totalFacturadoUsd + 1850), Compras: Math.round(comprasTotal) },
      ];
    }
    return [
      { mes: "Actual", Ventas: Math.round(totalFacturadoUsd), Compras: 0 },
    ];
  }, [totalFacturadoUsd]);

  const tasaBcv = tasas.bcv && tasas.bcv > 0 ? tasas.bcv : 42.5;

  return (
    <div className="max-w-7xl mx-auto p-4 sm:p-6 space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-[var(--ts-text-primary)] tracking-tight">
            {empresa.nombre || "Zentra ERP"} · Panel General
          </h1>
          <p className="text-xs text-[var(--ts-text-muted)] mt-0.5">
            Hola, <strong>{usuario?.nombre || "Usuario"}</strong> ({usuario?.roles?.nombre || "Operador"})
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {puedeFacturar && (
            <Link
              href="/facturacion"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow transition"
            >
              <ShoppingBag className="w-4 h-4" />
              Abrir POS Rápido
            </Link>
          )}
          {puedeAlmacen && (
            <Link
              href="/proveedores"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--ts-border)] bg-[var(--ts-surface)] text-xs font-bold text-[var(--ts-text-primary)] hover:bg-[var(--ts-surface-2)] transition"
            >
              <Truck className="w-4 h-4 text-orange-500" />
              Registrar Compra
            </Link>
          )}
          <button
            type="button"
            onClick={cargar}
            className="p-2 rounded-xl border border-[var(--ts-border)] bg-[var(--ts-surface)] text-[var(--ts-text-muted)] hover:text-white transition"
            title="Actualizar métricas"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {/* Checklist de Onboarding (Primeros 4 Pasos) */}
      {!hideChecklist && (
        <div className="rounded-2xl border border-blue-500/30 bg-blue-500/5 p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-black text-[var(--ts-text-primary)]">
                Primeros pasos en Zentra ERP
              </h2>
              <p className="text-[11px] text-[var(--ts-text-muted)]">
                Completa estos 4 pasos para dejar tu negocio operando al 100%:
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setHideChecklist(true);
                try { localStorage.setItem("zentra_checklist_done", "1"); } catch {}
              }}
              className="p-1.5 rounded-lg text-[var(--ts-text-muted)] hover:text-white"
              title="Ocultar guía"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
            {[
              { href: "/menu", label: "1. Configura tu logo, RIF y series SENIAT", done: Boolean(empresa.rif) },
              { href: "/inventario", label: "2. Carga o importa tus productos", done: productos.length > 0 },
              { href: "/equipo", label: "3. Configura tu equipo y PIN de caja", done: false },
              { href: "/facturacion", label: "4. Emite tu primera venta en POS", done: facturas.length > 0 },
            ].map((step) => (
              <Link
                key={step.href}
                href={step.href}
                className={`flex items-center gap-2 p-3 rounded-xl border transition ${
                  step.done
                    ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
                    : "bg-[var(--ts-surface)] border-[var(--ts-border)] hover:border-blue-500/50 text-[var(--ts-text-primary)]"
                }`}
              >
                <CheckCircle2 className={`w-4 h-4 shrink-0 ${step.done ? "text-emerald-400" : "text-[var(--ts-text-muted)]"}`} />
                <span className="font-semibold">{step.label}</span>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Accesos directos adaptados por Rol */}
      {usuario?.rol_id && (
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-[11px] font-bold uppercase text-[var(--ts-text-muted)] mr-1">
            Espacio {usuario.roles?.nombre || usuario.rol_id}:
          </span>
          {(usuario.rol_id === "administrador" || esAdmin) && (
            <>
              <Link href="/reportes" className="px-3 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 font-bold">
                Libros SENIAT & Retenciones
              </Link>
              <Link href="/finanzas?tab=cxc" className="px-3 py-1.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400 font-bold">
                Cobranzas (CxC)
              </Link>
            </>
          )}
          {(usuario.rol_id === "vendedor" || esAdmin) && (
            <Link href="/crm" className="px-3 py-1.5 rounded-xl bg-blue-500/10 border border-blue-500/30 text-blue-400 font-bold">
              Pipeline CRM & Seguimiento +5d
            </Link>
          )}
          {(usuario.rol_id === "almacen" || esAdmin) && (
            <Link href="/almacenes" className="px-3 py-1.5 rounded-xl bg-purple-500/10 border border-purple-500/30 text-purple-400 font-bold">
              Multi-Almacén & Traslados
            </Link>
          )}
        </div>
      )}

      {/* KPIs principales */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 animate-fade-up">
        {puedeVerFinanzas ? (
          <div className="rounded-2xl border border-[var(--ts-border)] bg-[var(--ts-surface)] p-5 space-y-1.5">
            <div className="flex items-center justify-between text-xs text-[var(--ts-text-muted)] font-bold uppercase">
              <span>Facturado</span>
              <DollarSign className="w-4 h-4 text-emerald-500" />
            </div>
            <p className="text-2xl font-black text-emerald-400">${totalFacturadoUsd.toFixed(2)}</p>
            <p className="text-[11px] text-[var(--ts-text-muted)]">
              ≈ Bs. {(totalFacturadoUsd * tasaBcv).toLocaleString("es-VE", { maximumFractionDigits: 2 })} · {facturas.length} ventas
            </p>
          </div>
        ) : (
          <div className="rounded-2xl border border-[var(--ts-border)] bg-[var(--ts-surface)] p-5 space-y-1.5">
            <div className="flex items-center justify-between text-xs text-[var(--ts-text-muted)] font-bold uppercase">
              <span>Cotizaciones Activas</span>
              <FileEdit className="w-4 h-4 text-amber-500" />
            </div>
            <p className="text-2xl font-black text-amber-400">{cotizacionesPendientes.length}</p>
            <p className="text-[11px] text-[var(--ts-text-muted)]">En seguimiento comercial</p>
          </div>
        )}

        <div className="rounded-2xl border border-[var(--ts-border)] bg-[var(--ts-surface)] p-5 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-[var(--ts-text-muted)] font-bold uppercase">
            <span>Inventario ({productos.length} SKU)</span>
            <Package className="w-4 h-4 text-blue-500" />
          </div>
          <p className="text-2xl font-black text-[var(--ts-text-primary)]">
            {puedeVerFinanzas ? `$${valorInventarioUsd.toFixed(2)}` : `${productos.length} ítems`}
          </p>
          <p className="text-[11px] text-amber-400 font-semibold">
            {stockCritico.length} productos con stock bajo (≤ 5)
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--ts-border)] bg-[var(--ts-surface)] p-5 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-[var(--ts-text-muted)] font-bold uppercase">
            <span>Tasa BCV En Vivo</span>
            <Globe className="w-4 h-4 text-cyan-500" />
          </div>
          <p className="text-2xl font-black text-cyan-400">Bs. {tasaBcv.toFixed(2)}</p>
          <p className="text-[11px] text-[var(--ts-text-muted)]">
            Paralelo: {tasas.paralelo ? `Bs. ${tasas.paralelo.toFixed(2)}` : "—"} · Euro: {tasas.euro ? `Bs. ${tasas.euro.toFixed(2)}` : "—"}
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--ts-border)] bg-[var(--ts-surface)] p-5 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-[var(--ts-text-muted)] font-bold uppercase">
            <span>Cartera de Clientes</span>
            <Users className="w-4 h-4 text-purple-500" />
          </div>
          <p className="text-2xl font-black text-[var(--ts-text-primary)]">{clientesCount}</p>
          <Link href="/clientes" className="text-[11px] text-blue-400 hover:underline font-semibold inline-flex items-center gap-1">
            Ver directorio <ArrowRight className="w-3 h-3" />
          </Link>
        </div>
      </div>

      {/* Gráfica + Alertas de Stock */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-2xl border border-[var(--ts-border)] bg-[var(--ts-surface)] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-blue-500" />
              Ventas vs Compras (USD)
            </h2>
            <Link href="/historial-facturas" className="text-xs text-blue-400 hover:underline font-semibold">
              Ver historial →
            </Link>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.3} />
                <XAxis dataKey="mes" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={12} />
                <Tooltip
                  contentStyle={{ backgroundColor: "#0f172a", borderColor: "#1e293b", borderRadius: 12, fontSize: 12 }}
                />
                <Bar dataKey="Ventas" fill="#10b981" radius={[6, 6, 0, 0]} />
                <Bar dataKey="Compras" fill="#3b82f6" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-[var(--ts-border)] bg-[var(--ts-surface)] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-500" />
              Reposición de Stock (≤ 5 und)
            </h2>
            <Link href="/inventario" className="text-xs text-blue-400 hover:underline font-semibold">
              Ir a Almacén →
            </Link>
          </div>

          <div className="space-y-2 max-h-60 overflow-y-auto">
            {stockCritico.length === 0 ? (
              <p className="text-xs text-[var(--ts-text-muted)] py-8 text-center">
                Todo tu inventario tiene niveles saludables de stock.
              </p>
            ) : (
              stockCritico.slice(0, 6).map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between px-3 py-2.5 rounded-xl bg-[var(--ts-surface-2)] text-xs"
                >
                  <div className="min-w-0 pr-2">
                    <p className="font-semibold truncate">{p.nombre}</p>
                    <p className="text-[10px] font-mono text-[var(--ts-text-muted)]">{p.codigo_sku}</p>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-red-500/15 text-red-400 font-bold shrink-0">
                    {p.stock} und
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Últimas ventas + Cajas */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-2xl border border-[var(--ts-border)] bg-[var(--ts-surface)] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold">Últimas Ventas / Facturas</h2>
            <Link href="/facturacion" className="text-xs text-emerald-400 hover:underline font-semibold">
              Nueva Venta →
            </Link>
          </div>
          <div className="space-y-2">
            {facturas.slice(0, 5).map((f) => (
              <div
                key={f.id}
                className="flex items-center justify-between px-3 py-2.5 rounded-xl bg-[var(--ts-surface-2)] text-xs"
              >
                <div>
                  <p className="font-bold">
                    {f.numero_factura || f.numero || "FAC"} · {f.cliente_nombre || "Cliente"}
                  </p>
                  <p className="text-[10px] text-[var(--ts-text-muted)] uppercase">
                    {f.metodo_pago?.replace("_", " ") || "Contado"}
                  </p>
                </div>
                <span className="font-black text-emerald-400">
                  ${Number(f.total_usd ?? f.total ?? 0).toFixed(2)}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-[var(--ts-border)] bg-[var(--ts-surface)] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold flex items-center gap-2">
              <Wallet className="w-4 h-4 text-emerald-500" />
              Cajas y Bancos
            </h2>
            <Link href="/finanzas?tab=cuentas" className="text-xs text-blue-400 hover:underline font-semibold">
              Ver Finanzas →
            </Link>
          </div>
          <div className="space-y-2">
            {cuentas.length === 0 ? (
              <p className="text-xs text-[var(--ts-text-muted)] py-4">Sin cuentas configuradas.</p>
            ) : (
              cuentas.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between px-3 py-2.5 rounded-xl bg-[var(--ts-surface-2)] text-xs"
                >
                  <span className="font-semibold">{c.nombre}</span>
                  <span className="font-black">
                    {c.moneda === "BS" ? `Bs. ${Number(c.saldo_actual).toLocaleString("es-VE")}` : `$${Number(c.saldo_actual).toFixed(2)}`}
                  </span>
                </div>
              ))
            )}
          </div>

          <div className="pt-2 flex gap-2">
            <Link
              href="/kardex"
              className="flex-1 py-2 rounded-xl bg-[var(--ts-surface-2)] border border-[var(--ts-border)] text-center text-xs font-bold hover:border-blue-500 transition inline-flex items-center justify-center gap-1.5"
            >
              <ArrowUpDown className="w-3.5 h-3.5 text-indigo-400" />
              Kardex
            </Link>
            <Link
              href="/crm"
              className="flex-1 py-2 rounded-xl bg-[var(--ts-surface-2)] border border-[var(--ts-border)] text-center text-xs font-bold hover:border-blue-500 transition inline-flex items-center justify-center gap-1.5"
            >
              <FileEdit className="w-3.5 h-3.5 text-amber-400" />
              Cotizaciones
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
