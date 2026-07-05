import { describe, it, expect, beforeEach, vi } from 'vitest';
import request from 'supertest';
import express from 'express';
import busquedasRoutes from '../routes/busquedas';

vi.mock('../utils/jwt', () => ({
  generateToken: vi.fn(),
  verifyToken: vi.fn().mockReturnValue({ userId: 1, email: 'test@test.com' }),
}));

vi.mock('../db', () => ({ pool: { query: vi.fn() } }));

import { pool } from '../db';

function app() {
  const a = express();
  a.use(express.json());
  a.use('/busquedas', busquedasRoutes);
  return a;
}

describe('GET /busquedas', () => {
  beforeEach(() => vi.clearAllMocks());

  it('retorna busquedas del usuario', async () => {
    vi.mocked(pool.query).mockResolvedValueOnce({
      rows: [
        { id: 1, nombre: 'Infra activos', filtros: { estado: 'Activo' }, created_at: new Date() },
      ],
    } as never);

    const res = await request(app()).get('/busquedas').set('Authorization', 'Bearer t');
    expect(res.status).toBe(200);
    expect(res.body.total).toBe(1);
  });
});

describe('POST /busquedas', () => {
  beforeEach(() => vi.clearAllMocks());

  it('guarda una busqueda', async () => {
    vi.mocked(pool.query)
      .mockResolvedValueOnce({ rows: [{ count: '0' }] } as never)
      .mockResolvedValueOnce({ rows: [{ id: 1, created_at: new Date() }] } as never);

    const res = await request(app())
      .post('/busquedas')
      .set('Authorization', 'Bearer t')
      .send({ nombre: 'Test', filtros: { estado: 'Activo' } });

    expect(res.status).toBe(201);
  });
});

describe('DELETE /busquedas/:id', () => {
  beforeEach(() => vi.clearAllMocks());

  it('retorna 403 si no es del usuario', async () => {
    vi.mocked(pool.query).mockResolvedValueOnce({ rows: [{ id: 1, user_id: 99 }] } as never);
    const res = await request(app()).delete('/busquedas/1').set('Authorization', 'Bearer t');
    expect(res.status).toBe(403);
  });

  it('elimina correctamente', async () => {
    vi.mocked(pool.query)
      .mockResolvedValueOnce({ rows: [{ id: 1, user_id: 1 }] } as never)
      .mockResolvedValueOnce({ rows: [] } as never);

    const res = await request(app()).delete('/busquedas/1').set('Authorization', 'Bearer t');
    expect(res.status).toBe(200);
  });
});
