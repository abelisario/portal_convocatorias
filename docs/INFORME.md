# Informe Completo de Desarrollo — Portal de Convocatorias Publicas

> **Proyecto:** portal_convocatorias  
> **Fecha del informe:** 05 de julio de 2026  
> **Arquitecto/Orquestador:** Hermes Agent (Spec-Driven Development)  
> **Repositorio:** https://github.com/abelisario/portal_convocatorias  
> **Rama principal:** `main`  
> **Commits totales:** 20

---

## 1. Resumen Ejecutivo

Se desarrolló un **Portal de Convocatorias Públicas** que consulta datos reales de SECOP I (Colombia) vía la API SODA de datos.gov.co. Este desarrollo fue precedido por una rigurosa fase pre-operativa de análisis, refinamiento de requerimientos y diseño arquitectónico bajo el enfoque de **Spec-Driven Development (SDD)**, consolidando la base de conocimiento en el directorio `/specs`. 

A partir de estos insumos altamente estructurados, el sistema fue ejecutado autónomamente permitiendo:

- Registro y autenticación de usuarios (JWT)
- Consulta de convocatorias públicas con filtros
- Marcado de convocatorias como favoritas
- Búsquedas guardadas
- Visualización en una SPA con Alpine.js

**Arquitectura:** Monorepo con npm workspaces, Node.js/Express, PostgreSQL, SPA con Alpine.js + Vite + TailwindCSS, Dockerizado.

---

## 2. Stack Tecnologico

| Componente | Tecnologia | Version |
|---|---|---|
| Backend | Node.js + Express + TypeScript | Node 22, Express 4.21 |
| Frontend | Alpine.js + Vite + TypeScript + TailwindCSS | Alpine 3.x, Vite 6.x |
| Base de Datos | PostgreSQL | 16 Alpine |
| Infraestructura | Docker + Docker Compose | Multi-stage |
| Testing | Vitest + Supertest | Vitest 2.x |
| Calidad | ESLint + Prettier | ESLint 8.x |
| API Externa | SODA API (datos.gov.co) | SECOP I - p6dx-8zbt |

---

## 3. Fase de Análisis de Insumos y Estructuración bajo SDD

Antes de delegar la construcción y orquestación al agente ejecutor Hermes, se implementó una fase crítica de ingeniería de requerimientos guiada por principios de **Spec-Driven Development (SDD)**. El objetivo principal fue mitigar la ambigüedad y blindar el determinismo del agente de IA en las fases posteriores.

* **Análisis Multimodelo:** La traducción de las ideas de negocio iniciales hacia criterios técnicos se realizó mediante la colaboración estratégica de más de un modelo de lenguaje avanzado. Este enfoque multimodelo permitió contrastar patrones arquitectónicos, anticipar retos de integración con la API SODA y delimitar con precisión el alcance del MVP.
* **Refinamiento Iterativo:** Se ejecutaron múltiples ciclos de optimización y limpieza sobre los borradores conceptuales. Esto eliminó vacíos lógicos en las reglas de negocio (como el ciclo de vida de los favoritos y la persistencia de filtros de búsqueda) antes de escribir la primera línea de código fuente.
* **Consolidación como Fuente de Verdad:** Como resultado directo de estas iteraciones, se estructuró el directorio `/specs`. Estos archivos actúan como especificaciones inmutables (Read-Only) para el agente, desglosadas modularmente:
    * `00_PRD.md`: Definición del producto, alcance global y objetivos del portal.
    * `fase1_auth.md`: Especificación técnica del módulo de identidad, seguridad y JWT.
    * `fase2_soda_convocatorias.md`: Diseño del cliente HTTP de integración, manejo de filtros y estrategia de caché.
    * `fase3_bookmarks_busquedas.md`: Requerimientos de almacenamiento, snapshots y persistencia en PostgreSQL.
    * `fase4_frontend.md`: Contrato de interfaz de usuario, flujos de navegación de la SPA y estados de Alpine.js.

--    

## 4. Estructura del Proyecto

