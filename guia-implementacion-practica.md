# GUÍA PRÁCTICA: IMPLEMENTACIÓN PASO A PASO
## Configurar Entorno de Desarrollo con Skills

**Tiempo estimado:** 2-3 horas  
**Nivel:** Intermedio-Avanzado

---

## FASE 1: PREPARACIÓN DEL PROYECTO (30 minutos)

### Paso 1.1: Crear Estructura de Directorios

```bash
# Crear directorio principal del proyecto
mkdir inventario-pos-saas
cd inventario-pos-saas

# Crear estructura completa
mkdir -p {backend,frontend,.skills/{security,testing,best-practices,architecture},docs}

# Verificar estructura
tree -L 2
```

**Resultado esperado:**
```
inventario-pos-saas/
├── backend/
├── frontend/
├── .skills/
│   ├── security/
│   ├── testing/
│   ├── best-practices/
│   └── architecture/
└── docs/
```

### Paso 1.2: Inicializar Git

```bash
# Inicializar repositorio
git init

# Crear .gitignore
cat > .gitignore << 'EOF'
# Python
__pycache__/
*.py[cod]
*$py.class
*.so
.Python
venv/
env/
*.egg-info/
dist/
build/

# Django
*.log
media/
staticfiles/

# Environment variables
.env
.env.local

# IDEs
.vscode/
.idea/
*.swp
*.swo
*~

# Node
node_modules/
npm-debug.log
yarn-error.log
.next/
out/
build/
dist/

# Testing
.coverage
htmlcov/
.pytest_cache/
coverage/

# OS
.DS_Store
Thumbs.db

# Outputs
*.pyc
*.pyo
EOF

git add .gitignore
git commit -m "initial commit: project structure"
```

---

## FASE 2: CONFIGURAR SKILLS (45 minutos)

### Paso 2.1: Crear Skill de Seguridad

```bash
cd .skills/security
```

**Crear archivo:** `.skills/security/SKILL.md`

```markdown
# SECURITY SKILL

## Cómo Funciona Este Skill

Este skill se activa automáticamente cuando:
1. Claude Code detecta palabras clave: "security", "auth", "login", "permission"
2. Estás trabajando en archivos de autenticación o autorización
3. Lo invocas explícitamente: "Consulta el skill de seguridad"

## Contenido del Skill

[Copia aquí el contenido de security-skill.md que ya creamos]
```

### Paso 2.2: Crear Skill de Testing

```bash
cd ../.skills/testing
```

**Crear archivo:** `.skills/testing/SKILL.md`

```markdown
# TESTING SKILL

## Cómo Funciona Este Skill

Este skill se activa cuando:
1. Claude Code detecta: "test", "testing", "pytest", "tdd"
2. Estás creando archivos en `tests/`
3. Lo invocas: "Escribe tests siguiendo TDD"

## Contenido del Skill

[Copia aquí el contenido de testing-skill.md que ya creamos]
```

### Paso 2.3: Crear Skill de Best Practices

```bash
cd ../.skills/best-practices
```

**Crear archivo:** `.skills/best-practices/SKILL.md`

```markdown
# BEST PRACTICES SKILL

## Django Best Practices

### 1. Estructura de Proyectos

```
backend/
├── apps/                    # Todas las apps aquí
│   ├── auth/
│   ├── products/
│   └── sales/
├── config/                  # Configuración
│   ├── settings/
│   │   ├── base.py
│   │   ├── development.py
│   │   └── production.py
│   ├── urls.py
│   └── wsgi.py
├── tests/                   # Tests
└── manage.py
```

### 2. Naming Conventions

**Models:**
```python
# ✅ CORRECTO - Singular, PascalCase
class Product(models.Model):
    pass

# ❌ INCORRECTO
class products(models.Model):  # No plural, no lowercase
    pass
```

**ViewSets:**
```python
# ✅ CORRECTO
class ProductViewSet(viewsets.ModelViewSet):
    pass
