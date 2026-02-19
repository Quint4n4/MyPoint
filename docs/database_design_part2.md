# DISEÑO DE BASE DE DATOS - PARTE 2
## Tablas de POS, Suscripciones, Auditoría y Scripts

---

## CONTINUACIÓN: TABLAS DEL SISTEMA

### 3.6 PUNTO DE VENTA (POS)

#### Tabla: `pos_sessions` (Sesiones de Caja)

```sql
CREATE TABLE pos_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    branch_id UUID NOT NULL REFERENCES branches(id) ON DELETE RESTRICT,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    
    -- Número de sesión
    session_number VARCHAR(50) NOT NULL,
    
    -- Estado
    status VARCHAR(20) DEFAULT 'open',
    
    -- Efectivo
    opening_cash DECIMAL(12, 2) NOT NULL DEFAULT 0,
    expected_cash DECIMAL(12, 2) DEFAULT 0,
    actual_cash DECIMAL(12, 2),
    cash_difference DECIMAL(12, 2),
    
    -- Totales
    total_sales DECIMAL(12, 2) DEFAULT 0,
    total_refunds DECIMAL(12, 2) DEFAULT 0,
    total_cash_in DECIMAL(12, 2) DEFAULT 0,
    total_cash_out DECIMAL(12, 2) DEFAULT 0,
    number_of_transactions INTEGER DEFAULT 0,
    
    -- Fechas
    opened_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    closed_at TIMESTAMP,
    
    -- Cierre
    closed_by UUID REFERENCES users(id),
    closing_notes TEXT,
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    UNIQUE(tenant_id, session_number),
    
    CONSTRAINT check_session_status 
        CHECK (status IN ('open', 'suspended', 'closed'))
);

-- Índices
CREATE INDEX idx_pos_sessions_tenant ON pos_sessions(tenant_id);
CREATE INDEX idx_pos_sessions_branch ON pos_sessions(branch_id);
CREATE INDEX idx_pos_sessions_user ON pos_sessions(user_id);
CREATE INDEX idx_pos_sessions_status ON pos_sessions(status);
CREATE INDEX idx_pos_sessions_opened ON pos_sessions(opened_at DESC);

-- Row-Level Security
ALTER TABLE pos_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation_pos_sessions ON pos_sessions
    FOR ALL
    USING (tenant_id = current_setting('app.tenant_id', TRUE)::UUID);

COMMENT ON TABLE pos_sessions IS 'Sesiones de caja (turnos de cajeros)';
COMMENT ON COLUMN pos_sessions.cash_difference IS 'Diferencia entre efectivo esperado y real (calculado al cierre)';
```

---

#### Tabla: `cash_movements` (Movimientos de Efectivo)

```sql
CREATE TABLE cash_movements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    pos_session_id UUID NOT NULL REFERENCES pos_sessions(id) ON DELETE CASCADE,
    
    -- Tipo de movimiento
    movement_type VARCHAR(20) NOT NULL,
    
    -- Monto
    amount DECIMAL(12, 2) NOT NULL,
    
    -- Información
    reason VARCHAR(255) NOT NULL,
    notes TEXT,
    
    -- Autorización
    authorized_by UUID REFERENCES users(id),
    
    -- Auditoría
    created_by UUID NOT NULL REFERENCES users(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT check_movement_type 
        CHECK (movement_type IN ('cash_in', 'cash_out')),
    CONSTRAINT check_amount_positive 
        CHECK (amount > 0)
);

-- Índices
CREATE INDEX idx_cash_movements_session ON cash_movements(pos_session_id);
CREATE INDEX idx_cash_movements_type ON cash_movements(movement_type);
CREATE INDEX idx_cash_movements_created ON cash_movements(created_at DESC);

COMMENT ON TABLE cash_movements IS 'Movimientos de efectivo durante una sesión (retiros, depósitos)';
```

---

#### Tabla: `sales` (Ventas)

