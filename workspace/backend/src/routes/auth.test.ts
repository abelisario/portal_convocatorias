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
  },
}));

import { pool } from '../db';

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
