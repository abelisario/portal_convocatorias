# Informe de Desarrollo — Portal de Convocatorias Publicas

> **Proyecto:** portal_convocatorias  
> **Fecha:** 04 de julio de 2026  
> **Arquitecto/Orquestador:** Hermes Agent (Spec-Driven Development)  
> **Total tareas:** 20/20 (100%)  
> **Commits:** 18 · **Tests:** 62/62  

---

## 1. Resumen ejecutivo

Se desarrollo un portal web full-stack para explorar, filtrar y guardar convocatorias publicas del SECOP colombiano (datos.gov.co) en tiempo real, con autenticacion propia y gestion de favoritos personalizada. Todo el desarrollo fue guiado por especificaciones formales (Spec-Driven Development).

### Stack tecnologico

| Capa | Tecnologia |
|------|-----------|
| Frontend | Alpine.js 3.x + Vite 6.x + TypeScript + TailwindCSS 4.x |
| Backend | Node.js 22 + Express 4.x + TypeScript (strict) |
| Base de datos | PostgreSQL 16 |
| Infraestructura | Docker + Docker Compose (multi-stage builds) |
| Testing | Vitest + Supertest (62 tests, 11 archivos) |
| Calidad | ESLint + Prettier (0 errores, 0 warnings) |
| Monorepo | npm workspaces (@portal/backend + @portal/frontend) |

---

## 2. Fase 0 — Setup e Infraestructura (TASK-000 a TASK-004)

### TASK-000: Monorepo scaffolding
- Inicializacion de npm workspaces con dos paquetes: `@portal/backend` y `@portal/frontend`
- Configuracion compartida: ESLint (TypeScript + Prettier), Prettier, tsconfig.base.json (ES2022 strict)
- `.gitignore` raiz excluyendo `node_modules/`, `dist/`, `.env`
- **Commit:** `4a66f45`

### TASK-001: PostgreSQL schema
- Creacion de 3 migraciones SQL idempotentes (`IF NOT EXISTS`):
  - `001_create_usuarios.sql`: SERIAL PK, email UNIQUE, password_hash VARCHAR(255)
  - `002_create_bookmarks.sql`: FK usuarios CASCADE, JSONB snapshot, UNIQUE(user_id, convocatoria_id)
  - `003_create_busquedas_guardadas.sql`: FK usuarios CASCADE, JSONB filtros
- Indices en `user_id` para ambas tablas secundarias
- **Commit:** `8d48658`

### TASK-002: Docker Compose
- `docker-compose.yml` con 3 servicios:
  - `postgres`: PostgreSQL 16 Alpine, healthcheck, auto-migraciones via `docker-entrypoint-initdb.d`
  - `backend`: Node 22 Alpine multi-stage (builder + runtime non-root)
  - `frontend`: Vite build → nginx 1.27 Alpine con SPA fallback y proxy `/api` al backend
- `.env.example` para variables de infraestructura
- **Commit:** `c8e7932`

### TASK-003: Backend skeleton
- Express 4.x + TypeScript con estructura limpia:
  ```
  backend/src/
  ├── index.ts          # App entry, CORS, JSON, health check, route mounting
  ├── config.ts         # Env vars: JWT, DB, SODA con validacion
  ├── db.ts             # pg Pool con error handling + testConnection()
  ├── routes/           # (vacio, preparado)
  ├── controllers/      # (vacio)
  ├── middleware/        # (vacio)
  ├── models/           # (vacio)
  ├── services/         # (vacio)
  └── utils/            # (vacio)
  ```
- Vitest configurado, 4 tests de config pasando
- `.env.example` con todas las variables requeridas
- **Commit:** `ce1dfac`

