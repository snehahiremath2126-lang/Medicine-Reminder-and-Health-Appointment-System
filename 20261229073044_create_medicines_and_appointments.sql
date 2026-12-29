/*
# Medicine Reminder and Health Appointment System - base tables

1. New Tables
- `medicines`
  - `id` (bigint, identity primary key)
  - `name` (text, not null) - medicine name
  - `dosage` (text, not null) - dosage, e.g. "1 tablet"
  - `reminder_time` (text, not null) - reminder time in HH:MM 24h format
  - `created_at` (timestamptz, default now())
- `appointments`
  - `id` (bigint, identity primary key)
  - `doctor_name` (text, not null)
  - `appointment_date` (date, not null)
  - `appointment_time` (text, not null) - HH:MM 24h format
  - `hospital` (text, not null) - hospital or clinic name
  - `created_at` (timestamptz, default now())

2. Security
- Enable RLS on both tables.
- This is a single-tenant, no-sign-in app, so policies target
  `anon, authenticated` and allow full CRUD on this intentionally shared data.
- Grant SELECT / INSERT / DELETE on both tables to `anon` and `authenticated`
  so the Data API can reach them.

3. Notes
- No UPDATE policies: the UI only creates and deletes records.
- Dates and times are stored as plain text/strings to keep the Express +
  SQLite versions and this hosted fallback interchangeable.
*/

CREATE TABLE IF NOT EXISTS medicines (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name text NOT NULL,
  dosage text NOT NULL,
  reminder_time text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS appointments (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  doctor_name text NOT NULL,
  appointment_date date NOT NULL,
  appointment_time text NOT NULL,
  hospital text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE medicines ENABLE ROW LEVEL SECURITY;
ALTER TABLE appointments ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, DELETE ON medicines TO anon, authenticated;
GRANT SELECT, INSERT, DELETE ON appointments TO anon, authenticated;

DROP POLICY IF EXISTS "Public can view medicines" ON medicines;
CREATE POLICY "Public can view medicines"
ON medicines FOR SELECT
TO anon, authenticated
USING (true);

DROP POLICY IF EXISTS "Public can add medicines" ON medicines;
CREATE POLICY "Public can add medicines"
ON medicines FOR INSERT
TO anon, authenticated
WITH CHECK (true);

DROP POLICY IF EXISTS "Public can delete medicines" ON medicines;
CREATE POLICY "Public can delete medicines"
ON medicines FOR DELETE
TO anon, authenticated
USING (true);

DROP POLICY IF EXISTS "Public can view appointments" ON appointments;
CREATE POLICY "Public can view appointments"
ON appointments FOR SELECT
TO anon, authenticated
USING (true);

DROP POLICY IF EXISTS "Public can add appointments" ON appointments;
CREATE POLICY "Public can add appointments"
ON appointments FOR INSERT
TO anon, authenticated
WITH CHECK (true);

DROP POLICY IF EXISTS "Public can delete appointments" ON appointments;
CREATE POLICY "Public can delete appointments"
ON appointments FOR DELETE
TO anon, authenticated
USING (true);
