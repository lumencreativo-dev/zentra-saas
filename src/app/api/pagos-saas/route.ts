import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { empresaId, montoUsd, montoBs, tasaBcv, recargoUsd, metodo, referencia, comprobanteUrl, notas } = body;

    if (!metodo || !referencia) {
      return NextResponse.json(
        { ok: false, error: "Método de pago y número de referencia son obligatorios." },
        { status: 400 }
      );
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (supabaseUrl && serviceKey && empresaId && empresaId !== "demo-empresa-001") {
      const client = createClient(supabaseUrl, serviceKey);
      const { error } = await client.from("pagos_saas").insert([
        {
          empresa_id: empresaId,
          monto_usd: Number(montoUsd || 0),
          monto_bs: Number(montoBs || 0),
          tasa_bcv: Number(tasaBcv || 0),
          recargo_usd: Number(recargoUsd || 0),
          metodo,
          referencia: referencia.trim(),
          comprobante_url: comprobanteUrl || "",
          estado: "por_verificar",
          dias_extendidos: 30,
          notas: notas || "",
        },
      ]);
      if (error) {
        console.warn("Aviso al guardar pagos_saas:", error.message);
      }
    }

    return NextResponse.json({
      ok: true,
      message: "Pago reportado. Será verificado por el equipo de Zentra.",
    });
  } catch (err: unknown) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Error interno." },
      { status: 500 }
    );
  }
}
