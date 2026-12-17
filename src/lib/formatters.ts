// ─────────────────────────────────────────────────────────────
// src/lib/formatters.ts — Normalización universal de Teléfonos,
// WhatsApp, Cédulas y RIFs (Venezuela / Internacional)
// ─────────────────────────────────────────────────────────────

/**
 * Normaliza un número telefónico a formato legible estándar.
 * Ejemplos:
 *  - "0412 023 8088"   -> "+58 412-0238088"
 *  - "+58 412 0238088" -> "+58 412-0238088"
 *  - "04120238088"     -> "+58 412-0238088"
 *  - "+34 666 666 666" -> "+34 666666666"
 */
export function normalizarTelefono(input: string, defaultCountry = "58"): string {
  const raw = (input || "").trim();
  if (!raw) return "";

  const hadPlus = raw.startsWith("+");
  let digits = raw.replace(/\D/g, "");
  if (!digits) return raw;

  // Quitar prefijo internacional "00"
  if (digits.startsWith("00") && digits.length > 8) {
    digits = digits.slice(2);
  }

  // Si empieza por "0" local (ej. 04120238088 -> 584120238088)
  if (digits.startsWith("0") && !hadPlus) {
    digits = defaultCountry + digits.slice(1);
  } else if (!hadPlus && digits.length === 10 && /^(412|414|424|416|426|2\d{2})/.test(digits)) {
    // Ej. 4120238088 -> 584120238088
    digits = defaultCountry + digits;
  }

  // Formato bonito para Venezuela (+58 XXX-XXXXXXX)
  if (digits.startsWith("58") && digits.length === 12) {
    return `+58 ${digits.slice(2, 5)}-${digits.slice(5)}`;
  }

  // Otros países (ej. España +34 666666666, USA +1 ...)
  if (digits.startsWith("1") && digits.length === 11) {
    return `+1 ${digits.slice(1, 4)}-${digits.slice(4, 7)}-${digits.slice(7)}`;
  }
  if (digits.length >= 10) {
    const cc = digits.slice(0, 2);
    const rest = digits.slice(2);
    return `+${cc} ${rest}`;
  }

  return digits;
}

/**
 * Devuelve solo dígitos internacionales listos para https://wa.me/<digits>
 * Ejemplos:
 *  - "0412 023 8088"   -> "584120238088"
 *  - "+58 412-0238088" -> "584120238088"
 *  - "+34 666 666 666" -> "34666666666"
 */
export function telefonoParaWhatsApp(input: string, defaultCountry = "58"): string {
  const raw = (input || "").trim();
  if (!raw) return "";

  const hadPlus = raw.startsWith("+");
  let digits = raw.replace(/\D/g, "");
  if (!digits) return "";

  if (digits.startsWith("00") && digits.length > 8) {
    digits = digits.slice(2);
  }

  if (digits.startsWith("0") && !hadPlus) {
    digits = defaultCountry + digits.slice(1);
  } else if (!hadPlus && digits.length === 10 && /^(412|414|424|416|426|2\d{2})/.test(digits)) {
    digits = defaultCountry + digits;
  }

  return digits;
}

/**
 * Normaliza Cédula o RIF venezolano.
 * Ejemplos:
 *  - "26.745.761"   -> "V-26745761"
 *  - "26745761"     -> "V-26745761"
 *  - "v-26.745.761" -> "V-26745761"
 *  - "j409182735"   -> "J-40918273-5"
 *  - "J-40918273-5" -> "J-40918273-5"
 *  - "v267457610"   -> "V-26745761-0" (si es RIF personal de 9 dígitos)
 */
export function normalizarDocumentoFiscal(
  input: string,
  tipoPreferido: "cedula" | "rif" | "auto" = "auto"
): string {
  const raw = (input || "").trim().toUpperCase();
  if (!raw) return "";

  // Extraer letra inicial si existe (V, E, J, G, C, P)
  const matchLetra = raw.match(/^([VEJGCP])/);
  const letra = matchLetra ? matchLetra[1] : null;
  const digits = raw.replace(/[^0-9]/g, "");

  if (!digits) return raw;

  // Caso RIF jurídico/gubernamental/comunal (J, G, C) o 9 dígitos con tipo RIF
  const esJuridico = letra === "J" || letra === "G" || letra === "C";
  if (esJuridico || (!letra && tipoPreferido === "rif" && digits.length >= 9)) {
    const pref = letra || "J";
    if (digits.length === 9) {
      return `${pref}-${digits.slice(0, 8)}-${digits.slice(8)}`;
    }
    return `${pref}-${digits}`;
  }

  // Caso RIF personal (V o E con 9 dígitos)
  if ((letra === "V" || letra === "E") && digits.length === 9) {
    return `${letra}-${digits.slice(0, 8)}-${digits.slice(8)}`;
  }

  // Caso Cédula natural (V, E, P o solo números)
  const prefNatural = letra || (tipoPreferido === "rif" ? "J" : "V");
  return `${prefNatural}-${digits}`;
}