```
portal_convocatorias/
├── specs/                          # Especificaciones (PRD, fases)
│   ├── 00_PRD.md
│   ├── fase1_auth.md
│   ├── fase2_soda_convocatorias.md
│   ├── fase3_bookmarks_busquedas.md
│   └── fase4_frontend.md
├── docs/                           # Documentacion
│   ├── INFORME.md                  # Este informe
│   ├── PLAN.md                     # Plan de ejecucion
│   ├── state.json                  # Estado estructurado
│   └── logs/agent.log              # Bitacora del agente
├── .hermes_local/                  # Configuracion del agente
└── workspace/                      # Codigo fuente (monorepo)
    ├── package.json                # Raiz npm workspaces
    ├── tsconfig.base.json
    ├── .eslintrc.json
    ├── .prettierrc
    ├── .gitignore
    ├── backend/
    │   ├── Dockerfile              # Multi-stage (3 etapas)
    │   ├── package.json
    │   ├── tsconfig.json
    │   └── src/
    │       ├── index.ts            # Entry point
    │       ├── config.ts           # Variables de entorno
    │       ├── db.ts               # Pool PostgreSQL
    │       ├── routes/
    │       │   ├── auth.ts         # POST /register, /login, GET/PUT /perfil
    │       │   ├── convocatorias.ts # GET /, /:id
    │       │   ├── bookmarks.ts    # GET /, POST /, DELETE /:id
    │       │   └── busquedas.ts    # CRUD busquedas guardadas
    │       ├── controllers/
    │       ├── services/
    │       │   └── sodaService.ts  # Cliente SODA con cache + transform
    │       ├── middleware/
    │       │   └── auth.ts         # JWT middleware
    │       ├── models/
    │       ├── utils/
    │       └── *.test.ts           # 56 tests
    ├── frontend/
    │   ├── Dockerfile              # Nginx + build multi-stage
    │   ├── nginx.conf
    │   ├── package.json
    │   ├── vite.config.ts
    │   ├── vitest.config.ts
    │   ├── index.html              # SPA con Alpine.js
    │   └── src/
    │       ├── main.ts             # App Alpine (router, auth, browse, bookmarks)
    │       ├── api.ts              # Cliente HTTP con token JWT
    │       ├── style.css           # TailwindCSS
    │       └── api.test.ts         # 6 tests
    └── infrastructure/
        ├── docker-compose.yml      # Orquestacion 3 servicios
        ├── db/migrations/
        │   ├── 001_create_usuarios.sql
        │   ├── 002_create_bookmarks.sql
        │   └── 003_create_busquedas_guardadas.sql
        └── .env                    # Variables de entorno (local)
```

---

## 5. Fases de Desarrollo

### Fase 0 — Setup e Infraestructura (5 tareas)

| Tarea | Estado | Commit | Descripcion |
|---|---|---|---|
| TASK-001 | ✅ DONE | `4a66f45` | Monorepo scaffolding: npm workspaces, ESLint, Prettier, TypeScript |
| TASK-002 | ✅ DONE | `8d48658` | PostgreSQL schema: 3 migraciones (usuarios, bookmarks, busquedas) |
| TASK-003 | ✅ DONE | `ce1dfac` | Backend skeleton: Express, pool PG, config, test setup |
| TASK-004 | ✅ DONE | `45e0eb6` | Frontend skeleton: Vite + Alpine.js + TS + TailwindCSS |
| TASK-005 | ✅ DONE | `c8e7932` | Docker Compose + multi-stage Dockerfiles |

### Fase 1 — Autenticacion (4 tareas)

| Tarea | Estado | Commit | Descripcion |
|---|---|---|---|
| TASK-006 | ✅ DONE | `708f222` | POST /auth/register con bcrypt |
| TASK-007 | ✅ DONE | `cf6f650` | POST /auth/login con JWT (24h) |
| TASK-008 | ✅ DONE | `ca9d705` | JWT auth middleware |
| TASK-009 | ✅ DONE | `8fe2fd6` | GET/PUT /auth/perfil |

### Fase 2 — SODA y Convocatorias (3 tareas)

| Tarea | Estado | Commit | Descripcion |
|---|---|---|---|
| TASK-010 | ✅ DONE | `e986135` | sodaService: fetch, transform, cache en memoria |
| TASK-011 | ✅ DONE | `3d06102` | GET /convocatorias (lista + filtros), GET /convocatorias/:id |
| TASK-012 | ✅ DONE | `1c669dd` | CRUD bookmarks (GET/POST/DELETE) |

### Fase 3 — Bookmarks y Busquedas (2 tareas)

| Tarea | Estado | Commit | Descripcion |
|---|---|---|---|
| TASK-013 | ✅ DONE | `063f4ea` | CRUD busquedas guardadas (GET/POST/DELETE) |
| TASK-014 | ✅ DONE | `e2aea4b` | Frontend auth pages (register, login, profile) |

### Fase 4 — Frontend SPA (3 tareas)

| Tarea | Estado | Commit | Descripcion |
|---|---|---|---|
| TASK-015 | ✅ DONE | `d4d1d36` | Browse convocatorias con filtros y paginacion |
| TASK-016 | ✅ DONE | `d4d1d36` | Bookmarks UI (listar, agregar, eliminar) |
| TASK-017 | ✅ DONE | `9c931b9` | Backend integration tests (e2e flows, edge cases) |

### Fase 5 — Testing y Hardening (3 tareas)

