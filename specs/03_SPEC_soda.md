# SPEC_soda.md — Módulo de Integración datos.gov.co (SODA)
> proyecto1 · Portal de Convocatorias Públicas

---

## 1. Propósito

Integrar la API pública de datos.gov.co (protocolo SODA) para consultar convocatorias del SECOP I en tiempo real. Este módulo actúa como adaptador entre la fuente externa y el backend propio del portal.

---

## 2. Fuente de datos

| Atributo      | Valor                                                          |
|---------------|----------------------------------------------------------------|
| Proveedor     | datos.gov.co — SECOP I                                         |
| Endpoint base | `https://www.datos.gov.co/resource/p6dx-8zbt.json`            |
| Protocolo     | SODA (Socrata Open Data API)                                   |
| Auth          | No requerida para consultas básicas                            |
| Formato       | JSON                                                           |
| Límite SODA   | 1000 registros por defecto; configurable con `$limit` y `$offset` |

---

## 3. Parámetros SODA relevantes

| Parámetro SODA  | Uso en el portal                          | Ejemplo                              |
|-----------------|-------------------------------------------|--------------------------------------|
| `$limit`        | Paginación — registros por página         | `$limit=20`                          |
| `$offset`       | Paginación — desplazamiento               | `$offset=40`                         |
| `$where`        | Filtro SQL-like                           | `$where=estado='Activo'`             |
| `$q`            | Búsqueda por texto libre (full-text)      | `$q=infraestructura`                 |
| `$order`        | Ordenamiento                              | `$order=fecha_de_publicacion DESC`   |
| `$select`       | Proyección de campos                      | `$select=id_contrato,entidad,estado` |

**URL de ejemplo completa:**
```
https://www.datos.gov.co/resource/p6dx-8zbt.json
  ?$limit=20
  &$offset=0
  &$where=estado='Activo'
  &$order=fecha_de_publicacion DESC
```

---

## 4. Campos del dataset SECOP I a usar

> ⚠️ El schema puede variar. El módulo debe ser resiliente a campos ausentes.

| Campo SODA                  | Uso en portal              | Tipo esperado |
|-----------------------------|----------------------------|---------------|
| `id_contrato`               | Identificador único        | string        |
| `entidad`                   | Nombre de entidad pública  | string        |
| `descripcion_del_proceso`   | Descripción de la convocatoria | string    |
| `estado`                    | Estado (Activo/Cerrado/…)  | string        |
| `fecha_de_publicacion`      | Fecha publicación          | string (ISO)  |
| `fecha_de_recepcion_de`     | Fecha límite de recepción  | string (ISO)  |
| `valor_total_del_contrato`  | Valor estimado             | string/number |
| `modalidad_de_contratacion` | Tipo de proceso            | string        |
| `ciudad`                    | Ciudad de la entidad       | string        |
| `departamento`              | Departamento               | string        |

---

## 5. Endpoints del backend

### GET /convocatorias

**Auth requerida:** ✓

**Query params:**
```
?page=1          (default: 1)
&limit=20        (default: 20, max: 100)
&entidad=        (filtro texto libre sobre campo entidad)
&estado=         (Activo | Cerrado | Adjudicado | ...)
&fechaDesde=     (ISO date, e.g. 2026-01-01)
&fechaHasta=     (ISO date)
&q=              (búsqueda texto libre)
```

**Lógica backend:**
1. Recibir y validar query params
2. Construir URL SODA con los filtros correspondientes
3. Hacer fetch a datos.gov.co
4. Transformar respuesta al formato interno (ver sección 6)
5. Retornar resultado paginado

**Response 200:**
```json
{
  "total_aproximado": 1500,
  "page": 1,
  "limit": 20,
  "data": [
    {
      "id": "SECOP-123456",
      "entidad": "Ministerio de Transporte",
      "descripcion": "Construcción de vía terciaria...",
      "estado": "Activo",
      "fechaPublicacion": "2026-05-15T00:00:00Z",
      "fechaLimite": "2026-07-01T00:00:00Z",
      "valor": 500000000,
      "modalidad": "Licitación Pública",
      "ciudad": "Bogotá",
      "departamento": "Cundinamarca"
    }
  ]
}
```

---

### GET /convocatorias/:id

**Auth requerida:** ✓

