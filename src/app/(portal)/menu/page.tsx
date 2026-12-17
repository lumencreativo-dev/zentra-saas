"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  Building2,
  Upload,
  Palette,
  Save,
  CheckCircle2,
  CreditCard,
  Calendar,
  LayoutDashboard,
  FileEdit,
  Receipt,
  History,
  Users,
  Package,
  Truck,
  ArrowUpDown,
  Wallet,
  UserCheck,
  ShieldCheck,
  MonitorCheck,
  FileText,
  Download,
  RotateCcw,
  Plus,
  Trash2,
} from "lucide-react";
import { useEmpresa, EMPRESA_DEFAULT } from "@/hooks/useEmpresa";
import { supabase, isSupabaseConfigured } from "@/lib/supabase/client";
import ProtectedView from "@/components/cotizador/ProtectedView";
import { normalizarTelefono, normalizarDocumentoFiscal } from "@/lib/formatters";

const MODULOS_ZENTRA = [
  { href: "/dashboard", icon: LayoutDashboard, label: "Dashboard General" },
  { href: "/crm", icon: FileEdit, label: "Cotizaciones & CRM" },
  { href: "/facturacion", icon: Receipt, label: "Facturación / POS" },
  { href: "/historial-facturas", icon: History, label: "Historial de Facturas" },
  { href: "/clientes", icon: Users, label: "Clientes" },
  { href: "/inventario", icon: Package, label: "Inventario" },
  { href: "/proveedores", icon: Truck, label: "Proveedores & Compras" },
  { href: "/kardex", icon: ArrowUpDown, label: "Kardex & Movimientos" },
  { href: "/finanzas", icon: Wallet, label: "Finanzas & Tesorería" },
  { href: "/equipo", icon: UserCheck, label: "Equipo & Roles" },
];

type SettingsTab = "empresa" | "fiscal" | "pos" | "catalogos" | "respaldo";