```

**URLs:**
```python
# ✅ CORRECTO - Plural, kebab-case
/api/products/
/api/sale-items/

# ❌ INCORRECTO
/api/Product/  # No PascalCase en URLs
```

### 3. QuerySet Optimization

```python
# ❌ MALO - N+1 queries
products = Product.objects.all()
for product in products:
    print(product.category.name)  # Query en cada iteración

# ✅ BUENO - 1 query
products = Product.objects.select_related('category').all()
for product in products:
    print(product.category.name)
```

### 4. Django Signals (Usar con Cuidado)

```python
# Signals están bien para:
# ✅ Logging/auditoría
# ✅ Notificaciones
# ✅ Sincronización de datos

# Signals NO son buenos para:
# ❌ Lógica de negocio compleja
# ❌ Modificar el mismo modelo
# ❌ Tareas que deberían estar en el model/service

# Alternativa: Services
class ProductService:
    def create_product(self, data):
        # Lógica de negocio clara y testeable
        pass
```

### 5. Serializers

```python
# ✅ BUENO - Explícito
class ProductSerializer(serializers.ModelSerializer):
    class Meta:
        model = Product
        fields = ['id', 'name', 'sku', 'price']  # Explícito
        read_only_fields = ['id', 'created_at']

# ❌ MALO - __all__ es peligroso
class ProductSerializer(serializers.ModelSerializer):
    class Meta:
        model = Product
        fields = '__all__'  # Puede exponer campos sensibles
```

### 6. Environment Variables

```python
# ✅ CORRECTO
import os

DEBUG = os.getenv('DEBUG', 'False') == 'True'
SECRET_KEY = os.getenv('DJANGO_SECRET_KEY')

# ❌ INCORRECTO
DEBUG = True
SECRET_KEY = 'hardcoded-secret'
```

### 7. Custom Managers

```python
# ✅ BUENO - Queries reutilizables
class ProductManager(models.Manager):
    def active(self):
        return self.filter(is_active=True, deleted_at__isnull=True)
    
    def low_stock(self):
        return self.filter(
            inventory__quantity__lte=F('min_stock_level')
        )

class Product(models.Model):
    objects = ProductManager()
    
# Uso:
Product.objects.active()
Product.objects.low_stock()
```

## React/TypeScript Best Practices

### 1. Component Organization

```typescript
// ✅ BUENO - Componente claro
interface ProductCardProps {
  product: Product;
  onSelect: (id: string) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  onSelect
}) => {
  return (
    <div onClick={() => onSelect(product.id)}>
      <h3>{product.name}</h3>
      <p>${product.price}</p>
    </div>
  );
};
```

### 2. Custom Hooks

```typescript
// ✅ BUENO - Lógica reutilizable
export const useProducts = () => {
  return useQuery({
    queryKey: ['products'],
    queryFn: async () => {
      const response = await api.get('/products');
      return response.data;
    }
  });
};

// Uso:
const { data: products, isLoading, error } = useProducts();
```

### 3. State Management

```typescript
// ✅ BUENO - Zustand para global state
import { create } from 'zustand';

interface CartStore {
  items: CartItem[];
  addItem: (item: CartItem) => void;
  removeItem: (id: string) => void;
  clear: () => void;
}

export const useCartStore = create<CartStore>((set) => ({
  items: [],
  addItem: (item) => set((state) => ({
    items: [...state.items, item]
  })),
  removeItem: (id) => set((state) => ({
    items: state.items.filter(i => i.id !== id)
  })),
  clear: () => set({ items: [] })
}));
```

### 4. Error Handling

```typescript
// ✅ BUENO - Error boundaries
class ErrorBoundary extends React.Component<Props, State> {
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }
  
  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    logErrorToService(error, errorInfo);
  }
  
  render() {
    if (this.state.hasError) {
      return <ErrorFallback error={this.state.error} />;
    }
    return this.props.children;
  }
}
```
```

