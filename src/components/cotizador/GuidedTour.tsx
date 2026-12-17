"use client";

import { useState, useEffect } from "react";
import { HelpCircle, X, ChevronRight, ChevronLeft, Sparkles, CheckCircle2 } from "lucide-react";

interface TourStep {
  titulo: string;
  descripcion: string;
  tip?: string;
}

interface ModuleTour {
  nombre: string;
  pasos: TourStep[];
}

const TOURS_POR_RUTA: Record<string, ModuleTour> = {
  "/dashboard": {
    nombre: "Dashboard General",
    pasos: [
      {
        titulo: "Resumen Ejecutivo en Tiempo Real",
        descripcion: "Aquí ves tus ventas del mes en USD y Bolívares, el ingreso proyectado de cotizaciones y la tasa BCV en vivo.",
        tip: "Puedes ocultar o mostrar tarjetas usando el botón de personalización del Dashboard.",
      },
      {
        titulo: "Simulador de Roles (Barra Superior)",
        descripcion: "Como Administrador puedes cambiar la vista en 'Vista: Super Admin' para probar exactamente qué ve un Vendedor, Administrador o Encargado de Almacén.",
      },
      {
        titulo: "Alertas de Stock y Seguimiento",
        descripcion: "El sistema te avisa qué productos tienen pocas unidades y qué cotizaciones están pendientes de cierre.",
      },
    ],
  },
  "/facturacion": {
    nombre: "Ventas, POS Rápido & Facturación",
    pasos: [
      {
        titulo: "Modo Venta Rápida (POS)",
        descripcion: "Ideal para mostrador: busca por nombre, SKU o escanea código de barras y presiona Enter para sumar al ticket.",
        tip: "Calcula automáticamente el total en USD y Bolívares usando la tasa BCV del día.",
      },
      {
        titulo: "Ticket Térmico 80mm o Factura PDF",
        descripcion: "Al cobrar, puedes imprimir un ticket de 80mm para impresora térmica o descargar la Factura PDF con tu logo y RIF.",
      },
      {
        titulo: "Facturación Fiscal desde Cotizaciones",
        descripcion: "Cambia a la pestaña 'Facturación Fiscal' para convertir cotizaciones aprobadas en facturas formales con retenciones IVA/ISLR.",
      },
    ],
  },
  "/inventario": {
    nombre: "Inventario & Almacén",
    pasos: [
      {
        titulo: "Catálogo Multimoneda y Unidades",
        descripcion: "Registra productos por unidad, kg, metro, litro, caja o paquete, junto con su SKU y código de barras.",
      },
      {
        titulo: "Precios y Márgenes Protegidos",
        descripcion: "Configura tu costo de compra, precio de venta USD y precio BCV. Los roles sin permiso de costos no verán tus márgenes.",
      },
      {
        titulo: "Carga Masiva Excel/CSV",
        descripcion: "Si tienes cientos de productos, usa el módulo 'Carga Masiva (CSV)' en el menú lateral para subirlos todos de una vez.",
      },
    ],
  },
  "/proveedores": {
    nombre: "Proveedores & Compras",
    pasos: [
      {
        titulo: "Directorio de Proveedores",
        descripcion: "Guarda los datos fiscales, teléfonos y días de crédito de tus mayoristas y distribuidores.",
      },
      {
        titulo: "Compras que Suman Stock Automáticamente",
        descripcion: "Al registrar una factura de compra, el sistema suma las cantidades al inventario, actualiza el costo y guarda la entrada en el Kardex.",
        tip: "Si seleccionas condición 'Crédito', se crea automáticamente una Cuenta por Pagar en Finanzas.",
      },
    ],
  },
  "/kardex": {
    nombre: "Kardex & Movimientos",
    pasos: [
      {
        titulo: "Trazabilidad Auditable",
        descripcion: "Cada compra, venta POS o ajuste manual queda registrado con fecha, stock anterior y stock nuevo.",
      },
      {
        titulo: "Ajustes Manuales",
        descripcion: "Usa 'Registrar Ajuste Manual' para registrar mermas, roturas, devoluciones o conteos físicos de inventario.",
      },
    ],
  },
  "/crm": {
    nombre: "Cotizaciones & CRM",
    pasos: [
      {
        titulo: "Pipeline Comercial",
        descripcion: "Haz seguimiento de tus presupuestos enviados desde que son borrador hasta que se aprueban y facturan.",
      },
      {
        titulo: "PDFs Línea Blanca",
        descripcion: "Cada cotización se genera en PDF con el logo, colores y datos fiscales de tu empresa.",
      },
    ],
  },
  "/finanzas": {
    nombre: "Finanzas & Tesorería",
    pasos: [
      {
        titulo: "Cajas, Bancos y Zelle",
        descripcion: "Controla los saldos reales de tu Caja USD, Pago Móvil, Bolívares y cuentas bancarias.",
      },
      {
        titulo: "Cuentas por Cobrar (CxC) y Pagar (CxP)",
        descripcion: "Lleva el control de créditos a clientes, abonos parciales y facturas pendientes por pagar a proveedores.",
      },
    ],
  },
  "/clientes": {
    nombre: "Directorio de Clientes",
    pasos: [
      {
        titulo: "Cartera de Clientes",
        descripcion: "Registra clientes naturales o jurídicos con su RIF, dirección fiscal y teléfono para facturar o cotizar en un clic.",
      },
    ],
  },
  "/equipo": {
    nombre: "Equipo & Roles",
    pasos: [
      {
        titulo: "Control de Accesos por Rol",
        descripcion: "Invita vendedores, cajeros o encargados de almacén y define exactamente qué módulos puede ver cada uno.",
      },
    ],
  },
  "/menu": {
    nombre: "Ajustes de Empresa (Línea Blanca)",
    pasos: [
      {
        titulo: "Tu Marca Propia",
        descripcion: "Sube tu logo, configura tu eslogan, RIF, dirección y color corporativo para personalizar todo el sistema y tus PDFs.",
      },
    ],
  },
};

