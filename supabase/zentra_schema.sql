-- ============================================================================
-- ZENTRA ERP SaaS (Línea Blanca Multi-Tenant) — Esquema Consolidado Supabase
-- ============================================================================
-- Ejecutar en Supabase SQL Editor sobre un proyecto nuevo (PostgreSQL 15+).
-- Incluye:
--   1. Extensiones requeridas
--   2. Tabla maestra `empresas` (Multi-Tenant + Suscripciones)
--   3. Todas las tablas del ERP aisladas por `empresa_id`
--   4. Función helper `get_my_empresa_id()` y políticas RLS estrictas
--   5. Bucket de Storage `logos-empresas` con políticas por empresa
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ----------------------------------------------------------------------------
-- 1. TABLA MAESTRA DE EMPRESAS (TENANTS)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.empresas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre text NOT NULL,
  eslogan text NOT NULL DEFAULT '',
  rif text NOT NULL DEFAULT '',
  telefono text NOT NULL DEFAULT '',
  email text NOT NULL DEFAULT '',
  direccion text NOT NULL DEFAULT '',
  logo_url text,
  color_primario text NOT NULL DEFAULT '#2563eb',
  moneda_base text NOT NULL DEFAULT 'USD',
  plan text NOT NULL DEFAULT 'basico' CHECK (plan IN ('basico', 'pyme_pro', 'corporativo')),
  estado_suscripcion text NOT NULL DEFAULT 'trial' CHECK (estado_suscripcion IN ('trial', 'activo', 'suspendido')),
  fecha_corte timestamptz DEFAULT (now() + interval '14 days'),
  iva_porcentaje numeric(5,2) NOT NULL DEFAULT 16.00,
  dias_validez_cotizacion integer NOT NULL DEFAULT 7,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 2. ROLES Y PERFILES DE USUARIO
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.roles (
  id text NOT NULL,
  empresa_id uuid NOT NULL REFERENCES public.empresas(id) ON DELETE CASCADE,
  nombre text NOT NULL,
  descripcion text NOT NULL DEFAULT '',
  color text NOT NULL DEFAULT '#2563eb',
  es_sistema boolean NOT NULL DEFAULT false,
  permisos jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (id, empresa_id)
);

CREATE TABLE IF NOT EXISTS public.perfiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  empresa_id uuid NOT NULL REFERENCES public.empresas(id) ON DELETE CASCADE,
  nombre text NOT NULL,
  email text NOT NULL,
  telefono text DEFAULT '',
  avatar_url text,
  rol_id text NOT NULL DEFAULT 'admin',
  activo boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (rol_id, empresa_id) REFERENCES public.roles(id, empresa_id) ON UPDATE CASCADE
);

