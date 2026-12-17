"use client";

import { useEffect, useRef } from "react";

interface TurnstileWidgetProps {
  onToken: (token: string | null) => void;
}

export default function TurnstileWidget({ onToken }: TurnstileWidgetProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  // Clave oficial de prueba de Cloudflare ("Always passes") cuando aún no se configura la de producción
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || "1x00000000000000000000AA";

  useEffect(() => {
    if (!siteKey || !containerRef.current) return;
    let widgetId: string | null = null;

    const renderWidget = () => {
      const w = window as unknown as {
        turnstile?: {
          render: (el: HTMLElement, opts: Record<string, unknown>) => string;
          remove: (id: string) => void;
        };
      };
      if (w.turnstile && containerRef.current) {
        widgetId = w.turnstile.render(containerRef.current, {
          sitekey: siteKey,
          theme: "dark",
          callback: (tok: string) => onToken(tok),
          "expired-callback": () => onToken(null),
          "error-callback": () => onToken(null),
        });
      }
    };

    const existing = document.querySelector('script[src*="challenges.cloudflare.com/turnstile"]');
    if (existing) {
      renderWidget();
    } else {
      const script = document.createElement("script");
      script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      script.async = true;
      script.defer = true;
      script.onload = renderWidget;
      document.head.appendChild(script);
    }

    return () => {
      const w = window as unknown as { turnstile?: { remove: (id: string) => void } };
      if (widgetId && w.turnstile) {
        try { w.turnstile.remove(widgetId); } catch {}
      }
    };
  }, [siteKey, onToken]);

  return <div ref={containerRef} className="flex justify-center py-1 min-h-[65px]" />;
}
