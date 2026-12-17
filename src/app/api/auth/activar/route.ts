import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { ROLES_PREDETERMINADOS } from "@/lib/permissions";

const PLAN_LIMITS: Record<string, number> = {
  basico: 3,
  pyme_pro: 10,
  corporativo: 999,
};

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      token,
      nombreNegocio,
      eslogan,
      rif,
      telefono,
      direccion,
      colorPrimario,
      logoDataUrl,
      plan = "pyme_pro",
      nombreDueno,
      emailDueno,
      passwordDueno,
      usuariosAdicionales = [],
    } = body;

    if (!nombreNegocio || !nombreDueno || !emailDueno || !passwordDueno) {
      return NextResponse.json(
        { ok: false, error: "Completa los datos de la empresa y del administrador." },
        { status: 400 }
      );
    }

    const validPlan = ["basico", "pyme_pro", "corporativo"].includes(plan) ? plan : "pyme_pro";
    const maxUsuarios = PLAN_LIMITS[validPlan] || 3;
    if (1 + (Array.isArray(usuariosAdicionales) ? usuariosAdicionales.length : 0) > maxUsuarios) {
      return NextResponse.json(
        { ok: false, error: `Tu plan (${validPlan}) permite máximo ${maxUsuarios} usuarios en total.` },
        { status: 400 }
      );
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    // Si aún no hay Supabase Pro conectado (entorno demo local), devolvemos éxito simulado
    if (!supabaseUrl || !serviceKey) {
      return NextResponse.json({
        ok: true,
        demo: true,
        message: "Activación simulada en modo local (conecta SUPABASE_SERVICE_ROLE_KEY para persistir en DB).",
      });
    }

    const supabaseAdmin = createClient(supabaseUrl, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const cleanEmail = emailDueno.trim().toLowerCase();

    // 1. Crear usuario dueño en Supabase Auth
    const { data: ownerAuth, error: ownerErr } = await supabaseAdmin.auth.admin.createUser({
      email: cleanEmail,
      password: passwordDueno,
      email_confirm: true,
      user_metadata: { nombre: nombreDueno.trim() },
    });

    if (ownerErr || !ownerAuth.user) {
      return NextResponse.json(
        { ok: false, error: ownerErr?.message || "No se pudo crear el usuario administrador." },
        { status: 400 }
      );
    }

    // 2. Crear empresa activa
    const fechaCorte = new Date();
    fechaCorte.setDate(fechaCorte.getDate() + 30);

    const { data: empresa, error: empErr } = await supabaseAdmin
      .from("empresas")
      .insert([
        {
          nombre: nombreNegocio.trim(),
          eslogan: (eslogan || "").trim(),
          rif: (rif || "").trim().toUpperCase(),
          telefono: (telefono || "").trim(),
          email: cleanEmail,
          direccion: (direccion || "").trim(),
          logo_url: logoDataUrl || null,
          color_primario: colorPrimario || "#2563eb",
          plan: validPlan,
          estado_suscripcion: "activo",
          fecha_corte: fechaCorte.toISOString(),
        },
      ])
      .select("*")
      .single();

    if (empErr || !empresa) {
      return NextResponse.json(
        { ok: false, error: empErr?.message || "Error al crear la empresa." },
        { status: 500 }
      );
    }

    // 3. Crear roles iniciales
    await supabaseAdmin.from("roles").insert(
      ROLES_PREDETERMINADOS.map((r) => ({
        id: r.id,
        empresa_id: empresa.id,
        nombre: r.nombre,
        descripcion: r.descripcion,
        color: r.color,
        es_sistema: r.es_sistema,
        permisos: r.permisos,
      }))
    );

    // 4. Crear perfil del dueño
    await supabaseAdmin.from("perfiles").insert([
      {
        id: ownerAuth.user.id,
        empresa_id: empresa.id,
        nombre: nombreDueno.trim(),
        email: cleanEmail,
        telefono: (telefono || "").trim(),
        rol_id: "admin",
        activo: true,
      },
    ]);

    // 5. Crear usuarios adicionales según el plan
    if (Array.isArray(usuariosAdicionales)) {
      for (const u of usuariosAdicionales) {
        if (!u?.email || !u?.nombre || !u?.password) continue;
        const { data: memberAuth } = await supabaseAdmin.auth.admin.createUser({
          email: u.email.trim().toLowerCase(),
          password: u.password,
          email_confirm: true,
          user_metadata: { nombre: u.nombre.trim() },
        });
        if (memberAuth?.user) {
          await supabaseAdmin.from("perfiles").insert([
            {
              id: memberAuth.user.id,
              empresa_id: empresa.id,
              nombre: u.nombre.trim(),
              email: u.email.trim().toLowerCase(),
              rol_id: u.rol_id || "vendedor",
              activo: true,
            },
          ]);
        }
      }
    }

    // 6. Cajas iniciales
    await supabaseAdmin.from("cuentas_bancarias").insert([
      { empresa_id: empresa.id, nombre: "Caja Principal USD", tipo: "caja", moneda: "USD", saldo_actual: 0 },
      { empresa_id: empresa.id, nombre: "Caja Bolívares / Pago Móvil", tipo: "pago_movil", moneda: "BS", saldo_actual: 0 },
    ]);

    // 7. Marcar solicitud como usada si trae token
    if (token) {
      await supabaseAdmin
        .from("solicitudes_saas")
        .update({ usado: true, estado: "vendido" })
        .eq("token_activacion", token);
    }

    return NextResponse.json({ ok: true, empresaId: empresa.id });
  } catch (err: unknown) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Error interno." },
      { status: 500 }
    );
  }
}
