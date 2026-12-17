// ─────────────────────────────────────────────────────────────
// src/lib/email/config.ts — Configuración y Remitentes Zentra
// ─────────────────────────────────────────────────────────────

const APP_DOMAIN = process.env.NEXT_PUBLIC_EMAIL_DOMAIN || "zentra.app";

export const BRAND = {
  name: "Zentra ERP",
  legalName: "Zentra SaaS",
  rif: "",
  phone: process.env.NEXT_PUBLIC_WHATSAPP_VENTAS || "+58 412-0000000",
  whatsappNumber: (process.env.NEXT_PUBLIC_WHATSAPP_VENTAS || "584120000000").replace(/\D/g, ""),
  whatsappUrl: `https://wa.me/${(process.env.NEXT_PUBLIC_WHATSAPP_VENTAS || "584120000000").replace(/\D/g, "")}`,
  address: "Venezuela / LATAM",
  domain: APP_DOMAIN,
  baseUrl: process.env.NEXT_PUBLIC_APP_URL || `https://${APP_DOMAIN}`,
  logoUrl: `${process.env.NEXT_PUBLIC_APP_URL || `https://${APP_DOMAIN}`}/icon.png`,
  socials: {
    instagram: "",
    facebook: "",
  },
  colors: {
    red: "#2563eb",
    navy: "#0f172a",
    black: "#020617",
    gray: "#64748b",
    border: "#e2e8f0",
    background: "#f8fafc",
  },
} as const;

export const EMAIL_SENDERS = {
  HOLA: `Zentra ERP <hola@${BRAND.domain}>`,
  SOPORTE: `Zentra Soporte <soporte@${BRAND.domain}>`,
  CONTACTO: `Zentra Ventas <contacto@${BRAND.domain}>`,
} as const;
