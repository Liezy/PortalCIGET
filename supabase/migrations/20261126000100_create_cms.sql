begin;

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

create table public.pages (
  id text primary key check (id ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null check (btrim(title) <> ''),
  description text not null default '',
  layout text not null check (layout in ('catalog', 'visual-grid', 'list', 'editorial')),
  status text not null default 'draft' check (status in ('draft', 'published', 'unpublished')),
  show_in_navbar boolean not null default false,
  display_order integer not null default 0 check (display_order >= 0),
  navigation_label text check (navigation_label is null or btrim(navigation_label) <> ''),
  eyebrow text,
  lead text,
  image jsonb check (image is null or (
    jsonb_typeof(image) = 'object' and image ?& array['src', 'alt']
    and jsonb_typeof(image->'src') = 'string' and jsonb_typeof(image->'alt') = 'string'
    and btrim(image->>'src') <> ''
  )),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.page_blocks (
  id text primary key check (btrim(id) <> ''),
  page_id text not null references public.pages(id) on delete cascade,
  kind text not null check (kind in ('points', 'definitions', 'callout')),
  title text not null check (btrim(title) <> ''),
  description text,
  payload jsonb not null,
  display_order integer not null default 0 check (display_order >= 0),
  status text not null default 'draft' check (status in ('draft', 'published', 'unpublished')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (jsonb_typeof(payload) = 'array'),
  check (kind = 'definitions' or description is not null),
  check (
    (kind = 'points' and not jsonb_path_exists(payload, '$[*] ? (@.type() != "string")'))
    or
    (kind = 'definitions' and not jsonb_path_exists(payload, '$[*] ? (@.type() != "object" || !exists(@.term) || !exists(@.definition) || @.term.type() != "string" || @.definition.type() != "string")'))
    or
    (kind = 'callout' and not jsonb_path_exists(payload, '$[*] ? (@.type() != "object" || !exists(@.pageId) || !exists(@.label) || @.pageId.type() != "string" || @.label.type() != "string")'))
  )
);

create table public.page_items (
  id text primary key check (btrim(id) <> ''),
  page_id text not null references public.pages(id) on delete cascade,
  slug text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  kind text not null check (kind in ('course', 'project')),
  title text not null check (btrim(title) <> ''),
  description text not null default '',
  category text not null check (btrim(category) <> ''),
  image jsonb not null check (
    jsonb_typeof(image) = 'object' and image ?& array['src', 'alt']
    and jsonb_typeof(image->'src') = 'string' and jsonb_typeof(image->'alt') = 'string'
    and btrim(image->>'src') <> ''
  ),
  access_url text check (access_url is null or access_url ~* '^https?://[^[:space:]]+$'),
  availability text not null default 'unavailable' check (availability in ('unavailable', 'available')),
  featured boolean not null default false,
  modality text,
  hours integer check (hours is null or hours > 0),
  platform text,
  resource_type text,
  institution text,
  display_order integer not null default 0 check (display_order >= 0),
  status text not null default 'draft' check (status in ('draft', 'published', 'unpublished')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (page_id, slug),
  check (availability <> 'available' or access_url is not null),
  check (
    (kind = 'course' and nullif(btrim(modality), '') is not null and resource_type is null and institution is null)
    or (kind = 'project' and nullif(btrim(resource_type), '') is not null and modality is null and hours is null and platform is null)
  )
);

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'viewer' check (role in ('viewer', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index pages_public_navigation_idx on public.pages (display_order, slug)
  where status = 'published' and show_in_navbar;
create index page_blocks_page_order_idx on public.page_blocks (page_id, display_order, id);
create index page_items_page_order_idx on public.page_items (page_id, display_order, id);

create function private.set_updated_at() returns trigger
language plpgsql set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger pages_updated_at before update on public.pages
for each row execute function private.set_updated_at();
create trigger page_blocks_updated_at before update on public.page_blocks
for each row execute function private.set_updated_at();
create trigger page_items_updated_at before update on public.page_items
for each row execute function private.set_updated_at();
create trigger profiles_updated_at before update on public.profiles
for each row execute function private.set_updated_at();

create function private.is_admin() returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.profiles where id = (select auth.uid()) and role = 'admin')
$$;
revoke all on function private.is_admin() from public, anon, authenticated;
grant execute on function private.is_admin() to authenticated;

alter table public.pages enable row level security;
alter table public.page_blocks enable row level security;
alter table public.page_items enable row level security;
alter table public.profiles enable row level security;

revoke all on public.pages, public.page_blocks, public.page_items, public.profiles from public, anon, authenticated;
grant select on public.pages, public.page_blocks, public.page_items to anon, authenticated;
grant insert, update, delete on public.pages, public.page_blocks, public.page_items to authenticated;
grant select on public.profiles to authenticated;

create policy pages_public_read on public.pages for select to anon, authenticated
  using (status = 'published');
create policy pages_admin_manage on public.pages for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

create policy blocks_public_read on public.page_blocks for select to anon, authenticated
  using (status = 'published' and exists (
    select 1 from public.pages p where p.id = page_blocks.page_id and p.status = 'published'
  ));
create policy blocks_admin_manage on public.page_blocks for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

create policy items_public_read on public.page_items for select to anon, authenticated
  using (status = 'published' and exists (
    select 1 from public.pages p where p.id = page_items.page_id and p.status = 'published'
  ));
create policy items_admin_manage on public.page_items for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

create policy profiles_read_own on public.profiles for select to authenticated
  using (id = (select auth.uid()));

commit;
