# GUÍA COMPLETA: ENTORNO DE DESARROLLO PROFESIONAL
## Backend (Claude Code) + Frontend (Cursor) + Multi-Agentes + Skills

**Versión:** 1.0  
**Fecha:** Febrero 2026  
**Stack:** Django + React + PostgreSQL

---

## TABLA DE CONTENIDOS

1. [Arquitectura del Entorno](#1-arquitectura-del-entorno)
2. [Configuración de Claude Code (Backend)](#2-configuración-de-claude-code-backend)
3. [Configuración de Cursor (Frontend)](#3-configuración-de-cursor-frontend)
4. [Sistema de Multi-Agentes](#4-sistema-de-multi-agentes)
5. [Skills Personalizados](#5-skills-personalizados)
6. [Workflows de Trabajo](#6-workflows-de-trabajo)
7. [Mejores Prácticas](#7-mejores-prácticas)

---

## 1. ARQUITECTURA DEL ENTORNO

### 1.1 Visión General

```
┌─────────────────────────────────────────────────────────────┐
│                    TU WORKSPACE                             │
└─────────────────────────────────────────────────────────────┘

📁 inventario-pos-saas/
├── 📁 backend/                    ← Claude Code (Terminal)
│   ├── 📁 src/
│   ├── 📁 tests/
│   ├── 📁 .claude/                ← Skills Backend
│   ├── 📄 .claude-code.json       ← Configuración
│   └── 📄 requirements.txt
│
├── 📁 frontend/                   ← Cursor (IDE)
│   ├── 📁 src/
│   ├── 📁 tests/
│   ├── 📁 .cursor/                ← Skills Frontend
│   ├── 📄 .cursor-rules           ← Reglas de Cursor
│   └── 📄 package.json
│
├── 📁 .skills/                    ← Skills Compartidos
│   ├── 📁 security/
│   ├── 📁 testing/
│   ├── 📁 best-practices/
│   └── 📁 architecture/
│
└── 📁 docs/
    ├── 📄 ARCHITECTURE.md
    ├── 📄 API.md
    └── 📄 WORKFLOWS.md
```

### 1.2 Separación de Responsabilidades

| Herramienta | Responsabilidad | Cuándo Usar |
|-------------|-----------------|-------------|
| **Claude Code** | Backend, API, Base de Datos, Tests Backend | Terminal, comandos, scripts |
| **Cursor** | Frontend, UI/UX, Componentes React, Tests Frontend | Edición de código visual |
| **Multi-Agentes** | Orquestación, Revisión, Coordinación | Tareas complejas multi-archivo |

---

## 2. CONFIGURACIÓN DE CLAUDE CODE (BACKEND)

### 2.1 ¿Qué es Claude Code?

**Claude Code** es una herramienta de línea de comandos que permite a Claude:
- Ejecutar comandos de terminal
- Crear y editar archivos
- Ejecutar tests
- Hacer commits de git
- Todo desde la terminal

### 2.2 Instalación de Claude Code

```bash
# 1. Instalar Claude Code
npm install -g @anthropic-ai/claude-code

# 2. Verificar instalación
claude-code --version

# 3. Inicializar en el proyecto backend
cd inventario-pos-saas/backend
claude-code init

# Esto crea:
# - .claude-code.json (configuración)
# - .claude/ (directorio para skills)
```

### 2.3 Configuración: `.claude-code.json`

```json
{
  "version": "1.0",
  "project": {
    "name": "Inventario POS Backend",
    "type": "django",
    "description": "Backend Django REST Framework para sistema SaaS de inventario"
  },
  "skills": {
    "enabled": true,
    "paths": [
      "./.claude/skills",
      "../.skills/security",
      "../.skills/testing",
      "../.skills/best-practices"
    ]
  },
  "context": {
    "includeFiles": [
      "README.md",
      "ARCHITECTURE.md",
      "requirements.txt",
      "pyproject.toml"
    ],
    "excludePatterns": [
      "**/__pycache__/**",
      "**/migrations/**",
      "**/.env",
      "**/venv/**",
      "**/node_modules/**"
    ]
  },
  "autoCommit": {
    "enabled": true,
    "messageTemplate": "feat: {description}",
    "requireTests": true
  },
  "testing": {
    "framework": "pytest",
    "command": "pytest tests/",
    "coverage": {
      "enabled": true,
      "minCoverage": 80
    },
    "runBeforeCommit": true
  },
  "linting": {
    "enabled": true,
    "tools": ["pylint", "black", "isort", "mypy"],
    "fixOnSave": true
  }
}
```

### 2.4 Estructura de Skills para Backend

```
backend/.claude/skills/
├── 📄 SKILL.md                      ← Skill principal
├── 📁 django/
│   ├── 📄 models.md                 ← Cómo crear modelos
│   ├── 📄 views.md                  ← Cómo crear vistas
│   ├── 📄 serializers.md            ← Cómo crear serializers
│   └── 📄 tests.md                  ← Cómo escribir tests
├── 📁 security/
│   ├── 📄 authentication.md         ← JWT, OAuth
│   ├── 📄 permissions.md            ← RBAC, Row-Level Security
│   ├── 📄 validation.md             ← Validación de inputs
│   └── 📄 owasp-top-10.md          ← OWASP Top 10
└── 📁 database/
    ├── 📄 migrations.md             ← Migraciones Django
    ├── 📄 queries.md                ← Optimización de queries
    └── 📄 transactions.md           ← Manejo de transacciones
```

### 2.5 Ejemplo: Skill Principal Backend

**Archivo:** `backend/.claude/skills/SKILL.md`

```markdown
# Backend Django REST Framework - Skill Principal

## Objetivo
Desarrollar el backend del sistema SaaS de inventario y POS usando Django REST Framework con las mejores prácticas de seguridad, testing y arquitectura.

## Stack Tecnológico
- **Framework:** Django 5.0 + Django REST Framework 3.14
- **Base de Datos:** PostgreSQL 14+
- **Cache:** Redis 7+
- **Testing:** pytest + pytest-django + factory_boy
- **Linting:** pylint, black, isort, mypy
- **Autenticación:** JWT (djangorestframework-simplejwt)

## Principios Fundamentales

### 1. Test-Driven Development (TDD)
SIEMPRE escribir tests ANTES del código de implementación.

**Flujo obligatorio:**
```python
# 1. RED - Escribir test que falla
def test_user_can_login_with_valid_credentials():
    user = UserFactory(email='test@example.com')
    response = client.post('/api/auth/login', {
        'email': 'test@example.com',
        'password': 'Password123!'
    })
    assert response.status_code == 200
    assert 'access_token' in response.json()

# 2. GREEN - Implementar código mínimo
@api_view(['POST'])
def login(request):
    # Código mínimo para pasar el test
    pass

# 3. REFACTOR - Mejorar el código
@api_view(['POST'])
def login(request):
    serializer = LoginSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    # ...código limpio y refactorizado
```

### 2. Seguridad (OWASP Top 10)

**A01: Broken Access Control**
```python
# ✅ CORRECTO - Siempre validar permisos
class ProductViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated, HasProductPermission]
    
    def get_queryset(self):
        # Row-Level Security
        return Product.objects.filter(
            tenant_id=self.request.user.tenant_id
        )
```

**A03: Injection**
```python
# ❌ INCORRECTO - SQL Injection vulnerable
Product.objects.raw(f"SELECT * FROM products WHERE name = '{user_input}'")

# ✅ CORRECTO - Usar ORM de Django
Product.objects.filter(name=user_input)
```

**A02: Cryptographic Failures**
```python
# ✅ CORRECTO - Siempre hashear contraseñas
from django.contrib.auth.hashers import make_password

user.password = make_password(plain_password)
user.save()
```

### 3. Arquitectura de Modelos Django

**Estructura obligatoria:**
```python
from django.db import models
from django.core.validators import MinValueValidator
import uuid

class BaseModel(models.Model):
    """Modelo base con campos comunes"""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    deleted_at = models.DateTimeField(null=True, blank=True)
    
    class Meta:
        abstract = True

class Product(BaseModel):
    tenant = models.ForeignKey('Tenant', on_delete=models.CASCADE)
    name = models.CharField(max_length=255)
    sku = models.CharField(max_length=50)
    base_price = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        validators=[MinValueValidator(0)]
    )
    is_active = models.BooleanField(default=True)
    
    class Meta:
        db_table = 'products'
        unique_together = [['tenant', 'sku']]
        indexes = [
            models.Index(fields=['tenant', 'sku']),
            models.Index(fields=['tenant', 'is_active']),
        ]
    
    def __str__(self):
        return f"{self.name} ({self.sku})"
```

### 4. Serializers de DRF

**Patrón obligatorio:**
```python
from rest_framework import serializers
from .models import Product

class ProductSerializer(serializers.ModelSerializer):
    # Campos de solo lectura calculados
    available_quantity = serializers.SerializerMethodField()
    
    class Meta:
        model = Product
        fields = [
            'id', 'name', 'sku', 'base_price', 
            'is_active', 'available_quantity'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']
    
    def get_available_quantity(self, obj):
        # Lógica de cálculo
        return obj.inventory.aggregate(
            total=Sum('available_quantity')
        )['total'] or 0
    
    def validate_sku(self, value):
        """Validación personalizada"""
        if len(value) < 3:
            raise serializers.ValidationError("SKU muy corto")
        return value.upper()
    
    def create(self, validated_data):
        # Agregar tenant automáticamente
        validated_data['tenant'] = self.context['request'].user.tenant
        return super().create(validated_data)
```

### 5. ViewSets y Permisos

```python
from rest_framework import viewsets, filters
from rest_framework.decorators import action
from rest_framework.response import Response
from django_filters.rest_framework import DjangoFilterBackend

class ProductViewSet(viewsets.ModelViewSet):
    serializer_class = ProductSerializer
    permission_classes = [IsAuthenticated, HasProductPermission]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter]
    filterset_fields = ['category', 'is_active']
    search_fields = ['name', 'sku', 'barcode']
    
    def get_queryset(self):
        # Row-Level Security - SIEMPRE filtrar por tenant
        return Product.objects.filter(
            tenant_id=self.request.user.tenant_id,
            deleted_at__isnull=True
        ).select_related('category')
    
    @action(detail=True, methods=['post'])
    def adjust_inventory(self, request, pk=None):
        """Endpoint personalizado para ajustar inventario"""
        product = self.get_object()
        quantity = request.data.get('quantity')
        
        # Validación
        if not quantity:
            return Response(
                {'error': 'quantity is required'},
                status=400
            )
        
        # Lógica de negocio
        product.inventory.update(quantity=quantity)
        
        return Response({'status': 'success'})
```

### 6. Tests con pytest

**Estructura de tests:**
```python
# tests/test_products.py
import pytest
from rest_framework.test import APIClient
from apps.products.models import Product
from tests.factories import UserFactory, ProductFactory, TenantFactory

@pytest.fixture
def api_client():
    return APIClient()

@pytest.fixture
def authenticated_client(api_client):
    user = UserFactory()
    api_client.force_authenticate(user=user)
    return api_client, user

@pytest.mark.django_db
class TestProductViewSet:
    def test_list_products_requires_authentication(self, api_client):
        """Test: Listar productos requiere autenticación"""
        response = api_client.get('/api/products/')
        assert response.status_code == 401
    
    def test_user_can_list_only_their_tenant_products(self, authenticated_client):
        """Test: Usuario solo ve productos de su tenant"""
        client, user = authenticated_client
        
        # Crear productos de diferentes tenants
        own_product = ProductFactory(tenant=user.tenant)
        other_product = ProductFactory(tenant=TenantFactory())
        
        response = client.get('/api/products/')
        
        assert response.status_code == 200
        product_ids = [p['id'] for p in response.json()['results']]
        assert str(own_product.id) in product_ids
        assert str(other_product.id) not in product_ids
    
    def test_create_product_with_valid_data(self, authenticated_client):
        """Test: Crear producto con datos válidos"""
        client, user = authenticated_client
        
        payload = {
            'name': 'Coca Cola 600ml',
            'sku': 'COCA-600',
            'base_price': '15.00'
        }
        
        response = client.post('/api/products/', payload)
        
        assert response.status_code == 201
        assert Product.objects.filter(sku='COCA-600').exists()
        
        product = Product.objects.get(sku='COCA-600')
        assert product.tenant == user.tenant  # Auto-asignado
```

## Comandos Comunes

### Crear nueva app
```bash
python manage.py startapp nombre_app
# Luego mover a apps/nombre_app/
```

### Crear migraciones
```bash
python manage.py makemigrations
python manage.py migrate
```

### Ejecutar tests
```bash
# Todos los tests
pytest

# Tests específicos
pytest tests/test_products.py

# Con coverage
pytest --cov=apps --cov-report=html

# En modo watch
ptw -- tests/
```

### Linting y formateo
```bash
# Black (formateo)
black apps/ tests/

# isort (imports)
isort apps/ tests/

# pylint (linting)
pylint apps/

# mypy (type checking)
mypy apps/
```

## Checklist Antes de Commit

- [ ] Todos los tests pasan (pytest)
- [ ] Coverage >= 80%
- [ ] Black ejecutado
- [ ] isort ejecutado
- [ ] pylint sin errores críticos
- [ ] mypy sin errores
- [ ] Migraciones creadas (si aplica)
- [ ] Documentación actualizada

## Referencias Rápidas

- Django Docs: https://docs.djangoproject.com/
- DRF Docs: https://www.django-rest-framework.org/
- OWASP Top 10: https://owasp.org/Top10/
- pytest: https://docs.pytest.org/
```

---

## 3. CONFIGURACIÓN DE CURSOR (FRONTEND)

### 3.1 ¿Qué es Cursor?

**Cursor** es un IDE basado en VS Code con IA integrada que:
- Entiende tu código completo
- Sugiere código context-aware
- Refactoriza automáticamente
- Genera tests
- Tiene comandos con IA (Cmd+K)

### 3.2 Instalación de Cursor

```bash
# 1. Descargar de: https://cursor.sh
# 2. Instalar la aplicación
# 3. Abrir el proyecto frontend
# 4. Cursor detectará automáticamente tu stack (React + TypeScript)
```

### 3.3 Configuración: `.cursor-rules`

**Archivo:** `frontend/.cursorrules`

```markdown
# Cursor AI Rules - Frontend React TypeScript

## Stack
- React 18 + TypeScript 5
- Vite 5 (build tool)
- TanStack Query (API calls)
- Zustand (state management)
- TailwindCSS (styling)
- React Router v6 (routing)
- React Hook Form + Zod (forms)
- Vitest + Testing Library (tests)

## Principios

### 1. SIEMPRE TypeScript Estricto
```typescript
// ✅ CORRECTO
interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
}

const user: User = {
  id: '123',
  email: 'test@example.com',
  firstName: 'John',
  lastName: 'Doe'
};

// ❌ INCORRECTO - No usar any
const user: any = { ... };
```

### 2. Componentes Funcionales con Hooks
```typescript
// ✅ CORRECTO
interface ProductCardProps {
  product: Product;
  onAddToCart: (productId: string) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({ 
  product, 
  onAddToCart 
}) => {
  const [quantity, setQuantity] = useState(1);
  
  return (
    <div className="card">
      <h3>{product.name}</h3>
      <button onClick={() => onAddToCart(product.id)}>
        Agregar al carrito
      </button>
    </div>
  );
};
```

### 3. Custom Hooks para Lógica Reutilizable
```typescript
// hooks/useProducts.ts
export const useProducts = () => {
  return useQuery({
    queryKey: ['products'],
    queryFn: async () => {
      const response = await api.get('/products');
      return response.data;
    }
  });
};

// Uso en componente
const { data: products, isLoading } = useProducts();
```

### 4. Zod para Validación
```typescript
import { z } from 'zod';

const productSchema = z.object({
  name: z.string().min(3, 'Nombre muy corto'),
  sku: z.string().regex(/^[A-Z0-9-]+$/),
  price: z.number().positive()
});

type ProductFormData = z.infer<typeof productSchema>;
```

### 5. TailwindCSS para Estilos
```typescript
// ✅ CORRECTO - Usar Tailwind
<button className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600">
  Click me
</button>

// ❌ EVITAR - CSS-in-JS o inline styles
<button style={{ padding: '8px 16px', background: 'blue' }}>
  Click me
</button>
```

### 6. Tests con Vitest
```typescript
// ProductCard.test.tsx
import { render, screen, fireEvent } from '@testing-library/react';
import { ProductCard } from './ProductCard';

describe('ProductCard', () => {
  it('renders product name', () => {
    const product = { id: '1', name: 'Test Product', price: 10 };
    render(<ProductCard product={product} onAddToCart={() => {}} />);
    
    expect(screen.getByText('Test Product')).toBeInTheDocument();
  });
  
  it('calls onAddToCart when button clicked', () => {
    const mockAddToCart = vi.fn();
    const product = { id: '1', name: 'Test', price: 10 };
    
    render(<ProductCard product={product} onAddToCart={mockAddToCart} />);
    fireEvent.click(screen.getByText('Agregar al carrito'));
    
    expect(mockAddToCart).toHaveBeenCalledWith('1');
  });
});
```

## Estructura de Carpetas
```
src/
├── components/         # Componentes reutilizables
│   ├── ui/            # Componentes UI básicos
│   └── features/      # Componentes específicos de features
├── pages/             # Páginas/Rutas
├── hooks/             # Custom hooks
├── stores/            # Zustand stores
├── services/          # API calls
├── types/             # TypeScript types
├── utils/             # Utilidades
└── __tests__/         # Tests
```

## Checklist Antes de Commit
- [ ] npm run type-check (sin errores de TypeScript)
- [ ] npm run lint (sin errores de ESLint)
- [ ] npm run test (todos los tests pasan)
- [ ] npm run build (build exitoso)
```

### 3.4 Configuración: `.vscode/settings.json`

```json
{
  "editor.formatOnSave": true,
  "editor.codeActionsOnSave": {
    "source.fixAll.eslint": true,
    "source.organizeImports": true
  },
  "typescript.tsdk": "node_modules/typescript/lib",
  "typescript.enablePromptUseWorkspaceTsdk": true,
  "tailwindCSS.experimental.classRegex": [
    ["cva\\(([^)]*)\\)", "[\"'`]([^\"'`]*).*?[\"'`]"],
    ["cx\\(([^)]*)\\)", "(?:'|\"|`)([^']*)(?:'|\"|`)"]
  ]
}
```

---

## 4. SISTEMA DE MULTI-AGENTES

### 4.1 ¿Qué son los Multi-Agentes?

Los **multi-agentes** son múltiples instancias de IA trabajando juntas, cada una especializada en una tarea específica.

### 4.2 Arquitectura de Multi-Agentes

```
┌────────────────────────────────────────────────────┐
│              ORQUESTADOR (Main Agent)              │
│  Coordina y distribuye tareas a agentes           │
└────────────────────────────────────────────────────┘
                         │
        ┌────────────────┼────────────────┐
        │                │                │
        ▼                ▼                ▼
┌──────────────┐  ┌──────────────┐  ┌──────────────┐
│   Backend    │  │  Frontend    │  │   Reviewer   │
│    Agent     │  │    Agent     │  │    Agent     │
│              │  │              │  │              │
│ Django       │  │ React        │  │ Seguridad    │
│ Tests        │  │ Components   │  │ Tests        │
│ API          │  │ UI/UX        │  │ Best Practices│
└──────────────┘  └──────────────┘  └──────────────┘
```

### 4.3 Implementación con MCP (Model Context Protocol)

**Archivo:** `.skills/multi-agent-config.json`

```json
{
  "agents": [
    {
      "name": "orchestrator",
      "role": "coordinator",
      "description": "Coordina y distribuye tareas entre agentes especializados",
      "skills": [
        "task-decomposition",
        "agent-selection",
        "result-aggregation"
      ],
      "decisionRules": {
        "backend": ["api", "database", "django", "python", "models", "migrations"],
        "frontend": ["react", "component", "ui", "typescript", "css", "page"],
        "reviewer": ["review", "test", "security", "validate", "check"]
      }
    },
    {
      "name": "backend-agent",
      "role": "backend-developer",
      "description": "Especialista en Django REST Framework",
      "skillsPaths": [
        ".skills/security/",
        ".skills/testing/",
        "backend/.claude/skills/"
      ],
      "capabilities": [
        "create-models",
        "create-serializers",
        "create-viewsets",
        "write-tests",
        "create-migrations",
        "optimize-queries"
      ],
      "constraints": {
        "alwaysRunTests": true,
        "requireCoverage": 80,
        "followTDD": true
      }
    },
    {
      "name": "frontend-agent",
      "role": "frontend-developer",
      "description": "Especialista en React + TypeScript",
      "skillsPaths": [
        ".skills/best-practices/",
        "frontend/.cursor/"
      ],
      "capabilities": [
        "create-components",
        "create-hooks",
        "create-pages",
        "write-tests",
        "style-with-tailwind"
      ],
      "constraints": {
        "strictTypeScript": true,
        "testCoverage": 70,
        "accessibility": "WCAG-AA"
      }
    },
    {
      "name": "security-agent",
      "role": "security-reviewer",
      "description": "Revisor de seguridad y OWASP",
      "skillsPaths": [
        ".skills/security/"
      ],
      "capabilities": [
        "owasp-check",
        "sql-injection-check",
        "xss-check",
        "auth-review",
        "permissions-review"
      ],
      "mustApprove": true
    },
    {
      "name": "test-agent",
      "role": "qa-tester",
      "description": "Especialista en testing",
      "skillsPaths": [
        ".skills/testing/"
      ],
      "capabilities": [
        "write-unit-tests",
        "write-integration-tests",
        "check-coverage",
        "run-tests"
      ],
      "requirements": {
        "minCoverage": 80,
        "allTestsPass": true
      }
    }
  ],
  "workflows": {
    "create-feature": {
      "steps": [
        {
          "agent": "orchestrator",
          "action": "decompose-task",
          "output": "task-plan"
        },
        {
          "agent": "backend-agent",
          "action": "implement-backend",
          "input": "task-plan",
          "output": "backend-code"
        },
        {
          "agent": "test-agent",
          "action": "create-backend-tests",
          "input": "backend-code",
          "output": "backend-tests"
        },
        {
          "agent": "security-agent",
          "action": "review-security",
          "input": "backend-code",
          "output": "security-report"
        },
        {
          "agent": "frontend-agent",
          "action": "implement-frontend",
          "input": "task-plan",
          "output": "frontend-code"
        },
        {
          "agent": "test-agent",
          "action": "create-frontend-tests",
          "input": "frontend-code",
          "output": "frontend-tests"
        },
        {
          "agent": "orchestrator",
          "action": "integrate-and-verify",
          "input": ["backend-code", "frontend-code", "security-report"],
          "output": "final-result"
        }
      ]
    }
  }
}
```

### 4.4 Ejemplo de Conversación Multi-Agente

```
┌─────────────────────────────────────────────────────────┐
│ USUARIO                                                  │
└─────────────────────────────────────────────────────────┘
"Crea el endpoint de login con autenticación JWT"

┌─────────────────────────────────────────────────────────┐
│ ORCHESTRATOR                                             │
└─────────────────────────────────────────────────────────┘
Analizando tarea...
Detecté: ["api", "authentication", "jwt"] → Backend Agent
También requiere: seguridad y tests
Plan:
1. Backend Agent: Implementar endpoint
2. Test Agent: Crear tests
3. Security Agent: Revisar seguridad
4. Integrar todo

Delegando a Backend Agent...

┌─────────────────────────────────────────────────────────┐
│ BACKEND AGENT (consultando skills)                      │
└─────────────────────────────────────────────────────────┘
Consultando: .skills/security/authentication.md
Consultando: backend/.claude/skills/django/views.md

Voy a crear:
1. Serializer para login
2. Vista de login con JWT
3. Tests

[CREA CÓDIGO]

Código backend completado. Pasando a Test Agent...

┌─────────────────────────────────────────────────────────┐
│ TEST AGENT                                               │
└─────────────────────────────────────────────────────────┘
Consultando: .skills/testing/SKILL.md

Creando tests para login:
- test_login_with_valid_credentials ✓
- test_login_with_invalid_password ✓
- test_login_with_invalid_email ✓
- test_login_returns_jwt_tokens ✓

Coverage: 95% ✓
Todos los tests pasan ✓

Pasando a Security Agent...

┌─────────────────────────────────────────────────────────┐
│ SECURITY AGENT                                           │
└─────────────────────────────────────────────────────────┘
Consultando: .skills/security/owasp-top-10.md

Revisión de seguridad:
✓ A01 - Access Control: Implementado correctamente
✓ A02 - Crypto Failures: Password hasheado con bcrypt
✓ A03 - Injection: Usando ORM, no raw SQL
✓ A07 - Auth Failures: Rate limiting implementado
⚠️ ADVERTENCIA: Falta configurar CORS

Recomendación: Agregar django-cors-headers

Pasando a Orchestrator para integración...

┌─────────────────────────────────────────────────────────┐
│ ORCHESTRATOR                                             │
└─────────────────────────────────────────────────────────┘
Integrando resultados:
✓ Backend implementado
✓ Tests pasando (95% coverage)
✓ Seguridad revisada (1 advertencia)

Aplicando recomendación de Security Agent...
Agregando CORS configuration...

✅ COMPLETADO

Archivos creados:
- backend/apps/auth/serializers.py
- backend/apps/auth/views.py
- backend/tests/test_auth.py
- backend/config/cors.py

Tests: 4/4 passing ✓
Coverage: 95% ✓
Security: ⚠️ CORS configurado

¿Quieres que haga el commit?
```

---

## 5. SKILLS PERSONALIZADOS

### 5.1 Estructura de un Skill

```
.skills/
├── security/
│   ├── SKILL.md                    ← Skill principal
│   ├── authentication.md
│   ├── authorization.md
│   ├── owasp-top-10.md
│   ├── input-validation.md
│   └── examples/
│       ├── jwt-auth.py
│       └── rbac-example.py
│
├── testing/
│   ├── SKILL.md
│   ├── unit-tests.md
│   ├── integration-tests.md
│   ├── e2e-tests.md
│   ├── coverage.md
│   └── examples/
│       ├── pytest-example.py
│       └── vitest-example.ts
│
└── best-practices/
    ├── SKILL.md
    ├── clean-code.md
    ├── solid-principles.md
    ├── design-patterns.md
    └── code-review-checklist.md
```

### 5.2 Skill de Seguridad - OWASP Top 10

**Archivo:** `.skills/security/owasp-top-10.md`

```markdown
# OWASP Top 10 - Security Skill

## A01: Broken Access Control

### ¿Qué es?
Los usuarios pueden acceder a recursos que no deberían poder ver o modificar.

### Cómo Prevenirlo en Django

```python
# ❌ MAL - Sin validación de permisos
@api_view(['GET'])
def get_product(request, product_id):
    product = Product.objects.get(id=product_id)
    return Response(ProductSerializer(product).data)

# ✅ BIEN - Con validación de tenant y permisos
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_product(request, product_id):
    try:
        product = Product.objects.get(
            id=product_id,
            tenant=request.user.tenant  # Row-Level Security
        )
    except Product.DoesNotExist:
        return Response(
            {'error': 'Product not found'},
            status=404
        )
    
    # Verificar permisos
    if not request.user.has_perm('products.view_product'):
        return Response(
            {'error': 'Permission denied'},
            status=403
        )
    
    return Response(ProductSerializer(product).data)
```

### Checklist
- [ ] Todos los endpoints requieren autenticación
- [ ] Row-Level Security implementado (filtrar por tenant)
- [ ] Permisos verificados antes de cualquier operación
- [ ] IDs son UUIDs, no integers secuenciales
- [ ] No se puede acceder a recursos de otros tenants

---

## A02: Cryptographic Failures

### ¿Qué es?
Exposición de datos sensibles por falta de encriptación adecuada.

### Cómo Prevenirlo

```python
# ✅ BIEN - Hashear contraseñas
from django.contrib.auth.hashers import make_password, check_password

user.password = make_password('plain_password')
user.save()

# Verificar contraseña
is_valid = check_password('plain_password', user.password)

# ✅ BIEN - Variables de entorno para secrets
import os
SECRET_KEY = os.getenv('DJANGO_SECRET_KEY')
DATABASE_PASSWORD = os.getenv('DB_PASSWORD')

# ❌ MAL - Hardcoded secrets
SECRET_KEY = 'abc123'  # NUNCA HACER ESTO
```

### Checklist
- [ ] Todas las contraseñas hasheadas (bcrypt, argon2)
- [ ] No hay secretos en el código (usar .env)
- [ ] HTTPS en producción
- [ ] Datos sensibles encriptados en BD
- [ ] Tokens con expiración

---

## A03: Injection

### ¿Qué es?
Código malicioso inyectado a través de inputs no validados.

### SQL Injection

```python
# ❌ PELIGROSO - SQL Injection vulnerable
query = f"SELECT * FROM products WHERE name = '{user_input}'"
products = Product.objects.raw(query)

# ✅ SEGURO - Usar ORM
products = Product.objects.filter(name=user_input)

# Si necesitas raw SQL, usa parámetros
products = Product.objects.raw(
    "SELECT * FROM products WHERE name = %s",
    [user_input]
)
```

### NoSQL Injection

```python
# ❌ PELIGROSO
query = {'username': request.data.get('username')}
user = User.objects.get(**query)

# ✅ SEGURO - Validar inputs
username = request.data.get('username')
if not isinstance(username, str):
    raise ValidationError('Invalid username type')
user = User.objects.get(username=username)
```

### Command Injection

```python
# ❌ PELIGROSO
import os
filename = request.data.get('filename')
os.system(f'cat {filename}')  # ¡Nunca!

# ✅ SEGURO
import subprocess
from pathlib import Path

filename = request.data.get('filename')
# Validar que es solo un nombre de archivo
safe_path = Path('/safe/directory') / filename
if not safe_path.resolve().is_relative_to('/safe/directory'):
    raise ValidationError('Invalid path')

result = subprocess.run(
    ['cat', str(safe_path)],
    capture_output=True,
    check=True
)
```

### Checklist
- [ ] Siempre usar ORM, evitar raw SQL
- [ ] Validar tipo de datos de todos los inputs
- [ ] Sanitizar inputs antes de usar
- [ ] Usar comandos parametrizados
- [ ] Whitelist de valores permitidos cuando sea posible

---

## A04: Insecure Design

### ¿Qué es?
Fallas en el diseño de la arquitectura y lógica de negocio.

### Ejemplo: Cambio de Precio

```python
# ❌ MAL DISEÑO - Cliente controla el precio
@api_view(['POST'])
def create_sale(request):
    items = request.data.get('items')
    for item in items:
        # PELIGRO: El cliente envía el precio
        price = item.get('price')  
        SaleItem.objects.create(
            product_id=item['product_id'],
            quantity=item['quantity'],
            price=price  # ¡El cliente puede manipular esto!
        )

# ✅ BUEN DISEÑO - Precio se obtiene del servidor
@api_view(['POST'])
def create_sale(request):
    items = request.data.get('items')
    for item in items:
        # El precio viene de la BD, no del cliente
        product = Product.objects.get(id=item['product_id'])
        price = product.get_price_for_branch(request.user.branch)
        
        SaleItem.objects.create(
            product=product,
            quantity=item['quantity'],
            price=price  # Controlado por el servidor
        )
```

### Checklist
- [ ] Datos críticos se calculan en backend, no vienen del cliente
- [ ] Validación de lógica de negocio en backend
- [ ] Rate limiting en endpoints críticos
- [ ] Principio de menor privilegio
- [ ] Threat modeling realizado

---

## A05: Security Misconfiguration

### Django Settings

```python
# settings/production.py

# ✅ CORRECTO
DEBUG = False  # NUNCA True en producción
ALLOWED_HOSTS = ['midominio.com']
SECRET_KEY = os.getenv('DJANGO_SECRET_KEY')

# Seguridad de cookies
SESSION_COOKIE_SECURE = True  # Solo HTTPS
CSRF_COOKIE_SECURE = True
SESSION_COOKIE_HTTPONLY = True

# Headers de seguridad
SECURE_BROWSER_XSS_FILTER = True
SECURE_CONTENT_TYPE_NOSNIFF = True
X_FRAME_OPTIONS = 'DENY'
SECURE_SSL_REDIRECT = True

# CORS
CORS_ALLOWED_ORIGINS = [
    'https://miapp.com',
]
CORS_ALLOW_CREDENTIALS = True
```

### Checklist
- [ ] DEBUG=False en producción
- [ ] SECRET_KEY único y secreto
- [ ] ALLOWED_HOSTS configurado
- [ ] HTTPS habilitado
- [ ] Headers de seguridad configurados
- [ ] CORS configurado correctamente

---

## A06: Vulnerable Components

### Checklist
- [ ] Dependencias actualizadas regularmente
- [ ] `pip-audit` o `safety` en CI/CD
- [ ] No usar librerías deprecated
- [ ] Revisar CVEs conocidos
- [ ] Usar versiones específicas (no `latest`)

```bash
# Revisar vulnerabilidades
pip-audit

# Actualizar dependencias
pip install --upgrade -r requirements.txt
```

---

## A07: Authentication Failures

### JWT en Django

```python
# settings.py
from datetime import timedelta

SIMPLE_JWT = {
    'ACCESS_TOKEN_LIFETIME': timedelta(minutes=15),
    'REFRESH_TOKEN_LIFETIME': timedelta(days=7),
    'ROTATE_REFRESH_TOKENS': True,
    'BLACKLIST_AFTER_ROTATION': True,
    'ALGORITHM': 'HS256',
    'SIGNING_KEY': SECRET_KEY,
}

# views.py
from rest_framework_simplejwt.views import TokenObtainPairView
from django.contrib.auth.hashers import check_password

class LoginView(TokenObtainPairView):
    def post(self, request):
        email = request.data.get('email')
        password = request.data.get('password')
        
        # Rate limiting (usando django-ratelimit)
        @ratelimit(key='ip', rate='5/m', method='POST')
        def attempt_login():
            try:
                user = User.objects.get(email=email)
            except User.DoesNotExist:
                # No revelar si el usuario existe
                raise AuthenticationFailed('Invalid credentials')
            
            # Verificar si está bloqueado
            if user.locked_until and user.locked_until > timezone.now():
                raise AuthenticationFailed('Account locked')
            
            # Verificar contraseña
            if not check_password(password, user.password):
                user.failed_login_attempts += 1
                if user.failed_login_attempts >= 5:
                    user.locked_until = timezone.now() + timedelta(minutes=30)
                user.save()
                
                # Registrar intento fallido
                FailedLoginAttempt.objects.create(
                    email=email,
                    ip_address=get_client_ip(request)
                )
                
                raise AuthenticationFailed('Invalid credentials')
            
            # Login exitoso
            user.failed_login_attempts = 0
            user.last_login = timezone.now()
            user.save()
            
            return super().post(request)
        
        return attempt_login()
```

### Checklist
- [ ] Contraseñas hasheadas (bcrypt/argon2)
- [ ] Políticas de contraseña fuertes
- [ ] Rate limiting en login
- [ ] Bloqueo después de N intentos fallidos
- [ ] MFA disponible (opcional pero recomendado)
- [ ] Tokens con expiración
- [ ] Logout revoca tokens

---

## Comando de Revisión Automática

```bash
# Ejecutar antes de cada commit
python manage.py check --deploy
bandit -r apps/
safety check
```

## Referencias
- OWASP Top 10: https://owasp.org/Top10/
- Django Security: https://docs.djangoproject.com/en/stable/topics/security/
- DRF Security: https://www.django-rest-framework.org/topics/security/
```

### 5.3 Skill de Testing

**Archivo:** `.skills/testing/SKILL.md`

```markdown
# Testing Skill - Comprehensive Guide

## Pirámide de Testing

```
        ▲
       /E2E\         ← Pocos tests (lentos, frágiles)
      /─────\
     /Integr.\       ← Algunos tests (medio rápido)
    /─────────\
   /  Unit     \     ← Muchos tests (rápidos, confiables)
  /─────────────\
```

## Unit Tests (70% de los tests)

### Backend: pytest

```python
# tests/test_models.py
import pytest
from decimal import Decimal
from apps.products.models import Product
from tests.factories import ProductFactory, TenantFactory

@pytest.mark.django_db
class TestProductModel:
    def test_product_creation(self):
        """Test: Crear producto con datos válidos"""
        tenant = TenantFactory()
        product = Product.objects.create(
            tenant=tenant,
            name='Coca Cola 600ml',
            sku='COCA-600',
            base_price=Decimal('15.00')
        )
        
        assert product.id is not None
        assert product.name == 'Coca Cola 600ml'
        assert product.sku == 'COCA-600'
        assert product.base_price == Decimal('15.00')
    
    def test_sku_is_unique_per_tenant(self):
        """Test: SKU es único por tenant"""
        tenant = TenantFactory()
        ProductFactory(tenant=tenant, sku='TEST-001')
        
        with pytest.raises(IntegrityError):
            ProductFactory(tenant=tenant, sku='TEST-001')
    
    def test_sku_can_be_same_for_different_tenants(self):
        """Test: SKU puede repetirse en diferentes tenants"""
        tenant1 = TenantFactory()
        tenant2 = TenantFactory()
        
        product1 = ProductFactory(tenant=tenant1, sku='TEST-001')
        product2 = ProductFactory(tenant=tenant2, sku='TEST-001')
        
        assert product1.sku == product2.sku
        assert product1.tenant != product2.tenant
```

### Frontend: Vitest

```typescript
// ProductCard.test.tsx
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ProductCard } from './ProductCard';

describe('ProductCard', () => {
  it('renders product information', () => {
    const product = {
      id: '1',
      name: 'Coca Cola 600ml',
      price: 15.00,
      stock: 50
    };
    
    render(<ProductCard product={product} onAddToCart={() => {}} />);
    
    expect(screen.getByText('Coca Cola 600ml')).toBeInTheDocument();
    expect(screen.getByText('$15.00')).toBeInTheDocument();
    expect(screen.getByText('Stock: 50')).toBeInTheDocument();
  });
  
  it('calls onAddToCart when add button is clicked', () => {
    const mockAddToCart = vi.fn();
    const product = {
      id: '1',
      name: 'Test Product',
      price: 10,
      stock: 5
    };
    
    render(<ProductCard product={product} onAddToCart={mockAddToCart} />);
    
    const addButton = screen.getByRole('button', { name: /agregar/i });
    fireEvent.click(addButton);
    
    expect(mockAddToCart).toHaveBeenCalledWith('1', 1);
  });
  
  it('shows out of stock message when stock is 0', () => {
    const product = {
      id: '1',
      name: 'Test Product',
      price: 10,
      stock: 0
    };
    
    render(<ProductCard product={product} onAddToCart={() => {}} />);
    
    expect(screen.getByText(/agotado/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /agregar/i })).not.toBeInTheDocument();
  });
});
```

## Integration Tests (20% de los tests)

```python
# tests/integration/test_sale_flow.py
import pytest
from rest_framework.test import APIClient
from tests.factories import UserFactory, ProductFactory, BranchFactory

@pytest.mark.django_db
class TestSaleFlow:
    @pytest.fixture
    def setup(self):
        self.client = APIClient()
        self.user = UserFactory()
        self.branch = BranchFactory(tenant=self.user.tenant)
        self.product = ProductFactory(tenant=self.user.tenant)
        
        # Crear inventario
        Inventory.objects.create(
            product=self.product,
            branch=self.branch,
            quantity=100
        )
        
        self.client.force_authenticate(user=self.user)
        
        yield
        
        # Cleanup
        self.client.logout()
    
    def test_complete_sale_flow(self, setup):
        """Test: Flujo completo de venta"""
        # 1. Abrir sesión de caja
        response = self.client.post('/api/pos/sessions/', {
            'branch_id': str(self.branch.id),
            'opening_cash': '500.00'
        })
        assert response.status_code == 201
        session_id = response.json()['id']
        
        # 2. Crear venta
        response = self.client.post('/api/sales/', {
            'pos_session_id': session_id,
            'items': [
                {
                    'product_id': str(self.product.id),
                    'quantity': 2
                }
            ]
        })
        assert response.status_code == 201
        sale = response.json()
        
        # 3. Procesar pago
        response = self.client.post(f'/api/sales/{sale["id"]}/payments/', {
            'payment_method': 'cash',
            'amount': sale['total']
        })
        assert response.status_code == 201
        
        # 4. Verificar inventario actualizado
        inventory = Inventory.objects.get(
            product=self.product,
            branch=self.branch
        )
        assert inventory.quantity == 98  # 100 - 2
        
        # 5. Verificar movimiento de inventario creado
        movement = InventoryMovement.objects.filter(
            product=self.product,
            movement_type='sale'
        ).latest('created_at')
        assert movement.quantity == 2
```

## E2E Tests (10% de los tests)

```typescript
// e2e/sale-flow.spec.ts
import { test, expect } from '@playwright/test';

test.describe('Sale Flow', () => {
  test('cashier can complete a sale', async ({ page }) => {
    // Login
    await page.goto('/login');
    await page.fill('[name="email"]', 'cashier@test.com');
    await page.fill('[name="password"]', 'Password123!');
    await page.click('button[type="submit"]');
    
    // Open POS session
    await page.goto('/pos');
    await page.click('text=Abrir Caja');
    await page.fill('[name="opening_cash"]', '500');
    await page.click('text=Confirmar');
    
    // Add product to cart
    await page.fill('[placeholder="Buscar producto"]', 'Coca Cola');
    await page.click('text=Coca Cola 600ml');
    
    // Verify product in cart
    await expect(page.locator('.cart-item')).toContainText('Coca Cola');
    
    // Proceed to payment
    await page.click('text=Cobrar');
    
    // Select cash payment
    await page.click('text=Efectivo');
    await page.fill('[name="amount_received"]', '50');
    await page.click('text=Completar Venta');
    
    // Verify success message
    await expect(page.locator('.success-message')).toContainText('Venta completada');
    
    // Verify ticket generated
    await expect(page.locator('.ticket-number')).toBeVisible();
  });
});
```

## Coverage

```bash
# Backend coverage
pytest --cov=apps --cov-report=html --cov-report=term

# Frontend coverage
npm run test:coverage

# Verificar coverage mínimo
if [ $(coverage report | grep TOTAL | awk '{print $4}' | sed 's/%//') -lt 80 ]; then
  echo "❌ Coverage below 80%"
  exit 1
fi
```

## Test Factories (Backend)

```python
# tests/factories.py
import factory
from factory.django import DjangoModelFactory
from apps.auth.models import User, Tenant
from apps.products.models import Product

class TenantFactory(DjangoModelFactory):
    class Meta:
        model = Tenant
    
    name = factory.Faker('company')
    slug = factory.LazyAttribute(lambda obj: obj.name.lower().replace(' ', '-'))
    email = factory.Faker('email')

class UserFactory(DjangoModelFactory):
    class Meta:
        model = User
    
    tenant = factory.SubFactory(TenantFactory)
    email = factory.Faker('email')
    password = factory.PostGenerationMethodCall('set_password', 'Password123!')
    first_name = factory.Faker('first_name')
    last_name = factory.Faker('last_name')

class ProductFactory(DjangoModelFactory):
    class Meta:
        model = Product
    
    tenant = factory.SubFactory(TenantFactory)
    name = factory.Faker('word')
    sku = factory.Sequence(lambda n: f'PRD-{n:05d}')
    base_price = factory.Faker('pydecimal', left_digits=3, right_digits=2, positive=True)
```

## Mocking

```typescript
// Frontend mocking with MSW
import { rest } from 'msw';
import { setupServer } from 'msw/node';

const server = setupServer(
  rest.get('/api/products', (req, res, ctx) => {
    return res(
      ctx.json({
        results: [
          { id: '1', name: 'Product 1', price: 10 },
          { id: '2', name: 'Product 2', price: 20 },
        ]
      })
    );
  })
);

beforeAll(() => server.listen());
afterEach(() => server.resetHandlers());
afterAll(() => server.close());
```

## Checklist de Tests

### Antes de hacer commit:
- [ ] Todos los tests unitarios pasan
- [ ] Coverage >= 80% en backend
- [ ] Coverage >= 70% en frontend
- [ ] Tests de integración pasan
- [ ] No hay tests skipped sin justificación
- [ ] Tests son determinísticos (no fallan aleatoriamente)

### Buenas prácticas:
- [ ] Tests tienen nombres descriptivos
- [ ] Un assert por test (idealmente)
- [ ] Tests son independientes (no dependen de orden)
- [ ] Usar factories en vez de fixtures estáticos
- [ ] Limpiar datos de prueba después de tests
```

---

## 6. WORKFLOWS DE TRABAJO

### 6.1 Workflow: Crear Nueva Feature

```bash
# 1. Crear rama de feature
git checkout -b feature/US-028-register-sale

# 2. Backend (Claude Code)
cd backend
claude-code

> "Implementa la historia de usuario US-028: Registrar venta en POS
> Siguiendo TDD, crea primero los tests y luego la implementación
> Consulta los skills de seguridad y testing"

# Claude Code ejecuta:
# - Consulta .claude/skills/
# - Consulta ../.skills/security/
# - Consulta ../.skills/testing/
# - Crea tests (TDD - Red)
# - Implementa código (TDD - Green)
# - Refactoriza (TDD - Refactor)
# - Ejecuta pytest
# - Verifica coverage
# - Ejecuta linting

# 3. Frontend (Cursor)
cd ../frontend
# Abrir Cursor

# En Cursor, presionar Cmd+K y escribir:
"Crea el componente SaleForm siguiendo las reglas de .cursorrules
Incluye tests con Vitest"

# Cursor genera:
# - Componente TypeScript
# - Tests
# - Estilos con Tailwind

# 4. Integration
cd ..
claude-code

> "Revisa la integración entre backend y frontend
> Ejecuta tests de integración
> Verifica que todo funcione correctamente"

# 5. Commit
git add .
git commit -m "feat(pos): implementar registro de venta (US-028)

- Backend: Endpoint de ventas con validaciones
- Tests: 95% coverage
- Frontend: Componente SaleForm
- Security: Validaciones OWASP implementadas
- Integración: Tests end-to-end pasando"

# 6. Push
git push origin feature/US-028-register-sale
```

### 6.2 Workflow: Multi-Agente para Feature Complejo

```bash
# Scenario: Implementar sistema completo de transferencias

# 1. Iniciar orquestador
claude-code --multi-agent

> "Implementa el sistema completo de transferencias entre sucursales
> Historia: US-021 y US-022
> Coordina con todos los agentes necesarios"

# ORQUESTADOR analiza y descompone:
┌─────────────────────────────────────────┐
│ PLAN DE EJECUCIÓN                        │
├─────────────────────────────────────────┤
│ 1. Backend Agent:                        │
│    - Modelo Transfer                     │
│    - Modelo TransferItem                 │
│    - Serializers                         │
│    - ViewSets                            │
│    - Tests                               │
│                                          │
│ 2. Security Agent:                       │
│    - Revisar permisos                    │
│    - Validar Row-Level Security          │
│    - Verificar autorización por rol      │
│                                          │
│ 3. Test Agent:                           │
│    - Tests unitarios                     │
│    - Tests de integración                │
│    - Verificar coverage                  │
│                                          │
│ 4. Frontend Agent:                       │
│    - Componente TransferForm             │
│    - Página de lista de transferencias   │
│    - Hook useTransfers                   │
│    - Tests                               │
│                                          │
│ 5. Integration:                          │
│    - Tests end-to-end                    │
│    - Verificar flujo completo            │
└─────────────────────────────────────────┘

# Ejecuta automáticamente cada agente en orden
# Cada agente consulta sus skills
# Security Agent valida en cada paso
# Test Agent asegura coverage

# Resultado final:
✅ Backend completo con tests
✅ Frontend completo con tests
✅ Security review aprobado
✅ Coverage: 92%
✅ Todos los tests pasando
✅ Ready para commit
```

---

## 7. MEJORES PRÁCTICAS

### 7.1 Organización de Skills

```
.skills/
├── README.md                    ← Índice de todos los skills
├── security/
│   ├── SKILL.md                ← Overview de seguridad
│   ├── owasp-top-10.md         ← Específico y detallado
│   ├── authentication.md
│   └── authorization.md
├── testing/
│   ├── SKILL.md
│   ├── unit-tests.md
│   └── integration-tests.md
└── architecture/
    ├── SKILL.md
    ├── clean-architecture.md
    └── design-patterns.md
```

### 7.2 Escribir Buenos Skills

**✅ BUEN skill:**
- Específico y accionable
- Con ejemplos de código
- Con checklists
- Actualizado regularmente

**❌ MAL skill:**
- Muy genérico
- Sin ejemplos
- Desactualizado
- Demasiado largo sin estructura

### 7.3 Versionado de Skills

```bash
.skills/
├── security/
│   ├── v1/              # Versión antigua
│   ├── v2/              # Versión actual
│   └── SKILL.md         # Apunta a v2
```

### 7.4 Testing de Skills

```bash
# Crear test para validar que los skills funcionan

# test-skill.sh
#!/bin/bash

echo "Testing security skill..."
claude-code --test-skill .skills/security/owasp-top-10.md

echo "Testing testing skill..."
claude-code --test-skill .skills/testing/SKILL.md

echo "All skills tested ✓"
```

---

## RESUMEN Y PRÓXIMOS PASOS

### ✅ Configuración Completa

1. **Claude Code (Backend)**
   - `.claude-code.json` configurado
   - Skills en `.claude/skills/`
   - TDD enforced
   - Coverage mínimo 80%

2. **Cursor (Frontend)**
   - `.cursorrules` configurado
   - TypeScript estricto
   - Tests con Vitest
   - Tailwind CSS

3. **Multi-Agentes**
   - Orquestador configurado
   - 5 agentes especializados
   - Workflows definidos

4. **Skills Personalizados**
   - Security (OWASP Top 10)
   - Testing (Unit/Integration/E2E)
   - Best Practices
   - Architecture

### 📋 Checklist de Implementación

- [ ] Instalar Claude Code
- [ ] Instalar Cursor
- [ ] Crear estructura de carpetas
- [ ] Configurar `.claude-code.json`
- [ ] Configurar `.cursorrules`
- [ ] Crear skills de seguridad
- [ ] Crear skills de testing
- [ ] Configurar multi-agentes
- [ ] Probar workflow completo
- [ ] Documentar proceso

### 🚀 Comenzar a Trabajar

```bash
# Terminal 1: Backend con Claude Code
cd backend
claude-code

# Terminal 2: Frontend con Cursor
cd frontend
cursor .

# Terminal 3: Orquestador (cuando sea necesario)
claude-code --multi-agent
```

---

## RECURSOS ADICIONALES

- Claude Code Docs: https://docs.anthropic.com/claude-code
- Cursor Docs: https://cursor.sh/docs
- MCP Protocol: https://modelcontextprotocol.io
- OWASP: https://owasp.org
- pytest: https://docs.pytest.org
- Vitest: https://vitest.dev

¿Necesitas ayuda con:
1. Crear los archivos de skills específicos?
2. Configurar el sistema multi-agente?
3. Ejemplos de workflows específicos?
4. Integración con CI/CD?