```sql
CREATE TABLE sales (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    branch_id UUID NOT NULL REFERENCES branches(id) ON DELETE RESTRICT,
    pos_session_id UUID REFERENCES pos_sessions(id) ON DELETE SET NULL,
    customer_id UUID REFERENCES customers(id) ON DELETE SET NULL,
    
    -- Número de venta/ticket
    sale_number VARCHAR(50) NOT NULL,
    ticket_number VARCHAR(50) NOT NULL,
    
    -- Estado
    status VARCHAR(20) DEFAULT 'completed',
    
    -- Montos
    subtotal DECIMAL(12, 2) NOT NULL,
    tax_amount DECIMAL(12, 2) DEFAULT 0,
    discount_amount DECIMAL(12, 2) DEFAULT 0,
    total DECIMAL(12, 2) NOT NULL,
    
    -- Descuento
    discount_type VARCHAR(20),
    discount_value DECIMAL(12, 2),
    discount_reason VARCHAR(255),
    discount_authorized_by UUID REFERENCES users(id),
    
    -- Información adicional
    notes TEXT,
    
    -- Cancelación/Devolución
    cancelled_at TIMESTAMP,
    cancelled_by UUID REFERENCES users(id),
    cancellation_reason TEXT,
    
    refunded_at TIMESTAMP,
    refunded_by UUID REFERENCES users(id),
    refund_reason TEXT,
    
    -- Auditoría
    created_by UUID NOT NULL REFERENCES users(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    UNIQUE(tenant_id, sale_number),
    UNIQUE(tenant_id, ticket_number),
    
    CONSTRAINT check_sale_status 
        CHECK (status IN ('completed', 'cancelled', 'refunded', 'partial_refund')),
    CONSTRAINT check_discount_type 
        CHECK (discount_type IN ('percentage', 'fixed', NULL)),
    CONSTRAINT check_amounts_positive 
        CHECK (subtotal >= 0 AND tax_amount >= 0 AND discount_amount >= 0 AND total >= 0)
);

-- Índices
CREATE INDEX idx_sales_tenant ON sales(tenant_id);
CREATE INDEX idx_sales_branch ON sales(branch_id);
CREATE INDEX idx_sales_session ON sales(pos_session_id);
CREATE INDEX idx_sales_customer ON sales(customer_id);
CREATE INDEX idx_sales_number ON sales(tenant_id, sale_number);
CREATE INDEX idx_sales_ticket ON sales(tenant_id, ticket_number);
CREATE INDEX idx_sales_status ON sales(status);
CREATE INDEX idx_sales_created ON sales(created_at DESC);
CREATE INDEX idx_sales_created_by ON sales(created_by);

-- Particionamiento (opcional para producción)
-- CREATE TABLE sales_2026 PARTITION OF sales
--     FOR VALUES FROM ('2026-01-01') TO ('2027-01-01');

-- Row-Level Security
ALTER TABLE sales ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation_sales ON sales
    FOR ALL
    USING (tenant_id = current_setting('app.tenant_id', TRUE)::UUID);

COMMENT ON TABLE sales IS 'Registro de ventas realizadas';
COMMENT ON COLUMN sales.sale_number IS 'Número consecutivo de venta (interno)';
COMMENT ON COLUMN sales.ticket_number IS 'Número de ticket impreso (visible al cliente)';
```

---

#### Tabla: `sale_items` (Productos Vendidos)

```sql
CREATE TABLE sale_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sale_id UUID NOT NULL REFERENCES sales(id) ON DELETE CASCADE,
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
    
    -- Información del producto (snapshot al momento de venta)
    product_name VARCHAR(255) NOT NULL,
    product_sku VARCHAR(50) NOT NULL,
    
    -- Cantidades
    quantity DECIMAL(12, 3) NOT NULL,
    unit_of_measure VARCHAR(20),
    
    -- Precios (al momento de venta)
    unit_price DECIMAL(12, 2) NOT NULL,
    subtotal DECIMAL(12, 2) NOT NULL,
    tax_rate DECIMAL(5, 2) DEFAULT 0,
    tax_amount DECIMAL(12, 2) DEFAULT 0,
    discount_amount DECIMAL(12, 2) DEFAULT 0,
    total DECIMAL(12, 2) NOT NULL,
    
    -- Costo (para calcular ganancia)
    unit_cost DECIMAL(12, 2),
    total_cost DECIMAL(12, 2),
    
    -- Información adicional
    batch_number VARCHAR(50),
    serial_number VARCHAR(100),
    notes TEXT,
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT check_quantity_positive CHECK (quantity > 0),
    CONSTRAINT check_amounts_positive CHECK (
        unit_price >= 0 AND subtotal >= 0 AND tax_amount >= 0 AND 
        discount_amount >= 0 AND total >= 0
    )
);

-- Índices
CREATE INDEX idx_sale_items_sale ON sale_items(sale_id);
CREATE INDEX idx_sale_items_product ON sale_items(product_id);
CREATE INDEX idx_sale_items_serial ON sale_items(serial_number) WHERE serial_number IS NOT NULL;

COMMENT ON TABLE sale_items IS 'Detalle de productos en cada venta';
COMMENT ON COLUMN sale_items.product_name IS 'Guardado al momento de venta (snapshot)';
COMMENT ON COLUMN sale_items.unit_price IS 'Precio al que se vendió (puede diferir del precio actual)';
```

---

#### Tabla: `payments` (Pagos)

