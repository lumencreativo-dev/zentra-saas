"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, X, ArrowRight } from "lucide-react";
import { ZentraLogo } from "@/components/brand/ZentraLogo";

export default function ZentraNavbar() {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-slate-800/80 bg-slate-950/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center group">
          <ZentraLogo variant="full" theme="light" size="md" subtitle="ERP SaaS" />
        </Link>

        <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-300">
          <a href="#beneficios" className="hover:text-white transition-colors">
            Beneficios
          </a>
          <a href="#modulos" className="hover:text-white transition-colors">
            Módulos
          </a>
          <a href="#precios" className="hover:text-white transition-colors">
            Precios
          </a>
        </nav>

        <div className="hidden md:flex items-center gap-3">
          <Link
            href="/login"
            className="rounded-xl px-4 py-2 text-sm font-semibold text-slate-300 hover:text-white hover:bg-slate-800/70 transition-colors"
          >
            Iniciar Sesión
          </Link>
          <Link
            href="/registro"
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-blue-600/25 hover:bg-blue-500 transition-all"
          >
            Crear cuenta gratis
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setOpen(!open)}
          className="md:hidden rounded-xl p-2 text-slate-300 hover:bg-slate-800 hover:text-white"
          aria-label="Abrir menú"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open && (
        <div className="md:hidden border-t border-slate-800 bg-slate-950 px-4 py-4 space-y-3">
          <a
            href="#beneficios"
            onClick={() => setOpen(false)}
            className="block rounded-lg px-3 py-2 text-sm font-medium text-slate-300 hover:bg-slate-900 hover:text-white"
          >
            Beneficios
          </a>
          <a
            href="#modulos"
            onClick={() => setOpen(false)}
            className="block rounded-lg px-3 py-2 text-sm font-medium text-slate-300 hover:bg-slate-900 hover:text-white"
          >
            Módulos
          </a>
          <a
            href="#precios"
            onClick={() => setOpen(false)}
            className="block rounded-lg px-3 py-2 text-sm font-medium text-slate-300 hover:bg-slate-900 hover:text-white"
          >
            Precios
          </a>
          <div className="pt-2 flex flex-col gap-2 border-t border-slate-800">
            <Link
              href="/login"
              className="w-full rounded-xl border border-slate-700 px-4 py-2.5 text-center text-sm font-semibold text-slate-200"
            >
              Iniciar Sesión
            </Link>
            <Link
              href="/registro"
              className="w-full rounded-xl bg-blue-600 px-4 py-2.5 text-center text-sm font-semibold text-white"
            >
              Crear cuenta gratis
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
