-- 003_create_busquedas_guardadas.sql
-- Modulo: Busquedas guardadas
-- Spec: specs/02_SPEC_bookmarks.md#3

CREATE TABLE IF NOT EXISTS busquedas_guardadas (
  id          SERIAL PRIMARY KEY,
  user_id     INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  nombre      VARCHAR(150) NOT NULL,
  filtros     JSONB NOT NULL,
  created_at  TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_busquedas_user_id ON busquedas_guardadas(user_id);