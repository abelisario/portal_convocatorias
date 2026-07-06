# Portal de Convocatorias Públicas

Portal web que consulta datos reales de **SECOP I (Colombia)** a través de la API SODA de [datos.gov.co](https://www.datos.gov.co/), permitiendo a los usuarios explorar convocatorias públicas, guardarlas como favoritas y gestionar búsquedas personalizadas.

Desarrollado bajo un enfoque de **Spec-Driven Development (SDD)**, con especificaciones inmutables como fuente de verdad para el agente orquestador (Hermes Agent).

---

## 🚀 Características

- **Autenticación de usuarios** con JWT (registro, login, perfil)
- **Consulta de convocatorias** públicas con filtros (entidad, estado, texto, paginación)
- **Favoritas (bookmarks)** con snapshot de la convocatoria al momento de guardarla
- **Búsquedas guardadas** para reutilizar filtros frecuentes
- **SPA** construida con Alpine.js + Vite + TailwindCSS
- **Dockerizado** completamente (backend, frontend, base de datos)

---

## 🛠️ Stack Tecnológico

| Componente | Tecnología | Versión |
|---|---|---|
| Backend | Node.js + Express + TypeScript | Node 22, Express 4.21 |
| Frontend | Alpine.js + Vite + TypeScript + TailwindCSS | Alpine 3.x, Vite 6.x |
| Base de Datos | PostgreSQL | 16 Alpine |
| Infraestructura | Docker + Docker Compose | Multi-stage |
| Testing | Vitest + Supertest | Vitest 2.x |
| Calidad | ESLint + Prettier | ESLint 8.x |
| API Externa | SODA API (datos.gov.co) | SECOP I - `p6dx-8zbt` |

---

## 📁 Estructura del Proyecto

```
portal_convocatorias/
├── specs/                          # Especificaciones (PRD, fases) — SDD
│   ├── 00_PRD.md
│   ├── fase1_auth.md
│   ├── fase2_soda_convocatorias.md
│   ├── fase3_bookmarks_busquedas.md
│   └── fase4_frontend.md
├── docs/                           # Documentación
│   ├── INFORME.md
│   ├── PLAN.md
│   ├── state.json
│   └── logs/agent.log
├── .hermes_local/                  # Configuración del agente
└── workspace/                      # Código fuente (monorepo)
    ├── backend/
    │   └── src/
    │       ├── routes/             # auth, convocatorias, bookmarks, busquedas
    │       ├── services/           # sodaService (cliente SODA con cache)
    │       ├── middleware/         # JWT auth
    │       └── *.test.ts           # 56 tests
    ├── frontend/
    │   └── src/
    │       ├── main.ts             # App Alpine (router, auth, browse, bookmarks)
    │       ├── api.ts              # Cliente HTTP con token JWT
    │       └── api.test.ts         # 6 tests
    └── infrastructure/
        ├── docker-compose.yml
        └── db/migrations/
```

---

## ⚙️ Instalación y Despliegue

### Requisitos previos

- Docker y Docker Compose

### Levantar el sistema

```bash
cd workspace/infrastructure
cp .env.example .env   # Editar credenciales
docker compose up -d   # Inicia db, backend, frontend
```

### Acceder al portal

- **Frontend:** http://localhost:8081
- **Backend API:** http://localhost:3000
- **Health check:** http://localhost:3000/health

---

## 🔌 API Endpoints

| Método | Ruta | Auth | Descripción |
|---|---|---|---|
| POST | `/auth/register` | No | Registrar usuario (email, password, nombre) |
| POST | `/auth/login` | No | Iniciar sesión, devuelve JWT |
| GET | `/auth/perfil` | Sí | Obtener perfil del usuario |
| PUT | `/auth/perfil` | Sí | Actualizar nombre del perfil |
| GET | `/convocatorias` | Sí | Listar convocatorias (filtros: entidad, estado, q, page, limit) |
| GET | `/convocatorias/:id` | Sí | Detalle de una convocatoria |
| GET | `/bookmarks` | Sí | Listar favoritas del usuario |
| POST | `/bookmarks` | Sí | Guardar favorita (convocatoria_id + snapshot) |
| DELETE | `/bookmarks/:id` | Sí | Eliminar favorita |
| GET | `/busquedas` | Sí | Listar búsquedas guardadas |
| POST | `/busquedas` | Sí | Guardar búsqueda |
| DELETE | `/busquedas/:id` | Sí | Eliminar búsqueda guardada |
| GET | `/health` | No | Health check (status + DB) |

---

## 🗄️ Esquema de Base de Datos

```sql
-- usuarios
CREATE TABLE usuarios (
  id SERIAL PRIMARY KEY,
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  nombre VARCHAR(100),
  created_at TIMESTAMP DEFAULT NOW()
);

-- bookmarks
CREATE TABLE bookmarks (
  id SERIAL PRIMARY KEY,
  usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  convocatoria_id VARCHAR(100) NOT NULL,
  convocatoria_snapshot JSONB NOT NULL,
  saved_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(usuario_id, convocatoria_id)
);

-- busquedas_guardadas
CREATE TABLE busquedas_guardadas (
  id SERIAL PRIMARY KEY,
  usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  nombre VARCHAR(100) NOT NULL,
  filtros JSONB NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);
```

---

## ⚠️ Notas Importantes sobre la API SODA

Los nombres de campos documentados inicialmente **no coinciden** con los reales de la API de datos.gov.co. Mapeo corregido:

| Campo esperado | Campo real SODA | Uso |
|---|---|---|
| `id_contrato` | `id_del_proceso` | Identificador único |
| `entidad` | `nombre_de_la_unidad_de` | Nombre de la entidad |
| `descripcion_del_proceso` | `descripci_n_del_procedimiento` | Descripción del proceso |
| `estado` | `estado_del_procedimiento` | Estado (Borrador, Publicado, etc.) |
| `fecha_de_publicacion` | `fecha_de_publicacion_del` | Fecha de publicación |
| `fecha_de_recepcion_de` | `fecha_de_ultima_publicaci` | Última fecha de publicación |
| `valor_total_del_contrato` | `precio_base` | Valor del contrato |
| `ciudad` | `ciudad_de_la_unidad_de` | Ciudad de la unidad |
| `departamento` | `departamento_entidad` | Departamento de la entidad |

---

## 🧪 Pruebas

```bash
# Backend
cd workspace && npm test --workspace=backend

# Frontend
cd workspace && npm test --workspace=frontend

# Todo
cd workspace && npm test
```

| Suite | Archivos | Tests | Estado |
|---|---|---|---|
| Backend — Auth | 3 | 15 | ✅ |
| Backend — SODA | 2 | 12 | ✅ |
| Backend — Bookmarks | 2 | 10 | ✅ |
| Backend — Búsquedas | 2 | 10 | ✅ |
| Backend — Integración | 1 | 9 | ✅ |
| Frontend — API Client | 1 | 6 | ✅ |
| **Total** | **11** | **62** | **✅ 100%** |

Calidad de código: ESLint 0 errores/warnings · TypeScript compilación limpia · Prettier formateado.

---

## 📖 Flujo de Navegación

1. **Registrarse** → formulario (nombre opcional, email, password)
2. **Iniciar sesión** → email + password
3. **Convocatorias** → explorar, filtrar por entidad/estado, paginar
4. **Favoritas** → marcar con estrella, ver lista, eliminar
5. **Perfil** → ver/actualizar nombre

---

## 📐 Spec-Driven Development (SDD)

El directorio `/specs` contiene las especificaciones inmutables (read-only) que actuaron como fuente de verdad durante el desarrollo:

- `00_PRD.md` — Definición del producto, alcance global y objetivos
- `fase1_auth.md` — Especificación del módulo de identidad, seguridad y JWT
- `fase2_soda_convocatorias.md` — Cliente HTTP de integración, filtros y estrategia de caché
- `fase3_bookmarks_busquedas.md` — Requerimientos de almacenamiento y persistencia
- `fase4_frontend.md` — Contrato de UI, flujos de navegación y estados de Alpine.js

Para el detalle completo del proceso de desarrollo, decisiones arquitectónicas, problemas encontrados y métricas finales, consulta [`docs/INFORME.md`](docs/INFORME.md).

---

## 📊 Métricas del Proyecto

| Métrica | Valor |
|---|---|
| Commits totales | 20 |
| Archivos fuente | ~55 |
| Líneas de código (backend) | ~2,500 |
| Líneas de código (frontend) | ~1,200 |
| Tests | 62 (100% pasando) |
| Contenedores Docker | 3 (db, backend, frontend) |
| Endpoints API | 13 |
| Tablas en BD | 3 |

---

## 📝 Licencia

_Por definir._