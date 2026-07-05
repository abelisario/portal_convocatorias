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

export async function findById(id: number): Promise<Omit<Usuario, 'password_hash'> | null> {
  const result = await pool.query<Omit<Usuario, 'password_hash'>>(
    'SELECT id, email, nombre, created_at, updated_at FROM usuarios WHERE id = $1',
    [id],
  );
  return result.rows[0] || null;
}

export async function updateProfile(
  id: number,
  nombre: string,
): Promise<Omit<Usuario, 'password_hash'>> {
  const result = await pool.query<Omit<Usuario, 'password_hash'>>(
    `UPDATE usuarios SET nombre = $1, updated_at = NOW()
     WHERE id = $2
     RETURNING id, email, nombre, created_at, updated_at`,
    [nombre, id],
  );
  return result.rows[0];
}
