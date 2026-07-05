import { pool } from '../db';

export interface BusquedaGuardada {
  id: number;
  user_id: number;
  nombre: string;
  filtros: Record<string, unknown>;
  created_at: Date;
}

const MAX_BUSQUEDAS = 50;

export async function countByUser(userId: number): Promise<number> {
  const result = await pool.query<{ count: string }>(
    'SELECT COUNT(*) as count FROM busquedas_guardadas WHERE user_id = $1',
    [userId],
  );
  return parseInt(result.rows[0].count, 10);
}

export async function findByUser(userId: number): Promise<BusquedaGuardada[]> {
  const result = await pool.query<BusquedaGuardada>(
    `SELECT id, user_id, nombre, filtros, created_at
     FROM busquedas_guardadas WHERE user_id = $1
     ORDER BY created_at DESC`,
    [userId],
  );
  return result.rows;
}

export async function findById(id: number): Promise<BusquedaGuardada | null> {
  const result = await pool.query<BusquedaGuardada>(
    'SELECT id, user_id, nombre, filtros, created_at FROM busquedas_guardadas WHERE id = $1',
    [id],
  );
  return result.rows[0] || null;
}

export async function create(
  userId: number,
  nombre: string,
  filtros: Record<string, unknown>,
): Promise<{ id: number; created_at: Date }> {
  const result = await pool.query(
    `INSERT INTO busquedas_guardadas (user_id, nombre, filtros)
     VALUES ($1, $2, $3)
     RETURNING id, created_at`,
    [userId, nombre, JSON.stringify(filtros)],
  );
  return result.rows[0];
}

export async function deleteById(id: number): Promise<void> {
  await pool.query('DELETE FROM busquedas_guardadas WHERE id = $1', [id]);
}

export { MAX_BUSQUEDAS };
