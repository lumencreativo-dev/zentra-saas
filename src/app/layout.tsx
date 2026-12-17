import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import Providers from "./providers";
import PwaInstallBanner from "@/components/layout/PwaInstallBanner";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#2563EB" },
    { media: "(prefers-color-scheme: dark)", color: "#090D16" },
  ],
  width: "device-width",
  initialScale: 1,
};

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://zentra.app";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Zentra | El centro de operaciones de tu negocio",
    template: "%s | Zentra",
  },
  description:
    "ERP SaaS línea blanca para PyMEs: control de inventario, punto de venta rápido (POS), tasa BCV en vivo, cuentas por cobrar y pagar, y reportes financieros con tu propia marca.",
  keywords: [
    "ERP SaaS",
    "sistema administrativo",
    "punto de venta",
    "POS",
    "inventario PyMEs",
    "tasa BCV",
    "facturación",
    "ferreterías",
    "abastos",
    "distribuidoras",
    "Zentra",
  ],
  openGraph: {
    title: "Zentra | El centro de operaciones de tu negocio",
    description:
      "Control total de inventario, ventas, POS, tasa BCV en vivo y finanzas para PyMEs en un solo lugar.",
    url: SITE_URL,
    siteName: "Zentra",
    type: "website",
    locale: "es_VE",
    images: [
      {
        url: "/og-zentra.png",
        width: 1200,
        height: 630,
        alt: "Zentra — El centro de operaciones de tu negocio",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Zentra | El centro de operaciones de tu negocio",
    description:
      "Control total de inventario, ventas, POS, tasa BCV en vivo y finanzas para PyMEs.",
    images: ["/og-zentra.png"],
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/icon.png", type: "image/png", sizes: "512x512" },
    ],
    apple: [{ url: "/apple-icon.png", sizes: "180x180", type: "image/png" }],
    shortcut: "/favicon.ico",
  },
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    title: "Zentra",
    statusBarStyle: "black-translucent",
  },
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="es"
      className={`${plusJakarta.variable} ${jetbrainsMono.variable} scroll-smooth`}
      suppressHydrationWarning
    >
      <body className="font-sans antialiased" suppressHydrationWarning>
        <Providers>
          {children}
          <PwaInstallBanner />
        </Providers>
      </body>
    </html>
  );
}
