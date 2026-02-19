# PLAN DE IMPLEMENTACIÓN DE BASE DE DATOS POR FASES
## Sistema de Inventario y Punto de Venta SaaS

**Versión:** 1.0  
**Fecha:** Febrero 2026  
**Total de Fases:** 8 fases (basadas en los 17 módulos)

---

## ESTRATEGIA DE IMPLEMENTACIÓN

### Principio: Desarrollo Incremental

Vamos a implementar la base de datos en **8 fases** que agrupan los 17 módulos de forma lógica:

1. **Fase 1:** Autenticación y Seguridad (Módulo 1)
2. **Fase 2:** Organización y Roles (Módulos 2-3)
3. **Fase 3:** Catálogo de Productos (Módulos 4-5)
4. **Fase 4:** Inventario (Módulos 6-8)
5. **Fase 5:** Clientes y CRM (Módulo 9)
6. **Fase 6:** Punto de Venta (Módulos 10-12)
7. **Fase 7:** Reportes y Analytics (Módulos 13-15)
8. **Fase 8:** Funcionalidades Avanzadas (Módulos 16-17)

---

## FASE 1: AUTENTICACIÓN Y SEGURIDAD
**Módulo 1: Autenticación y Seguridad**  
**Duración estimada:** 2 semanas  
**Prioridad:** CRÍTICA ⭐⭐⭐

### Tablas a Crear

#### 1.1 Tabla: `tenants` (Negocios)
```sql
CREATE TABLE tenants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    
    -- Información básica
    name VARCHAR(255) NOT NULL,
    slug VARCHAR(100) UNIQUE NOT NULL,
    email VARCHAR(255) NOT NULL,
    
    -- Estado
    is_active BOOLEAN DEFAULT TRUE,
    subscription_status VARCHAR(20) DEFAULT 'trial',
    trial_ends_at TIMESTAMP,
    
    -- Timestamps
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP
);
```

**Campos mínimos para empezar:**
- id, name, slug, email, is_active, created_at

**Campos que agregaremos después:**
- Información completa de contacto
- Logo y branding
- Configuración avanzada

---

#### 1.2 Tabla: `users` (Usuarios)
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
    
    -- Estado
    is_active BOOLEAN DEFAULT TRUE,
    is_superuser BOOLEAN DEFAULT FALSE,
    email_verified BOOLEAN DEFAULT FALSE,
    
    -- Seguridad
    last_login_at TIMESTAMP,
    failed_login_attempts INTEGER DEFAULT 0,
    locked_until TIMESTAMP,
    
    -- Timestamps
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    UNIQUE(tenant_id, email)
);
```

**Índices:**
```sql
CREATE INDEX idx_users_tenant ON users(tenant_id);
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_active ON users(is_active) WHERE is_active = TRUE;
```

**Row-Level Security:**
```sql
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation_users ON users
    FOR ALL
    USING (tenant_id = current_setting('app.tenant_id', TRUE)::UUID);
```

---

#### 1.3 Tabla: `user_sessions` (Sesiones JWT)
```sql
CREATE TABLE user_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    
    -- Token
    refresh_token TEXT UNIQUE NOT NULL,
    
    -- Información
    ip_address INET,
    user_agent TEXT,
    
    -- Estado
    is_active BOOLEAN DEFAULT TRUE,
    revoked BOOLEAN DEFAULT FALSE,
    revoked_at TIMESTAMP,
    
    -- Expiración
    expires_at TIMESTAMP NOT NULL,
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

**Índices:**
```sql
CREATE INDEX idx_sessions_user ON user_sessions(user_id);
CREATE UNIQUE INDEX idx_sessions_token ON user_sessions(refresh_token);
CREATE INDEX idx_sessions_active ON user_sessions(is_active) WHERE is_active = TRUE;
```

---

