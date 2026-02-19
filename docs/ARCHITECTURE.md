# Arquitectura - myPoint

## Stack
- **Backend:** Django 5 + Django REST Framework + PostgreSQL
- **Frontend:** React 18 + TypeScript + Vite 5 + TailwindCSS

## Estructura del repositorio

```
myPoint/
├── backend/          # API Django (Claude Code)
├── frontend/         # SPA React (Cursor)
├── .skills/          # Skills compartidos (security, testing, best-practices)
├── docs/             # Documentación
└── .multi-agent-config.json
```

## Flujo de desarrollo
- Backend: TDD con pytest, coverage ≥ 80%, skills en `.claude-code.json`
- Frontend: TypeScript estricto, Vitest, reglas en `.cursorrules`
- Skills en `.skills/` son consultados por ambos entornos
