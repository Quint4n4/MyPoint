# TESTING SKILL - Test-Driven Development
## Skill para Escribir Tests de Alta Calidad

**Versión:** 1.0  
**Última actualización:** Febrero 2026  
**Aplicable a:** Backend (pytest) + Frontend (Vitest)

---

## CÓMO USAR ESTE SKILL

### Para Claude Code:
```bash
# Claude Code usa este skill cuando detecta:
# - "test", "testing", "tdd", "pytest", "coverage"
# - Antes de crear cualquier código de implementación (TDD)
# - Cuando ejecutas: "Escribe tests para..."

# Ejemplo:
> "Implementa el login siguiendo TDD"
# Claude Code:
# 1. Consultará este skill
# 2. Escribirá tests PRIMERO
# 3. Luego implementará el código
```

---

## PRINCIPIO FUNDAMENTAL: TDD (Test-Driven Development)

### El Ciclo Sagrado: RED → GREEN → REFACTOR

```
┌──────────────────────────────────────────────┐
│                                              │
│  1. RED: Escribir test que FALLA            │
│     ├─ El test define el comportamiento     │
│     └─ Falla porque el código no existe     │
│                                              │
│  2. GREEN: Código MÍNIMO para pasar         │
│     ├─ Solo lo necesario para pasar         │
│     └─ Puede ser "feo", pero funciona       │
│                                              │
│  3. REFACTOR: Mejorar sin cambiar tests     │
│     ├─ Limpiar el código                    │
│     ├─ Eliminar duplicación                 │
│     └─ Los tests deben seguir pasando       │
│                                              │
└──────────────────────────────────────────────┘
```

### Ejemplo Completo de TDD

```python
# ========================================
# PASO 1: RED - Test que falla
# ========================================
# tests/test_product_service.py

import pytest
from apps.products.services import ProductService
from tests.factories import TenantFactory

@pytest.mark.django_db
def test_create_product_with_valid_data():
    """Test: Crear producto con datos válidos"""
    tenant = TenantFactory()
    service = ProductService(tenant)
    
    # Este código NO existe todavía, por eso el test falla
    product = service.create_product({
        'name': 'Coca Cola 600ml',
        'sku': 'COCA-600',
        'base_price': '15.00'
    })
    
    assert product.id is not None
    assert product.name == 'Coca Cola 600ml'
    assert product.sku == 'COCA-600'
    assert product.tenant == tenant

# Ejecutar: pytest tests/test_product_service.py
# Resultado: FALLA (ProductService no existe)

# ========================================
# PASO 2: GREEN - Código mínimo
# ========================================
# apps/products/services.py

from apps.products.models import Product

class ProductService:
    def __init__(self, tenant):
        self.tenant = tenant
    
    def create_product(self, data):
        # Código MÍNIMO para pasar el test
        return Product.objects.create(
            tenant=self.tenant,
            name=data['name'],
            sku=data['sku'],
            base_price=data['base_price']
        )

# Ejecutar: pytest tests/test_product_service.py
# Resultado: PASA ✓

# ========================================
# PASO 3: REFACTOR - Mejorar el código
# ========================================
# apps/products/services.py

from decimal import Decimal
from django.db import transaction
from rest_framework.exceptions import ValidationError

class ProductService:
    def __init__(self, tenant):
        self.tenant = tenant
    
    def create_product(self, data):
        # Validaciones
        if not data.get('name'):
            raise ValidationError({'name': 'Este campo es requerido'})
        
        if not data.get('sku'):
            raise ValidationError({'sku': 'Este campo es requerido'})
        
        # Verificar SKU único
        if Product.objects.filter(
            tenant=self.tenant,
            sku=data['sku']
        ).exists():
            raise ValidationError({'sku': 'SKU ya existe'})
        
        # Crear producto (ahora con validaciones)
        with transaction.atomic():
            product = Product.objects.create(
                tenant=self.tenant,
                name=data['name'].strip(),
                sku=data['sku'].upper(),
                base_price=Decimal(data['base_price'])
            )
        
        return product

# Ejecutar: pytest tests/test_product_service.py
# Resultado: SIGUE PASANDO ✓
```

---

## PIRÁMIDE DE TESTING