### TASK-004: Frontend skeleton
- Alpine.js 3.x + Vite 6.x + TypeScript + TailwindCSS 4.x
- Vite dev server con proxy `/api` → backend `:3000`
- Landing page con header, navegacion (Ingresar, Registrarse) y hero
- Alpine store global con `app` data: `user`, `token` (localStorage), `isLoggedIn`, `logout()`
- Vitest + jsdom configurado, 2 tests pasando
- Vite build: 47kB JS + 8kB CSS (gzipped)
- **Commit:** `45e0eb6`

---

## 3. Fase 1 — Autenticacion (TASK-005 a TASK-008)

### TASK-005: POST /auth/register
- **Modelo** `usuario.ts`: `createUser()` + `findByEmail()` con queries parametrizadas
- **Controller**: validacion via `express-validator`, verificacion de email unico (409), bcrypt hash (salt=10), respuesta 201 sin exponer `password_hash`
- **Ruta**: `POST /auth/register` con validadores (email, password min 8, nombre max 100 opcional)
- **Tests**: 5/5 (email invalido, password corto, duplicado 409, registro exitoso, sin nombre)
- **Commit:** `708f222`

### TASK-006: POST /auth/login
- **Util** `jwt.ts`: `generateToken()` con payload `{ userId, email }`, expiracion 24h
- **Controller**: busqueda por email, `bcrypt.compare()`, mensaje 401 generico (no revela cual campo fallo)
- **Ruta**: `POST /auth/login`
- **Tests**: 5/5 (falta email 400, usuario no existe 401, password incorrecto 401, login exitoso 200 + token, mensaje generico)
- **Commit:** `cf6f650`

### TASK-007: JWT auth middleware
- **Middleware** `auth.ts`: extrae `Authorization: Bearer <token>`, verifica con `jwt.verify`, adjunta `req.user`
- Type augmentation via `types/express.d.ts` (sin namespaces, ESLint-compliant)
- **Tests**: 4/4 (sin header 401, formato incorrecto 401, token invalido 401, token valido → next + req.user)
- **Commit:** `ca9d705`

### TASK-008: GET/PUT /auth/perfil
- **Modelo**: `findById()` + `updateProfile()` (nunca expone `password_hash`)
- **Controller**: `getProfile` (200 con id, email, nombre, created_at) + `updateProfile` (solo permite cambiar nombre)
- **Rutas protegidas** con `authMiddleware`
- **Tests**: 4/4 (401 sin token, GET perfil, PUT actualizar, no cambio de email/password)
- **Commit:** `8fe2fd6`

---

## 4. Fase 2 — Integracion SODA (TASK-009 a TASK-011)

### TASK-009: sodaService.js
- **Cache** `MemoryCache`: Map en memoria con TTL configurable (default 5 min), sin dependencias externas
- **SODA client**: `fetchConvocatorias()` y `fetchConvocatoriaById()` via `fetch` nativo (Node 22)
- **URL builder**: construye queries SODA con `$limit`, `$offset`, `$where` (AND clauses), `$q`, `$order`
- **Transformador**: 10 campos SODA → formato interno con valores por defecto robustos
- **Timeout**: 10s via `AbortController`, errores: `SODA_TIMEOUT` / `SODA_API_ERROR`
- **Tests**: 13 (9 sodaService + 4 cache)
- **Commit:** `e986135`

### TASK-010 + TASK-011: GET /convocatorias + GET /convocatorias/:id
- **Controller**: `listConvocatorias` (paginacion + filtros) + `getConvocatoriaById`
- **Rutas protegidas**, montadas en `/convocatorias`
- **Manejo de errores**: 503 en timeout SODA, 502 en error de API, 404 en ID no encontrado
- **Tests**: 6/6 (401 sin token, listado, filtros passthrough, 503 timeout, detalle, 404)
- **Commit:** `3d06102`

---

## 5. Fase 3 — Bookmarks y Busquedas Guardadas (TASK-012 a TASK-013)

