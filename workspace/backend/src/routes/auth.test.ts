import { describe, it, expect, beforeEach, vi } from 'vitest';
import request from 'supertest';
import express from 'express';
import authRoutes from '../routes/auth';

// Mock de la DB antes de importar el controller
vi.mock('../db', () => ({
  pool: {
    query: vi.fn(),
  },
}));

vi.mock('bcrypt', () => ({
  default: {
    hash: vi.fn().mockResolvedValue('$2b$10$hashedpassword'),
    compare: vi.fn().mockResolvedValue(true),
  },
}));

vi.mock('../utils/jwt', () => ({
  generateToken: vi.fn().mockReturnValue('mocked.jwt.token'),
  verifyToken: vi.fn(),
}));

import { pool } from '../db';
import bcrypt from 'bcrypt';
import { generateToken, verifyToken } from '../utils/jwt';

function createApp(): express.Express {
  const app = express();
  app.use(express.json());
  app.use('/auth', authRoutes);
  return app;
}

describe('POST /auth/register', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('retorna 400 si el email es invalido', async () => {
    const app = createApp();
    const res = await request(app)
      .post('/auth/register')
      .send({ email: 'no-es-email', password: '12345678' });

    expect(res.status).toBe(400);
    expect(res.body.errors).toBeDefined();
  });

  it('retorna 400 si el password tiene menos de 8 caracteres', async () => {
    const app = createApp();
    const res = await request(app)
      .post('/auth/register')
      .send({ email: 'test@example.com', password: '123' });

    expect(res.status).toBe(400);
  });

  it('retorna 409 si el email ya existe', async () => {
    vi.mocked(pool.query).mockResolvedValueOnce({
      rows: [{ id: 1, email: 'test@example.com' }],
      rowCount: 1,
    } as never);

    const app = createApp();
    const res = await request(app)
      .post('/auth/register')
      .send({ email: 'test@example.com', password: '12345678' });

    expect(res.status).toBe(409);
    expect(res.body.message).toBe('El email ya esta registrado');
  });

  it('retorna 201 y crea usuario correctamente', async () => {
    // findByEmail retorna null (no existe)
    vi.mocked(pool.query).mockResolvedValueOnce({
      rows: [],
      rowCount: 0,
    } as never);

    // createUser retorna el usuario creado
    vi.mocked(pool.query).mockResolvedValueOnce({
      rows: [
        {
          id: 1,
          email: 'nuevo@example.com',
          nombre: 'Test User',
          created_at: new Date(),
          updated_at: new Date(),
        },
      ],
      rowCount: 1,
    } as never);

    const app = createApp();
    const res = await request(app)
      .post('/auth/register')
      .send({ email: 'nuevo@example.com', password: '12345678', nombre: 'Test User' });

    expect(res.status).toBe(201);
    expect(res.body.message).toBe('Usuario registrado exitosamente');
    expect(res.body.user).toMatchObject({
      id: 1,
      email: 'nuevo@example.com',
      nombre: 'Test User',
    });
    // Verificar que no se expone el password_hash
    expect(res.body.user.password_hash).toBeUndefined();
  });

  it('permite registrar sin nombre (campo opcional)', async () => {
    vi.mocked(pool.query).mockResolvedValueOnce({
      rows: [],
      rowCount: 0,
    } as never);

    vi.mocked(pool.query).mockResolvedValueOnce({
      rows: [
        {
          id: 2,
          email: 'sin-nombre@example.com',
          nombre: null,
          created_at: new Date(),
          updated_at: new Date(),
        },
      ],
      rowCount: 1,
    } as never);

    const app = createApp();
    const res = await request(app)
      .post('/auth/register')
      .send({ email: 'sin-nombre@example.com', password: '12345678' });

    expect(res.status).toBe(201);
    expect(res.body.user.nombre).toBeNull();
  });
});

