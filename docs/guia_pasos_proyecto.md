# GUÍA PASO A PASO PARA EJECUTAR EL PROYECTO
## Sistema de Inventario y Punto de Venta SaaS

**Versión:** 1.0  
**Fecha:** Febrero 2026  
**Duración estimada:** 8 meses  

---

## TABLA DE CONTENIDOS

1. [Preparación y Setup Inicial](#1-preparación-y-setup-inicial)
2. [Fase 1: Fundación (Mes 1-2)](#2-fase-1-fundación-mes-1-2)
3. [Fase 2: Core del Negocio (Mes 3-4)](#3-fase-2-core-del-negocio-mes-3-4)
4. [Fase 3: Punto de Venta (Mes 5-6)](#4-fase-3-punto-de-venta-mes-5-6)
5. [Fase 4: Reportes y Análisis (Mes 7)](#5-fase-4-reportes-y-análisis-mes-7)
6. [Fase 5: Super Admin y Suscripciones (Mes 8)](#6-fase-5-super-admin-y-suscripciones-mes-8)
7. [Preparación para Lanzamiento](#7-preparación-para-lanzamiento)
8. [Post-Lanzamiento](#8-post-lanzamiento)

---

## 0. ANTES DE EMPEZAR: DECISIONES CLAVE

Antes de escribir código, debes tomar estas decisiones fundamentales:

### 0.1 Decisiones de Stack Tecnológico

**Backend:**
```
Opción recomendada:
- Lenguaje: Node.js con TypeScript
- Framework: NestJS (estructura, seguridad, escalabilidad)
- Base de datos: PostgreSQL 14+
- Cache: Redis
- ORM: TypeORM o Prisma

Alternativa:
- Python + FastAPI + SQLAlchemy
- Java + Spring Boot
- C# + .NET Core
```

**Frontend Admin:**
```
Opción recomendada:
- Framework: Next.js 14+ (React)
- UI Library: shadcn/ui + TailwindCSS
- Estado: Zustand o Redux Toolkit
- Validación: Zod
- Peticiones: TanStack Query (React Query)

Alternativa:
- Vue 3 + Nuxt
- Angular
- SvelteKit
```

**Frontend POS (Punto de Venta):**
```
Opción recomendada:
- React SPA optimizada
- TailwindCSS
- IndexedDB (Dexie.js) para modo offline
- Service Workers para PWA
```

**Infraestructura:**
```
Opción cloud:
- AWS (EC2, RDS, S3, CloudFront)
- Google Cloud
- Azure
- DigitalOcean (más simple y económico para empezar)

Opción self-hosted:
- VPS (Linode, Vultr, Hetzner)
```

### 0.2 Decisiones de Arquitectura

**Estructura del Proyecto:**
```
Opción 1: Monorepo
inventario-saas/
├── apps/
│   ├── backend/
│   ├── admin-frontend/
│   └── pos-frontend/
├── packages/
│   ├── shared-types/
│   └── ui-components/
└── package.json

Herramienta: Turborepo o Nx

Opción 2: Repositorios separados
- inventario-backend
- inventario-admin
- inventario-pos
```

**Recomendación:** Monorepo para facilitar desarrollo y compartir código.

### 0.3 Decisiones de Negocio

**Modelo de precios:**
```
¿Cómo cobrarás a tus clientes?

Opción A: Por número de sucursales
- 1-3 sucursales: $50/mes
- 4-10 sucursales: $120/mes
- 11+ sucursales: $300/mes

Opción B: Por número de usuarios
- Hasta 5 usuarios: $30/mes
- Hasta 15 usuarios: $80/mes
- Ilimitado: $200/mes

Opción C: Híbrido
```

**Mercado objetivo:**
```
¿A quién le venderás?
- Farmacias
- Tiendas de abarrotes
- Ferreterías
- Papelerías
- Tiendas de ropa
- Restaurantes pequeños

Esto influye en features específicos que necesitarás.
```

---

## 1. PREPARACIÓN Y SETUP INICIAL

### SEMANA 0: Configuración del Entorno de Desarrollo

#### Día 1-2: Setup de herramientas

**A. Instalar software necesario:**

```bash
# 1. Node.js (versión LTS)
# Descargar de https://nodejs.org/

# 2. PostgreSQL
# Windows: https://www.postgresql.org/download/windows/
# Mac: brew install postgresql
# Linux: sudo apt install postgresql

# 3. Redis
# Windows: https://github.com/microsoftarchive/redis/releases
# Mac: brew install redis
# Linux: sudo apt install redis-server

# 4. Git
# https://git-scm.com/downloads

# 5. Editor de código
# Visual Studio Code recomendado

# 6. Herramientas de API
# Postman o Insomnia para probar endpoints
```

**B. Configurar Git y crear repositorio:**

```bash
# Crear repositorio en GitHub/GitLab
# Luego localmente:

mkdir inventario-saas
cd inventario-saas
git init
git remote add origin https://github.com/tu-usuario/inventario-saas.git

# Crear estructura inicial
mkdir -p apps/backend
mkdir -p apps/admin-frontend
mkdir -p apps/pos-frontend
mkdir -p packages/shared-types
mkdir -p docs

# Crear .gitignore
cat > .gitignore << EOF
node_modules/
.env
.env.local
.env.production
dist/
build/
.DS_Store
*.log
coverage/
.next/
EOF

git add .
git commit -m "Initial commit: Project structure"
git push -u origin main
```

**C. Crear proyecto base:**

```bash
# Inicializar package.json raíz
npm init -y

# Si usas Turborepo
npm install -g turbo
turbo init

# Instalar dependencias comunes
npm install -D typescript @types/node eslint prettier
```

#### Día 3-4: Setup de Base de Datos

**A. Crear base de datos:**

```bash
# Conectar a PostgreSQL
psql -U postgres

# Crear bases de datos
CREATE DATABASE inventario_dev;
CREATE DATABASE inventario_test;

# Crear usuario
CREATE USER inventario_user WITH ENCRYPTED PASSWORD 'dev_password';
GRANT ALL PRIVILEGES ON DATABASE inventario_dev TO inventario_user;
GRANT ALL PRIVILEGES ON DATABASE inventario_test TO inventario_user;

# Salir
\q
```

**B. Diseñar el esquema inicial:**

Crear archivo `database/schema.sql` con las tablas principales:

```sql
-- Este es un esquema inicial simplificado
-- Se expandirá en cada fase

-- Tabla de tenants (negocios)
CREATE TABLE tenants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  slug VARCHAR(100) UNIQUE NOT NULL,
  email VARCHAR(255) NOT NULL,
  phone VARCHAR(20),
  is_active BOOLEAN DEFAULT true,
  subscription_status VARCHAR(50) DEFAULT 'trial',
  subscription_expires_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Tabla de usuarios
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
  email VARCHAR(255) NOT NULL,
  password_hash TEXT NOT NULL,
  name VARCHAR(255) NOT NULL,
  phone VARCHAR(20),
  is_active BOOLEAN DEFAULT true,
  last_login_at TIMESTAMP,
  failed_attempts INTEGER DEFAULT 0,
  locked_until TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(tenant_id, email)
);

-- Índices importantes
CREATE INDEX idx_users_tenant ON users(tenant_id);
CREATE INDEX idx_users_email ON users(email);

-- Habilitar Row Level Security
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

-- Política básica (se refinará después)
CREATE POLICY tenant_isolation ON users
  FOR ALL
  USING (tenant_id = current_setting('app.tenant_id', true)::uuid);
```

**C. Configurar herramienta de migraciones:**

Decidir entre:
- **TypeORM migrations** (si usas TypeORM)
- **Prisma migrations** (si usas Prisma)
- **Knex.js** (agnóstico de ORM)
- **SQL puro** con control de versiones

```bash
# Ejemplo con TypeORM
npm install typeorm pg --save

# Configurar typeorm.config.ts
```

#### Día 5: Setup del Proyecto Backend

**A. Crear estructura del backend:**

```bash
cd apps/backend

# Inicializar proyecto NestJS
npx @nestjs/cli new .

# Estructura de carpetas
mkdir -p src/modules/auth
mkdir -p src/modules/users
mkdir -p src/modules/tenants
mkdir -p src/modules/products
mkdir -p src/modules/inventory
mkdir -p src/modules/sales
mkdir -p src/common/guards
mkdir -p src/common/decorators
mkdir -p src/common/interceptors
mkdir -p src/common/filters
mkdir -p src/config
```

**B. Instalar dependencias principales:**

```bash
# Seguridad
npm install bcrypt @nestjs/jwt @nestjs/passport passport passport-jwt
npm install helmet cors
npm install @nestjs/throttler  # Rate limiting

# Base de datos
npm install @nestjs/typeorm typeorm pg

# Validación
npm install class-validator class-transformer

# Utilidades
npm install dotenv uuid
npm install winston  # Logging

# Types
npm install -D @types/bcrypt @types/passport-jwt
```

**C. Crear archivo .env:**

```bash
# apps/backend/.env
NODE_ENV=development

# Base de datos
DATABASE_HOST=localhost
DATABASE_PORT=5432
DATABASE_NAME=inventario_dev
DATABASE_USER=inventario_user
DATABASE_PASSWORD=dev_password

# JWT
JWT_SECRET=dev_secret_key_change_in_production
JWT_EXPIRES_IN=1h

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379

# Logging
LOG_LEVEL=debug

# CORS
ALLOWED_ORIGINS=http://localhost:3000,http://localhost:3001
```

#### Día 6-7: Setup del Frontend

**A. Crear proyecto frontend admin:**

```bash
cd apps/admin-frontend

# Crear proyecto Next.js
npx create-next-app@latest . --typescript --tailwind --app

# Instalar dependencias
npm install axios
npm install @tanstack/react-query
npm install zustand
npm install zod
npm install react-hook-form @hookform/resolvers

# UI Components
npm install @radix-ui/react-dialog
npm install @radix-ui/react-dropdown-menu
npm install lucide-react
```

**B. Configurar estructura:**

```bash
mkdir -p src/components/ui
mkdir -p src/components/layouts
mkdir -p src/lib/api
mkdir -p src/lib/hooks
mkdir -p src/stores
mkdir -p src/types
```

**C. Crear servicios base:**

Crear `src/lib/api/client.ts`:

```typescript
import axios from 'axios';

const apiClient = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  }
});

// Interceptor para agregar token
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('access_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Interceptor para manejar errores
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    // Manejar token expirado, etc.
    return Promise.reject(error);
  }
);

export default apiClient;
```

---

## 2. FASE 1: FUNDACIÓN (MES 1-2)

Esta es la fase MÁS IMPORTANTE. Si la fundación está sólida, todo lo demás será más fácil.

### SEMANA 1-2: MÓDULO 1 - AUTENTICACIÓN Y SEGURIDAD

#### Paso 1: Implementar Hash de Contraseñas

**Backend: `src/common/utils/crypto.util.ts`**

```typescript
import * as bcrypt from 'bcrypt';

const SALT_ROUNDS = 10;

export class CryptoUtil {
  static async hashPassword(password: string): Promise<string> {
    return bcrypt.hash(password, SALT_ROUNDS);
  }

  static async comparePassword(
    password: string, 
    hash: string
  ): Promise<boolean> {
    return bcrypt.compare(password, hash);
  }
}
```

#### Paso 2: Crear DTOs de Autenticación

**Backend: `src/modules/auth/dto/login.dto.ts`**

```typescript
import { IsEmail, IsString, MinLength } from 'class-validator';

export class LoginDto {
  @IsEmail()
  email: string;

  @IsString()
  @MinLength(8)
  password: string;
}

export class LoginResponseDto {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  user: {
    id: string;
    email: string;
    name: string;
  };
}
```

#### Paso 3: Crear el Servicio de Autenticación

**Backend: `src/modules/auth/auth.service.ts`**

```typescript
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UsersService } from '../users/users.service';
import { CryptoUtil } from '../../common/utils/crypto.util';

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private jwtService: JwtService,
  ) {}

  async login(email: string, password: string) {
    // 1. Buscar usuario
    const user = await this.usersService.findByEmail(email);
    if (!user) {
      throw new UnauthorizedException('Credenciales inválidas');
    }

    // 2. Verificar contraseña
    const isValid = await CryptoUtil.comparePassword(
      password, 
      user.password_hash
    );
    if (!isValid) {
      await this.handleFailedLogin(user.id);
      throw new UnauthorizedException('Credenciales inválidas');
    }

    // 3. Generar tokens
    const payload = {
      user_id: user.id,
      tenant_id: user.tenant_id,
      email: user.email,
    };

    const access_token = this.jwtService.sign(payload, {
      expiresIn: '1h',
    });

    const refresh_token = await this.generateRefreshToken(user.id);

    // 4. Actualizar last_login
    await this.usersService.updateLastLogin(user.id);

    return {
      access_token,
      refresh_token,
      expires_in: 3600,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
      },
    };
  }

  private async handleFailedLogin(userId: string) {
    // Incrementar failed_attempts
    // Bloquear cuenta si >= 5
  }

  private async generateRefreshToken(userId: string): Promise<string> {
    // Generar token aleatorio
    // Guardar en BD
    // Retornar token
  }
}
```

#### Paso 4: Crear el Controlador de Autenticación

**Backend: `src/modules/auth/auth.controller.ts`**

```typescript
import { Controller, Post, Body } from '@nestjs/common';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';

@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @Post('login')
  async login(@Body() loginDto: LoginDto) {
    return this.authService.login(
      loginDto.email, 
      loginDto.password
    );
  }

  @Post('logout')
  async logout() {
    // Revocar refresh token
  }

  @Post('refresh')
  async refresh() {
    // Renovar access token
  }
}
```

#### Paso 5: Crear Guards de Autenticación

**Backend: `src/common/guards/jwt-auth.guard.ts`**

```typescript
import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private jwtService: JwtService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const token = this.extractToken(request);

    if (!token) {
      return false;
    }

    try {
      const payload = this.jwtService.verify(token);
      request.user = payload;
      return true;
    } catch {
      return false;
    }
  }

  private extractToken(request: any): string | null {
    const authHeader = request.headers.authorization;
    if (!authHeader) return null;
    
    const [type, token] = authHeader.split(' ');
    return type === 'Bearer' ? token : null;
  }
}
```

#### Paso 6: Implementar Rate Limiting

**Backend: `src/app.module.ts`**

```typescript
import { ThrottlerModule } from '@nestjs/throttler';

@Module({
  imports: [
    ThrottlerModule.forRoot({
      ttl: 60,      // 60 segundos
      limit: 100,   // 100 peticiones
    }),
    // ... otros módulos
  ],
})
export class AppModule {}
```

**Backend: Proteger endpoint de login:**

```typescript
import { Throttle } from '@nestjs/throttler';

@Controller('auth')
export class AuthController {
  @Post('login')
  @Throttle(5, 900)  // 5 intentos cada 15 minutos
  async login(@Body() loginDto: LoginDto) {
    // ...
  }
}
```

#### Paso 7: Frontend - Página de Login

**Frontend: `src/app/login/page.tsx`**

```typescript
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import apiClient from '@/lib/api/client';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await apiClient.post('/auth/login', {
        email,
        password,
      });

      // Guardar tokens
      localStorage.setItem('access_token', response.data.access_token);
      localStorage.setItem('refresh_token', response.data.refresh_token);

      // Redirigir a dashboard
      router.push('/dashboard');
    } catch (err: any) {
      setError(
        err.response?.data?.message || 
        'Error al iniciar sesión'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="w-full max-w-md p-8 bg-white rounded-lg shadow">
        <h1 className="text-2xl font-bold mb-6">Iniciar Sesión</h1>
        
        {error && (
          <div className="mb-4 p-3 bg-red-100 text-red-700 rounded">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="mb-4">
            <label className="block text-sm font-medium mb-2">
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3 py-2 border rounded"
              required
            />
          </div>

          <div className="mb-6">
            <label className="block text-sm font-medium mb-2">
              Contraseña
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3 py-2 border rounded"
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            {loading ? 'Iniciando...' : 'Iniciar Sesión'}
          </button>
        </form>
      </div>
    </div>
  );
}
```

#### Paso 8: Testing

**Crear tests unitarios:**

```bash
cd apps/backend
npm install -D @nestjs/testing jest
```

**Backend: `src/modules/auth/auth.service.spec.ts`**

```typescript
import { Test } from '@nestjs/testing';
import { AuthService } from './auth.service';
import { UsersService } from '../users/users.service';
import { JwtService } from '@nestjs/jwt';

describe('AuthService', () => {
  let service: AuthService;

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: UsersService,
          useValue: {
            findByEmail: jest.fn(),
            updateLastLogin: jest.fn(),
          },
        },
        {
          provide: JwtService,
          useValue: {
            sign: jest.fn(() => 'mock_token'),
          },
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  // Más tests...
});
```

**Ejecutar tests:**

```bash
npm run test
```

---

### SEMANA 3-4: MÓDULO 2 - MULTI-TENANCY

#### Paso 1: Implementar Tenant Injector Middleware

**Backend: `src/common/middleware/tenant.middleware.ts`**

```typescript
import { Injectable, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';

@Injectable()
export class TenantMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction) {
    // Extraer tenant_id del JWT (ya verificado por JwtAuthGuard)
    const user = (req as any).user;
    
    if (user && user.tenant_id) {
      (req as any).tenant_id = user.tenant_id;
    }
    
    next();
  }
}
```

#### Paso 2: Aplicar Middleware Globalmente

**Backend: `src/app.module.ts`**

```typescript
import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { TenantMiddleware } from './common/middleware/tenant.middleware';

@Module({
  // ...
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer
      .apply(TenantMiddleware)
      .forRoutes('*');
  }
}
```

#### Paso 3: Crear Decorador de Tenant

**Backend: `src/common/decorators/tenant.decorator.ts`**

```typescript
import { createParamDecorator, ExecutionContext } from '@nestjs/common';

export const TenantId = createParamDecorator(
  (data: unknown, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    return request.tenant_id;
  },
);
```

#### Paso 4: Implementar Row-Level Security en PostgreSQL

**Database: Ejecutar SQL:**

```sql
-- Habilitar RLS en todas las tablas multi-tenant
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE sales ENABLE ROW LEVEL SECURITY;

-- Crear política de aislamiento
CREATE POLICY tenant_isolation_products ON products
  FOR ALL
  USING (tenant_id = current_setting('app.tenant_id', true)::uuid);

CREATE POLICY tenant_isolation_inventory ON inventory
  FOR ALL
  USING (tenant_id = current_setting('app.tenant_id', true)::uuid);

CREATE POLICY tenant_isolation_sales ON sales
  FOR ALL
  USING (tenant_id = current_setting('app.tenant_id', true)::uuid);
```

#### Paso 5: Configurar Tenant en Cada Query

**Backend: Crear interceptor de base de datos:**

```typescript
import { Injectable } from '@nestjs/common';
import { InjectConnection } from '@nestjs/typeorm';
import { Connection } from 'typeorm';

@Injectable()
export class DatabaseService {
  constructor(
    @InjectConnection()
    private connection: Connection,
  ) {}

  async setTenant(tenantId: string) {
    await this.connection.query(
      `SET app.tenant_id = '${tenantId}'`
    );
  }

  async query(sql: string, params: any[]) {
    return this.connection.query(sql, params);
  }
}
```

#### Paso 6: Usar en Servicios

**Backend: `src/modules/products/products.service.ts`**

```typescript
import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../../common/services/database.service';

@Injectable()
export class ProductsService {
  constructor(private db: DatabaseService) {}

  async findAll(tenantId: string) {
    await this.db.setTenant(tenantId);
    
    // Esta query automáticamente filtra por tenant_id
    // gracias a Row-Level Security
    return this.db.query(
      'SELECT * FROM products WHERE is_active = true',
      []
    );
  }

  async findOne(id: string, tenantId: string) {
    await this.db.setTenant(tenantId);
    
    return this.db.query(
      'SELECT * FROM products WHERE id = $1',
      [id]
    );
  }
}
```

#### Paso 7: Testing Multi-Tenancy

**Crear tests para verificar aislamiento:**

```typescript
describe('Multi-Tenancy Isolation', () => {
  it('should not access data from another tenant', async () => {
    // Crear producto para tenant A
    const productA = await createProduct({
      tenant_id: 'tenant_A',
      name: 'Product A',
    });

    // Intentar acceder desde tenant B
    await setTenant('tenant_B');
    const result = await findProduct(productA.id);

    // No debe encontrar el producto
    expect(result).toBeNull();
  });
});
```

---

### SEMANA 5-6: MÓDULO 3 - USUARIOS Y ROLES (RBAC)

#### Paso 1: Crear Tablas de Roles y Permisos

**Database: `database/migrations/003_roles_permissions.sql`**

```sql
-- Tabla de roles
CREATE TABLE roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(50) UNIQUE NOT NULL,
  display_name VARCHAR(100) NOT NULL,
  description TEXT,
  hierarchy_level INTEGER NOT NULL,
  is_system_role BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Tabla de permisos
CREATE TABLE permissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) UNIQUE NOT NULL,
  category VARCHAR(50) NOT NULL,
  display_name VARCHAR(100) NOT NULL,
  description TEXT,
  risk_level VARCHAR(20) DEFAULT 'low'
);

-- Tabla de relación rol-permiso
CREATE TABLE role_permissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  role_id UUID REFERENCES roles(id) ON DELETE CASCADE,
  permission_id UUID REFERENCES permissions(id) ON DELETE CASCADE,
  UNIQUE(role_id, permission_id)
);

-- Tabla de relación usuario-rol
CREATE TABLE user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  role_id UUID REFERENCES roles(id),
  all_branches BOOLEAN DEFAULT false,
  branch_ids UUID[],
  valid_from TIMESTAMP DEFAULT NOW(),
  valid_until TIMESTAMP,
  is_active BOOLEAN DEFAULT true,
  assigned_by UUID REFERENCES users(id),
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(user_id, role_id)
);
```

#### Paso 2: Poblar Roles y Permisos

**Database: `database/seeds/001_roles_permissions.sql`**

```sql
-- Insertar roles
INSERT INTO roles (name, display_name, hierarchy_level) VALUES
('super_admin', 'Super Administrador', 1),
('owner', 'Dueño de Empresa', 2),
('manager', 'Gerente de Sucursal', 3),
('supervisor', 'Supervisor', 4),
('cashier', 'Cajero', 5),
('staff', 'Personal', 6);

-- Insertar algunos permisos de ejemplo
INSERT INTO permissions (name, category, display_name) VALUES
-- Productos
('products:create', 'products', 'Crear productos'),
('products:read', 'products', 'Ver productos'),
('products:update', 'products', 'Editar productos'),
('products:delete', 'products', 'Eliminar productos'),

-- Ventas
('sales:create', 'sales', 'Crear ventas'),
('sales:read', 'sales', 'Ver ventas'),
('sales:cancel', 'sales', 'Cancelar ventas'),
('sales:refund', 'sales', 'Reembolsar ventas'),

-- Inventario
('inventory:read', 'inventory', 'Ver inventario'),
('inventory:adjust', 'inventory', 'Ajustar inventario'),
('inventory:transfer', 'inventory', 'Transferir inventario');

-- Asignar permisos a roles
-- Ejemplo: Cajero
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r, permissions p
WHERE r.name = 'cashier'
AND p.name IN ('sales:create', 'sales:read', 'inventory:read');

-- Ejemplo: Gerente
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r, permissions p
WHERE r.name = 'manager'
AND p.name IN (
  'products:create', 'products:read', 'products:update',
  'sales:create', 'sales:read', 'sales:cancel',
  'inventory:read', 'inventory:adjust'
);
```

#### Paso 3: Crear Guard de Permisos

**Backend: `src/common/guards/permissions.guard.ts`**

```typescript
import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PermissionsService } from '../../modules/permissions/permissions.service';

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    private permissionsService: PermissionsService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredPermissions = this.reflector.get<string[]>(
      'permissions',
      context.getHandler(),
    );

    if (!requiredPermissions) {
      return true;  // No se requieren permisos específicos
    }

    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user) {
      return false;
    }

    // Verificar si el usuario tiene los permisos requeridos
    const hasPermission = await this.permissionsService.userHasPermissions(
      user.user_id,
      requiredPermissions,
    );

    return hasPermission;
  }
}
```

#### Paso 4: Crear Decorador de Permisos

**Backend: `src/common/decorators/permissions.decorator.ts`**

```typescript
import { SetMetadata } from '@nestjs/common';

export const RequirePermissions = (...permissions: string[]) =>
  SetMetadata('permissions', permissions);
```

#### Paso 5: Implementar Servicio de Permisos

**Backend: `src/modules/permissions/permissions.service.ts`**

```typescript
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

@Injectable()
export class PermissionsService {
  constructor(
    @InjectRepository(UserRole)
    private userRolesRepo: Repository<UserRole>,
    @InjectRepository(RolePermission)
    private rolePermissionsRepo: Repository<RolePermission>,
  ) {}

  async userHasPermissions(
    userId: string,
    requiredPermissions: string[],
  ): Promise<boolean> {
    // 1. Obtener roles del usuario
    const userRoles = await this.userRolesRepo.find({
      where: { user_id: userId, is_active: true },
    });

    if (userRoles.length === 0) {
      return false;
    }

    const roleIds = userRoles.map(ur => ur.role_id);

    // 2. Obtener permisos de esos roles
    const permissions = await this.rolePermissionsRepo
      .createQueryBuilder('rp')
      .innerJoin('permissions', 'p', 'p.id = rp.permission_id')
      .where('rp.role_id IN (:...roleIds)', { roleIds })
      .select('p.name')
      .getRawMany();

    const userPermissions = permissions.map(p => p.name);

    // 3. Verificar si tiene TODOS los permisos requeridos
    return requiredPermissions.every(
      perm => userPermissions.includes(perm)
    );
  }
}
```

#### Paso 6: Usar en Controladores

**Backend: `src/modules/products/products.controller.ts`**

```typescript
import { Controller, Get, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';

@Controller('products')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class ProductsController {
  @Get()
  @RequirePermissions('products:read')
  async findAll() {
    // Solo usuarios con permiso 'products:read' pueden acceder
    return this.productsService.findAll();
  }

  @Post()
  @RequirePermissions('products:create')
  async create() {
    // Solo usuarios con permiso 'products:create' pueden acceder
    return this.productsService.create();
  }
}
```

---

### SEMANA 7-8: MÓDULO 13 (BÁSICO) - PANEL SUPER ADMIN

#### Paso 1: Crear Entidad de Tenant

**Backend: `src/modules/tenants/entities/tenant.entity.ts`**

```typescript
import { Entity, Column, PrimaryGeneratedColumn } from 'typeorm';

@Entity('tenants')
export class Tenant {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  name: string;

  @Column({ unique: true })
  slug: string;

  @Column()
  email: string;

  @Column({ nullable: true })
  phone: string;

  @Column({ default: true })
  is_active: boolean;

  @Column({ default: 'trial' })
  subscription_status: string;

  @Column({ type: 'timestamp', nullable: true })
  subscription_expires_at: Date;

  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  created_at: Date;

  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  updated_at: Date;
}
```

#### Paso 2: Crear CRUD de Tenants

**Backend: `src/modules/tenants/tenants.service.ts`**

```typescript
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Tenant } from './entities/tenant.entity';

@Injectable()
export class TenantsService {
  constructor(
    @InjectRepository(Tenant)
    private tenantsRepo: Repository<Tenant>,
  ) {}

  async create(createTenantDto: CreateTenantDto) {
    const tenant = this.tenantsRepo.create(createTenantDto);
    return this.tenantsRepo.save(tenant);
  }

  async findAll() {
    return this.tenantsRepo.find({
      order: { created_at: 'DESC' },
    });
  }

  async findOne(id: string) {
    return this.tenantsRepo.findOne({ where: { id } });
  }

  async suspend(id: string) {
    return this.tenantsRepo.update(id, { is_active: false });
  }

  async activate(id: string) {
    return this.tenantsRepo.update(id, { is_active: true });
  }
}
```

#### Paso 3: Crear Guard de Super Admin

**Backend: `src/common/guards/super-admin.guard.ts`**

```typescript
import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';

@Injectable()
export class SuperAdminGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const user = request.user;

    // Verificar si el usuario tiene rol de super_admin
    return user && user.role === 'super_admin';
  }
}
```

#### Paso 4: Proteger Endpoints de Super Admin

**Backend: `src/modules/tenants/tenants.controller.ts`**

```typescript
import { Controller, Get, Post, UseGuards } from '@nestjs/common';
import { SuperAdminGuard } from '../../common/guards/super-admin.guard';

@Controller('admin/tenants')
@UseGuards(JwtAuthGuard, SuperAdminGuard)
export class TenantsController {
  constructor(private tenantsService: TenantsService) {}

  @Get()
  async findAll() {
    return this.tenantsService.findAll();
  }

  @Post()
  async create(@Body() createTenantDto: CreateTenantDto) {
    return this.tenantsService.create(createTenantDto);
  }

  @Post(':id/suspend')
  async suspend(@Param('id') id: string) {
    return this.tenantsService.suspend(id);
  }
}
```

#### Paso 5: Frontend - Panel de Super Admin

**Frontend: `src/app/admin/tenants/page.tsx`**

```typescript
'use client';

import { useQuery } from '@tanstack/react-query';
import apiClient from '@/lib/api/client';

export default function TenantsPage() {
  const { data: tenants, isLoading } = useQuery({
    queryKey: ['tenants'],
    queryFn: async () => {
      const response = await apiClient.get('/admin/tenants');
      return response.data;
    },
  });

  if (isLoading) {
    return <div>Cargando...</div>;
  }

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-6">Negocios</h1>
      
      <div className="bg-white rounded-lg shadow">
        <table className="w-full">
          <thead>
            <tr className="border-b">
              <th className="p-4 text-left">Nombre</th>
              <th className="p-4 text-left">Email</th>
              <th className="p-4 text-left">Estado</th>
              <th className="p-4 text-left">Creado</th>
              <th className="p-4 text-left">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {tenants.map((tenant) => (
              <tr key={tenant.id} className="border-b">
                <td className="p-4">{tenant.name}</td>
                <td className="p-4">{tenant.email}</td>
                <td className="p-4">
                  <span className={`px-2 py-1 rounded ${
                    tenant.is_active 
                      ? 'bg-green-100 text-green-800' 
                      : 'bg-red-100 text-red-800'
                  }`}>
                    {tenant.is_active ? 'Activo' : 'Suspendido'}
                  </span>
                </td>
                <td className="p-4">
                  {new Date(tenant.created_at).toLocaleDateString()}
                </td>
                <td className="p-4">
                  <button className="text-blue-600">
                    Ver detalles
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
```

---

**Checkpoint de la Fase 1:**

Al terminar las primeras 8 semanas, debes tener:

✅ Sistema de autenticación completo (login, logout, refresh)  
✅ Seguridad implementada (JWT, rate limiting, hash de contraseñas)  
✅ Multi-tenancy funcional con aislamiento de datos  
✅ Sistema de roles y permisos (RBAC) operativo  
✅ Panel básico de Super Admin  
✅ Tests unitarios de componentes críticos  
✅ Documentación de APIs (Swagger/OpenAPI)  

**Antes de continuar a la Fase 2:**

1. Hacer revisión de código (code review)
2. Verificar que todos los tests pasen
3. Hacer pruebas manuales exhaustivas
4. Documentar decisiones técnicas importantes
5. Hacer backup de la base de datos
6. Celebrar 🎉 (¡completaste la parte más difícil!)

---

¿Quieres que continúe con las Fases 2, 3, 4, 5 y 6? Esta es la estructura completa que seguiremos:

**Fase 2 (Semanas 9-16):** Sedes, Productos, Inventario, Clientes  
**Fase 3 (Semanas 17-24):** Sesiones de Caja, Ventas, Pagos  
**Fase 4 (Semanas 25-28):** Reportes, Dashboard, Auditoría  
**Fase 5 (Semanas 29-32):** Suscripciones, Facturación  
**Fase 6 (Post-lanzamiento):** Features extras  

Cada fase tiene el mismo nivel de detalle paso a paso que la Fase 1.