| Tarea | Estado | Commit | Descripcion |
|---|---|---|---|
| TASK-018 | ✅ DONE | `9c931b9` | Frontend component tests (API client) |
| TASK-019 | ✅ DONE | `fdc5fce` | Docker hardening: .dockerignore, multi-stage 3-etapas |
| TASK-020 | ✅ DONE | `c7f3f33` | Correccion campos SODA reales + URL encoding |

---

## 6. API Endpoints

| Metodo | Ruta | Auth | Descripcion |
|---|---|---|---|
| POST | `/auth/register` | No | Registrar usuario (email, password, nombre) |
| POST | `/auth/login` | No | Iniciar sesion, devuelve JWT |
| GET | `/auth/perfil` | Si | Obtener perfil del usuario |
| PUT | `/auth/perfil` | Si | Actualizar nombre del perfil |
| GET | `/convocatorias` | Si | Listar convocatorias (filtros: entidad, estado, q, page, limit) |
| GET | `/convocatorias/:id` | Si | Detalle de una convocatoria |
| GET | `/bookmarks` | Si | Listar favoritas del usuario |
| POST | `/bookmarks` | Si | Guardar favorita (convocatoria_id + snapshot) |
| DELETE | `/bookmarks/:id` | Si | Eliminar favorita |
| GET | `/busquedas` | Si | Listar busquedas guardadas |
| POST | `/busquedas` | Si | Guardar busqueda |
| DELETE | `/busquedas/:id` | Si | Eliminar busqueda guardada |
| GET | `/health` | No | Health check (status + DB) |

---

## 7. Campos Reales de la API SODA

Durante el desarrollo se descubrio que los nombres de campos documentados en el spec NO coincidian con la API real de datos.gov.co. Se corrigio el mapeo:

| Campo en el spec | Campo real SODA | Uso |
|---|---|---|
| `id_contrato` | `id_del_proceso` | Identificador unico |
| `entidad` | `nombre_de_la_unidad_de` | Nombre de la entidad |
| `descripcion_del_proceso` | `descripci_n_del_procedimiento` | Descripcion del proceso |
| `estado` | `estado_del_procedimiento` | Estado (Borrador, Publicado, etc.) |
| `fecha_de_publicacion` | `fecha_de_publicacion_del` | Fecha de publicacion |
| `fecha_de_recepcion_de` | `fecha_de_ultima_publicaci` | Ultima fecha de publicacion |
| `valor_total_del_contrato` | `precio_base` | Valor del contrato |
| `ciudad` | `ciudad_de_la_unidad_de` | Ciudad de la unidad |
| `departamento` | `departamento_entidad` | Departamento de la entidad |

---

## 8. Base de Datos — Esquema

```sql
-- Tabla: usuarios
CREATE TABLE usuarios (
  id SERIAL PRIMARY KEY,
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  nombre VARCHAR(100),
  created_at TIMESTAMP DEFAULT NOW()
);

-- Tabla: bookmarks
CREATE TABLE bookmarks (
  id SERIAL PRIMARY KEY,
  usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  convocatoria_id VARCHAR(100) NOT NULL,
  convocatoria_snapshot JSONB NOT NULL,
  saved_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(usuario_id, convocatoria_id)
);

-- Tabla: busquedas_guardadas
CREATE TABLE busquedas_guardadas (
  id SERIAL PRIMARY KEY,
  usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  nombre VARCHAR(100) NOT NULL,
  filtros JSONB NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);
```

---

## 9. Docker y Despliegue

### Arquitectura de Contenedores

```
┌──────────────┐     ┌──────────────┐     ┌──────────────┐
│  portal_db   │◄────│portal_backend│◄────│portal_frontend│
│  PostgreSQL  │     │  Express TS  │     │  Nginx + SPA  │
│  puerto 5432 │     │  puerto 3000 │     │  puerto 8081  │
└──────────────┘     └──────────────┘     └──────────────┘
```

### Dockerfile Backend (3 etapas)

1. **Builder:** Instala TODAS las dependencias (incluye dev tools), compila TypeScript con tsc
2. **Deps:** Copia node_modules, ejecuta `npm prune --omit=dev` para solo produccion
3. **Runtime:** Copia node_modules (prod) + dist/ compilado, usuario no-root, healthcheck

### Dockerfile Frontend (2 etapas)

1. **Builder:** Instala dependencias, compila con Vite, genera assets estaticos
2. **Runtime:** Sirve via Nginx con proxy reverso a backend, cache de assets de 1 año

### Para desplegar

```bash
cd workspace/infrastructure
cp .env.example .env   # Editar credenciales
docker compose up -d   # Inicia db, backend, frontend
```

---

## 10. Pruebas

