create table if not exists public.content_entries (
  id text primary key,
  kind text not null check (kind in ('profile','experience','project','achievement','credential','skill_group','tech_item','site_settings')),
  position integer not null default 0,
  draft jsonb not null check (jsonb_typeof(draft) = 'object'),
  updated_at timestamptz not null default clock_timestamp(),
  check (kind not in ('profile','site_settings') or id = kind)
);
create index if not exists content_entries_kind_position on public.content_entries(kind, position);

create table if not exists public.content_publications (
  id text primary key references public.content_entries(id) on delete cascade,
  kind text not null,
  position integer not null,
  payload jsonb not null,
  published_at timestamptz not null default clock_timestamp()
);
create index if not exists content_publications_kind_position on public.content_publications(kind, position);

create table if not exists public.mockup_designs (
  id uuid primary key default gen_random_uuid(),
  project_id text not null references public.content_entries(id) on delete cascade,
  design jsonb not null,
  updated_at timestamptz not null default clock_timestamp()
);
create index if not exists mockup_designs_project_updated on public.mockup_designs(project_id, updated_at desc);

create table if not exists public.portfolio_media (
  id uuid primary key,
  name text not null,
  mime text not null,
  size bigint not null check (size > 0),
  private_path text not null unique,
  public_path text unique,
  created_at timestamptz not null default clock_timestamp()
);
create table if not exists public.portfolio_media_objects (
  bucket text not null check (bucket in ('portfolio-media','portfolio-public')),
  path text not null,
  body bytea not null check (octet_length(body) > 0),
  primary key (bucket, path)
);

create table if not exists public.portfolio_admins (
  user_id uuid primary key default gen_random_uuid(),
  email text not null unique check (email = lower(email)),
  password_hash text not null,
  created_at timestamptz not null default clock_timestamp()
);
create table if not exists public.portfolio_admin_sessions (
  token_hash text primary key,
  user_id uuid not null references public.portfolio_admins(user_id) on delete cascade,
  expires_at timestamptz not null
);
create index if not exists portfolio_admin_sessions_expiry on public.portfolio_admin_sessions(expires_at);
create table if not exists public.portfolio_login_limit (
  id boolean primary key default true check (id),
  starts_at timestamptz not null,
  attempts integer not null
);

revoke all on public.content_entries, public.content_publications, public.mockup_designs,
  public.portfolio_media, public.portfolio_media_objects, public.portfolio_admins,
  public.portfolio_admin_sessions, public.portfolio_login_limit from public;
