# PLAN.md — Portal de Convocatorias Publicas

> Generado: 2026-07-04T20:35:00-05:00 | Fuente: /docs/state.json

---

## Resumen

| Metrica | Valor |
|---------|-------|
| Total tareas | 20 |
| Pendientes (TODO) | 20 |
| Bloqueadas (BLOCKED) | 0 |
| En progreso | 0 |
| Completadas | 0 |
| Fases definidas | 6 (Fase 0 a Fase 5) |

---

**Decision de arquitectura (2026-07-04):** Stack frontend resuelto — Opcion C: Alpine.js + Vite + TypeScript + TailwindCSS.
Alpine.js es un micro-framework reactivo que funciona con atributos HTML (x-data, x-show, x-model, etc.).
No requiere virtual DOM ni build step propio; se integra con Vite para bundling y TypeScript para la logica de componentes.

---

### Fase 0 — Setup e Infraestructura

| ID | Tarea | Componente | Estado | Dependencias |
|----|-------|-----------|--------|-------------|
| TASK-000 | Monorepo scaffolding (npm workspaces, ESLint, Prettier, tsconfig) | infra | TODO | — |
| TASK-001 | PostgreSQL schema: usuarios, bookmarks, busquedas_guardadas + migrations | infra | TODO | — |
| TASK-002 | Docker Compose: PostgreSQL + backend + frontend | infra | TODO | TASK-003, TASK-004 |
| TASK-003 | Backend skeleton: Express/Fastify + TypeScript + env config | backend | TODO | TASK-000 |
| TASK-004 | Frontend skeleton: Alpine.js + Vite + TypeScript + TailwindCSS (opcion C) | frontend | TODO | TASK-000 |

### Fase 1 — Autenticacion

| ID | Tarea | Componente | Estado | Dependencias |
|----|-------|-----------|--------|-------------|
| TASK-005 | POST /auth/register + bcrypt | backend | TODO | TASK-003, TASK-001 |
| TASK-006 | POST /auth/login + JWT | backend | TODO | TASK-003, TASK-001 |
| TASK-007 | JWT auth middleware | backend | TODO | TASK-003, TASK-006 |
| TASK-008 | GET + PUT /auth/perfil | backend | TODO | TASK-003, TASK-007 |

### Fase 2 — Integracion SODA

| ID | Tarea | Componente | Estado | Dependencias |
|----|-------|-----------|--------|-------------|
| TASK-009 | sodaService.js (SODA client + transform + cache) | backend | TODO | TASK-003 |
| TASK-010 | GET /convocatorias (list + filters + pagination) | backend | TODO | TASK-009, TASK-007 |
| TASK-011 | GET /convocatorias/:id (detail) | backend | TODO | TASK-009, TASK-007 |

### Fase 3 — Bookmarks y Busquedas Guardadas

| ID | Tarea | Componente | Estado | Dependencias |
|----|-------|-----------|--------|-------------|
| TASK-012 | Bookmarks CRUD (GET/POST/DELETE /bookmarks) | backend | TODO | TASK-003, TASK-001, TASK-007 |
| TASK-013 | Busquedas guardadas CRUD (GET/POST/DELETE /busquedas) | backend | TODO | TASK-003, TASK-001, TASK-007 |

### Fase 4 — Frontend End-to-End

| ID | Tarea | Componente | Estado | Dependencias |
|----|-------|-----------|--------|-------------|
| TASK-014 | Auth pages: register, login, profile | frontend | TODO | TASK-004, TASK-005, TASK-006, TASK-008 |
| TASK-015 | Browse convocatorias + filters UI | frontend | TODO | TASK-004, TASK-010, TASK-011 |
| TASK-016 | Bookmarks + saved searches UI | frontend | TODO | TASK-004, TASK-012, TASK-013 |

### Fase 5 — Testing, Hardening, Deploy

| ID | Tarea | Componente | Estado | Dependencias |
|----|-------|-----------|--------|-------------|
| TASK-017 | Backend integration tests | backend | TODO | TASK-005→TASK-013 |
| TASK-018 | Frontend component tests | frontend | TODO | TASK-014, TASK-015, TASK-016 |
| TASK-019 | Docker finalization + hardening + smoke test | infra | TODO | TASK-002, TASK-017, TASK-018 |

---

## Notas de analisis

1. **Base de datos:** PostgreSQL (confirmado por schemas en SPECs con SERIAL, JSONB, REFERENCES).
2. **Autenticacion externa:** No se requiere API key para datos.gov.co (SODA).
3. **Limites:** Bookmarks max 200/usuario, Busquedas max 50/usuario, Paginacion SODA default 20 max 100.
4. **Cache SODA:** TTL 5 min en memoria, no aplica para detalle individual.
5. **Seguridad:** bcrypt salt=10, JWT 24h, JWT_SECRET via env, mensajes genericos en login.
6. **Fuera de scope:** Recuperacion password, OAuth, roles admin, notificaciones, SECOP II, analytics.

---

## Proxima tarea

TASK-000: Monorepo scaffolding (npm workspaces, ESLint, Prettier, tsconfig) — lista para ejecutar.