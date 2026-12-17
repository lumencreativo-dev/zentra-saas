"use client";
import { ThemeProvider } from "next-themes";
import { EmpresaProvider } from "@/hooks/useEmpresa";

export default function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange={false}
    >
      <EmpresaProvider>{children}</EmpresaProvider>
    </ThemeProvider>
  );
}
