# DISEÑO COMPLETO DE BASE DE DATOS
## Sistema de Inventario y Punto de Venta SaaS

**Versión:** 1.0  
**Motor:** PostgreSQL 14+  
**Arquitectura:** Multi-tenant con Row-Level Security  
**Fecha:** Febrero 2026

---

## TABLA DE CONTENIDOS

1. [Visión General](#1-visión-general)
2. [Diagrama ER Completo](#2-diagrama-er-completo)
3. [Tablas del Sistema](#3-tablas-del-sistema)
4. [Scripts SQL](#4-scripts-sql)
5. [Índices y Optimizaciones](#5-índices-y-optimizaciones)
6. [Row-Level Security](#6-row-level-security)
7. [Triggers y Funciones](#7-triggers-y-funciones)
8. [Código para Herramientas de Diagramado](#8-código-para-herramientas-de-diagramado)

---

## 1. VISIÓN GENERAL

### 1.1 Principios de Diseño

**Multi-Tenancy:**
- Cada tabla de negocio tiene campo `tenant_id`
- Row-Level Security (RLS) garantiza aislamiento
- Un solo tenant puede tener múltiples sucursales

**Auditoría:**
- Todos los cambios críticos se registran
- Timestamps automáticos (created_at, updated_at)
- Soft deletes en lugar de deletes físicos

**Escalabilidad:**
- Índices estratégicos en campos de búsqueda frecuente
- Particionamiento futuro para tablas grandes (ventas, auditoría)
- Normalización hasta 3NF, desnormalización selectiva para performance

**Flexibilidad:**
- Campos JSON para configuraciones personalizadas
- Sistema de campos personalizados dinámicos
- Soporte para diferentes tipos de negocio

### 1.2 Grupos de Tablas

```
📦 AUTENTICACIÓN Y USUARIOS (6 tablas)
├── tenants                  # Negocios clientes
├── users                    # Usuarios del sistema
├── roles                    # Roles (Owner, Manager, Cashier, etc.)
├── permissions              # Permisos granulares
├── role_permissions         # Relación roles-permisos
└── user_roles               # Asignación roles a usuarios

📦 ORGANIZACIÓN (2 tablas)
├── branches                 # Sucursales/sedes
└── tenant_configuration     # Configuración por negocio

📦 CATÁLOGO (3 tablas)
├── product_categories       # Categorías de productos
├── products                 # Productos/servicios
└── branch_product_prices    # Precios por sucursal

📦 INVENTARIO (4 tablas)
├── inventory                # Stock actual por sucursal
├── inventory_movements      # Historial de movimientos
├── transfers                # Transferencias entre sucursales
└── transfer_items           # Detalle de transferencias

📦 CLIENTES (1 tabla)
└── customers                # Clientes del negocio

📦 PUNTO DE VENTA (6 tablas)
├── pos_sessions             # Sesiones de caja
├── cash_movements           # Movimientos de efectivo
├── sales                    # Ventas
├── sale_items               # Productos vendidos
├── payments                 # Pagos de ventas
└── payment_methods_config   # Métodos de pago por sucursal

📦 SUSCRIPCIONES (4 tablas)
├── subscription_plans       # Planes de suscripción
├── subscriptions            # Suscripciones activas
├── invoices                 # Facturas generadas
└── payment_transactions     # Transacciones de pago

📦 AUDITORÍA Y LOGS (3 tablas)
├── audit_logs               # Registro de acciones
├── user_sessions            # Sesiones activas (JWT)
└── failed_login_attempts    # Intentos fallidos de login

📦 CONFIGURACIÓN (2 tablas)
├── custom_fields            # Definición de campos personalizados
└── custom_field_values      # Valores de campos personalizados

TOTAL: 31 tablas
```

---

## 2. DIAGRAMA ER COMPLETO

### 2.1 Diagrama de Relaciones

```
┌─────────────────┐
│    TENANTS      │
│  (Negocios)     │
└────────┬────────┘
         │
         │ 1:N
         │
    ┌────┴────────────────────────────────────────┐
    │                                              │
    │                                              │
┌───▼────────┐                              ┌─────▼─────────┐
│   USERS    │                              │   BRANCHES    │
│ (Usuarios) │                              │ (Sucursales)  │
└───┬────┬───┘                              └───────┬───────┘
    │    │                                          │
    │    │ N:M                                      │ 1:N
    │    │                                          │
    │  ┌─▼──────────────┐                   ┌──────▼────────┐
    │  │  USER_ROLES    │                   │   INVENTORY   │
    │  └────────┬───────┘                   │   (Stock)     │
    │           │ N:M                        └───────────────┘
    │           │                                    │
    │      ┌────▼────────┐                          │ 1:N
    │      │   ROLES     │                          │
    │      └────┬────────┘                   ┌──────▼────────────┐
    │           │ N:M                         │ INVENTORY_        │
    │           │                             │ MOVEMENTS         │
    │      ┌────▼─────────────┐              └───────────────────┘
    │      │ ROLE_PERMISSIONS │
    │      └────┬─────────────┘
    │           │ N:M
    │      ┌────▼────────┐
    │      │ PERMISSIONS │
    │      └─────────────┘
    │
    │ 1:N
    │
┌───▼──────────┐
│ POS_SESSIONS │
│ (Cajas)      │
└───┬──────────┘
    │
    │ 1:N
    │
┌───▼──────┐        1:N      ┌──────────────┐
│  SALES   │─────────────────│  SALE_ITEMS  │
│ (Ventas) │                 └──────┬───────┘
└───┬──────┘                        │
    │                               │ N:1
    │ 1:N                           │
    │                        ┌──────▼────────┐
┌───▼─────────┐              │   PRODUCTS    │
│  PAYMENTS   │              │  (Productos)  │
└─────────────┘              └───────┬───────┘
                                     │
                                     │ N:1
                                     │
                              ┌──────▼──────────────┐
                              │ PRODUCT_CATEGORIES  │
                              └─────────────────────┘
```

---

## 3. TABLAS DEL SISTEMA

### 3.1 AUTENTICACIÓN Y USUARIOS

#### Tabla: `tenants` (Negocios)

```sql
CREATE TABLE tenants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    
    -- Información básica
    name VARCHAR(255) NOT NULL,
    slug VARCHAR(100) UNIQUE NOT NULL,
    legal_name VARCHAR(255),
    tax_id VARCHAR(50),
    
    -- Contacto
    email VARCHAR(255) NOT NULL,
    phone VARCHAR(20),
    address TEXT,
    city VARCHAR(100),
    state VARCHAR(100),
    country VARCHAR(2) DEFAULT 'MX',
    postal_code VARCHAR(10),
    
    -- Logo y branding
    logo_url VARCHAR(500),
    primary_color VARCHAR(7) DEFAULT '#3B82F6',
    
    -- Estado
    is_active BOOLEAN DEFAULT TRUE,
    onboarding_completed BOOLEAN DEFAULT FALSE,
    
    -- Suscripción
    subscription_status VARCHAR(20) DEFAULT 'trial',
    subscription_expires_at TIMESTAMP,
    trial_ends_at TIMESTAMP,
    
    -- Metadata
    settings JSONB DEFAULT '{}',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP,
    
    CONSTRAINT check_subscription_status 
        CHECK (subscription_status IN ('trial', 'active', 'past_due', 'canceled', 'suspended'))
);

-- Índices
CREATE INDEX idx_tenants_slug ON tenants(slug);
CREATE INDEX idx_tenants_email ON tenants(email);
CREATE INDEX idx_tenants_active ON tenants(is_active) WHERE is_active = TRUE;
CREATE INDEX idx_tenants_subscription_status ON tenants(subscription_status);

-- Comentarios
COMMENT ON TABLE tenants IS 'Negocios clientes del SaaS (cada uno es un tenant)';
COMMENT ON COLUMN tenants.slug IS 'Identificador único amigable (usado en URLs)';
COMMENT ON COLUMN tenants.settings IS 'Configuraciones adicionales en formato JSON';
```

---

#### Tabla: `users` (Usuarios)

```sql
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    
    -- Autenticación
    email VARCHAR(255) NOT NULL,
    password_hash TEXT NOT NULL,
    
    -- Información personal
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    phone VARCHAR(20),
    avatar_url VARCHAR(500),
    
    -- Estado
    is_active BOOLEAN DEFAULT TRUE,
    is_superuser BOOLEAN DEFAULT FALSE,
    email_verified BOOLEAN DEFAULT FALSE,
    
    -- Seguridad
    last_login_at TIMESTAMP,
    failed_login_attempts INTEGER DEFAULT 0,
    locked_until TIMESTAMP,
    password_changed_at TIMESTAMP,
    
    -- Preferencias
    language VARCHAR(5) DEFAULT 'es',
    timezone VARCHAR(50) DEFAULT 'America/Mexico_City',
    preferences JSONB DEFAULT '{}',
    
    -- Metadata
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP,
    
    UNIQUE(tenant_id, email)
);

-- Índices
CREATE INDEX idx_users_tenant ON users(tenant_id);
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_active ON users(is_active) WHERE is_active = TRUE;
CREATE INDEX idx_users_tenant_email ON users(tenant_id, email);

-- Row-Level Security
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation_users ON users
    FOR ALL
    USING (tenant_id = current_setting('app.tenant_id', TRUE)::UUID);

COMMENT ON TABLE users IS 'Usuarios del sistema (empleados de los negocios)';
```

---

#### Tabla: `roles` (Roles)

```sql
CREATE TABLE roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    
    -- Identificación
    name VARCHAR(50) UNIQUE NOT NULL,
    display_name VARCHAR(100) NOT NULL,
    description TEXT,
    
    -- Jerarquía (1 = más alto, 10 = más bajo)
    hierarchy_level INTEGER NOT NULL,
    
    -- Tipo
    is_system_role BOOLEAN DEFAULT TRUE,
    is_tenant_specific BOOLEAN DEFAULT FALSE,
    
    -- Metadata
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT check_hierarchy_level CHECK (hierarchy_level > 0)
);

-- Índices
CREATE UNIQUE INDEX idx_roles_name ON roles(name);
CREATE INDEX idx_roles_hierarchy ON roles(hierarchy_level);

-- Seed de roles del sistema
INSERT INTO roles (name, display_name, description, hierarchy_level, is_system_role) VALUES
('super_admin', 'Super Administrador', 'Administrador de la plataforma SaaS', 1, TRUE),
('super_admin_support', 'Super Admin Soporte', 'Soporte técnico con acceso limitado', 2, TRUE),
('owner', 'Dueño de Empresa', 'Propietario del negocio, acceso total', 3, TRUE),
('general_manager', 'Gerente General', 'Gerente general del negocio', 4, TRUE),
('branch_manager', 'Gerente de Sucursal', 'Gerente de una sucursal específica', 5, TRUE),
('supervisor', 'Supervisor', 'Supervisor de turno', 6, TRUE),
('cashier', 'Cajero', 'Operador de punto de venta', 7, TRUE),
('staff', 'Personal', 'Personal general (inventario, reposición)', 8, TRUE);

COMMENT ON TABLE roles IS 'Roles del sistema con jerarquía';
COMMENT ON COLUMN roles.hierarchy_level IS 'Nivel jerárquico (1=más alto, 10=más bajo)';
```

---

#### Tabla: `permissions` (Permisos)

```sql
CREATE TABLE permissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    
    -- Identificación
    name VARCHAR(100) UNIQUE NOT NULL,
    category VARCHAR(50) NOT NULL,
    
    -- Información
    display_name VARCHAR(100) NOT NULL,
    description TEXT,
    
    -- Clasificación
    risk_level VARCHAR(20) DEFAULT 'low',
    
    -- Metadata
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT check_risk_level 
        CHECK (risk_level IN ('low', 'medium', 'high', 'critical'))
);

-- Índices
CREATE UNIQUE INDEX idx_permissions_name ON permissions(name);
CREATE INDEX idx_permissions_category ON permissions(category);
CREATE INDEX idx_permissions_risk ON permissions(risk_level);

COMMENT ON TABLE permissions IS 'Permisos granulares del sistema';
COMMENT ON COLUMN permissions.name IS 'Formato: recurso:accion (ej: products:create)';
COMMENT ON COLUMN permissions.risk_level IS 'Nivel de riesgo del permiso';
```

---

#### Tabla: `role_permissions` (Relación Roles-Permisos)

```sql
CREATE TABLE role_permissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    role_id UUID NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
    permission_id UUID NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    UNIQUE(role_id, permission_id)
);

-- Índices
CREATE INDEX idx_role_permissions_role ON role_permissions(role_id);
CREATE INDEX idx_role_permissions_permission ON role_permissions(permission_id);

COMMENT ON TABLE role_permissions IS 'Relación muchos a muchos entre roles y permisos';
```

---

#### Tabla: `user_roles` (Asignación de Roles a Usuarios)

```sql
CREATE TABLE user_roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role_id UUID NOT NULL REFERENCES roles(id) ON DELETE RESTRICT,
    
    -- Alcance (scope)
    all_branches BOOLEAN DEFAULT FALSE,
    branch_ids UUID[] DEFAULT ARRAY[]::UUID[],
    
    -- Vigencia
    valid_from TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    valid_until TIMESTAMP,
    is_active BOOLEAN DEFAULT TRUE,
    
    -- Auditoría
    assigned_by UUID REFERENCES users(id),
    assigned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    notes TEXT,
    
    UNIQUE(user_id, role_id)
);

-- Índices
CREATE INDEX idx_user_roles_user ON user_roles(user_id);
CREATE INDEX idx_user_roles_role ON user_roles(role_id);
CREATE INDEX idx_user_roles_active ON user_roles(is_active) WHERE is_active = TRUE;
CREATE INDEX idx_user_roles_branches ON user_roles USING GIN(branch_ids);

COMMENT ON TABLE user_roles IS 'Asignación de roles a usuarios con alcance por sucursal';
COMMENT ON COLUMN user_roles.all_branches IS 'Si TRUE, usuario tiene acceso a todas las sucursales';
COMMENT ON COLUMN user_roles.branch_ids IS 'Array de IDs de sucursales a las que tiene acceso';
```

---

### 3.2 ORGANIZACIÓN

#### Tabla: `branches` (Sucursales)

```sql
CREATE TABLE branches (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    
    -- Información básica
    name VARCHAR(255) NOT NULL,
    code VARCHAR(50) NOT NULL,
    
    -- Contacto
    email VARCHAR(255),
    phone VARCHAR(20),
    
    -- Ubicación
    address TEXT NOT NULL,
    city VARCHAR(100),
    state VARCHAR(100),
    country VARCHAR(2) DEFAULT 'MX',
    postal_code VARCHAR(10),
    latitude DECIMAL(10, 8),
    longitude DECIMAL(11, 8),
    
    -- Configuración
    timezone VARCHAR(50) DEFAULT 'America/Mexico_City',
    currency VARCHAR(3) DEFAULT 'MXN',
    
    -- Estado
    is_active BOOLEAN DEFAULT TRUE,
    is_main BOOLEAN DEFAULT FALSE,
    
    -- Metadata
    settings JSONB DEFAULT '{}',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP,
    
    UNIQUE(tenant_id, code)
);

-- Índices
CREATE INDEX idx_branches_tenant ON branches(tenant_id);
CREATE INDEX idx_branches_code ON branches(tenant_id, code);
CREATE INDEX idx_branches_active ON branches(is_active) WHERE is_active = TRUE;
CREATE INDEX idx_branches_location ON branches(latitude, longitude);

-- Row-Level Security
ALTER TABLE branches ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation_branches ON branches
    FOR ALL
    USING (tenant_id = current_setting('app.tenant_id', TRUE)::UUID);

COMMENT ON TABLE branches IS 'Sucursales/sedes de cada negocio';
COMMENT ON COLUMN branches.is_main IS 'Indica si es la sucursal principal (matriz)';
```

---

#### Tabla: `tenant_configuration` (Configuración por Negocio)

```sql
CREATE TABLE tenant_configuration (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID UNIQUE NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    
    -- Tipo de negocio
    business_type VARCHAR(50) NOT NULL DEFAULT 'retail',
    business_industry VARCHAR(100),
    
    -- Features habilitados
    enable_inventory BOOLEAN DEFAULT TRUE,
    enable_customers BOOLEAN DEFAULT TRUE,
    enable_appointments BOOLEAN DEFAULT FALSE,
    enable_recipes BOOLEAN DEFAULT FALSE,
    enable_serial_numbers BOOLEAN DEFAULT FALSE,
    enable_expiry_dates BOOLEAN DEFAULT FALSE,
    enable_batch_tracking BOOLEAN DEFAULT FALSE,
    enable_multi_currency BOOLEAN DEFAULT FALSE,
    
    -- Configuración de impuestos
    default_tax_rate DECIMAL(5, 2) DEFAULT 0.00,
    tax_included_in_price BOOLEAN DEFAULT TRUE,
    
    -- Configuración de tickets/recibos
    ticket_header TEXT,
    ticket_footer TEXT,
    print_ticket_automatically BOOLEAN DEFAULT TRUE,
    
    -- Moneda y formato
    currency VARCHAR(3) DEFAULT 'MXN',
    date_format VARCHAR(20) DEFAULT 'DD/MM/YYYY',
    time_format VARCHAR(20) DEFAULT 'HH:mm',
    
    -- Inventario
    low_stock_threshold INTEGER DEFAULT 10,
    enable_negative_inventory BOOLEAN DEFAULT FALSE,
    
    -- Configuración adicional
    custom_settings JSONB DEFAULT '{}',
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT check_business_type 
        CHECK (business_type IN ('retail', 'service', 'food', 'mixed'))
);

-- Índice
CREATE UNIQUE INDEX idx_tenant_config_tenant ON tenant_configuration(tenant_id);

-- Row-Level Security
ALTER TABLE tenant_configuration ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation_config ON tenant_configuration
    FOR ALL
    USING (tenant_id = current_setting('app.tenant_id', TRUE)::UUID);

COMMENT ON TABLE tenant_configuration IS 'Configuración específica de cada negocio';
```

---

### 3.3 CATÁLOGO DE PRODUCTOS

#### Tabla: `product_categories` (Categorías)

```sql
CREATE TABLE product_categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    
    -- Jerarquía (categoría padre)
    parent_id UUID REFERENCES product_categories(id) ON DELETE SET NULL,
    
    -- Información
    name VARCHAR(255) NOT NULL,
    slug VARCHAR(255) NOT NULL,
    description TEXT,
    
    -- Ordenamiento
    display_order INTEGER DEFAULT 0,
    
    -- Visual
    icon VARCHAR(50),
    color VARCHAR(7),
    image_url VARCHAR(500),
    
    -- Estado
    is_active BOOLEAN DEFAULT TRUE,
    
    -- Metadata
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP,
    
    UNIQUE(tenant_id, slug)
);

-- Índices
CREATE INDEX idx_categories_tenant ON product_categories(tenant_id);
CREATE INDEX idx_categories_parent ON product_categories(parent_id);
CREATE INDEX idx_categories_active ON product_categories(is_active) WHERE is_active = TRUE;
CREATE INDEX idx_categories_slug ON product_categories(tenant_id, slug);

-- Row-Level Security
ALTER TABLE product_categories ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation_categories ON product_categories
    FOR ALL
    USING (tenant_id = current_setting('app.tenant_id', TRUE)::UUID);

COMMENT ON TABLE product_categories IS 'Categorías de productos (pueden ser jerárquicas)';
```

---

#### Tabla: `products` (Productos/Servicios)

```sql
CREATE TABLE products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    category_id UUID REFERENCES product_categories(id) ON DELETE SET NULL,
    
    -- Identificación
    sku VARCHAR(50) NOT NULL,
    barcode VARCHAR(100),
    name VARCHAR(255) NOT NULL,
    description TEXT,
    
    -- Tipo de producto
    product_type VARCHAR(20) DEFAULT 'physical',
    
    -- Precios
    base_price DECIMAL(12, 2) NOT NULL,
    cost_price DECIMAL(12, 2),
    compare_at_price DECIMAL(12, 2),
    
    -- Impuestos
    tax_rate DECIMAL(5, 2) DEFAULT 0.00,
    tax_included BOOLEAN DEFAULT TRUE,
    
    -- Inventario
    requires_inventory BOOLEAN DEFAULT TRUE,
    unit_of_measure VARCHAR(20) DEFAULT 'unit',
    
    -- Límites de stock
    min_stock_level INTEGER DEFAULT 0,
    max_stock_level INTEGER,
    reorder_point INTEGER,
    
    -- Características especiales
    is_serialized BOOLEAN DEFAULT FALSE,
    has_expiry_date BOOLEAN DEFAULT FALSE,
    track_batches BOOLEAN DEFAULT FALSE,
    
    -- Variantes/opciones
    has_variants BOOLEAN DEFAULT FALSE,
    variant_options JSONB DEFAULT '[]',
    
    -- Visual
    images JSONB DEFAULT '[]',
    primary_image_url VARCHAR(500),
    
    -- Estado
    is_active BOOLEAN DEFAULT TRUE,
    is_featured BOOLEAN DEFAULT FALSE,
    
    -- Campos personalizados
    custom_fields JSONB DEFAULT '{}',
    
    -- Metadata
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP,
    
    UNIQUE(tenant_id, sku),
    
    CONSTRAINT check_product_type 
        CHECK (product_type IN ('physical', 'service', 'digital')),
    CONSTRAINT check_unit_of_measure 
        CHECK (unit_of_measure IN ('unit', 'kg', 'g', 'liter', 'ml', 'meter', 'cm', 'hour', 'service'))
);

-- Índices
CREATE INDEX idx_products_tenant ON products(tenant_id);
CREATE INDEX idx_products_category ON products(category_id);
CREATE INDEX idx_products_sku ON products(tenant_id, sku);
CREATE INDEX idx_products_barcode ON products(barcode) WHERE barcode IS NOT NULL;
CREATE INDEX idx_products_name ON products USING gin(name gin_trgm_ops);
CREATE INDEX idx_products_active ON products(is_active) WHERE is_active = TRUE;
CREATE INDEX idx_products_type ON products(product_type);
CREATE INDEX idx_products_custom_fields ON products USING gin(custom_fields);

-- Row-Level Security
ALTER TABLE products ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation_products ON products
    FOR ALL
    USING (tenant_id = current_setting('app.tenant_id', TRUE)::UUID);

COMMENT ON TABLE products IS 'Catálogo de productos y servicios';
COMMENT ON COLUMN products.product_type IS 'physical: producto físico, service: servicio, digital: producto digital';
COMMENT ON COLUMN products.variant_options IS 'Opciones de variantes (ej: tallas, colores) en formato JSON';
```

---

#### Tabla: `branch_product_prices` (Precios por Sucursal)

```sql
CREATE TABLE branch_product_prices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    branch_id UUID NOT NULL REFERENCES branches(id) ON DELETE CASCADE,
    
    -- Precios específicos
    price DECIMAL(12, 2) NOT NULL,
    cost_price DECIMAL(12, 2),
    
    -- Vigencia
    valid_from TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    valid_until TIMESTAMP,
    
    -- Estado
    is_active BOOLEAN DEFAULT TRUE,
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    UNIQUE(product_id, branch_id, valid_from)
);

-- Índices
CREATE INDEX idx_branch_prices_product ON branch_product_prices(product_id);
CREATE INDEX idx_branch_prices_branch ON branch_product_prices(branch_id);
CREATE INDEX idx_branch_prices_active ON branch_product_prices(is_active) WHERE is_active = TRUE;

COMMENT ON TABLE branch_product_prices IS 'Precios específicos de productos por sucursal';
```

---

### 3.4 INVENTARIO

#### Tabla: `inventory` (Stock Actual)

```sql
CREATE TABLE inventory (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    branch_id UUID NOT NULL REFERENCES branches(id) ON DELETE CASCADE,
    
    -- Cantidades
    quantity DECIMAL(12, 3) NOT NULL DEFAULT 0,
    reserved_quantity DECIMAL(12, 3) DEFAULT 0,
    available_quantity DECIMAL(12, 3) GENERATED ALWAYS AS (quantity - reserved_quantity) STORED,
    
    -- Ubicación física
    warehouse_location VARCHAR(100),
    bin_location VARCHAR(50),
    
    -- Alertas
    reorder_point DECIMAL(12, 3),
    max_quantity DECIMAL(12, 3),
    
    -- Metadata
    last_restock_date TIMESTAMP,
    last_count_date TIMESTAMP,
    notes TEXT,
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    UNIQUE(product_id, branch_id),
    
    CONSTRAINT check_quantity_positive CHECK (quantity >= 0),
    CONSTRAINT check_reserved_positive CHECK (reserved_quantity >= 0),
    CONSTRAINT check_reserved_lte_quantity CHECK (reserved_quantity <= quantity)
);

-- Índices
CREATE INDEX idx_inventory_tenant ON inventory(tenant_id);
CREATE INDEX idx_inventory_product ON inventory(product_id);
CREATE INDEX idx_inventory_branch ON inventory(branch_id);
CREATE INDEX idx_inventory_low_stock ON inventory(quantity, reorder_point) 
    WHERE quantity <= reorder_point;
CREATE INDEX idx_inventory_branch_product ON inventory(branch_id, product_id);

-- Row-Level Security
ALTER TABLE inventory ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation_inventory ON inventory
    FOR ALL
    USING (tenant_id = current_setting('app.tenant_id', TRUE)::UUID);

COMMENT ON TABLE inventory IS 'Stock actual de productos por sucursal';
COMMENT ON COLUMN inventory.reserved_quantity IS 'Cantidad reservada en ventas pendientes';
COMMENT ON COLUMN inventory.available_quantity IS 'Calculado: quantity - reserved_quantity';
```

---

#### Tabla: `inventory_movements` (Historial de Movimientos)

```sql
CREATE TABLE inventory_movements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
    branch_id UUID NOT NULL REFERENCES branches(id) ON DELETE RESTRICT,
    
    -- Tipo de movimiento
    movement_type VARCHAR(20) NOT NULL,
    
    -- Cantidades
    quantity DECIMAL(12, 3) NOT NULL,
    quantity_before DECIMAL(12, 3) NOT NULL,
    quantity_after DECIMAL(12, 3) NOT NULL,
    
    -- Precios
    unit_cost DECIMAL(12, 2),
    total_cost DECIMAL(12, 2),
    
    -- Referencias
    reference_type VARCHAR(50),
    reference_id UUID,
    
    -- Información adicional
    reason VARCHAR(255),
    notes TEXT,
    
    -- Batch/Lote (para productos que lo requieran)
    batch_number VARCHAR(50),
    expiry_date DATE,
    serial_number VARCHAR(100),
    
    -- Auditoría
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT check_movement_type 
        CHECK (movement_type IN (
            'purchase', 'sale', 'adjustment', 'transfer_out', 
            'transfer_in', 'return', 'damage', 'theft', 'recount'
        ))
);

-- Índices
CREATE INDEX idx_movements_tenant ON inventory_movements(tenant_id);
CREATE INDEX idx_movements_product ON inventory_movements(product_id);
CREATE INDEX idx_movements_branch ON inventory_movements(branch_id);
CREATE INDEX idx_movements_type ON inventory_movements(movement_type);
CREATE INDEX idx_movements_created ON inventory_movements(created_at DESC);
CREATE INDEX idx_movements_reference ON inventory_movements(reference_type, reference_id);
CREATE INDEX idx_movements_batch ON inventory_movements(batch_number) WHERE batch_number IS NOT NULL;

-- Particionamiento (opcional para producción)
-- CREATE TABLE inventory_movements_2026 PARTITION OF inventory_movements
--     FOR VALUES FROM ('2026-01-01') TO ('2027-01-01');

-- Row-Level Security
ALTER TABLE inventory_movements ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation_movements ON inventory_movements
    FOR ALL
    USING (tenant_id = current_setting('app.tenant_id', TRUE)::UUID);

COMMENT ON TABLE inventory_movements IS 'Historial completo de movimientos de inventario';
COMMENT ON COLUMN inventory_movements.movement_type IS 'Tipo: purchase, sale, adjustment, transfer, return, damage, theft, recount';
COMMENT ON COLUMN inventory_movements.reference_type IS 'Tipo de documento origen (sale, purchase_order, transfer, etc)';
```

---

#### Tabla: `transfers` (Transferencias entre Sucursales)

```sql
CREATE TABLE transfers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    
    -- Número de transferencia
    transfer_number VARCHAR(50) NOT NULL,
    
    -- Origen y destino
    from_branch_id UUID NOT NULL REFERENCES branches(id) ON DELETE RESTRICT,
    to_branch_id UUID NOT NULL REFERENCES branches(id) ON DELETE RESTRICT,
    
    -- Estado
    status VARCHAR(20) DEFAULT 'pending',
    
    -- Fechas
    requested_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    approved_date TIMESTAMP,
    shipped_date TIMESTAMP,
    received_date TIMESTAMP,
    
    -- Totales
    total_items INTEGER DEFAULT 0,
    total_cost DECIMAL(12, 2) DEFAULT 0,
    
    -- Notas
    reason TEXT,
    notes TEXT,
    
    -- Auditoría
    requested_by UUID REFERENCES users(id),
    approved_by UUID REFERENCES users(id),
    shipped_by UUID REFERENCES users(id),
    received_by UUID REFERENCES users(id),
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    UNIQUE(tenant_id, transfer_number),
    
    CONSTRAINT check_transfer_status 
        CHECK (status IN ('pending', 'approved', 'in_transit', 'completed', 'cancelled')),
    CONSTRAINT check_different_branches 
        CHECK (from_branch_id != to_branch_id)
);

-- Índices
CREATE INDEX idx_transfers_tenant ON transfers(tenant_id);
CREATE INDEX idx_transfers_from_branch ON transfers(from_branch_id);
CREATE INDEX idx_transfers_to_branch ON transfers(to_branch_id);
CREATE INDEX idx_transfers_status ON transfers(status);
CREATE INDEX idx_transfers_number ON transfers(tenant_id, transfer_number);
CREATE INDEX idx_transfers_dates ON transfers(requested_date DESC);

-- Row-Level Security
ALTER TABLE transfers ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation_transfers ON transfers
    FOR ALL
    USING (tenant_id = current_setting('app.tenant_id', TRUE)::UUID);

COMMENT ON TABLE transfers IS 'Transferencias de productos entre sucursales';
```

---

#### Tabla: `transfer_items` (Detalle de Transferencias)

```sql
CREATE TABLE transfer_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    transfer_id UUID NOT NULL REFERENCES transfers(id) ON DELETE CASCADE,
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
    
    -- Cantidades
    quantity_requested DECIMAL(12, 3) NOT NULL,
    quantity_shipped DECIMAL(12, 3),
    quantity_received DECIMAL(12, 3),
    
    -- Precios
    unit_cost DECIMAL(12, 2),
    total_cost DECIMAL(12, 2),
    
    -- Información adicional
    batch_number VARCHAR(50),
    expiry_date DATE,
    notes TEXT,
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT check_quantities_positive CHECK (
        quantity_requested > 0 AND
        (quantity_shipped IS NULL OR quantity_shipped >= 0) AND
        (quantity_received IS NULL OR quantity_received >= 0)
    )
);

-- Índices
CREATE INDEX idx_transfer_items_transfer ON transfer_items(transfer_id);
CREATE INDEX idx_transfer_items_product ON transfer_items(product_id);

COMMENT ON TABLE transfer_items IS 'Productos incluidos en cada transferencia';
```

---

### 3.5 CLIENTES

#### Tabla: `customers` (Clientes)

```sql
CREATE TABLE customers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    
    -- Identificación
    customer_number VARCHAR(50),
    
    -- Información personal
    first_name VARCHAR(100),
    last_name VARCHAR(100),
    company_name VARCHAR(255),
    
    -- Contacto
    email VARCHAR(255),
    phone VARCHAR(20),
    mobile VARCHAR(20),
    
    -- Dirección
    address TEXT,
    city VARCHAR(100),
    state VARCHAR(100),
    country VARCHAR(2) DEFAULT 'MX',
    postal_code VARCHAR(10),
    
    -- Información fiscal
    tax_id VARCHAR(50),
    tax_name VARCHAR(255),
    
    -- Programa de lealtad
    loyalty_points INTEGER DEFAULT 0,
    loyalty_tier VARCHAR(20) DEFAULT 'regular',
    
    -- Estado
    is_active BOOLEAN DEFAULT TRUE,
    
    -- Preferencias
    preferred_payment_method VARCHAR(20),
    notes TEXT,
    
    -- Estadísticas
    total_purchases DECIMAL(12, 2) DEFAULT 0,
    total_visits INTEGER DEFAULT 0,
    last_purchase_date TIMESTAMP,
    
    -- Campos personalizados
    custom_fields JSONB DEFAULT '{}',
    
    -- Metadata
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP,
    
    CONSTRAINT check_loyalty_tier 
        CHECK (loyalty_tier IN ('regular', 'silver', 'gold', 'platinum'))
);

-- Índices
CREATE INDEX idx_customers_tenant ON customers(tenant_id);
CREATE INDEX idx_customers_number ON customers(tenant_id, customer_number);
CREATE INDEX idx_customers_email ON customers(email) WHERE email IS NOT NULL;
CREATE INDEX idx_customers_phone ON customers(phone) WHERE phone IS NOT NULL;
CREATE INDEX idx_customers_name ON customers USING gin(
    (first_name || ' ' || last_name) gin_trgm_ops
);
CREATE INDEX idx_customers_company ON customers USING gin(company_name gin_trgm_ops);
CREATE INDEX idx_customers_active ON customers(is_active) WHERE is_active = TRUE;

-- Row-Level Security
ALTER TABLE customers ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation_customers ON customers
    FOR ALL
    USING (tenant_id = current_setting('app.tenant_id', TRUE)::UUID);

COMMENT ON TABLE customers IS 'Clientes del negocio';
COMMENT ON COLUMN customers.loyalty_points IS 'Puntos acumulados en programa de lealtad';
```

---

**(Continuaré con las tablas de Punto de Venta, Suscripciones, Auditoría y scripts en el siguiente mensaje debido al límite de caracteres)**

¿Quieres que continúe con:
1. Las tablas restantes (POS, Suscripciones, Auditoría)?
2. Los scripts SQL completos?
3. El código para herramientas de diagramado (dbdiagram.io, draw.io, Mermaid)?