```
         ▲
        /E2E\         ← 10% - Lentos, frágiles
       /─────\           Playwright, Cypress
      /Integr.\       ← 20% - Medio
     /─────────\         pytest + API calls
    /   Unit    \     ← 70% - Rápidos, confiables
   /─────────────\       pytest, Vitest
```

---

## UNIT TESTS (70% de tus tests)

### ¿Qué son?
Tests que prueban **una sola función/método** de forma aislada.

### Características:
- ✅ Rápidos (< 50ms cada uno)
- ✅ No tocan la base de datos (usan mocks)
- ✅ No hacen llamadas HTTP
- ✅ Predecibles (siempre mismo resultado)

### Ejemplo: Test de Modelo

```python
# tests/test_models/test_product.py
import pytest
from decimal import Decimal
from django.core.exceptions import ValidationError
from apps.products.models import Product
from tests.factories import TenantFactory

@pytest.mark.django_db
class TestProductModel:
    def test_product_str_representation(self):
        """Test: __str__ retorna nombre (SKU)"""
        product = Product(name='Coca Cola', sku='COCA-600')
        assert str(product) == 'Coca Cola (COCA-600)'
    
    def test_sku_is_converted_to_uppercase(self):
        """Test: SKU se convierte a mayúsculas automáticamente"""
        tenant = TenantFactory()
        product = Product.objects.create(
            tenant=tenant,
            name='Test',
            sku='coca-600',  # minúsculas
            base_price=Decimal('10.00')
        )
        
        assert product.sku == 'COCA-600'  # Mayúsculas
    
    def test_base_price_cannot_be_negative(self):
        """Test: Precio no puede ser negativo"""
        tenant = TenantFactory()
        
        with pytest.raises(ValidationError) as exc_info:
            product = Product(
                tenant=tenant,
                name='Test',
                sku='TEST-001',
                base_price=Decimal('-10.00')  # Negativo
            )
            product.full_clean()  # Dispara validación
        
        assert 'base_price' in exc_info.value.message_dict
    
    def test_unique_sku_per_tenant(self):
        """Test: SKU único por tenant"""
        from django.db import IntegrityError
        
        tenant = TenantFactory()
        
        Product.objects.create(
            tenant=tenant,
            name='Product 1',
            sku='TEST-001',
            base_price=Decimal('10.00')
        )
        
        with pytest.raises(IntegrityError):
            Product.objects.create(
                tenant=tenant,
                name='Product 2',
                sku='TEST-001',  # Mismo SKU
                base_price=Decimal('20.00')
            )
```

### Ejemplo: Test de Serializer

```python
# tests/test_serializers/test_product_serializer.py
import pytest
from decimal import Decimal
from apps.products.serializers import ProductSerializer
from tests.factories import TenantFactory, UserFactory

@pytest.mark.django_db
class TestProductSerializer:
    def test_serialize_product(self):
        """Test: Serializar producto correctamente"""
        tenant = TenantFactory()
        product = Product.objects.create(
            tenant=tenant,
            name='Coca Cola',
            sku='COCA-600',
            base_price=Decimal('15.00')
        )
        
        serializer = ProductSerializer(product)
        data = serializer.data
        
        assert data['id'] == str(product.id)
        assert data['name'] == 'Coca Cola'
        assert data['sku'] == 'COCA-600'
        assert Decimal(data['base_price']) == Decimal('15.00')
    
    def test_deserialize_valid_data(self):
        """Test: Deserializar datos válidos"""
        data = {
            'name': 'Pepsi 600ml',
            'sku': 'PEPSI-600',
            'base_price': '14.50'
        }
        
        serializer = ProductSerializer(data=data)
        assert serializer.is_valid()
        assert serializer.validated_data['name'] == 'Pepsi 600ml'
    
    def test_validate_sku_format(self):
        """Test: SKU debe tener formato válido"""
        data = {
            'name': 'Product',
            'sku': 'invalid sku with spaces',  # Inválido
            'base_price': '10.00'
        }
        
        serializer = ProductSerializer(data=data)
        assert not serializer.is_valid()
        assert 'sku' in serializer.errors
    
    def test_create_product_with_context_tenant(self):
        """Test: Crear producto asigna tenant del contexto"""
        user = UserFactory()
        context = {'request': type('Request', (), {'user': user})}
        
        data = {
            'name': 'Product',
            'sku': 'PROD-001',
            'base_price': '10.00'
        }
        
        serializer = ProductSerializer(data=data, context=context)
        assert serializer.is_valid()
        
        product = serializer.save()
        assert product.tenant == user.tenant
```

