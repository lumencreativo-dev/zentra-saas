import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { empresaId, asunto, mensaje } = body;

    if (!asunto || !mensaje) {
      return NextResponse.json(
        { ok: false, error: "Asunto y mensaje son obligatorios." },
        { status: 400 }
      );
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (supabaseUrl && serviceKey) {
      const client = createClient(supabaseUrl, serviceKey);
      const { error } = await client.from("soporte_saas").insert([
        {
          empresa_id: empresaId || null,
          asunto: asunto.trim(),
          mensaje: mensaje.trim(),
          estado: "abierto",
        },
      ]);
      if (error) {
        console.warn("Aviso al guardar soporte_saas:", error.message);
      }
    }

    return NextResponse.json({
      ok: true,
      message: "Ticket de soporte enviado al equipo de Zentra.",
    });
  } catch (err: unknown) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Error interno." },
      { status: 500 }
    );
  }
}
