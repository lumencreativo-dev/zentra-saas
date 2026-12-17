import { NextResponse } from "next/server";

export async function POST() {
  if (process.env.NODE_ENV === "production" && process.env.ENABLE_DEMO_LOGIN !== "true") {
    return NextResponse.json(
      { ok: false, error: "Modo demo deshabilitado en producción." },
      { status: 403 }
    );
  }

  const res = NextResponse.json({ ok: true, demo: true });
  res.cookies.set("ts_session", "demo_zentra", {
    httpOnly: true,
    secure: false,
    sameSite: "lax",
    maxAge: 60 * 60 * 24,
    path: "/",
  });
  res.cookies.set("zentra_demo", "1", {
    httpOnly: false,
    secure: false,
    sameSite: "lax",
    maxAge: 60 * 60 * 24,
    path: "/",
  });
  return res;
}
