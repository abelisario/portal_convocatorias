# SPEC_bookmarks.md — Módulo de Favoritos y Búsquedas Guardadas
> proyecto1 · Portal de Convocatorias Públicas

---

## 1. Propósito

Permitir a usuarios autenticados guardar convocatorias como favoritas y persistir configuraciones de búsqueda para reutilizarlas. Este módulo es el diferenciador clave del portal frente a navegar datos.gov.co directamente.

---

## 2. Alcance

**Incluye:**
- CRUD de bookmarks (favoritas)
- CRUD de búsquedas guardadas
- Snapshot de datos de la convocatoria al momento de marcarla (para mostrar aunque cambie en SODA)

**Excluye:**
- Notificaciones cuando cambia el estado de una favorita
- Compartir favoritas entre usuarios
- Exportar a PDF/Excel

---

## 3. Esquema de base de datos

```sql
CREATE TABLE bookmarks (
  id                    SERIAL PRIMARY KEY,
  user_id               INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  convocatoria_id       VARCHAR(255) NOT NULL,
  convocatoria_snapshot JSONB NOT NULL,        -- snapshot del objeto en el momento del guardado
  created_at            TIMESTAMP DEFAULT NOW(),
  UNIQUE(user_id, convocatoria_id)             -- un usuario no puede guardar la misma dos veces
);

CREATE TABLE busquedas_guardadas (
  id          SERIAL PRIMARY KEY,
  user_id     INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  nombre      VARCHAR(150) NOT NULL,           -- nombre que el usuario le da a la búsqueda
  filtros     JSONB NOT NULL,                  -- objeto con los filtros activos
  created_at  TIMESTAMP DEFAULT NOW()
);
```

**Índices recomendados:**
```sql
CREATE INDEX idx_bookmarks_user_id ON bookmarks(user_id);
CREATE INDEX idx_busquedas_user_id ON busquedas_guardadas(user_id);
```

---

## 4. Endpoints — Bookmarks

### GET /bookmarks

**Auth requerida:** ✓

**Descripción:** Listar todas las favoritas del usuario autenticado.

**Response 200:**
```json
{
  "total": 3,
  "data": [
    {
      "id": 1,
      "convocatoria_id": "SECOP-123456",
      "convocatoria": {
        "entidad": "Ministerio de Transporte",
        "descripcion": "Construcción de vía terciaria...",
        "estado": "Activo",
        "fechaPublicacion": "2026-05-15T00:00:00Z"
      },
      "saved_at": "2026-06-01T10:30:00Z"
    }
  ]
}
```

---

### POST /bookmarks

**Auth requerida:** ✓

**Descripción:** Guardar una convocatoria como favorita.

**Request body:**
```json
{
  "convocatoria_id": "SECOP-123456",
  "convocatoria_snapshot": {
    "entidad": "Ministerio de Transporte",
    "descripcion": "Construcción de vía terciaria...",
    "estado": "Activo",
    "fechaPublicacion": "2026-05-15T00:00:00Z",
    "fechaLimite": "2026-07-01T00:00:00Z",
    "valor": 500000000
  }
}
```

**Lógica:**
1. Verificar que el `user_id` del JWT no tenga ya un bookmark para este `convocatoria_id`
2. Insertar con el snapshot provisto por el cliente (el cliente ya tiene los datos del browse)
3. Retornar el bookmark creado

**Response 201:**
```json
{
  "message": "Convocatoria guardada como favorita",
  "bookmark": { "id": 4, "convocatoria_id": "SECOP-123456", "saved_at": "..." }
}
```

**Errores:**
- `409` — Ya existe un bookmark para esta convocatoria en este usuario

---

### DELETE /bookmarks/:id

**Auth requerida:** ✓

**Descripción:** Eliminar una favorita.

**Validación crítica:** Verificar que el bookmark pertenezca al usuario del JWT antes de eliminar.

**Response 200:**
```json
{ "message": "Favorita eliminada" }
```

**Errores:**
- `404` — bookmark no existe
- `403` — el bookmark no pertenece al usuario autenticado

---

## 5. Endpoints — Búsquedas guardadas

### GET /busquedas

**Auth requerida:** ✓

**Response 200:**
```json
{
  "total": 2,
  "data": [
    {
      "id": 1,
      "nombre": "Contratos de infraestructura activos",
      "filtros": {
        "estado": "Activo",
        "q": "infraestructura",
        "fechaDesde": "2026-01-01"
      },
      "created_at": "2026-06-15T08:00:00Z"
    }
  ]
}
```

---

### POST /busquedas

**Auth requerida:** ✓

**Request body:**
```json
{
  "nombre": "Contratos de infraestructura activos",
  "filtros": {
    "estado": "Activo",
    "q": "infraestructura",
    "fechaDesde": "2026-01-01"
  }
}
```

**Validaciones:**
- `nombre`: requerido, max 150 chars
- `filtros`: objeto JSON, al menos un campo presente

**Response 201:**
```json
{
  "message": "Búsqueda guardada",
  "busqueda": { "id": 3, "nombre": "...", "created_at": "..." }
}
```

---

### DELETE /busquedas/:id

**Auth requerida:** ✓

**Validación crítica:** Verificar que la búsqueda pertenezca al usuario del JWT.

**Response 200:**
```json
{ "message": "Búsqueda guardada eliminada" }
```

**Errores:**
- `404` — búsqueda no existe
- `403` — no pertenece al usuario autenticado

---

## 6. Reglas de negocio

| Regla                              | Detalle                                              |
|------------------------------------|------------------------------------------------------|
| Un bookmark por convocatoria/usuario | Constraint UNIQUE en DB + validación en controller |
| Aislamiento por usuario            | Nunca retornar datos de otros usuarios               |
| Snapshot inmutable                 | El snapshot guardado no se actualiza aunque cambie en SODA |
| Límite de favoritas (soft)         | Máximo 200 por usuario (retornar 422 si se excede)   |
| Límite de búsquedas (soft)         | Máximo 50 por usuario (retornar 422 si se excede)    |

---

## 7. Estructura de archivos

```
backend/
├── routes/
│   ├── bookmarks.js
│   └── busquedas.js
├── controllers/
│   ├── bookmarksController.js
│   └── busquedasController.js
└── models/
    ├── bookmark.js
    └── busqueda.js
```

---

## 8. Criterios de aceptación

- [ ] `POST /bookmarks` guarda la convocatoria con su snapshot en DB
- [ ] `POST /bookmarks` retorna 409 si el usuario ya guardó esa convocatoria
- [ ] `GET /bookmarks` retorna solo las favoritas del usuario autenticado
- [ ] `DELETE /bookmarks/:id` elimina correctamente
- [ ] `DELETE /bookmarks/:id` retorna 403 si el bookmark es de otro usuario
- [ ] `POST /busquedas` guarda los filtros en formato JSONB
- [ ] `GET /busquedas` retorna búsquedas guardadas del usuario
- [ ] `DELETE /busquedas/:id` retorna 403 si pertenece a otro usuario
- [ ] El aislamiento entre usuarios es total (no hay leaks de datos)

---

## 9. LLM sugerido

**Claude Haiku** para el CRUD básico. **Claude Sonnet** para la validación de ownership (lógica de seguridad crítica en DELETE).

**Prompt base:**
> "Implementa los módulos `bookmarksController.js` y `busquedasController.js` para Node.js + Express + PostgreSQL. Los usuarios solo pueden ver y eliminar sus propios registros — siempre verificar que `user_id` del JWT coincida con el registro en DB antes de retornar o eliminar. Seguir exactamente la spec: [SPEC_bookmarks.md]."