#### 1.4 Tabla: `password_reset_tokens` (Tokens de Recuperación)
```sql
CREATE TABLE password_reset_tokens (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    
    -- Token
    token VARCHAR(255) UNIQUE NOT NULL,
    
    -- Estado
    used BOOLEAN DEFAULT FALSE,
    used_at TIMESTAMP,
    
    -- Expiración
    expires_at TIMESTAMP NOT NULL,
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

**Índices:**
```sql
CREATE INDEX idx_password_reset_user ON password_reset_tokens(user_id);
CREATE INDEX idx_password_reset_token ON password_reset_tokens(token);
```

---

#### 1.5 Tabla: `failed_login_attempts` (Intentos Fallidos)
```sql
CREATE TABLE failed_login_attempts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    
    email VARCHAR(255) NOT NULL,
    ip_address INET NOT NULL,
    user_agent TEXT,
    failure_reason VARCHAR(100),
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

**Índices:**
```sql
CREATE INDEX idx_failed_logins_email ON failed_login_attempts(email);
CREATE INDEX idx_failed_logins_ip ON failed_login_attempts(ip_address);
CREATE INDEX idx_failed_logins_created ON failed_login_attempts(created_at DESC);
```

---

### Endpoints del Backend (Módulo 1)

✅ **Implementar:**
- `POST /api/auth/register` - Registro de usuario
- `POST /api/auth/login` - Iniciar sesión
- `POST /api/auth/refresh` - Renovar token
- `POST /api/auth/logout` - Cerrar sesión
- `POST /api/auth/forgot-password` - Solicitar recuperación
- `POST /api/auth/reset-password` - Cambiar contraseña
- `PUT /api/auth/change-password` - Cambiar contraseña (autenticado)
- `POST /api/auth/verify-email` - Verificar email
- `POST /api/auth/unlock-account` - Desbloquear cuenta
- `GET /api/auth/sessions` - Listar sesiones activas
- `DELETE /api/auth/sessions/:id` - Cerrar sesión específica

### Frontend del Módulo 1

✅ **Implementar:**
- Pantalla de login
- Pantalla de registro (solo Super Admin)
- Formulario de recuperación de contraseña
- Formulario de cambio de contraseña
- Página de "cuenta bloqueada"
- Indicador de sesión activa
- Manejo de tokens en localStorage/cookies
- Auto-logout por inactividad (30 minutos)

---

### Funciones y Triggers de Fase 1

#### Trigger: Auto-actualizar `updated_at`
```sql
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_tenants_updated_at
    BEFORE UPDATE ON tenants
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_users_updated_at
    BEFORE UPDATE ON users
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();
```

#### Trigger: Bloquear cuenta después de 5 intentos
```sql
CREATE OR REPLACE FUNCTION check_failed_login_attempts()
RETURNS TRIGGER AS $$
DECLARE
    attempt_count INTEGER;
BEGIN
    -- Contar intentos en los últimos 15 minutos
    SELECT COUNT(*) INTO attempt_count
    FROM failed_login_attempts
    WHERE email = NEW.email
    AND created_at > NOW() - INTERVAL '15 minutes';
    
    -- Si hay 5 o más intentos, bloquear usuario
    IF attempt_count >= 5 THEN
        UPDATE users
        SET locked_until = NOW() + INTERVAL '30 minutes',
            failed_login_attempts = attempt_count
        WHERE email = NEW.email;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER check_login_attempts
    AFTER INSERT ON failed_login_attempts
    FOR EACH ROW
    EXECUTE FUNCTION check_failed_login_attempts();
```

---

### Testing de Fase 1

**Tests a implementar:**
1. ✅ Registro de nuevo tenant y usuario
2. ✅ Login exitoso genera tokens
3. ✅ Login con credenciales incorrectas incrementa contador
4. ✅ Cuenta se bloquea después de 5 intentos fallidos
5. ✅ Refresh token renueva access token
6. ✅ Logout revoca refresh token
7. ✅ Password reset token funciona
8. ✅ Sesiones expiradas se marcan como inactivas
9. ✅ Row-Level Security aísla datos por tenant
10. ✅ Email de verificación funciona

---

## FASE 2: ORGANIZACIÓN Y ROLES
**Módulos 2-3: Multi-sucursal y Gestión de Usuarios**  
**Duración estimada:** 2 semanas  
**Prioridad:** ALTA ⭐⭐

