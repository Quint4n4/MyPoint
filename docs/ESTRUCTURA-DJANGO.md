# Estructura del backend Django - myPoint

Explicación de cada carpeta y archivo, y cómo se compara con la estructura “tradicional” de Django.

---

## Comparación rápida: esta estructura vs la típica

| Aspecto | Estructura típica (`django-admin startproject`) | Estructura myPoint |
|--------|--------------------------------------------------|--------------------|
| **Nombre del proyecto** | Una carpeta con el nombre del proyecto (ej. `mi_proyecto/`) que contiene todo | El “proyecto” es solo la **configuración**: carpeta `config/` |
| **Settings** | Un solo `settings.py` (o `settings/` con `base.py`, `dev.py` a mano) | `config/settings/` con **base**, **development**, **production** desde el inicio |
| **Apps** | Apps al mismo nivel que el proyecto: `mi_proyecto/`, `polls/`, `users/` | Todas las apps dentro de **`apps/`** para agrupar mejor |
| **Tests** | Cada app con su `tests.py` o `tests/` dentro de la app | Carpeta **`tests/`** global en la raíz del backend (pytest, factories, integración) |

En resumen: aquí el “proyecto” es solo **config** (URLs, settings, WSGI/ASGI). La **lógica de negocio** vive en **apps/** y los **tests** en **tests/**.

---

## Árbol y para qué sirve cada cosa

```
backend/
├── manage.py              # Punto de entrada de Django (comandos)
├── requirements.txt       # Dependencias Python
├── pytest.ini             # Configuración de pytest
├── .claude-code.json      # Config para Claude Code (skills, etc.)
├── .claude/               # Skills específicos del backend
│
├── config/                # ⭐ "El proyecto" = solo configuración
│   ├── __init__.py
│   ├── urls.py            # URLs raíz del sitio
│   ├── wsgi.py            # Entrada para servidores WSGI (gunicorn, etc.)
│   ├── asgi.py            # Entrada para ASGI (async / canales)
│   └── settings/          # Settings por entorno
│       ├── __init__.py
│       ├── base.py        # Común a todos los entornos
│       ├── development.py # Solo desarrollo (DEBUG, SQLite opcional, etc.)
│       └── production.py  # Solo producción (seguridad, HTTPS, etc.)
│
├── apps/                  # ⭐ Todas las aplicaciones Django aquí
│   └── __init__.py
│   # Ejemplo cuando crees apps:
│   #   auth/      → usuarios, login, JWT
│   #   products/  → productos, categorías
│   #   sales/     → ventas, POS
│
└── tests/                 # ⭐ Tests globales (pytest, integración, factories)
    ├── __init__.py
    ├── conftest.py        # Fixtures compartidos (api_client, etc.)
    └── ...                # test_*.py, integration/, factories/
```

---

## Archivos y carpetas en detalle

### En la raíz del backend

| Archivo / carpeta | Para qué sirve |
|-------------------|----------------|
| **`manage.py`** | Script que usa Django para todo: `runserver`, `migrate`, `makemigrations`, `createsuperuser`, `shell`, etc. No se modifica casi nunca. |
| **`requirements.txt`** | Lista de paquetes Python del proyecto. Se usa con `pip install -r requirements.txt`. |
| **`pytest.ini`** | Configuración de **pytest**: módulo de settings, dónde están los tests, opciones por defecto. |
| **`.claude-code.json`** | Configuración para Claude Code: rutas a skills, contexto, tests, linting. No es parte de Django. |
| **`.claude/`** | Skills en Markdown que Claude Code usa al trabajar en este backend. Tampoco es Django. |

---

### Carpeta `config/` (el “proyecto” Django)

Es el **proyecto** en el sentido de Django: solo configuración y puntos de entrada. No suele contener modelos ni vistas de negocio.

| Archivo | Para qué sirve |
|---------|----------------|
| **`config/__init__.py`** | Hace que `config` sea un paquete Python. Puede estar vacío. |
| **`config/urls.py`** | **URL raíz**: define las rutas de todo el sitio. Aquí se incluyen las URLs del admin y, más adelante, las de cada app (ej. `path('api/', include('apps.auth.urls'))`). |
| **`config/wsgi.py`** | Punto de entrada **WSGI** para servidores como Gunicorn. El servidor ejecuta esta aplicación. |
| **`config/asgi.py`** | Punto de entrada **ASGI** para servidores async (Daphne, etc.) y para cosas como WebSockets/Channels. |

---

### Carpeta `config/settings/`

Cada archivo de settings define **variables de configuración** (base de datos, apps instaladas, seguridad, etc.). Django usa **una** de ellas según `DJANGO_SETTINGS_MODULE`.

| Archivo | Para qué sirve |
|---------|----------------|
| **`base.py`** | Configuración **común** a todos los entornos: `INSTALLED_APPS`, `MIDDLEWARE`, `ROOT_URLCONF`, `DATABASES` (por defecto PostgreSQL), `REST_FRAMEWORK`, JWT, CORS, etc. No tiene secretos de producción. |
| **`development.py`** | **Solo desarrollo**: importa `base` y sobrescribe lo necesario: `DEBUG = True`, CORS más permisivo, etc. Siempre usa PostgreSQL. |
| **`production.py`** | **Solo producción**: importa `base` y pone `DEBUG = False`, `SECRET_KEY` obligatorio por entorno, cabeceras de seguridad, HTTPS, etc. |

En desarrollo sueles tener `DJANGO_SETTINGS_MODULE=config.settings.development` (o lo pone `manage.py`/el IDE). En producción se usa `config.settings.production`.

---

### Carpeta `apps/`

Aquí viven **todas las aplicaciones Django** del proyecto. Cada app es un módulo con modelos, vistas, serializers, URLs propias, etc.

- **Por qué una carpeta `apps/`:**  
  En la estructura típica las apps quedan al mismo nivel que el proyecto (`proyecto/`, `polls/`, `users/`). Aquí se agrupan bajo `apps/` para:
  - Dejar claro que “el proyecto” es `config` y “la lógica” está en `apps/`.
  - Tener un solo lugar donde buscar todas las apps.
  - Poder usar nombres como `apps.auth`, `apps.products` en `INSTALLED_APPS` y en imports.

**Cuando crees una app:**

```bash
python manage.py startapp auth
```

Luego la mueves a `apps/` y en `config/settings/base.py` la registras como:

```python
INSTALLED_APPS = [
    ...
    'apps.auth',
    'apps.products',
    # ...
]
```

Dentro de cada app (ej. `apps/auth/`) tendrás cosas como:

- `models.py` – modelos de esa app
- `views.py` o `views/` – vistas (o ViewSets si usas DRF)
- `serializers.py` – serializers DRF
- `urls.py` – rutas de esa app (luego se incluyen en `config/urls.py`)
- `admin.py` – registro en el admin de Django
- `apps.py` – configuración de la app (nombre, etc.)

---

### Carpeta `tests/`

Tests **globales** del backend: unitarios, integración, fixtures compartidos. No van dentro de cada app.

| Archivo | Para qué sirve |
|---------|----------------|
| **`tests/__init__.py`** | Hace que `tests` sea un paquete. |
| **`tests/conftest.py`** | Fixtures de **pytest** compartidos (por ejemplo `api_client` de DRF). Cualquier `test_*.py` puede usarlos. |

Aquí irán archivos como `test_products.py`, `test_auth.py`, o subcarpetas `integration/`, `factories.py`, etc., según cómo organices los tests con pytest.

---

## Flujo de una petición (resumido)

1. El servidor (runserver, Gunicorn, etc.) usa **`config/wsgi.py`** (o `asgi.py`).
2. Django carga la configuración desde **`config.settings.development`** (o `production`), que a su vez usa **`config/settings/base.py`**.
3. La URL se resuelve en **`config/urls.py`** (y desde ahí con `include()` a `apps.auth.urls`, etc.).
4. La vista que toque vive en alguna app dentro de **`apps/`** (modelos, serializers, lógica).
5. Los tests que validan todo eso viven en **`tests/`** y usan fixtures de **`tests/conftest.py`**.

---

## Resumen en una frase por carpeta

| Carpeta / archivo | En una frase |
|-------------------|---------------|
| **`config/`** | Configuración del proyecto: URLs raíz, WSGI/ASGI y settings por entorno. |
| **`config/settings/`** | Variables de entorno (base, desarrollo, producción). |
| **`apps/`** | Todas las aplicaciones Django (auth, products, sales, …). |
| **`tests/`** | Tests globales y fixtures compartidos (pytest). |
| **`manage.py`** | Comando para ejecutar cualquier utilidad de Django. |

Si antes tenías un solo `settings.py` y las apps sueltas al lado del proyecto, la diferencia principal es: **proyecto = `config`**, **lógica = `apps/`**, **tests = `tests/`** y **settings partidos en base / development / production**.