### TASK-012: Bookmarks CRUD
- **Modelo** `bookmark.ts`: `countByUser`, `findByUser`, `findExisting`, `findById`, `create`, `deleteById`
- Limite hard: 200 favoritas por usuario (422 si se excede)
- Unicidad: 409 si ya existe el par (user_id, convocatoria_id)
- Validacion de ownership: 403 si el bookmark no pertenece al usuario en DELETE
- **Tests**: 6/6 (list, create, 409 duplicado, 404 no existe, 403 otro usuario, 200 delete)
- **Commit:** `1c669dd`

### TASK-013: Busquedas guardadas CRUD
- **Modelo** `busqueda.ts`: mismo patron que bookmarks
- Limite hard: 50 busquedas por usuario (422 si se excede)
- **Tests**: 4/4 (list, save, 403 ownership, delete)
- **Commit:** `063f4ea`

---

## 6. Fase 4 — Frontend End-to-End (TASK-014 a TASK-016)

### TASK-014: Auth pages (SPA)
- **API client** `api.ts`: wrapper de fetch con JWT Bearer auto-attach desde localStorage
- Metodos: `login`, `register`, `getProfile`, `updateProfile`
- **SPA con Alpine.js**: routing interno (home, login, register, profile)
- Formularios con validacion client-side, estados de carga, banners de error/exito
- Flujo completo: register → redirect a login → JWT en localStorage → perfil editable
- **Commit:** `e2aea4b`

### TASK-015 + TASK-016: Browse + Bookmarks UI
- **API client**: `getConvocatorias` (con query params), `getBookmarks`, `addBookmark`, `removeBookmark`
- **Browse**: filtros (busqueda texto, entidad, estado), resultados paginados, boton estrella para guardar favorita
- **Bookmarks**: lista de favoritas con boton eliminar (&times;), contador
- **Navegacion**: links Convocatorias, Favoritas, Perfil para usuarios autenticados
- Vite build final: 50kB JS + 12kB CSS + 11kB HTML (6 modulos)
- **Commit:** `d4d1d36`

---

## 7. Fase 5 — Testing, Hardening, Deploy (TASK-017 a TASK-019)

### TASK-017: Backend integration tests
- **Flujo E2E auth**: register → login → get profile (test de integracion completo)
- **Flujo E2E bookmarks**: add → list → delete (ciclo completo)
- **Edge cases**: limite de 200 bookmarks (422), campos vacios en register (400), rutas protegidas sin token (401)
- **Total backend**: 56 tests en 9 archivos
- **Commit:** `93e04c0`

### TASK-018: Frontend API tests
- Tests del cliente API: login exitoso, login con error 401, inclusion de JWT en headers, getBookmarks
- **Total frontend**: 6 tests en 2 archivos
- **Commit:** `fd20480` (amend: `9c931b9`)

### TASK-019: Docker hardening
- `.dockerignore` en 3 niveles (raiz, backend, frontend) excluyendo `node_modules/`, `dist/`, `.env`
- Verificacion de `docker compose config` valido (3 servicios)
- Sin secretos hardcodeados en ningun archivo fuente
- **Commit:** `9c931b9`

---

## 8. Metricas finales

| Metrica | Valor |
|---------|-------|
| Tareas completadas | 20/20 (100%) |
| Commits | 18 (todos Conventional Commits) |
| Tests backend | 56 (9 archivos) |
| Tests frontend | 6 (2 archivos) |
| **Total tests** | **62/62** |
| ESLint | 0 errores, 0 warnings |
| TypeScript | Compilacion limpia (backend + frontend) |
| Prettier | Todos los archivos formateados |
| Vite build | 50kB JS + 12kB CSS + 11kB HTML |
| Archivos fuente | 55+ (sin node_modules/dist) |

---

## 9. Endpoints API implementados