```sql
CREATE TABLE payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sale_id UUID NOT NULL REFERENCES sales(id) ON DELETE CASCADE,
    
    -- Método de pago
    payment_method VARCHAR(50) NOT NULL,
    
    -- Monto
    amount DECIMAL(12, 2) NOT NULL,
    
    -- Información de pago
    reference_number VARCHAR(100),
    card_last_digits VARCHAR(4),
    card_type VARCHAR(20),
    authorization_code VARCHAR(50),
    
    -- Cambio (si aplica)
    change_amount DECIMAL(12, 2) DEFAULT 0,
    
    -- Estado
    status VARCHAR(20) DEFAULT 'completed',
    
    -- Información adicional
    notes TEXT,
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT check_payment_method 
        CHECK (payment_method IN (
            'cash', 'credit_card', 'debit_card', 'transfer', 
            'digital_wallet', 'check', 'credit', 'other'
        )),
    CONSTRAINT check_payment_status 
        CHECK (status IN ('completed', 'pending', 'failed', 'refunded')),
    CONSTRAINT check_amount_positive CHECK (amount > 0),
    CONSTRAINT check_change_positive CHECK (change_amount >= 0)
);

-- Índices
CREATE INDEX idx_payments_sale ON payments(sale_id);
CREATE INDEX idx_payments_method ON payments(payment_method);
CREATE INDEX idx_payments_status ON payments(status);
CREATE INDEX idx_payments_reference ON payments(reference_number) WHERE reference_number IS NOT NULL;
CREATE INDEX idx_payments_created ON payments(created_at DESC);

COMMENT ON TABLE payments IS 'Pagos aplicados a ventas (puede haber múltiples pagos por venta)';
COMMENT ON COLUMN payments.change_amount IS 'Cambio devuelto al cliente (solo para efectivo)';
```

---

#### Tabla: `payment_methods_config` (Configuración de Métodos de Pago)

```sql
CREATE TABLE payment_methods_config (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    branch_id UUID REFERENCES branches(id) ON DELETE CASCADE,
    
    -- Método
    payment_method VARCHAR(50) NOT NULL,
    display_name VARCHAR(100) NOT NULL,
    
    -- Estado
    is_enabled BOOLEAN DEFAULT TRUE,
    
    -- Configuración
    config JSONB DEFAULT '{}',
    
    -- Ordenamiento
    display_order INTEGER DEFAULT 0,
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    UNIQUE(tenant_id, branch_id, payment_method)
);

-- Índices
CREATE INDEX idx_payment_config_tenant ON payment_methods_config(tenant_id);
CREATE INDEX idx_payment_config_branch ON payment_methods_config(branch_id);
CREATE INDEX idx_payment_config_enabled ON payment_methods_config(is_enabled) WHERE is_enabled = TRUE;

-- Row-Level Security
ALTER TABLE payment_methods_config ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation_payment_config ON payment_methods_config
    FOR ALL
    USING (tenant_id = current_setting('app.tenant_id', TRUE)::UUID);

COMMENT ON TABLE payment_methods_config IS 'Métodos de pago habilitados por tenant/sucursal';
```

---

### 3.7 SUSCRIPCIONES Y FACTURACIÓN

#### Tabla: `subscription_plans` (Planes de Suscripción)

```sql
CREATE TABLE subscription_plans (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    
    -- Identificación
    name VARCHAR(50) UNIQUE NOT NULL,
    display_name VARCHAR(100) NOT NULL,
    description TEXT,
    
    -- Límites
    max_branches INTEGER DEFAULT -1,  -- -1 = ilimitado
    max_users INTEGER DEFAULT -1,
    max_products INTEGER DEFAULT -1,
    max_monthly_sales INTEGER DEFAULT -1,
    
    -- Precios
    price_monthly DECIMAL(10, 2) NOT NULL,
    price_yearly DECIMAL(10, 2) NOT NULL,
    
    -- Features incluidos
    features JSONB DEFAULT '[]',
    
    -- Estado
    is_active BOOLEAN DEFAULT TRUE,
    is_public BOOLEAN DEFAULT TRUE,
    
    -- Ordenamiento
    display_order INTEGER DEFAULT 0,
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Índices
CREATE UNIQUE INDEX idx_plans_name ON subscription_plans(name);
CREATE INDEX idx_plans_active ON subscription_plans(is_active) WHERE is_active = TRUE;
CREATE INDEX idx_plans_public ON subscription_plans(is_public) WHERE is_public = TRUE;

-- Seed de planes
INSERT INTO subscription_plans (
    name, display_name, description, 
    max_branches, max_users, 
    price_monthly, price_yearly,
    display_order
) VALUES
('starter', 'Plan Starter', 'Perfecto para comenzar', 1, 5, 29.00, 290.00, 1),
('business', 'Plan Business', 'Para negocios en crecimiento', 3, 15, 79.00, 790.00, 2),
('enterprise', 'Plan Enterprise', 'Para cadenas establecidas', 10, 50, 199.00, 1990.00, 3),
('unlimited', 'Plan Unlimited', 'Sin límites', -1, -1, 499.00, 4990.00, 4);

COMMENT ON TABLE subscription_plans IS 'Planes de suscripción disponibles';
COMMENT ON COLUMN subscription_plans.max_branches IS '-1 significa ilimitado';
```

---

#### Tabla: `subscriptions` (Suscripciones Activas)