### Paso 2.4: Crear README para Skills

```bash
cd ../.skills
```

**Crear archivo:** `.skills/README.md`

```markdown
# SKILLS - Índice

Este directorio contiene "skills" que Claude Code y Cursor pueden consultar automáticamente para seguir las mejores prácticas del proyecto.

## ¿Qué son los Skills?

Los skills son documentos en formato Markdown que contienen:
- Reglas y convenciones del proyecto
- Ejemplos de código correcto e incorrecto
- Checklists de validación
- Mejores prácticas específicas

## Skills Disponibles

### 🔒 Security (`security/`)
Contiene reglas de seguridad OWASP Top 10 y mejores prácticas.

**Se activa con:** "security", "auth", "permission", "validation"

**Archivos:**
- `SKILL.md` - Overview completo
- `owasp-top-10.md` - Detalle de cada vulnerabilidad
- `authentication.md` - JWT, OAuth
- `authorization.md` - RBAC, permisos

### ✅ Testing (`testing/`)
Contiene metodología TDD y ejemplos de tests.

**Se activa con:** "test", "testing", "tdd", "pytest"

**Archivos:**
- `SKILL.md` - Overview de TDD
- `unit-tests.md` - Tests unitarios
- `integration-tests.md` - Tests de integración

### 📚 Best Practices (`best-practices/`)
Contiene convenciones de código y arquitectura.

**Se activa con:** "best practice", "convention", "naming"

**Archivos:**
- `SKILL.md` - Convenciones generales
- `django.md` - Específico de Django
- `react.md` - Específico de React

## Cómo Usar los Skills

### En Claude Code (Backend)

```bash
# Automático: Claude Code lee los skills cuando detecta palabras clave
claude-code
> "Crea el endpoint de login"
# Claude consultará security/SKILL.md automáticamente

# Explícito: Puedes invocar skills directamente
> "Consulta el skill de seguridad y testing para crear el endpoint"
```

### En Cursor (Frontend)

```typescript
// En cualquier archivo, presiona Cmd+K y escribe:
"Crea el componente LoginForm siguiendo el skill de best-practices"
// Cursor consultará .skills/best-practices/react.md
```

## Actualizar Skills

Los skills son vivos y deben actualizarse cuando:
- Cambien las mejores prácticas del equipo
- Se descubran nuevos patrones útiles
- Se identifiquen anti-patterns comunes

Para actualizar un skill:
1. Edita el archivo .md correspondiente
2. Commitea el cambio
3. Los agentes usarán la nueva versión automáticamente
```

---

## FASE 3: CONFIGURAR BACKEND CON CLAUDE CODE (60 minutos)

### Paso 3.1: Instalar Claude Code

```bash
# Opción 1: Con npm (recomendado)
npm install -g @anthropic-ai/claude-code

# Opción 2: Con brew (Mac)
brew install claude-code

# Verificar instalación
claude-code --version
```

### Paso 3.2: Inicializar Backend

```bash
cd backend

# Inicializar Claude Code
claude-code init

# Esto crea:
# - .claude-code.json (configuración)
# - .claude/ (directorio para skills específicos del backend)
```

### Paso 3.3: Configurar `.claude-code.json`

**Editar:** `backend/.claude-code.json`

```json
{
  "version": "1.0",
  "project": {
    "name": "Inventario POS Backend",
    "type": "django",
    "description": "Backend Django REST Framework para sistema SaaS"
  },
  "skills": {
    "enabled": true,
    "paths": [
      "./.claude/skills",
      "../.skills/security",
      "../.skills/testing",
      "../.skills/best-practices"
    ],
    "priority": "always-consult"
  },
  "context": {
    "includeFiles": [
      "README.md",
      "../docs/ARCHITECTURE.md",
      "requirements.txt"
    ],
    "excludePatterns": [
      "**/__pycache__/**",
      "**/migrations/**",
      "**/.env",
      "**/venv/**"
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
    "tools": ["black", "isort", "pylint"],
    "fixOnSave": true
  },
  "security": {
    "scanBeforeCommit": true,
    "tools": ["bandit", "safety"]
  }
}
```