---

## INTEGRATION TESTS (20% de tus tests)

### ¿Qué son?
Tests que prueban **múltiples componentes trabajando juntos**.

### Características:
- ✅ Usan base de datos real
- ✅ Hacen llamadas HTTP al API
- ✅ Prueban flujos completos
- ⚠️ Más lentos que unit tests

### Ejemplo: Test de ViewSet Completo

```python
# tests/integration/test_product_viewset.py
import pytest
from rest_framework.test import APIClient
from rest_framework import status
from tests.factories import UserFactory, ProductFactory, TenantFactory

@pytest.mark.django_db
class TestProductViewSet:
    @pytest.fixture
    def setup(self):
        """Setup común para todos los tests"""
        self.client = APIClient()
        self.user = UserFactory()
        self.client.force_authenticate(user=self.user)
        
        yield
        
        self.client.logout()
    
    def test_list_products_returns_only_user_tenant_products(self, setup):
        """Test: Listar solo productos del tenant del usuario"""
        # Crear productos de MI tenant
        my_products = ProductFactory.create_batch(
            3,
            tenant=self.user.tenant
        )
        
        # Crear productos de OTRO tenant
        other_tenant = TenantFactory()
        ProductFactory.create_batch(2, tenant=other_tenant)
        
        # Hacer request
        response = self.client.get('/api/products/')
        
        assert response.status_code == status.HTTP_200_OK
        assert len(response.json()['results']) == 3
        
        # Verificar que solo veo mis productos
        product_ids = [p['id'] for p in response.json()['results']]
        for product in my_products:
            assert str(product.id) in product_ids
    
    def test_create_product_with_valid_data(self, setup):
        """Test: Crear producto con datos válidos"""
        payload = {
            'name': 'Nuevo Producto',
            'sku': 'NEW-001',
            'base_price': '25.00',
            'category_id': str(CategoryFactory(tenant=self.user.tenant).id)
        }
        
        response = self.client.post('/api/products/', payload)
        
        assert response.status_code == status.HTTP_201_CREATED
        assert response.json()['name'] == 'Nuevo Producto'
        assert response.json()['sku'] == 'NEW-001'
        
        # Verificar que se creó en la BD
        assert Product.objects.filter(sku='NEW-001').exists()
        
        # Verificar que se asignó mi tenant automáticamente
        product = Product.objects.get(sku='NEW-001')
        assert product.tenant == self.user.tenant
    
    def test_create_product_with_duplicate_sku_fails(self, setup):
        """Test: No se puede crear producto con SKU duplicado"""
        # Crear producto existente
        ProductFactory(tenant=self.user.tenant, sku='DUP-001')
        
        # Intentar crear otro con mismo SKU
        payload = {
            'name': 'Duplicado',
            'sku': 'DUP-001',
            'base_price': '10.00'
        }
        
        response = self.client.post('/api/products/', payload)
        
        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert 'sku' in response.json()
    
    def test_update_product_success(self, setup):
        """Test: Actualizar producto exitosamente"""
        product = ProductFactory(
            tenant=self.user.tenant,
            name='Nombre Original'
        )
        
        payload = {'name': 'Nombre Actualizado'}
        
        response = self.client.patch(
            f'/api/products/{product.id}/',
            payload
        )
        
        assert response.status_code == status.HTTP_200_OK
        assert response.json()['name'] == 'Nombre Actualizado'
        
        # Verificar en BD
        product.refresh_from_db()
        assert product.name == 'Nombre Actualizado'
    
    def test_delete_product_soft_delete(self, setup):
        """Test: Eliminar producto (soft delete)"""
        product = ProductFactory(tenant=self.user.tenant)
        
        response = self.client.delete(f'/api/products/{product.id}/')
        
        assert response.status_code == status.HTTP_204_NO_CONTENT
        
        # Verificar que NO se eliminó físicamente
        assert Product.objects.filter(id=product.id).exists()
        
        # Verificar que tiene deleted_at
        product.refresh_from_db()
        assert product.deleted_at is not None
    
    def test_search_products_by_name(self, setup):
        """Test: Buscar productos por nombre"""
        ProductFactory(tenant=self.user.tenant, name='Coca Cola 600ml')
        ProductFactory(tenant=self.user.tenant, name='Coca Cola 1L')
        ProductFactory(tenant=self.user.tenant, name='Pepsi 600ml')
        
        response = self.client.get('/api/products/?search=coca')
        
        assert response.status_code == status.HTTP_200_OK
        assert len(response.json()['results']) == 2
```

