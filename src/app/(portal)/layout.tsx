import type { Metadata } from "next";
import { Suspense } from "react";
import NavShell from "@/components/cotizador/NavShell";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: {
    default: "Panel de Control | Zentra ERP",
    template: "%s · Zentra ERP",
  },
  description: "Centro de operaciones SaaS para la gestión comercial, inventario y finanzas de tu negocio.",
  robots: { index: false, follow: false },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/icon.png", type: "image/png" },
    ],
    apple: [{ url: "/apple-icon.png" }],
  },
};

export default function CotizadorLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[var(--ts-bg)]" />}>
      <NavShell>{children}</NavShell>
    </Suspense>
  );
}
