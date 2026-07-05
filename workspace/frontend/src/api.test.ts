import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock fetch before importing api
vi.stubGlobal('fetch', vi.fn());

import { api } from '../src/api';

describe('API client', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('login envia credenciales y recibe token', async () => {
    vi.mocked(fetch).mockResolvedValueOnce({
      ok: true,
      json: () =>
        Promise.resolve({
          token: 'jwt-token',
          user: { id: 1, email: 'a@b.com', nombre: 'Test' },
        }),
    } as Response);

    const result = await api.login({ email: 'a@b.com', password: '12345678' });
    expect(result.token).toBe('jwt-token');
    expect(result.user.email).toBe('a@b.com');
  });

  it('login lanza error en credenciales invalidas', async () => {
    vi.mocked(fetch).mockResolvedValueOnce({
      ok: false,
      status: 401,
      json: () => Promise.resolve({ message: 'Credenciales invalidas' }),
    } as Response);

    await expect(api.login({ email: 'x@x.com', password: 'wrong' })).rejects.toThrow(
      'Credenciales invalidas',
    );
  });

  it('incluye token JWT en headers cuando existe', async () => {
    localStorage.setItem('token', 'stored-token');
    vi.mocked(fetch).mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({ id: 1, email: 'a@b.com', nombre: null }),
    } as Response);

    await api.getProfile();
    const callArgs = vi.mocked(fetch).mock.calls[0];
    const headers = callArgs[1]?.headers as Record<string, string>;
    expect(headers['Authorization']).toBe('Bearer stored-token');
  });

  it('getBookmarks retorna lista', async () => {
    vi.mocked(fetch).mockResolvedValueOnce({
      ok: true,
      json: () =>
        Promise.resolve({
          total: 2,
          data: [{ id: 1, convocatoria_id: 'S-1', convocatoria: {}, saved_at: '' }],
        }),
    } as Response);

    const result = await api.getBookmarks();
    expect(result.total).toBe(2);
  });
});