-- Strips em dashes from stored copy to match the site's writing style.
-- Covers every text and text[] column in public except Prisma's migration history.
DO $$
DECLARE
  r record;
  em text := chr(8212);
BEGIN
  FOR r IN
    SELECT table_name, column_name, data_type
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name <> '_prisma_migrations'
      AND (data_type = 'text' OR (data_type = 'ARRAY' AND udt_name = '_text'))
  LOOP
    IF r.data_type = 'ARRAY' THEN
      EXECUTE format(
        'UPDATE %I SET %I = array(SELECT replace(replace(x, %L, %L), %L, %L) FROM unnest(%I) AS x) WHERE %I::text LIKE %L',
        r.table_name, r.column_name, ' ' || em || ' ', ' - ', em, ' - ', r.column_name, r.column_name, '%' || em || '%'
      );
    ELSE
      EXECUTE format(
        'UPDATE %I SET %I = replace(replace(%I, %L, %L), %L, %L) WHERE %I LIKE %L',
        r.table_name, r.column_name, r.column_name, ' ' || em || ' ', ' - ', em, ' - ', r.column_name, '%' || em || '%'
      );
    END IF;
  END LOOP;
END $$;