-- ----------------------------------------------------------------------------
-- 3. CLIENTES & PROVEEDORES
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.clientes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id uuid NOT NULL REFERENCES public.empresas(id) ON DELETE CASCADE,
  nombre text NOT NULL,
  rif text NOT NULL DEFAULT '',
  telefono text NOT NULL DEFAULT '',
  email text NOT NULL DEFAULT '',
  direccion text NOT NULL DEFAULT '',
  notas text DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.proveedores (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id uuid NOT NULL REFERENCES public.empresas(id) ON DELETE CASCADE,
  nombre text NOT NULL,
  rif text NOT NULL DEFAULT '',
  telefono text NOT NULL DEFAULT '',
  email text NOT NULL DEFAULT '',
  direccion text NOT NULL DEFAULT '',
  categoria text DEFAULT 'General',
  dias_credito integer NOT NULL DEFAULT 0,
  notas text DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 4. CATÁLOGO DE PRODUCTOS, SERVICIOS Y KARDEX
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.productos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id uuid NOT NULL REFERENCES public.empresas(id) ON DELETE CASCADE,
  sku text NOT NULL DEFAULT '',
  codigo_barras text DEFAULT '',
  nombre text NOT NULL,
  descripcion text DEFAULT '',
  categoria text NOT NULL DEFAULT 'General',
  unidad_medida text NOT NULL DEFAULT 'unidad' CHECK (unidad_medida IN ('unidad', 'kg', 'metro', 'litro', 'caja', 'paquete')),
  costo_usd numeric(12,4) NOT NULL DEFAULT 0,
  precio_usd numeric(12,4) NOT NULL DEFAULT 0,
  precio_mayor_usd numeric(12,4) NOT NULL DEFAULT 0,
  cantidad_mayor integer NOT NULL DEFAULT 6,
  stock_actual numeric(12,3) NOT NULL DEFAULT 0,
  stock_minimo numeric(12,3) NOT NULL DEFAULT 5,
  activo boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_productos_empresa_barcode ON public.productos (empresa_id, codigo_barras);
CREATE INDEX IF NOT EXISTS idx_productos_empresa_sku ON public.productos (empresa_id, sku);

CREATE TABLE IF NOT EXISTS public.servicios (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id uuid NOT NULL REFERENCES public.empresas(id) ON DELETE CASCADE,
  nombre text NOT NULL,
  descripcion text DEFAULT '',
  categoria text NOT NULL DEFAULT 'General',
  precio_usd numeric(12,2) NOT NULL DEFAULT 0,
  activo boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.kardex_movimientos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id uuid NOT NULL REFERENCES public.empresas(id) ON DELETE CASCADE,
  producto_id uuid NOT NULL REFERENCES public.productos(id) ON DELETE CASCADE,
  tipo text NOT NULL CHECK (tipo IN ('entrada_compra', 'salida_venta', 'ajuste_positivo', 'ajuste_negativo', 'devolucion')),
  cantidad numeric(12,3) NOT NULL,
  stock_anterior numeric(12,3) NOT NULL DEFAULT 0,
  stock_nuevo numeric(12,3) NOT NULL DEFAULT 0,
  costo_unitario_usd numeric(12,4) NOT NULL DEFAULT 0,
  referencia text DEFAULT '',
  notas text DEFAULT '',
  usuario_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 5. COMPRAS A PROVEEDORES
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.compras (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id uuid NOT NULL REFERENCES public.empresas(id) ON DELETE CASCADE,
  proveedor_id uuid REFERENCES public.proveedores(id) ON DELETE SET NULL,
  numero_factura text NOT NULL,
  fecha_compra date NOT NULL DEFAULT CURRENT_DATE,
  condicion_pago text NOT NULL DEFAULT 'contado' CHECK (condicion_pago IN ('contado', 'credito')),
  fecha_vencimiento date,
  items jsonb NOT NULL DEFAULT '[]'::jsonb,
  subtotal_usd numeric(12,2) NOT NULL DEFAULT 0,
  iva_usd numeric(12,2) NOT NULL DEFAULT 0,
  total_usd numeric(12,2) NOT NULL DEFAULT 0,
  estado text NOT NULL DEFAULT 'recibida' CHECK (estado IN ('recibida', 'anulada')),
  notas text DEFAULT '',
  usuario_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 6. COTIZACIONES & FACTURAS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.cotizaciones (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id uuid NOT NULL REFERENCES public.empresas(id) ON DELETE CASCADE,
  numero text NOT NULL,
  cliente_id uuid REFERENCES public.clientes(id) ON DELETE SET NULL,
  cliente_nombre text NOT NULL DEFAULT '',
  cliente_rif text DEFAULT '',
  cliente_telefono text DEFAULT '',
  estado text NOT NULL DEFAULT 'borrador',
  moneda text NOT NULL DEFAULT 'USD',
  tasa_bcv numeric(12,4) NOT NULL DEFAULT 1,
  items jsonb NOT NULL DEFAULT '[]'::jsonb,
  subtotal_usd numeric(12,2) NOT NULL DEFAULT 0,
  descuento_usd numeric(12,2) NOT NULL DEFAULT 0,
  iva_usd numeric(12,2) NOT NULL DEFAULT 0,
  total_usd numeric(12,2) NOT NULL DEFAULT 0,
  notas text DEFAULT '',
  vendedor_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.facturas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id uuid NOT NULL REFERENCES public.empresas(id) ON DELETE CASCADE,
  numero text NOT NULL,
  numero_control text DEFAULT '',
  cotizacion_id uuid REFERENCES public.cotizaciones(id) ON DELETE SET NULL,
  cliente_id uuid REFERENCES public.clientes(id) ON DELETE SET NULL,
  cliente_nombre text NOT NULL DEFAULT 'Consumidor Final',
  cliente_rif text DEFAULT 'V-00000000-0',
  cliente_telefono text DEFAULT '',
  tipo_venta text NOT NULL DEFAULT 'factura' CHECK (tipo_venta IN ('factura', 'pos_ticket', 'nota_entrega')),
  metodo_pago text NOT NULL DEFAULT 'efectivo_usd',
  estado text NOT NULL DEFAULT 'emitida' CHECK (estado IN ('emitida', 'pagada', 'credito', 'anulada')),
  moneda text NOT NULL DEFAULT 'USD',
  tasa_bcv numeric(12,4) NOT NULL DEFAULT 1,
  items jsonb NOT NULL DEFAULT '[]'::jsonb,
  subtotal_usd numeric(12,2) NOT NULL DEFAULT 0,
  iva_usd numeric(12,2) NOT NULL DEFAULT 0,
  total_usd numeric(12,2) NOT NULL DEFAULT 0,
  total_bs numeric(14,2) NOT NULL DEFAULT 0,
  notas text DEFAULT '',
  vendedor_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 7. FINANZAS, TESORERÍA, CXC Y CXP
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.cuentas_bancarias (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id uuid NOT NULL REFERENCES public.empresas(id) ON DELETE CASCADE,
  nombre text NOT NULL,
  tipo text NOT NULL DEFAULT 'caja' CHECK (tipo IN ('caja', 'banco', 'zelle', 'pago_movil', 'binance', 'otro')),
  moneda text NOT NULL DEFAULT 'USD' CHECK (moneda IN ('USD', 'BS', 'EUR')),
  saldo_actual numeric(14,2) NOT NULL DEFAULT 0,
  datos_cuenta text DEFAULT '',
  activa boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.movimientos_financieros (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id uuid NOT NULL REFERENCES public.empresas(id) ON DELETE CASCADE,
  cuenta_id uuid REFERENCES public.cuentas_bancarias(id) ON DELETE SET NULL,
  tipo text NOT NULL CHECK (tipo IN ('ingreso', 'egreso', 'transferencia')),
  categoria text NOT NULL DEFAULT 'General',
  descripcion text NOT NULL,
  monto numeric(14,2) NOT NULL,
  moneda text NOT NULL DEFAULT 'USD',
  tasa_bcv numeric(12,4) NOT NULL DEFAULT 1,
  monto_usd numeric(14,2) NOT NULL DEFAULT 0,
  referencia text DEFAULT '',
  fecha timestamptz NOT NULL DEFAULT now(),
  usuario_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.cuentas_por_cobrar (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id uuid NOT NULL REFERENCES public.empresas(id) ON DELETE CASCADE,
  cliente_id uuid REFERENCES public.clientes(id) ON DELETE SET NULL,
  cliente_nombre text NOT NULL,
  factura_id uuid REFERENCES public.facturas(id) ON DELETE SET NULL,
  concepto text NOT NULL,
  monto_total_usd numeric(12,2) NOT NULL,
  monto_abonado_usd numeric(12,2) NOT NULL DEFAULT 0,
  fecha_emision date NOT NULL DEFAULT CURRENT_DATE,
  fecha_vencimiento date,
  estado text NOT NULL DEFAULT 'pendiente' CHECK (estado IN ('pendiente', 'parcial', 'pagada', 'vencida')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.cuentas_por_pagar (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id uuid NOT NULL REFERENCES public.empresas(id) ON DELETE CASCADE,
  proveedor_id uuid REFERENCES public.proveedores(id) ON DELETE SET NULL,
  proveedor_nombre text NOT NULL,
  compra_id uuid REFERENCES public.compras(id) ON DELETE SET NULL,
  concepto text NOT NULL,
  monto_total_usd numeric(12,2) NOT NULL,
  monto_abonado_usd numeric(12,2) NOT NULL DEFAULT 0,
  fecha_emision date NOT NULL DEFAULT CURRENT_DATE,
  fecha_vencimiento date,
  estado text NOT NULL DEFAULT 'pendiente' CHECK (estado IN ('pendiente', 'parcial', 'pagada', 'vencida')),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 8. FUNCIÓN HELPER Y ROW LEVEL SECURITY (RLS) MULTI-TENANT
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_my_empresa_id()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT empresa_id FROM public.perfiles WHERE id = auth.uid() LIMIT 1;
$$;

-- Activar RLS en todas las tablas
ALTER TABLE public.empresas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.perfiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clientes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.proveedores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.productos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.servicios ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kardex_movimientos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.compras ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cotizaciones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.facturas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cuentas_bancarias ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.movimientos_financieros ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cuentas_por_cobrar ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cuentas_por_pagar ENABLE ROW LEVEL SECURITY;

-- Políticas para `empresas`
DROP POLICY IF EXISTS "empresas_select_own" ON public.empresas;
CREATE POLICY "empresas_select_own" ON public.empresas
  FOR SELECT TO authenticated
  USING (id = public.get_my_empresa_id());

DROP POLICY IF EXISTS "empresas_update_own" ON public.empresas;
CREATE POLICY "empresas_update_own" ON public.empresas
  FOR UPDATE TO authenticated
  USING (id = public.get_my_empresa_id())
  WITH CHECK (id = public.get_my_empresa_id());

-- Macro-políticas de aislamiento por empresa_id para todas las tablas operativas
DO $$
DECLARE
  t text;
  tablas text[] := ARRAY[
    'roles',
    'perfiles',
    'clientes',
    'proveedores',
    'productos',
    'servicios',
    'kardex_movimientos',
    'compras',
    'cotizaciones',
    'facturas',
    'cuentas_bancarias',
    'movimientos_financieros',
    'cuentas_por_cobrar',
    'cuentas_por_pagar'
  ];
BEGIN
  FOREACH t IN ARRAY tablas LOOP
    EXECUTE format('ALTER TABLE public.%I ALTER COLUMN empresa_id SET DEFAULT public.get_my_empresa_id();', t);
    EXECUTE format('DROP POLICY IF EXISTS "%I_tenant_isolation" ON public.%I;', t, t);
    EXECUTE format(
      'CREATE POLICY "%I_tenant_isolation" ON public.%I FOR ALL TO authenticated USING (empresa_id = public.get_my_empresa_id()) WITH CHECK (empresa_id = public.get_my_empresa_id());',
      t, t
    );
  END LOOP;
END $$;

-- ----------------------------------------------------------------------------
-- 10. EMBUDO SAAS (SOLICITUDES DE ACTIVACIÓN Y SOPORTE ZENTRA)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.solicitudes_saas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre_dueno text NOT NULL,
  nombre_negocio text NOT NULL,
  rif text DEFAULT '',
  telefono text NOT NULL,
  email text NOT NULL,
  rubro text DEFAULT 'Comercio',
  plan text NOT NULL DEFAULT 'pyme_pro' CHECK (plan IN ('basico', 'pyme_pro', 'corporativo')),
  estado text NOT NULL DEFAULT 'pendiente' CHECK (estado IN ('pendiente', 'contactado', 'vendido', 'descartado')),
  token_activacion text UNIQUE,
  usado boolean NOT NULL DEFAULT false,
  notas text DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.soporte_saas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id uuid REFERENCES public.empresas(id) ON DELETE CASCADE,
  asunto text NOT NULL,
  mensaje text NOT NULL,
  estado text NOT NULL DEFAULT 'abierto' CHECK (estado IN ('abierto', 'en_proceso', 'resuelto')),
  respuesta text DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 11. MULTI-ALMACÉN, NOTAS DE CRÉDITO Y GESTIÓN SAAS (PAGOS / COMUNICADOS)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.almacenes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id uuid NOT NULL DEFAULT public.get_my_empresa_id() REFERENCES public.empresas(id) ON DELETE CASCADE,
  nombre text NOT NULL,
  ubicacion text DEFAULT '',
  es_principal boolean NOT NULL DEFAULT false,
  activo boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.traslados_almacen (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id uuid NOT NULL DEFAULT public.get_my_empresa_id() REFERENCES public.empresas(id) ON DELETE CASCADE,
  almacen_origen_id uuid REFERENCES public.almacenes(id) ON DELETE SET NULL,
  almacen_destino_id uuid REFERENCES public.almacenes(id) ON DELETE SET NULL,
  producto_id uuid REFERENCES public.productos(id) ON DELETE CASCADE,
  cantidad numeric(12,3) NOT NULL,
  notas text DEFAULT '',
  usuario_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.notas_credito (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id uuid NOT NULL DEFAULT public.get_my_empresa_id() REFERENCES public.empresas(id) ON DELETE CASCADE,
  factura_id uuid REFERENCES public.facturas(id) ON DELETE SET NULL,
  numero text NOT NULL,
  motivo text NOT NULL,
  items jsonb NOT NULL DEFAULT '[]'::jsonb,
  total_usd numeric(12,2) NOT NULL DEFAULT 0,
  usuario_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.almacenes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.traslados_almacen ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notas_credito ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "almacenes_tenant_isolation" ON public.almacenes;
CREATE POLICY "almacenes_tenant_isolation" ON public.almacenes FOR ALL TO authenticated
  USING (empresa_id = public.get_my_empresa_id()) WITH CHECK (empresa_id = public.get_my_empresa_id());

DROP POLICY IF EXISTS "traslados_almacen_tenant_isolation" ON public.traslados_almacen;
CREATE POLICY "traslados_almacen_tenant_isolation" ON public.traslados_almacen FOR ALL TO authenticated
  USING (empresa_id = public.get_my_empresa_id()) WITH CHECK (empresa_id = public.get_my_empresa_id());

DROP POLICY IF EXISTS "notas_credito_tenant_isolation" ON public.notas_credito;
CREATE POLICY "notas_credito_tenant_isolation" ON public.notas_credito FOR ALL TO authenticated
  USING (empresa_id = public.get_my_empresa_id()) WITH CHECK (empresa_id = public.get_my_empresa_id());

CREATE TABLE IF NOT EXISTS public.pagos_saas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id uuid NOT NULL REFERENCES public.empresas(id) ON DELETE CASCADE,
  monto_usd numeric(10,2) NOT NULL,
  monto_bs numeric(14,2) DEFAULT 0,
  tasa_bcv numeric(12,4) DEFAULT 0,
  recargo_usd numeric(10,2) DEFAULT 0,
  metodo text NOT NULL DEFAULT 'zelle',
  referencia text DEFAULT '',
  comprobante_url text DEFAULT '',
  estado text NOT NULL DEFAULT 'por_verificar' CHECK (estado IN ('por_verificar', 'aprobado', 'rechazado')),
  dias_extendidos integer NOT NULL DEFAULT 30,
  notas text DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.config_saas (
  clave text PRIMARY KEY,
  valor jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.comunicados_saas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  titulo text NOT NULL,
  mensaje text NOT NULL,
  tipo text NOT NULL DEFAULT 'info' CHECK (tipo IN ('info', 'alerta', 'novedad')),
  activo boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 9. STORAGE BUCKET: logos-empresas
-- ----------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public)
VALUES ('logos-empresas', 'logos-empresas', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "logos_public_read" ON storage.objects;
CREATE POLICY "logos_public_read" ON storage.objects
  FOR SELECT TO public
  USING (bucket_id = 'logos-empresas');

DROP POLICY IF EXISTS "logos_tenant_insert" ON storage.objects;
CREATE POLICY "logos_tenant_insert" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'logos-empresas'
    AND (storage.foldername(name))[1] = public.get_my_empresa_id()::text
  );

DROP POLICY IF EXISTS "logos_tenant_update" ON storage.objects;
CREATE POLICY "logos_tenant_update" ON storage.objects
  FOR UPDATE TO authenticated
  USING (
    bucket_id = 'logos-empresas'
    AND (storage.foldername(name))[1] = public.get_my_empresa_id()::text
  );

DROP POLICY IF EXISTS "logos_tenant_delete" ON storage.objects;
CREATE POLICY "logos_tenant_delete" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'logos-empresas'
    AND (storage.foldername(name))[1] = public.get_my_empresa_id()::text
  );


-- ─────────────────────────────────────────────────────────────────
-- Extensiones POS & Inventario (Pagos mixtos, Variantes, Combos, Lotes)
-- ─────────────────────────────────────────────────────────────────
ALTER TABLE public.productos
  ADD COLUMN IF NOT EXISTS variante text,
  ADD COLUMN IF NOT EXISTS lote text,
  ADD COLUMN IF NOT EXISTS fecha_vencimiento date,
  ADD COLUMN IF NOT EXISTS es_combo boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS combo_items jsonb DEFAULT '[]'::jsonb;

ALTER TABLE public.facturas
  ADD COLUMN IF NOT EXISTS pagos_detalle jsonb DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS vuelto_usd numeric(12,2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS vuelto_bs numeric(14,2) DEFAULT 0;


-- ─────────────────────────────────────────────────────────────────
-- Sprints A, B, C, D: Fiscal SENIAT, Multi-Almacén, OC, Super Admin
-- ─────────────────────────────────────────────────────────────────
ALTER TABLE public.empresas
  ADD COLUMN IF NOT EXISTS modulos_activos jsonb DEFAULT '{"pos_rapido":true,"multi_almacen":true,"seniat_reportes":true,"compras_proveedores":true}'::jsonb;

ALTER TABLE public.facturas
  ADD COLUMN IF NOT EXISTS numero_control text,
  ADD COLUMN IF NOT EXISTS igtf_usd numeric(12,2) DEFAULT 0;

CREATE TABLE IF NOT EXISTS public.stock_por_almacen (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id uuid REFERENCES public.empresas(id) ON DELETE CASCADE,
  almacen_id uuid REFERENCES public.almacenes(id) ON DELETE CASCADE,
  producto_id uuid REFERENCES public.productos(id) ON DELETE CASCADE,
  cantidad numeric(12,2) NOT NULL DEFAULT 0,
  updated_at timestamptz DEFAULT now(),
  UNIQUE (almacen_id, producto_id)
);

CREATE TABLE IF NOT EXISTS public.ordenes_compra (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id uuid REFERENCES public.empresas(id) ON DELETE CASCADE,
  numero_oc text NOT NULL,
  proveedor_id uuid REFERENCES public.proveedores(id) ON DELETE SET NULL,
  items jsonb NOT NULL DEFAULT '[]'::jsonb,
  total_usd numeric(12,2) NOT NULL DEFAULT 0,
  estado text NOT NULL DEFAULT 'pendiente',
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.retenciones_seniat (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id uuid REFERENCES public.empresas(id) ON DELETE CASCADE,
  numero_comprobante text NOT NULL,
  fecha date NOT NULL DEFAULT current_date,
  proveedor_nombre text NOT NULL,
  proveedor_rif text NOT NULL,
  numero_factura text NOT NULL,
  numero_control text,
  base_imponible numeric(12,2) NOT NULL DEFAULT 0,
  iva_facturado numeric(12,2) NOT NULL DEFAULT 0,
  pct_ret_iva numeric(5,2) NOT NULL DEFAULT 75,
  iva_retenido numeric(12,2) NOT NULL DEFAULT 0,
  pct_ret_islr numeric(5,2) NOT NULL DEFAULT 0,
  islr_retenido numeric(12,2) NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.cupones_saas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  codigo text UNIQUE NOT NULL,
  descuento_pct numeric(5,2) NOT NULL DEFAULT 0,
  partner text,
  comision_pct numeric(5,2) NOT NULL DEFAULT 0,
  usos integer NOT NULL DEFAULT 0,
  activo boolean NOT NULL DEFAULT true,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.admin_audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  accion text NOT NULL,
  detalle text,
  created_at timestamptz DEFAULT now()
);


-- ─────────────────────────────────────────────────────────────────
-- Configuración Enterprise (/menu): Series, Cajas y Sello Digital
-- ─────────────────────────────────────────────────────────────────
ALTER TABLE public.empresas
  ADD COLUMN IF NOT EXISTS logo_documentos_url text,
  ADD COLUMN IF NOT EXISTS sello_firma_url text,
  ADD COLUMN IF NOT EXISTS tipo_contribuyente text DEFAULT 'ordinario',
  ADD COLUMN IF NOT EXISTS igtf_porcentaje numeric(5,2) DEFAULT 3.00,
  ADD COLUMN IF NOT EXISTS serie_factura text DEFAULT 'FAC-',
  ADD COLUMN IF NOT EXISTS correlativo_factura integer DEFAULT 1,
  ADD COLUMN IF NOT EXISTS serie_control text DEFAULT '00-',
  ADD COLUMN IF NOT EXISTS correlativo_control integer DEFAULT 1,
  ADD COLUMN IF NOT EXISTS serie_cotizacion text DEFAULT 'COT-',
  ADD COLUMN IF NOT EXISTS correlativo_cotizacion integer DEFAULT 1,
  ADD COLUMN IF NOT EXISTS cajas_registradoras jsonb DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS supervisor_pin text DEFAULT '1234',
  ADD COLUMN IF NOT EXISTS descuento_max_pct numeric(5,2) DEFAULT 10.00,
  ADD COLUMN IF NOT EXISTS tasa_preferida text DEFAULT 'bcv',
  ADD COLUMN IF NOT EXISTS formato_ticket text DEFAULT '80mm';