### Ejemplo: Test de Flujo Completo

```python
# tests/integration/test_sale_flow.py
import pytest
from decimal import Decimal
from rest_framework.test import APIClient
from tests.factories import (
    UserFactory, ProductFactory, BranchFactory,
    CustomerFactory
)

@pytest.mark.django_db
class TestSaleFlow:
    """Tests de flujo completo de venta"""
    
    @pytest.fixture
    def setup(self):
        self.client = APIClient()
        self.user = UserFactory()
        self.branch = BranchFactory(tenant=self.user.tenant)
        self.client.force_authenticate(user=self.user)
        
        # Crear productos con inventario
        self.product1 = ProductFactory(
            tenant=self.user.tenant,
            base_price=Decimal('15.00')
        )
        Inventory.objects.create(
            product=self.product1,
            branch=self.branch,
            quantity=100
        )
        
        self.product2 = ProductFactory(
            tenant=self.user.tenant,
            base_price=Decimal('20.00')
        )
        Inventory.objects.create(
            product=self.product2,
            branch=self.branch,
            quantity=50
        )
        
        yield
        
        self.client.logout()
    
    def test_complete_sale_flow_with_cash_payment(self, setup):
        """Test: Flujo completo de venta con pago en efectivo"""
        
        # 1. Abrir sesión de caja
        response = self.client.post('/api/pos/sessions/', {
            'branch_id': str(self.branch.id),
            'opening_cash': '500.00'
        })
        assert response.status_code == 201
        session = response.json()
        
        # 2. Crear venta
        response = self.client.post('/api/sales/', {
            'pos_session_id': session['id'],
            'items': [
                {
                    'product_id': str(self.product1.id),
                    'quantity': 2
                },
                {
                    'product_id': str(self.product2.id),
                    'quantity': 1
                }
            ]
        })
        assert response.status_code == 201
        sale = response.json()
        
        # Verificar totales
        expected_total = (15.00 * 2) + (20.00 * 1)  # 50.00
        assert Decimal(sale['total']) == Decimal(expected_total)
        
        # 3. Procesar pago
        response = self.client.post(
            f'/api/sales/{sale["id"]}/payments/',
            {
                'payment_method': 'cash',
                'amount': '100.00'  # Paga con 100
            }
        )
        assert response.status_code == 201
        payment = response.json()
        
        # Verificar cambio
        assert Decimal(payment['change']) == Decimal('50.00')
        
        # 4. Verificar inventario actualizado
        self.product1.inventory_set.first().refresh_from_db()
        assert self.product1.inventory_set.first().quantity == 98  # 100 - 2
        
        self.product2.inventory_set.first().refresh_from_db()
        assert self.product2.inventory_set.first().quantity == 49  # 50 - 1
        
        # 5. Verificar movimientos de inventario creados
        movements = InventoryMovement.objects.filter(
            reference_type='sale',
            reference_id=sale['id']
        )
        assert movements.count() == 2
    
    def test_sale_fails_if_insufficient_stock(self, setup):
        """Test: Venta falla si no hay stock suficiente"""
        # Abrir sesión
        response = self.client.post('/api/pos/sessions/', {
            'branch_id': str(self.branch.id),
            'opening_cash': '500.00'
        })
        session = response.json()
        
        # Intentar vender más de lo disponible
        response = self.client.post('/api/sales/', {
            'pos_session_id': session['id'],
            'items': [
                {
                    'product_id': str(self.product1.id),
                    'quantity': 200  # Solo hay 100
                }
            ]
        })
        
        assert response.status_code == 400
        assert 'stock' in str(response.json()).lower()
```

