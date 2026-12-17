import type { Metadata } from "next";
import ZentraNavbar from "@/components/landing-zentra/ZentraNavbar";
import ZentraHero from "@/components/landing-zentra/ZentraHero";
import ZentraModules from "@/components/landing-zentra/ZentraModules";
import ZentraShowcase from "@/components/landing-zentra/ZentraShowcase";
import ZentraPricing from "@/components/landing-zentra/ZentraPricing";
import ZentraFooter from "@/components/landing-zentra/ZentraFooter";

export const metadata: Metadata = {
  title: "Zentra | El centro de operaciones de tu negocio",
  description:
    "ERP SaaS Multi-Tenant para PyMEs: inventario, punto de venta rápido (POS), tasa BCV en vivo, cuentas por cobrar/pagar y reportes con tu propia marca.",
};

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[#090D16] text-slate-50 selection:bg-blue-600 selection:text-white">
      <ZentraNavbar />
      <main>
        <ZentraHero />
        <ZentraModules />
        <ZentraShowcase />
        <ZentraPricing />
      </main>
      <ZentraFooter />
    </div>
  );
}
