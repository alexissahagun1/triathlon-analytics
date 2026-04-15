-- Fix: garmin_tokens was jsonb but we store AES-256-GCM encrypted strings
ALTER TABLE athlete_secrets ALTER COLUMN garmin_tokens TYPE text USING garmin_tokens::text;