---

## E2E TESTS (10% de tus tests)

### ¿Qué son?
Tests que prueban **el sistema completo** desde la perspectiva del usuario.

### Características:
- ✅ Prueban UI + Backend + BD
- ✅ Simulan acciones reales de usuario
- ⚠️ Los más lentos
- ⚠️ Más frágiles (cambios en UI los rompen)

### Ejemplo con Playwright (Frontend)

```typescript
// e2e/auth.spec.ts
import { test, expect } from '@playwright/test';

test.describe('Authentication Flow', () => {
  test('user can login and access dashboard', async ({ page }) => {
    // Navegar a login
    await page.goto('http://localhost:5173/login');
    
    // Llenar formulario
    await page.fill('[name="email"]', 'test@example.com');
    await page.fill('[name="password"]', 'Password123!');
    
    // Click en login
    await page.click('button[type="submit"]');
    
    // Esperar redirección
    await page.waitForURL('**/dashboard');
    
    // Verificar que estamos en dashboard
    await expect(page.locator('h1')).toContainText('Dashboard');
    
    // Verificar que el nombre del usuario aparece
    await expect(page.locator('[data-testid="user-name"]'))
      .toBeVisible();
  });
  
  test('login fails with invalid credentials', async ({ page }) => {
    await page.goto('http://localhost:5173/login');
    
    await page.fill('[name="email"]', 'test@example.com');
    await page.fill('[name="password"]', 'wrongpassword');
    
    await page.click('button[type="submit"]');
    
    // Verificar mensaje de error
    await expect(page.locator('.error-message'))
      .toContainText('Credenciales inválidas');
  });
});
```

---

## TEST FIXTURES Y FACTORIES

### Factories (Preferred) ✅

```python
# tests/factories.py
import factory
from factory.django import DjangoModelFactory
from faker import Faker
from apps.products.models import Product, Category
from apps.auth.models import User, Tenant

fake = Faker('es_MX')

class TenantFactory(DjangoModelFactory):
    class Meta:
        model = Tenant
    
    name = factory.LazyFunction(lambda: fake.company())
    slug = factory.LazyAttribute(
        lambda obj: obj.name.lower().replace(' ', '-')
    )
    email = factory.LazyFunction(lambda: fake.company_email())

class UserFactory(DjangoModelFactory):
    class Meta:
        model = User
    
    tenant = factory.SubFactory(TenantFactory)
    email = factory.LazyFunction(lambda: fake.email())
    password = factory.PostGenerationMethodCall(
        'set_password',
        'Password123!'
    )
    first_name = factory.LazyFunction(lambda: fake.first_name())
    last_name = factory.LazyFunction(lambda: fake.last_name())

class CategoryFactory(DjangoModelFactory):
    class Meta:
        model = Category
    
    tenant = factory.SubFactory(TenantFactory)
    name = factory.LazyFunction(lambda: fake.word())

class ProductFactory(DjangoModelFactory):
    class Meta:
        model = Product
    
    tenant = factory.SubFactory(TenantFactory)
    category = factory.SubFactory(CategoryFactory)
    name = factory.LazyFunction(lambda: fake.word())
    sku = factory.Sequence(lambda n: f'PRD-{n:05d}')
    base_price = factory.LazyFunction(
        lambda: fake.pydecimal(left_digits=3, right_digits=2, positive=True)
    )

# Uso:
# product = ProductFactory()  # Crea product + category + tenant + todo
# products = ProductFactory.create_batch(10)  # Crea 10
# product = ProductFactory(name='Custom Name')  # Override
```

---

## MOCKING

### Cuándo Usar Mocks

