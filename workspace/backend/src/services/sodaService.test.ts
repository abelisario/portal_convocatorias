import { describe, it, expect, beforeEach, vi } from 'vitest';
import { SodaService } from '../services/sodaService';

// Mock global fetch
const mockFetch = vi.fn();
vi.stubGlobal('fetch', mockFetch);

function createService(): SodaService {
  const svc = new SodaService();
  svc.clearCache();
  return svc;
}

function mockSodaResponse(data: Record<string, unknown>[], ok = true, status = 200) {
  mockFetch.mockResolvedValueOnce({
    ok,
    status,
    statusText: ok ? 'OK' : 'Error',
    json: () => Promise.resolve(data),
  });
}

describe('SodaService.transformarConvocatoria', () => {
  it('transforma campos de SODA a formato interno', async () => {
    mockSodaResponse([
      {
        id_contrato: 'SECOP-001',
        entidad: 'Ministerio',
        descripcion_del_proceso: 'Construccion',
        estado: 'Activo',
        fecha_de_publicacion: '2026-01-01',
        fecha_de_recepcion_de: '2026-06-01',
        valor_total_del_contrato: '500000',
        modalidad_de_contratacion: 'Licitacion',
        ciudad: 'Bogota',
        departamento: 'Cundinamarca',
      },
    ]);

    const svc = createService();
    const result = await svc.fetchConvocatorias({ page: 1, limit: 20 });

    const item = result.data[0];
    expect(item.id).toBe('SECOP-001');
    expect(item.entidad).toBe('Ministerio');
    expect(item.descripcion).toBe('Construccion');
    expect(item.estado).toBe('Activo');
    expect(item.fechaPublicacion).toBe('2026-01-01');
    expect(item.fechaLimite).toBe('2026-06-01');
    expect(item.valor).toBe(500000);
    expect(item.modalidad).toBe('Licitacion');
    expect(item.ciudad).toBe('Bogota');
    expect(item.departamento).toBe('Cundinamarca');
  });

  it('usa valores por defecto para campos ausentes', async () => {
    mockSodaResponse([{}]);

    const svc = createService();
    const result = await svc.fetchConvocatorias({ page: 1, limit: 20 });

    const item = result.data[0];
    expect(item.entidad).toBe('Sin especificar');
    expect(item.estado).toBe('Desconocido');
    expect(item.descripcion).toBe('');
    expect(item.valor).toBeNull();
  });
});

describe('SodaService.fetchConvocatorias', () => {
  beforeEach(() => {
    mockFetch.mockReset();
  });

  it('construye URL con parametros de pagina', async () => {
    mockSodaResponse([]);

    const svc = createService();
    await svc.fetchConvocatorias({ page: 2, limit: 10 });

    const calledUrl = mockFetch.mock.calls[0][0] as string;
    expect(calledUrl).toContain('$limit=10');
    expect(calledUrl).toContain('$offset=10'); // (2-1)*10
  });

  it('agrega filtro de estado a la URL', async () => {
    mockSodaResponse([]);

    const svc = createService();
    await svc.fetchConvocatorias({ page: 1, limit: 20, estado: 'Activo' });

    const calledUrl = mockFetch.mock.calls[0][0] as string;
    expect(calledUrl).toContain("estado='Activo'");
  });

  it('agrega busqueda por texto libre', async () => {
    mockSodaResponse([]);

    const svc = createService();
    await svc.fetchConvocatorias({ page: 1, limit: 20, q: 'infraestructura' });

    const calledUrl = mockFetch.mock.calls[0][0] as string;
    expect(calledUrl).toContain('$q=infraestructura');
  });

  it('cachea resultados y no llama fetch dos veces', async () => {
    mockSodaResponse([{ id_contrato: 'C1' }]);
    mockSodaResponse([{ id_contrato: 'C1' }]);

    const svc = createService();
    await svc.fetchConvocatorias({ page: 1, limit: 20 });
    await svc.fetchConvocatorias({ page: 1, limit: 20 });

    // Solo se llamo fetch una vez (segunda vez viene de cache)
    expect(mockFetch).toHaveBeenCalledTimes(1);
  });
});

describe('SodaService.fetchConvocatoriaById', () => {
  beforeEach(() => {
    mockFetch.mockReset();
  });

  it('retorna convocatoria por id', async () => {
    mockSodaResponse([{ id_contrato: 'SECOP-999', entidad: 'Test' }]);

    const svc = createService();
    const result = await svc.fetchConvocatoriaById('SECOP-999');

    expect(result).not.toBeNull();
    expect(result!.id).toBe('SECOP-999');
  });

  it('retorna null si no encuentra el id', async () => {
    mockSodaResponse([]);

    const svc = createService();
    const result = await svc.fetchConvocatoriaById('NOEXISTE');

    expect(result).toBeNull();
  });

  it('no cachea resultados de detalle', async () => {
    mockSodaResponse([{ id_contrato: 'X' }]);
    mockSodaResponse([{ id_contrato: 'X' }]);

    const svc = createService();
    await svc.fetchConvocatoriaById('X');
    await svc.fetchConvocatoriaById('X');

    // fetchConvocatoriaById no usa cache → 2 llamadas
    expect(mockFetch).toHaveBeenCalledTimes(2);
  });
});
