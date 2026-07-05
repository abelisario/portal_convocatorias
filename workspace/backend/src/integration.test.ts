import { describe, it, expect, beforeEach, vi } from 'vitest';
import request from 'supertest';
import express from 'express';
import authRoutes from './routes/auth';
import bookmarksRoutes from './routes/bookmarks';

vi.mock('./utils/jwt', () => ({
  generateToken: vi.fn().mockReturnValue('token-mock'),
  verifyToken: vi.fn(),
}));

vi.mock('./db', () => ({ pool: { query: vi.fn() } }));

vi.mock('bcrypt', () => ({
  default: {
    hash: vi.fn().mockResolvedValue('$2b$10$hash'),
    compare: vi.fn().mockResolvedValue(true),
  },
}));

import { pool } from './db';
import { verifyToken } from './utils/jwt';

function app() {
  const a = express();
  a.use(express.json());
  a.use('/auth', authRoutes);
  a.use('/bookmarks', bookmarksRoutes);
  return a;
}

describe('E2E: Auth flow (register → login → perfil)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(verifyToken).mockReturnValue({ userId: 1, email: 'e2e@test.com' });
  });

  it('registra, inicia sesion y consulta perfil', async () => {
    // Register: email no existe
    vi.mocked(pool.query)
      .mockResolvedValueOnce({ rows: [], rowCount: 0 } as never) // findByEmail -> null
      .mockResolvedValueOnce({
        rows: [
          {
            id: 1,
            email: 'e2e@test.com',
            nombre: 'E2E User',
            created_at: new Date(),
            updated_at: new Date(),
          },
        ],
        rowCount: 1,
      } as never);

    const server = app();
    const reg = await request(server)
      .post('/auth/register')
      .send({ email: 'e2e@test.com', password: '12345678', nombre: 'E2E User' });
    expect(reg.status).toBe(201);

    // Login
    vi.mocked(pool.query).mockResolvedValueOnce({
      rows: [{ id: 1, email: 'e2e@test.com', password_hash: '$2b$10$hash', nombre: 'E2E User' }],
      rowCount: 1,
    } as never);

    const login = await request(server)
      .post('/auth/login')
      .send({ email: 'e2e@test.com', password: '12345678' });
    expect(login.status).toBe(200);
    expect(login.body.token).toBe('token-mock');

    // Get profile (token valido)
    vi.mocked(pool.query).mockResolvedValueOnce({
      rows: [
        {
          id: 1,
          email: 'e2e@test.com',
          nombre: 'E2E User',
          created_at: new Date(),
          updated_at: new Date(),
        },
      ],
      rowCount: 1,
    } as never);

    const profile = await request(server).get('/auth/perfil').set('Authorization', 'Bearer valid');
    expect(profile.status).toBe(200);
    expect(profile.body.email).toBe('e2e@test.com');
  });
});

describe('E2E: Bookmark flow (browse bookmarks)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(verifyToken).mockReturnValue({ userId: 1, email: 'test@test.com' });
  });

  it('agrega, lista y elimina un bookmark', async () => {
    // Add bookmark: no existe, count < max
    vi.mocked(pool.query)
      .mockResolvedValueOnce({ rows: [], rowCount: 0 } as never) // findExisting -> null
      .mockResolvedValueOnce({ rows: [{ count: '0' }] } as never) // countByUser -> 0
      .mockResolvedValueOnce({
        rows: [{ id: 42, saved_at: new Date() }],
        rowCount: 1,
      } as never);

    const server = app();
    const add = await request(server)
      .post('/bookmarks')
      .set('Authorization', 'Bearer t')
      .send({ convocatoria_id: 'S-1', convocatoria_snapshot: { entidad: 'Test' } });
    expect(add.status).toBe(201);

    // List bookmarks
    vi.mocked(pool.query).mockResolvedValueOnce({
      rows: [
        {
          id: 42,
          convocatoria_id: 'S-1',
          convocatoria_snapshot: { entidad: 'Test' },
          created_at: new Date(),
        },
      ],
    } as never);

    const list = await request(server).get('/bookmarks').set('Authorization', 'Bearer t');
    expect(list.status).toBe(200);
    expect(list.body.total).toBe(1);

    // Delete bookmark (ownership ok)
    vi.mocked(pool.query)
      .mockResolvedValueOnce({ rows: [{ id: 42, user_id: 1 }] } as never) // findById
      .mockResolvedValueOnce({ rows: [] } as never); // deleteById

    const del = await request(server).delete('/bookmarks/42').set('Authorization', 'Bearer t');
    expect(del.status).toBe(200);
  });
});

describe('Edge cases: error paths', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(verifyToken).mockReturnValue({ userId: 1, email: 'test@test.com' });
  });

  it('POST /bookmarks retorna 422 al alcanzar maximo de 200', async () => {
    vi.mocked(pool.query)
      .mockResolvedValueOnce({ rows: [], rowCount: 0 } as never) // findExisting -> null
      .mockResolvedValueOnce({ rows: [{ count: '200' }] } as never); // countByUser -> 200

    const server = app();
    const res = await request(server)
      .post('/bookmarks')
      .set('Authorization', 'Bearer t')
      .send({ convocatoria_id: 'S-999', convocatoria_snapshot: {} });

    expect(res.status).toBe(422);
    expect(res.body.message).toContain('200');
  });

  it('POST /auth/register retorna error de validacion con campos vacios', async () => {
    const server = app();
    const res = await request(server).post('/auth/register').send({});
    expect(res.status).toBe(400);
    expect(res.body.errors).toBeDefined();
  });

  it('rutas protegidas retornan 401 sin token', async () => {
    const server = app();
    const paths: Array<{ method: 'get' | 'delete'; path: string }> = [
      { method: 'get', path: '/auth/perfil' },
      { method: 'get', path: '/bookmarks' },
      { method: 'delete', path: '/bookmarks/1' },
    ];
    for (const { method, path } of paths) {
      const res = await request(server)[method](path);
      expect(res.status).toBe(401);
    }
  });
});