```python
# Usar mocks para:
# - Llamadas a APIs externas
# - Envío de emails
# - Llamadas a servicios de pago
# - Cualquier cosa lenta o impredecible

# Ejemplo: Mockear envío de email
from unittest.mock import patch

@patch('apps.auth.services.send_verification_email')
def test_user_registration_sends_email(mock_send_email):
    """Test: Registro envía email de verificación"""
    response = client.post('/api/auth/register/', {
        'email': 'test@example.com',
        'password': 'Password123!',
        'first_name': 'John',
        'last_name': 'Doe'
    })
    
    assert response.status_code == 201
    
    # Verificar que se llamó send_verification_email
    assert mock_send_email.called
    assert mock_send_email.call_args[0][0] == 'test@example.com'

# Ejemplo: Mockear API de Stripe
@patch('stripe.Charge.create')
def test_process_payment_with_stripe(mock_stripe_charge):
    """Test: Procesar pago con Stripe"""
    # Configurar mock
    mock_stripe_charge.return_value = type('Charge', (), {
        'id': 'ch_123456',
        'status': 'succeeded'
    })
    
    # Ejecutar pago
    result = process_payment(
        amount=100.00,
        token='tok_visa'
    )
    
    assert result['status'] == 'succeeded'
    assert mock_stripe_charge.called
```

---

## COVERAGE

### Objetivo: Mínimo 80% Coverage

```bash
# Backend (pytest)
pytest --cov=apps --cov-report=html --cov-report=term

# Ver reporte
open htmlcov/index.html

# Frontend (Vitest)
npm run test:coverage

# Ver reporte
open coverage/index.html
```

### Configuración de Coverage

```python
# pytest.ini
[pytest]
DJANGO_SETTINGS_MODULE = config.settings.test
python_files = tests.py test_*.py *_tests.py
addopts = 
    --cov=apps
    --cov-report=html
    --cov-report=term-missing
    --cov-fail-under=80
    --strict-markers
    -v
```

---

## NAMING CONVENTIONS

### Tests de Backend

```python
# ✅ BUENOS nombres
def test_user_can_login_with_valid_credentials()
def test_product_price_cannot_be_negative()
def test_sale_updates_inventory_automatically()

# ❌ MALOS nombres
def test_login()  # Muy genérico
def test_1()  # Sin descripción
def test_it_works()  # No dice qué hace
```

### Tests de Frontend

```typescript
// ✅ BUENOS nombres
it('renders product name correctly')
it('calls onAddToCart when add button is clicked')
it('shows error message when email is invalid')

// ❌ MALOS nombres
it('works')  // Muy genérico
it('test 1')  // Sin descripción
```

---

## CHECKLIST ANTES DE COMMIT

### Backend
- [ ] Todos los tests pasan (`pytest`)
- [ ] Coverage >= 80% (`pytest --cov`)
- [ ] No hay tests skipped sin justificación
- [ ] Naming es descriptivo
- [ ] Tests son independientes (no dependen de orden)

### Frontend
- [ ] Todos los tests pasan (`npm test`)
- [ ] Coverage >= 70% (`npm run test:coverage`)
- [ ] No hay warnings de testing library
- [ ] Tests de accessibility pasan

---

## HERRAMIENTAS ÚTILES

### pytest-django Fixtures

```python
import pytest

@pytest.mark.django_db  # Permite acceso a BD
def test_with_database():
    pass

@pytest.mark.django_db(transaction=True)  # Transacción
def test_with_transaction():
    pass

# Fixture para API client
@pytest.fixture
def api_client():
    from rest_framework.test import APIClient
    return APIClient()

# Fixture para usuario autenticado
@pytest.fixture
def authenticated_client(api_client):
    user = UserFactory()
    api_client.force_authenticate(user=user)
    return api_client, user
```

---

## RESUMEN - REGLAS DE ORO 🏆

1. ✅ **TDD SIEMPRE**: Test → Code → Refactor
2. ✅ **70% Unit, 20% Integration, 10% E2E**
3. ✅ **Factories sobre fixtures**
4. ✅ **Mocks para external services**
5. ✅ **Coverage >= 80% backend, >= 70% frontend**
6. ✅ **Nombres descriptivos**
7. ✅ **Tests independientes**
8. ✅ **Fast tests** (< 50ms unit, < 500ms integration)
9. ✅ **Tests antes de commit**
10. ✅ **Never skip tests** sin justificación

---

## COMANDOS ÚTILES

```bash
# Ejecutar tests específicos
pytest tests/test_products.py::TestProductModel::test_sku_unique

# Ejecutar tests con keyword
pytest -k "login"

# Ver print statements
pytest -s

# Modo verbose
pytest -v

# Stop on first failure
pytest -x

# Re-run failed tests
pytest --lf

# Watch mode
ptw
```
