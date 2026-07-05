import { pool } from '../db';

export interface Usuario {
  id: number;
  email: string;
  password_hash: string;
  nombre: string | null;
  created_at: Date;
  updated_at: Date;
}

export async function createUser(
  email: string,
  passwordHash: string,
  nombre?: string,
): Promise<Omit<Usuario, 'password_hash'>> {
  const result = await pool.query<Usuario>(
    `INSERT INTO usuarios (email, password_hash, nombre)
     VALUES ($1, $2, $3)
     RETURNING id, email, nombre, created_at, updated_at`,
    [email, passwordHash, nombre || null],
  );
  return result.rows[0];
}

export async function findByEmail(email: string): Promise<Usuario | null> {
  const result = await pool.query<Usuario>(
    'SELECT id, email, password_hash, nombre, created_at, updated_at FROM usuarios WHERE email = $1',
    [email],
  );
  return result.rows[0] || null;
}