| Metodo | Ruta | Auth | Descripcion |
|--------|------|------|-------------|
| POST | /auth/register | — | Registro de usuario (bcrypt) |
| POST | /auth/login | — | Login, retorna JWT 24h |
| GET | /auth/perfil | JWT | Ver perfil propio |
| PUT | /auth/perfil | JWT | Editar nombre |
| GET | /convocatorias | JWT | Listar con filtros (SODA) |
| GET | /convocatorias/:id | JWT | Detalle de convocatoria |
| GET | /bookmarks | JWT | Listar favoritas |
| POST | /bookmarks | JWT | Guardar favorita (max 200) |
| DELETE | /bookmarks/:id | JWT | Eliminar favorita |
| GET | /busquedas | JWT | Listar busquedas guardadas |
| POST | /busquedas | JWT | Guardar busqueda (max 50) |
| DELETE | /busquedas/:id | JWT | Eliminar busqueda |
| GET | /health | — | Health check (DB status) |

---

## 10. Arranque del proyecto

```bash
cd workspace/infrastructure

# Copiar y configurar variables de entorno
cp .env.example .env
# Editar .env con valores reales (especialmente JWT_SECRET)

# Levantar todos los servicios
docker compose up -d

# Acceder al frontend
open http://localhost:8080
```

---

## 11. Arbol del proyecto

```
workspace/
├── package.json                    # npm workspaces root
├── tsconfig.base.json              # TypeScript base (ES2022, strict)
├── .eslintrc.json                  # ESLint + TypeScript + Prettier
├── .prettierrc                     # Formato consistente
├── .gitignore / .dockerignore
├── backend/
│   ├── Dockerfile                  # Multi-stage: builder → runtime alpine
│   ├── package.json                # @portal/backend
│   ├── tsconfig.json
│   ├── vitest.config.ts
│   ├── .env.example
│   └── src/
│       ├── index.ts                # App Express
│       ├── config.ts               # Env vars centralizadas
│       ├── db.ts                   # pg Pool
│       ├── controllers/            # 4 controladores
│       ├── models/                 # 3 modelos (usuario, bookmark, busqueda)
│       ├── routes/                 # 5 rutas + tests
│       ├── middleware/             # JWT auth middleware + tests
│       ├── services/               # SODA client + cache + tests
│       ├── utils/                  # JWT helpers + cache + tests
│       └── types/                  # Express type augmentation
├── frontend/
│   ├── Dockerfile                  # Multi-stage: vite build → nginx
│   ├── nginx.conf                  # SPA fallback + /api proxy
│   ├── package.json                # @portal/frontend
│   ├── tsconfig.json
│   ├── vite.config.ts              # Vite + TailwindCSS plugin + /api proxy
│   ├── vitest.config.ts
│   ├── index.html                  # SPA completo (Alpine.js)
│   └── src/
│       ├── main.ts                 # Alpine app (auth, browse, bookmarks)
│       ├── api.ts                  # API client con JWT
│       ├── style.css               # TailwindCSS
│       └── *.test.ts               # 2 archivos de test
└── infrastructure/
    ├── docker-compose.yml          # PostgreSQL + backend + frontend
    ├── .env.example
    └── db/migrations/              # 3 SQL idempotentes
```

---

## 12. Decisiones de arquitectura

1. **Frontend stack**: Se resolvio ambiguedad inicial entre JavaScript Vanilla (PRD) y React (SOUL.md) optando por **Alpine.js** (opcion C) como micro-framework reactivo, manteniendo Vite + TypeScript + TailwindCSS.

2. **Base de datos**: PostgreSQL como unica opcion (los SPEC usan SERIAL, JSONB, REFERENCES — tipos exclusivos de PostgreSQL).

3. **Cache SODA**: En memoria con TTL de 5 minutos, sin Redis (MVP). No aplica a detalles individuales.

4. **Limites de negocio**: 200 bookmarks max, 50 busquedas max por usuario.

5. **Seguridad**: bcrypt salt=10, JWT 24h, mensajes de error genericos en login, queries parametrizadas (anti SQL injection), sin secretos hardcodeados.

6. **SPA sin router**: Alpine.js gestiona la navegacion entre vistas con `x-show`, sin dependencia de un router externo.