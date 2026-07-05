-- 002_create_bookmarks.sql
-- Modulo: Favoritos
-- Spec: specs/02_SPEC_bookmarks.md#3

CREATE TABLE IF NOT EXISTS bookmarks (
  id                    SERIAL PRIMARY KEY,
  user_id               INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  convocatoria_id       VARCHAR(255) NOT NULL,
  convocatoria_snapshot JSONB NOT NULL,
  created_at            TIMESTAMP DEFAULT NOW(),
  UNIQUE(user_id, convocatoria_id)
);

CREATE INDEX IF NOT EXISTS idx_bookmarks_user_id ON bookmarks(user_id);