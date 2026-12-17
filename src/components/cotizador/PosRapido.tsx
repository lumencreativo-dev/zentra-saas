"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import {
  Search,
  Barcode,
  Camera,
  Plus,
  Minus,
  Trash2,
  Printer,
  FileDown,
  CheckCircle2,
  RefreshCw,
  ShoppingBag,
  Calculator,
  X,
  UserCheck,
  UserPlus,
  Lock,
  MonitorCheck,
  PauseCircle,
  PlayCircle,
} from "lucide-react";
import { supabase, isSupabaseConfigured } from "@/lib/supabase/client";
import { isDemoMode, DEMO_PRODUCTOS, DEMO_CLIENTES } from "@/lib/demoData";
import { useEmpresa } from "@/hooks/useEmpresa";
import { useUsuario } from "@/hooks/useUsuario";
import { exportarFacturaFiscalPDF } from "@/components/pdf/FacturaFiscalPDF";
import { normalizarDocumentoFiscal } from "@/lib/formatters";
import BarcodeCameraModal from "./BarcodeCameraModal";

interface ProductoPOS {
  id: string;
  codigo_sku?: string;
  codigo_barras?: string;
  unidad_medida?: string;
  nombre: string;
  precio_venta: number;
  precio_mayor_usd?: number;
  cantidad_mayor?: number;
  stock: number;
  es_combo?: boolean;
  combo_items?: Array<{ producto_id: string; nombre: string; cantidad: number }>;
}

interface CartItem {
  producto: ProductoPOS;
  cantidad: number;
}