export function GuidedTourTrigger({ pathname }: { pathname: string }) {
  const baseRoute = "/" + (pathname.split("/").filter(Boolean)[0] || "dashboard");
  const tour = TOURS_POR_RUTA[baseRoute];

  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (!tour) return;
    setStep(0);
    try {
      const raw = localStorage.getItem("zentra_tours_seen");
      const seen: string[] = raw ? JSON.parse(raw) : [];
      if (!seen.includes(baseRoute)) {
        setOpen(true);
      }
    } catch {
      // ignorar
    }
  }, [baseRoute, tour]);

  const markSeenAndClose = () => {
    setOpen(false);
    try {
      const raw = localStorage.getItem("zentra_tours_seen");
      const seen: string[] = raw ? JSON.parse(raw) : [];
      if (!seen.includes(baseRoute)) {
        localStorage.setItem("zentra_tours_seen", JSON.stringify([...seen, baseRoute]));
      }
    } catch {
      // ignorar
    }
  };

  if (!tour) return null;

  const current = tour.pasos[step] || tour.pasos[0];

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setStep(0);
          setOpen(true);
        }}
        className="flex items-center gap-1.5 text-xs font-semibold text-blue-400 hover:text-blue-300 px-2.5 py-1.5 rounded-lg bg-blue-500/10 border border-blue-500/20 transition-colors"
        title="Abrir Vista Guiada de este módulo"
      >
        <HelpCircle className="w-3.5 h-3.5" />
        <span className="hidden lg:inline">Vista Guiada</span>
      </button>

      {open && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl border border-blue-500/30 bg-[var(--ts-surface)] p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-blue-500/15 text-blue-400 text-[11px] font-bold">
                <Sparkles className="w-3.5 h-3.5" />
                Vista Guiada · {tour.nombre}
              </div>
              <button
                type="button"
                onClick={markSeenAndClose}
                className="p-1 rounded-lg text-[var(--ts-text-muted)] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2 pt-1">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--ts-text-muted)]">
                Paso {step + 1} de {tour.pasos.length}
              </p>
              <h3 className="text-base font-black text-[var(--ts-text-primary)]">
                {current.titulo}
              </h3>
              <p className="text-xs text-[var(--ts-text-secondary)] leading-relaxed">
                {current.descripcion}
              </p>
              {current.tip && (
                <div className="rounded-xl bg-amber-500/10 border border-amber-500/25 px-3 py-2 text-[11px] text-amber-300">
                  <strong>Tip:</strong> {current.tip}
                </div>
              )}
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-[var(--ts-border)]">
              <button
                type="button"
                onClick={markSeenAndClose}
                className="text-xs font-semibold text-[var(--ts-text-muted)] hover:text-[var(--ts-text-primary)]"
              >
                Omitir guía
              </button>

              <div className="flex items-center gap-2">
                {step > 0 && (
                  <button
                    type="button"
                    onClick={() => setStep((s) => s - 1)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-[var(--ts-border)] text-xs font-semibold"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    Anterior
                  </button>
                )}

                {step < tour.pasos.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => setStep((s) => s + 1)}
                    className="inline-flex items-center gap-1 px-4 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold"
                  >
                    Siguiente
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={markSeenAndClose}
                    className="inline-flex items-center gap-1 px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    ¡Entendido!
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