### Dependencias
- ✅ Fase 1 completada (tenants, users)

### Tablas a Crear

#### 2.1 Tabla: `branches` (Sucursales)
```sql
CREATE TABLE branches (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    
    -- Información básica
    name VARCHAR(255) NOT NULL,
    code VARCHAR(50) NOT NULL,
    
    -- Ubicación
    address TEXT NOT NULL,
    city VARCHAR(100),
    state VARCHAR(100),
    country VARCHAR(2) DEFAULT 'MX',
    
    -- Contacto
    email VARCHAR(255),
    phone VARCHAR(20),
    
    -- Estado
    is_active BOOLEAN DEFAULT TRUE,
    is_main BOOLEAN DEFAULT FALSE,
    
    -- Timestamps
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP,
    
    UNIQUE(tenant_id, code)
);
```

**Índices:**
```sql
CREATE INDEX idx_branches_tenant ON branches(tenant_id);
CREATE INDEX idx_branches_active ON branches(is_active) WHERE is_active = TRUE;
```

**Row-Level Security:**
```sql
ALTER TABLE branches ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation_branches ON branches
    FOR ALL
    USING (tenant_id = current_setting('app.tenant_id', TRUE)::UUID);
```

---

#### 2.2 Tabla: `roles` (Roles del Sistema)
```sql
CREATE TABLE roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    
    name VARCHAR(50) UNIQUE NOT NULL,
    display_name VARCHAR(100) NOT NULL,
    description TEXT,
    hierarchy_level INTEGER NOT NULL,
    is_system_role BOOLEAN DEFAULT TRUE,
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

**Seed de roles:**
```sql
INSERT INTO roles (name, display_name, description, hierarchy_level) VALUES
('super_admin', 'Super Administrador', 'Admin de la plataforma', 1),
('owner', 'Dueño', 'Propietario del negocio', 3),
('general_manager', 'Gerente General', 'Gerente general', 4),
('branch_manager', 'Gerente de Sucursal', 'Gerente de sucursal', 5),
('supervisor', 'Supervisor', 'Supervisor de turno', 6),
('cashier', 'Cajero', 'Operador de POS', 7),
('staff', 'Personal', 'Personal general', 8);
```

---

#### 2.3 Tabla: `permissions` (Permisos)
```sql
CREATE TABLE permissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    
    name VARCHAR(100) UNIQUE NOT NULL,
    category VARCHAR(50) NOT NULL,
    display_name VARCHAR(100) NOT NULL,
    description TEXT,
    risk_level VARCHAR(20) DEFAULT 'low',
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

**Seed de permisos (76 permisos):**
```sql
-- Se insertarán todos los permisos según el listado completo
-- Categorías: tenants, users, branches, products, inventory, sales, customers, reports, settings
```

---

#### 2.4 Tabla: `role_permissions` (Relación Roles-Permisos)
```sql
CREATE TABLE role_permissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    role_id UUID NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
    permission_id UUID NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    UNIQUE(role_id, permission_id)
);
```

---

#### 2.5 Tabla: `user_roles` (Asignación de Roles)
```sql
CREATE TABLE user_roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role_id UUID NOT NULL REFERENCES roles(id) ON DELETE RESTRICT,
    
    -- Alcance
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
```

---