export default function PosRapido() {
  const { empresa } = useEmpresa();
  const { usuario } = useUsuario();

  const [productos, setProductos] = useState<ProductoPOS[]>([]);
  const [query, setQuery] = useState("");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [tasaBcv, setTasaBcv] = useState<number>(36.5);
  const [tasaEuro, setTasaEuro] = useState<number>(0);
  const [tipoTasa, setTipoTasa] = useState<"bcv" | "euro" | "custom">("bcv");
  const [tasaCustom, setTasaCustom] = useState<number>(0);
  const [monedaPrincipal, setMonedaPrincipal] = useState<"USD" | "VES">("USD");

  const [recibidoUsd, setRecibidoUsd] = useState<string>("");
  const [recibidoBs, setRecibidoBs] = useState<string>("");
  const [mobileTab, setMobileTab] = useState<"catalogo" | "ticket">("catalogo");

  const [ventasEnEspera, setVentasEnEspera] = useState<Array<{
    id: string;
    etiqueta: string;
    clienteNombre: string;
    clienteRif: string;
    cart: CartItem[];
    fecha: string;
  }>>(() => {
    if (typeof window !== "undefined") {
      try {
        const raw = localStorage.getItem("zentra_pos_espera");
        if (raw) return JSON.parse(raw);
      } catch {}
    }
    return [];
  });
  const [showEsperaModal, setShowEsperaModal] = useState(false);
  const [cajaActiva, setCajaActiva] = useState<string>(() => {
    if (typeof window !== "undefined") return sessionStorage.getItem("zentra_caja_activa") || "";
    return "";
  });
  const [clienteConfirmado, setClienteConfirmado] = useState(false);
  const [prefijoDoc, setPrefijoDoc] = useState<"V" | "E" | "J" | "G" | "C" | "P">("V");
  const [busquedaCedula, setBusquedaCedula] = useState("");
  const [showCamScanner, setShowCamScanner] = useState(false);
  const [buscandoCliente, setBuscandoCliente] = useState(false);
  const [clienteNoEncontrado, setClienteNoEncontrado] = useState(false);
  const [nuevoCliNombre, setNuevoCliNombre] = useState("");
  const [nuevoCliTelefono, setNuevoCliTelefono] = useState("");
  const [nuevoCliDireccion, setNuevoCliDireccion] = useState("");
  const [guardandoCliente, setGuardandoCliente] = useState(false);

  const [clienteNombre, setClienteNombre] = useState("");
  const [clienteRif, setClienteRif] = useState("");
  const [metodoPago, setMetodoPago] = useState("pago_movil");
  const [aplicaIva, setAplicaIva] = useState(true);
  const [aplicaIgtf, setAplicaIgtf] = useState(false);
  const [cuotasCredito, setCuotasCredito] = useState(3);
  const [frecuenciaCredito, setFrecuenciaCredito] = useState<"semanal" | "quincenal" | "mensual">("quincenal");

  const [pinModalItemId, setPinModalItemId] = useState<string | null>(null);
  const [pinInput, setPinInput] = useState("");
  const [pinError, setPinError] = useState("");
  const esCajero = usuario?.rol_id === "cajero";

  const [procesando, setProcesando] = useState(false);
  const [showCorteModal, setShowCorteModal] = useState(false);
  const [arqueoDeclaradoUsd, setArqueoDeclaradoUsd] = useState("");
  const [arqueoDeclaradoBs, setArqueoDeclaradoBs] = useState("");
  const [arqueoCerrado, setArqueoCerrado] = useState(false);
  const [ventasTurno, setVentasTurno] = useState<Array<{ metodoPago: string; totalUsd: number; totalBs: number }>>([]);
  const [ultimaVenta, setUltimaVenta] = useState<{
    numero: string;
    fecha: Date;
    items: CartItem[];
    subtotalUsd: number;
    ivaUsd: number;
    totalUsd: number;
    totalBs: number;
    tasaBcv: number;
    metodoPago: string;
    clienteNombre: string;
    clienteRif: string;
  } | null>(null);

  useEffect(() => {
    const cargar = async () => {
      try {
        const res = await fetch("/api/tasas");
        const data = await res.json();
        const bcv = Number(data?.bcv?.promedio || data?.bcv?.precio || data?.bcv || 0);
        const eur = Number(data?.euro?.promedio || data?.euro?.precio || data?.euro || 0);
        if (bcv > 0) setTasaBcv(bcv);
        if (eur > 0) setTasaEuro(eur);
      } catch {
        // mantener tasa fallback
      }

      if (isDemoMode()) {
        setProductos(DEMO_PRODUCTOS);
        return;
      }

      if (isSupabaseConfigured) {
        const { data: prods } = await supabase
          .from("productos")
          .select("id, codigo_sku, codigo_barras, unidad_medida, nombre, precio_venta, stock, es_combo, combo_items")
          .order("nombre")
          .limit(500);
        if (prods) setProductos(prods);
      }
    };
    cargar();
  }, []);

  const resultados = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return productos.slice(0, 12);
    return productos
      .filter(
        (p) =>
          p.nombre?.toLowerCase().includes(q) ||
          p.codigo_sku?.toLowerCase().includes(q) ||
          p.codigo_barras?.toLowerCase().includes(q)
      )
      .slice(0, 16);
  }, [productos, query]);

  const agregarAlCarrito = useCallback((prod: ProductoPOS) => {
    setCart((prev) => {
      const idx = prev.findIndex((c) => c.producto.id === prod.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = { ...copy[idx], cantidad: copy[idx].cantidad + 1 };
        return copy;
      }
      return [...prev, { producto: prod, cantidad: 1 }];
    });
  }, []);

  const handleCameraDetected = useCallback(
    (code: string) => {
      const q = code.trim().toLowerCase();
      const prod = productos.find(
        (p) =>
          p.codigo_barras?.toLowerCase() === q ||
          p.codigo_sku?.toLowerCase() === q
      );
      if (prod) {
        agregarAlCarrito(prod);
        return { ok: true, label: prod.nombre };
      }
      return { ok: false };
    },
    [productos, agregarAlCarrito]
  );

  // Soporte directo para lector de código de barras (Enter)
  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && query.trim()) {
      e.preventDefault();
      const q = query.trim().toLowerCase();
      const exacto = productos.find(
        (p) => p.codigo_barras?.toLowerCase() === q || p.codigo_sku?.toLowerCase() === q
      );
      if (exacto) {
        agregarAlCarrito(exacto);
        setQuery("");
      } else if (resultados.length === 1) {
        agregarAlCarrito(resultados[0]);
        setQuery("");
      }
    }
  };

  const handleSelectCaja = (caja: string) => {
    setCajaActiva(caja);
    try { sessionStorage.setItem("zentra_caja_activa", caja); } catch {}
  };

  const handleBuscarClientePorCedula = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const rawInput = busquedaCedula.trim();
    if (!rawInput) return;
    const tieneLetra = /^[VEJGCP]/i.test(rawInput);
    const combinado = tieneLetra ? rawInput : `${prefijoDoc}-${rawInput}`;
    const tipoPref = (prefijoDoc === "J" || prefijoDoc === "G" || prefijoDoc === "C") ? "rif" : "auto";
    const docNorm = normalizarDocumentoFiscal(combinado, tipoPref);
    const docCompacto = docNorm.replace(/[^A-Z0-9]/gi, "").toLowerCase();
    if (!docNorm || docCompacto.length < 5) return;
    setBuscandoCliente(true);
    setClienteNoEncontrado(false);

    try {
      if (isDemoMode()) {
        const encontrado = DEMO_CLIENTES.find((c) => {
          const cNorm = normalizarDocumentoFiscal(c.rif_cedula || "", "auto");
          return cNorm.replace(/[^A-Z0-9]/gi, "").toLowerCase() === docCompacto;
        });
        if (encontrado) {
          setClienteNombre(encontrado.empresa || encontrado.contacto);
          setClienteRif(encontrado.rif_cedula || docNorm);
          setClienteConfirmado(true);
        } else {
          setClienteRif(docNorm);
          setClienteNoEncontrado(true);
        }
        return;
      }

      if (isSupabaseConfigured) {
        const { data } = await supabase
          .from("clientes")
          .select("id, empresa, contacto, rif_cedula")
          .or(`rif_cedula.ilike.${docNorm},rif_cedula.ilike.%${rawInput.replace(/[^0-9]/g, "")}%`)
          .limit(1)
          .maybeSingle();
        if (data) {
          setClienteNombre(data.empresa || data.contacto);
          setClienteRif(data.rif_cedula || docNorm);
          setClienteConfirmado(true);
        } else {
          setClienteRif(docNorm);
          setClienteNoEncontrado(true);
        }
      }
    } finally {
      setBuscandoCliente(false);
    }
  };

  const handleCrearClienteRapido = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nuevoCliNombre.trim()) return;
    setGuardandoCliente(true);
    const rifFinal = normalizarDocumentoFiscal(clienteRif || busquedaCedula, "auto");
    try {
      if (!isDemoMode() && isSupabaseConfigured) {
        await supabase.from("clientes").insert([{
          contacto: nuevoCliNombre.trim(),
          empresa: nuevoCliNombre.trim(),
          rif_cedula: rifFinal,
          telefono: nuevoCliTelefono.trim(),
          direccion: nuevoCliDireccion.trim(),
          tipo: "cliente_normal",
          empresa_id: empresa.id || usuario?.empresa_id || null,
        }]);
      }
      setClienteNombre(nuevoCliNombre.trim());
      setClienteRif(rifFinal);
      setClienteNoEncontrado(false);
      setClienteConfirmado(true);
      setNuevoCliNombre("");
      setNuevoCliTelefono("");
      setNuevoCliDireccion("");
    } finally {
      setGuardandoCliente(false);
    }
  };

  const handleMetodoPagoChange = (val: string) => {
    setMetodoPago(val);
    setRecibidoUsd("");
    setRecibidoBs("");
    if (val === "pago_movil" || val === "punto_venta" || val === "transferencia_bs" || val === "credito") {
      setAplicaIva(true);
      setAplicaIgtf(false);
    } else if (val === "efectivo_usd" || val === "mixto") {
      setAplicaIva(val === "mixto");
      setAplicaIgtf(true);
    } else {
      // zelle / binance
      setAplicaIva(false);
      setAplicaIgtf(false);
    }
  };

  const handlePonerEnEspera = () => {
    if (cart.length === 0) return;
    const nueva = {
      id: `esp-${Date.now()}`,
      etiqueta: clienteNombre || "Cliente en espera",
      clienteNombre,
      clienteRif,
      cart,
      fecha: new Date().toLocaleTimeString("es-VE", { hour: "2-digit", minute: "2-digit" }),
    };
    const next = [nueva, ...ventasEnEspera];
    setVentasEnEspera(next);
    try { localStorage.setItem("zentra_pos_espera", JSON.stringify(next)); } catch {}
    setCart([]);
    setClienteConfirmado(false);
    setBusquedaCedula("");
    setRecibidoUsd("");
    setRecibidoBs("");
  };

  const handleRetomarEspera = (id: string) => {
    const target = ventasEnEspera.find((v) => v.id === id);
    if (!target) return;
    setClienteNombre(target.clienteNombre);
    setClienteRif(target.clienteRif);
    setCart(target.cart);
    setClienteConfirmado(true);
    const next = ventasEnEspera.filter((v) => v.id !== id);
    setVentasEnEspera(next);
    try { localStorage.setItem("zentra_pos_espera", JSON.stringify(next)); } catch {}
    setShowEsperaModal(false);
  };

  const cambiarCantidad = (id: string, delta: number, autorizadoSupervisor = false) => {
    const item = cart.find((c) => c.producto.id === id);
    if (item && item.cantidad + delta <= 0 && esCajero && !autorizadoSupervisor) {
      setPinModalItemId(id);
      setPinInput("");
      setPinError("");
      return;
    }
    setCart((prev) =>
      prev
        .map((c) => (c.producto.id === id ? { ...c, cantidad: c.cantidad + delta } : c))
        .filter((c) => c.cantidad > 0)
    );
  };

  const confirmarEliminacionSupervisor = (e: React.FormEvent) => {
    e.preventDefault();
    const pinCorrecto = (empresa as any)?.supervisor_pin || "1234";
    if (pinInput.trim() !== pinCorrecto) {
      setPinError("Clave de supervisor incorrecta.");
      return;
    }
    if (pinModalItemId) {
      const target = cart.find((c) => c.producto.id === pinModalItemId);
      if (target) {
        cambiarCantidad(pinModalItemId, -target.cantidad, true);
      }
    }
    setPinModalItemId(null);
    setPinInput("");
    setPinError("");
  };

  const precioEfectivo = (c: CartItem) => {
    const minMayor = c.producto.cantidad_mayor || 6;
    if (c.producto.precio_mayor_usd && c.producto.precio_mayor_usd > 0 && c.cantidad >= minMayor) {
      return c.producto.precio_mayor_usd;
    }
    return c.producto.precio_venta || 0;
  };

  const tasaActiva =
    tipoTasa === "euro" && tasaEuro > 0
      ? tasaEuro
      : tipoTasa === "custom" && tasaCustom > 0
      ? tasaCustom
      : tasaBcv;

  const subtotalUsd = cart.reduce((acc, c) => acc + c.cantidad * precioEfectivo(c), 0);
  const ivaPct = empresa.iva_porcentaje ?? 16;
  const ivaUsd = aplicaIva ? subtotalUsd * (ivaPct / 100) : 0;
  const numRecUsd = parseFloat(recibidoUsd) || 0;
  const numRecBs = parseFloat(recibidoBs) || 0;
  // En pago mixto, el 3% IGTF aplica solo sobre la fracción pagada en divisas
  const baseIgtfUsd =
    metodoPago === "mixto"
      ? Math.min(subtotalUsd + ivaUsd, numRecUsd)
      : subtotalUsd + ivaUsd;
  const igtfUsd = aplicaIgtf ? baseIgtfUsd * 0.03 : 0;
  const totalUsd = subtotalUsd + ivaUsd + igtfUsd;
  const totalBs = totalUsd * tasaActiva;

  const totalPagadoUsd = numRecUsd + (tasaActiva > 0 ? numRecBs / tasaActiva : 0);
  const vueltoUsd = totalPagadoUsd > totalUsd ? totalPagadoUsd - totalUsd : 0;
  const vueltoBs = vueltoUsd * tasaActiva;

  const handleCobrar = async () => {
    if (cart.length === 0) return;
    setProcesando(true);
    const numero = `POS-${Date.now().toString().slice(-6)}`;
    const fecha = new Date();

    try {
      if (!isDemoMode() && isSupabaseConfigured) {
        const empresaId = empresa.id || usuario?.empresa_id;
        const facturaPayload: Record<string, unknown> = {
          numero,
          cliente_nombre: clienteNombre,
          cliente_rif: clienteRif,
          tipo_venta: "pos_ticket",
          metodo_pago: metodoPago,
          estado: metodoPago === "credito" ? "credito" : "pagada",
          moneda: "USD",
          tasa_bcv: tasaBcv,
          items: cart.map((c) => ({
            producto_id: c.producto.id,
            nombre: c.producto.nombre,
            cantidad: c.cantidad,
            precio_usd: c.producto.precio_venta,
          })),
          subtotal_usd: subtotalUsd,
          iva_usd: ivaUsd,
          total_usd: totalUsd,
          total_bs: totalBs,
          vendedor_id: usuario?.id || null,
        };
        if (empresaId) facturaPayload.empresa_id = empresaId;

        await supabase.from("facturas").insert([facturaPayload]);

        // Descontar stock y registrar en Kardex (incluye componentes de Combos/Kits)
        for (const item of cart) {
          if (item.producto.es_combo && item.producto.combo_items?.length) {
            for (const comp of item.producto.combo_items) {
              const cantDesc = comp.cantidad * item.cantidad;
              const { data: prodComp } = await supabase
                .from("productos")
                .select("stock")
                .eq("id", comp.producto_id)
                .maybeSingle();
              const stockAntC = Number(prodComp?.stock || 0);
              const stockNuevoC = Math.max(0, stockAntC - cantDesc);
              await supabase.from("productos").update({ stock: stockNuevoC }).eq("id", comp.producto_id);
              await supabase.from("kardex_movimientos").insert([{
                producto_id: comp.producto_id,
                tipo: "salida_venta",
                cantidad: cantDesc,
                stock_anterior: stockAntC,
                stock_nuevo: stockNuevoC,
                referencia: numero,
                notas: `Venta Combo ${item.producto.nombre} (${metodoPago})`,
                usuario_id: usuario?.id || null,
                ...(empresaId ? { empresa_id: empresaId } : {}),
              }]);
            }
          } else {
            const stockAnt = Number(item.producto.stock || 0);
            const stockNuevo = Math.max(0, stockAnt - item.cantidad);
            await supabase.from("productos").update({ stock: stockNuevo }).eq("id", item.producto.id);

            const kardexRow: Record<string, unknown> = {
              producto_id: item.producto.id,
              tipo: "salida_venta",
              cantidad: item.cantidad,
              stock_anterior: stockAnt,
              stock_nuevo: stockNuevo,
              referencia: numero,
              notas: `Venta POS (${metodoPago})`,
              usuario_id: usuario?.id || null,
            };
            if (empresaId) kardexRow.empresa_id = empresaId;
            await supabase.from("kardex_movimientos").insert([kardexRow]);
          }
        }
      }

      setUltimaVenta({
        numero,
        fecha,
        items: cart,
        subtotalUsd,
        ivaUsd,
        totalUsd,
        totalBs,
        tasaBcv,
        metodoPago,
        clienteNombre,
        clienteRif,
      });
      setVentasTurno((prev) => [...prev, { metodoPago, totalUsd, totalBs }]);

      // Registrar en historial de cajas / cajeros
      try {
        const logPrev = JSON.parse(localStorage.getItem("zentra_pos_cajas_log") || "[]");
        logPrev.unshift({
          cajero_id: usuario?.id || "demo",
          cajero_nombre: usuario?.nombre || "Cajero",
          caja_nombre: cajaActiva || "Caja 1 - Principal",
          numero_factura: numero,
          metodo_pago: metodoPago,
          total_usd: totalUsd,
          fecha: fecha.toISOString(),
        });
        localStorage.setItem("zentra_pos_cajas_log", JSON.stringify(logPrev.slice(0, 200)));
      } catch {}

      // Si es venta a Crédito, registrar en Cuentas por Cobrar
      if (metodoPago === "credito") {
        try {
          const cxcPrev = JSON.parse(localStorage.getItem("zentra_cxc") || "[]");
          const venc = new Date(fecha);
          venc.setDate(venc.getDate() + (frecuenciaCredito === "semanal" ? 7 * cuotasCredito : frecuenciaCredito === "quincenal" ? 15 * cuotasCredito : 30 * cuotasCredito));
          cxcPrev.unshift({
            id: `cxc-${Date.now()}`,
            cliente: clienteNombre,
            documento: numero,
            concepto: `Venta POS a crédito (${cuotasCredito} cuotas ${frecuenciaCredito})`,
            montoUSD: totalUsd,
            montoAbonadoUSD: 0,
            fechaEmision: fecha.toISOString().slice(0, 10),
            fechaVencimiento: venc.toISOString().slice(0, 10),
            cuotas: cuotasCredito,
            estado: "pendiente",
          });
          localStorage.setItem("zentra_cxc", JSON.stringify(cxcPrev));
        } catch {}
      }

      setCart([]);
    } finally {
      setProcesando(false);
    }
  };

  const imprimirTicket80mm = () => {
    if (!ultimaVenta) return;
    const win = window.open("", "_blank", "width=340,height=600");
    if (!win) return;

    const rowsHtml = ultimaVenta.items
      .map(
        (it) => `
        <tr>
          <td>${it.cantidad}x ${it.producto.nombre}</td>
          <td style="text-align:right">$${(it.cantidad * it.producto.precio_venta).toFixed(2)}</td>
        </tr>`
      )
      .join("");

    win.document.write(`
      <html>
        <head>
          <title>Ticket ${ultimaVenta.numero}</title>
          <style>
            @page { size: 80mm auto; margin: 4mm; }
            body { font-family: monospace; width: 72mm; margin: 0 auto; font-size: 11px; color: #000; }
            .center { text-align: center; }
            .line { border-top: 1px dashed #000; margin: 6px 0; }
            table { width: 100%; border-collapse: collapse; }
            td { padding: 2px 0; vertical-align: top; }
          </style>
        </head>
        <body>
          <div class="center">
            <strong>${(empresa.nombre || "Zentra ERP").toUpperCase()}</strong><br/>
            ${empresa.rif ? `RIF: ${empresa.rif}<br/>` : ""}
            ${empresa.telefono ? `Tel: ${empresa.telefono}<br/>` : ""}
            ${empresa.direccion ? `${empresa.direccion}<br/>` : ""}
          </div>
          <div class="line"></div>
          <div>
            Ticket: <strong>${ultimaVenta.numero}</strong><br/>
            Fecha: ${ultimaVenta.fecha.toLocaleString("es-VE")}<br/>
            Cliente: ${ultimaVenta.clienteNombre} (${ultimaVenta.clienteRif})
          </div>
          <div class="line"></div>
          <table>${rowsHtml}</table>
          <div class="line"></div>
          <table>
            <tr><td>Subtotal:</td><td style="text-align:right">$${ultimaVenta.subtotalUsd.toFixed(2)}</td></tr>
            <tr><td>IVA:</td><td style="text-align:right">$${ultimaVenta.ivaUsd.toFixed(2)}</td></tr>
            <tr><td><strong>TOTAL USD:</strong></td><td style="text-align:right"><strong>$${ultimaVenta.totalUsd.toFixed(2)}</strong></td></tr>
            <tr><td><strong>TOTAL BS (BCV ${ultimaVenta.tasaBcv.toFixed(2)}):</strong></td><td style="text-align:right"><strong>Bs. ${ultimaVenta.totalBs.toFixed(2)}</strong></td></tr>
          </table>
          <div class="line"></div>
          <div class="center">¡Gracias por su compra!</div>
          <script>window.onload = function() { window.print(); }</script>
        </body>
      </html>
    `);
    win.document.close();
  };

  const descargarFacturaPdf = async () => {
    if (!ultimaVenta) return;
    await exportarFacturaFiscalPDF({
      numeroFactura: ultimaVenta.numero,
      numeroControl: `00-${ultimaVenta.numero.replace("POS-", "")}`,
      fecha: ultimaVenta.fecha,
      cliente: {
        empresa: ultimaVenta.clienteNombre,
        rif_cedula: ultimaVenta.clienteRif,
      },
      lineas: ultimaVenta.items.map((it) => ({
        descripcion: it.producto.nombre,
        unidad: it.producto.unidad_medida || "und",
        cantidad: it.cantidad,
        precioUnit: it.producto.precio_venta,
        total: it.cantidad * it.producto.precio_venta,
      })),
      moneda: "USD",
      tasaBcv: ultimaVenta.tasaBcv,
      subtotalUsd: ultimaVenta.subtotalUsd,
      ivaUsd: ultimaVenta.ivaUsd,
      totalUsd: ultimaVenta.totalUsd,
      subtotalBs: ultimaVenta.subtotalUsd * ultimaVenta.tasaBcv,
      ivaBs: ultimaVenta.ivaUsd * ultimaVenta.tasaBcv,
      totalBs: ultimaVenta.totalBs,
      aplicaIgtf: false,
      empresa,
    });
  };

  return (
    <div className="space-y-4">
      {/* Barra superior de Caja & Cajero */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--ts-border)] bg-[var(--ts-surface)] px-4 py-2.5 text-xs">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 font-bold text-cyan-400">
            <MonitorCheck className="w-4 h-4" />
            {cajaActiva || "Sin caja seleccionada"}
          </span>
          <span className="text-[var(--ts-text-muted)]">·</span>
          <span className="text-[var(--ts-text-primary)] font-semibold">
            Cajero: {usuario?.nombre || "Operador"}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 bg-[var(--ts-surface-2)] border border-[var(--ts-border)] rounded-lg px-2 h-8">
            <select
              value={tipoTasa}
              onChange={(e) => setTipoTasa(e.target.value as any)}
              className="bg-transparent text-xs font-bold text-emerald-400 focus:outline-none"
            >
              <option value="bcv">BCV USD: {tasaBcv.toFixed(2)}</option>
              {tasaEuro > 0 && <option value="euro">BCV EUR: {tasaEuro.toFixed(2)}</option>}
              <option value="custom">Tasa Manual</option>
            </select>
            {tipoTasa === "custom" && (
              <input
                type="number"
                step="0.01"
                value={tasaCustom || ""}
                onChange={(e) => setTasaCustom(parseFloat(e.target.value) || 0)}
                placeholder="Bs"
                className="w-16 bg-[var(--ts-surface)] border border-[var(--ts-border)] rounded px-1.5 py-0.5 text-[11px] font-mono"
              />
            )}
          </div>

          <button
            type="button"
            onClick={() => setMonedaPrincipal((m) => (m === "USD" ? "VES" : "USD"))}
            className="h-8 px-2.5 rounded-lg bg-[var(--ts-surface-2)] border border-[var(--ts-border)] text-xs font-bold text-blue-400"
            title="Cambiar moneda principal visible"
          >
            Ver en {monedaPrincipal === "USD" ? "$ USD" : "Bs"}
          </button>

          <button
            type="button"
            onClick={() => setShowEsperaModal(true)}
            className={`h-8 px-2.5 rounded-lg border text-xs font-bold inline-flex items-center gap-1.5 ${
              ventasEnEspera.length > 0
                ? "bg-amber-500/15 border-amber-500/40 text-amber-400"
                : "bg-[var(--ts-surface-2)] border-[var(--ts-border)] text-[var(--ts-text-muted)]"
            }`}
          >
            <PauseCircle className="w-3.5 h-3.5" />
            En espera ({ventasEnEspera.length})
          </button>

          <select
            value={cajaActiva}
            onChange={(e) => handleSelectCaja(e.target.value)}
            className="h-8 px-2.5 rounded-lg bg-[var(--ts-surface-2)] border border-[var(--ts-border)] text-xs font-semibold text-[var(--ts-text-primary)]"
          >
            <option value="">Seleccionar Caja...</option>
            <option value="Caja 1 - Principal">Caja 1 - Principal</option>
            <option value="Caja 2 - Express">Caja 2 - Express</option>
            <option value="Caja 3 - Mayor">Caja 3 - Mayor</option>
          </select>
          {clienteConfirmado && (
            <button
              type="button"
              onClick={() => { setClienteConfirmado(false); setClienteNoEncontrado(false); setBusquedaCedula(""); }}
              className="h-8 px-3 rounded-lg bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/30 text-blue-400 font-bold"
            >
              Cambiar Cliente
            </button>
          )}
        </div>
      </div>

      {/* Paso 0: Selección de Caja obligatoria */}
      {!cajaActiva ? (
        <div className="max-w-lg mx-auto rounded-2xl border border-[var(--ts-border)] bg-[var(--ts-surface)] p-6 space-y-4 text-center">
          <MonitorCheck className="w-10 h-10 text-cyan-400 mx-auto" />
          <div>
            <h2 className="text-base font-extrabold text-[var(--ts-text-primary)]">Apertura de Caja</h2>
            <p className="text-xs text-[var(--ts-text-muted)] mt-1">
              Selecciona la caja desde la cual vas a facturar y registrar cobros en este turno.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2">
            {["Caja 1 - Principal", "Caja 2 - Express", "Caja 3 - Mayor"].map((caja) => (
              <button
                key={caja}
                type="button"
                onClick={() => handleSelectCaja(caja)}
                className="p-3 rounded-xl border border-[var(--ts-border)] bg-[var(--ts-surface-2)] hover:border-cyan-500 text-xs font-bold text-[var(--ts-text-primary)] transition"
              >
                {caja}
              </button>
            ))}
          </div>
        </div>
      ) : !clienteConfirmado ? (
        /* Paso 1: Identificación obligatoria del cliente por Cédula/RIF */
        <div className="max-w-lg mx-auto rounded-2xl border border-[var(--ts-border)] bg-[var(--ts-surface)] p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-blue-500/10 text-blue-400">
              <UserCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-[var(--ts-text-primary)]">Identificación del Cliente</h2>
              <p className="text-xs text-[var(--ts-text-muted)]">
                Ingresa la Cédula o RIF del cliente para iniciar la venta.
              </p>
            </div>
          </div>

          <form onSubmit={handleBuscarClientePorCedula} className="space-y-2.5">
            <div className="flex gap-1.5">
              {(["V", "E", "J", "G", "C", "P"] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPrefijoDoc(p)}
                  className={`flex-1 h-9 rounded-lg text-xs font-extrabold border transition ${
                    prefijoDoc === p
                      ? "bg-blue-600 border-blue-500 text-white shadow-sm"
                      : "bg-[var(--ts-surface-2)] border-[var(--ts-border)] text-[var(--ts-text-muted)] hover:text-[var(--ts-text-primary)]"
                  }`}
                >
                  {p}-
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <div className="relative flex-1 flex items-center">
                <span className="absolute left-3.5 text-sm font-extrabold font-mono text-blue-400">
                  {prefijoDoc}-
                </span>
                <input
                  type="text"
                  inputMode="numeric"
                  required
                  autoFocus
                  value={busquedaCedula}
                  onChange={(e) => setBusquedaCedula(e.target.value)}
                  placeholder={prefijoDoc === "J" || prefijoDoc === "G" ? "401293812 (solo números)" : "26745761 (solo números)"}
                  className="w-full h-11 pl-10 pr-3.5 rounded-xl bg-[var(--ts-surface-2)] border border-[var(--ts-border)] text-sm font-mono focus:outline-none focus:border-blue-500"
                />
              </div>
              <button
                type="submit"
                disabled={buscandoCliente}
                className="px-4 h-11 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold whitespace-nowrap disabled:opacity-50"
              >
                {buscandoCliente ? "Buscando..." : "Buscar"}
              </button>
            </div>
            <p className="text-[11px] text-[var(--ts-text-muted)]">
              Solo selecciona el tipo (Cédula V/E o RIF J/G) y escribe los números sin guiones.
            </p>
          </form>

          {clienteNoEncontrado && (
            <form onSubmit={handleCrearClienteRapido} className="pt-3 border-t border-[var(--ts-border)] space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-amber-400">
                <UserPlus className="w-4 h-4" />
                <span>Cliente no encontrado ({clienteRif}). Regístralo rápido en el CRM:</span>
              </div>
              <input
                type="text"
                required
                value={nuevoCliNombre}
                onChange={(e) => setNuevoCliNombre(e.target.value)}
                placeholder="Nombre completo o Razón Social *"
                className="w-full h-10 px-3 rounded-xl bg-[var(--ts-surface-2)] border border-[var(--ts-border)] text-xs"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  required
                  value={nuevoCliTelefono}
                  onChange={(e) => setNuevoCliTelefono(e.target.value)}
                  placeholder="Teléfono / WhatsApp *"
                  className="h-10 px-3 rounded-xl bg-[var(--ts-surface-2)] border border-[var(--ts-border)] text-xs"
                />
                <input
                  type="text"
                  value={nuevoCliDireccion}
                  onChange={(e) => setNuevoCliDireccion(e.target.value)}
                  placeholder="Dirección (opcional)"
                  className="h-10 px-3 rounded-xl bg-[var(--ts-surface-2)] border border-[var(--ts-border)] text-xs"
                />
              </div>
              <button
                type="submit"
                disabled={guardandoCliente}
                className="w-full h-10 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold"
              >
                {guardandoCliente ? "Registrando..." : "Registrar Cliente y Continuar a Venta"}
              </button>
            </form>
          )}
        </div>
      ) : (
    <div className="space-y-4">
      {/* Selector rápido móvil: Catálogo vs Ticket */}
      <div className="lg:hidden grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[var(--ts-surface)] border border-[var(--ts-border)] text-xs font-bold">
        <button
          type="button"
          onClick={() => setMobileTab("catalogo")}
          className={`h-10 rounded-lg transition ${
            mobileTab === "catalogo" ? "bg-blue-600 text-white" : "text-[var(--ts-text-muted)]"
          }`}
        >
          Catálogo ({resultados.length})
        </button>
        <button
          type="button"
          onClick={() => setMobileTab("ticket")}
          className={`h-10 rounded-lg transition ${
            mobileTab === "ticket" ? "bg-emerald-600 text-white" : "text-[var(--ts-text-muted)]"
          }`}
        >
          Ticket ({cart.length}) · ${totalUsd.toFixed(2)}
        </button>
      </div>

    <div className="grid lg:grid-cols-12 gap-6 pb-20 lg:pb-0">
      {/* Izquierda: Buscador y Catálogo Rápido */}
      <div className={`lg:col-span-7 space-y-4 ${mobileTab === "ticket" ? "hidden lg:block" : "block"}`}>
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[var(--ts-text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={handleSearchKeyDown}
              placeholder="Escanea código de barras o busca por nombre / SKU..."
              autoFocus
              className="w-full h-11 pl-10 pr-10 rounded-xl bg-[var(--ts-surface)] border border-[var(--ts-border)] text-sm text-[var(--ts-text-primary)] focus:outline-none focus:border-blue-500"
            />
            <Barcode className="w-4 h-4 text-blue-500 absolute right-3.5 top-1/2 -translate-y-1/2" />
          </div>
          <button
            type="button"
            onClick={() => setShowCamScanner(true)}
            className="h-11 px-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shadow-sm"
            title="Escanear código de barras con la cámara del teléfono"
          >
            <Camera className="w-4 h-4" />
            <span className="hidden sm:inline">Cámara</span>
          </button>
          <div className="px-3 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs font-bold text-emerald-400 whitespace-nowrap">
            BCV: Bs. {tasaBcv.toFixed(2)}
          </div>
          <button
            type="button"
            onClick={() => setShowCorteModal(true)}
            className="px-3 py-2 rounded-xl bg-[var(--ts-surface)] border border-[var(--ts-border)] hover:border-blue-500 text-xs font-bold text-[var(--ts-text-primary)] inline-flex items-center gap-1.5 whitespace-nowrap"
            title="Resumen de ventas del turno (Corte X)"
          >
            <Calculator className="w-3.5 h-3.5 text-blue-500" />
            Corte X
          </button>
        </div>

        <div className="grid sm:grid-cols-2 gap-3 max-h-[520px] overflow-y-auto pr-1">
          {resultados.length === 0 ? (
            <div className="col-span-full rounded-2xl border border-dashed border-[var(--ts-border)] p-8 text-center text-xs text-[var(--ts-text-muted)]">
              No se encontraron productos. Agrega productos en Inventario para vender desde el POS.
            </div>
          ) : (
            resultados.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => agregarAlCarrito(p)}
                className="text-left rounded-xl border border-[var(--ts-border)] bg-[var(--ts-surface)] hover:border-blue-500/60 p-3.5 transition flex flex-col justify-between gap-2"
              >
                <div>
                  <div className="flex items-center justify-between text-[10px] text-[var(--ts-text-muted)] font-mono">
                    <span>{p.codigo_sku || p.codigo_barras || "SIN SKU"}</span>
                    <span>
                      Stock: {p.stock ?? 0} {p.unidad_medida || "und"}
                    </span>
                  </div>
                  <p className="text-xs font-bold text-[var(--ts-text-primary)] mt-1 line-clamp-2">
                    {p.nombre}
                  </p>
                </div>
                <div className="flex items-center justify-between pt-1">
                  <span className="text-sm font-black text-emerald-400">
                    ${Number(p.precio_venta || 0).toFixed(2)}
                  </span>
                  <span className="text-[11px] text-[var(--ts-text-muted)]">
                    Bs. {((p.precio_venta || 0) * tasaBcv).toFixed(2)}
                  </span>
                </div>
              </button>
            ))
          )}
        </div>
      </div>

      {/* Derecha: Carrito & Cobro */}
      <div className={`lg:col-span-5 space-y-4 ${mobileTab === "catalogo" ? "hidden lg:block" : "block"}`}>
        <div className="rounded-2xl border border-[var(--ts-border)] bg-[var(--ts-surface)] p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-[var(--ts-border)] pb-3">
            <h2 className="text-sm font-bold flex items-center gap-2">
              <ShoppingBag className="w-4 h-4 text-blue-500" />
              Ticket de Venta Rápida
            </h2>
            <div className="flex items-center gap-2">
              {cart.length > 0 && (
                <button
                  type="button"
                  onClick={handlePonerEnEspera}
                  className="px-2 py-1 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-400 text-[11px] font-bold inline-flex items-center gap-1"
                  title="Guardar esta venta en espera y atender a otro cliente"
                >
                  <PauseCircle className="w-3 h-3" /> En espera
                </button>
              )}
              <span className="text-xs text-[var(--ts-text-muted)]">{cart.length} ítems</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              value={clienteNombre}
              onChange={(e) => setClienteNombre(e.target.value)}
              placeholder="Cliente"
              className="h-9 px-2.5 rounded-lg bg-[var(--ts-surface-2)] border border-[var(--ts-border)] text-xs"
            />
            <input
              type="text"
              value={clienteRif}
              onChange={(e) => setClienteRif(e.target.value)}
              onBlur={() => setClienteRif(normalizarDocumentoFiscal(clienteRif, "auto"))}
              placeholder="RIF / Cédula"
              className="h-9 px-2.5 rounded-lg bg-[var(--ts-surface-2)] border border-[var(--ts-border)] text-xs uppercase"
            />
          </div>

          <div className="space-y-2 max-h-56 overflow-y-auto">
            {cart.length === 0 ? (
              <p className="text-xs text-center text-[var(--ts-text-muted)] py-6">
                Haz clic en un producto o escanea su código de barras.
              </p>
            ) : (
              cart.map((c) => (
                <div
                  key={c.producto.id}
                  className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[var(--ts-surface-2)] text-xs"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold truncate">{c.producto.nombre}</p>
                    <p className="text-[11px] text-[var(--ts-text-muted)]">
                      ${(c.producto.precio_venta || 0).toFixed(2)} c/u
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => cambiarCantidad(c.producto.id, -1)}
                      className="w-8 h-8 flex items-center justify-center rounded-lg bg-[var(--ts-surface)] border border-[var(--ts-border)] active:scale-95"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-6 text-center font-bold">{c.cantidad}</span>
                    <button
                      type="button"
                      onClick={() => cambiarCantidad(c.producto.id, 1)}
                      className="w-8 h-8 flex items-center justify-center rounded-lg bg-[var(--ts-surface)] border border-[var(--ts-border)] active:scale-95"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => cambiarCantidad(c.producto.id, -c.cantidad)}
                      className="w-8 h-8 flex items-center justify-center text-red-400 active:scale-95"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[var(--ts-border)]">
            <select
              value={metodoPago}
              onChange={(e) => handleMetodoPagoChange(e.target.value)}
              className="h-9 px-2.5 rounded-lg bg-[var(--ts-surface-2)] border border-[var(--ts-border)] text-xs"
            >
              <option value="pago_movil">Pago Móvil / Bs</option>
              <option value="punto_venta">Punto de Venta (Bs)</option>
              <option value="efectivo_usd">Efectivo USD (+IGTF 3%)</option>
              <option value="mixto">Pago Mixto (USD + Bs)</option>
              <option value="zelle">Zelle</option>
              <option value="binance">Binance Pay</option>
              <option value="credito">Crédito / Cuotas (CxC)</option>
            </select>

            <div className="flex flex-col justify-center gap-1 px-2 text-xs">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={aplicaIva}
                  onChange={(e) => setAplicaIva(e.target.checked)}
                />
                IVA ({ivaPct}%)
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={aplicaIgtf}
                  onChange={(e) => setAplicaIgtf(e.target.checked)}
                />
                IGTF (3% Divisas)
              </label>
            </div>
          </div>

          {metodoPago === "credito" && (
            <div className="rounded-xl bg-blue-500/10 border border-blue-500/25 p-3 space-y-2 text-xs">
              <p className="font-bold text-blue-400">Plan de Cuotas (Crédito)</p>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={cuotasCredito}
                  onChange={(e) => setCuotasCredito(Number(e.target.value))}
                  className="h-8 px-2 rounded-lg bg-[var(--ts-surface)] border border-[var(--ts-border)] text-xs"
                >
                  {[1, 2, 3, 4, 6].map((n) => (
                    <option key={n} value={n}>{n} {n === 1 ? "cuota" : "cuotas"}</option>
                  ))}
                </select>
                <select
                  value={frecuenciaCredito}
                  onChange={(e) => setFrecuenciaCredito(e.target.value as any)}
                  className="h-8 px-2 rounded-lg bg-[var(--ts-surface)] border border-[var(--ts-border)] text-xs"
                >
                  <option value="semanal">Semanal</option>
                  <option value="quincenal">Quincenal</option>
                  <option value="mensual">Mensual</option>
                </select>
              </div>
              <p className="text-[11px] text-blue-300 font-semibold">
                Cuota estimada: ${(totalUsd / cuotasCredito).toFixed(2)} USD ({cuotasCredito}x {frecuenciaCredito})
              </p>
            </div>
          )}

          {/* Calculadora de Pago Mixto & Vuelto */}
          {metodoPago !== "credito" && cart.length > 0 && (
            <div className="rounded-xl border border-[var(--ts-border)] bg-[var(--ts-surface-2)]/60 p-3 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-[var(--ts-text-primary)]">
                  {metodoPago === "mixto" ? "Desglose Pago Mixto (USD + Bs)" : "Monto Recibido & Vuelto"}
                </span>
                {vueltoUsd > 0 && (
                  <span className="font-black text-emerald-400">
                    Vuelto: ${vueltoUsd.toFixed(2)} / Bs. {vueltoBs.toFixed(2)}
                  </span>
                )}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] text-[var(--ts-text-muted)] block mb-0.5">Recibido USD ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={recibidoUsd}
                    onChange={(e) => setRecibidoUsd(e.target.value)}
                    placeholder="0.00"
                    className="w-full h-8 px-2.5 rounded-lg bg-[var(--ts-surface)] border border-[var(--ts-border)] text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-[var(--ts-text-muted)] block mb-0.5">Recibido Bs</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={recibidoBs}
                    onChange={(e) => setRecibidoBs(e.target.value)}
                    placeholder="0.00"
                    className="w-full h-8 px-2.5 rounded-lg bg-[var(--ts-surface)] border border-[var(--ts-border)] text-xs font-mono"
                  />
                </div>
              </div>
              {totalPagadoUsd > 0 && totalPagadoUsd < totalUsd - 0.01 && (
                <p className="text-[11px] font-semibold text-amber-400">
                  Falta por cubrir: ${(totalUsd - totalPagadoUsd).toFixed(2)} USD (Bs. {((totalUsd - totalPagadoUsd) * tasaActiva).toFixed(2)})
                </p>
              )}
            </div>
          )}

          <div className="rounded-xl bg-[var(--ts-surface-2)] p-3.5 space-y-1">
            <div className="flex justify-between text-xs text-[var(--ts-text-muted)]">
              <span>Subtotal {monedaPrincipal === "VES" ? "Bs" : "USD"}</span>
              <span>{monedaPrincipal === "VES" ? `Bs. ${(subtotalUsd * tasaActiva).toFixed(2)}` : `$${subtotalUsd.toFixed(2)}`}</span>
            </div>
            {aplicaIva && (
              <div className="flex justify-between text-xs text-[var(--ts-text-muted)]">
                <span>IVA ({ivaPct}%)</span>
                <span>${ivaUsd.toFixed(2)}</span>
              </div>
            )}
            {aplicaIgtf && (
              <div className="flex justify-between text-xs text-amber-400">
                <span>IGTF (3%)</span>
                <span>${igtfUsd.toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between text-base font-black pt-1">
              <span>Total USD</span>
              <span className="text-emerald-400">${totalUsd.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-xs font-bold text-blue-400">
              <span>Total Bolívares (BCV)</span>
              <span>Bs. {totalBs.toFixed(2)}</span>
            </div>
          </div>

          <button
            type="button"
            disabled={procesando || cart.length === 0}
            onClick={handleCobrar}
            className="w-full h-11 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm flex items-center justify-center gap-2 transition disabled:opacity-50"
          >
            {procesando ? <RefreshCw className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
            {procesando ? "Procesando venta..." : "Cobrar y Emitir Venta"}
          </button>
        </div>

        {/* Acciones post-venta */}
        {ultimaVenta && (
          <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-emerald-400">
                Venta {ultimaVenta.numero} registrada
              </span>
              <span className="text-xs font-black text-white">${ultimaVenta.totalUsd.toFixed(2)}</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={imprimirTicket80mm}
                className="h-9 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center justify-center gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" />
                Ticket 80mm
              </button>
              <button
                type="button"
                onClick={descargarFacturaPdf}
                className="h-9 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold flex items-center justify-center gap-1.5"
              >
                <FileDown className="w-3.5 h-3.5" />
                Factura PDF
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Modal Cierre de Caja (Corte X) */}
      {showCorteModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl border border-[var(--ts-border)] bg-[var(--ts-surface)] p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[var(--ts-border)] pb-3">
              <h3 className="text-sm font-black flex items-center gap-2">
                <Calculator className="w-4 h-4 text-blue-500" />
                Cierre de Caja del Turno (Corte X)
              </h3>
              <button type="button" onClick={() => setShowCorteModal(false)}>
                <X className="w-4 h-4 text-[var(--ts-text-muted)]" />
              </button>
            </div>

            <div className="space-y-2 text-xs">
              {["efectivo_usd", "pago_movil", "punto_venta", "zelle", "binance", "credito"].map((m) => {
                const sub = ventasTurno.filter((v) => v.metodoPago === m);
                const usd = sub.reduce((a, b) => a + b.totalUsd, 0);
                const bs = sub.reduce((a, b) => a + b.totalBs, 0);
                return (
                  <div
                    key={m}
                    className="flex items-center justify-between px-3 py-2 rounded-xl bg-[var(--ts-surface-2)]"
                  >
                    <span className="uppercase font-semibold text-[var(--ts-text-muted)]">
                      {m.replace("_", " ")} ({sub.length})
                    </span>
                    <div className="text-right">
                      <span className="font-bold text-[var(--ts-text-primary)]">${usd.toFixed(2)}</span>
                      <span className="block text-[10px] text-[var(--ts-text-muted)]">Bs. {bs.toFixed(2)}</span>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="border-t border-[var(--ts-border)] pt-3 flex items-center justify-between text-sm font-black">
              <span>Total Turno ({ventasTurno.length} ventas)</span>
              <span className="text-emerald-400">
                ${ventasTurno.reduce((a, b) => a + b.totalUsd, 0).toFixed(2)}
              </span>
            </div>

            {/* Arqueo Ciego (Cierre Z) */}
            <div className="border-t border-[var(--ts-border)] pt-3 space-y-2.5 text-xs">
              <p className="font-bold text-amber-400 uppercase tracking-wider text-[10px]">
                Cierre Z — Arqueo Ciego de Gaveta
              </p>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] text-[var(--ts-text-muted)] block mb-0.5">Efectivo USD contado</label>
                  <input
                    type="number"
                    step="0.01"
                    value={arqueoDeclaradoUsd}
                    onChange={(e) => { setArqueoDeclaradoUsd(e.target.value); setArqueoCerrado(false); }}
                    placeholder="0.00"
                    className="w-full h-8 px-2.5 rounded-lg bg-[var(--ts-surface-2)] border border-[var(--ts-border)] font-mono"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-[var(--ts-text-muted)] block mb-0.5">Bolívares contados</label>
                  <input
                    type="number"
                    step="0.01"
                    value={arqueoDeclaradoBs}
                    onChange={(e) => { setArqueoDeclaradoBs(e.target.value); setArqueoCerrado(false); }}
                    placeholder="0.00"
                    className="w-full h-8 px-2.5 rounded-lg bg-[var(--ts-surface-2)] border border-[var(--ts-border)] font-mono"
                  />
                </div>
              </div>
              <button
                type="button"
                onClick={() => setArqueoCerrado(true)}
                className="w-full h-9 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold"
              >
                Verificar Cuadre (Cierre Z)
              </button>
              {arqueoCerrado && (() => {
                const esperadoUsd = ventasTurno.reduce((a, b) => a + b.totalUsd, 0);
                const declTotalUsd = (parseFloat(arqueoDeclaradoUsd) || 0) + (tasaActiva > 0 ? (parseFloat(arqueoDeclaradoBs) || 0) / tasaActiva : 0);
                const diff = declTotalUsd - esperadoUsd;
                return (
                  <div className={`p-2.5 rounded-xl border font-bold ${Math.abs(diff) < 0.05 ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400" : diff > 0 ? "bg-blue-500/10 border-blue-500/30 text-blue-400" : "bg-rose-500/10 border-rose-500/30 text-rose-400"}`}>
                    Declarado: ${declTotalUsd.toFixed(2)} · Esperado: ${esperadoUsd.toFixed(2)} · Diferencia: {diff >= 0 ? "+" : ""}${diff.toFixed(2)}
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      )}
    </div>

      {/* Sticky Bottom Checkout Bar (Solo Móvil cuando está en Catálogo y hay ítems) */}
      {mobileTab === "catalogo" && cart.length > 0 && (
        <div className="lg:hidden fixed bottom-16 left-0 right-0 z-30 px-3 pb-2 pointer-events-none">
          <div className="pointer-events-auto rounded-2xl bg-[#0f172a]/95 backdrop-blur-md border border-emerald-500/40 p-3 shadow-2xl flex items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold text-slate-300">
                {cart.reduce((s, c) => s + c.cantidad, 0)} ítems en ticket
              </p>
              <p className="text-sm font-black text-emerald-400">
                ${totalUsd.toFixed(2)} <span className="text-[11px] font-semibold text-blue-400">· Bs. {totalBs.toFixed(2)}</span>
              </p>
            </div>
            <button
              type="button"
              onClick={() => setMobileTab("ticket")}
              className="px-4 h-11 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white text-xs font-extrabold shadow-lg"
            >
              Ver Ticket / Cobrar →
            </button>
          </div>
        </div>
      )}
    </div>
      )}

      {/* Modal Clave de Supervisor para Cajero */}
      {pinModalItemId && (
        <div
          className="fixed inset-0 z-[60] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setPinModalItemId(null)}
        >
          <form
            onSubmit={confirmarEliminacionSupervisor}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl border border-[var(--ts-border)] bg-[var(--ts-surface)] p-5 space-y-4 shadow-2xl"
          >
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400">
                <Lock className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-[var(--ts-text-primary)]">Autorización de Supervisor</h3>
                <p className="text-[11px] text-[var(--ts-text-muted)]">
                  Ingresa la clave de supervisor para eliminar este ítem de la venta.
                </p>
              </div>
            </div>
            <input
              type="password"
              autoFocus
              required
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              placeholder="Clave de supervisor (ej: 1234)"
              className="w-full h-10 px-3 rounded-xl bg-[var(--ts-surface-2)] border border-[var(--ts-border)] text-sm text-center font-mono tracking-widest"
            />
            {pinError && <p className="text-xs text-rose-400 font-semibold">{pinError}</p>}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPinModalItemId(null)}
                className="px-3 py-2 rounded-lg text-xs font-semibold text-[var(--ts-text-muted)]"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold"
              >
                Autorizar Eliminación
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Escáner Cámara Móvil */}
      <BarcodeCameraModal
        open={showCamScanner}
        onClose={() => setShowCamScanner(false)}
        onDetected={handleCameraDetected}
      />

      {/* Modal Ventas en Espera */}
      {showEsperaModal && (
        <div
          className="fixed inset-0 z-[65] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowEsperaModal(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-[var(--ts-border)] bg-[var(--ts-surface)] p-5 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[var(--ts-border)] pb-3">
              <h3 className="text-sm font-extrabold text-[var(--ts-text-primary)] flex items-center gap-2">
                <PauseCircle className="w-4 h-4 text-amber-400" />
                Cuentas Abiertas / En Espera ({ventasEnEspera.length})
              </h3>
              <button type="button" onClick={() => setShowEsperaModal(false)}>
                <X className="w-4 h-4 text-[var(--ts-text-muted)]" />
              </button>
            </div>
            {ventasEnEspera.length === 0 ? (
              <p className="text-xs text-center text-[var(--ts-text-muted)] py-6">
                No hay ventas en espera en este momento.
              </p>
            ) : (
              <div className="space-y-2 max-h-72 overflow-y-auto">
                {ventasEnEspera.map((v) => {
                  const tot = v.cart.reduce((s, it) => s + it.cantidad * (it.producto.precio_venta || 0), 0);
                  return (
                    <div
                      key={v.id}
                      className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[var(--ts-surface-2)] border border-[var(--ts-border)]"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[var(--ts-text-primary)] truncate">{v.etiqueta}</p>
                        <p className="text-[11px] text-[var(--ts-text-muted)]">
                          {v.cart.length} ítems · ${tot.toFixed(2)} · {v.fecha}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRetomarEspera(v.id)}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1 shrink-0"
                      >
                        <PlayCircle className="w-3.5 h-3.5" /> Retomar
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
