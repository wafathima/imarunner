-- Typo-tolerant search: trigram + full-text over generation/model/brand names.
CREATE EXTENSION IF NOT EXISTS pg_trgm;

ALTER TABLE "shoe_generations" ADD COLUMN IF NOT EXISTS "search_text" TEXT;

CREATE OR REPLACE FUNCTION runspec_refresh_search_text(gen_id TEXT) RETURNS void AS $$
  UPDATE "shoe_generations" g SET "search_text" = lower(
    g."fullName" || ' ' || m."name" || ' ' || b."name" || ' ' || coalesce(g."generationLabel",'') || ' ' || coalesce(m."family",'')
  )
  FROM "shoe_models" m JOIN "brands" b ON b."id" = m."brandId"
  WHERE m."id" = g."modelId" AND (gen_id IS NULL OR g."id" = gen_id);
$$ LANGUAGE sql;

CREATE INDEX IF NOT EXISTS shoe_generations_search_trgm ON "shoe_generations" USING gin ("search_text" gin_trgm_ops);
CREATE INDEX IF NOT EXISTS shoe_generations_search_fts ON "shoe_generations" USING gin (to_tsvector('simple', coalesce("search_text",'')));
CREATE INDEX IF NOT EXISTS brands_name_trgm ON "brands" USING gin (lower("name") gin_trgm_ops);