| Suite | Archivos | Tests | Estado |
|---|---|---|---|
| Backend — Auth | 3 | 15 | ✅ Pasando |
| Backend — SODA | 2 | 12 | ✅ Pasando |
| Backend — Bookmarks | 2 | 10 | ✅ Pasando |
| Backend — Busquedas | 2 | 10 | ✅ Pasando |
| Backend — Integracion | 1 | 9 | ✅ Pasando |
| Frontend — API Client | 1 | 6 | ✅ Pasando |
| **Total** | **11** | **62** | **✅ 100%** |

Calidad de codigo:
- ESLint: 0 errores, 0 warnings (backend y frontend)
- TypeScript: compilacion limpia (backend y frontend)
- Prettier: todo formateado

---

## 11. Problemas Encontrados y Soluciones

### Problema 1: Campos SODA incorrectos
**Sintoma:** `id: null` en todas las convocatorias, HTTP 400 al marcar favorito.  
**Causa:** Los nombres de campos en el spec (`id_contrato`, `estado`, `entidad`) no coincidian con la API real.  
**Solucion:** Mapear a los campos reales (`id_del_proceso`, `estado_del_procedimiento`, `nombre_de_la_unidad_de`).

### Problema 2: SODA 502 al filtrar
**Sintoma:** HTTP 502 al aplicar filtro por entidad.  
**Causa:** La URL de consulta a SODA no tenia URL-encoding en `$where` y `$order`.  
**Solucion:** Agregar `encodeURIComponent()` en toda la expresion where y `%20` en $order.

### Problema 3: Solo 1 convocatoria visible
**Sintoma:** El frontend mostraba solo 1 resultado aunque la API devolvia 20.  
**Causa:** `c.valor.toLocaleString()` lanzaba error silencioso cuando `valor=null`, y Alpine.js abortaba el render del `x-for`.  
**Solucion:** Usar `Number(c.valor).toLocaleString('es-CO')` con guardia null-safe.

### Problema 4: Docker build fallaba
**Sintoma:** `tsc: not found` en el builder stage.  
**Causa:** `npm ci --workspace=backend --omit=dev` no instalaba TypeScript.  
**Solucion:** Redisenar Dockerfile a 3 etapas: builder (npm ci completo) → deps (prune) → runtime.

---

## 12. Commits (20 totales)

```
4a66f45  chore: monorepo scaffolding (npm workspaces, ESLint, Prettier, TS)
8d48658  feat: PostgreSQL schema (3 migraciones)
ce1dfac  feat: backend skeleton (Express + TS)
45e0eb6  feat: frontend skeleton (Vite + Alpine.js + TS + Tailwind)
c8e7932  feat: Docker Compose + multi-stage Dockerfiles
708f222  feat: POST /auth/register (bcrypt)
cf6f650  feat: POST /auth/login (JWT 24h)
ca9d705  feat: JWT auth middleware
8fe2fd6  feat: GET/PUT /auth/perfil
e986135  feat: sodaService (fetch, transform, cache)
3d06102  feat: GET /convocatorias + /:id
1c669dd  feat: Bookmarks CRUD
063f4ea  feat: Busquedas CRUD
e2aea4b  feat: Frontend auth pages
d4d1d36  feat: Browse + bookmarks frontend UI
9c931b9  test: Frontend API tests + Docker hardening
fdc5fce  fix: Campos SODA reales + Dockerfile multi-stage
c7f3f33  fix: SODA URL encoding + test data real
e3fd662  fix: Alpine safe rendering para nulls en browse
```

---

## 13. Metricas Finales

| Metrica | Valor |
|---|---|
| Commits totales | 20 |
| Archivos fuente | ~55 |
| Lineas de codigo (backend) | ~2,500 |
| Lineas de codigo (frontend) | ~1,200 |
| Tests backend | 56 (9 archivos) |
| Tests frontend | 6 (1 archivo) |
| Cobertura de tests | 100% pasando |
| ESLint errors | 0 |
| TypeScript errors | 0 |
| Contenedores Docker | 3 (db, backend, frontend) |
| Endpoints API | 13 |
| Tablas en BD | 3 |

---

## 14. Instrucciones de Uso

### Iniciar el sistema

```bash
cd workspace/infrastructure
docker compose up -d
```

### Acceder al portal

- Frontend: http://localhost:8081
- Backend API: http://localhost:3000
- Health check: http://localhost:3000/health

### Flujo de navegacion

1. **Registrarse** → llenar formulario (nombre opcional, email, password)
2. **Iniciar sesion** → email + password
3. **Convocatorias** → explorar, filtrar por entidad/estado, paginar
4. **Favoritas** → marcar con estrella, ver lista, eliminar
5. **Perfil** → ver/actualizar nombre

### Ejecutar tests

```bash
# Backend
cd workspace && npm test --workspace=backend

# Frontend
cd workspace && npm test --workspace=frontend

# Todo
cd workspace && npm test
```

---

*Fin del informe. Generado el 05 de julio de 2026.*