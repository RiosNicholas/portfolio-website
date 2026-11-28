-- Postgres cannot use a new enum value in the same transaction that added it,
-- so this data move runs as its own migration after 20261128030000.
UPDATE "CvEntry"
SET category = 'CERTIFICATION', "updatedAt" = now()
WHERE category = 'AWARD'
  AND trim(split_part("where", ' · ', 1)) IN ('Google', 'CodePath', 'Udemy', 'LinkedIn');
