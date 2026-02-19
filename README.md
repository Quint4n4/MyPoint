# myPoint

Proyecto SaaS (inventario / POS) con backend Django y frontend React.

## Entorno de desarrollo

### Estructura
- **backend/** – Django REST Framework (Python). Configuración para Claude Code.
- **frontend/** – React + TypeScript + Vite. Configuración para Cursor.
- **.skills/** – Skills compartidos: security, testing, best-practices.
- **docs/** – Documentación (ARCHITECTURE.md, etc.).

### Requisitos
- Python 3.11+
- Node.js 18+
- PostgreSQL 14+ (opcional en desarrollo: backend puede usar SQLite)

### Inicio rápido

**Backend**
```bash
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
set USE_SQLITE=1
python manage.py migrate
python manage.py runserver
```

**Frontend**
```bash
cd frontend
npm install
npm run dev
```

Abre http://localhost:5173 para el frontend y http://localhost:8000 para el API.

### Guías
- `guia-entorno-desarrollo.md` – Arquitectura del entorno y uso de Claude Code / Cursor / skills.
- `guia-implementacion-practica.md` – Pasos para configurar y usar el flujo de trabajo.

### Skills
Los skills en `.skills/` (security, testing, best-practices) son usados por:
- **Backend:** paths en `backend/.claude-code.json`
- **Frontend:** referencia en `frontend/.cursorrules`