#### 2.6 Tabla: `tenant_configuration` (Configuración)
```sql
CREATE TABLE tenant_configuration (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID UNIQUE NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    
    -- Tipo de negocio
    business_type VARCHAR(50) NOT NULL DEFAULT 'retail',
    
    -- Features
    enable_inventory BOOLEAN DEFAULT TRUE,
    enable_customers BOOLEAN DEFAULT TRUE,
    
    -- Impuestos
    default_tax_rate DECIMAL(5, 2) DEFAULT 0.00,
    tax_included_in_price BOOLEAN DEFAULT TRUE,
    
    -- Moneda
    currency VARCHAR(3) DEFAULT 'MXN',
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

---

### Endpoints del Backend (Módulos 2-3)

#### Módulo 2: Multi-sucursal
- `GET /api/branches` - Listar sucursales
- `POST /api/branches` - Crear sucursal
- `GET /api/branches/:id` - Obtener sucursal
- `PUT /api/branches/:id` - Actualizar sucursal
- `DELETE /api/branches/:id` - Eliminar sucursal

#### Módulo 3: Gestión de Usuarios
- `GET /api/users` - Listar usuarios
- `POST /api/users` - Crear usuario
- `GET /api/users/:id` - Obtener usuario
- `PUT /api/users/:id` - Actualizar usuario
- `DELETE /api/users/:id` - Eliminar usuario
- `POST /api/users/:id/roles` - Asignar rol
- `DELETE /api/users/:id/roles/:roleId` - Quitar rol
- `GET /api/roles` - Listar roles
- `GET /api/permissions` - Listar permisos

---

## FASE 3: CATÁLOGO DE PRODUCTOS
**Módulos 4-5: Categorías y Productos**  
**Duración estimada:** 1.5 semanas  
**Prioridad:** ALTA ⭐⭐

### Dependencias
- ✅ Fase 1 completada (tenants)
- ✅ Fase 2 completada (branches)

### Tablas a Crear

#### 3.1 Tabla: `product_categories` (Categorías)
```sql
CREATE TABLE product_categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    parent_id UUID REFERENCES product_categories(id) ON DELETE SET NULL,
    
    name VARCHAR(255) NOT NULL,
    slug VARCHAR(255) NOT NULL,
    description TEXT,
    
    is_active BOOLEAN DEFAULT TRUE,
    display_order INTEGER DEFAULT 0,
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP,
    
    UNIQUE(tenant_id, slug)
);
```

---

#### 3.2 Tabla: `products` (Productos)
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
    
    -- Tipo
    product_type VARCHAR(20) DEFAULT 'physical',
    
    -- Precios
    base_price DECIMAL(12, 2) NOT NULL,
    cost_price DECIMAL(12, 2),
    
    -- Impuestos
    tax_rate DECIMAL(5, 2) DEFAULT 0.00,
    tax_included BOOLEAN DEFAULT TRUE,
    
    -- Inventario
    requires_inventory BOOLEAN DEFAULT TRUE,
    unit_of_measure VARCHAR(20) DEFAULT 'unit',
    
    -- Estado
    is_active BOOLEAN DEFAULT TRUE,
    
    -- Timestamps
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP,
    
    UNIQUE(tenant_id, sku)
);
```

---

#### 3.3 Tabla: `branch_product_prices` (Precios por Sucursal)
```sql
CREATE TABLE branch_product_prices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    branch_id UUID NOT NULL REFERENCES branches(id) ON DELETE CASCADE,
    
    price DECIMAL(12, 2) NOT NULL,
    cost_price DECIMAL(12, 2),
    
    valid_from TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    valid_until TIMESTAMP,
    is_active BOOLEAN DEFAULT TRUE,
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    UNIQUE(product_id, branch_id, valid_from)
);
```

---

### Endpoints del Backend (Módulos 4-5)

#### Módulo 4: Categorías
- `GET /api/categories` - Listar categorías
- `POST /api/categories` - Crear categoría
- `GET /api/categories/:id` - Obtener categoría
- `PUT /api/categories/:id` - Actualizar categoría
- `DELETE /api/categories/:id` - Eliminar categoría

#### Módulo 5: Productos
- `GET /api/products` - Listar productos
- `POST /api/products` - Crear producto
- `GET /api/products/:id` - Obtener producto
- `PUT /api/products/:id` - Actualizar producto
- `DELETE /api/products/:id` - Eliminar producto
- `GET /api/products/search` - Buscar por nombre/SKU/barcode
- `POST /api/products/bulk-import` - Importación masiva (CSV)

---

## FASE 4: INVENTARIO
**Módulos 6-8: Gestión de Inventario**  
**Duración estimada:** 2 semanas  
**Prioridad:** ALTA ⭐⭐

### Dependencias
- ✅ Fase 3 completada (products, branches)

### Tablas a Crear

