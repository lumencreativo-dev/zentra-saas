// ─────────────────────────────────────────────────────────────
// src/lib/email/index.ts — Hub Principal de Envíos con Resend
// ─────────────────────────────────────────────────────────────

import fs from "fs";
import path from "path";
import { Resend } from "resend";
import { BRAND, EMAIL_SENDERS } from "./config";
import { renderTeamInviteEmail, TeamInviteRoleInfo } from "./templates/teamInvite";
import { renderClientWelcomeEmail, ClientWelcomeOptions } from "./templates/clientWelcome";
import { renderPasswordResetEmail } from "./templates/passwordReset";

export { BRAND, EMAIL_SENDERS };

function getApiKey(): string | null {
  let key = process.env.RESEND_API_KEY;
  // Fallback en caliente por si el proceso Next.js no se ha reiniciado tras cambiar .env.local
  if (!key || key.startsWith("re_MzMTW5Fy")) {
    try {
      const envPath = path.resolve(process.cwd(), ".env.local");
      if (fs.existsSync(envPath)) {
        const content = fs.readFileSync(envPath, "utf-8");
        const match = content.match(/RESEND_API_KEY\s*=\s*([^\r\n]+)/);
        if (match && match[1]) {
          key = match[1].trim();
        }
      }
    } catch {
      // Ignorar fallback si falla fs
    }
  }
  return key || null;
}

function getResendClient() {
  const apiKey = getApiKey();
  if (!apiKey) {
    console.warn("⚠️ No se encontró RESEND_API_KEY configurada en las variables de entorno.");
    return null;
  }
  return new Resend(apiKey);
}

export interface SendResult {
  success: boolean;
  data?: unknown;
  error?: string;
}

function getErrorMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  if (typeof err === "string") return err;
  return "Error desconocido en el servicio de correo";
}

// ─────────────────────────────────────────────────────────────
// 1. INVITACIÓN A MIEMBRO DEL EQUIPO (ENLACE MÁGICO SEGÚN ROL)
// Remitente: soporte@somostecnosmart.com
// ─────────────────────────────────────────────────────────────
export async function sendTeamInviteEmail(params: {
  toEmail: string;
  token: string;
  recipientName?: string;
  roleInfo?: TeamInviteRoleInfo;
  inviterName?: string;
}): Promise<SendResult> {
  try {
    const resend = getResendClient();
    if (!resend) return { success: false, error: "Missing RESEND_API_KEY" };

    const html = renderTeamInviteEmail({
      email: params.toEmail,
      token: params.token,
      recipientName: params.recipientName,
      roleInfo: params.roleInfo,
      inviterName: params.inviterName,
    });

    const rolNombre = params.roleInfo?.nombre || "Colaborador";
    const subject = params.recipientName
      ? `¡Hola ${params.recipientName}! Activa tu perfil de ${rolNombre} en Zentra`
      : `¡Bienvenido al equipo! Activa tu perfil de ${rolNombre} en Zentra`;

    const { data, error } = await resend.emails.send({
      from: EMAIL_SENDERS.SOPORTE,
      to: [params.toEmail],
      subject,
      html,
    });

    if (error) {
      console.error("Resend error sending team invite:", error);
      return { success: false, error: error.message };
    }

    return { success: true, data };
  } catch (err: unknown) {
    console.error("Fatal error sending team invite:", err);
    return { success: false, error: getErrorMessage(err) };
  }
}

// ─────────────────────────────────────────────────────────────
// 2. BIENVENIDA A CLIENTE (POST-PRIMERA COMPRA)
// Remitente: hola@somostecnosmart.com
// ─────────────────────────────────────────────────────────────
export async function sendClientWelcomeEmail(params: {
  toEmail: string;
  clientName: string;
  orderSummary?: ClientWelcomeOptions["orderSummary"];
}): Promise<SendResult> {
  try {
    const resend = getResendClient();
    if (!resend) return { success: false, error: "Missing RESEND_API_KEY" };

    const html = renderClientWelcomeEmail({
      clientName: params.clientName,
      orderSummary: params.orderSummary,
    });

    const { data, error } = await resend.emails.send({
      from: EMAIL_SENDERS.HOLA,
      replyTo: "tecnosmartvzl@gmail.com",
      to: [params.toEmail],
      subject: `¡Bienvenido a TecnoSmart Vzl! Gracias por tu compra`,
      html,
    });

    if (error) {
      console.error("Resend error sending client welcome:", error);
      return { success: false, error: error.message };
    }

    return { success: true, data };
  } catch (err: unknown) {
    console.error("Fatal error sending client welcome:", err);
    return { success: false, error: getErrorMessage(err) };
  }
}

// ─────────────────────────────────────────────────────────────
// 3. FICHA TÉCNICA Y CREDENCIALES STARLINK
// Remitente: starlink@somostecnosmart.com
// ─────────────────────────────────────────────────────────────
// 4. RESTABLECER CONTRASEÑA DE EMPLEADO
// Remitente: soporte@somostecnosmart.com
// ─────────────────────────────────────────────────────────────
export async function sendPasswordResetEmail(params: {
  toEmail: string;
  resetUrl: string;
  expirationMinutes?: number;
}): Promise<SendResult> {
  try {
    const resend = getResendClient();
    if (!resend) return { success: false, error: "Missing RESEND_API_KEY" };

    const html = renderPasswordResetEmail({
      email: params.toEmail,
      resetUrl: params.resetUrl,
      expirationMinutes: params.expirationMinutes,
    });

    const { data, error } = await resend.emails.send({
      from: EMAIL_SENDERS.SOPORTE,
      to: [params.toEmail],
      subject: `Restablecer tu contraseña de acceso — Zentra ERP`,
      html,
    });

    if (error) {
      console.error("Resend error sending password reset:", error);
      return { success: false, error: error.message };
    }

    return { success: true, data };
  } catch (err: unknown) {
    console.error("Fatal error sending password reset:", err);
    return { success: false, error: getErrorMessage(err) };
  }
}

