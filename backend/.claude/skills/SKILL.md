# Backend Django Skill - myPoint

Este skill complementa los skills globales con configuración específica del backend.

## Stack del Backend

- Django 5.0
- Django REST Framework 3.14
- PostgreSQL 14+
- pytest + pytest-django + factory_boy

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
│   │   ├── base.py
│   │   ├── development.py
│   │   └── production.py
│   ├── urls.py
│   └── wsgi.py
├── tests/
│   ├── factories/
│   └── integration/
└── manage.py
```

## Comandos Útiles

```bash
# Crear nueva app
python manage.py startapp nombre_app
# Mover a apps/ y agregar a INSTALLED_APPS

# Migraciones
python manage.py makemigrations
python manage.py migrate

# Servidor de desarrollo (requiere PostgreSQL con DB_* configurado)
python manage.py runserver

# Tests
pytest
pytest --cov=apps --cov-report=html

# Linting
black apps/ tests/
isort apps/ tests/
pylint apps/
```

## TDD Obligatorio

1. RED: Escribir test que falla
2. GREEN: Código mínimo para pasar
3. REFACTOR: Mejorar manteniendo tests verdes

## Seguridad

- Siempre filtrar por `tenant_id` en get_queryset()
- Usar UUIDs como primary key
- Nunca confiar en datos del cliente para precios/totales
- Variables de entorno para SECRET_KEY y DB