describe('POST /auth/login', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(bcrypt.compare).mockResolvedValue(true as never);
  });

  it('retorna 400 si falta email', async () => {
    const app = createApp();
    const res = await request(app).post('/auth/login').send({ password: '12345678' });

    expect(res.status).toBe(400);
  });

  it('retorna 401 si el usuario no existe', async () => {
    vi.mocked(pool.query).mockResolvedValueOnce({
      rows: [],
      rowCount: 0,
    } as never);

    const app = createApp();
    const res = await request(app)
      .post('/auth/login')
      .send({ email: 'noexiste@example.com', password: '12345678' });

    expect(res.status).toBe(401);
    expect(res.body.message).toBe('Credenciales invalidas');
  });

  it('retorna 401 si el password es incorrecto', async () => {
    vi.mocked(pool.query).mockResolvedValueOnce({
      rows: [
        {
          id: 1,
          email: 'test@example.com',
          password_hash: '$2b$10$hash',
          nombre: 'Test',
        },
      ],
      rowCount: 1,
    } as never);

    vi.mocked(bcrypt.compare).mockResolvedValueOnce(false as never);

    const app = createApp();
    const res = await request(app)
      .post('/auth/login')
      .send({ email: 'test@example.com', password: 'wrong' });

    expect(res.status).toBe(401);
    expect(res.body.message).toBe('Credenciales invalidas');
  });

  it('retorna 200 con token JWT en login exitoso', async () => {
    vi.mocked(pool.query).mockResolvedValueOnce({
      rows: [
        {
          id: 1,
          email: 'test@example.com',
          password_hash: '$2b$10$hash',
          nombre: 'Test User',
        },
      ],
      rowCount: 1,
    } as never);

    const app = createApp();
    const res = await request(app)
      .post('/auth/login')
      .send({ email: 'test@example.com', password: '12345678' });

    expect(res.status).toBe(200);
    expect(res.body.token).toBe('mocked.jwt.token');
    expect(res.body.user).toMatchObject({
      id: 1,
      email: 'test@example.com',
      nombre: 'Test User',
    });
    expect(generateToken).toHaveBeenCalledWith({
      userId: 1,
      email: 'test@example.com',
    });
  });

  it('no revela cual campo fallo en mensaje 401', async () => {
    vi.mocked(pool.query).mockResolvedValueOnce({
      rows: [],
      rowCount: 0,
    } as never);

    const app = createApp();
    const res = await request(app)
      .post('/auth/login')
      .send({ email: 'x@x.com', password: '12345678' });

    expect(res.status).toBe(401);
    expect(res.body.message).toBe('Credenciales invalidas');
    // Mensaje generico: no menciona 'email' ni 'password'
    expect(res.body.message).not.toMatch(/email|password/i);
  });
});

describe('GET /auth/perfil', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(verifyToken).mockReturnValue({ userId: 1, email: 'test@example.com' });
  });

  it('retorna 401 sin token', async () => {
    const app = createApp();
    const res = await request(app).get('/auth/perfil');
    expect(res.status).toBe(401);
  });

  it('retorna perfil del usuario autenticado', async () => {
    // Mock: findById retorna el usuario
    vi.mocked(pool.query).mockResolvedValueOnce({
      rows: [
        {
          id: 1,
          email: 'test@example.com',
          nombre: 'Test',
          created_at: new Date(),
          updated_at: new Date(),
        },
      ],
      rowCount: 1,
    } as never);

    const app = createApp();
    const res = await request(app).get('/auth/perfil').set('Authorization', 'Bearer valid.token');

    expect(res.status).toBe(200);
    expect(res.body.email).toBe('test@example.com');
    expect(res.body.nombre).toBe('Test');
    expect(res.body.password_hash).toBeUndefined();
  });
});

describe('PUT /auth/perfil', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(verifyToken).mockReturnValue({ userId: 1, email: 'test@example.com' });
  });

  it('retorna 401 sin token', async () => {
    const app = createApp();
    const res = await request(app).put('/auth/perfil').send({ nombre: 'Nuevo' });
    expect(res.status).toBe(401);
  });

  it('actualiza nombre correctamente', async () => {
    vi.mocked(pool.query).mockResolvedValueOnce({
      rows: [
        {
          id: 1,
          email: 'test@example.com',
          nombre: 'Nuevo Nombre',
          created_at: new Date(),
          updated_at: new Date(),
        },
      ],
      rowCount: 1,
    } as never);

    const app = createApp();
    const res = await request(app)
      .put('/auth/perfil')
      .set('Authorization', 'Bearer valid.token')
      .send({ nombre: 'Nuevo Nombre' });

    expect(res.status).toBe(200);
    expect(res.body.message).toBe('Perfil actualizado');
    expect(res.body.user.nombre).toBe('Nuevo Nombre');
  });
});
