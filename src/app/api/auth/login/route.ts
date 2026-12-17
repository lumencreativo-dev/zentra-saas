// ─────────────────────────────────────────────────────────────
// app/api/auth/login/route.ts — Autenticación Real con Supabase Auth
// ─────────────────────────────────────────────────────────────
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export async function POST(req: NextRequest) {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (!supabaseUrl || !supabaseKey) {
      return NextResponse.json(
        { ok: false, error: "Supabase no está configurado en las variables de entorno." },
        { status: 503 }
      );
    }

    const supabase = createClient(supabaseUrl, supabaseKey);
    const body = await req.json();
    const { usuario, clave } = body;
    const identificador = (usuario || "").trim().toLowerCase();

    if (!identificador || !clave) {
      return NextResponse.json(
        { ok: false, error: "Ingresa tu correo/usuario y contraseña." },
        { status: 400 }
      );
    }

    // 1. Determinar si es correo o nombre de usuario
    let emailDestino = identificador;

    if (!identificador.includes("@")) {
      const cleanHandle = identificador.replace(/^@/, "");
      const { data: perfil, error: perfilError } = await supabase
        .from("perfiles")
        .select("email")
        .ilike("username", cleanHandle)
        .maybeSingle();

      if (perfilError || !perfil?.email) {
        return NextResponse.json(
          { ok: false, error: "Usuario o correo no encontrado." },
          { status: 401 }
        );
      }

      emailDestino = perfil.email;
    }

    // 2. Autenticar contra Supabase Auth
    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email: emailDestino,
      password: clave,
    });

    if (authError || !authData.user) {
      return NextResponse.json(
        { ok: false, error: "Contraseña incorrecta o usuario no encontrado." },
        { status: 401 }
      );
    }

    // 3. Verificar estado de la empresa (Multi-Tenant Suscripción)
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || supabaseKey;
    const adminClient = createClient(supabaseUrl, serviceKey);

    const { data: perfil } = await adminClient
      .from("perfiles")
      .select("empresa_id, activo, empresas(id, nombre, estado_suscripcion, plan)")
      .eq("id", authData.user.id)
      .maybeSingle();

    if (perfil && perfil.activo === false) {
      return NextResponse.json(
        { ok: false, error: "Tu usuario se encuentra desactivado. Contacta al administrador de tu empresa." },
        { status: 403 }
      );
    }

    const empresaRel = Array.isArray(perfil?.empresas) ? perfil?.empresas[0] : perfil?.empresas;
    if (empresaRel?.estado_suscripcion === "suspendido") {
      return NextResponse.json(
        {
          ok: false,
          error: "La suscripción de esta empresa se encuentra suspendida. Contacta a soporte de Zentra.",
        },
        { status: 403 }
      );
    }

    // 4. Crear cookie de sesión segura para middleware
    const res = NextResponse.json({
      ok: true,
      user: {
        id: authData.user.id,
        email: authData.user.email,
      },
      empresa: empresaRel || null,
    });

    res.cookies.set("ts_session", authData.session?.access_token || "authenticated", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 7,
      path: "/",
    });

    return res;
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Error interno del servidor";
    return NextResponse.json({ ok: false, error: msg }, { status: 500 });
  }
}