```sql
CREATE TABLE subscriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID UNIQUE NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    plan_id UUID NOT NULL REFERENCES subscription_plans(id) ON DELETE RESTRICT,
    
    -- Estado
    status VARCHAR(20) DEFAULT 'active',
    
    -- Periodo
    billing_cycle VARCHAR(20) DEFAULT 'monthly',
    
    -- Fechas
    current_period_start DATE NOT NULL,
    current_period_end DATE NOT NULL,
    trial_ends_at DATE,
    cancelled_at TIMESTAMP,
    
    -- Precio (guardado al suscribirse, puede cambiar en el plan)
    price DECIMAL(10, 2) NOT NULL,
    currency VARCHAR(3) DEFAULT 'USD',
    
    -- Método de pago
    payment_method VARCHAR(50),
    payment_method_id VARCHAR(255),
    
    -- Cancelación
    cancel_at_period_end BOOLEAN DEFAULT FALSE,
    cancellation_reason TEXT,
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT check_subscription_status 
        CHECK (status IN ('active', 'trialing', 'past_due', 'cancelled', 'suspended')),
    CONSTRAINT check_billing_cycle 
        CHECK (billing_cycle IN ('monthly', 'yearly'))
);

-- Índices
CREATE UNIQUE INDEX idx_subscriptions_tenant ON subscriptions(tenant_id);
CREATE INDEX idx_subscriptions_plan ON subscriptions(plan_id);
CREATE INDEX idx_subscriptions_status ON subscriptions(status);
CREATE INDEX idx_subscriptions_period_end ON subscriptions(current_period_end);

COMMENT ON TABLE subscriptions IS 'Suscripciones activas de cada tenant';
```

---

#### Tabla: `invoices` (Facturas)

```sql
CREATE TABLE invoices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    subscription_id UUID REFERENCES subscriptions(id) ON DELETE SET NULL,
    
    -- Número de factura
    invoice_number VARCHAR(50) UNIQUE NOT NULL,
    
    -- Montos
    subtotal DECIMAL(10, 2) NOT NULL,
    tax_amount DECIMAL(10, 2) DEFAULT 0,
    total DECIMAL(10, 2) NOT NULL,
    currency VARCHAR(3) DEFAULT 'USD',
    
    -- Estado
    status VARCHAR(20) DEFAULT 'pending',
    
    -- Fechas
    issue_date DATE NOT NULL,
    due_date DATE NOT NULL,
    paid_at TIMESTAMP,
    
    -- PDF
    pdf_url VARCHAR(500),
    
    -- Información adicional
    notes TEXT,
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT check_invoice_status 
        CHECK (status IN ('pending', 'paid', 'overdue', 'cancelled', 'refunded'))
);

-- Índices
CREATE INDEX idx_invoices_tenant ON invoices(tenant_id);
CREATE INDEX idx_invoices_subscription ON invoices(subscription_id);
CREATE UNIQUE INDEX idx_invoices_number ON invoices(invoice_number);
CREATE INDEX idx_invoices_status ON invoices(status);
CREATE INDEX idx_invoices_due_date ON invoices(due_date);

COMMENT ON TABLE invoices IS 'Facturas de suscripciones';
```

---

#### Tabla: `payment_transactions` (Transacciones de Pago)

```sql
CREATE TABLE payment_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    invoice_id UUID NOT NULL REFERENCES invoices(id) ON DELETE RESTRICT,
    
    -- Monto
    amount DECIMAL(10, 2) NOT NULL,
    currency VARCHAR(3) DEFAULT 'USD',
    
    -- Estado
    status VARCHAR(20) DEFAULT 'pending',
    
    -- Proveedor de pago
    payment_provider VARCHAR(50),
    provider_transaction_id VARCHAR(255),
    
    -- Método de pago
    payment_method VARCHAR(50),
    card_last_digits VARCHAR(4),
    
    -- Error (si aplica)
    error_message TEXT,
    
    -- Fechas
    processed_at TIMESTAMP,
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT check_transaction_status 
        CHECK (status IN ('pending', 'processing', 'completed', 'failed', 'refunded'))
);

-- Índices
CREATE INDEX idx_transactions_invoice ON payment_transactions(invoice_id);
CREATE INDEX idx_transactions_status ON payment_transactions(status);
CREATE INDEX idx_transactions_provider ON payment_transactions(payment_provider, provider_transaction_id);

COMMENT ON TABLE payment_transactions IS 'Transacciones de pago de suscripciones';
```

---

### 3.8 AUDITORÍA Y LOGS

#### Tabla: `audit_logs` (Registro de Auditoría)

