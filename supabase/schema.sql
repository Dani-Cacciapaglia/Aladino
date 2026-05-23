-- supabase/schema.sql

-- Enable required extensions for vector search and UUID generation.
CREATE EXTENSION IF NOT EXISTS vector;
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Enum definitions.
CREATE TYPE gift_category AS ENUM (
  'experience',
  'object',
  'digital',
  'consumable',
  'personalized'
);

CREATE TYPE relation_type AS ENUM (
  'partner',
  'friend',
  'parent',
  'sibling',
  'colleague',
  'child',
  'other'
);

CREATE TYPE feedback_signal AS ENUM ('liked', 'disliked', 'purchased');

CREATE TYPE season_type AS ENUM ('spring', 'summer', 'autumn', 'winter');

-- Gifts catalog.
CREATE TABLE IF NOT EXISTS gifts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text NOT NULL,
  category gift_category NOT NULL,
  subcategory text,
  price_min numeric NOT NULL,
  price_max numeric NOT NULL,
  archetype_scores jsonb NOT NULL,
  risk_level integer NOT NULL CHECK (risk_level BETWEEN 1 AND 5),
  avoid_tags text[] NOT NULL DEFAULT '{}',
  season_affinity season_type[] NOT NULL DEFAULT '{}',
  embedding vector(1536) NOT NULL,
  affiliate_url text,
  image_url text,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS gifts_category_idx ON gifts (category);
CREATE INDEX IF NOT EXISTS gifts_price_min_idx ON gifts (price_min);
CREATE INDEX IF NOT EXISTS gifts_price_max_idx ON gifts (price_max);
CREATE INDEX IF NOT EXISTS gifts_active_idx ON gifts (active);
CREATE INDEX IF NOT EXISTS gifts_avoid_tags_idx ON gifts USING gin (avoid_tags);
CREATE INDEX IF NOT EXISTS gifts_season_affinity_idx ON gifts USING gin (season_affinity);
CREATE INDEX IF NOT EXISTS gifts_archetype_scores_idx ON gifts USING gin (archetype_scores jsonb_path_ops);
CREATE INDEX IF NOT EXISTS gifts_embedding_ivfflat_idx ON gifts USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100);

ALTER TABLE gifts ENABLE ROW LEVEL SECURITY;
CREATE POLICY gifts_public_select ON gifts FOR SELECT USING (active = true);

-- Sessions table.
CREATE TABLE IF NOT EXISTS sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_token uuid NOT NULL DEFAULT gen_random_uuid(),
  budget_min numeric NOT NULL,
  budget_max numeric NOT NULL,
  relation relation_type NOT NULL,
  archetype archetype_type NOT NULL,
  season season_type NOT NULL,
  avoid_tags text[] NOT NULL DEFAULT '{}',
  risk_score integer NOT NULL CHECK (risk_score BETWEEN 1 AND 10),
  free_text text,
  extracted_keywords text[] NOT NULL DEFAULT '{}',
  profile_embedding vector(1536),
  results jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS sessions_relation_idx ON sessions (relation);
CREATE INDEX IF NOT EXISTS sessions_archetype_idx ON sessions (archetype);
CREATE INDEX IF NOT EXISTS sessions_season_idx ON sessions (season);
CREATE INDEX IF NOT EXISTS sessions_avoid_tags_idx ON sessions USING gin (avoid_tags);
CREATE INDEX IF NOT EXISTS sessions_profile_embedding_ivfflat_idx ON sessions USING ivfflat (profile_embedding vector_cosine_ops) WITH (lists = 100);

ALTER TABLE sessions ENABLE ROW LEVEL SECURITY;
CREATE POLICY sessions_anon_insert ON sessions FOR INSERT WITH CHECK (auth.role() = 'anon');

-- Feedback table.
CREATE TABLE IF NOT EXISTS feedback (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  gift_id uuid NOT NULL REFERENCES gifts(id) ON DELETE CASCADE,
  signal feedback_signal NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS feedback_session_idx ON feedback (session_id);
CREATE INDEX IF NOT EXISTS feedback_gift_idx ON feedback (gift_id);
CREATE INDEX IF NOT EXISTS feedback_signal_idx ON feedback (signal);

ALTER TABLE feedback ENABLE ROW LEVEL SECURITY;
CREATE POLICY feedback_anon_insert ON feedback FOR INSERT WITH CHECK (auth.role() = 'anon');

-- RAG retrieval helper.
CREATE OR REPLACE FUNCTION match_gifts(
  query_embedding vector(1536),
  match_count int DEFAULT 30,
  similarity_threshold float DEFAULT 0.3,
  budget_min numeric DEFAULT 0,
  budget_max numeric DEFAULT 9999,
  avoid_tags text[] DEFAULT '{}'
)
RETURNS TABLE(
  id uuid,
  name text,
  description text,
  category gift_category,
  subcategory text,
  price_min numeric,
  price_max numeric,
  archetype_scores jsonb,
  risk_level int,
  avoid_tags text[],
  season_affinity season_type[],
  affiliate_url text,
  image_url text,
  similarity float
)
LANGUAGE sql STABLE AS $$
SELECT
  g.id,
  g.name,
  g.description,
  g.category,
  g.subcategory,
  g.price_min,
  g.price_max,
  g.archetype_scores,
  g.risk_level,
  g.avoid_tags,
  g.season_affinity,
  g.affiliate_url,
  g.image_url,
  1 - (g.embedding <=> query_embedding) AS similarity
FROM gifts g
WHERE g.active = true
  AND g.price_min >= budget_min
  AND g.price_max <= budget_max
  AND NOT (g.avoid_tags && avoid_tags)
  AND 1 - (g.embedding <=> query_embedding) >= similarity_threshold
ORDER BY similarity DESC
LIMIT match_count;
$$;