### Paso 3.4: Crear Skill Específico de Backend

```bash
mkdir -p .claude/skills
cd .claude/skills
```

**Crear:** `.claude/skills/SKILL.md`

```markdown
# Backend Django Skill

Este skill complementa los skills globales con configuración específica del backend.

## Stack del Backend

- Django 5.0
- Django REST Framework 3.14
- PostgreSQL 14+
- Redis 7+
- pytest + pytest-django

## Arquitectura

```
backend/
├── apps/
│   ├── auth/           # Autenticación
│   ├── tenants/        # Multi-tenant
│   ├── products/       # Productos
│   ├── inventory/      # Inventario
│   └── sales/          # Ventas
├── config/
│   ├── settings/
│   ├── urls.py
│   └── wsgi.py
├── tests/
│   ├── factories/
│   ├── fixtures/
│   └── integration/
└── manage.py
```

## Comandos Útiles

```bash
# Crear nueva app
python manage.py startapp nombre_app
mv nombre_app apps/

# Migraciones
python manage.py makemigrations
python manage.py migrate

# Tests
pytest
pytest --cov=apps --cov-report=html

# Linting
black apps/ tests/
isort apps/ tests/
pylint apps/
```

## Workflow con Claude Code

### 1. Crear Nueva Feature

```bash
claude-code
> "Implementa la historia US-001: Registro de usuario
> Siguiendo TDD y consultando skills de security y testing"
```

Claude Code hará:
1. ✅ Consulta `.skills/security/SKILL.md`
2. ✅ Consulta `.skills/testing/SKILL.md`
3. ✅ Escribe tests PRIMERO (TDD)
4. ✅ Implementa el código
5. ✅ Ejecuta pytest
6. ✅ Verifica coverage >= 80%
7. ✅ Ejecuta black, isort, pylint
8. ✅ Pregunta si hacer commit

### 2. Review de Seguridad

```bash
> "Revisa este código siguiendo el skill de seguridad"
```

Claude Code:
1. ✅ Lee el código
2. ✅ Consulta `.skills/security/SKILL.md`
3. ✅ Identifica vulnerabilidades
4. ✅ Sugiere correcciones
5. ✅ Explica por qué es inseguro

### 3. Refactoring

```bash
> "Refactoriza este código siguiendo best practices"
```

Claude Code:
1. ✅ Consulta `.skills/best-practices/SKILL.md`
2. ✅ Identifica code smells
3. ✅ Sugiere mejoras
4. ✅ Mantiene tests pasando
```

### Paso 3.5: Probar Claude Code

```bash
# Iniciar Claude Code
cd backend
claude-code

# Probar un comando simple
> "Lista los archivos del proyecto"

# Probar consulta de skills
> "Explícame cómo crear un modelo de Django siguiendo las best practices del skill"

# Claude Code debería:
# 1. Consultar .skills/best-practices/SKILL.md
# 2. Explicar las convenciones
# 3. Dar ejemplos
```

**Ejemplo de conversación:**

```
You: Crea el modelo User siguiendo el skill de best practices

Claude Code:
Consultando skill de best practices...
✓ Leído .skills/best-practices/SKILL.md

Voy a crear el modelo User siguiendo estas reglas:
1. Singular PascalCase (User, no users)
2. Heredar de AbstractBaseUser
3. Incluir campos de auditoría
4. Usar UUIDs como primary key

[Crea el código...]

¿Quieres que también cree los tests siguiendo TDD?
```

---

## FASE 4: CONFIGURAR FRONTEND CON CURSOR (45 minutos)

### Paso 4.1: Instalar Cursor

1. Descarga Cursor desde: https://cursor.sh
2. Instala la aplicación
3. Abre Cursor

