import { describe, it, expect, beforeEach, vi } from 'vitest';
import request from 'supertest';
import express from 'express';
import bookmarksRoutes from '../routes/bookmarks';

vi.mock('../utils/jwt', () => ({
  generateToken: vi.fn(),
  verifyToken: vi.fn().mockReturnValue({ userId: 1, email: 'test@test.com' }),
}));

vi.mock('../db', () => ({
  pool: { query: vi.fn() },
}));

import { pool } from '../db';

function app() {
  const a = express();
  a.use(express.json());
  a.use('/bookmarks', bookmarksRoutes);
  return a;
}

describe('GET /bookmarks', () => {
  beforeEach(() => vi.clearAllMocks());

  it('retorna lista de favoritas del usuario', async () => {
    vi.mocked(pool.query).mockResolvedValueOnce({
      rows: [
        {
          id: 1,
          convocatoria_id: 'S-1',
          convocatoria_snapshot: { entidad: 'Min', estado: 'Activo' },
          created_at: new Date(),
        },
      ],
    } as never);

    const res = await request(app()).get('/bookmarks').set('Authorization', 'Bearer t');
    expect(res.status).toBe(200);
    expect(res.body.total).toBe(1);
    expect(res.body.data[0].convocatoria_id).toBe('S-1');
  });
});

describe('POST /bookmarks', () => {
  beforeEach(() => vi.clearAllMocks());

  it('retorna 201 al guardar favorita', async () => {
    // findExisting returns null
    vi.mocked(pool.query).mockResolvedValueOnce({ rows: [], rowCount: 0 } as never);
    // countByUser
    vi.mocked(pool.query).mockResolvedValueOnce({ rows: [{ count: '0' }] } as never);
    // create
    vi.mocked(pool.query).mockResolvedValueOnce({
      rows: [{ id: 10, saved_at: new Date() }],
    } as never);

    const res = await request(app())
      .post('/bookmarks')
      .set('Authorization', 'Bearer t')
      .send({ convocatoria_id: 'S-99', convocatoria_snapshot: { entidad: 'Test' } });

    expect(res.status).toBe(201);
    expect(res.body.bookmark.convocatoria_id).toBe('S-99');
  });

  it('retorna 409 si ya existe', async () => {
    vi.mocked(pool.query).mockResolvedValueOnce({
      rows: [{ id: 1 }],
      rowCount: 1,
    } as never);

    const res = await request(app())
      .post('/bookmarks')
      .set('Authorization', 'Bearer t')
      .send({ convocatoria_id: 'S-1', convocatoria_snapshot: {} });

    expect(res.status).toBe(409);
  });
});

describe('DELETE /bookmarks/:id', () => {
  beforeEach(() => vi.clearAllMocks());

  it('retorna 404 si no existe', async () => {
    vi.mocked(pool.query).mockResolvedValueOnce({ rows: [], rowCount: 0 } as never);

    const res = await request(app()).delete('/bookmarks/999').set('Authorization', 'Bearer t');
    expect(res.status).toBe(404);
  });

  it('retorna 403 si pertenece a otro usuario', async () => {
    vi.mocked(pool.query).mockResolvedValueOnce({
      rows: [{ id: 5, user_id: 99 }],
    } as never);

    const res = await request(app()).delete('/bookmarks/5').set('Authorization', 'Bearer t');
    expect(res.status).toBe(403);
  });

  it('retorna 200 al eliminar correctamente', async () => {
    vi.mocked(pool.query)
      .mockResolvedValueOnce({ rows: [{ id: 5, user_id: 1 }] } as never) // findById
      .mockResolvedValueOnce({ rows: [], rowCount: 0 } as never); // deleteById

    const res = await request(app()).delete('/bookmarks/5').set('Authorization', 'Bearer t');
    expect(res.status).toBe(200);
  });
});
