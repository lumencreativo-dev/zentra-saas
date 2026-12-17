"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, X, CheckCircle2, AlertCircle } from "lucide-react";

interface BarcodeCameraModalProps {
  open: boolean;
  onClose: () => void;
  onDetected: (code: string) => { ok: boolean; label?: string };
}

export default function BarcodeCameraModal({
  open,
  onClose,
  onDetected,
}: BarcodeCameraModalProps) {
  const scannerRef = useRef<any>(null);
  const lastScanRef = useRef<{ code: string; time: number }>({ code: "", time: 0 });
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  useEffect(() => {
    if (!open) return;
    let active = true;
    setErrorMsg(null);
    setFeedback(null);

    const startScanner = async () => {
      try {
        const { Html5Qrcode } = await import("html5-qrcode");
        if (!active) return;

        const scanner = new Html5Qrcode("zentra-barcode-reader");
        scannerRef.current = scanner;

        await scanner.start(
          { facingMode: "environment" },
          {
            fps: 10,
            qrbox: { width: 260, height: 150 },
          },
          (decodedText: string) => {
            const now = Date.now();
            // Evitar lecturas duplicadas del mismo código en menos de 1.5s
            if (
              lastScanRef.current.code === decodedText &&
              now - lastScanRef.current.time < 1500
            ) {
              return;
            }
            lastScanRef.current = { code: decodedText, time: now };

            const res = onDetected(decodedText);
            if (res.ok) {
              setFeedback({
                ok: true,
                msg: `Agregado: ${res.label || decodedText}`,
              });
            } else {
              setFeedback({
                ok: false,
                msg: `Código no encontrado: ${decodedText}`,
              });
            }
          },
          () => {
            // ignorar frames sin código
          }
        );
      } catch (err: any) {
        if (!active) return;
        setErrorMsg(
          err?.message ||
            "No se pudo acceder a la cámara. Verifica los permisos del navegador o usa HTTPS."
        );
      }
    };

    startScanner();

    return () => {
      active = false;
      if (scannerRef.current) {
        scannerRef.current
          .stop()
          .then(() => scannerRef.current?.clear?.())
          .catch(() => {});
        scannerRef.current = null;
      }
    };
  }, [open, onDetected]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[70] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-[var(--ts-border)] bg-[var(--ts-surface)] p-5 space-y-4 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[var(--ts-border)] pb-3">
          <div className="flex items-center gap-2">
            <Camera className="w-5 h-5 text-blue-500" />
            <div>
              <h3 className="text-sm font-extrabold text-[var(--ts-text-primary)]">
                Escáner de Código de Barras
              </h3>
              <p className="text-[11px] text-[var(--ts-text-muted)]">
                Apunta la cámara al código de barras para agregarlo a la factura
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-[var(--ts-surface-2)] text-[var(--ts-text-muted)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="rounded-xl overflow-hidden bg-black min-h-[240px] flex items-center justify-center relative">
          <div id="zentra-barcode-reader" className="w-full" />
        </div>

        {errorMsg && (
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-400 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {feedback && (
          <div
            className={`p-3 rounded-xl border text-xs font-bold flex items-center gap-2 ${
              feedback.ok
                ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
                : "bg-amber-500/10 border-amber-500/30 text-amber-400"
            }`}
          >
            {feedback.ok ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span className="truncate">{feedback.msg}</span>
          </div>
        )}

        <button
          type="button"
          onClick={onClose}
          className="w-full h-10 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold"
        >
          Listo / Cerrar Cámara
        </button>
      </div>
    </div>
  );
}
