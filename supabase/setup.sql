-- ============================================================
-- Planning Poker EPF – Supabase Database Setup
-- Ejecuta este script en el SQL Editor de tu proyecto Supabase
-- ============================================================

-- ── 1. TABLAS ────────────────────────────────────────────────

-- Rooms: cada sala de votación
CREATE TABLE IF NOT EXISTS rooms (
  id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  code        TEXT        UNIQUE NOT NULL,
  name        TEXT        NOT NULL,
  status      TEXT        NOT NULL DEFAULT 'waiting'
              CHECK (status IN ('waiting', 'voting', 'revealed')),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Participants: usuarios conectados a una sala
CREATE TABLE IF NOT EXISTS participants (
  id           UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id      UUID        NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  name         TEXT        NOT NULL,
  vote         TEXT,                           -- NULL = sin voto aún
  is_moderator BOOLEAN     NOT NULL DEFAULT false,
  session_id   TEXT        NOT NULL,           -- UUID generado en el cliente
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ── 2. ÍNDICES ────────────────────────────────────────────────

CREATE INDEX IF NOT EXISTS idx_rooms_code
  ON rooms(code);

CREATE INDEX IF NOT EXISTS idx_participants_room_id
  ON participants(room_id);

-- ── 3. REPLICA IDENTITY FULL ─────────────────────────────────
-- Necesario para que Realtime envíe la fila completa en eventos
-- UPDATE y DELETE (no solo la clave primaria).

ALTER TABLE rooms        REPLICA IDENTITY FULL;
ALTER TABLE participants REPLICA IDENTITY FULL;

-- ── 4. ROW LEVEL SECURITY ─────────────────────────────────────
-- Sin autenticación propia; permitimos acceso público anónimo.

ALTER TABLE rooms        ENABLE ROW LEVEL SECURITY;
ALTER TABLE participants ENABLE ROW LEVEL SECURITY;

-- Rooms: lectura, creación y actualización de estado pública
CREATE POLICY "rooms_select"  ON rooms FOR SELECT  USING (true);
CREATE POLICY "rooms_insert"  ON rooms FOR INSERT  WITH CHECK (true);
CREATE POLICY "rooms_update"  ON rooms FOR UPDATE  USING (true) WITH CHECK (true);

-- Participants: CRUD público
CREATE POLICY "participants_select" ON participants FOR SELECT  USING (true);
CREATE POLICY "participants_insert" ON participants FOR INSERT  WITH CHECK (true);
CREATE POLICY "participants_update" ON participants FOR UPDATE  USING (true) WITH CHECK (true);
CREATE POLICY "participants_delete" ON participants FOR DELETE  USING (true);

-- ── 5. REALTIME ───────────────────────────────────────────────
-- Habilita cambios en tiempo real para ambas tablas.
-- Si ya existe la publicación supabase_realtime sólo agrega las tablas.

ALTER PUBLICATION supabase_realtime ADD TABLE rooms;
ALTER PUBLICATION supabase_realtime ADD TABLE participants;

-- ── 6. LIMPIEZA AUTOMÁTICA (OPCIONAL) ─────────────────────────
-- Puedes programar esta query en pg_cron (Supabase dashboard → Database → Cron)
-- para borrar salas con más de 24 horas de antigüedad:
--
--   DELETE FROM rooms
--   WHERE created_at < now() - INTERVAL '24 hours';
--
-- Frecuencia sugerida: cada hora → "0 * * * *"
