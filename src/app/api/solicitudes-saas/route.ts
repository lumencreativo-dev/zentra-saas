import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { verifyTurnstileToken } from "@/lib/turnstile";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { nombreDueno, nombreNegocio, rif, telefono, email, rubro, plan, turnstileToken, canalOrigen, dolores } = body;

    const captchaOk = await verifyTurnstileToken(turnstileToken);
    if (!captchaOk) {
      return NextResponse.json(
        { ok: false, error: "Verificación de seguridad (CAPTCHA) inválida o expirada." },
        { status: 400 }
      );
    }

    if (!nombreDueno || !nombreNegocio || !telefono || !email) {
      return NextResponse.json(
        { ok: false, error: "Completa los campos obligatorios (Nombre, Negocio, Teléfono y Correo)." },
        { status: 400 }
      );
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (supabaseUrl && serviceKey) {
      const client = createClient(supabaseUrl, serviceKey);
      // Si la tabla aún no existe en Supabase (ej. antes de migrar a Pro), no rompemos el flujo
      const { error } = await client.from("solicitudes_saas").insert([
        {
          nombre_dueno: nombreDueno.trim(),
          nombre_negocio: nombreNegocio.trim(),
          rif: (rif || "").trim().toUpperCase(),
          telefono: telefono.trim(),
          email: email.trim().toLowerCase(),
          rubro: rubro || "Comercio",
          plan: ["basico", "pyme_pro", "corporativo"].includes(plan) ? plan : "pyme_pro",
          estado: "pendiente",
          notas: canalOrigen || (Array.isArray(dolores) && dolores.length > 0)
            ? `Canal: ${canalOrigen || "No especificado"} | Intereses: ${(dolores || []).join(", ")}`
            : null,
        },
      ]);
      if (error) {
        console.warn("Aviso al guardar solicitud_saas:", error.message);
      }
    }

    return NextResponse.json({
      ok: true,
      message: "Solicitud recibida. Nuestro equipo te contactará pronto.",
    });
  } catch (err: unknown) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Error interno." },
      { status: 500 }
    );
  }
}