```sql
CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    
    -- Acción
    action VARCHAR(100) NOT NULL,
    resource_type VARCHAR(50) NOT NULL,
    resource_id UUID,
    
    -- Descripción
    description TEXT,
    
    -- Datos técnicos
    ip_address INET,
    user_agent TEXT,
    
    -- Cambios
    old_values JSONB,
    new_values JSONB,
    
    -- Resultado
    status VARCHAR(20) DEFAULT 'success',
    error_message TEXT,
    
    -- Metadata adicional
    metadata JSONB DEFAULT '{}',
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT check_audit_status 
        CHECK (status IN ('success', 'failed', 'unauthorized'))
);

-- Índices
CREATE INDEX idx_audit_tenant ON audit_logs(tenant_id);
CREATE INDEX idx_audit_user ON audit_logs(user_id);
CREATE INDEX idx_audit_action ON audit_logs(action);
CREATE INDEX idx_audit_resource ON audit_logs(resource_type, resource_id);
CREATE INDEX idx_audit_created ON audit_logs(created_at DESC);
CREATE INDEX idx_audit_status ON audit_logs(status);

-- Particionamiento (recomendado para producción)
-- CREATE TABLE audit_logs_2026 PARTITION OF audit_logs
--     FOR VALUES FROM ('2026-01-01') TO ('2027-01-01');

COMMENT ON TABLE audit_logs IS 'Registro completo de auditoría de todas las acciones';
COMMENT ON COLUMN audit_logs.old_values IS 'Valores antes del cambio (JSON)';
COMMENT ON COLUMN audit_logs.new_values IS 'Valores después del cambio (JSON)';
```

---

#### Tabla: `user_sessions` (Sesiones de Usuario)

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
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT check_token_not_empty CHECK (refresh_token != '')
);

-- Índices
CREATE INDEX idx_sessions_user ON user_sessions(user_id);
CREATE UNIQUE INDEX idx_sessions_token ON user_sessions(refresh_token);
CREATE INDEX idx_sessions_active ON user_sessions(is_active) WHERE is_active = TRUE;
CREATE INDEX idx_sessions_expires ON user_sessions(expires_at);

-- Auto-limpieza de sesiones expiradas (opcional)
CREATE INDEX idx_sessions_expired ON user_sessions(expires_at) 
    WHERE expires_at < CURRENT_TIMESTAMP AND is_active = TRUE;

COMMENT ON TABLE user_sessions IS 'Sesiones activas de usuarios (refresh tokens)';
```

---

#### Tabla: `failed_login_attempts` (Intentos de Login Fallidos)

```sql
CREATE TABLE failed_login_attempts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    
    -- Email intentado
    email VARCHAR(255) NOT NULL,
    
    -- Información técnica
    ip_address INET NOT NULL,
    user_agent TEXT,
    
    -- Razón del fallo
    failure_reason VARCHAR(100),
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Índices
CREATE INDEX idx_failed_logins_email ON failed_login_attempts(email);
CREATE INDEX idx_failed_logins_ip ON failed_login_attempts(ip_address);
CREATE INDEX idx_failed_logins_created ON failed_login_attempts(created_at DESC);

-- Auto-limpieza (opcional, borrar registros > 90 días)
CREATE INDEX idx_failed_logins_old ON failed_login_attempts(created_at) 
    WHERE created_at < CURRENT_TIMESTAMP - INTERVAL '90 days';

COMMENT ON TABLE failed_login_attempts IS 'Registro de intentos de login fallidos';
```

---

### 3.9 CAMPOS PERSONALIZADOS

#### Tabla: `custom_fields` (Definición de Campos)

```sql
CREATE TABLE custom_fields (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    
    -- Entidad a la que aplica
    entity_type VARCHAR(50) NOT NULL,
    
    -- Definición del campo
    field_name VARCHAR(100) NOT NULL,
    field_label VARCHAR(255) NOT NULL,
    field_type VARCHAR(20) NOT NULL,
    
    -- Opciones (para tipo 'select')
    options JSONB DEFAULT '[]',
    
    -- Validación
    is_required BOOLEAN DEFAULT FALSE,
    default_value TEXT,
    validation_rules JSONB DEFAULT '{}',
    
    -- UI
    display_order INTEGER DEFAULT 0,
    help_text TEXT,
    placeholder TEXT,
    
    -- Estado
    is_active BOOLEAN DEFAULT TRUE,
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    UNIQUE(tenant_id, entity_type, field_name),
    
    CONSTRAINT check_entity_type 
        CHECK (entity_type IN ('product', 'customer', 'sale', 'branch')),
    CONSTRAINT check_field_type 
        CHECK (field_type IN ('text', 'number', 'date', 'datetime', 'select', 'checkbox', 'textarea'))
);

-- Índices
CREATE INDEX idx_custom_fields_tenant ON custom_fields(tenant_id);
CREATE INDEX idx_custom_fields_entity ON custom_fields(entity_type);
CREATE INDEX idx_custom_fields_active ON custom_fields(is_active) WHERE is_active = TRUE;

-- Row-Level Security
ALTER TABLE custom_fields ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation_custom_fields ON custom_fields
    FOR ALL
    USING (tenant_id = current_setting('app.tenant_id', TRUE)::UUID);

