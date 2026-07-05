import { pool } from '../db';

export interface Bookmark {
  id: number;
  user_id: number;
  convocatoria_id: string;
  convocatoria_snapshot: Record<string, unknown>;
  created_at: Date;
}

const MAX_BOOKMARKS = 200;

export async function countByUser(userId: number): Promise<number> {
  const result = await pool.query<{ count: string }>(
    'SELECT COUNT(*) as count FROM bookmarks WHERE user_id = $1',
    [userId],
  );
  return parseInt(result.rows[0].count, 10);
}

export async function findByUser(
  userId: number,
): Promise<
  { id: number; convocatoria_id: string; convocatoria: Record<string, unknown>; saved_at: Date }[]
> {
  const result = await pool.query(
    `SELECT id, convocatoria_id, convocatoria_snapshot, created_at
     FROM bookmarks WHERE user_id = $1
     ORDER BY created_at DESC`,
    [userId],
  );
  return result.rows.map((r) => ({
    id: r.id,
    convocatoria_id: r.convocatoria_id,
    convocatoria: r.convocatoria_snapshot,
    saved_at: r.created_at,
  }));
}

export async function findExisting(
  userId: number,
  convocatoriaId: string,
): Promise<Bookmark | null> {
  const result = await pool.query<Bookmark>(
    'SELECT id, user_id, convocatoria_id, created_at FROM bookmarks WHERE user_id = $1 AND convocatoria_id = $2',
    [userId, convocatoriaId],
  );
  return result.rows[0] || null;
}

export async function findById(id: number): Promise<Bookmark | null> {
  const result = await pool.query<Bookmark>(
    'SELECT id, user_id, convocatoria_id, created_at FROM bookmarks WHERE id = $1',
    [id],
  );
  return result.rows[0] || null;
}

export async function create(
  userId: number,
  convocatoriaId: string,
  snapshot: Record<string, unknown>,
): Promise<{ id: number; saved_at: Date }> {
  const result = await pool.query(
    `INSERT INTO bookmarks (user_id, convocatoria_id, convocatoria_snapshot)
     VALUES ($1, $2, $3)
     RETURNING id, created_at as saved_at`,
    [userId, convocatoriaId, JSON.stringify(snapshot)],
  );
  return result.rows[0];
}

export async function deleteById(id: number): Promise<void> {
  await pool.query('DELETE FROM bookmarks WHERE id = $1', [id]);
}

export { MAX_BOOKMARKS };
