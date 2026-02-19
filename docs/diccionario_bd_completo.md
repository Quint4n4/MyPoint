# DICCIONARIO DE BASE DE DATOS - ESPAÑOL/INGLÉS
## Sistema de Inventario y Punto de Venta SaaS

**Versión:** 1.0  
**Fecha:** Febrero 2026

---

## TABLA DE CONTENIDOS

1. [Convención de Nombres](#1-convención-de-nombres)
2. [Diccionario Completo de Tablas y Campos](#2-diccionario-completo)
3. [Cómo se Conectan las Tablas - Explicación Visual](#3-cómo-se-conectan-las-tablas)
4. [Flujos Completos del Sistema](#4-flujos-completos-del-sistema)

---

## 1. CONVENCIÓN DE NOMBRES

### 1.1 Reglas que Usaremos

**Para las Tablas:**
- **Inglés:** Plural, snake_case → `users`, `product_categories`
- **Español:** Plural, snake_case → `usuarios`, `categorias_productos`

**Para los Campos:**
- **Inglés:** snake_case → `first_name`, `created_at`
- **Español:** snake_case → `primer_nombre`, `creado_en`

**Para Llaves Foráneas (FK):**
- Formato: `{tabla}_id` 
- Ejemplo: `tenant_id` (inglés) / `negocio_id` (español)

### 1.2 Campos Estándar en TODAS las Tablas

Estos campos aparecen en casi todas las tablas:

| Inglés | Español | Tipo | Descripción |
|--------|---------|------|-------------|
| `id` | `id` | UUID | Identificador único (Primary Key) |
| `created_at` | `creado_en` | TIMESTAMP | Fecha de creación del registro |
| `updated_at` | `actualizado_en` | TIMESTAMP | Fecha de última modificación |
| `deleted_at` | `eliminado_en` | TIMESTAMP | Fecha de eliminación (soft delete - no se borra físicamente) |

---

## 2. DICCIONARIO COMPLETO

### GRUPO 1: AUTENTICACIÓN Y USUARIOS (6 tablas)

#### Tabla 1: `tenants` / `negocios`

**¿Qué es?** Cada registro representa un negocio cliente (restaurante, farmacia, tienda, etc.)

| Campo (Inglés) | Campo (Español) | Tipo | ¿Qué guarda? |
|----------------|-----------------|------|--------------|
| `id` | `id` | UUID | Identificador único del negocio |
| `name` | `nombre` | VARCHAR(255) | Nombre del negocio (ej: "Farmacia San José") |
| `slug` | `slug` | VARCHAR(100) | Versión URL-amigable (ej: "farmacia-san-jose") |
| `legal_name` | `razon_social` | VARCHAR(255) | Nombre legal/fiscal del negocio |
| `tax_id` | `rfc` | VARCHAR(50) | RFC o número de identificación fiscal |
| `email` | `correo` | VARCHAR(255) | Email principal de contacto |
| `phone` | `telefono` | VARCHAR(20) | Teléfono principal |
| `address` | `direccion` | TEXT | Dirección completa |
| `city` | `ciudad` | VARCHAR(100) | Ciudad |
| `state` | `estado` | VARCHAR(100) | Estado o provincia |
| `country` | `pais` | VARCHAR(2) | Código de país (MX, US, etc.) |
| `postal_code` | `codigo_postal` | VARCHAR(10) | Código postal |
| `logo_url` | `url_logo` | VARCHAR(500) | URL del logo del negocio |
| `primary_color` | `color_primario` | VARCHAR(7) | Color de marca en hexadecimal (#FF5733) |
| `is_active` | `esta_activo` | BOOLEAN | ¿El negocio está activo? (true/false) |
| `onboarding_completed` | `onboarding_completado` | BOOLEAN | ¿Completó la configuración inicial? |
| `subscription_status` | `estado_suscripcion` | VARCHAR(20) | Estado: trial, active, past_due, canceled, suspended |
| `subscription_expires_at` | `suscripcion_expira_en` | TIMESTAMP | Cuándo expira la suscripción |
| `trial_ends_at` | `prueba_termina_en` | TIMESTAMP | Cuándo termina el periodo de prueba |
| `settings` | `configuracion` | JSONB | Configuraciones adicionales en JSON |

**Se conecta con:**
- `users` (un negocio tiene muchos usuarios)
- `branches` (un negocio tiene muchas sucursales)
- `products` (un negocio tiene muchos productos)
- `subscriptions` (un negocio tiene una suscripción)

---

#### Tabla 2: `users` / `usuarios`

**¿Qué es?** Los empleados que trabajan en el negocio (cajeros, gerentes, etc.)

| Campo (Inglés) | Campo (Español) | Tipo | ¿Qué guarda? |
|----------------|-----------------|------|--------------|
| `id` | `id` | UUID | Identificador único del usuario |
| `tenant_id` | `negocio_id` | UUID | ¿A qué negocio pertenece? (FK → tenants) |
| `email` | `correo` | VARCHAR(255) | Email del usuario (para login) |
| `password_hash` | `contrasena_hash` | TEXT | Contraseña encriptada (NUNCA se guarda en texto plano) |
| `first_name` | `primer_nombre` | VARCHAR(100) | Nombre(s) del usuario |
| `last_name` | `apellido` | VARCHAR(100) | Apellido(s) |
| `phone` | `telefono` | VARCHAR(20) | Teléfono de contacto |
| `avatar_url` | `url_avatar` | VARCHAR(500) | URL de la foto de perfil |
| `is_active` | `esta_activo` | BOOLEAN | ¿El usuario está activo? |
| `is_superuser` | `es_superusuario` | BOOLEAN | ¿Es admin de la plataforma SaaS? |
| `email_verified` | `correo_verificado` | BOOLEAN | ¿Verificó su email? |
| `last_login_at` | `ultimo_login_en` | TIMESTAMP | Última vez que inició sesión |
| `failed_login_attempts` | `intentos_login_fallidos` | INTEGER | Contador de intentos fallidos |
| `locked_until` | `bloqueado_hasta` | TIMESTAMP | Hasta cuándo está bloqueada la cuenta |
| `password_changed_at` | `contrasena_cambiada_en` | TIMESTAMP | Última vez que cambió la contraseña |
| `language` | `idioma` | VARCHAR(5) | Idioma preferido (es, en, etc.) |
| `timezone` | `zona_horaria` | VARCHAR(50) | Zona horaria del usuario |
| `preferences` | `preferencias` | JSONB | Preferencias del usuario en JSON |

**Se conecta con:**
- `tenants` (pertenece a un negocio)
- `user_roles` (tiene roles asignados)
- `pos_sessions` (abre sesiones de caja)
- `sales` (crea ventas)

---

#### Tabla 3: `roles` / `roles`

**¿Qué es?** Los roles del sistema (Owner, Manager, Cashier, etc.)

| Campo (Inglés) | Campo (Español) | Tipo | ¿Qué guarda? |
|----------------|-----------------|------|--------------|
| `id` | `id` | UUID | Identificador único |
| `name` | `nombre` | VARCHAR(50) | Nombre interno (owner, manager, cashier) |
| `display_name` | `nombre_mostrar` | VARCHAR(100) | Nombre que ve el usuario ("Dueño", "Cajero") |
| `description` | `descripcion` | TEXT | Descripción del rol |
| `hierarchy_level` | `nivel_jerarquia` | INTEGER | Nivel jerárquico (1=más alto, 10=más bajo) |
| `is_system_role` | `es_rol_sistema` | BOOLEAN | ¿Es un rol del sistema? (no se puede borrar) |

**Roles predefinidos:**
1. `super_admin` - Super Administrador (nivel 1)
2. `owner` - Dueño de Empresa (nivel 3)
3. `general_manager` - Gerente General (nivel 4)
4. `branch_manager` - Gerente de Sucursal (nivel 5)
5. `supervisor` - Supervisor (nivel 6)
6. `cashier` - Cajero (nivel 7)
7. `staff` - Personal (nivel 8)

**Se conecta con:**
- `role_permissions` (un rol tiene muchos permisos)
- `user_roles` (se asigna a usuarios)

---

#### Tabla 4: `permissions` / `permisos`

**¿Qué es?** Los permisos granulares del sistema (crear productos, cancelar ventas, etc.)

| Campo (Inglés) | Campo (Español) | Tipo | ¿Qué guarda? |
|----------------|-----------------|------|--------------|
| `id` | `id` | UUID | Identificador único |
| `name` | `nombre` | VARCHAR(100) | Nombre del permiso (formato: recurso:accion) |
| `category` | `categoria` | VARCHAR(50) | Categoría (products, sales, inventory, etc.) |
| `display_name` | `nombre_mostrar` | VARCHAR(100) | Nombre visible al usuario |
| `description` | `descripcion` | TEXT | Descripción del permiso |
| `risk_level` | `nivel_riesgo` | VARCHAR(20) | Nivel de riesgo: low, medium, high, critical |

**Ejemplos de permisos:**
- `products:create` - Crear productos
- `sales:cancel` - Cancelar ventas
- `inventory:adjust` - Ajustar inventario manualmente
- `users:delete` - Eliminar usuarios

**Se conecta con:**
- `role_permissions` (se asignan a roles)

---

#### Tabla 5: `role_permissions` / `permisos_roles`

**¿Qué es?** Tabla intermedia que conecta roles con permisos (relación muchos a muchos)

| Campo (Inglés) | Campo (Español) | Tipo | ¿Qué guarda? |
|----------------|-----------------|------|--------------|
| `id` | `id` | UUID | Identificador único |
| `role_id` | `rol_id` | UUID | ¿Qué rol? (FK → roles) |
| `permission_id` | `permiso_id` | UUID | ¿Qué permiso? (FK → permissions) |

**Ejemplo:**
```
Rol "Cajero" tiene permisos:
- sales:create (crear ventas)
- products:read (ver productos)
- customers:read (ver clientes)

Rol "Gerente" tiene permisos:
- Todo lo del Cajero +
- sales:cancel (cancelar ventas)
- inventory:adjust (ajustar inventario)
- users:create (crear usuarios)
```

---

#### Tabla 6: `user_roles` / `roles_usuarios`

**¿Qué es?** Asigna roles a usuarios, con alcance por sucursales

| Campo (Inglés) | Campo (Español) | Tipo | ¿Qué guarda? |
|----------------|-----------------|------|--------------|
| `id` | `id` | UUID | Identificador único |
| `user_id` | `usuario_id` | UUID | ¿Qué usuario? (FK → users) |
| `role_id` | `rol_id` | UUID | ¿Qué rol tiene? (FK → roles) |
| `all_branches` | `todas_sucursales` | BOOLEAN | ¿Tiene acceso a todas las sucursales? |
| `branch_ids` | `ids_sucursales` | UUID[] | Array de IDs de sucursales permitidas |
| `valid_from` | `valido_desde` | TIMESTAMP | Desde cuándo es válido |
| `valid_until` | `valido_hasta` | TIMESTAMP | Hasta cuándo es válido |
| `is_active` | `esta_activo` | BOOLEAN | ¿La asignación está activa? |
| `assigned_by` | `asignado_por` | UUID | ¿Quién asignó el rol? (FK → users) |
| `assigned_at` | `asignado_en` | TIMESTAMP | Cuándo se asignó |
| `notes` | `notas` | TEXT | Notas adicionales |

**Ejemplo:**
```
Usuario: María López
- Rol: Gerente de Sucursal
- Sucursales: [Sucursal Centro]
- Puede: Ver y gestionar solo la Sucursal Centro

Usuario: Juan Pérez
- Rol: Dueño
- all_branches: true
- Puede: Ver y gestionar TODAS las sucursales
```

---

### GRUPO 2: ORGANIZACIÓN (2 tablas)

#### Tabla 7: `branches` / `sucursales`

**¿Qué es?** Las ubicaciones físicas del negocio (tiendas, sucursales)

| Campo (Inglés) | Campo (Español) | Tipo | ¿Qué guarda? |
|----------------|-----------------|------|--------------|
| `id` | `id` | UUID | Identificador único |
| `tenant_id` | `negocio_id` | UUID | ¿De qué negocio? (FK → tenants) |
| `name` | `nombre` | VARCHAR(255) | Nombre de la sucursal ("Sucursal Centro") |
| `code` | `codigo` | VARCHAR(50) | Código corto ("SUC-001") |
| `email` | `correo` | VARCHAR(255) | Email de contacto |
| `phone` | `telefono` | VARCHAR(20) | Teléfono |
| `address` | `direccion` | TEXT | Dirección completa |
| `city` | `ciudad` | VARCHAR(100) | Ciudad |
| `state` | `estado` | VARCHAR(100) | Estado |
| `country` | `pais` | VARCHAR(2) | País |
| `postal_code` | `codigo_postal` | VARCHAR(10) | Código postal |
| `latitude` | `latitud` | DECIMAL(10,8) | Coordenada geográfica (para mapas) |
| `longitude` | `longitud` | DECIMAL(11,8) | Coordenada geográfica |
| `timezone` | `zona_horaria` | VARCHAR(50) | Zona horaria |
| `currency` | `moneda` | VARCHAR(3) | Moneda (MXN, USD, etc.) |
| `is_active` | `esta_activa` | BOOLEAN | ¿Sucursal activa? |
| `is_main` | `es_principal` | BOOLEAN | ¿Es la sucursal matriz? |
| `settings` | `configuracion` | JSONB | Configuraciones específicas |

**Se conecta con:**
- `tenants` (pertenece a un negocio)
- `inventory` (cada sucursal tiene su propio inventario)
- `sales` (las ventas se registran por sucursal)
- `pos_sessions` (las cajas están en sucursales)

---

#### Tabla 8: `tenant_configuration` / `configuracion_negocio`

**¿Qué es?** Configuración específica de cada negocio

| Campo (Inglés) | Campo (Español) | Tipo | ¿Qué guarda? |
|----------------|-----------------|------|--------------|
| `id` | `id` | UUID | Identificador único |
| `tenant_id` | `negocio_id` | UUID | ¿De qué negocio? (FK → tenants) |
| `business_type` | `tipo_negocio` | VARCHAR(50) | Tipo: retail, service, food, mixed |
| `business_industry` | `industria_negocio` | VARCHAR(100) | Industria específica |
| `enable_inventory` | `habilitar_inventario` | BOOLEAN | ¿Activar módulo de inventario? |
| `enable_customers` | `habilitar_clientes` | BOOLEAN | ¿Activar módulo de clientes? |
| `enable_appointments` | `habilitar_citas` | BOOLEAN | ¿Activar citas? (salones, talleres) |
| `enable_recipes` | `habilitar_recetas` | BOOLEAN | ¿Activar recetas? (restaurantes) |
| `enable_serial_numbers` | `habilitar_numeros_serie` | BOOLEAN | ¿Rastrear números de serie? |
| `enable_expiry_dates` | `habilitar_fechas_caducidad` | BOOLEAN | ¿Rastrear fechas de caducidad? |
| `enable_batch_tracking` | `habilitar_rastreo_lotes` | BOOLEAN | ¿Rastrear lotes? |
| `default_tax_rate` | `tasa_impuesto_default` | DECIMAL(5,2) | Tasa de impuesto por defecto (16% = 16.00) |
| `tax_included_in_price` | `impuesto_incluido_precio` | BOOLEAN | ¿El precio ya incluye impuesto? |
| `ticket_header` | `encabezado_ticket` | TEXT | Texto en el encabezado del ticket |
| `ticket_footer` | `pie_ticket` | TEXT | Texto en el pie del ticket |
| `currency` | `moneda` | VARCHAR(3) | Moneda principal |
| `low_stock_threshold` | `umbral_stock_bajo` | INTEGER | Alerta cuando stock < este número |
| `enable_negative_inventory` | `permitir_inventario_negativo` | BOOLEAN | ¿Permitir vender sin stock? |

**Ejemplo de uso:**
```
Farmacia:
- enable_expiry_dates: true (productos con caducidad)
- enable_serial_numbers: false

Taller Mecánico:
- enable_appointments: true (agendar servicios)
- enable_inventory: false (no maneja stock)

Restaurante:
- enable_recipes: true (recetas de platillos)
- enable_inventory: true (ingredientes)
```

---

### GRUPO 3: CATÁLOGO DE PRODUCTOS (3 tablas)

#### Tabla 9: `product_categories` / `categorias_productos`

**¿Qué es?** Categorías para organizar productos (pueden ser jerárquicas)

| Campo (Inglés) | Campo (Español) | Tipo | ¿Qué guarda? |
|----------------|-----------------|------|--------------|
| `id` | `id` | UUID | Identificador único |
| `tenant_id` | `negocio_id` | UUID | ¿De qué negocio? (FK → tenants) |
| `parent_id` | `categoria_padre_id` | UUID | ¿Tiene categoría padre? (FK → product_categories) |
| `name` | `nombre` | VARCHAR(255) | Nombre de la categoría |
| `slug` | `slug` | VARCHAR(255) | Slug para URLs |
| `description` | `descripcion` | TEXT | Descripción |
| `display_order` | `orden_visualizacion` | INTEGER | Orden de visualización |
| `icon` | `icono` | VARCHAR(50) | Nombre del icono |
| `color` | `color` | VARCHAR(7) | Color en hexadecimal |
| `image_url` | `url_imagen` | VARCHAR(500) | URL de imagen |
| `is_active` | `esta_activa` | BOOLEAN | ¿Activa? |

**Ejemplo de jerarquía:**
```
Bebidas (parent_id: null)
├── Refrescos (parent_id: Bebidas)
│   ├── Coca Cola
│   └── Pepsi
└── Agua (parent_id: Bebidas)
    ├── Agua natural
    └── Agua mineral
```

---

#### Tabla 10: `products` / `productos`

**¿Qué es?** El catálogo completo de productos y servicios

| Campo (Inglés) | Campo (Español) | Tipo | ¿Qué guarda? |
|----------------|-----------------|------|--------------|
| `id` | `id` | UUID | Identificador único |
| `tenant_id` | `negocio_id` | UUID | ¿De qué negocio? (FK → tenants) |
| `category_id` | `categoria_id` | UUID | ¿De qué categoría? (FK → product_categories) |
| `sku` | `sku` | VARCHAR(50) | Código único del producto (Stock Keeping Unit) |
| `barcode` | `codigo_barras` | VARCHAR(100) | Código de barras |
| `name` | `nombre` | VARCHAR(255) | Nombre del producto |
| `description` | `descripcion` | TEXT | Descripción detallada |
| `product_type` | `tipo_producto` | VARCHAR(20) | Tipo: physical, service, digital |
| `base_price` | `precio_base` | DECIMAL(12,2) | Precio base de venta |
| `cost_price` | `precio_costo` | DECIMAL(12,2) | Precio de costo (cuánto te costó) |
| `compare_at_price` | `precio_comparacion` | DECIMAL(12,2) | Precio antes de descuento |
| `tax_rate` | `tasa_impuesto` | DECIMAL(5,2) | Tasa de impuesto específica |
| `tax_included` | `impuesto_incluido` | BOOLEAN | ¿El precio incluye impuesto? |
| `requires_inventory` | `requiere_inventario` | BOOLEAN | ¿Controlar inventario? |
| `unit_of_measure` | `unidad_medida` | VARCHAR(20) | Unidad: unit, kg, liter, hour, service |
| `min_stock_level` | `nivel_stock_minimo` | INTEGER | Stock mínimo |
| `max_stock_level` | `nivel_stock_maximo` | INTEGER | Stock máximo |
| `reorder_point` | `punto_reorden` | INTEGER | Punto de reorden |
| `is_serialized` | `es_serializado` | BOOLEAN | ¿Rastrear por número de serie? |
| `has_expiry_date` | `tiene_fecha_caducidad` | BOOLEAN | ¿Tiene fecha de caducidad? |
| `track_batches` | `rastrear_lotes` | BOOLEAN | ¿Rastrear por lotes? |
| `has_variants` | `tiene_variantes` | BOOLEAN | ¿Tiene variantes? (tallas, colores) |
| `variant_options` | `opciones_variantes` | JSONB | Opciones en JSON |
| `images` | `imagenes` | JSONB | Array de URLs de imágenes |
| `primary_image_url` | `url_imagen_principal` | VARCHAR(500) | Imagen principal |
| `is_active` | `esta_activo` | BOOLEAN | ¿Producto activo? |
| `is_featured` | `es_destacado` | BOOLEAN | ¿Producto destacado? |
| `custom_fields` | `campos_personalizados` | JSONB | Campos adicionales |

**Ejemplo:**
```
Producto: Coca Cola 600ml
- sku: "COCA-600"
- barcode: "7501055363831"
- product_type: "physical"
- base_price: 15.00
- cost_price: 9.00
- requires_inventory: true
- unit_of_measure: "unit"
- has_expiry_date: true
```

---

#### Tabla 11: `branch_product_prices` / `precios_productos_sucursal`

**¿Qué es?** Precios específicos de productos por sucursal

| Campo (Inglés) | Campo (Español) | Tipo | ¿Qué guarda? |
|----------------|-----------------|------|--------------|
| `id` | `id` | UUID | Identificador único |
| `product_id` | `producto_id` | UUID | ¿Qué producto? (FK → products) |
| `branch_id` | `sucursal_id` | UUID | ¿En qué sucursal? (FK → branches) |
| `price` | `precio` | DECIMAL(12,2) | Precio específico |
| `cost_price` | `precio_costo` | DECIMAL(12,2) | Costo específico |
| `valid_from` | `valido_desde` | TIMESTAMP | Válido desde |
| `valid_until` | `valido_hasta` | TIMESTAMP | Válido hasta |
| `is_active` | `esta_activo` | BOOLEAN | ¿Precio activo? |

**Ejemplo:**
```
Coca Cola 600ml:
- Sucursal Centro: $15.00
- Sucursal Norte: $16.00 (más caro porque está en zona premium)
- Sucursal Sur: $14.00 (promoción)
```

---

### GRUPO 4: INVENTARIO (4 tablas)

#### Tabla 12: `inventory` / `inventario`

**¿Qué es?** El stock actual de cada producto en cada sucursal

| Campo (Inglés) | Campo (Español) | Tipo | ¿Qué guarda? |
|----------------|-----------------|------|--------------|
| `id` | `id` | UUID | Identificador único |
| `tenant_id` | `negocio_id` | UUID | ¿De qué negocio? (FK → tenants) |
| `product_id` | `producto_id` | UUID | ¿Qué producto? (FK → products) |
| `branch_id` | `sucursal_id` | UUID | ¿En qué sucursal? (FK → branches) |
| `quantity` | `cantidad` | DECIMAL(12,3) | Cantidad total en stock |
| `reserved_quantity` | `cantidad_reservada` | DECIMAL(12,3) | Cantidad reservada (ventas pendientes) |
| `available_quantity` | `cantidad_disponible` | DECIMAL(12,3) | Disponible = quantity - reserved (calculado automáticamente) |
| `warehouse_location` | `ubicacion_almacen` | VARCHAR(100) | Ubicación en almacén |
| `bin_location` | `ubicacion_anaquel` | VARCHAR(50) | Anaquel específico |
| `reorder_point` | `punto_reorden` | DECIMAL(12,3) | Punto de reorden |
| `max_quantity` | `cantidad_maxima` | DECIMAL(12,3) | Cantidad máxima |
| `last_restock_date` | `fecha_ultimo_reabastecimiento` | TIMESTAMP | Último reabastecimiento |
| `last_count_date` | `fecha_ultimo_conteo` | TIMESTAMP | Último conteo físico |
| `notes` | `notas` | TEXT | Notas |

**Ejemplo:**
```
Coca Cola 600ml - Sucursal Centro:
- quantity: 50 unidades
- reserved_quantity: 5 (hay 5 en ventas pendientes)
- available_quantity: 45 (50 - 5 = 45 disponibles)
```

---

#### Tabla 13: `inventory_movements` / `movimientos_inventario`

**¿Qué es?** Historial completo de TODOS los movimientos de inventario

| Campo (Inglés) | Campo (Español) | Tipo | ¿Qué guarda? |
|----------------|-----------------|------|--------------|
| `id` | `id` | UUID | Identificador único |
| `tenant_id` | `negocio_id` | UUID | ¿De qué negocio? (FK → tenants) |
| `product_id` | `producto_id` | UUID | ¿Qué producto? (FK → products) |
| `branch_id` | `sucursal_id` | UUID | ¿En qué sucursal? (FK → branches) |
| `movement_type` | `tipo_movimiento` | VARCHAR(20) | Tipo: purchase, sale, adjustment, transfer_out, transfer_in, return, damage, theft, recount |
| `quantity` | `cantidad` | DECIMAL(12,3) | Cantidad del movimiento |
| `quantity_before` | `cantidad_antes` | DECIMAL(12,3) | Cantidad antes |
| `quantity_after` | `cantidad_despues` | DECIMAL(12,3) | Cantidad después |
| `unit_cost` | `costo_unitario` | DECIMAL(12,2) | Costo unitario |
| `total_cost` | `costo_total` | DECIMAL(12,2) | Costo total |
| `reference_type` | `tipo_referencia` | VARCHAR(50) | Tipo de documento origen |
| `reference_id` | `id_referencia` | UUID | ID del documento origen |
| `reason` | `razon` | VARCHAR(255) | Razón del movimiento |
| `notes` | `notas` | TEXT | Notas |
| `batch_number` | `numero_lote` | VARCHAR(50) | Número de lote |
| `expiry_date` | `fecha_caducidad` | DATE | Fecha de caducidad |
| `serial_number` | `numero_serie` | VARCHAR(100) | Número de serie |
| `created_by` | `creado_por` | UUID | ¿Quién lo hizo? (FK → users) |

**Ejemplo de movimientos:**
```
Coca Cola 600ml - Sucursal Centro:

Movimiento 1:
- type: purchase (compra)
- quantity: +100
- before: 0 → after: 100
- reason: "Compra a proveedor"

Movimiento 2:
- type: sale (venta)
- quantity: -5
- before: 100 → after: 95
- reference: venta #001

Movimiento 3:
- type: adjustment (ajuste)
- quantity: -2
- before: 95 → after: 93
- reason: "Productos dañados"
```

---

#### Tabla 14: `transfers` / `transferencias`

**¿Qué es?** Transferencias de productos entre sucursales

| Campo (Inglés) | Campo (Español) | Tipo | ¿Qué guarda? |
|----------------|-----------------|------|--------------|
| `id` | `id` | UUID | Identificador único |
| `tenant_id` | `negocio_id` | UUID | ¿De qué negocio? (FK → tenants) |
| `transfer_number` | `numero_transferencia` | VARCHAR(50) | Número de transferencia |
| `from_branch_id` | `sucursal_origen_id` | UUID | Desde qué sucursal (FK → branches) |
| `to_branch_id` | `sucursal_destino_id` | UUID | Hacia qué sucursal (FK → branches) |
| `status` | `estado` | VARCHAR(20) | Estado: pending, approved, in_transit, completed, cancelled |
| `requested_date` | `fecha_solicitud` | TIMESTAMP | Cuándo se solicitó |
| `approved_date` | `fecha_aprobacion` | TIMESTAMP | Cuándo se aprobó |
| `shipped_date` | `fecha_envio` | TIMESTAMP | Cuándo se envió |
| `received_date` | `fecha_recepcion` | TIMESTAMP | Cuándo se recibió |
| `total_items` | `total_articulos` | INTEGER | Total de artículos |
| `total_cost` | `costo_total` | DECIMAL(12,2) | Costo total |
| `reason` | `razon` | TEXT | Razón de la transferencia |
| `notes` | `notas` | TEXT | Notas |
| `requested_by` | `solicitado_por` | UUID | Quién solicitó (FK → users) |
| `approved_by` | `aprobado_por` | UUID | Quién aprobó (FK → users) |
| `shipped_by` | `enviado_por` | UUID | Quién envió (FK → users) |
| `received_by` | `recibido_por` | UUID | Quién recibió (FK → users) |

**Flujo de estados:**
```
pending → approved → in_transit → completed
   ↓
cancelled (en cualquier momento antes de completed)
```

---

#### Tabla 15: `transfer_items` / `articulos_transferencia`

**¿Qué es?** El detalle de qué productos se transfieren

| Campo (Inglés) | Campo (Español) | Tipo | ¿Qué guarda? |
|----------------|-----------------|------|--------------|
| `id` | `id` | UUID | Identificador único |
| `transfer_id` | `transferencia_id` | UUID | ¿De qué transferencia? (FK → transfers) |
| `product_id` | `producto_id` | UUID | ¿Qué producto? (FK → products) |
| `quantity_requested` | `cantidad_solicitada` | DECIMAL(12,3) | Cantidad solicitada |
| `quantity_shipped` | `cantidad_enviada` | DECIMAL(12,3) | Cantidad enviada |
| `quantity_received` | `cantidad_recibida` | DECIMAL(12,3) | Cantidad recibida |
| `unit_cost` | `costo_unitario` | DECIMAL(12,2) | Costo unitario |
| `total_cost` | `costo_total` | DECIMAL(12,2) | Costo total |
| `batch_number` | `numero_lote` | VARCHAR(50) | Número de lote |
| `expiry_date` | `fecha_caducidad` | DATE | Fecha de caducidad |
| `notes` | `notas` | TEXT | Notas |

**Ejemplo:**
```
Transferencia #T-001
De: Sucursal Centro → A: Sucursal Norte

Artículos:
1. Coca Cola 600ml
   - Solicitado: 20
   - Enviado: 20
   - Recibido: 19 (1 se rompió en camino)

2. Sabritas Original
   - Solicitado: 50
   - Enviado: 50
   - Recibido: 50
```

---

### GRUPO 5: CLIENTES (1 tabla)

#### Tabla 16: `customers` / `clientes`

**¿Qué es?** Los clientes del negocio

| Campo (Inglés) | Campo (Español) | Tipo | ¿Qué guarda? |
|----------------|-----------------|------|--------------|
| `id` | `id` | UUID | Identificador único |
| `tenant_id` | `negocio_id` | UUID | ¿De qué negocio? (FK → tenants) |
| `customer_number` | `numero_cliente` | VARCHAR(50) | Número de cliente |
| `first_name` | `primer_nombre` | VARCHAR(100) | Nombre(s) |
| `last_name` | `apellido` | VARCHAR(100) | Apellido(s) |
| `company_name` | `nombre_empresa` | VARCHAR(255) | Nombre de empresa (si aplica) |
| `email` | `correo` | VARCHAR(255) | Email |
| `phone` | `telefono` | VARCHAR(20) | Teléfono |
| `mobile` | `celular` | VARCHAR(20) | Celular |
| `address` | `direccion` | TEXT | Dirección |
| `city` | `ciudad` | VARCHAR(100) | Ciudad |
| `state` | `estado` | VARCHAR(100) | Estado |
| `country` | `pais` | VARCHAR(2) | País |
| `postal_code` | `codigo_postal` | VARCHAR(10) | Código postal |
| `tax_id` | `rfc` | VARCHAR(50) | RFC |
| `tax_name` | `razon_social` | VARCHAR(255) | Razón social |
| `loyalty_points` | `puntos_lealtad` | INTEGER | Puntos acumulados |
| `loyalty_tier` | `nivel_lealtad` | VARCHAR(20) | Nivel: regular, silver, gold, platinum |
| `is_active` | `esta_activo` | BOOLEAN | ¿Cliente activo? |
| `preferred_payment_method` | `metodo_pago_preferido` | VARCHAR(20) | Método de pago preferido |
| `notes` | `notas` | TEXT | Notas sobre el cliente |
| `total_purchases` | `total_compras` | DECIMAL(12,2) | Total histórico de compras |
| `total_visits` | `total_visitas` | INTEGER | Número de visitas |
| `last_purchase_date` | `fecha_ultima_compra` | TIMESTAMP | Última compra |
| `custom_fields` | `campos_personalizados` | JSONB | Campos adicionales |

**Se conecta con:**
- `sales` (las ventas pueden asociarse a clientes)

---

### GRUPO 6: PUNTO DE VENTA (6 tablas)

#### Tabla 17: `pos_sessions` / `sesiones_caja`

**¿Qué es?** Las sesiones de caja (turnos de los cajeros)

| Campo (Inglés) | Campo (Español) | Tipo | ¿Qué guarda? |
|----------------|-----------------|------|--------------|
| `id` | `id` | UUID | Identificador único |
| `tenant_id` | `negocio_id` | UUID | ¿De qué negocio? (FK → tenants) |
| `branch_id` | `sucursal_id` | UUID | ¿En qué sucursal? (FK → branches) |
| `user_id` | `usuario_id` | UUID | ¿Qué cajero? (FK → users) |
| `session_number` | `numero_sesion` | VARCHAR(50) | Número de sesión |
| `status` | `estado` | VARCHAR(20) | Estado: open, suspended, closed |
| `opening_cash` | `efectivo_inicial` | DECIMAL(12,2) | Efectivo al abrir |
| `expected_cash` | `efectivo_esperado` | DECIMAL(12,2) | Efectivo esperado al cierre |
| `actual_cash` | `efectivo_real` | DECIMAL(12,2) | Efectivo real contado |
| `cash_difference` | `diferencia_efectivo` | DECIMAL(12,2) | Diferencia (real - esperado) |
| `total_sales` | `total_ventas` | DECIMAL(12,2) | Total de ventas |
| `total_refunds` | `total_devoluciones` | DECIMAL(12,2) | Total de devoluciones |
| `total_cash_in` | `total_entradas_efectivo` | DECIMAL(12,2) | Total de entradas |
| `total_cash_out` | `total_salidas_efectivo` | DECIMAL(12,2) | Total de salidas |
| `number_of_transactions` | `numero_transacciones` | INTEGER | Número de transacciones |
| `opened_at` | `abierto_en` | TIMESTAMP | Cuándo se abrió |
| `closed_at` | `cerrado_en` | TIMESTAMP | Cuándo se cerró |
| `closed_by` | `cerrado_por` | UUID | Quién cerró (FK → users) |
| `closing_notes` | `notas_cierre` | TEXT | Notas del cierre |

**Flujo de una sesión:**
```
1. Cajero abre sesión:
   - opening_cash: $500.00
   - status: open

2. Durante el turno:
   - Registra ventas
   - Registra retiros/depósitos
   - total_sales se va acumulando

3. Cierra sesión:
   - Cuenta efectivo real: $1,250.00
   - expected_cash: $1,200.00
   - cash_difference: +$50.00 (sobrante)
   - status: closed
```

---

#### Tabla 18: `cash_movements` / `movimientos_efectivo`

**¿Qué es?** Retiros y depósitos de efectivo durante una sesión

| Campo (Inglés) | Campo (Español) | Tipo | ¿Qué guarda? |
|----------------|-----------------|------|--------------|
| `id` | `id` | UUID | Identificador único |
| `pos_session_id` | `sesion_caja_id` | UUID | ¿De qué sesión? (FK → pos_sessions) |
| `movement_type` | `tipo_movimiento` | VARCHAR(20) | Tipo: cash_in (entrada), cash_out (salida) |
| `amount` | `monto` | DECIMAL(12,2) | Monto del movimiento |
| `reason` | `razon` | VARCHAR(255) | Razón |
| `notes` | `notas` | TEXT | Notas |
| `authorized_by` | `autorizado_por` | UUID | Quién autorizó (FK → users) |
| `created_by` | `creado_por` | UUID | Quién lo registró (FK → users) |

**Ejemplos:**
```
cash_out: Retiro de $500 para depósito en banco
cash_in: Entrada de $200 por cambio de billetes grandes
```

---

#### Tabla 19: `sales` / `ventas`

**¿Qué es?** El registro de cada venta realizada

| Campo (Inglés) | Campo (Español) | Tipo | ¿Qué guarda? |
|----------------|-----------------|------|--------------|
| `id` | `id` | UUID | Identificador único |
| `tenant_id` | `negocio_id` | UUID | ¿De qué negocio? (FK → tenants) |
| `branch_id` | `sucursal_id` | UUID | ¿En qué sucursal? (FK → branches) |
| `pos_session_id` | `sesion_caja_id` | UUID | ¿En qué sesión? (FK → pos_sessions) |
| `customer_id` | `cliente_id` | UUID | ¿A qué cliente? (FK → customers) OPCIONAL |
| `sale_number` | `numero_venta` | VARCHAR(50) | Número interno |
| `ticket_number` | `numero_ticket` | VARCHAR(50) | Número de ticket impreso |
| `status` | `estado` | VARCHAR(20) | Estado: completed, cancelled, refunded, partial_refund |
| `subtotal` | `subtotal` | DECIMAL(12,2) | Subtotal (sin impuestos ni descuentos) |
| `tax_amount` | `monto_impuesto` | DECIMAL(12,2) | Monto de impuesto |
| `discount_amount` | `monto_descuento` | DECIMAL(12,2) | Monto de descuento |
| `total` | `total` | DECIMAL(12,2) | Total final |
| `discount_type` | `tipo_descuento` | VARCHAR(20) | Tipo: percentage, fixed |
| `discount_value` | `valor_descuento` | DECIMAL(12,2) | Valor del descuento |
| `discount_reason` | `razon_descuento` | VARCHAR(255) | Razón |
| `discount_authorized_by` | `descuento_autorizado_por` | UUID | Quién autorizó (FK → users) |
| `notes` | `notas` | TEXT | Notas |
| `cancelled_at` | `cancelado_en` | TIMESTAMP | Cuándo se canceló |
| `cancelled_by` | `cancelado_por` | UUID | Quién canceló (FK → users) |
| `cancellation_reason` | `razon_cancelacion` | TEXT | Razón de cancelación |
| `refunded_at` | `reembolsado_en` | TIMESTAMP | Cuándo se reembolsó |
| `refunded_by` | `reembolsado_por` | UUID | Quién reembolsó (FK → users) |
| `refund_reason` | `razon_reembolso` | TEXT | Razón del reembolso |
| `created_by` | `creado_por` | UUID | Cajero que hizo la venta (FK → users) |

**Ejemplo de cálculo:**
```
Venta #001:
- subtotal: $100.00
- tax_amount: $16.00 (16%)
- discount_amount: $10.00
- total: $106.00 (100 + 16 - 10)
```

---

#### Tabla 20: `sale_items` / `articulos_venta`

**¿Qué es?** El detalle de qué productos se vendieron

| Campo (Inglés) | Campo (Español) | Tipo | ¿Qué guarda? |
|----------------|-----------------|------|--------------|
| `id` | `id` | UUID | Identificador único |
| `sale_id` | `venta_id` | UUID | ¿De qué venta? (FK → sales) |
| `product_id` | `producto_id` | UUID | ¿Qué producto? (FK → products) |
| `product_name` | `nombre_producto` | VARCHAR(255) | Nombre (snapshot al momento de venta) |
| `product_sku` | `sku_producto` | VARCHAR(50) | SKU (snapshot) |
| `quantity` | `cantidad` | DECIMAL(12,3) | Cantidad vendida |
| `unit_of_measure` | `unidad_medida` | VARCHAR(20) | Unidad |
| `unit_price` | `precio_unitario` | DECIMAL(12,2) | Precio al que se vendió |
| `subtotal` | `subtotal` | DECIMAL(12,2) | Subtotal (cantidad × precio) |
| `tax_rate` | `tasa_impuesto` | DECIMAL(5,2) | Tasa de impuesto |
| `tax_amount` | `monto_impuesto` | DECIMAL(12,2) | Monto de impuesto |
| `discount_amount` | `monto_descuento` | DECIMAL(12,2) | Descuento en este artículo |
| `total` | `total` | DECIMAL(12,2) | Total del artículo |
| `unit_cost` | `costo_unitario` | DECIMAL(12,2) | Costo (para calcular ganancia) |
| `total_cost` | `costo_total` | DECIMAL(12,2) | Costo total |
| `batch_number` | `numero_lote` | VARCHAR(50) | Número de lote |
| `serial_number` | `numero_serie` | VARCHAR(100) | Número de serie |
| `notes` | `notas` | TEXT | Notas |

**¿Por qué guardamos product_name y product_sku?**
Porque el producto puede cambiar de nombre o precio después, pero necesitamos saber exactamente cómo estaba al momento de la venta (snapshot).

**Ejemplo:**
```
Venta #001 - Artículos:

1. Coca Cola 600ml × 2
   - unit_price: $15.00
   - subtotal: $30.00
   - unit_cost: $9.00 (ganancia: $6.00 por unidad)

2. Sabritas Original × 1
   - unit_price: $12.00
   - subtotal: $12.00
```

---

#### Tabla 21: `payments` / `pagos`

**¿Qué es?** Los pagos de una venta (puede haber varios pagos por venta)

| Campo (Inglés) | Campo (Español) | Tipo | ¿Qué guarda? |
|----------------|-----------------|------|--------------|
| `id` | `id` | UUID | Identificador único |
| `sale_id` | `venta_id` | UUID | ¿De qué venta? (FK → sales) |
| `payment_method` | `metodo_pago` | VARCHAR(50) | Método: cash, credit_card, debit_card, transfer, digital_wallet, check, credit, other |
| `amount` | `monto` | DECIMAL(12,2) | Monto del pago |
| `reference_number` | `numero_referencia` | VARCHAR(100) | Número de referencia |
| `card_last_digits` | `ultimos_digitos_tarjeta` | VARCHAR(4) | Últimos 4 dígitos |
| `card_type` | `tipo_tarjeta` | VARCHAR(20) | Tipo: visa, mastercard, amex |
| `authorization_code` | `codigo_autorizacion` | VARCHAR(50) | Código de autorización |
| `change_amount` | `monto_cambio` | DECIMAL(12,2) | Cambio devuelto (solo efectivo) |
| `status` | `estado` | VARCHAR(20) | Estado: completed, pending, failed, refunded |
| `notes` | `notas` | TEXT | Notas |

**Ejemplo de pago mixto:**
```
Venta #001 - Total: $106.00

Pago 1:
- method: cash (efectivo)
- amount: $50.00
- change_amount: $0.00

Pago 2:
- method: credit_card (tarjeta de crédito)
- amount: $56.00
- card_last_digits: "4242"
- authorization_code: "AUTH123456"

Total pagado: $106.00 ✓
```

---

#### Tabla 22: `payment_methods_config` / `configuracion_metodos_pago`

**¿Qué es?** Qué métodos de pago están habilitados en cada sucursal

| Campo (Inglés) | Campo (Español) | Tipo | ¿Qué guarda? |
|----------------|-----------------|------|--------------|
| `id` | `id` | UUID | Identificador único |
| `tenant_id` | `negocio_id` | UUID | ¿De qué negocio? (FK → tenants) |
| `branch_id` | `sucursal_id` | UUID | ¿En qué sucursal? (FK → branches) |
| `payment_method` | `metodo_pago` | VARCHAR(50) | Identificador del método |
| `display_name` | `nombre_mostrar` | VARCHAR(100) | Nombre visible |
| `is_enabled` | `esta_habilitado` | BOOLEAN | ¿Está habilitado? |
| `config` | `configuracion` | JSONB | Configuración en JSON |
| `display_order` | `orden_visualizacion` | INTEGER | Orden de visualización |

**Ejemplo:**
```
Sucursal Centro:
- Efectivo: enabled
- Tarjeta de crédito: enabled
- Tarjeta de débito: enabled
- Transferencia: disabled

Sucursal Norte:
- Efectivo: enabled
- Tarjeta de crédito: enabled
- Transferencia: enabled (config: {cuenta: "1234567890"})
```

---

### GRUPO 7: SUSCRIPCIONES (4 tablas)

#### Tabla 23: `subscription_plans` / `planes_suscripcion`

**¿Qué es?** Los planes disponibles del SaaS

| Campo (Inglés) | Campo (Español) | Tipo | ¿Qué guarda? |
|----------------|-----------------|------|--------------|
| `id` | `id` | UUID | Identificador único |
| `name` | `nombre` | VARCHAR(50) | Nombre interno (starter, business) |
| `display_name` | `nombre_mostrar` | VARCHAR(100) | Nombre visible |
| `description` | `descripcion` | TEXT | Descripción |
| `max_branches` | `max_sucursales` | INTEGER | Máximo de sucursales (-1 = ilimitado) |
| `max_users` | `max_usuarios` | INTEGER | Máximo de usuarios (-1 = ilimitado) |
| `max_products` | `max_productos` | INTEGER | Máximo de productos (-1 = ilimitado) |
| `max_monthly_sales` | `max_ventas_mensuales` | INTEGER | Máximo de ventas/mes (-1 = ilimitado) |
| `price_monthly` | `precio_mensual` | DECIMAL(10,2) | Precio mensual |
| `price_yearly` | `precio_anual` | DECIMAL(10,2) | Precio anual |
| `features` | `caracteristicas` | JSONB | Lista de características |
| `is_active` | `esta_activo` | BOOLEAN | ¿Plan activo? |
| `is_public` | `es_publico` | BOOLEAN | ¿Visible públicamente? |
| `display_order` | `orden_visualizacion` | INTEGER | Orden de visualización |

**Planes propuestos:**
```
1. Starter ($29/mes):
   - 1 sucursal
   - 5 usuarios
   - Productos ilimitados

2. Business ($79/mes):
   - 3 sucursales
   - 15 usuarios
   - Productos ilimitados

3. Enterprise ($199/mes):
   - 10 sucursales
   - 50 usuarios
   - Productos ilimitados

4. Unlimited ($499/mes):
   - Sucursales ilimitadas
   - Usuarios ilimitados
   - Productos ilimitados
```

---

#### Tabla 24: `subscriptions` / `suscripciones`

**¿Qué es?** La suscripción activa de cada negocio

| Campo (Inglés) | Campo (Español) | Tipo | ¿Qué guarda? |
|----------------|-----------------|------|--------------|
| `id` | `id` | UUID | Identificador único |
| `tenant_id` | `negocio_id` | UUID | ¿De qué negocio? (FK → tenants) |
| `plan_id` | `plan_id` | UUID | ¿Qué plan? (FK → subscription_plans) |
| `status` | `estado` | VARCHAR(20) | Estado: active, trialing, past_due, cancelled, suspended |
| `billing_cycle` | `ciclo_facturacion` | VARCHAR(20) | Ciclo: monthly, yearly |
| `current_period_start` | `periodo_actual_inicio` | DATE | Inicio del periodo |
| `current_period_end` | `periodo_actual_fin` | DATE | Fin del periodo |
| `trial_ends_at` | `prueba_termina_en` | DATE | Fin de prueba |
| `cancelled_at` | `cancelado_en` | TIMESTAMP | Cuándo se canceló |
| `price` | `precio` | DECIMAL(10,2) | Precio al suscribirse |
| `currency` | `moneda` | VARCHAR(3) | Moneda |
| `payment_method` | `metodo_pago` | VARCHAR(50) | Método de pago |
| `payment_method_id` | `id_metodo_pago` | VARCHAR(255) | ID del método |
| `cancel_at_period_end` | `cancelar_al_fin_periodo` | BOOLEAN | ¿Cancelar al final? |
| `cancellation_reason` | `razon_cancelacion` | TEXT | Razón |

**Estados:**
- `trialing`: En periodo de prueba
- `active`: Activa y pagada
- `past_due`: Pago atrasado
- `cancelled`: Cancelada
- `suspended`: Suspendida por admin

---

#### Tabla 25: `invoices` / `facturas`

**¿Qué es?** Las facturas generadas por las suscripciones

| Campo (Inglés) | Campo (Español) | Tipo | ¿Qué guarda? |
|----------------|-----------------|------|--------------|
| `id` | `id` | UUID | Identificador único |
| `tenant_id` | `negocio_id` | UUID | ¿De qué negocio? (FK → tenants) |
| `subscription_id` | `suscripcion_id` | UUID | ¿De qué suscripción? (FK → subscriptions) |
| `invoice_number` | `numero_factura` | VARCHAR(50) | Número de factura |
| `subtotal` | `subtotal` | DECIMAL(10,2) | Subtotal |
| `tax_amount` | `monto_impuesto` | DECIMAL(10,2) | Impuesto |
| `total` | `total` | DECIMAL(10,2) | Total |
| `currency` | `moneda` | VARCHAR(3) | Moneda |
| `status` | `estado` | VARCHAR(20) | Estado: pending, paid, overdue, cancelled, refunded |
| `issue_date` | `fecha_emision` | DATE | Fecha de emisión |
| `due_date` | `fecha_vencimiento` | DATE | Fecha de vencimiento |
| `paid_at` | `pagado_en` | TIMESTAMP | Cuándo se pagó |
| `pdf_url` | `url_pdf` | VARCHAR(500) | URL del PDF |
| `notes` | `notas` | TEXT | Notas |

---

#### Tabla 26: `payment_transactions` / `transacciones_pago`

**¿Qué es?** Los intentos de pago de las facturas

| Campo (Inglés) | Campo (Español) | Tipo | ¿Qué guarda? |
|----------------|-----------------|------|--------------|
| `id` | `id` | UUID | Identificador único |
| `invoice_id` | `factura_id` | UUID | ¿De qué factura? (FK → invoices) |
| `amount` | `monto` | DECIMAL(10,2) | Monto |
| `currency` | `moneda` | VARCHAR(3) | Moneda |
| `status` | `estado` | VARCHAR(20) | Estado: pending, processing, completed, failed, refunded |
| `payment_provider` | `proveedor_pago` | VARCHAR(50) | Proveedor (stripe, paypal) |
| `provider_transaction_id` | `id_transaccion_proveedor` | VARCHAR(255) | ID de la transacción |
| `payment_method` | `metodo_pago` | VARCHAR(50) | Método |
| `card_last_digits` | `ultimos_digitos_tarjeta` | VARCHAR(4) | Últimos 4 dígitos |
| `error_message` | `mensaje_error` | TEXT | Mensaje de error (si falló) |
| `processed_at` | `procesado_en` | TIMESTAMP | Cuándo se procesó |

---

### GRUPO 8: AUDITORÍA (3 tablas)

#### Tabla 27: `audit_logs` / `registros_auditoria`

**¿Qué es?** Registro de TODAS las acciones importantes del sistema

| Campo (Inglés) | Campo (Español) | Tipo | ¿Qué guarda? |
|----------------|-----------------|------|--------------|
| `id` | `id` | UUID | Identificador único |
| `tenant_id` | `negocio_id` | UUID | ¿De qué negocio? (FK → tenants) |
| `user_id` | `usuario_id` | UUID | ¿Quién? (FK → users) |
| `action` | `accion` | VARCHAR(100) | Acción (sales:create, users:delete) |
| `resource_type` | `tipo_recurso` | VARCHAR(50) | Tipo de recurso |
| `resource_id` | `id_recurso` | UUID | ID del recurso |
| `description` | `descripcion` | TEXT | Descripción |
| `ip_address` | `direccion_ip` | INET | IP |
| `user_agent` | `user_agent` | TEXT | Navegador |
| `old_values` | `valores_anteriores` | JSONB | Valores antes |
| `new_values` | `valores_nuevos` | JSONB | Valores después |
| `status` | `estado` | VARCHAR(20) | Estado: success, failed, unauthorized |
| `error_message` | `mensaje_error` | TEXT | Mensaje de error |
| `metadata` | `metadatos` | JSONB | Datos adicionales |

**Ejemplo:**
```
Usuario: María López
Acción: sales:cancel
Recurso: Venta #123
Valores anteriores: {"status": "completed"}
Valores nuevos: {"status": "cancelled", "reason": "Error en precio"}
Estado: success
```

---

#### Tabla 28: `user_sessions` / `sesiones_usuario`

**¿Qué es?** Sesiones activas de usuarios (tokens JWT)

| Campo (Inglés) | Campo (Español) | Tipo | ¿Qué guarda? |
|----------------|-----------------|------|--------------|
| `id` | `id` | UUID | Identificador único |
| `user_id` | `usuario_id` | UUID | ¿De quién? (FK → users) |
| `refresh_token` | `token_refresco` | TEXT | Token JWT de refresco |
| `ip_address` | `direccion_ip` | INET | IP |
| `user_agent` | `user_agent` | TEXT | Navegador |
| `is_active` | `esta_activo` | BOOLEAN | ¿Sesión activa? |
| `revoked` | `revocado` | BOOLEAN | ¿Token revocado? |
| `revoked_at` | `revocado_en` | TIMESTAMP | Cuándo se revocó |
| `expires_at` | `expira_en` | TIMESTAMP | Cuándo expira |

---

#### Tabla 29: `failed_login_attempts` / `intentos_login_fallidos`

**¿Qué es?** Registro de intentos de login fallidos

| Campo (Inglés) | Campo (Español) | Tipo | ¿Qué guarda? |
|----------------|-----------------|------|--------------|
| `id` | `id` | UUID | Identificador único |
| `email` | `correo` | VARCHAR(255) | Email intentado |
| `ip_address` | `direccion_ip` | INET | IP |
| `user_agent` | `user_agent` | TEXT | Navegador |
| `failure_reason` | `razon_fallo` | VARCHAR(100) | Razón (contraseña incorrecta, usuario no existe) |

---

### GRUPO 9: CAMPOS PERSONALIZADOS (2 tablas)

#### Tabla 30: `custom_fields` / `campos_personalizados`

**¿Qué es?** Definición de campos personalizados que cada negocio puede crear

| Campo (Inglés) | Campo (Español) | Tipo | ¿Qué guarda? |
|----------------|-----------------|------|--------------|
| `id` | `id` | UUID | Identificador único |
| `tenant_id` | `negocio_id` | UUID | ¿De qué negocio? (FK → tenants) |
| `entity_type` | `tipo_entidad` | VARCHAR(50) | Para qué: product, customer, sale, branch |
| `field_name` | `nombre_campo` | VARCHAR(100) | Nombre interno |
| `field_label` | `etiqueta_campo` | VARCHAR(255) | Etiqueta visible |
| `field_type` | `tipo_campo` | VARCHAR(20) | Tipo: text, number, date, datetime, select, checkbox, textarea |
| `options` | `opciones` | JSONB | Opciones (para select) |
| `is_required` | `es_requerido` | BOOLEAN | ¿Es requerido? |
| `default_value` | `valor_default` | TEXT | Valor por defecto |
| `validation_rules` | `reglas_validacion` | JSONB | Reglas de validación |
| `display_order` | `orden_visualizacion` | INTEGER | Orden |
| `help_text` | `texto_ayuda` | TEXT | Texto de ayuda |
| `placeholder` | `placeholder` | TEXT | Placeholder |
| `is_active` | `esta_activo` | BOOLEAN | ¿Activo? |

**Ejemplo - Farmacia:**
```
Campo personalizado para productos:
- field_name: "sustancia_activa"
- field_label: "Sustancia Activa"
- field_type: "text"
- is_required: true

Campo personalizado para productos:
- field_name: "requiere_receta"
- field_label: "Requiere Receta Médica"
- field_type: "checkbox"
- is_required: false
```

---

#### Tabla 31: `custom_field_values` / `valores_campos_personalizados`

**¿Qué es?** Los valores de los campos personalizados

| Campo (Inglés) | Campo (Español) | Tipo | ¿Qué guarda? |
|----------------|-----------------|------|--------------|
| `id` | `id` | UUID | Identificador único |
| `custom_field_id` | `campo_personalizado_id` | UUID | ¿Qué campo? (FK → custom_fields) |
| `entity_type` | `tipo_entidad` | VARCHAR(50) | Tipo de entidad |
| `entity_id` | `id_entidad` | UUID | ID de la entidad |
| `value` | `valor` | TEXT | Valor |

**Ejemplo:**
```
Producto: Paracetamol 500mg
Campo: sustancia_activa
Valor: "Paracetamol"

Campo: requiere_receta
Valor: "false"
```

---

## 3. CÓMO SE CONECTAN LAS TABLAS

### 3.1 CONEXIÓN VISUAL COMPLETA

```
┌────────────────────────────────────────────────────────────────┐
│                     NIVEL 1: NEGOCIO                            │
└────────────────────────────────────────────────────────────────┘

                         TENANTS (negocio)
                              │
        ┌─────────────────────┼─────────────────────┐
        │                     │                     │
        ▼                     ▼                     ▼
   SUBSCRIPTION       TENANT_CONFIG            BRANCHES
   (suscripción)      (configuración)         (sucursales)
        │
        ├── SUBSCRIPTION_PLAN
        ├── INVOICES
        └── PAYMENT_TRANSACTIONS

┌────────────────────────────────────────────────────────────────┐
│                  NIVEL 2: USUARIOS Y ROLES                      │
└────────────────────────────────────────────────────────────────┘

TENANTS ──> USERS (usuarios/empleados)
                │
                ├──> USER_ROLES ──> ROLES ──> ROLE_PERMISSIONS ──> PERMISSIONS
                │
                └──> POS_SESSIONS (sesiones de caja)
                         │
                         └──> SALES (ventas)

┌────────────────────────────────────────────────────────────────┐
│                   NIVEL 3: PRODUCTOS                            │
└────────────────────────────────────────────────────────────────┘

TENANTS ──> PRODUCT_CATEGORIES (categorías)
                │
                └──> PRODUCTS (productos)
                        │
                        ├──> BRANCH_PRODUCT_PRICES (precios por sucursal)
                        ├──> INVENTORY (stock por sucursal)
                        │       └──> INVENTORY_MOVEMENTS (historial)
                        │
                        └──> SALE_ITEMS (artículos vendidos)

┌────────────────────────────────────────────────────────────────┐
│                    NIVEL 4: VENTAS                              │
└────────────────────────────────────────────────────────────────┘

USER + BRANCH ──> POS_SESSION (turno del cajero)
                      │
                      ├──> CASH_MOVEMENTS (retiros/depósitos)
                      │
                      └──> SALES (ventas)
                              │
                              ├──> SALE_ITEMS (productos vendidos)
                              │       └──> descuenta INVENTORY
                              │
                              ├──> PAYMENTS (pagos)
                              │
                              └──> puede tener CUSTOMER (cliente)

┌────────────────────────────────────────────────────────────────┐
│                  NIVEL 5: TRANSFERENCIAS                        │
└────────────────────────────────────────────────────────────────┘

BRANCH (origen) + BRANCH (destino) ──> TRANSFERS
                                           │
                                           └──> TRANSFER_ITEMS
                                                   │
                                                   └──> mueve INVENTORY
```

---

### 3.2 FLUJO COMPLETO: DE REGISTRO A VENTA

**PASO 1: REGISTRO DEL NEGOCIO**
```
1. Se crea un TENANT (negocio)
   └──> Se crea TENANT_CONFIGURATION (configuración)
   └──> Se asigna SUBSCRIPTION (suscripción)
```

**PASO 2: CONFIGURACIÓN INICIAL**
```
2. TENANT crea BRANCHES (sucursales)
3. TENANT crea USERS (empleados)
4. USERS reciben USER_ROLES (roles con permisos)
```

**PASO 3: CATÁLOGO**
```
5. TENANT crea PRODUCT_CATEGORIES
6. TENANT crea PRODUCTS
7. Opcionalmente, PRODUCTS tienen BRANCH_PRODUCT_PRICES
```

**PASO 4: INVENTARIO INICIAL**
```
8. Se registra INVENTORY inicial de PRODUCTS en cada BRANCH
   └──> Esto crea INVENTORY_MOVEMENTS (tipo: purchase)
```

**PASO 5: OPERACIÓN DIARIA**
```
9. USER (cajero) abre POS_SESSION en BRANCH

10. Durante el turno:
    ├──> Puede registrar CASH_MOVEMENTS (retiros/depósitos)
    │
    └──> Crea SALES
           ├──> Opcionalmente asociada a CUSTOMER
           │
           ├──> Contiene SALE_ITEMS (productos vendidos)
           │    └──> Cada item descuenta INVENTORY
           │    └──> Cada item crea INVENTORY_MOVEMENT
           │
           └──> Tiene PAYMENTS (uno o varios)

11. Al final del turno, cierra POS_SESSION
```

**PASO 6: TRANSFERENCIAS** (cuando sea necesario)
```
12. Se crea TRANSFERS de BRANCH origen a BRANCH destino
    └──> Contiene TRANSFER_ITEMS
    └──> Al completarse:
         ├──> Descuenta INVENTORY de origen
         ├──> Aumenta INVENTORY de destino
         └──> Crea INVENTORY_MOVEMENTS en ambas sucursales
```

**PASO 7: SUSCRIPCIONES** (mensual/anual)
```
13. SUBSCRIPTION genera INVOICES periódicamente
    └──> Se intenta PAYMENT_TRANSACTION
         ├──> Si exitosa: Se extiende periodo
         └──> Si falla: Estado past_due
```

---

### 3.3 EXPLICACIÓN DE RELACIONES CLAVE

#### Relación 1: ¿Cómo sabe el sistema qué puede hacer un usuario?

```
1. USER inicia sesión
2. Sistema busca en USER_ROLES qué roles tiene ese usuario
3. Para cada rol, busca en ROLE_PERMISSIONS qué permisos tiene
4. Sistema carga todos los PERMISSIONS de esos roles
5. Ahora el sistema sabe exactamente qué puede hacer el usuario

Ejemplo:
Usuario: María López
└── Tiene rol: "Gerente de Sucursal" en Sucursal Centro
    └── Ese rol tiene permisos:
        ├── sales:create ✓
        ├── sales:cancel ✓
        ├── inventory:adjust ✓
        └── users:delete ✗ (no tiene este permiso)
```

---

#### Relación 2: ¿Cómo funciona el inventario?

```
PRODUCTO existe en PRODUCTS (una sola vez)
    │
    └── Tiene INVENTORY diferente en cada BRANCH
        │
        ├── Sucursal Centro: 50 unidades
        ├── Sucursal Norte: 30 unidades
        └── Sucursal Sur: 20 unidades

Cada cambio crea un INVENTORY_MOVEMENT:
    ├── Compra: +100 unidades
    ├── Venta: -5 unidades
    ├── Ajuste: -2 unidades (producto dañado)
    └── Transferencia: -20 unidades (enviadas a otra sucursal)
```

---

#### Relación 3: ¿Cómo se registra una venta completa?

```
1. CAJERO (USER) abre POS_SESSION
2. Cliente llega a comprar
3. Cajero crea SALE
   ├── Puede asociar CUSTOMER (opcional)
   ├── Agrega SALE_ITEMS (productos)
   │   └── Cada item AUTOMÁTICAMENTE:
   │       ├── Descuenta de INVENTORY
   │       └── Crea INVENTORY_MOVEMENT
   │
   └── Registra PAYMENTS (cómo pagó)
       ├── Puede ser un solo pago (efectivo $100)
       └── O múltiples pagos (efectivo $50 + tarjeta $50)

4. Al final del turno, cierra POS_SESSION
   └── Sistema calcula diferencia de efectivo
```

---

#### Relación 4: ¿Cómo funcionan las transferencias?

```
Sucursal Centro necesita enviar 20 unidades a Sucursal Norte

1. Gerente crea TRANSFERS
   ├── from_branch: Sucursal Centro
   ├── to_branch: Sucursal Norte
   └── status: pending

2. Agrega TRANSFER_ITEMS
   └── Producto: Coca Cola, cantidad: 20

3. Flujo de aprobación:
   pending → approved → in_transit → completed

4. Al marcar como completed:
   ├── INVENTORY Sucursal Centro: 50 → 30 (-20)
   │   └── Crea INVENTORY_MOVEMENT (type: transfer_out)
   │
   └── INVENTORY Sucursal Norte: 10 → 30 (+20)
       └── Crea INVENTORY_MOVEMENT (type: transfer_in)
```

---

## 4. FLUJOS COMPLETOS DEL SISTEMA

### FLUJO 1: Nuevo negocio se registra

```
INICIO
  │
  ├─> Usuario visita el sitio
  │
  ├─> Completa formulario de registro
  │   └─> Se crea TENANT
  │       ├─> slug: "farmacia-san-jose"
  │       ├─> subscription_status: "trial"
  │       └─> trial_ends_at: +14 días
  │
  ├─> Se crea SUBSCRIPTION
  │   ├─> plan: "Starter"
  │   ├─> status: "trialing"
  │   └─> current_period_end: +14 días
  │
  ├─> Se crea primer USER (dueño)
  │   └─> Se asigna USER_ROLE: "owner"
  │       └─> all_branches: true
  │
  ├─> Se crea TENANT_CONFIGURATION
  │   └─> business_type: "retail"
  │
  ├─> Se crea primera BRANCH (sucursal principal)
  │   └─> is_main: true
  │
  └─> Usuario es redirigido al dashboard

FIN
```

---

### FLUJO 2: Cajero hace una venta

```
INICIO
  │
  ├─> Cajero inicia sesión
  │   └─> Sistema valida USER + PASSWORD
  │   └─> Crea USER_SESSION (token JWT)
  │
  ├─> Cajero abre caja
  │   └─> Se crea POS_SESSION
  │       ├─> user_id: ID del cajero
  │       ├─> branch_id: Sucursal actual
  │       ├─> opening_cash: $500.00
  │       └─> status: "open"
  │
  ├─> Cliente llega a comprar
  │
  ├─> Cajero escanea productos
  │   └─> Sistema busca en PRODUCTS por barcode
  │   └─> Muestra precio de BRANCH_PRODUCT_PRICES
  │       (o usa base_price si no hay precio específico)
  │
  ├─> Cajero crea SALE
  │   ├─> subtotal: $100.00
  │   ├─> tax_amount: $16.00
  │   └─> total: $116.00
  │
  ├─> Se crean SALE_ITEMS
  │   ├─> Item 1: Coca Cola × 2 = $30.00
  │   └─> Item 2: Sabritas × 1 = $12.00
  │
  ├─> TRIGGER AUTOMÁTICO: Por cada SALE_ITEM
  │   ├─> Descuenta INVENTORY
  │   │   └─> Coca Cola: 50 → 48 unidades
  │   └─> Crea INVENTORY_MOVEMENT
  │       ├─> type: "sale"
  │       ├─> quantity: -2
  │       ├─> reference_id: ID de la venta
  │
  ├─> Cliente paga
  │   └─> Se crea PAYMENT
  │       ├─> method: "cash"
  │       ├─> amount: $120.00
  │       └─> change_amount: $4.00
  │
  ├─> Sistema imprime ticket
  │   └─> ticket_number: "001234"
  │
  ├─> Se registra en AUDIT_LOGS
  │   └─> action: "sales:create"
  │
  └─> Al final del día, cajero cierra POS_SESSION
      ├─> actual_cash: $1,250.00
      ├─> expected_cash: $1,200.00
      ├─> cash_difference: +$50.00
      └─> status: "closed"

FIN
```

---

### FLUJO 3: Transferencia entre sucursales

```
INICIO
  │
  ├─> Gerente de Sucursal Norte necesita stock
  │
  ├─> Crea TRANSFERS
  │   ├─> from_branch: Sucursal Centro
  │   ├─> to_branch: Sucursal Norte
  │   └─> status: "pending"
  │
  ├─> Agrega TRANSFER_ITEMS
  │   └─> Producto: Coca Cola, cantidad: 20
  │
  ├─> Gerente de Centro aprueba
  │   └─> status: "approved"
  │   └─> approved_by: ID del gerente
  │
  ├─> Empleado prepara el envío
  │   └─> status: "in_transit"
  │   └─> shipped_by: ID del empleado
  │
  ├─> Sucursal Norte recibe
  │   └─> status: "completed"
  │   └─> received_by: ID del receptor
  │
  ├─> TRIGGER AUTOMÁTICO:
  │   ├─> INVENTORY Sucursal Centro
  │   │   ├─> quantity: 50 → 30 (-20)
  │   │   └─> Crea INVENTORY_MOVEMENT (transfer_out)
  │   │
  │   └─> INVENTORY Sucursal Norte
  │       ├─> quantity: 10 → 30 (+20)
  │       └─> Crea INVENTORY_MOVEMENT (transfer_in)
  │
  └─> Se registra en AUDIT_LOGS

FIN
```

---

### FLUJO 4: Ciclo de facturación

```
INICIO (1 de cada mes)
  │
  ├─> Sistema revisa SUBSCRIPTIONS activas
  │
  ├─> Para cada SUBSCRIPTION donde
  │   current_period_end = hoy:
  │
  ├─> Se crea INVOICE
  │   ├─> subtotal: $79.00
  │   ├─> tax_amount: $12.64
  │   ├─> total: $91.64
  │   ├─> status: "pending"
  │   └─> due_date: +5 días
  │
  ├─> Se intenta PAYMENT_TRANSACTION
  │   ├─> payment_provider: "stripe"
  │   ├─> Llama API de Stripe
  │   │
  │   ├─> SI EXITOSO:
  │   │   ├─> status: "completed"
  │   │   ├─> INVOICE.status: "paid"
  │   │   ├─> SUBSCRIPTION.current_period_end: +1 mes
  │   │   └─> TENANT.subscription_status: "active"
  │   │
  │   └─> SI FALLA:
  │       ├─> status: "failed"
  │       ├─> error_message: "Tarjeta rechazada"
  │       ├─> INVOICE.status: "pending"
  │       └─> SUBSCRIPTION.status: "past_due"
  │
  ├─> Si status = "past_due":
  │   ├─> Reintenta pago en 3 días
  │   ├─> Si falla de nuevo:
  │   │   └─> Envía email al tenant
  │   ├─> Si falla 3 veces:
  │       └─> SUBSCRIPTION.status: "suspended"
  │       └─> TENANT.is_active: false
  │
  └─> Se registra todo en AUDIT_LOGS

FIN
```

---

## RESUMEN FINAL

### Tablas por Función:

**IDENTIDAD (¿Quién eres?):**
- tenants, users, roles, permissions, user_roles, role_permissions

**ORGANIZACIÓN (¿Dónde estás?):**
- branches, tenant_configuration

**CATÁLOGO (¿Qué vendes?):**
- product_categories, products, branch_product_prices

**INVENTARIO (¿Cuánto tienes?):**
- inventory, inventory_movements, transfers, transfer_items

**CLIENTES (¿A quién le vendes?):**
- customers

**VENTAS (¿Qué vendiste?):**
- pos_sessions, cash_movements, sales, sale_items, payments, payment_methods_config

**SUSCRIPCIONES (¿Cómo pagas el SaaS?):**
- subscription_plans, subscriptions, invoices, payment_transactions

**AUDITORÍA (¿Qué pasó?):**
- audit_logs, user_sessions, failed_login_attempts

**PERSONALIZACIÓN (¿Qué necesitas adicional?):**
- custom_fields, custom_field_values

---

¿Quieres que ahora:
1. **Cree el script SQL actualizado** con nombres en español?
2. **Genere los modelos de Django** con estos campos?
3. **Explique alguna relación específica** con más detalle?
4. **Cree diagramas adicionales** de algún flujo específico?