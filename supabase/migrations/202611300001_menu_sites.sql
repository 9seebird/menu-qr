create table public.menu_sites (
  slug text primary key,
  owner_id uuid not null default auth.uid() references auth.users (id),
  menu jsonb not null,
  revision integer not null default 1,
  updated_at timestamptz not null default now(),
  constraint menu_sites_slug_format check (
    char_length(slug) between 3 and 40
    and slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'
    and slug not in ('api', 'studio', 'admin', 'assets', 'auth', 'preview')
  ),
  constraint menu_sites_menu_format check (
    jsonb_typeof(menu) = 'object'
    and menu ? 'name'
    and menu ? 'items'
    and jsonb_typeof(menu->'name') = 'string'
    and char_length(btrim(menu->>'name')) between 1 and 70
    and case when jsonb_typeof(menu->'items') = 'array'
      then jsonb_array_length(menu->'items') between 1 and 100 else false end
    and octet_length(menu::text) <= 2097152
  )
);

create index menu_sites_owner_idx on public.menu_sites (owner_id, updated_at desc);
alter table public.menu_sites enable row level security;

revoke all on public.menu_sites from public, anon, authenticated;
grant select on public.menu_sites to authenticated;
grant insert (slug, menu), update (menu) on public.menu_sites to authenticated;

create policy "Owners read their menus" on public.menu_sites
  for select to authenticated using ((select auth.uid()) = owner_id);
create policy "Owners publish their menus" on public.menu_sites
  for insert to authenticated with check ((select auth.uid()) = owner_id);
create policy "Owners update their menus" on public.menu_sites
  for update to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

create function public.touch_menu_site() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.revision := old.revision + 1;
  new.updated_at := now();
  return new;
end;
$$;

revoke execute on function public.touch_menu_site() from public, anon, authenticated;
create trigger touch_menu_site before update on public.menu_sites
  for each row execute function public.touch_menu_site();

create function public.get_published_menu(menu_slug text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select site.menu from public.menu_sites as site where site.slug = menu_slug;
$$;
revoke execute on function public.get_published_menu(text) from public, anon, authenticated;
grant execute on function public.get_published_menu(text) to anon, authenticated;
