import Link from "next/link";
import { MessageCircle } from "lucide-react";
import { ZentraLogo } from "@/components/brand/ZentraLogo";

export default function ZentraFooter() {
  const whatsappNumber = process.env.NEXT_PUBLIC_WHATSAPP_VENTAS || "584120000000";
  const whatsappUrl = `https://wa.me/${whatsappNumber.replace(/\D/g, "")}?text=${encodeURIComponent(
    "Hola, quiero información sobre Zentra ERP para mi negocio."
  )}`;

  return (
    <footer className="border-t border-slate-800 bg-slate-950 py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
          <div className="space-y-2.5">
            <ZentraLogo variant="full" theme="light" size="sm" subtitle="ERP SaaS" />
            <p className="text-xs text-slate-400 max-w-sm">
              El centro de operaciones de tu negocio. Plataforma SaaS Multi-Tenant para ferreterías,
              abastos, comercios y distribuidoras en Venezuela y LATAM.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs text-slate-400">
            <a href="#beneficios" className="hover:text-white transition-colors">
              Beneficios
            </a>
            <a href="#modulos" className="hover:text-white transition-colors">
              Módulos
            </a>
            <a href="#precios" className="hover:text-white transition-colors">
              Precios
            </a>
            <Link href="/login" className="hover:text-white transition-colors">
              Iniciar Sesión
            </Link>
            <Link href="/registro" className="hover:text-white transition-colors">
              Crear cuenta
            </Link>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600/15 border border-emerald-500/30 px-3 py-1.5 font-semibold text-emerald-400 hover:bg-emerald-600/25 transition-colors"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              WhatsApp Ventas
            </a>
          </div>
        </div>

        <div className="mt-8 border-t border-slate-900 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-slate-500">
          <p>© {new Date().getFullYear()} Zentra ERP. Todos los derechos reservados.</p>
          <div className="flex items-center gap-4">
            <span>Términos de Servicio</span>
            <span>Política de Privacidad</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