#### 4.1 Tabla: `inventory` (Stock Actual)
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
    
    -- Ubicación
    warehouse_location VARCHAR(100),
    
    -- Alertas
    reorder_point DECIMAL(12, 3),
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    UNIQUE(product_id, branch_id)
);
```

---

#### 4.2 Tabla: `inventory_movements` (Movimientos)
```sql
CREATE TABLE inventory_movements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
    branch_id UUID NOT NULL REFERENCES branches(id) ON DELETE RESTRICT,
    
    -- Tipo
    movement_type VARCHAR(20) NOT NULL,
    
    -- Cantidades
    quantity DECIMAL(12, 3) NOT NULL,
    quantity_before DECIMAL(12, 3) NOT NULL,
    quantity_after DECIMAL(12, 3) NOT NULL,
    
    -- Costos
    unit_cost DECIMAL(12, 2),
    total_cost DECIMAL(12, 2),
    
    -- Referencias
    reference_type VARCHAR(50),
    reference_id UUID,
    reason VARCHAR(255),
    
    -- Auditoría
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

---

#### 4.3 Tabla: `transfers` (Transferencias)
```sql
CREATE TABLE transfers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    
    transfer_number VARCHAR(50) NOT NULL,
    
    from_branch_id UUID NOT NULL REFERENCES branches(id) ON DELETE RESTRICT,
    to_branch_id UUID NOT NULL REFERENCES branches(id) ON DELETE RESTRICT,
    
    status VARCHAR(20) DEFAULT 'pending',
    
    requested_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    approved_date TIMESTAMP,
    shipped_date TIMESTAMP,
    received_date TIMESTAMP,
    
    total_items INTEGER DEFAULT 0,
    total_cost DECIMAL(12, 2) DEFAULT 0,
    
    requested_by UUID REFERENCES users(id),
    approved_by UUID REFERENCES users(id),
    shipped_by UUID REFERENCES users(id),
    received_by UUID REFERENCES users(id),
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    UNIQUE(tenant_id, transfer_number)
);
```

---

