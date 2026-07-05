# PRD.md — Portal de Convocatorias Públicas
> portal_convocatorias · Versión 1.0.0 · 2026-06-30

---

## 1. Resumen ejecutivo

Un portal web donde ciudadanos y empresas colombianas pueden explorar, filtrar y guardar convocatorias públicas del SECOP en tiempo real, con autenticación propia y gestión de favoritos personalizada.

---

## 2. Problema que resuelve

Las convocatorias públicas colombianas están disponibles en datos.gov.co, pero la interfaz nativa es técnica y poco amigable para usuarios no especializados. No existe una forma fácil de:
- Hacer seguimiento de convocatorias de interés específico
- Guardar búsquedas para revisión posterior
- Tener un perfil personal que persista preferencias

---

## 3. Usuarios objetivo

| Tipo              | Descripción                                                         |
|-------------------|---------------------------------------------------------------------|
| Proveedor PYME    | Empresa pequeña buscando contratos públicos en su sector            |
| Ciudadano veedor  | Persona interesada en transparencia de contratación pública         |
| Investigador      | Académico o periodista que analiza tendencias de contratación       |

---

## 4. Funcionalidades requeridas (MVP)

### 4.1 Autenticación
- [ ] Registro con email + contraseña
- [ ] Inicio de sesión con JWT
- [ ] Perfil de usuario editable (nombre, entidades de interés)
- [ ] Logout con invalidación de token

### 4.2 Exploración de convocatorias
- [ ] Browse paginado de convocatorias desde SECOP (datos.gov.co)
- [ ] Filtros: por entidad, por fecha de publicación, por estado (abierta/cerrada)
- [ ] Vista de detalle de cada convocatoria
- [ ] Búsqueda por texto libre

### 4.3 Gestión de favoritos (Bookmarks)
- [ ] Guardar convocatoria como favorita
- [ ] Ver lista de favoritas en perfil
- [ ] Eliminar favorita

### 4.4 Búsquedas guardadas
- [ ] Guardar configuración de filtros activos como "búsqueda guardada"
- [ ] Ver y ejecutar búsquedas guardadas desde el perfil
- [ ] Eliminar búsqueda guardada

---

## 5. Arquitectura de alto nivel

```
┌─────────────────────────────────────────────────────┐
│                    CLIENTE                           │
│              JavaScript Vanilla                      │
│     (browse · filtros · favoritos · perfil)         │
└───────────────────────┬─────────────────────────────┘
                        │ HTTP/REST + JWT
┌───────────────────────▼─────────────────────────────┐
│                   BACKEND                            │
│                Node.js + Express                     │
│   /auth  ·  /convocatorias  ·  /bookmarks           │
│              /busquedas  ·  /perfil                  │
└──────────┬────────────────────────┬─────────────────┘
           │                        │
┌──────────▼──────────┐  ┌─────────▼──────────────────┐
│    BASE DE DATOS    │  │     datos.gov.co (SODA)     │
│  PostgreSQL/SQLite  │  │  https://datos.gov.co/      │
│  usuarios           │  │  resource/p6dx-8zbt.json    │
│  bookmarks          │  │  (SECOP I)                  │
│  busquedas_guardadas│  └────────────────────────────┘
└─────────────────────┘
```

---

## 6. Endpoints API (contrato de alto nivel)

| Método | Ruta                        | Auth | Descripción                        |
|--------|-----------------------------|------|------------------------------------|
| POST   | /auth/register              | —    | Registro de usuario                |
| POST   | /auth/login                 | —    | Login, retorna JWT                 |
| GET    | /auth/perfil                | ✓    | Ver perfil propio                  |
| PUT    | /auth/perfil                | ✓    | Editar perfil                      |
| GET    | /convocatorias              | ✓    | Listar convocatorias (SODA)        |
| GET    | /convocatorias/:id          | ✓    | Detalle de convocatoria            |
| GET    | /bookmarks                  | ✓    | Ver favoritas del usuario          |
| POST   | /bookmarks                  | ✓    | Guardar favorita                   |
| DELETE | /bookmarks/:id              | ✓    | Eliminar favorita                  |
| GET    | /busquedas                  | ✓    | Ver búsquedas guardadas            |
| POST   | /busquedas                  | ✓    | Guardar búsqueda                   |
| DELETE | /busquedas/:id              | ✓    | Eliminar búsqueda guardada         |

---

## 7. Esquema de base de datos (alto nivel)

```sql
usuarios (id, email, password_hash, nombre, created_at, updated_at)
bookmarks (id, user_id, convocatoria_id, convocatoria_snapshot, created_at)
busquedas_guardadas (id, user_id, nombre, filtros_json, created_at)
```

---

## 8. Criterios de aceptación del MVP

1. Un usuario puede registrarse, iniciar sesión y ver su perfil.
2. El portal muestra convocatorias reales desde datos.gov.co sin API key.
3. El usuario puede filtrar por entidad, fecha y estado.
4. El usuario puede guardar y eliminar favoritas.
5. El usuario puede guardar y re-ejecutar búsquedas.
6. Todas las rutas protegidas rechazan requests sin JWT válido.
7. La app corre en Docker con `docker-compose up`.

---

## 9. Fuera de scope (MVP)

- Notificaciones por email
- App móvil
- Integración con SECOP II (endpoint diferente)
- Dashboard de analytics
- Roles de administrador

---

## 10. Fases

| Fase | Alcance                                    | Estado    |
|------|--------------------------------------------|-----------|
| 0    | Setup: repo, Docker, DB, estructura base   | Pendiente |
| 1    | Autenticación completa (registro + login)  | Pendiente |
| 2    | Integración SODA + browse de convocatorias | Pendiente |
| 3    | Bookmarks y búsquedas guardadas            | Pendiente |
| 4    | Frontend funcional end-to-end              | Pendiente |
| 5    | Testing, hardening, deploy                 | Pendiente |
