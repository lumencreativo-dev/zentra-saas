"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { supabase, isSupabaseConfigured } from "@/lib/supabase/client";
import { isDemoMode } from "@/lib/demoData";

export interface EmpresaInfo {
  id: string;
  nombre: string;
  eslogan?: string;
  rif: string;
  telefono: string;
  email: string;
  direccion: string;
  logo_url: string | null;
  logo_documentos_url?: string | null;
  color_primario: string;
  moneda_base: string;
  plan: "basico" | "pyme_pro" | "corporativo";
  estado_suscripcion: "trial" | "activo" | "suspendido";
  fecha_corte: string | null;
  iva_porcentaje: number;
  dias_validez_cotizacion: number;
  cotizacion_clausulas?: string;
  marcas_personalizadas?: string[];
  categorias_productos?: string[];
  margen_divisa_pct?: number;
  margen_bcv_pct?: number;
  unidades_cobro?: string[];
  categorias_servicios?: string[];
  supervisor_pin?: string;
  sello_firma_url?: string | null;
  tipo_contribuyente?: "ordinario" | "especial" | "formal";
  igtf_porcentaje?: number;
  serie_factura?: string;
  correlativo_factura?: number;
  serie_control?: string;
  correlativo_control?: number;
  serie_cotizacion?: string;
  correlativo_cotizacion?: number;
  cajas_registradoras?: Array<{ id: string; nombre: string; almacen: string; activa: boolean }>;
  descuento_max_pct?: number;
  tasa_preferida?: "bcv" | "euro" | "custom";
  formato_ticket?: "80mm" | "58mm" | "carta";
  stock_minimo_alerta?: number;
}

export const EMPRESA_DEFAULT: EmpresaInfo = {
  id: "",
  nombre: "Zentra ERP",
  eslogan: "El centro de operaciones de tu negocio",
  rif: "",
  telefono: "",
  email: "",
  direccion: "",
  logo_url: null,
  logo_documentos_url: null,
  color_primario: "#2563eb",
  moneda_base: "USD",
  plan: "basico",
  estado_suscripcion: "trial",
  fecha_corte: null,
  iva_porcentaje: 16,
  dias_validez_cotizacion: 7,
  cotizacion_clausulas: "• Garantía sujeta a condiciones del fabricante y factura emitida.\n• Precios sujetos a disponibilidad de inventario al momento de confirmar.",
  marcas_personalizadas: ["Genérico", "Bosch", "Truper", "Stanley", "Makita", "Schneider"],
  categorias_productos: ["Herramientas", "Electricidad", "Plomería", "Construcción", "Iluminación", "General"],
  margen_divisa_pct: 30,
  margen_bcv_pct: 35,
  unidades_cobro: ["punto", "metro", "servicio", "hora", "día", "equipo", "global"],
  categorias_servicios: ["Instalación", "Mantenimiento", "Configuración", "Logística", "Asesoría"],
  supervisor_pin: "1234",
  sello_firma_url: null,
  tipo_contribuyente: "ordinario",
  igtf_porcentaje: 3,
  serie_factura: "FAC-",
  correlativo_factura: 1,
  serie_control: "00-",
  correlativo_control: 1,
  serie_cotizacion: "COT-",
  correlativo_cotizacion: 1,
  cajas_registradoras: [
    { id: "caja-1", nombre: "Caja 1 - Principal", almacen: "Almacén Principal", activa: true },
    { id: "caja-2", nombre: "Caja 2 - Express", almacen: "Almacén Principal", activa: true },
  ],
  descuento_max_pct: 10,
  tasa_preferida: "bcv",
  formato_ticket: "80mm",
  stock_minimo_alerta: 5,
};

export const EMPRESA_DEMO: EmpresaInfo = {
  id: "demo-empresa-001",
  nombre: "Ferretería El Progreso C.A.",
  eslogan: "Todo para tu obra y hogar en un solo lugar",
  rif: "J-40918273-5",
  telefono: "0412-5550199",
  email: "ventas@ferreteriaelprogreso.com",
  direccion: "Av. Bolívar Norte, Local 14, Valencia, Edo. Carabobo",
  logo_url: null,
  color_primario: "#2563eb",
  moneda_base: "USD",
  plan: "pyme_pro",
  estado_suscripcion: "activo",
  fecha_corte: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
  iva_porcentaje: 16,
  dias_validez_cotizacion: 7,
};

interface EmpresaContextValue {
  empresa: EmpresaInfo;
  loading: boolean;
  refreshEmpresa: () => Promise<void>;
  updateEmpresaLocal: (partial: Partial<EmpresaInfo>) => void;
}

const EmpresaContext = createContext<EmpresaContextValue>({
  empresa: EMPRESA_DEFAULT,
  loading: false,
  refreshEmpresa: async () => {},
  updateEmpresaLocal: () => {},
});

export function EmpresaProvider({ children }: { children: React.ReactNode }) {
  const [empresa, setEmpresa] = useState<EmpresaInfo>(EMPRESA_DEFAULT);
  const [loading, setLoading] = useState<boolean>(true);

  const refreshEmpresa = useCallback(async () => {
    let extraLocal: Partial<EmpresaInfo> = {};
    if (typeof window !== "undefined") {
      try {
        const raw = localStorage.getItem("zentra_empresa_config");
        if (raw) extraLocal = JSON.parse(raw);
      } catch {}
    }

    if (isDemoMode()) {
      setEmpresa({ ...EMPRESA_DEFAULT, ...EMPRESA_DEMO, ...extraLocal });
      setLoading(false);
      return;
    }

    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) {
        setEmpresa(EMPRESA_DEFAULT);
        return;
      }

      const { data: perfil } = await supabase
        .from("perfiles")
        .select("empresa_id")
        .eq("id", session.user.id)
        .maybeSingle();

      if (!perfil?.empresa_id) {
        setEmpresa(EMPRESA_DEFAULT);
        return;
      }

      const { data: empData } = await supabase
        .from("empresas")
        .select("*")
        .eq("id", perfil.empresa_id)
        .maybeSingle();

      if (empData) {
        setEmpresa({
          ...EMPRESA_DEFAULT,
          ...empData,
        });
      }
    } catch (err) {
      console.warn("No se pudo cargar la empresa activa:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshEmpresa();
    if (!isSupabaseConfigured) return;

    const { data: { subscription } } = supabase.auth.onAuthStateChange(() => {
      refreshEmpresa();
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [refreshEmpresa]);

  const updateEmpresaLocal = useCallback((partial: Partial<EmpresaInfo>) => {
    setEmpresa((prev) => {
      const next = { ...prev, ...partial };
      if (typeof window !== "undefined") {
        try {
          localStorage.setItem("zentra_empresa_config", JSON.stringify(next));
        } catch {}
      }
      return next;
    });
  }, []);

  return (
    <EmpresaContext.Provider value={{ empresa, loading, refreshEmpresa, updateEmpresaLocal }}>
      {children}
    </EmpresaContext.Provider>
  );
}

export function useEmpresa() {
  return useContext(EmpresaContext);
}
