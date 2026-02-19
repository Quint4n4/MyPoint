# SECURITY SKILL - OWASP Top 10 2021
## Skill para Validación de Seguridad en Django REST Framework

**Versión:** 1.0  
**Última actualización:** Febrero 2026  
**Aplicable a:** Backend Django + DRF

---

## CÓMO USAR ESTE SKILL

### Para Claude Code:
```bash
# Claude Code lee este skill automáticamente cuando:
# 1. Detecta palabras clave: "security", "auth", "permission", "validation"
# 2. Lo invocas explícitamente: "Consulta el skill de seguridad"
# 3. Está en el archivo .claude-code.json en skillsPaths

# Ejemplo de uso:
claude-code
> "Crea el endpoint de login siguiendo las mejores prácticas de seguridad"
# Claude Code consultará este skill automáticamente
```

### Para Multi-Agentes:
```json
// El Security Agent usa este skill para revisar código
{
  "agent": "security-agent",
  "skillsPaths": [".skills/security/"]
}
```

---

## A01: BROKEN ACCESS CONTROL ⭐⭐⭐ CRÍTICO

### ¿Qué es?
Usuarios pueden acceder a recursos que NO les pertenecen o ver datos de otros tenants.

### REGLA #1: Row-Level Security (RLS) SIEMPRE

```python
# ❌ PELIGRO - Sin filtrar por tenant
class ProductViewSet(viewsets.ModelViewSet):
    queryset = Product.objects.all()  # ¡Ve TODOS los productos de TODOS los tenants!

# ✅ CORRECTO - Filtrar por tenant SIEMPRE
class ProductViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        # Row-Level Security
        return Product.objects.filter(
            tenant_id=self.request.user.tenant_id,
            deleted_at__isnull=True  # Soft delete
        )
```

### REGLA #2: Validar Ownership en Acciones Individuales

```python
# ✅ CORRECTO - Validar ownership en retrieve/update/delete
class ProductViewSet(viewsets.ModelViewSet):
    def get_object(self):
        obj = super().get_object()
        
        # Verificar que el objeto pertenece al tenant del usuario
        if obj.tenant_id != self.request.user.tenant_id:
            raise PermissionDenied("No tienes acceso a este recurso")
        
        return obj
```

### REGLA #3: Permisos Granulares

```python
# ✅ CORRECTO - Permisos personalizados
from rest_framework.permissions import BasePermission

class HasProductPermission(BasePermission):
    def has_permission(self, request, view):
        # Verificar permiso general
        if view.action == 'create':
            return request.user.has_perm('products.add_product')
        elif view.action in ['update', 'partial_update']:
            return request.user.has_perm('products.change_product')
        elif view.action == 'destroy':
            return request.user.has_perm('products.delete_product')
        return True
    
    def has_object_permission(self, request, view, obj):
        # Verificar permiso sobre el objeto específico
        return obj.tenant_id == request.user.tenant_id

# Usar en ViewSet
class ProductViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated, HasProductPermission]
```

### REGLA #4: IDs No Secuenciales

```python
# ✅ CORRECTO - Usar UUIDs, no integers
import uuid
from django.db import models

class Product(models.Model):
    id = models.UUIDField(
        primary_key=True,
        default=uuid.uuid4,
        editable=False
    )
    # Evita: id = models.AutoField()
    # Los IDs secuenciales permiten enumeration attacks
```

### ✅ CHECKLIST A01
- [ ] Todos los ViewSets filtran por `tenant_id` en `get_queryset()`
- [ ] `get_object()` valida ownership antes de retornar
- [ ] Permisos personalizados implementados
- [ ] IDs son UUIDs, no integers
- [ ] No hay endpoints que expongan datos de otros tenants
- [ ] Tests verifican que un user NO puede ver datos de otro tenant

---

## A02: CRYPTOGRAPHIC FAILURES ⭐⭐⭐ CRÍTICO

### REGLA #1: NUNCA Guardar Contraseñas en Texto Plano

```python
# ❌ PELIGRO
user.password = request.data.get('password')  # NUNCA HACER ESTO

# ✅ CORRECTO
from django.contrib.auth.hashers import make_password

user.password = make_password(request.data.get('password'))
user.save()
```