COMMENT ON TABLE custom_fields IS 'Definición de campos personalizados por tenant';
COMMENT ON COLUMN custom_fields.entity_type IS 'Tipo de entidad: product, customer, sale, branch';
```

---

#### Tabla: `custom_field_values` (Valores de Campos Personalizados)

```sql
CREATE TABLE custom_field_values (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    custom_field_id UUID NOT NULL REFERENCES custom_fields(id) ON DELETE CASCADE,
    
    -- Entidad a la que pertenece el valor
    entity_type VARCHAR(50) NOT NULL,
    entity_id UUID NOT NULL,
    
    -- Valor
    value TEXT,
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    UNIQUE(custom_field_id, entity_id)
);

-- Índices
CREATE INDEX idx_custom_values_field ON custom_field_values(custom_field_id);
CREATE INDEX idx_custom_values_entity ON custom_field_values(entity_type, entity_id);

COMMENT ON TABLE custom_field_values IS 'Valores de campos personalizados para cada entidad';
```

---

## 4. SCRIPT SQL COMPLETO DE CREACIÓN

```sql
-- =============================================================================
-- SCRIPT COMPLETO DE CREACIÓN DE BASE DE DATOS
-- Sistema de Inventario y Punto de Venta SaaS
-- PostgreSQL 14+
-- =============================================================================

-- Crear extensiones necesarias
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";  -- Para búsquedas de texto

-- =============================================================================
-- CREAR TODAS LAS TABLAS
-- =============================================================================

-- (Aquí van todas las CREATE TABLE statements de arriba, en orden)
-- ...

-- =============================================================================
-- TRIGGERS DE UPDATED_AT
-- =============================================================================

-- Función para actualizar updated_at automáticamente
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Aplicar trigger a todas las tablas que tengan updated_at
DO $$
DECLARE
    t text;
