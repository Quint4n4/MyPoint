# BEST PRACTICES SKILL - myPoint

## Django

- **Estructura:** Apps en `backend/apps/`, settings en `config/settings/` (base, development, production).
- **Modelos:** Singular PascalCase (`Product`), UUID como PK, campos `created_at`/`updated_at`/`deleted_at` en modelo base.
- **ViewSets:** Siempre `get_queryset()` filtrando por `tenant_id`; permisos explícitos.
- **Serializers:** `fields` explícito, nunca `__all__`. `read_only_fields` para id y timestamps.
- **Queries:** Usar `select_related()` y `prefetch_related()` para evitar N+1.
- **Secrets:** Solo variables de entorno; nunca hardcodear SECRET_KEY ni contraseñas.

## React / TypeScript (frontend)

- **Componentes:** Funcionales con hooks; props tipadas con interfaces.
- **Naming:** Componentes PascalCase, hooks `use*`, utils camelCase, tipos PascalCase.
- **Estado:** TanStack Query para servidor; Zustand para estado global si hace falta.
- **Estilos:** TailwindCSS. No CSS-in-JS ni estilos inline para lógica de negocio.
- **Formularios:** React Hook Form + Zod para validación.

## URLs / API

- Plural y kebab-case: `/api/products/`, `/api/sale-items/`.
- No PascalCase en URLs.

## Checklist antes de commit

- Backend: pytest pasa, coverage ≥ 80%, black/isort aplicados.
- Frontend: type-check y lint sin errores, tests pasan.
