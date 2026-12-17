// ─────────────────────────────────────────────────────────────
// src/lib/saasBilling.ts — Reglas de Suscripción y Morosidad Zentra SaaS
// Regla:
//  - Hasta fecha_corte: al día ("activo" o "trial")
//  - Días 1 a 5 de atraso: Período de gracia sin recargo ("en_gracia")
//  - Días 6 a 9 de atraso: +5% de multa por atraso ("mora_con_recargo")
//  - Día 10+ de atraso: Suspensión automática ("suspendido")
// ─────────────────────────────────────────────────────────────

export const PRECIOS_PLAN_USD: Record<string, number> = {
  basico: 25,
  pyme_pro: 40,
  corporativo: 80,
};

export interface EstadoCobranza {
  estado: "al_dia" | "en_gracia" | "mora_con_recargo" | "suspendido";
  diasRestantes: number;
  diasAtraso: number;
  montoBaseUsd: number;
  recargoPct: number;
  recargoUsd: number;
  totalPagarUsd: number;
  mensaje: string;
}

export function calcularEstadoCobranza(
  plan: string,
  fechaCorteIso: string | null | undefined,
  estadoSuscripcion?: string
): EstadoCobranza {
  const montoBaseUsd = PRECIOS_PLAN_USD[plan] || 40;

  if (!fechaCorteIso) {
    return {
      estado: estadoSuscripcion === "suspendido" ? "suspendido" : "al_dia",
      diasRestantes: 14,
      diasAtraso: 0,
      montoBaseUsd,
      recargoPct: 0,
      recargoUsd: 0,
      totalPagarUsd: montoBaseUsd,
      mensaje: "Suscripción activa.",
    };
  }

  const hoy = new Date();
  const corte = new Date(fechaCorteIso);
  const diffMs = corte.getTime() - hoy.getTime();
  const diffDias = Math.ceil(diffMs / 86400000);

  if (diffDias >= 0 && estadoSuscripcion !== "suspendido") {
    return {
      estado: "al_dia",
      diasRestantes: diffDias,
      diasAtraso: 0,
      montoBaseUsd,
      recargoPct: 0,
      recargoUsd: 0,
      totalPagarUsd: montoBaseUsd,
      mensaje:
        diffDias <= 5
          ? `Tu mensualidad vence en ${diffDias} día(s). Paga a tiempo para evitar recargos.`
          : `Al día · Faltan ${diffDias} días para tu próximo corte.`,
    };
  }

  const diasAtraso = Math.max(1, Math.abs(diffDias));

  if (diasAtraso <= 5 && estadoSuscripcion !== "suspendido") {
    return {
      estado: "en_gracia",
      diasRestantes: 0,
      diasAtraso,
      montoBaseUsd,
      recargoPct: 0,
      recargoUsd: 0,
      totalPagarUsd: montoBaseUsd,
      mensaje: `Tienes ${diasAtraso} día(s) de atraso (período de gracia de 5 días). A partir del día 6 se aplicará 5% de multa.`,
    };
  }

  if (diasAtraso < 10 && estadoSuscripcion !== "suspendido") {
    const recargoUsd = Math.round(montoBaseUsd * 0.05 * 100) / 100;
    return {
      estado: "mora_con_recargo",
      diasRestantes: 0,
      diasAtraso,
      montoBaseUsd,
      recargoPct: 5,
      recargoUsd,
      totalPagarUsd: montoBaseUsd + recargoUsd,
      mensaje: `Tienes ${diasAtraso} días de atraso. Aplica recargo del 5% (+$${recargoUsd.toFixed(2)}). Al día 10 el servicio se suspende automáticamente.`,
    };
  }

  const recargoUsd = Math.round(montoBaseUsd * 0.05 * 100) / 100;
  return {
    estado: "suspendido",
    diasRestantes: 0,
    diasAtraso,
    montoBaseUsd,
    recargoPct: 5,
    recargoUsd,
    totalPagarUsd: montoBaseUsd + recargoUsd,
    mensaje: `Servicio suspendido por ${diasAtraso} días de mora. Reporta tu pago (incluye 5% de recargo) para reactivar al instante.`,
  };
}

export interface DatosPagoSaas {
  pagoMovilBanco: string;
  pagoMovilTelefono: string;
  pagoMovilCedula: string;
  zelleCorreo: string;
  zelleTitular: string;
  binanceId: string;
  transferenciaBanco: string;
  transferenciaCuenta: string;
  transferenciaTitular: string;
}

export const DATOS_PAGO_SAAS_DEFAULT: DatosPagoSaas = {
  pagoMovilBanco: process.env.NEXT_PUBLIC_SAAS_PM_BANCO || "BBVA Provincial (0108)",
  pagoMovilTelefono: process.env.NEXT_PUBLIC_SAAS_PM_TEL || "0412-0238088",
  pagoMovilCedula: process.env.NEXT_PUBLIC_SAAS_PM_CI || "V-26745761",
  zelleCorreo: process.env.NEXT_PUBLIC_SAAS_ZELLE_EMAIL || "",
  zelleTitular: process.env.NEXT_PUBLIC_SAAS_ZELLE_TITULAR || "",
  binanceId: process.env.NEXT_PUBLIC_SAAS_BINANCE_ID || "376602089 · Saehgang (saehkevin@gmail.com)",
  transferenciaBanco: process.env.NEXT_PUBLIC_SAAS_TRANS_BANCO || "BBVA Provincial",
  transferenciaCuenta: process.env.NEXT_PUBLIC_SAAS_TRANS_CTA || "01080151670100270708",
  transferenciaTitular: process.env.NEXT_PUBLIC_SAAS_TRANS_TITULAR || "Kevin Alejandro Flores Méndez (V-26745761)",
};