export default function AjustesEmpresaPage() {
  const { empresa, refreshEmpresa, updateEmpresaLocal } = useEmpresa();
  const [activeTab, setActiveTab] = useState<SettingsTab>("empresa");

  // Empresa & Marca
  const [nombre, setNombre] = useState(empresa.nombre);
  const [eslogan, setEslogan] = useState(empresa.eslogan || "");
  const [rif, setRif] = useState(empresa.rif);
  const [telefono, setTelefono] = useState(empresa.telefono);
  const [email, setEmail] = useState(empresa.email);
  const [direccion, setDireccion] = useState(empresa.direccion);
  const [colorPrimario, setColorPrimario] = useState(empresa.color_primario || "#2563eb");
  const [logoPreview, setLogoPreview] = useState<string | null>(empresa.logo_url);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoDocsPreview, setLogoDocsPreview] = useState<string | null>(empresa.logo_documentos_url || null);
  const [selloPreview, setSelloPreview] = useState<string | null>(empresa.sello_firma_url || null);

  // Fiscal & Series
  const [tipoContribuyente, setTipoContribuyente] = useState<"ordinario" | "especial" | "formal">(empresa.tipo_contribuyente || "ordinario");
  const [ivaPct, setIvaPct] = useState(String(empresa.iva_porcentaje ?? 16));
  const [igtfPct, setIgtfPct] = useState(String(empresa.igtf_porcentaje ?? 3));
  const [diasValidez, setDiasValidez] = useState(String(empresa.dias_validez_cotizacion ?? 7));
  const [serieFactura, setSerieFactura] = useState(empresa.serie_factura || "FAC-");
  const [corrFactura, setCorrFactura] = useState(String(empresa.correlativo_factura ?? 1));
  const [serieControl, setSerieControl] = useState(empresa.serie_control || "00-");
  const [corrControl, setCorrControl] = useState(String(empresa.correlativo_control ?? 1));
  const [serieCot, setSerieCot] = useState(empresa.serie_cotizacion || "COT-");
  const [corrCot, setCorrCot] = useState(String(empresa.correlativo_cotizacion ?? 1));
  const [clausulas, setClausulas] = useState(
    empresa.cotizacion_clausulas ||
      "• Garantía sujeta a condiciones del fabricante y factura emitida.\n• Precios sujetos a disponibilidad de inventario al momento de confirmar."
  );

  // POS, Cajas & Tasas
  const [cajas, setCajas] = useState(
    empresa.cajas_registradoras || [
      { id: "caja-1", nombre: "Caja 1 - Principal", almacen: "Almacén Principal", activa: true },
      { id: "caja-2", nombre: "Caja 2 - Express", almacen: "Almacén Principal", activa: true },
    ]
  );
  const [nuevaCajaNombre, setNuevaCajaNombre] = useState("");
  const [nuevaCajaAlm, setNuevaCajaAlm] = useState("Almacén Principal");
  const [supervisorPin, setSupervisorPin] = useState(empresa.supervisor_pin || "1234");
  const [descuentoMax, setDescuentoMax] = useState(String(empresa.descuento_max_pct ?? 10));
  const [tasaPreferida, setTasaPreferida] = useState<"bcv" | "euro" | "custom">(empresa.tasa_preferida || "bcv");
  const [formatoTicket, setFormatoTicket] = useState<"80mm" | "58mm" | "carta">(empresa.formato_ticket || "80mm");

  // Catálogos & Márgenes
  const [marcasText, setMarcasText] = useState((empresa.marcas_personalizadas || ["Genérico", "Bosch", "Truper", "Stanley"]).join(", "));
  const [categoriasProdText, setCategoriasProdText] = useState((empresa.categorias_productos || ["Herramientas", "Electricidad", "Plomería", "Construcción"]).join(", "));
  const [margenDivisa, setMargenDivisa] = useState(String(empresa.margen_divisa_pct ?? 30));
  const [margenBcv, setMargenBcv] = useState(String(empresa.margen_bcv_pct ?? 35));
  const [stockMinAlerta, setStockMinAlerta] = useState(String(empresa.stock_minimo_alerta ?? 5));
  const [unidadesCobroText, setUnidadesCobroText] = useState((empresa.unidades_cobro || ["punto", "metro", "servicio", "hora", "día", "equipo"]).join(", "));
  const [categoriasServText, setCategoriasServText] = useState((empresa.categorias_servicios || ["Instalación", "Mantenimiento", "Configuración", "Logística"]).join(", "));

  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  useEffect(() => {
    setNombre(empresa.nombre);
    setEslogan(empresa.eslogan || "");
    setRif(empresa.rif);
    setTelefono(empresa.telefono);
    setEmail(empresa.email);
    setDireccion(empresa.direccion);
    setColorPrimario(empresa.color_primario || "#2563eb");
    setIvaPct(String(empresa.iva_porcentaje ?? 16));
    setDiasValidez(String(empresa.dias_validez_cotizacion ?? 7));
    setLogoPreview(empresa.logo_url);
    setLogoDocsPreview(empresa.logo_documentos_url || null);
    setSelloPreview(empresa.sello_firma_url || null);
    if (empresa.tipo_contribuyente) setTipoContribuyente(empresa.tipo_contribuyente);
    if (empresa.igtf_porcentaje !== undefined) setIgtfPct(String(empresa.igtf_porcentaje));
    if (empresa.serie_factura) setSerieFactura(empresa.serie_factura);
    if (empresa.correlativo_factura !== undefined) setCorrFactura(String(empresa.correlativo_factura));
    if (empresa.serie_control) setSerieControl(empresa.serie_control);
    if (empresa.correlativo_control !== undefined) setCorrControl(String(empresa.correlativo_control));
    if (empresa.serie_cotizacion) setSerieCot(empresa.serie_cotizacion);
    if (empresa.correlativo_cotizacion !== undefined) setCorrCot(String(empresa.correlativo_cotizacion));
    if (empresa.cotizacion_clausulas) setClausulas(empresa.cotizacion_clausulas);
    if (empresa.cajas_registradoras) setCajas(empresa.cajas_registradoras);
    if (empresa.supervisor_pin) setSupervisorPin(empresa.supervisor_pin);
    if (empresa.descuento_max_pct !== undefined) setDescuentoMax(String(empresa.descuento_max_pct));
    if (empresa.tasa_preferida) setTasaPreferida(empresa.tasa_preferida);
    if (empresa.formato_ticket) setFormatoTicket(empresa.formato_ticket);
    if (empresa.marcas_personalizadas) setMarcasText(empresa.marcas_personalizadas.join(", "));
    if (empresa.categorias_productos) setCategoriasProdText(empresa.categorias_productos.join(", "));
    if (empresa.margen_divisa_pct !== undefined) setMargenDivisa(String(empresa.margen_divisa_pct));
    if (empresa.margen_bcv_pct !== undefined) setMargenBcv(String(empresa.margen_bcv_pct));
    if (empresa.stock_minimo_alerta !== undefined) setStockMinAlerta(String(empresa.stock_minimo_alerta));
    if (empresa.unidades_cobro) setUnidadesCobroText(empresa.unidades_cobro.join(", "));
    if (empresa.categorias_servicios) setCategoriasServText(empresa.categorias_servicios.join(", "));
  }, [empresa]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLogoFile(file);
    setLogoPreview(URL.createObjectURL(file));
  };

  const handleDataUrlUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    setter: (val: string | null) => void
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setter(String(reader.result || ""));
    reader.readAsDataURL(file);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg(null);

    try {
      let logoUrl = empresa.logo_url;
      const parseCsv = (txt: string) =>
        txt.split(",").map((s) => s.trim()).filter(Boolean);

      const extraConfig = {
        logo_documentos_url: logoDocsPreview,
        sello_firma_url: selloPreview,
        tipo_contribuyente: tipoContribuyente,
        igtf_porcentaje: Number(igtfPct) || 3,
        serie_factura: serieFactura.trim() || "FAC-",
        correlativo_factura: Number(corrFactura) || 1,
        serie_control: serieControl.trim() || "00-",
        correlativo_control: Number(corrControl) || 1,
        serie_cotizacion: serieCot.trim() || "COT-",
        correlativo_cotizacion: Number(corrCot) || 1,
        cotizacion_clausulas: clausulas.trim(),
        cajas_registradoras: cajas,
        supervisor_pin: supervisorPin.trim() || "1234",
        descuento_max_pct: Number(descuentoMax) || 10,
        tasa_preferida: tasaPreferida,
        formato_ticket: formatoTicket,
        marcas_personalizadas: parseCsv(marcasText),
        categorias_productos: parseCsv(categoriasProdText),
        margen_divisa_pct: Number(margenDivisa) || 30,
        margen_bcv_pct: Number(margenBcv) || 35,
        stock_minimo_alerta: Number(stockMinAlerta) || 5,
        unidades_cobro: parseCsv(unidadesCobroText),
        categorias_servicios: parseCsv(categoriasServText),
      };

      if (isSupabaseConfigured && empresa.id) {
        if (logoFile) {
          const ext = logoFile.name.split(".").pop() || "png";
          const path = `${empresa.id}/logo-${Date.now()}.${ext}`;
          const { error: upErr } = await supabase.storage
            .from("logos-empresas")
            .upload(path, logoFile, { upsert: true });
          if (!upErr) {
            const { data: pub } = supabase.storage.from("logos-empresas").getPublicUrl(path);
            logoUrl = pub.publicUrl;
          }
        }

        const { error: updErr } = await supabase
          .from("empresas")
          .update({
            nombre: nombre.trim(),
            eslogan: eslogan.trim(),
            rif: rif.trim().toUpperCase(),
            telefono: telefono.trim(),
            email: email.trim(),
            direccion: direccion.trim(),
            color_primario: colorPrimario,
            logo_url: logoUrl,
            iva_porcentaje: Number(ivaPct) || 16,
            dias_validez_cotizacion: Number(diasValidez) || 7,
          })
          .eq("id", empresa.id);

        if (updErr) throw updErr;
        updateEmpresaLocal(extraConfig);
        await refreshEmpresa();
      } else {
        updateEmpresaLocal({
          nombre: nombre.trim(),
          eslogan: eslogan.trim(),
          rif: rif.trim().toUpperCase(),
          telefono: telefono.trim(),
          email: email.trim(),
          direccion: direccion.trim(),
          color_primario: colorPrimario,
          logo_url: logoPreview,
          iva_porcentaje: Number(ivaPct) || 16,
          dias_validez_cotizacion: Number(diasValidez) || 7,
          ...extraConfig,
        });
      }

      setSavedMsg("Configuración guardada correctamente en todo el sistema.");
      setTimeout(() => setSavedMsg(null), 4000);
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "No se pudieron guardar los cambios.");
    } finally {
      setSaving(false);
    }
  };

  const handleExportarRespaldo = () => {
    const data = {
      exportado_el: new Date().toISOString(),
      empresa,
      cxc: localStorage.getItem("zentra_cxc"),
      ordenes_compra: localStorage.getItem("zentra_ordenes_compra"),
      retenciones: localStorage.getItem("zentra_retenciones_seniat"),
      cajas_log: localStorage.getItem("zentra_pos_cajas_log"),
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Zentra_Backup_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const planLabel =
    empresa.plan === "corporativo"
      ? "Corporativo"
      : empresa.plan === "pyme_pro"
      ? "PyME Pro"
      : "Básico";

  const estadoBadge =
    empresa.estado_suscripcion === "activo"
      ? "bg-emerald-500/15 text-emerald-500 border-emerald-500/30"
      : empresa.estado_suscripcion === "suspendido"
      ? "bg-red-500/15 text-red-500 border-red-500/30"
      : "bg-amber-500/15 text-amber-500 border-amber-500/30";

  return (
    <ProtectedView permiso="configuracion.ver" modulo="Configuración Enterprise">
      <div className="max-w-5xl mx-auto p-4 sm:p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black text-[var(--ts-text-primary)] flex items-center gap-2">
              <Building2 className="w-6 h-6 text-blue-500" />
              Centro de Configuración Enterprise
            </h1>
            <p className="text-xs text-[var(--ts-text-muted)] mt-1">
              Parametriza tu identidad fiscal, series SENIAT, cajas POS, catálogos de inventario y respaldos.
            </p>
          </div>
        </div>

        {/* Estado de Suscripción SaaS */}
        <div className="rounded-2xl border border-[var(--ts-border)] bg-[var(--ts-surface)] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-blue-600/15 text-blue-500 flex items-center justify-center">
              <CreditCard className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <p className="text-sm font-bold text-[var(--ts-text-primary)]">Plan {planLabel}</p>
                <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border ${estadoBadge}`}>
                  {empresa.estado_suscripcion}
                </span>
              </div>
              <p className="text-xs text-[var(--ts-text-muted)] flex items-center gap-1.5 mt-0.5">
                <Calendar className="w-3.5 h-3.5" />
                Fecha de corte:{" "}
                {empresa.fecha_corte
                  ? new Date(empresa.fecha_corte).toLocaleDateString("es-VE")
                  : "Periodo de prueba (14 días)"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs text-emerald-500 font-semibold">
            <ShieldCheck className="w-4 h-4" />
            Aislamiento Multi-Tenant activo
          </div>
        </div>

        {/* Barra de Pestañas Estilo Odoo / Holded */}
        <div className="flex flex-nowrap overflow-x-auto gap-2 border-b border-[var(--ts-border)] pb-2">
          {[
            { id: "empresa", label: "Empresa & Marca", icon: Building2 },
            { id: "fiscal", label: "Fiscal SENIAT & Series", icon: FileText },
            { id: "pos", label: "POS, Cajas & Tasas", icon: MonitorCheck },
            { id: "catalogos", label: "Catálogos & Márgenes", icon: Package },
            { id: "respaldo", label: "Respaldo & Accesos", icon: ShieldCheck },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id as SettingsTab)}
                className={`shrink-0 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition ${
                  activeTab === t.id
                    ? "bg-blue-600 text-white shadow-sm"
                    : "text-[var(--ts-text-muted)] hover:bg-[var(--ts-surface-2)]"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>

        {/* Formulario Principal */}
        <form
          onSubmit={handleSave}
          className="rounded-2xl border border-[var(--ts-border)] bg-[var(--ts-surface)] p-6 space-y-6"
        >
          {/* TAB 1: EMPRESA & MARCA */}
          {activeTab === "empresa" && (
            <div className="space-y-5">
              <div className="grid sm:grid-cols-3 gap-4 pb-4 border-b border-[var(--ts-border)]">
                {/* Logo Sistema */}
                <div className="flex items-center gap-3">
                  {logoPreview ? (
                    <img src={logoPreview} alt="Logo" className="w-14 h-14 rounded-xl object-contain bg-white p-1 border border-[var(--ts-border)] shrink-0" />
                  ) : (
                    <div className="w-14 h-14 rounded-xl text-white font-black text-lg flex items-center justify-center shrink-0" style={{ backgroundColor: colorPrimario }}>
                      {(nombre || "Z").charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div className="space-y-1">
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-bold cursor-pointer">
                      <Upload className="w-3.5 h-3.5" /> Logo Sistema
                      <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
                    </label>
                    <p className="text-[10px] text-[var(--ts-text-muted)]">Menú lateral del ERP</p>
                  </div>
                </div>

                {/* Logo Documentos */}
                <div className="flex items-center gap-3">
                  {logoDocsPreview ? (
                    <img src={logoDocsPreview} alt="Logo PDF" className="w-14 h-14 rounded-xl object-contain bg-white p-1 border border-[var(--ts-border)] shrink-0" />
                  ) : (
                    <div className="w-14 h-14 rounded-xl border border-dashed border-[var(--ts-border)] bg-[var(--ts-surface-2)] text-[9px] text-[var(--ts-text-muted)] flex items-center justify-center text-center p-1 shrink-0">
                      Logo PDF
                    </div>
                  )}
                  <div className="space-y-1">
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold cursor-pointer">
                      <Upload className="w-3.5 h-3.5" /> Logo PDF/Facturas
                      <input type="file" accept="image/*" onChange={(e) => handleDataUrlUpload(e, setLogoDocsPreview)} className="hidden" />
                    </label>
                    <p className="text-[10px] text-[var(--ts-text-muted)]">Cotizaciones y Facturas</p>
                  </div>
                </div>

                {/* Sello / Firma */}
                <div className="flex items-center gap-3">
                  {selloPreview ? (
                    <img src={selloPreview} alt="Sello" className="w-14 h-14 rounded-xl object-contain bg-white p-1 border border-[var(--ts-border)] shrink-0" />
                  ) : (
                    <div className="w-14 h-14 rounded-xl border border-dashed border-[var(--ts-border)] bg-[var(--ts-surface-2)] text-[9px] text-[var(--ts-text-muted)] flex items-center justify-center text-center p-1 shrink-0">
                      Sello PNG
                    </div>
                  )}
                  <div className="space-y-1">
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-[11px] font-bold cursor-pointer">
                      <Upload className="w-3.5 h-3.5" /> Sello / Firma
                      <input type="file" accept="image/*" onChange={(e) => handleDataUrlUpload(e, setSelloPreview)} className="hidden" />
                    </label>
                    <p className="text-[10px] text-[var(--ts-text-muted)]">Retenciones y PDFs</p>
                  </div>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[var(--ts-text-secondary)] mb-1">Nombre comercial / Razón social</label>
                  <input type="text" required value={nombre} onChange={(e) => setNombre(e.target.value)} className="w-full h-10 px-3 rounded-xl bg-[var(--ts-surface-2)] border border-[var(--ts-border)] text-sm text-[var(--ts-text-primary)]" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--ts-text-secondary)] mb-1">Eslogan o actividad comercial</label>
                  <input type="text" value={eslogan} onChange={(e) => setEslogan(e.target.value)} className="w-full h-10 px-3 rounded-xl bg-[var(--ts-surface-2)] border border-[var(--ts-border)] text-sm text-[var(--ts-text-primary)]" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--ts-text-secondary)] mb-1">RIF / Identificación fiscal</label>
                  <input type="text" value={rif} onChange={(e) => setRif(e.target.value)} onBlur={() => setRif(normalizarDocumentoFiscal(rif, "rif"))} className="w-full h-10 px-3 rounded-xl bg-[var(--ts-surface-2)] border border-[var(--ts-border)] text-sm text-[var(--ts-text-primary)] uppercase" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--ts-text-secondary)] mb-1">Teléfono / WhatsApp</label>
                  <input type="text" value={telefono} onChange={(e) => setTelefono(e.target.value)} onBlur={() => setTelefono(normalizarTelefono(telefono))} className="w-full h-10 px-3 rounded-xl bg-[var(--ts-surface-2)] border border-[var(--ts-border)] text-sm text-[var(--ts-text-primary)]" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--ts-text-secondary)] mb-1">Correo de contacto</label>
                  <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full h-10 px-3 rounded-xl bg-[var(--ts-surface-2)] border border-[var(--ts-border)] text-sm text-[var(--ts-text-primary)]" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--ts-text-secondary)] mb-1 flex items-center gap-1">
                    <Palette className="w-3.5 h-3.5" /> Color corporativo
                  </label>
                  <div className="flex items-center gap-2">
                    <input type="color" value={colorPrimario} onChange={(e) => setColorPrimario(e.target.value)} className="w-10 h-10 rounded-lg border border-[var(--ts-border)] bg-transparent cursor-pointer" />
                    <input type="text" value={colorPrimario} onChange={(e) => setColorPrimario(e.target.value)} className="flex-1 h-10 px-3 rounded-xl bg-[var(--ts-surface-2)] border border-[var(--ts-border)] text-sm font-mono" />
                  </div>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[var(--ts-text-secondary)] mb-1">Dirección fiscal</label>
                  <input type="text" value={direccion} onChange={(e) => setDireccion(e.target.value)} className="w-full h-10 px-3 rounded-xl bg-[var(--ts-surface-2)] border border-[var(--ts-border)] text-sm text-[var(--ts-text-primary)]" />
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: FISCAL SENIAT & SERIES */}
          {activeTab === "fiscal" && (
            <div className="space-y-5">
              <div className="grid sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[var(--ts-text-secondary)] mb-1">Tipo Contribuyente</label>
                  <select value={tipoContribuyente} onChange={(e) => setTipoContribuyente(e.target.value as any)} className="w-full h-10 px-3 rounded-xl bg-[var(--ts-surface-2)] border border-[var(--ts-border)] text-xs">
                    <option value="ordinario">Ordinario</option>
                    <option value="especial">Especial (Agente Ret.)</option>
                    <option value="formal">Formal (Sin IVA)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--ts-text-secondary)] mb-1">IVA General (%)</label>
                  <input type="number" value={ivaPct} onChange={(e) => setIvaPct(e.target.value)} className="w-full h-10 px-3 rounded-xl bg-[var(--ts-surface-2)] border border-[var(--ts-border)] text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--ts-text-secondary)] mb-1">IGTF Divisas (%)</label>
                  <input type="number" value={igtfPct} onChange={(e) => setIgtfPct(e.target.value)} className="w-full h-10 px-3 rounded-xl bg-[var(--ts-surface-2)] border border-[var(--ts-border)] text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--ts-text-secondary)] mb-1">Validez Cot. (días)</label>
                  <input type="number" value={diasValidez} onChange={(e) => setDiasValidez(e.target.value)} className="w-full h-10 px-3 rounded-xl bg-[var(--ts-surface-2)] border border-[var(--ts-border)] text-sm" />
                </div>
              </div>

              <div className="rounded-xl border border-[var(--ts-border)] bg-[var(--ts-surface-2)]/40 p-4 space-y-3">
                <span className="text-xs font-bold text-cyan-400 uppercase tracking-wider block">
                  Series y Correlativos de Documentos
                </span>
                <div className="grid sm:grid-cols-3 gap-3 text-xs">
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] text-[var(--ts-text-muted)] block mb-1">Serie Factura</label>
                      <input type="text" value={serieFactura} onChange={(e) => setSerieFactura(e.target.value)} className="w-full h-9 px-2.5 rounded-lg bg-[var(--ts-surface)] border border-[var(--ts-border)] font-mono" />
                    </div>
                    <div>
                      <label className="text-[10px] text-[var(--ts-text-muted)] block mb-1">Próx. N°</label>
                      <input type="number" value={corrFactura} onChange={(e) => setCorrFactura(e.target.value)} className="w-full h-9 px-2.5 rounded-lg bg-[var(--ts-surface)] border border-[var(--ts-border)] font-mono" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] text-[var(--ts-text-muted)] block mb-1">Serie Control</label>
                      <input type="text" value={serieControl} onChange={(e) => setSerieControl(e.target.value)} className="w-full h-9 px-2.5 rounded-lg bg-[var(--ts-surface)] border border-[var(--ts-border)] font-mono" />
                    </div>
                    <div>
                      <label className="text-[10px] text-[var(--ts-text-muted)] block mb-1">Próx. Control</label>
                      <input type="number" value={corrControl} onChange={(e) => setCorrControl(e.target.value)} className="w-full h-9 px-2.5 rounded-lg bg-[var(--ts-surface)] border border-[var(--ts-border)] font-mono" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] text-[var(--ts-text-muted)] block mb-1">Serie Cotiz.</label>
                      <input type="text" value={serieCot} onChange={(e) => setSerieCot(e.target.value)} className="w-full h-9 px-2.5 rounded-lg bg-[var(--ts-surface)] border border-[var(--ts-border)] font-mono" />
                    </div>
                    <div>
                      <label className="text-[10px] text-[var(--ts-text-muted)] block mb-1">Próx. Cotiz.</label>
                      <input type="number" value={corrCot} onChange={(e) => setCorrCot(e.target.value)} className="w-full h-9 px-2.5 rounded-lg bg-[var(--ts-surface)] border border-[var(--ts-border)] font-mono" />
                    </div>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-[var(--ts-border)] bg-[var(--ts-surface-2)]/40 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-blue-400 uppercase tracking-wider">
                    Cláusulas de Cotización (PDF)
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    <button type="button" onClick={() => setClausulas("• Garantía sujeta a condiciones del fabricante y factura emitida.\n• Validez comercial de 7 días hábiles.\n• Precios sujetos a disponibilidad de inventario.")} className="px-2.5 py-1 rounded-lg bg-[var(--ts-surface)] border border-[var(--ts-border)] text-[10px] font-semibold">Estándar</button>
                    <button type="button" onClick={() => setClausulas("• Materiales eléctricos y ferretería sin cambio después de cortados o instalados.\n• Despacho gratuito en compras mayores a $150.\n• En pagos en Bolívares aplica tasa BCV vigente al momento de la transferencia.")} className="px-2.5 py-1 rounded-lg bg-[var(--ts-surface)] border border-[var(--ts-border)] text-[10px] font-semibold">Ferretería</button>
                    <button type="button" onClick={() => setClausulas("• Se requiere 50% de anticipo para iniciar la ejecución del servicio.\n• Mano de obra garantizada por 90 días.\n• Cualquier adicional será cotizado aparte.")} className="px-2.5 py-1 rounded-lg bg-[var(--ts-surface)] border border-[var(--ts-border)] text-[10px] font-semibold">Servicios</button>
                  </div>
                </div>
                <textarea rows={4} value={clausulas} onChange={(e) => setClausulas(e.target.value)} className="w-full p-3 rounded-xl bg-[var(--ts-surface)] border border-[var(--ts-border)] text-xs" />
              </div>
            </div>
          )}

          {/* TAB 3: POS, CAJAS & TASAS */}
          {activeTab === "pos" && (
            <div className="space-y-5">
              <div className="grid sm:grid-cols-4 gap-3 text-xs">
                <div>
                  <label className="block font-semibold text-[var(--ts-text-secondary)] mb-1">PIN Supervisor (POS)</label>
                  <input type="text" value={supervisorPin} onChange={(e) => setSupervisorPin(e.target.value)} className="w-full h-10 px-3 rounded-xl bg-[var(--ts-surface-2)] border border-[var(--ts-border)] font-mono" />
                </div>
                <div>
                  <label className="block font-semibold text-[var(--ts-text-secondary)] mb-1">Descuento Máx. (%)</label>
                  <input type="number" value={descuentoMax} onChange={(e) => setDescuentoMax(e.target.value)} className="w-full h-10 px-3 rounded-xl bg-[var(--ts-surface-2)] border border-[var(--ts-border)]" />
                </div>
                <div>
                  <label className="block font-semibold text-[var(--ts-text-secondary)] mb-1">Tasa Activa POS</label>
                  <select value={tasaPreferida} onChange={(e) => setTasaPreferida(e.target.value as any)} className="w-full h-10 px-3 rounded-xl bg-[var(--ts-surface-2)] border border-[var(--ts-border)]">
                    <option value="bcv">BCV Dólar</option>
                    <option value="euro">BCV Euro</option>
                    <option value="custom">Tasa Personalizada</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[var(--ts-text-secondary)] mb-1">Formato Impresión</label>
                  <select value={formatoTicket} onChange={(e) => setFormatoTicket(e.target.value as any)} className="w-full h-10 px-3 rounded-xl bg-[var(--ts-surface-2)] border border-[var(--ts-border)]">
                    <option value="80mm">Térmica 80mm</option>
                    <option value="58mm">Térmica 58mm</option>
                    <option value="carta">Carta / PDF</option>
                  </select>
                </div>
              </div>

              <div className="rounded-xl border border-[var(--ts-border)] bg-[var(--ts-surface-2)]/40 p-4 space-y-3">
                <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider block">
                  Gestión de Cajas Registradoras
                </span>
                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    value={nuevaCajaNombre}
                    onChange={(e) => setNuevaCajaNombre(e.target.value)}
                    placeholder="Nombre de caja (ej: Caja 3 - Mayor)"
                    className="flex-1 min-w-[180px] h-9 px-3 rounded-lg bg-[var(--ts-surface)] border border-[var(--ts-border)] text-xs"
                  />
                  <input
                    type="text"
                    value={nuevaCajaAlm}
                    onChange={(e) => setNuevaCajaAlm(e.target.value)}
                    placeholder="Almacén vinculado"
                    className="w-44 h-9 px-3 rounded-lg bg-[var(--ts-surface)] border border-[var(--ts-border)] text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!nuevaCajaNombre.trim()) return;
                      setCajas([...cajas, { id: `caja-${Date.now()}`, nombre: nuevaCajaNombre.trim(), almacen: nuevaCajaAlm.trim() || "Almacén Principal", activa: true }]);
                      setNuevaCajaNombre("");
                    }}
                    className="px-3.5 h-9 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Agregar Caja
                  </button>
                </div>
                <div className="space-y-2">
                  {cajas.map((c) => (
                    <div key={c.id} className="flex items-center justify-between px-3 py-2 rounded-xl bg-[var(--ts-surface)] border border-[var(--ts-border)] text-xs">
                      <div>
                        <span className="font-bold text-[var(--ts-text-primary)]">{c.nombre}</span>
                        <span className="text-[var(--ts-text-muted)] ml-2">· Descuenta de: {c.almacen}</span>
                      </div>
                      <button type="button" onClick={() => setCajas(cajas.filter((x) => x.id !== c.id))} className="text-rose-400 hover:text-rose-300 p-1">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: CATÁLOGOS & MÁRGENES */}
          {activeTab === "catalogos" && (
            <div className="space-y-4 text-xs">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-[var(--ts-text-secondary)] mb-1">Lista de Marcas (separadas por coma)</label>
                  <input type="text" value={marcasText} onChange={(e) => setMarcasText(e.target.value)} className="w-full h-10 px-3 rounded-xl bg-[var(--ts-surface-2)] border border-[var(--ts-border)]" />
                </div>
                <div>
                  <label className="block font-semibold text-[var(--ts-text-secondary)] mb-1">Categorías de Productos (separadas por coma)</label>
                  <input type="text" value={categoriasProdText} onChange={(e) => setCategoriasProdText(e.target.value)} className="w-full h-10 px-3 rounded-xl bg-[var(--ts-surface-2)] border border-[var(--ts-border)]" />
                </div>
                <div>
                  <label className="block font-semibold text-[var(--ts-text-secondary)] mb-1">Unidades de Cobro — Servicios</label>
                  <input type="text" value={unidadesCobroText} onChange={(e) => setUnidadesCobroText(e.target.value)} className="w-full h-10 px-3 rounded-xl bg-[var(--ts-surface-2)] border border-[var(--ts-border)]" />
                </div>
                <div>
                  <label className="block font-semibold text-[var(--ts-text-secondary)] mb-1">Categorías de Servicios</label>
                  <input type="text" value={categoriasServText} onChange={(e) => setCategoriasServText(e.target.value)} className="w-full h-10 px-3 rounded-xl bg-[var(--ts-surface-2)] border border-[var(--ts-border)]" />
                </div>
              </div>
              <div className="grid sm:grid-cols-3 gap-4">
                <div>
                  <label className="block font-semibold text-[var(--ts-text-secondary)] mb-1">Margen General Divisa (%)</label>
                  <input type="number" value={margenDivisa} onChange={(e) => setMargenDivisa(e.target.value)} className="w-full h-10 px-3 rounded-xl bg-[var(--ts-surface-2)] border border-[var(--ts-border)]" />
                </div>
                <div>
                  <label className="block font-semibold text-[var(--ts-text-secondary)] mb-1">Margen General Bs. BCV (%)</label>
                  <input type="number" value={margenBcv} onChange={(e) => setMargenBcv(e.target.value)} className="w-full h-10 px-3 rounded-xl bg-[var(--ts-surface-2)] border border-[var(--ts-border)]" />
                </div>
                <div>
                  <label className="block font-semibold text-[var(--ts-text-secondary)] mb-1">Stock Mínimo de Alerta Global</label>
                  <input type="number" value={stockMinAlerta} onChange={(e) => setStockMinAlerta(e.target.value)} className="w-full h-10 px-3 rounded-xl bg-[var(--ts-surface-2)] border border-[var(--ts-border)]" />
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: RESPALDO & ACCESOS */}
          {activeTab === "respaldo" && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={handleExportarRespaldo}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-400 text-xs font-bold"
                >
                  <Download className="w-4 h-4" /> Exportar Respaldo Completo (JSON)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    updateEmpresaLocal(EMPRESA_DEFAULT);
                    setSavedMsg("Valores de fábrica restaurados.");
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-600/20 hover:bg-amber-600/30 border border-amber-500/40 text-amber-400 text-xs font-bold"
                >
                  <RotateCcw className="w-4 h-4" /> Restaurar Valores Predeterminados
                </button>
              </div>
              <div className="pt-3 border-t border-[var(--ts-border)]">
                <h2 className="text-xs font-bold text-[var(--ts-text-muted)] uppercase mb-3">Accesos Directos a Módulos</h2>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                  {MODULOS_ZENTRA.map((m) => {
                    const Icon = m.icon;
                    return (
                      <Link key={m.href} href={m.href} className="flex items-center gap-2 p-3 rounded-xl border border-[var(--ts-border)] bg-[var(--ts-surface-2)] hover:border-blue-500/50 text-xs font-semibold text-[var(--ts-text-primary)] transition">
                        <Icon className="w-4 h-4 text-blue-500 shrink-0" />
                        <span className="truncate">{m.label}</span>
                      </Link>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between pt-3 border-t border-[var(--ts-border)]">
            {savedMsg ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-500">
                <CheckCircle2 className="w-4 h-4" />
                {savedMsg}
              </span>
            ) : (
              <span />
            )}

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shadow transition disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              {saving ? "Guardando..." : "Guardar Configuración"}
            </button>
          </div>
        </form>
      </div>
    </ProtectedView>
  );
}
