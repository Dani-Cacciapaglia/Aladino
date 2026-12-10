-- Il Re dei Regali — schema iniziale (Postgres 15+ / Supabase)
-- Idempotente: si può rieseguire senza errori.
--
-- Scelte:
-- * Niente ENUM Postgres: testo + CHECK, più facile da far evolvere insieme a
--   lib/domain/vocabulary.ts (aggiornare entrambi quando si aggiunge una voce).
-- * Il server usa la service role; il browser non parla mai col database.
--   RLS è attiva su tutte le tabelle e il ruolo anon può solo leggere i regali attivi.
-- * Privacy: le sessioni NON salvano il testo libero, solo ciò che ne è stato estratto.
-- * Nessun indice vettoriale: con poche migliaia di righe la scansione esatta è più
--   veloce e precisa. La colonna `embedding` è pronta per quando servirà (HNSW).

create extension if not exists vector;

-- ---------------------------------------------------------------- gifts
-- array_to_string è solo STABLE: una colonna generata richiede funzioni IMMUTABLE.
create or replace function public.words(arr text[]) returns text
language sql immutable parallel safe as $$ select coalesce(array_to_string(arr, ' '), '') $$;

create table if not exists public.gifts (
  id              text primary key check (id ~ '^[a-z0-9-]{3,80}$'),
  name            text not null check (char_length(name) between 3 and 90),
  description     text not null check (char_length(description) between 20 and 400),
  category        text not null check (category in ('esperienza','oggetto','fai_da_te','da_gustare','personalizzato','digitale')),
  price_min       numeric(8,2) not null check (price_min >= 0),
  price_max       numeric(8,2) not null,
  archetypes      jsonb not null,
  risk            smallint not null check (risk between 1 and 5),
  contains        text[] not null default '{}'
                  check (contains <@ array['tecnologia','alcol','vestiti','ingombrante','kitsch','dolci','esperienze','profumi_cosmetici']),
  interests       text[] not null check (cardinality(interests) between 1 and 6),
  not_for         text[] not null default '{}'
                  check (not_for <@ array['partner','amico','genitore','fratello','figlio','nonno','collega','altro']),
  occasions       text[] not null default '{}',
  delivery        text not null check (delivery in ('digitale','rapida','standard','lenta')),
  fallback_pitch  text not null check (char_length(fallback_pitch) between 30 and 280),
  keywords        text[] not null default '{}',
  affiliate_url   text,
  merchant        text,
  image_url       text,
  active          boolean not null default true,
  embedding       vector(384),
  search          tsvector generated always as (
                    setweight(to_tsvector('italian', coalesce(name, '')), 'A') ||
                    setweight(to_tsvector('italian', public.words(keywords)), 'A') ||
                    setweight(to_tsvector('italian', coalesce(description, '')), 'B')
                  ) stored,
  price_checked_at date,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  constraint price_range check (price_max >= price_min),
  constraint archetypes_shape check (
    archetypes ?& array['esploratore','creativo','stratega','custode','sognatore']
  )
);

create index if not exists gifts_active_idx on public.gifts (active) where active;
create index if not exists gifts_search_idx on public.gifts using gin (search);

create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

drop trigger if exists gifts_touch on public.gifts;
create trigger gifts_touch before update on public.gifts
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------- sessions
create table if not exists public.sessions (
  id              uuid primary key default gen_random_uuid(),
  created_at      timestamptz not null default now(),
  relation        text not null,
  occasion        text not null,
  deadline        text not null,
  budget_min      integer not null,
  budget_max      integer not null,
  archetype       text not null,
  exclusions      text[] not null default '{}',
  risk            smallint not null check (risk between 1 and 5),
  had_free_text   boolean not null default false,
  interests       text[] not null default '{}',
  extraction      text not null check (extraction in ('llm','regole','nessuna')),
  pick_ids        text[] not null default '{}',
  pitch_sources   text[] not null default '{}',
  catalog_source  text not null default 'file',
  latency_ms      integer
);
create index if not exists sessions_created_idx on public.sessions (created_at desc);

-- ---------------------------------------------------------------- events
create table if not exists public.events (
  id          bigint generated always as identity primary key,
  session_id  uuid not null references public.sessions(id) on delete cascade,
  gift_id     text not null,
  signal      text not null check (signal in ('mostrato','salvato','scartato','clic_negozio')),
  reason      text check (reason in ('ce_lha_gia','banale','non_suo_stile','costa_troppo')),
  created_at  timestamptz not null default now()
);
create index if not exists events_gift_idx on public.events (gift_id, signal);
create index if not exists events_session_idx on public.events (session_id);

-- ---------------------------------------------------------------- RLS
alter table public.gifts    enable row level security;
alter table public.sessions enable row level security;
alter table public.events   enable row level security;

drop policy if exists gifts_read_active on public.gifts;
create policy gifts_read_active on public.gifts for select to anon, authenticated using (active);
-- sessions ed events: nessuna policy = nessun accesso da anon/authenticated.
-- Solo il server (service role, che salta la RLS) scrive e legge.

-- ---------------------------------------------------------------- statistiche
create or replace view public.gift_stats with (security_invoker = true) as
select
  g.id,
  g.name,
  g.category,
  count(*) filter (where e.signal = 'mostrato')     as shown,
  count(*) filter (where e.signal = 'salvato')      as saved,
  count(*) filter (where e.signal = 'scartato')     as discarded,
  count(*) filter (where e.signal = 'clic_negozio') as shop_clicks,
  round(
    (count(*) filter (where e.signal = 'clic_negozio'))::numeric
    / nullif(count(*) filter (where e.signal = 'mostrato'), 0), 3
  ) as click_rate
from public.gifts g
left join public.events e on e.gift_id = g.id
group by g.id, g.name, g.category;

-- ---------------------------------------------------------------- manutenzione
-- Conservazione dati: sessioni ed eventi oltre 180 giorni vengono cancellati.
create or replace function public.purge_old_sessions(keep_days integer default 180)
returns integer language sql as $$
  with gone as (
    delete from public.sessions where created_at < now() - make_interval(days => keep_days) returning 1
  )
  select count(*)::integer from gone;
$$;

-- Ping usato dal job pianificato che evita la pausa del piano gratuito.
create or replace function public.ping() returns text language sql stable as $$ select 'ok'::text $$;
