const BASE = '/api';

async function request<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const token = localStorage.getItem('token');
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${BASE}${path}`, { ...options, headers });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.message || `Error ${res.status}`);
  }

  return res.json();
}

// Auth
export const api = {
  register: (data: { email: string; password: string; nombre?: string }) =>
    request<{ user: { id: number; email: string; nombre: string | null }; message: string }>(
      '/auth/register',
      { method: 'POST', body: JSON.stringify(data) },
    ),

  login: (data: { email: string; password: string }) =>
    request<{
      token: string;
      user: { id: number; email: string; nombre: string | null };
    }>('/auth/login', { method: 'POST', body: JSON.stringify(data) }),

  getProfile: () =>
    request<{ id: number; email: string; nombre: string | null }>('/auth/perfil'),

  updateProfile: (nombre: string) =>
    request<{ user: { id: number; email: string; nombre: string }; message: string }>(
      '/auth/perfil',
      { method: 'PUT', body: JSON.stringify({ nombre }) },
    ),

  // Convocatorias
  getConvocatorias: (params: Record<string, string>) => {
    const qs = new URLSearchParams(params).toString();
    return request<{
      totalAproximado: number;
      page: number;
      limit: number;
      data: Array<{
        id: string;
        entidad: string;
        descripcion: string;
        estado: string;
        fechaPublicacion: string | null;
        fechaLimite: string | null;
        valor: number | null;
        modalidad: string | null;
        ciudad: string | null;
        departamento: string | null;
      }>;
    }>(`/convocatorias?${qs}`);
  },

  // Bookmarks
  getBookmarks: () =>
    request<{
      total: number;
      data: Array<{ id: number; convocatoria_id: string; convocatoria: Record<string, unknown>; saved_at: string }>;
    }>('/bookmarks'),

  addBookmark: (data: { convocatoria_id: string; convocatoria_snapshot: Record<string, unknown> }) =>
    request<{ bookmark: { id: number; convocatoria_id: string; saved_at: string }; message: string }>(
      '/bookmarks',
      { method: 'POST', body: JSON.stringify(data) },
    ),

  removeBookmark: (id: number) =>
    request<{ message: string }>(`/bookmarks/${id}`, { method: 'DELETE' }),
};