BEGIN
    FOR t IN
        SELECT table_name 
        FROM information_schema.columns 
        WHERE column_name = 'updated_at' 
        AND table_schema = 'public'
    LOOP
        EXECUTE format('
            CREATE TRIGGER update_%I_updated_at
            BEFORE UPDATE ON %I
            FOR EACH ROW
            EXECUTE FUNCTION update_updated_at_column();
        ', t, t);
    END LOOP;
END;
$$ LANGUAGE plpgsql;

-- =============================================================================
-- FUNCIÓN PARA VALIDAR STOCK ANTES DE VENTA
-- =============================================================================

CREATE OR REPLACE FUNCTION check_inventory_before_sale()
RETURNS TRIGGER AS $$
DECLARE
    available_qty DECIMAL(12,3);
BEGIN
    -- Obtener cantidad disponible
    SELECT available_quantity INTO available_qty
    FROM inventory
    WHERE product_id = NEW.product_id
    AND branch_id = (SELECT branch_id FROM sales WHERE id = NEW.sale_id);
    
    -- Verificar si hay suficiente stock
    IF available_qty IS NULL OR available_qty < NEW.quantity THEN
        RAISE EXCEPTION 'Stock insuficiente para el producto %', NEW.product_name;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER check_stock_before_sale
    BEFORE INSERT ON sale_items
    FOR EACH ROW
    EXECUTE FUNCTION check_inventory_before_sale();

-- =============================================================================
-- FUNCIÓN PARA ACTUALIZAR INVENTARIO DESPUÉS DE VENTA
-- =============================================================================

CREATE OR REPLACE FUNCTION update_inventory_after_sale()
RETURNS TRIGGER AS $$
DECLARE
    v_branch_id UUID;
    v_quantity_before DECIMAL(12,3);
    v_quantity_after DECIMAL(12,3);
BEGIN
    -- Obtener branch_id de la venta
    SELECT branch_id INTO v_branch_id
    FROM sales
    WHERE id = NEW.sale_id;
    
    -- Obtener cantidad antes del cambio
    SELECT quantity INTO v_quantity_before
    FROM inventory
    WHERE product_id = NEW.product_id AND branch_id = v_branch_id;
    
    -- Descontar del inventario
    UPDATE inventory
    SET quantity = quantity - NEW.quantity
    WHERE product_id = NEW.product_id
    AND branch_id = v_branch_id;
    
    -- Obtener cantidad después del cambio
    SELECT quantity INTO v_quantity_after
    FROM inventory
    WHERE product_id = NEW.product_id AND branch_id = v_branch_id;
    
    -- Registrar movimiento
    INSERT INTO inventory_movements (
        tenant_id, product_id, branch_id,
        movement_type, quantity,
        quantity_before, quantity_after,
        unit_cost, total_cost,
        reference_type, reference_id,
        reason, created_by
    )
    SELECT 
        s.tenant_id, NEW.product_id, v_branch_id,
        'sale', NEW.quantity,
        v_quantity_before, v_quantity_after,
        NEW.unit_cost, NEW.total_cost,
        'sale', NEW.sale_id,
        'Venta #' || s.sale_number, s.created_by
    FROM sales s
    WHERE s.id = NEW.sale_id;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_inventory_on_sale
    AFTER INSERT ON sale_items
    FOR EACH ROW
    EXECUTE FUNCTION update_inventory_after_sale();

-- =============================================================================
-- FUNCIÓN PARA VALIDAR PERMISOS DE USUARIO
-- =============================================================================

CREATE OR REPLACE FUNCTION user_has_permission(
    p_user_id UUID,
    p_permission_name VARCHAR
)
RETURNS BOOLEAN AS $$
DECLARE
    has_perm BOOLEAN;
BEGIN
    SELECT EXISTS (
        SELECT 1
        FROM user_roles ur
        JOIN role_permissions rp ON ur.role_id = rp.role_id
        JOIN permissions p ON rp.permission_id = p.id
        WHERE ur.user_id = p_user_id
        AND ur.is_active = TRUE
        AND p.name = p_permission_name
    ) INTO has_perm;
    
    RETURN has_perm;
END;
$$ LANGUAGE plpgsql;

-- =============================================================================
-- VISTAS ÚTILES
-- =============================================================================

-- Vista de productos con stock actual
CREATE OR REPLACE VIEW v_products_with_stock AS
SELECT 
    p.id,
    p.tenant_id,
    p.name,
    p.sku,
    p.base_price,
    p.category_id,
    pc.name AS category_name,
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
LEFT JOIN product_categories pc ON p.category_id = pc.id
LEFT JOIN inventory i ON p.id = i.product_id AND b.id = i.branch_id
WHERE p.is_active = TRUE
AND p.requires_inventory = TRUE
AND p.tenant_id = b.tenant_id;

-- Vista de ventas con detalles
CREATE OR REPLACE VIEW v_sales_summary AS
SELECT 
    s.id,
    s.tenant_id,
    s.sale_number,
    s.ticket_number,
    s.status,
    s.total,
    s.created_at,
    b.name AS branch_name,
    u.first_name || ' ' || u.last_name AS cashier_name,
    c.first_name || ' ' || c.last_name AS customer_name,
    COUNT(si.id) AS items_count,
    SUM(si.quantity) AS total_items
FROM sales s
JOIN branches b ON s.branch_id = b.id
JOIN users u ON s.created_by = u.id
LEFT JOIN customers c ON s.customer_id = c.id
LEFT JOIN sale_items si ON s.id = si.sale_id
GROUP BY s.id, b.name, u.first_name, u.last_name, c.first_name, c.last_name;

-- =============================================================================
-- DATOS INICIALES (SEEDS)
-- =============================================================================

-- Insertar permisos del sistema (76 permisos)
INSERT INTO permissions (name, category, display_name, description, risk_level) VALUES
-- Tenants (Super Admin)
('tenants:create', 'tenants', 'Crear negocios', 'Crear nuevos negocios en la plataforma', 'high'),
('tenants:read', 'tenants', 'Ver negocios', 'Ver información de negocios', 'low'),
('tenants:update', 'tenants', 'Editar negocios', 'Modificar información de negocios', 'medium'),
('tenants:suspend', 'tenants', 'Suspender negocios', 'Suspender acceso de negocios', 'critical'),
('tenants:activate', 'tenants', 'Activar negocios', 'Reactivar negocios suspendidos', 'high'),
('tenants:delete', 'tenants', 'Eliminar negocios', 'Eliminar negocios permanentemente', 'critical'),

-- Subscriptions
('subscriptions:create', 'subscriptions', 'Crear suscripciones', NULL, 'high'),
('subscriptions:read', 'subscriptions', 'Ver suscripciones', NULL, 'low'),
('subscriptions:update', 'subscriptions', 'Modificar suscripciones', NULL, 'high'),
('subscriptions:cancel', 'subscriptions', 'Cancelar suscripciones', NULL, 'high'),

-- Billing
('billing:read', 'billing', 'Ver facturación', NULL, 'low'),
('billing:refund', 'billing', 'Procesar reembolsos', NULL, 'critical'),

-- Analytics
('analytics:platform', 'analytics', 'Ver analytics de plataforma', NULL, 'low'),
('analytics:tenants', 'analytics', 'Ver analytics de tenants', NULL, 'medium'),
('system:logs', 'system', 'Ver logs del sistema', NULL, 'medium'),

-- Support
('support:impersonate', 'support', 'Acceder como usuario', 'Impersonar usuarios para soporte', 'critical'),
('support:read_tickets', 'support', 'Ver tickets de soporte', NULL, 'low'),
('support:update_tickets', 'support', 'Actualizar tickets', NULL, 'low'),

-- Branches
('branches:create', 'branches', 'Crear sucursales', NULL, 'high'),
('branches:read', 'branches', 'Ver sucursales', NULL, 'low'),
('branches:read_all', 'branches', 'Ver todas las sucursales', NULL, 'low'),
('branches:update', 'branches', 'Editar sucursales', NULL, 'medium'),
('branches:delete', 'branches', 'Eliminar sucursales', NULL, 'high'),

-- Users
('users:create', 'users', 'Crear usuarios', NULL, 'medium'),
('users:read', 'users', 'Ver usuarios', NULL, 'low'),
('users:read_all', 'users', 'Ver todos los usuarios', NULL, 'low'),
('users:update', 'users', 'Editar usuarios', NULL, 'medium'),
('users:delete', 'users', 'Eliminar usuarios', NULL, 'high'),
('users:assign_roles', 'users', 'Asignar roles', NULL, 'high'),
('users:reset_password', 'users', 'Restablecer contraseñas', NULL, 'medium'),

-- Products
('products:create', 'products', 'Crear productos', NULL, 'low'),
('products:read', 'products', 'Ver productos', NULL, 'low'),
('products:update', 'products', 'Editar productos', NULL, 'low'),
('products:delete', 'products', 'Eliminar productos', NULL, 'medium'),
('products:categories', 'products', 'Gestionar categorías', NULL, 'low'),

-- Inventory
('inventory:read', 'inventory', 'Ver inventario', NULL, 'low'),
('inventory:read_all', 'inventory', 'Ver inventario de todas las sucursales', NULL, 'low'),
('inventory:adjust', 'inventory', 'Ajustar inventario', NULL, 'high'),
('inventory:transfer', 'inventory', 'Transferir inventario', NULL, 'medium'),
('inventory:receive', 'inventory', 'Recibir inventario', NULL, 'medium'),
('inventory:locate', 'inventory', 'Ubicar productos', NULL, 'low'),

-- Sales
('sales:create', 'sales', 'Crear ventas', NULL, 'low'),
('sales:read', 'sales', 'Ver ventas', NULL, 'low'),
('sales:read_all', 'sales', 'Ver todas las ventas', NULL, 'medium'),
('sales:cancel', 'sales', 'Cancelar ventas', NULL, 'high'),
('sales:refund', 'sales', 'Reembolsar ventas', NULL, 'high'),
('sales:apply_discount', 'sales', 'Aplicar descuento estándar', 'Hasta 10%', 'low'),
('sales:apply_large_discount', 'sales', 'Aplicar descuento grande', 'Más del 10%', 'high'),

-- POS Sessions
('pos_sessions:open', 'pos', 'Abrir caja', NULL, 'low'),
('pos_sessions:close', 'pos', 'Cerrar mi caja', NULL, 'low'),
('pos_sessions:close_others', 'pos', 'Cerrar cajas de otros', NULL, 'medium'),
('pos_sessions:read_all', 'pos', 'Ver todas las cajas', NULL, 'medium'),

-- Cash Movements
('cash_movements:create', 'pos', 'Registrar movimientos de efectivo', NULL, 'medium'),

-- Customers
('customers:create', 'customers', 'Crear clientes', NULL, 'low'),
('customers:read', 'customers', 'Ver clientes', NULL, 'low'),
('customers:update', 'customers', 'Editar clientes', NULL, 'low'),
('customers:delete', 'customers', 'Eliminar clientes', NULL, 'medium'),

-- Reports
('reports:sales', 'reports', 'Ver reportes de ventas', NULL, 'low'),
('reports:sales_all', 'reports', 'Ver reportes de todas las sucursales', NULL, 'medium'),
('reports:inventory', 'reports', 'Ver reportes de inventario', NULL, 'low'),
('reports:financial', 'reports', 'Ver reportes financieros', NULL, 'medium'),
('reports:financial_all', 'reports', 'Ver reportes financieros de todo el negocio', NULL, 'high'),
('reports:users', 'reports', 'Ver reportes de usuarios', NULL, 'medium'),
('reports:export', 'reports', 'Exportar reportes', NULL, 'low'),
('reports:analytics', 'reports', 'Ver analytics avanzados', NULL, 'medium'),

-- Settings
('settings:general', 'settings', 'Configuración general', NULL, 'high'),
('settings:payment_methods', 'settings', 'Configurar métodos de pago', NULL, 'high'),
('settings:taxes', 'settings', 'Configurar impuestos', NULL, 'high'),
('settings:notifications', 'settings', 'Configurar notificaciones', NULL, 'low'),
('settings:integrations', 'settings', 'Configurar integraciones', NULL, 'high');

-- Asignar permisos a roles (ejemplos principales)

-- Super Admin: todos los permisos
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r, permissions p
WHERE r.name = 'super_admin';

-- Owner: todos excepto permisos de super admin
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r, permissions p
WHERE r.name = 'owner'
AND p.category NOT IN ('tenants', 'subscriptions', 'billing', 'support');

-- Cashier: permisos básicos de POS
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r, permissions p
WHERE r.name = 'cashier'
AND p.name IN (
    'products:read',
    'inventory:read',
    'sales:create',
    'sales:read',
    'sales:apply_discount',
    'pos_sessions:open',
    'pos_sessions:close',
    'customers:create',
    'customers:read',
    'customers:update'
);

-- =============================================================================
-- FIN DEL SCRIPT
-- =============================================================================
```

---

**(En el próximo mensaje continuaré con el código para herramientas de diagramado)**

¿Quieres que continúe con el código para las herramientas de diagramado (dbdiagram.io, Mermaid, draw.io)?