### Paso 4.2: Configurar Cursor

```bash
cd frontend

# Crear .cursorrules
cat > .cursorrules << 'EOF'
# Cursor AI Rules - Frontend

## Stack
- React 18 + TypeScript 5
- Vite 5
- TanStack Query
- Zustand
- TailwindCSS
- React Router v6
- Vitest + Testing Library

## Skills

Consulta automáticamente estos skills:
- ../.skills/testing/SKILL.md - Para escribir tests
- ../.skills/best-practices/SKILL.md - Para convenciones
- ../.skills/security/SKILL.md - Para validación de inputs

## Reglas Estrictas

1. SIEMPRE TypeScript estricto (no usar `any`)
2. SIEMPRE functional components con hooks
3. SIEMPRE interfaces para props
4. SIEMPRE tests para componentes nuevos
5. SIEMPRE TailwindCSS (no CSS-in-JS)

## Naming Conventions

- Components: PascalCase (ProductCard.tsx)
- Hooks: camelCase con 'use' (useProducts.ts)
- Utils: camelCase (formatCurrency.ts)
- Types: PascalCase (Product.ts)

## Component Template

```typescript
interface ComponentNameProps {
  prop1: string;
  prop2: number;
  onAction: (id: string) => void;
}

export const ComponentName: React.FC<ComponentNameProps> = ({
  prop1,
  prop2,
  onAction
}) => {
  const [state, setState] = useState<Type>(initialValue);
  
  return (
    <div className="tailwind-classes">
      {/* JSX */}
    </div>
  );
};
```

## Test Template

```typescript
import { render, screen, fireEvent } from '@testing-library/react';
import { ComponentName } from './ComponentName';

describe('ComponentName', () => {
  it('renders correctly', () => {
    render(<ComponentName prop1="test" prop2={42} onAction={() => {}} />);
    expect(screen.getByText('test')).toBeInTheDocument();
  });
  
  it('calls onAction when clicked', () => {
    const mockAction = vi.fn();
    render(<ComponentName prop1="test" prop2={42} onAction={mockAction} />);
    
    fireEvent.click(screen.getByRole('button'));
    expect(mockAction).toHaveBeenCalled();
  });
});
```

## Commands

Cuando escribas código:
1. Cmd+K → "Create component X following .cursorrules"
2. Cursor consultará los skills automáticamente
3. Generará código siguiendo las reglas

## Auto-fixes

- Format on save: Prettier
- Lint on save: ESLint
- Type check on save: TypeScript
EOF
```

### Paso 4.3: Configurar VS Code Settings

```bash
mkdir -p .vscode

cat > .vscode/settings.json << 'EOF'
{
  "editor.formatOnSave": true,
  "editor.codeActionsOnSave": {
    "source.fixAll.eslint": true,
    "source.organizeImports": true
  },
  "typescript.tsdk": "node_modules/typescript/lib",
  "typescript.enablePromptUseWorkspaceTsdk": true,
  "cursor.ai.enableSkills": true,
  "cursor.ai.skillsPaths": [
    "../.skills/testing",
    "../.skills/best-practices",
    "../.skills/security"
  ],
  "tailwindCSS.experimental.classRegex": [
    ["cva\\(([^)]*)\\)", "[\"'`]([^\"'`]*).*?[\"'`]"]
  ]
}
EOF
```

### Paso 4.4: Probar Cursor

1. Abre Cursor
2. Abre la carpeta `frontend/`
3. Presiona `Cmd+K` (o `Ctrl+K` en Windows)
4. Escribe: "Crea un componente ProductCard siguiendo las reglas"

**Cursor debería:**
1. ✅ Consultar `.cursorrules`
2. ✅ Consultar `.skills/best-practices/SKILL.md`
3. ✅ Generar componente TypeScript
4. ✅ Incluir interfaces
5. ✅ Usar TailwindCSS
6. ✅ Sugerir crear test

---

## FASE 5: MULTI-AGENTES (30 minutos)

### Paso 5.1: Crear Configuración de Multi-Agentes

```bash
cd ..  # Volver a raíz del proyecto

