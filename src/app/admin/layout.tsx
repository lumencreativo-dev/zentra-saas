import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Zentra SaaS Admin | Consola de Gestión",
  description: "Panel exclusivo para el dueño de Zentra SaaS: embudo de ventas, empresas clientes y soporte.",
  robots: { index: false, follow: false },
};

export default function AdminSaasLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-slate-950 text-white selection:bg-blue-600 selection:text-white">
      {children}
    </div>
  );
}
