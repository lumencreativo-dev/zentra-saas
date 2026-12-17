import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { sendTeamInviteEmail } from "@/lib/email";

export const dynamic = "force-dynamic";

const PLAN_LIMITS: Record<string, number> = {
  basico: 3,
  pyme_pro: 10,
  corporativo: 999,
};

export async function POST(req: NextRequest) {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (!supabaseUrl || !supabaseKey) {
      return NextResponse.json(
        { ok: false, error: "Supabase no está configurado." },
        { status: 503 }
      );
    }

    const supabase = createClient(supabaseUrl, supabaseKey);
    const body = await req.json();
    const { email, token, rolId, inviterName, nombre, empresaId } = body;

    if (!email || !token) {
      return NextResponse.json(
        { ok: false, error: "El email y el token de invitación son obligatorios." },
        { status: 400 }
      );
    }

    // 0. Validar límite de usuarios según el plan de la empresa
    if (empresaId) {
      const [{ data: emp }, { count }] = await Promise.all([
        supabase.from("empresas").select("plan").eq("id", empresaId).maybeSingle(),
        supabase
          .from("perfiles")
          .select("id", { count: "exact", head: true })
          .eq("empresa_id", empresaId)
          .eq("activo", true),
      ]);

      const plan = emp?.plan || "basico";
      const limite = PLAN_LIMITS[plan] ?? 3;
      if ((count ?? 0) >= limite) {
        return NextResponse.json(
          {
            ok: false,
            error: `Has alcanzado el límite de ${limite} usuarios del plan ${plan}. Actualiza tu plan para agregar más miembros.`,
          },
          { status: 403 }
        );
      }
    }

    // 1. Obtener detalles del rol asignado para enriquecer el email
    let roleInfo: { id?: string; nombre?: string; descripcion?: string; color?: string } | undefined = undefined;

    if (rolId) {
      const { data: rolData } = await supabase
        .from("roles")
        .select("id, nombre, descripcion, color")
        .eq("id", rolId)
        .maybeSingle();

      if (rolData) {
        roleInfo = rolData;
      } else {
        roleInfo = { id: rolId, nombre: rolId };
      }
    }

    // 2. Enviar email formal de invitación con Resend
    const result = await sendTeamInviteEmail({
      toEmail: email,
      token,
      recipientName: nombre || undefined,
      roleInfo,
      inviterName: inviterName || "Administración Zentra",
    });

    if (!result.success) {
      return NextResponse.json(
        { ok: false, error: result.error || "No se pudo despachar el correo de invitación." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      ok: true,
      message: `Invitación enviada con éxito a ${email}.`,
      data: result.data,
    });
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : "Error interno al procesar invitación.";
    console.error("Error en /api/team/invite:", err);
    return NextResponse.json({ ok: false, error: errorMsg }, { status: 500 });
  }
}
