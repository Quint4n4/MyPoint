# myPoint Backend

API Django REST Framework para myPoint.

## Requisitos
- Python 3.11+
- PostgreSQL 14+

## Configuración

```bash
cd backend
python -m venv venv
venv\Scripts\activate   # Windows
pip install -r requirements.txt
```

Variables de entorno (crear `.env` en backend/):
- `DJANGO_SECRET_KEY` - Obligatorio en producción
- `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_HOST`, `DB_PORT` - Conexión a PostgreSQL (obligatorio)

## Ejecutar

Crear la base de datos `mypoint` en PostgreSQL (o el nombre que pongas en `DB_NAME`), luego:

```bash
python manage.py migrate
python manage.py runserver
```

## Tests
```bash
pytest
pytest --cov=apps --cov-report=html
```

## Claude Code
El backend está configurado para Claude Code con skills en `../.skills/` y `.claude/skills/`.
