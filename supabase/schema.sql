-- supabase/schema.sql

-- Enable pgvector extension for embeddings.
create extension if not exists vector;

-- Enums used by the gift and questionnaire tables.
create type relation_enum as enum (
  'partner',
  'friend',
  'family',
  'colleague',
  'self'
);

create type archetype_enum as enum (
  'explorer',
  'creator',
  'strategist',
  'caretaker',
  'dreamer'
);

create type season_enum as enum (
  'spring',
  'summer',
  'autumn',
  'winter'
);

create type feedback_signal_enum as enum (
  'liked',
  'disliked',
  'purchased'
);

create type gift_category_enum as enum (
  'experience',
  'product',
  'subscription',
  'wellness',
  'home',
  'food',
  'travel'
);

-- Product catalog table.
create table if not exists gifts (
  id bigserial primary key,
  name text not null,
  description text not null,
  category gift_category_enum not null,
  subcategory text,
  price_min integer not null,
  price_max integer not null,
  archetype_scores jsonb not null,
  risk_level integer not null check (risk_level between 1 and 5),
  avoid_tags text[] not null default '{}',
  season_affinity text[] not null default '{}',
  embedding vector(1536) not null,
  affiliate_url text,
  image_url text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists gifts_category_idx on gifts (category);
create index if not exists gifts_price_min_idx on gifts (price_min);
create index if not exists gifts_price_max_idx on gifts (price_max);
create index if not exists gifts_active_idx on gifts (active);
create index if not exists gifts_avoid_tags_idx on gifts using gin (avoid_tags);
create index if not exists gifts_season_affinity_idx on gifts using gin (season_affinity);
create index if not exists gifts_archetype_scores_idx on gifts using gin (archetype_scores jsonb_path_ops);
create index if not exists gifts_embedding_ivfflat_idx on gifts using ivfflat (embedding vector_cosine_ops) with (lists = 100);

alter table gifts enable row level security;
create policy gifts_active_select on gifts for select using (active = true);
create policy gifts_public_insert on gifts for insert with check (auth.role() = 'service_role');

-- Questionnaire sessions table.
create table if not exists sessions (
  id bigserial primary key,
  budget_min integer not null,
  budget_max integer not null,
  relation relation_enum not null,
  archetype archetype_enum not null,
  season season_enum not null,
  avoid_tags text[] not null default '{}',
  risk_score integer not null check (risk_score between 1 and 10),
  free_text text,
  extracted_keywords text[] not null default '{}',
  profile_embedding vector(1536),
  results jsonb,
  created_at timestamptz not null default now()
);

create index if not exists sessions_relation_idx on sessions (relation);
create index if not exists sessions_archetype_idx on sessions (archetype);
create index if not exists sessions_season_idx on sessions (season);
create index if not exists sessions_avoid_tags_idx on sessions using gin (avoid_tags);
create index if not exists sessions_profile_embedding_ivfflat_idx on sessions using ivfflat (profile_embedding vector_cosine_ops) with (lists = 50);

alter table sessions enable row level security;
create policy sessions_public_insert on sessions for insert with check (auth.role() = 'anon');
create policy sessions_public_select on sessions for select using (auth.role() = 'anon');

-- Feedback table.
create table if not exists feedback (
  id bigserial primary key,
  session_id bigint not null references sessions(id) on delete cascade,
  gift_id bigint not null references gifts(id) on delete cascade,
  signal feedback_signal_enum not null,
  created_at timestamptz not null default now()
);

create index if not exists feedback_session_idx on feedback (session_id);
create index if not exists feedback_gift_idx on feedback (gift_id);
create index if not exists feedback_signal_idx on feedback (signal);

alter table feedback enable row level security;
create policy feedback_public_insert on feedback for insert with check (auth.role() = 'anon');
create policy feedback_public_select on feedback for select using (auth.role() = 'anon');

-- Helper function for RAG-style retrieval.
create or replace function match_gifts(
  query_embedding vector(1536),
  min_budget integer,
  max_budget integer,
  avoid_tags text[] default '{}',
  limit_results integer default 30
)
returns table (
  id bigint,
  name text,
  description text,
  category gift_category_enum,
  subcategory text,
  price_min integer,
  price_max integer,
  archetype_scores jsonb,
  risk_level integer,
  avoid_tags text[],
  season_affinity text[],
  affiliate_url text,
  image_url text,
  active boolean,
  similarity double precision
)
language sql stable as $$
select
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
  g.active,
  1 - (g.embedding <#> query_embedding) as similarity
from gifts g
where g.active = true
  and g.price_min >= min_budget
  and g.price_max <= max_budget
  and not (g.avoid_tags && avoid_tags)
order by similarity desc
limit limit_results;
$$;
