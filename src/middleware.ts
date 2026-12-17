// ─────────────────────────────────────────────────────────────
// middleware.ts — Enrutamiento inteligente y protección de rutas Zentra
// ─────────────────────────────────────────────────────────────
import { NextRequest, NextResponse } from "next/server";

const PROTECTED_PREFIXES = [
  "/dashboard",
  "/nueva",
  "/cotizar",
  "/facturacion",
  "/historial-facturas",
  "/crm",
  "/clientes",
  "/inventario",
  "/servicios",
  "/importar",
  "/proveedores",
  "/kardex",
  "/almacenes",
  "/reportes",
  "/menu",
  "/mi-suscripcion",
  "/novedades",
  "/equipo",
  "/perfil",
  "/finanzas",
];

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const session = req.cookies.get("ts_session");
  const host = (req.headers.get("host") || "").toLowerCase();

  const isApp = host.startsWith("app.") || host.startsWith("app.localhost");
  const isAdminHost = host.startsWith("admin.") || host.startsWith("admin.localhost");

  // Subdominio exclusivo del Dueño SaaS (admin.localhost:8000)
  if (isAdminHost) {
    if (pathname === "/") {
      return NextResponse.rewrite(new URL("/admin", req.url));
    }
    return NextResponse.next();
  }

  // Redirigir URLs heredadas /cotizador/* a la versión limpia
  if (pathname === "/cotizador" || pathname === "/cotizador/dashboard") {
    return NextResponse.redirect(new URL("/dashboard", req.url));
  }
  if (pathname.startsWith("/cotizador/")) {
    const cleanPath = pathname.replace("/cotizador", "");
    return NextResponse.redirect(new URL(cleanPath, req.url));
  }

  // En raíz "/" según subdominio
  if (pathname === "/") {
    if (isApp) {
      if (!session) {
        return NextResponse.redirect(new URL("/login", req.url));
      }
      return NextResponse.redirect(new URL("/dashboard", req.url));
    }
    return NextResponse.next();
  }

  // Si ya tiene sesión y entra a /login
  if (session && pathname === "/login") {
    return NextResponse.redirect(new URL("/dashboard", req.url));
  }

  // Protección de rutas privadas
  const isProtected = PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(prefix + "/")
  );

  if (!session && isProtected) {
    const loginUrl = new URL("/login", req.url);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/",
    "/login",
    "/cotizador/:path*",
    "/cotizador",
    "/dashboard/:path*",
    "/dashboard",
    "/nueva/:path*",
    "/nueva",
    "/facturacion/:path*",
    "/facturacion",
    "/historial-facturas/:path*",
    "/historial-facturas",
    "/crm/:path*",
    "/crm",
    "/clientes/:path*",
    "/clientes",
    "/inventario/:path*",
    "/inventario",
    "/servicios/:path*",
    "/servicios",
    "/importar/:path*",
    "/importar",
    "/proveedores/:path*",
    "/proveedores",
    "/kardex/:path*",
    "/kardex",
    "/menu/:path*",
    "/menu",
    "/novedades/:path*",
    "/novedades",
    "/equipo/:path*",
    "/equipo",
    "/perfil/:path*",
    "/perfil",
    "/finanzas/:path*",
    "/finanzas",
    "/marketing/:path*",
    "/marketing",
  ],
};
