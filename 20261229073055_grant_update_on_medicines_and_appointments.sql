/*
# Add UPDATE grant for medicines and appointments

1. Changed
- Adds UPDATE to the existing table-level grants so any client that
  re-submits an edited record will not hit a privilege error.
- Row visibility is still controlled by the existing RLS policies.

2. Security
- No policy changes; RLS stays enabled and restrictive.
*/

GRANT UPDATE ON medicines TO anon, authenticated;
GRANT UPDATE ON appointments TO anon, authenticated;