**Lógica:** Consultar SODA filtrando por `id_contrato` exacto.

**Response 200:** Objeto individual en el mismo formato que el item del array anterior.

**Response 404:** Si el ID no existe en SODA.

---

## 6. Transformación de datos (SODA → interno)

El módulo debe normalizar la respuesta de SODA al formato interno antes de retornarla al cliente:

```javascript
// Transformador: soda_item → convocatoria_interna
function transformarConvocatoria(item) {
  return {
    id: item.id_contrato ?? null,
    entidad: item.entidad ?? 'Sin especificar',
    descripcion: item.descripcion_del_proceso ?? '',
    estado: item.estado ?? 'Desconocido',
    fechaPublicacion: item.fecha_de_publicacion ?? null,
    fechaLimite: item.fecha_de_recepcion_de ?? null,
    valor: parseFloat(item.valor_total_del_contrato) || null,
    modalidad: item.modalidad_de_contratacion ?? null,
    ciudad: item.ciudad ?? null,
    departamento: item.departamento ?? null
  };
}
```

**Regla:** Nunca pasar campos crudos de SODA directamente al cliente. Siempre transformar.

---

## 7. Manejo de errores y resiliencia

| Escenario                         | Comportamiento esperado                              |
|-----------------------------------|------------------------------------------------------|
| datos.gov.co no responde (timeout) | Retornar `503` con mensaje "Fuente de datos no disponible temporalmente" |
| datos.gov.co retorna error 4xx    | Retornar `502` con log del error                     |
| Campo ausente en item de SODA     | Usar valor por defecto (ver transformador)           |
| Respuesta vacía de SODA           | Retornar `{ data: [], total_aproximado: 0 }`         |

**Timeout para llamadas a SODA:** 10 segundos (configurable por env var).

---

## 8. Caché básico

Para reducir latencia y carga sobre datos.gov.co, implementar caché en memoria (no Redis para MVP):

| Parámetro        | Valor              |
|------------------|--------------------|
| TTL              | 5 minutos          |
| Clave de caché   | Hash de la URL SODA completa |
| Implementación   | Objeto en memoria (`node-cache` o implementación simple) |

**Nota:** El caché no aplica para detalles de convocatoria individual (siempre fresco).

---

## 9. Variables de entorno

```env
SODA_BASE_URL=https://www.datos.gov.co/resource/p6dx-8zbt.json
SODA_TIMEOUT_MS=10000
SODA_CACHE_TTL_SECONDS=300
```

---

## 10. Estructura de archivos

```
backend/
├── routes/
│   └── convocatorias.js
├── controllers/
│   └── convocatoriasController.js
├── services/
│   └── sodaService.js        # Lógica de consulta y transformación SODA
└── utils/
    └── cache.js              # Caché en memoria simple
```

---

## 11. Criterios de aceptación

- [ ] `GET /convocatorias` retorna datos reales desde datos.gov.co
- [ ] La paginación funciona correctamente (`page` y `limit`)
- [ ] El filtro `?estado=Activo` retorna solo convocatorias activas
- [ ] El filtro `?q=infraestructura` retorna resultados relevantes
- [ ] El filtro `?entidad=ministerio` filtra correctamente
- [ ] Los filtros de fecha (`fechaDesde`, `fechaHasta`) funcionan
- [ ] Si datos.gov.co no responde, el backend retorna 503 (no falla silenciosamente)
- [ ] Los campos ausentes en SODA no rompen la transformación
- [ ] El caché evita llamadas duplicadas en ventana de 5 minutos
- [ ] `GET /convocatorias/:id` retorna detalle de una convocatoria específica

---

## 12. LLM sugerido para implementación

**DeepSeek o Claude Sonnet** — la lógica de construcción de queries SODA y el manejo de errores requieren precisión. La parte de caché puede delegarse a Claude Haiku.

**Prompt base sugerido:**
> "Implementa el servicio `sodaService.js` para un backend Node.js que consulta la API SODA de datos.gov.co en el endpoint `p6dx-8zbt.json`. Debe soportar filtros por entidad, estado, fecha y texto libre usando parámetros SODA (`$where`, `$q`, `$order`, `$limit`, `$offset`). Incluir transformación de campos, manejo de timeout de 10s y errores de red. Seguir exactamente la spec: [SPEC_soda.md]."
