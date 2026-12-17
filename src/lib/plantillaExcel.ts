import * as XLSX from "xlsx";

export const MARCAS_CATALOGO = [
  "DeWalt", "Bosch", "Stanley", "Truper", "Cemex", "Pavco", "Sherwin",
  "Philips", "Elecon", "Pedrollo", "Polar", "Mavesa", "Kraft", "Genérico", "Otra"
];

export const CATEGORIAS_CATALOGO = [
  "Ferretería y Herramientas",
  "Construcción y Cemento",
  "Electricidad e Iluminación",
  "Plomería y Tuberías",
  "Pinturas y Acabados",
  "Víveres y Abastos",
  "Bebidas y Lácteos",
  "Limpieza y Hogar",
  "Repuestos y Automotriz",
  "Electrónica y Redes",
  "Accesorios y Varios"
];

export function generarWorkbookPlantilla(): XLSX.WorkBook {
  const wb = XLSX.utils.book_new();

  const datosProductos = [
    {
      codigo_sku: "FER-TAL-550",
      codigo_barras: "7591001000011",
      nombre: "Taladro Percutor 1/2 650W Industrial",
      marca: "DeWalt",
      categoria: "Ferretería y Herramientas",
      unidad_medida: "unidad",
      precio_costo: 48.00,
      precio_venta: 72.00,
      stock: 15,
    },
    {
      codigo_sku: "CON-CEM-425",
      codigo_barras: "7591001000028",
      nombre: "Cemento Gris Portland 42.5 Kg",
      marca: "Cemex",
      categoria: "Construcción y Cemento",
      unidad_medida: "unidad",
      precio_costo: 7.20,
      precio_venta: 9.50,
      stock: 120,
    },
    {
      codigo_sku: "ELE-CAB-12",
      codigo_barras: "7591001000035",
      nombre: "Cable Eléctrico THHN #12 AWG Cobre",
      marca: "Elecon",
      categoria: "Electricidad e Iluminación",
      unidad_medida: "metro",
      precio_costo: 0.45,
      precio_venta: 0.75,
      stock: 450,
    },
  ];

  const wsProductos = XLSX.utils.json_to_sheet(datosProductos);
  wsProductos["!cols"] = [
    { wch: 16 }, { wch: 16 }, { wch: 42 }, { wch: 14 },
    { wch: 26 }, { wch: 14 }, { wch: 14 }, { wch: 14 }, { wch: 10 }
  ];
  XLSX.utils.book_append_sheet(wb, wsProductos, "PRODUCTOS");

  const instrucciones = [
    { Campo: "codigo_sku", Regla: "Código interno único del producto (Obligatorio)" },
    { Campo: "codigo_barras", Regla: "Código EAN/UPC opcional para lector POS" },
    { Campo: "nombre", Regla: "Nombre descriptivo del producto (Obligatorio)" },
    { Campo: "marca", Regla: "Marca o fabricante" },
    { Campo: "categoria", Regla: "Categoría comercial (ver hoja MARCAS_Y_CATEGORIAS)" },
    { Campo: "unidad_medida", Regla: "unidad | kg | metro | litro | caja | paquete" },
    { Campo: "precio_costo", Regla: "Costo de compra en USD (numérico)" },
    { Campo: "precio_venta", Regla: "Precio de venta al público en USD (numérico)" },
    { Campo: "stock", Regla: "Cantidad actual disponible en almacén" },
  ];
  const wsInstrucciones = XLSX.utils.json_to_sheet(instrucciones);
  wsInstrucciones["!cols"] = [{ wch: 18 }, { wch: 62 }];
  XLSX.utils.book_append_sheet(wb, wsInstrucciones, "INSTRUCCIONES");

  const maxLen = Math.max(MARCAS_CATALOGO.length, CATEGORIAS_CATALOGO.length);
  const refs = [];
  for (let i = 0; i < maxLen; i++) {
    refs.push({
      Marcas_Sugeridas: MARCAS_CATALOGO[i] || "",
      Categorias_Sugeridas: CATEGORIAS_CATALOGO[i] || "",
    });
  }
  const wsRefs = XLSX.utils.json_to_sheet(refs);
  wsRefs["!cols"] = [{ wch: 24 }, { wch: 32 }];
  XLSX.utils.book_append_sheet(wb, wsRefs, "MARCAS_Y_CATEGORIAS");

  return wb;
}

export function descargarPlantillaExcel() {
  const wb = generarWorkbookPlantilla();
  XLSX.writeFile(wb, "Plantilla_Inventario_Zentra.xlsx");
}

export function descargarPlantillaCSV() {
  const wb = generarWorkbookPlantilla();
  const ws = wb.Sheets["PRODUCTOS"];
  const csv = XLSX.utils.sheet_to_csv(ws);
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "Plantilla_Inventario_Zentra.csv";
  a.click();
  URL.revokeObjectURL(url);
}

export function exportarProductosAExcel(productos: Array<Record<string, unknown>>) {
  const rows = productos.map((p) => ({
    codigo_sku: p.codigo_sku || "",
    codigo_barras: p.codigo_barras || "",
    nombre: p.nombre || "",
    marca: p.marca || "",
    categoria: p.categoria || "",
    unidad_medida: p.unidad_medida || "unidad",
    precio_costo: Number(p.precio_costo || 0),
    precio_venta: Number(p.precio_venta || 0),
    stock: Number(p.stock || 0),
  }));
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "PRODUCTOS");
  XLSX.writeFile(wb, `Inventario_Zentra_${new Date().toISOString().slice(0, 10)}.xlsx`);
}
