# Checklist de Despliegue SQL — Zentra ERP (Supabase Pro)

Sigue este orden exacto el día que actives tu proyecto nuevo en **Supabase Pro** y lo conectes con **Vercel**.

---

## 1. Variables de Entorno en Vercel y `.env.local`

Configura las siguientes variables antes del despliegue productivo:

```env
NEXT_PUBLIC_SUPABASE_URL=https://TU-PROYECTO.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=tu-anon-key
SUPABASE_SERVICE_ROLE_KEY=tu-service-role-key
NEXT_PUBLIC_APP_URL=https://tu-dominio.com
NEXT_PUBLIC_WHATSAPP_VENTAS=584120000000
RESEND_API_KEY=re_xxxxxxxxx
```

> **Importante:** `SUPABASE_SERVICE_ROLE_KEY` solo se usa en endpoints del servidor (`/api/auth/register`, `/api/team/invite`, `/api/admin/member-reset-password`) para crear empresas, roles iniciales y perfiles durante el onboarding. Nunca la expongas con `NEXT_PUBLIC_`.

---

## 2. Ejecución del Esquema SQL Consolidado

1. Abre tu proyecto en el dashboard de **Supabase**.
2. Ve a **SQL Editor → New Query**.
3. Copia y pega todo el contenido de [`zentra_schema.sql`](./zentra_schema.sql).
4. Haz clic en **Run** (o `Ctrl + Enter`).
5. Verifica que el resultado final indique `Success. No rows returned` sin errores.

### ¿Qué crea este único script en orden?
1. Extensiones `pgcrypto` y `uuid-ossp`.
2. Tabla maestra `empresas` (con `plan`, `estado_suscripcion`, `fecha_corte`, `logo_url`, `color_primario`).
3. Tablas `roles` y `perfiles` (vinculadas a `auth.users` y `empresas`).
4. Tablas operativas con `empresa_id`:
   - `clientes`, `proveedores`
   - `productos` (con `codigo_barras` y `unidad_medida`), `servicios`, `kardex_movimientos`
   - `compras`, `cotizaciones`, `facturas`
   - `cuentas_bancarias`, `movimientos_financieros`, `cuentas_por_cobrar`, `cuentas_por_pagar`
5. Función `public.get_my_empresa_id()` y activación de **Row Level Security (RLS)** en las 15 tablas.
6. Bucket de Storage **`logos-empresas`** (público en lectura, escritura restringida a la carpeta `{empresa_id}/...`).

---

## 3. Verificación de Storage (`logos-empresas`)

1. Ve a **Storage → Buckets** en Supabase.
2. Confirma que existe el bucket `logos-empresas` marcado como **Public**.
3. Entra a **Storage → Policies** y verifica que están activas las 4 políticas:
   - `logos_public_read`
   - `logos_tenant_insert`
   - `logos_tenant_update`
   - `logos_tenant_delete`

---

## 4. Configuración de Supabase Auth

1. Ve a **Authentication → URL Configuration**:
   - **Site URL:** `https://tu-dominio.com` (o `http://localhost:8000` en desarrollo).
   - **Redirect URLs:** agrega `http://localhost:8000/**` y `https://tu-dominio.com/**`.
2. En **Authentication → Providers → Email**:
   - Mantén **Enable Email provider** activo.
   - Si deseas que las PyMEs entren de inmediato tras `/registro` sin esperar confirmación de correo, desactiva temporalmente *Confirm email* (o déjalo activo si ya tienes SMTP/Resend configurado en Supabase).

---

## 5. Prueba de Aislamiento Multi-Tenant (Smoke Test)

1. Registra una empresa A en `/registro` (ej. *Ferretería A*).
2. Crea 1 producto y sube un logo en **Ajustes de Empresa** (`/menu`).
3. Registra una empresa B en `/registro` en otra ventana incógnito.
4. Verifica que la empresa B **no** ve el producto ni los clientes de la empresa A.


---

## 6. Variables de Cloudflare Turnstile (CAPTCHA) y Super Admin

Cuando compres tu dominio en **Cloudflare** y actives **Turnstile** en el panel de Cloudflare, agrega estas variables en Vercel y `.env.local`:

```env
NEXT_PUBLIC_TURNSTILE_SITE_KEY=0x4AAAAAAAxxxxxxxx
TURNSTILE_SECRET_KEY=0x4AAAAAAAxxxxxxxx
NEXT_PUBLIC_SUPERADMIN_EMAIL=tu-correo-admin@tudominio.com
```

---

## 7. Tareas Pendientes al Comprar Supabase Pro (Roadmap de Producción)

1. **Ejecutar `zentra_schema.sql` completo** en el SQL Editor de Supabase (crea todas las tablas base más `stock_por_almacen`, `ordenes_compra`, `retenciones_seniat`, `cupones_saas`, `admin_audit_logs`, `pagos_saas`, `solicitudes_saas`, `soporte_saas`, `comunicados_saas` y las columnas nuevas de `empresas`, `productos` y `facturas`).
2. **Conectar a Supabase los módulos que hoy respaldan en `localStorage`:**
   - Cuentas por Cobrar generadas desde POS (`zentra_cxc` → `cuentas_por_cobrar`)
   - Órdenes de Compra (`zentra_ordenes_compra` → `ordenes_compra`)
   - Retenciones SENIAT (`zentra_retenciones_seniat` → `retenciones_seniat`)
   - Stock por Almacén (`zentra_stock_almacen` → `stock_por_almacen`)
   - Cupones/Partners y Audit Log de `/admin` (`cupones_saas`, `admin_audit_logs`)
   - Configuración extendida de `/menu` (`empresas`: series, correlativos, cajas, sello PNG)
3. **Crear Función RPC Atómica (`emitir_venta_pos`)** en PostgreSQL/Supabase para que registrar factura + descontar stock (incluyendo componentes de combos) + insertar en `kardex_movimientos` ocurra en una sola transacción SQL segura.
4. **Verificar dominio de correo en Resend** (ej. `no-reply@tudominio.com`) para envío real de bienvenidas, invitaciones de equipo y recuperación de contraseña.
5. **Agregar páginas legales** (`/terminos` y `/privacidad`) antes de abrir campañas pagas.