#### 4.4 Tabla: `transfer_items` (Detalle de Transferencias)
```sql
CREATE TABLE transfer_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    transfer_id UUID NOT NULL REFERENCES transfers(id) ON DELETE CASCADE,
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
    
    quantity_requested DECIMAL(12, 3) NOT NULL,
    quantity_shipped DECIMAL(12, 3),
    quantity_received DECIMAL(12, 3),
    
    unit_cost DECIMAL(12, 2),
    total_cost DECIMAL(12, 2),
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

---

### Triggers Importantes de Fase 4

#### Trigger: Actualizar inventario al completar transferencia
```sql
CREATE OR REPLACE FUNCTION update_inventory_on_transfer_complete()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.status = 'completed' AND OLD.status != 'completed' THEN
        -- Aquí iría la lógica de actualización
        -- (Se implementará en el backend por simplicidad)
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;
```

---

## FASE 5: CLIENTES Y CRM
**Módulo 9: Gestión de Clientes**  
**Duración estimada:** 1 semana  
**Prioridad:** MEDIA ⭐

### Dependencias
- ✅ Fase 1 completada (tenants)

### Tablas a Crear

#### 5.1 Tabla: `customers` (Clientes)
```sql
CREATE TABLE customers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    
    customer_number VARCHAR(50),
    
    -- Información personal
    first_name VARCHAR(100),
    last_name VARCHAR(100),
    company_name VARCHAR(255),
    
    -- Contacto
    email VARCHAR(255),
    phone VARCHAR(20),
    
    -- Dirección
    address TEXT,
    city VARCHAR(100),
    
    -- Lealtad
    loyalty_points INTEGER DEFAULT 0,
    loyalty_tier VARCHAR(20) DEFAULT 'regular',
    
    -- Estado
    is_active BOOLEAN DEFAULT TRUE,
    
    -- Estadísticas
    total_purchases DECIMAL(12, 2) DEFAULT 0,
    total_visits INTEGER DEFAULT 0,
    last_purchase_date TIMESTAMP,
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP
);
```

---

## FASE 6: PUNTO DE VENTA
**Módulos 10-12: Sistema POS Completo**  
**Duración estimada:** 3 semanas  
**Prioridad:** CRÍTICA ⭐⭐⭐

### Dependencias
- ✅ Fase 4 completada (inventory)
- ✅ Fase 5 completada (customers)

### Tablas a Crear

#### 6.1 Tabla: `pos_sessions` (Sesiones de Caja)
```sql
CREATE TABLE pos_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    branch_id UUID NOT NULL REFERENCES branches(id) ON DELETE RESTRICT,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    
    session_number VARCHAR(50) NOT NULL,
    status VARCHAR(20) DEFAULT 'open',
    
    opening_cash DECIMAL(12, 2) NOT NULL DEFAULT 0,
    expected_cash DECIMAL(12, 2) DEFAULT 0,
    actual_cash DECIMAL(12, 2),
    cash_difference DECIMAL(12, 2),
    
    total_sales DECIMAL(12, 2) DEFAULT 0,
    number_of_transactions INTEGER DEFAULT 0,
    
    opened_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    closed_at TIMESTAMP,
    closed_by UUID REFERENCES users(id),
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    UNIQUE(tenant_id, session_number)
);
```

---

#### 6.2 Tabla: `sales` (Ventas)
```sql
CREATE TABLE sales (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    branch_id UUID NOT NULL REFERENCES branches(id) ON DELETE RESTRICT,
    pos_session_id UUID REFERENCES pos_sessions(id) ON DELETE SET NULL,
    customer_id UUID REFERENCES customers(id) ON DELETE SET NULL,
    
    sale_number VARCHAR(50) NOT NULL,
    ticket_number VARCHAR(50) NOT NULL,
    
    status VARCHAR(20) DEFAULT 'completed',
    
    subtotal DECIMAL(12, 2) NOT NULL,
    tax_amount DECIMAL(12, 2) DEFAULT 0,
    discount_amount DECIMAL(12, 2) DEFAULT 0,
    total DECIMAL(12, 2) NOT NULL,
    
    created_by UUID NOT NULL REFERENCES users(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    UNIQUE(tenant_id, sale_number),
    UNIQUE(tenant_id, ticket_number)
);
```

---

#### 6.3 Tabla: `sale_items` (Productos Vendidos)
```sql
CREATE TABLE sale_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sale_id UUID NOT NULL REFERENCES sales(id) ON DELETE CASCADE,
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
    
    product_name VARCHAR(255) NOT NULL,
    product_sku VARCHAR(50) NOT NULL,
    
    quantity DECIMAL(12, 3) NOT NULL,
    unit_price DECIMAL(12, 2) NOT NULL,
    subtotal DECIMAL(12, 2) NOT NULL,
    tax_amount DECIMAL(12, 2) DEFAULT 0,
    total DECIMAL(12, 2) NOT NULL,
    
    unit_cost DECIMAL(12, 2),
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

---

#### 6.4 Tabla: `payments` (Pagos)
```sql
CREATE TABLE payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sale_id UUID NOT NULL REFERENCES sales(id) ON DELETE CASCADE,
    
    payment_method VARCHAR(50) NOT NULL,
    amount DECIMAL(12, 2) NOT NULL,
    
    reference_number VARCHAR(100),
    card_last_digits VARCHAR(4),
    change_amount DECIMAL(12, 2) DEFAULT 0,
    
    status VARCHAR(20) DEFAULT 'completed',
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

---

#### 6.5 Tabla: `cash_movements` (Movimientos de Efectivo)
```sql
CREATE TABLE cash_movements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    pos_session_id UUID NOT NULL REFERENCES pos_sessions(id) ON DELETE CASCADE,
    
    movement_type VARCHAR(20) NOT NULL,
    amount DECIMAL(12, 2) NOT NULL,
    reason VARCHAR(255) NOT NULL,
    
    authorized_by UUID REFERENCES users(id),
    created_by UUID NOT NULL REFERENCES users(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

---

### Trigger CRÍTICO: Actualizar inventario en venta

```sql
CREATE OR REPLACE FUNCTION update_inventory_after_sale()
RETURNS TRIGGER AS $$
DECLARE
    v_branch_id UUID;
    v_tenant_id UUID;
    v_quantity_before DECIMAL(12,3);
    v_quantity_after DECIMAL(12,3);
BEGIN
    SELECT branch_id, tenant_id INTO v_branch_id, v_tenant_id
    FROM sales WHERE id = NEW.sale_id;
    
    SELECT quantity INTO v_quantity_before
    FROM inventory
    WHERE product_id = NEW.product_id AND branch_id = v_branch_id;
    
    UPDATE inventory
    SET quantity = quantity - NEW.quantity
    WHERE product_id = NEW.product_id AND branch_id = v_branch_id;
    
    SELECT quantity INTO v_quantity_after
    FROM inventory
    WHERE product_id = NEW.product_id AND branch_id = v_branch_id;
    
    INSERT INTO inventory_movements (
        tenant_id, product_id, branch_id,
        movement_type, quantity,
        quantity_before, quantity_after,
        unit_cost, total_cost,
        reference_type, reference_id,
        created_by
    )
    SELECT 
        v_tenant_id, NEW.product_id, v_branch_id,
        'sale', NEW.quantity,
        v_quantity_before, v_quantity_after,
        NEW.unit_cost, NEW.unit_cost * NEW.quantity,
        'sale', NEW.sale_id,
        s.created_by
    FROM sales s WHERE s.id = NEW.sale_id;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_inventory_on_sale
    AFTER INSERT ON sale_items
    FOR EACH ROW
    EXECUTE FUNCTION update_inventory_after_sale();
```

---

## FASE 7: REPORTES Y ANALYTICS
**Módulos 13-15: Sistema de Reportes**  
**Duración estimada:** 2 semanas  
**Prioridad:** MEDIA ⭐

### Dependencias
- ✅ Fase 6 completada (sales completo)

### Tablas a Crear

#### 7.1 Tabla: `audit_logs` (Auditoría)
```sql
CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    
    action VARCHAR(100) NOT NULL,
    resource_type VARCHAR(50) NOT NULL,
    resource_id UUID,
    
    ip_address INET,
    old_values JSONB,
    new_values JSONB,
    
    status VARCHAR(20) DEFAULT 'success',
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

---

### Vistas para Reportes

#### Vista: Productos con Stock
```sql
CREATE OR REPLACE VIEW v_products_with_stock AS
SELECT 
    p.id,
    p.tenant_id,
    p.name,
    p.sku,
    p.base_price,
    b.id AS branch_id,
    b.name AS branch_name,
    COALESCE(i.quantity, 0) AS quantity,
    COALESCE(i.available_quantity, 0) AS available_quantity,
    CASE 
        WHEN i.quantity IS NULL THEN 'no_stock'
        WHEN i.quantity <= 0 THEN 'out_of_stock'
        WHEN i.quantity <= i.reorder_point THEN 'low_stock'
        ELSE 'in_stock'
    END AS stock_status
FROM products p
CROSS JOIN branches b
LEFT JOIN inventory i ON p.id = i.product_id AND b.id = i.branch_id
WHERE p.is_active = TRUE
AND p.requires_inventory = TRUE
AND p.tenant_id = b.tenant_id;
```

---

## FASE 8: FUNCIONALIDADES AVANZADAS
**Módulos 16-17: Suscripciones y Personalización**  
**Duración estimada:** 2 semanas  
**Prioridad:** BAJA (puede posponerse)

### Tablas a Crear

#### 8.1 Tabla: `subscription_plans` (Planes)
```sql
CREATE TABLE subscription_plans (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    
    name VARCHAR(50) UNIQUE NOT NULL,
    display_name VARCHAR(100) NOT NULL,
    
    max_branches INTEGER DEFAULT -1,
    max_users INTEGER DEFAULT -1,
    
    price_monthly DECIMAL(10, 2) NOT NULL,
    price_yearly DECIMAL(10, 2) NOT NULL,
    
    features JSONB DEFAULT '[]',
    is_active BOOLEAN DEFAULT TRUE,
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

---

#### 8.2 Tabla: `subscriptions` (Suscripciones)
```sql
CREATE TABLE subscriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID UNIQUE NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    plan_id UUID NOT NULL REFERENCES subscription_plans(id) ON DELETE RESTRICT,
    
    status VARCHAR(20) DEFAULT 'active',
    billing_cycle VARCHAR(20) DEFAULT 'monthly',
    
    current_period_start DATE NOT NULL,
    current_period_end DATE NOT NULL,
    
    price DECIMAL(10, 2) NOT NULL,
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

---

#### 8.3 Tabla: `custom_fields` (Campos Personalizados)
```sql
CREATE TABLE custom_fields (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    
    entity_type VARCHAR(50) NOT NULL,
    field_name VARCHAR(100) NOT NULL,
    field_label VARCHAR(255) NOT NULL,
    field_type VARCHAR(20) NOT NULL,
    
    options JSONB DEFAULT '[]',
    is_required BOOLEAN DEFAULT FALSE,
    is_active BOOLEAN DEFAULT TRUE,
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    UNIQUE(tenant_id, entity_type, field_name)
);
```

---

#### 8.4 Tabla: `custom_field_values` (Valores)
```sql
CREATE TABLE custom_field_values (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    custom_field_id UUID NOT NULL REFERENCES custom_fields(id) ON DELETE CASCADE,
    
    entity_type VARCHAR(50) NOT NULL,
    entity_id UUID NOT NULL,
    value TEXT,
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    UNIQUE(custom_field_id, entity_id)
);
```

---

## RESUMEN DE IMPLEMENTACIÓN POR FASES

### Cronograma General

| Fase | Módulos | Tablas | Duración | Prioridad |
|------|---------|--------|----------|-----------|
| **1** | Autenticación (1) | 5 tablas | 2 semanas | ⭐⭐⭐ CRÍTICA |
| **2** | Multi-sucursal y Usuarios (2-3) | 6 tablas | 2 semanas | ⭐⭐ ALTA |
| **3** | Catálogo (4-5) | 3 tablas | 1.5 semanas | ⭐⭐ ALTA |
| **4** | Inventario (6-8) | 4 tablas | 2 semanas | ⭐⭐ ALTA |
| **5** | Clientes (9) | 1 tabla | 1 semana | ⭐ MEDIA |
| **6** | Punto de Venta (10-12) | 5 tablas | 3 semanas | ⭐⭐⭐ CRÍTICA |
| **7** | Reportes (13-15) | 1 tabla + vistas | 2 semanas | ⭐ MEDIA |
| **8** | Avanzado (16-17) | 4 tablas | 2 semanas | BAJA |

**Total:** 31 tablas en ~15.5 semanas (aproximadamente 4 meses)

---

## ORDEN RECOMENDADO DE IMPLEMENTACIÓN

### MVP (Producto Mínimo Viable) - 8 semanas
```
Fase 1 → Fase 2 → Fase 3 → Fase 4 → Fase 6 (sin fase 5)
```

**Con esto tendrías:**
- ✅ Sistema de login funcional
- ✅ Gestión de sucursales y usuarios
- ✅ Catálogo de productos
- ✅ Control de inventario
- ✅ Punto de venta completo

### Versión Completa - 15.5 semanas
```
Fase 1 → Fase 2 → Fase 3 → Fase 4 → Fase 5 → Fase 6 → Fase 7 → Fase 8
```

---

## PRÓXIMOS PASOS

**Para comenzar Fase 1:**

1. ✅ Crear archivo SQL de Fase 1
2. ✅ Ejecutar script en PostgreSQL
3. ✅ Crear modelos de Django para Fase 1
4. ✅ Crear endpoints del backend
5. ✅ Crear pantallas del frontend
6. ✅ Testing completo
7. ✅ Pasar a Fase 2

---

¿Quieres que:
1. **Cree el script SQL completo de FASE 1** listo para ejecutar?
2. **Genere los modelos de Django para FASE 1**?
3. **Explique alguna fase en específico**?