### REGLA #2: Variables de Entorno para Secrets

```python
# ❌ PELIGRO - Hardcoded
SECRET_KEY = 'django-insecure-abc123'  # ¡NUNCA EN EL CÓDIGO!
DATABASE_PASSWORD = 'mypassword123'

# ✅ CORRECTO
import os
from pathlib import Path

SECRET_KEY = os.environ.get('DJANGO_SECRET_KEY')
if not SECRET_KEY:
    raise ValueError("DJANGO_SECRET_KEY no está configurada")

DATABASE_PASSWORD = os.environ.get('DB_PASSWORD')

# .env (NO commitear este archivo)
DJANGO_SECRET_KEY=generate-with-python-secrets
DB_PASSWORD=strong-password-here
```

### REGLA #3: HTTPS en Producción

```python
# settings/production.py
SECURE_SSL_REDIRECT = True
SESSION_COOKIE_SECURE = True
CSRF_COOKIE_SECURE = True
SECURE_HSTS_SECONDS = 31536000  # 1 año
SECURE_HSTS_INCLUDE_SUBDOMAINS = True
SECURE_HSTS_PRELOAD = True
```

### REGLA #4: Encriptar Datos Sensibles

```python
# Para datos MUY sensibles (números de tarjeta, SSN)
from cryptography.fernet import Fernet
import os

class EncryptedField:
    def __init__(self):
        key = os.environ.get('ENCRYPTION_KEY').encode()
        self.cipher = Fernet(key)
    
    def encrypt(self, value: str) -> str:
        return self.cipher.encrypt(value.encode()).decode()
    
    def decrypt(self, value: str) -> str:
        return self.cipher.decrypt(value.encode()).decode()

# Uso
encryptor = EncryptedField()
user.credit_card = encryptor.encrypt(card_number)
```

### ✅ CHECKLIST A02
- [ ] Contraseñas hasheadas con bcrypt/argon2
- [ ] Sin secrets hardcoded en el código
- [ ] Variables de entorno para secrets
- [ ] HTTPS configurado en producción
- [ ] Datos sensibles encriptados en BD
- [ ] Archivo .env en .gitignore

---

## A03: INJECTION ⭐⭐⭐ CRÍTICO

### REGLA #1: SIEMPRE Usar ORM, NUNCA Raw SQL

```python
# ❌ PELIGRO - SQL Injection vulnerable
from django.db import connection

def search_products(search_term):
    with connection.cursor() as cursor:
        # ¡PELIGRO! Si search_term = "'; DROP TABLE products; --"
        query = f"SELECT * FROM products WHERE name = '{search_term}'"
        cursor.execute(query)
        return cursor.fetchall()

# ✅ CORRECTO - Usar ORM
def search_products(search_term):
    return Product.objects.filter(name__icontains=search_term)

# Si DEBES usar raw SQL, usa parámetros
def search_products(search_term):
    return Product.objects.raw(
        "SELECT * FROM products WHERE name LIKE %s",
        [f"%{search_term}%"]  # Parametrizado, seguro
    )
```

### REGLA #2: Validar Tipo de Datos

```python
# ❌ PELIGRO
def get_product(product_id):
    # ¿Qué pasa si product_id es un dict malicioso?
    return Product.objects.get(id=product_id)

# ✅ CORRECTO
from rest_framework import serializers

class ProductRetrieveSerializer(serializers.Serializer):
    product_id = serializers.UUIDField()

def get_product(request):
    serializer = ProductRetrieveSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    
    product_id = serializer.validated_data['product_id']
    return Product.objects.get(id=product_id)
```

### REGLA #3: NUNCA ejecutar comandos del sistema con input de usuario

