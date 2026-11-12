-- Bookings table for the consultation form (/api/bookings, /api/admin/bookings).
-- Apply to the production D1 database "eolas-bookings":
--   npx wrangler d1 migrations apply eolas-bookings --remote
CREATE TABLE IF NOT EXISTS bookings (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  company TEXT,
  industry TEXT,
  message TEXT,
  requested_start TEXT NOT NULL,
  duration_minutes INTEGER NOT NULL DEFAULT 30,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'declined')),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_bookings_status_start ON bookings (status, requested_start);
CREATE INDEX IF NOT EXISTS idx_bookings_created ON bookings (created_at);
