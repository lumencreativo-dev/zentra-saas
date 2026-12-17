// ─────────────────────────────────────────────────────────────
// app/api/auth/register-pyme/route.ts — Alta de Empresa + Dueño
// ─────────────────────────────────────────────────────────────
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { ROLES_PREDETERMINADOS } from "@/lib/permissions";

export async function POST(req: NextRequest) {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (!supabaseUrl || !serviceKey) {
      return NextResponse.json(
        {
          ok: false,
          error: "Supabase aún no está configurado. Revisa tus variables de entorno.",
        },
        { status: 503 }
      );
    }

    const supabaseAdmin = createClient(supabaseUrl, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const body = await req.json();
    const {
      nombreDueno,
      email,
      password,
      nombreNegocio,
      rif,
      telefono,
      plan = "basico",
    } = body;

    if (!email || !password || !nombreNegocio || !nombreDueno) {
      return NextResponse.json(
        { ok: false, error: "Completa todos los campos obligatorios." },
        { status: 400 }
      );
    }

    const cleanEmail = email.trim().toLowerCase();
    const validPlan = ["basico", "pyme_pro", "corporativo"].includes(plan) ? plan : "basico";

    // 1. Crear usuario en Supabase Auth
    let userId: string | null = null;

    if (process.env.SUPABASE_SERVICE_ROLE_KEY) {
      const { data: created, error: createErr } = await supabaseAdmin.auth.admin.createUser({
        email: cleanEmail,
        password,
        email_confirm: true,
        user_metadata: { nombre: nombreDueno.trim() },
      });
      if (createErr || !created.user) {
        return NextResponse.json(
          { ok: false, error: createErr?.message || "No se pudo crear el usuario." },
          { status: 400 }
        );
      }
      userId = created.user.id;
    } else {
      const { data: signedUp, error: signUpErr } = await supabaseAdmin.auth.signUp({
        email: cleanEmail,
        password,
        options: { data: { nombre: nombreDueno.trim() } },
      });
      if (signUpErr || !signedUp.user) {
        return NextResponse.json(
          { ok: false, error: signUpErr?.message || "No se pudo registrar el usuario." },
          { status: 400 }
        );
      }
      userId = signedUp.user.id;
    }

    // 2. Crear la empresa en `empresas` (14 días trial)
    const fechaCorte = new Date();
    fechaCorte.setDate(fechaCorte.getDate() + 14);

    const { data: empresa, error: empError } = await supabaseAdmin
      .from("empresas")
      .insert([
        {
          nombre: nombreNegocio.trim(),
          rif: (rif || "").trim().toUpperCase(),
          telefono: (telefono || "").trim(),
          email: cleanEmail,
          plan: validPlan,
          estado_suscripcion: "trial",
          fecha_corte: fechaCorte.toISOString(),
          color_primario: "#2563eb",
          moneda_base: "USD",
        },
      ])
      .select("*")
      .single();

    if (empError || !empresa) {
      return NextResponse.json(
        { ok: false, error: empError?.message || "Error al crear la empresa." },
        { status: 500 }
      );
    }

    // 3. Crear roles iniciales para la empresa
    const rolesRows = ROLES_PREDETERMINADOS.map((r) => ({
      id: r.id,
      empresa_id: empresa.id,
      nombre: r.nombre,
      descripcion: r.descripcion,
      color: r.color,
      es_sistema: r.es_sistema,
      permisos: r.permisos,
    }));

    await supabaseAdmin.from("roles").insert(rolesRows);

    // 4. Crear perfil del dueño como `admin`
    const { error: perfilErr } = await supabaseAdmin.from("perfiles").insert([
      {
        id: userId,
        empresa_id: empresa.id,
        nombre: nombreDueno.trim(),
        email: cleanEmail,
        telefono: (telefono || "").trim(),
        rol_id: "admin",
        activo: true,
      },
    ]);

    if (perfilErr) {
      return NextResponse.json(
        { ok: false, error: perfilErr.message || "Error al crear el perfil." },
        { status: 500 }
      );
    }

    // 5. Crear cuentas/cajas iniciales por defecto
    await supabaseAdmin.from("cuentas_bancarias").insert([
      {
        empresa_id: empresa.id,
        nombre: "Caja Principal USD",
        tipo: "caja",
        moneda: "USD",
        saldo_actual: 0,
      },
      {
        empresa_id: empresa.id,
        nombre: "Caja Bolívares / Pago Móvil",
        tipo: "pago_movil",
        moneda: "BS",
        saldo_actual: 0,
      },
    ]);

    return NextResponse.json({
      ok: true,
      empresaId: empresa.id,
      email: cleanEmail,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Error interno del servidor.";
    return NextResponse.json({ ok: false, error: msg }, { status: 500 });
  }
}