```python
# ❌ PELIGRO EXTREMO
import os

def process_file(filename):
    # Si filename = "file.txt; rm -rf /"
    os.system(f"cat {filename}")  # ¡NUNCA HACER ESTO!

# ✅ CORRECTO (si realmente necesitas ejecutar comandos)
import subprocess
from pathlib import Path

def process_file(filename):
    # Validar que es solo un nombre de archivo
    safe_filename = Path(filename).name  # Quita paths
    
    # Validar contra whitelist
    if not safe_filename.endswith('.txt'):
        raise ValueError("Solo archivos .txt permitidos")
    
    # Usar subprocess con lista (no shell)
    result = subprocess.run(
        ['cat', f'/safe/directory/{safe_filename}'],
        capture_output=True,
        check=True,
        shell=False  # IMPORTANTE: shell=False
    )
    return result.stdout
```

### REGLA #4: Sanitizar inputs para Frontend

```python
# ✅ CORRECTO - Escape HTML para prevenir XSS
from django.utils.html import escape

class ProductSerializer(serializers.ModelSerializer):
    # Django REST hace esto automáticamente, pero si usas
    # SerializerMethodField con HTML, usa escape
    
    def get_description_html(self, obj):
        return escape(obj.description)
```

### ✅ CHECKLIST A03
- [ ] Cero raw SQL (o parametrizado si es necesario)
- [ ] Todos los inputs validados con serializers
- [ ] No hay `os.system()` o `eval()` con user input
- [ ] subprocess con `shell=False`
- [ ] Outputs escapados para prevenir XSS

---

## A04: INSECURE DESIGN

### REGLA #1: Datos Críticos Calculados en Backend

```python
# ❌ PELIGRO - Cliente controla el precio
@api_view(['POST'])
def create_sale(request):
    items = request.data.get('items')
    for item in items:
        # ¡El cliente puede enviar cualquier precio!
        price = item.get('price')  
        SaleItem.objects.create(
            product_id=item['product_id'],
            quantity=item['quantity'],
            price=price  # NUNCA confiar en esto
        )

# ✅ CORRECTO - Precio del servidor
@api_view(['POST'])
def create_sale(request):
    items = request.data.get('items')
    sale_items = []
    
    for item in items:
        product = Product.objects.select_for_update().get(
            id=item['product_id'],
            tenant=request.user.tenant
        )
        
        # Precio viene del servidor, no del cliente
        price = product.get_price_for_branch(request.user.branch)
        
        # Validar stock
        if product.stock < item['quantity']:
            raise ValidationError(f"Stock insuficiente de {product.name}")
        
        sale_items.append(SaleItem(
            product=product,
            quantity=item['quantity'],
            price=price  # Del servidor ✓
        ))
    
    # Crear todos en transacción
    with transaction.atomic():
        sale = Sale.objects.create(...)
        SaleItem.objects.bulk_create(sale_items)
        
        # Actualizar stock
        for item in sale_items:
            item.product.stock -= item.quantity
            item.product.save()
```

### REGLA #2: Rate Limiting

```python
# ✅ CORRECTO - Rate limiting en endpoints sensibles
from rest_framework.throttling import UserRateThrottle, AnonRateThrottle

class LoginRateThrottle(AnonRateThrottle):
    rate = '5/minute'  # Máximo 5 intentos por minuto

class POSRateThrottle(UserRateThrottle):
    rate = '100/minute'  # Máximo 100 operaciones por minuto

# Usar en views
class LoginView(APIView):
    throttle_classes = [LoginRateThrottle]

class SaleViewSet(viewsets.ModelViewSet):
    throttle_classes = [POSRateThrottle]
```

### ✅ CHECKLIST A04
- [ ] Precios, totales, descuentos calculados en backend
- [ ] Validaciones de negocio en backend
- [ ] Rate limiting en endpoints sensibles
- [ ] Principio de menor privilegio aplicado

---

## A05: SECURITY MISCONFIGURATION

### REGLA #1: Configuración de Producción Segura

```python
# settings/production.py

DEBUG = False  # ¡NUNCA True en producción!

ALLOWED_HOSTS = [
    'midominio.com',
    'www.midominio.com'
]

# Security headers
SECURE_BROWSER_XSS_FILTER = True
SECURE_CONTENT_TYPE_NOSNIFF = True
X_FRAME_OPTIONS = 'DENY'
SECURE_SSL_REDIRECT = True

# Cookies seguras
SESSION_COOKIE_SECURE = True
SESSION_COOKIE_HTTPONLY = True
SESSION_COOKIE_SAMESITE = 'Strict'

CSRF_COOKIE_SECURE = True
CSRF_COOKIE_HTTPONLY = True
CSRF_COOKIE_SAMESITE = 'Strict'

# CORS
CORS_ALLOWED_ORIGINS = [
    'https://miapp.com',
]
CORS_ALLOW_CREDENTIALS = True
```

