import { describe, it, expect, beforeEach, vi } from 'vitest';
import request from 'supertest';
import express from 'express';
import convocatoriasRoutes from '../routes/convocatorias';

// Mock de verifyToken (middleware de auth)
vi.mock('../utils/jwt', () => ({
  generateToken: vi.fn(),
  verifyToken: vi.fn().mockReturnValue({ userId: 1, email: 'test@test.com' }),
}));

// Mock del sodaService
vi.mock('../services/sodaService', () => ({
  sodaService: {
    fetchConvocatorias: vi.fn(),
    fetchConvocatoriaById: vi.fn(),
    clearCache: vi.fn(),
  },
}));

import { sodaService } from '../services/sodaService';

function createApp(): express.Express {
  const app = express();
  app.use(express.json());
  app.use('/convocatorias', convocatoriasRoutes);
  return app;
}

describe('GET /convocatorias', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('retorna 401 sin token', async () => {
    const app = createApp();
    const res = await request(app).get('/convocatorias');
    expect(res.status).toBe(401);
  });

  it('retorna lista paginada con token valido', async () => {
    vi.mocked(sodaService.fetchConvocatorias).mockResolvedValue({
      totalAproximado: 100,
      page: 1,
      limit: 20,
      data: [
        {
          id: 'S-1',
          entidad: 'MinTransporte',
          descripcion: 'Obra',
          estado: 'Activo',
          fechaPublicacion: '2026-01-01',
          fechaLimite: null,
          valor: null,
          modalidad: null,
          ciudad: null,
          departamento: null,
        },
      ],
    });

    const app = createApp();
    const res = await request(app).get('/convocatorias').set('Authorization', 'Bearer valid');

    expect(res.status).toBe(200);
    expect(res.body.totalAproximado).toBe(100);
    expect(res.body.data).toHaveLength(1);
  });

  it('pasa filtros al servicio', async () => {
    vi.mocked(sodaService.fetchConvocatorias).mockResolvedValue({
      totalAproximado: 0,
      page: 1,
      limit: 20,
      data: [],
    });

    const app = createApp();
    await request(app)
      .get('/convocatorias?estado=Activo&entidad=ministerio&q=obra&page=2&limit=10')
      .set('Authorization', 'Bearer valid');

    expect(sodaService.fetchConvocatorias).toHaveBeenCalledWith({
      page: 2,
      limit: 10,
      estado: 'Activo',
      entidad: 'ministerio',
      fechaDesde: undefined,
      fechaHasta: undefined,
      q: 'obra',
    });
  });

  it('retorna 503 si SODA timeout', async () => {
    vi.mocked(sodaService.fetchConvocatorias).mockRejectedValue(new Error('SODA_TIMEOUT'));

    const app = createApp();
    const res = await request(app).get('/convocatorias').set('Authorization', 'Bearer valid');

    expect(res.status).toBe(503);
  });
});

describe('GET /convocatorias/:id', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('retorna detalle de convocatoria', async () => {
    vi.mocked(sodaService.fetchConvocatoriaById).mockResolvedValue({
      id: 'S-99',
      entidad: 'Test',
      descripcion: 'Desc',
      estado: 'Activo',
      fechaPublicacion: null,
      fechaLimite: null,
      valor: null,
      modalidad: null,
      ciudad: null,
      departamento: null,
    });

    const app = createApp();
    const res = await request(app).get('/convocatorias/S-99').set('Authorization', 'Bearer valid');

    expect(res.status).toBe(200);
    expect(res.body.id).toBe('S-99');
  });

  it('retorna 404 si no existe', async () => {
    vi.mocked(sodaService.fetchConvocatoriaById).mockResolvedValue(null);

    const app = createApp();
    const res = await request(app)
      .get('/convocatorias/NOEXISTE')
      .set('Authorization', 'Bearer valid');

    expect(res.status).toBe(404);
  });
});