cat > .multi-agent-config.json << 'EOF'
{
  "version": "1.0",
  "agents": [
    {
      "name": "orchestrator",
      "role": "coordinator",
      "description": "Coordina tareas entre agentes",
      "skills": ["task-decomposition", "agent-selection"],
      "triggers": ["create feature", "implement", "build"]
    },
    {
      "name": "backend-agent",
      "role": "backend-developer",
      "description": "Especialista en Django",
      "skillsPaths": [
        ".skills/security/",
        ".skills/testing/",
        "backend/.claude/skills/"
      ],
      "capabilities": [
        "create-models",
        "create-serializers",
        "create-viewsets",
        "write-tests"
      ],
      "constraints": {
        "alwaysRunTests": true,
        "requireCoverage": 80,
        "followTDD": true
      },
      "triggers": ["backend", "api", "database", "django", "model"]
    },
    {
      "name": "frontend-agent",
      "role": "frontend-developer",
      "description": "Especialista en React",
      "skillsPaths": [
        ".skills/best-practices/",
        "frontend/.cursorrules"
      ],
      "capabilities": [
        "create-components",
        "create-hooks",
        "write-tests"
      ],
      "constraints": {
        "strictTypeScript": true,
        "testCoverage": 70
      },
      "triggers": ["frontend", "react", "component", "ui", "page"]
    },
    {
      "name": "security-agent",
      "role": "security-reviewer",
      "description": "Revisor de seguridad",
      "skillsPaths": [".skills/security/"],
      "capabilities": [
        "owasp-check",
        "sql-injection-check",
        "auth-review"
      ],
      "mustApprove": true,
      "triggers": ["security", "review", "audit"]
    },
    {
      "name": "test-agent",
      "role": "qa-tester",
      "description": "Especialista en testing",
      "skillsPaths": [".skills/testing/"],
      "capabilities": [
        "write-unit-tests",
        "write-integration-tests",
        "check-coverage"
      ],
      "requirements": {
        "minCoverage": 80
      },
      "triggers": ["test", "testing", "coverage"]
    }
  ],
  "workflows": {
    "create-feature": {
      "description": "Crear feature completa (backend + frontend + tests)",
      "steps": [
        {
          "agent": "orchestrator",
          "action": "decompose-task"
        },
        {
          "agent": "backend-agent",
          "action": "implement-backend"
        },
        {
          "agent": "test-agent",
          "action": "create-backend-tests"
        },
        {
          "agent": "security-agent",
          "action": "review-security"
        },
        {
          "agent": "frontend-agent",
          "action": "implement-frontend"
        },
        {
          "agent": "test-agent",
          "action": "create-frontend-tests"
        },
        {
          "agent": "orchestrator",
          "action": "integrate-and-verify"
        }
      ]
    }
  }
}
EOF
```

### Paso 5.2: Cómo Usar Multi-Agentes

**Opción 1: Con Claude Code (recomendado)**

```bash
cd backend
claude-code --multi-agent

# Conversación:
You: Implementa el sistema de login completo (backend + frontend + tests + security)

Orchestrator:
Analizando tarea...
Detecté: login, auth, backend, frontend, tests, security
Plan:
1. Backend Agent: Crear endpoint de login
2. Test Agent: Crear tests para login
3. Security Agent: Revisar implementación
4. Frontend Agent: Crear componente LoginForm
5. Test Agent: Tests del componente
6. Integración final

Delegando a Backend Agent...

[Backend Agent consulta skills y trabaja...]
[Test Agent valida...]
[Security Agent revisa...]
[Frontend Agent implementa...]
[Orchestrator integra todo]

✅ Feature completada y validada
```

**Opción 2: Manual (sin herramienta específica)**

```bash
# Terminal 1: Backend
cd backend
claude-code
> "Implementa el backend del login consultando security y testing skills"