### ✅ CHECKLIST A05
- [ ] DEBUG=False en producción
- [ ] SECRET_KEY único y secreto
- [ ] ALLOWED_HOSTS configurado
- [ ] Headers de seguridad habilitados
- [ ] CORS configurado correctamente

---

## A07: AUTHENTICATION FAILURES

### REGLA #1: Contraseñas Fuertes

```python
# ✅ CORRECTO - Validación de contraseñas
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError

def register_user(email, password):
    try:
        validate_password(password)
    except ValidationError as e:
        raise ValidationError({'password': e.messages})
    
    user = User(email=email)
    user.set_password(password)  # Hashea automáticamente
    user.save()
```

### REGLA #2: Bloqueo después de Intentos Fallidos

```python
# ✅ CORRECTO
from django.utils import timezone
from datetime import timedelta

def login(email, password):
    try:
        user = User.objects.get(email=email)
    except User.DoesNotExist:
        # No revelar si el usuario existe
        raise AuthenticationFailed("Credenciales inválidas")
    
    # Verificar si está bloqueado
    if user.locked_until and user.locked_until > timezone.now():
        tiempo_restante = (user.locked_until - timezone.now()).seconds // 60
        raise AuthenticationFailed(
            f"Cuenta bloqueada. Intenta en {tiempo_restante} minutos"
        )
    
    # Verificar contraseña
    if not user.check_password(password):
        user.failed_login_attempts += 1
        
        if user.failed_login_attempts >= 5:
            user.locked_until = timezone.now() + timedelta(minutes=30)
        
        user.save()
        
        # Registrar intento fallido
        FailedLoginAttempt.objects.create(
            email=email,
            ip_address=get_client_ip(request),
            user_agent=request.META.get('HTTP_USER_AGENT')
        )
        
        raise AuthenticationFailed("Credenciales inválidas")
    
    # Login exitoso
    user.failed_login_attempts = 0
    user.locked_until = None
    user.last_login = timezone.now()
    user.save()
    
    return user
```

### REGLA #3: JWT con Expiración

```python
# settings.py
from datetime import timedelta

SIMPLE_JWT = {
    'ACCESS_TOKEN_LIFETIME': timedelta(minutes=15),  # Corto
    'REFRESH_TOKEN_LIFETIME': timedelta(days=7),
    'ROTATE_REFRESH_TOKENS': True,
    'BLACKLIST_AFTER_ROTATION': True,
    'ALGORITHM': 'HS256',
    'SIGNING_KEY': SECRET_KEY,
}
```

### ✅ CHECKLIST A07
- [ ] Validación de contraseñas fuertes
- [ ] Bloqueo después de 5 intentos fallidos
- [ ] Rate limiting en login
- [ ] JWT con expiración corta
- [ ] Logout revoca tokens

---

## COMANDO DE AUTO-REVISIÓN

```bash
# Ejecutar antes de cada commit
#!/bin/bash

echo "🔒 Revisión de Seguridad..."

# Django security check
python manage.py check --deploy

# Bandit (análisis estático de seguridad)
bandit -r apps/ -ll

# Safety (vulnerabilidades en dependencias)
safety check --json

# Custom checks
python scripts/security_checks.py

echo "✅ Revisión completada"
```

### Script de Validación Personalizado

