-- Migration: Profilbild-Spalte zur users Tabelle hinzufügen
ALTER TABLE users 
ADD COLUMN IF NOT EXISTS profile_image VARCHAR(500);

-- Index für schnellere Abfragen
CREATE INDEX IF NOT EXISTS idx_users_profile_image ON users(profile_image);
