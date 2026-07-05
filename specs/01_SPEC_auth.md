# SPEC_auth.md — Módulo de Autenticación
> proyecto1 · Portal de Convocatorias Públicas

---

## 1. Propósito

Implementar registro, login y gestión de perfil de usuarios con JWT. Este módulo es la puerta de entrada al portal — todos los demás módulos dependen de que la identidad del usuario esté resuelta.

---

## 2. Alcance

**Incluye:**
- Registro de nuevo usuario
- Login con retorno de JWT
- Middleware de validación de JWT para rutas protegidas
- Endpoint de perfil (ver y editar)
- Logout (invalidación client-side del token)

**Excluye:**
- Recuperación de contraseña (fuera del MVP)
- OAuth / login social
- Roles de administrador

---

## 3. Esquema de base de datos

```sql
CREATE TABLE usuarios (
  id            SERIAL PRIMARY KEY,
  email         VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  nombre        VARCHAR(100),
  created_at    TIMESTAMP DEFAULT NOW(),
  updated_at    TIMESTAMP DEFAULT NOW()
);
```

---

## 4. Endpoints

### POST /auth/register

**Propósito:** Crear un nuevo usuario.

**Request body:**
```json
{
  "email": "usuario@ejemplo.com",
  "password": "min8caracteres",
  "nombre": "Juan Pérez"
}
```

**Validaciones:**
- `email`: formato válido, único en la tabla
- `password`: mínimo 8 caracteres
- `nombre`: opcional, max 100 chars

**Response 201:**
```json
{
  "message": "Usuario registrado exitosamente",
  "user": { "id": 1, "email": "usuario@ejemplo.com", "nombre": "Juan Pérez" }
}
```

**Errores:**
- `400` — campos inválidos (detalle del campo)
- `409` — email ya registrado

---

### POST /auth/login

**Propósito:** Autenticar usuario y retornar JWT.

**Request body:**
```json
{
  "email": "usuario@ejemplo.com",
  "password": "min8caracteres"
}
```

**Lógica:**
1. Buscar usuario por email
2. Comparar password con hash (bcrypt)
3. Si válido → generar JWT con payload `{ userId, email }`
4. JWT expira en `24h`

**Response 200:**
```json
{
  "token": "eyJhbGci...",
  "user": { "id": 1, "email": "usuario@ejemplo.com", "nombre": "Juan Pérez" }
}
```

**Errores:**
- `401` — credenciales inválidas (mensaje genérico, no especificar cuál campo falló)

---

### GET /auth/perfil

**Auth requerida:** ✓ JWT en header `Authorization: Bearer <token>`

**Response 200:**
```json
{
  "id": 1,
  "email": "usuario@ejemplo.com",
  "nombre": "Juan Pérez",
  "created_at": "2026-06-30T00:00:00Z"
}
```

---

### PUT /auth/perfil

**Auth requerida:** ✓

**Request body (campos opcionales):**
```json
{
  "nombre": "Juan Pablo Pérez"
}
```

**Nota:** No se permite cambio de email ni password por este endpoint (fuera de scope MVP).

**Response 200:**
```json
{
  "message": "Perfil actualizado",
  "user": { "id": 1, "email": "usuario@ejemplo.com", "nombre": "Juan Pablo Pérez" }
}
```

---

## 5. Middleware de autenticación

Archivo: `middleware/auth.js`

**Comportamiento:**
1. Extraer token del header `Authorization: Bearer <token>`
2. Verificar firma y expiración del JWT
3. Si válido → adjuntar `req.user = { userId, email }` y llamar `next()`
4. Si inválido → responder `401` con mensaje de error

**Debe aplicarse a:** todas las rutas excepto `/auth/register` y `/auth/login`

---

## 6. Seguridad

| Requisito             | Implementación                          |
|-----------------------|-----------------------------------------|
| Passwords             | Hashing con `bcrypt`, salt rounds: 10   |
| JWT secret            | Variable de entorno `JWT_SECRET`        |
| JWT expiración        | 24 horas                                |
| Mensajes de error     | Genéricos en login (no revelar cuál campo falló) |
| SQL injection         | Queries parametrizadas, nunca interpolación |

---

## 7. Variables de entorno requeridas

```env
JWT_SECRET=un_secreto_largo_y_aleatorio
JWT_EXPIRES_IN=24h
```

---

## 8. Estructura de archivos esperada

```
backend/
├── routes/
│   └── auth.js          # Definición de rutas
├── controllers/
│   └── authController.js # Lógica de negocio
├── middleware/
│   └── auth.js          # Validación JWT
├── models/
│   └── usuario.js       # Queries a la tabla usuarios
└── utils/
    └── jwt.js           # Helper: generar y verificar tokens
```

---

## 9. Dependencias npm

```json
"bcrypt": "^5.x",
"jsonwebtoken": "^9.x",
"express-validator": "^7.x"
```

---

## 10. Criterios de aceptación

- [ ] `POST /auth/register` crea usuario con password hasheado en DB
- [ ] `POST /auth/login` retorna JWT válido con credenciales correctas
- [ ] `POST /auth/login` retorna 401 con credenciales incorrectas
- [ ] Rutas protegidas rechazan requests sin token (`401`)
- [ ] Rutas protegidas rechazan requests con token expirado (`401`)
- [ ] `GET /auth/perfil` retorna datos del usuario autenticado
- [ ] `PUT /auth/perfil` actualiza nombre correctamente
- [ ] El JWT_SECRET nunca aparece hardcodeado en el código

---

## 11. LLM sugerido para implementación

**Claude Sonnet** — la lógica de seguridad y el middleware de JWT requieren precisión. No es tarea para Haiku.

**Prompt base sugerido para Hermes:**
> "Implementa el módulo de autenticación para un backend Node.js + Express + PostgreSQL siguiendo exactamente esta spec: [SPEC_auth.md]. Usa bcrypt para passwords y jsonwebtoken para JWT. Estructura los archivos como se indica en la sección 8. No agregues funcionalidades fuera del scope definido."