```python
# scripts/security_checks.py
import re
from pathlib import Path

def check_for_hardcoded_secrets():
    """Buscar secrets hardcoded"""
    patterns = [
        r'SECRET_KEY\s*=\s*[\'"][^\'"]+[\'"]',
        r'PASSWORD\s*=\s*[\'"][^\'"]+[\'"]',
        r'API_KEY\s*=\s*[\'"][^\'"]+[\'"]',
    ]
    
    issues = []
    for py_file in Path('apps').rglob('*.py'):
        content = py_file.read_text()
        for pattern in patterns:
            if re.search(pattern, content):
                issues.append(f"{py_file}: Posible secret hardcoded")
    
    return issues

def check_for_dangerous_functions():
    """Buscar funciones peligrosas"""
    dangerous = ['eval(', 'exec(', 'os.system(', '__import__']
    
    issues = []
    for py_file in Path('apps').rglob('*.py'):
        content = py_file.read_text()
        for func in dangerous:
            if func in content:
                issues.append(f"{py_file}: Uso de {func}")
    
    return issues

if __name__ == '__main__':
    issues = []
    issues.extend(check_for_hardcoded_secrets())
    issues.extend(check_for_dangerous_functions())
    
    if issues:
        print("❌ Problemas encontrados:")
        for issue in issues:
            print(f"  - {issue}")
        exit(1)
    else:
        print("✅ Sin problemas de seguridad")
```

---

## TESTS DE SEGURIDAD

```python
# tests/security/test_access_control.py
import pytest
from rest_framework.test import APIClient
from tests.factories import UserFactory, ProductFactory, TenantFactory

@pytest.mark.django_db
class TestAccessControl:
    def test_user_cannot_see_other_tenant_products(self):
        """A01: User no puede ver productos de otro tenant"""
        tenant1 = TenantFactory()
        tenant2 = TenantFactory()
        
        user1 = UserFactory(tenant=tenant1)
        product2 = ProductFactory(tenant=tenant2)
        
        client = APIClient()
        client.force_authenticate(user=user1)
        
        # Intentar acceder producto de otro tenant
        response = client.get(f'/api/products/{product2.id}/')
        
        # Debe fallar
        assert response.status_code == 404  # o 403
    
    def test_user_cannot_modify_other_tenant_products(self):
        """A01: User no puede modificar productos de otro tenant"""
        tenant1 = TenantFactory()
        tenant2 = TenantFactory()
        
        user1 = UserFactory(tenant=tenant1)
        product2 = ProductFactory(tenant=tenant2)
        
        client = APIClient()
        client.force_authenticate(user=user1)
        
        response = client.patch(f'/api/products/{product2.id}/', {
            'name': 'Hackeado'
        })
        
        assert response.status_code in [403, 404]
        
        # Verificar que NO se modificó
        product2.refresh_from_db()
        assert product2.name != 'Hackeado'

@pytest.mark.django_db
class TestAuthentication:
    def test_account_locks_after_5_failed_attempts(self):
        """A07: Cuenta se bloquea después de 5 intentos"""
        user = UserFactory(email='test@test.com')
        client = APIClient()
        
        # 5 intentos fallidos
        for i in range(5):
            response = client.post('/api/auth/login/', {
                'email': 'test@test.com',
                'password': 'wrong-password'
            })
            assert response.status_code == 401
        
        # Intento 6 (incluso con contraseña correcta)
        response = client.post('/api/auth/login/', {
            'email': 'test@test.com',
            'password': 'correct-password'
        })
        
        assert response.status_code == 423  # Locked
        assert 'bloqueada' in response.json()['detail'].lower()
```

---

## REFERENCIAS

- OWASP Top 10 2021: https://owasp.org/Top10/
- Django Security: https://docs.djangoproject.com/en/stable/topics/security/
- DRF Security: https://www.django-rest-framework.org/topics/security/
- JWT Best Practices: https://datatracker.ietf.org/doc/html/rfc8725

---

## RESUMEN - REGLAS DE ORO 🏆

1. ✅ **Siempre filtrar por tenant_id** (Row-Level Security)
2. ✅ **Usar UUIDs**, no integers secuenciales
3. ✅ **Nunca confiar en datos del cliente** (precios, totales)
4. ✅ **Hashear contraseñas** con bcrypt/argon2
5. ✅ **Variables de entorno** para secrets
6. ✅ **Usar ORM**, evitar raw SQL
7. ✅ **Validar TODOS los inputs** con serializers
8. ✅ **Rate limiting** en endpoints sensibles
9. ✅ **HTTPS en producción**
10. ✅ **Tests de seguridad** en CI/CD