# Terminal 2: Frontend
cd frontend
# Abrir Cursor
# Cmd+K: "Crea LoginForm consultando best practices skill"

# Terminal 3: Validación
cd backend
pytest tests/test_auth.py
cd ../frontend
npm test -- LoginForm
```

---

## FASE 6: WORKFLOWS PRÁCTICOS (30 minutos)

### Workflow 1: Crear Nueva Feature (TDD)

```bash
# 1. Crear rama
git checkout -b feature/US-001-user-registration

# 2. Backend con Claude Code
cd backend
claude-code

You: Implementa US-001: Registro de usuario
     Sigue TDD, consulta skills de security y testing

Claude Code:
✓ Consultando .skills/testing/SKILL.md
✓ Consultando .skills/security/SKILL.md

Paso 1: Escribir tests (RED)
[Crea tests/test_auth.py]

Paso 2: Implementar código (GREEN)
[Crea apps/auth/views.py, serializers.py]

Paso 3: Refactorizar
[Mejora el código manteniendo tests verdes]

Paso 4: Ejecutar validaciones
✓ pytest: 5/5 passing
✓ coverage: 95%
✓ black: formatted
✓ pylint: 10/10

¿Hacer commit? (y/n): y

Commit creado:
feat(auth): implement user registration (US-001)

- Created User model with UUID primary key
- Implemented registration endpoint with validation
- Added password hashing with bcrypt
- Tests: 5/5 passing, 95% coverage
- Security: OWASP A01, A02, A07 compliant

# 3. Frontend con Cursor
cd ../frontend

[En Cursor, Cmd+K]
You: Crea componente RegistrationForm
     Consulta best practices y testing skills

Cursor:
✓ Consultando .cursorrules
✓ Consultando .skills/best-practices/SKILL.md

[Genera RegistrationForm.tsx]
[Genera RegistrationForm.test.tsx]

¿Ejecutar tests? → npm test

✓ RegistrationForm › renders form fields
✓ RegistrationForm › validates email format
✓ RegistrationForm › shows password strength
✓ RegistrationForm › submits form data

# 4. Integración
git add .
git commit -m "feat(frontend): add registration form (US-001)"
git push origin feature/US-001-user-registration
```

### Workflow 2: Code Review con Security Agent

```bash
cd backend
claude-code --agent security-agent

You: Revisa apps/auth/views.py siguiendo OWASP Top 10

Security Agent:
✓ Consultando .skills/security/SKILL.md

Revisión de Seguridad:

✅ A01 - Access Control: OK
   - Permissions verificados correctamente

✅ A02 - Crypto Failures: OK
   - Contraseñas hasheadas con bcrypt
   - SECRET_KEY en variables de entorno

⚠️  A03 - Injection: ADVERTENCIA
   Línea 45: Posible SQL injection
   
   # ACTUAL:
   query = f"SELECT * FROM users WHERE email = '{email}'"
   
   # RECOMENDADO:
   users = User.objects.filter(email=email)

✅ A07 - Auth Failures: OK
   - Rate limiting implementado
   - Bloqueo después de 5 intentos

Puntuación: 9/10
Recomendaciones: 1

¿Aplicar correcciones? (y/n):
```

### Workflow 3: Refactoring Masivo

```bash
You: Refactoriza todo el código de products/ siguiendo best practices
     Mantén todos los tests pasando

Claude Code:
✓ Consultando .skills/best-practices/SKILL.md

Plan de Refactoring:
1. Extraer lógica de negocio a ProductService
2. Optimizar queries (select_related, prefetch_related)
3. Mejorar naming de variables
4. Eliminar código duplicado
5. Agregar type hints

Ejecutando refactoring...
✓ Paso 1/5: Creado ProductService
✓ Tests: ✅ 15/15 passing
✓ Paso 2/5: Optimizadas queries
✓ Tests: ✅ 15/15 passing
✓ Paso 3/5: Mejorado naming
✓ Tests: ✅ 15/15 passing
✓ Paso 4/5: Eliminado duplicación
✓ Tests: ✅ 15/15 passing
✓ Paso 5/5: Agregados type hints
✓ Tests: ✅ 15/15 passing

Coverage:
Before: 85%
After: 92%

Complejidad ciclomática:
Before: 8.5
After: 4.2

¿Hacer commit?
```

---

## FASE 7: INTEGRACIÓN CON CI/CD (20 minutos)

### Paso 7.1: Crear GitHub Actions

```bash
mkdir -p .github/workflows

cat > .github/workflows/ci.yml << 'EOF'
name: CI/CD Pipeline

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main, develop]

jobs:
  backend-tests:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      
      - name: Setup Python
        uses: actions/setup-python@v4
        with:
          python-version: '3.11'
      
      - name: Install dependencies
        run: |
          cd backend
          pip install -r requirements.txt
      
      - name: Run tests
        run: |
          cd backend
          pytest --cov=apps --cov-report=xml
      
      - name: Check coverage
        run: |
          cd backend
          coverage report --fail-under=80
      
      - name: Security scan
        run: |
          cd backend
          bandit -r apps/
          safety check
  
  frontend-tests:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      
      - name: Setup Node
        uses: actions/setup-node@v3
        with:
          node-version: '18'
      
      - name: Install dependencies
        run: |
          cd frontend
          npm ci
      
      - name: Run tests
        run: |
          cd frontend
          npm test -- --coverage
      
      - name: Type check
        run: |
          cd frontend
          npm run type-check
      
      - name: Lint
        run: |
          cd frontend
          npm run lint
EOF
```

---

## CHECKLIST FINAL ✅

### Backend
- [ ] Claude Code instalado y funcionando
- [ ] `.claude-code.json` configurado
- [ ] Skills en `.skills/` creados
- [ ] Backend skill en `.claude/skills/` creado
- [ ] Tests automáticos configurados
- [ ] Coverage mínimo 80%

### Frontend
- [ ] Cursor instalado y funcionando
- [ ] `.cursorrules` configurado
- [ ] Skills accesibles desde Cursor
- [ ] ESLint + Prettier configurados
- [ ] Tests con Vitest configurados

### Multi-Agentes
- [ ] `.multi-agent-config.json` creado
- [ ] Workflows definidos
- [ ] Agentes especializados configurados

### CI/CD
- [ ] GitHub Actions configurado
- [ ] Tests automáticos en CI
- [ ] Coverage checks en CI
- [ ] Security scans en CI

---

## PRÓXIMOS PASOS

1. ✅ Implementar primera feature con TDD
2. ✅ Validar que todos los skills funcionan
3. ✅ Ajustar configuración según necesidades
4. ✅ Documentar aprendizajes del equipo
5. ✅ Iterar y mejorar skills continuamente

---

## TROUBLESHOOTING

### Claude Code no lee los skills

**Problema:** Claude Code no consulta automáticamente los skills.

**Solución:**
```json
// En .claude-code.json
{
  "skills": {
    "enabled": true,
    "paths": ["../.skills/security"],
    "priority": "always-consult"  // ← Agregar esta línea
  }
}
```

### Cursor no encuentra .cursorrules

**Problema:** Cursor no sigue las reglas.

**Solución:**
1. Verifica que `.cursorrules` esté en la raíz de `frontend/`
2. Reinicia Cursor
3. Settings → Enable AI Skills → ON

### Tests muy lentos

**Problema:** pytest tarda mucho.

**Solución:**
```bash
# Usar pytest-xdist para paralelizar
pip install pytest-xdist

# Ejecutar con múltiples workers
pytest -n auto
```

---

¿Listo para comenzar? 🚀

El siguiente paso es implementar tu primera feature usando todo este setup!
