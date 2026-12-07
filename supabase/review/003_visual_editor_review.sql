-- SUPERSEDED DESIGN: private image delivery. Do not execute this draft.
-- Public Storage publication requires a new reviewed SQL and implementation.
-- REVIEW ONLY: do not execute without separate approval and verified backups.
-- Existing tables, objects and policies are intentionally left unchanged.
-- PRECONDITION: audit all existing storage.objects policies, including PUBLIC,
-- anon, authenticated and ALL. Permissive policies combine with OR and may
-- otherwise grant access to the new bucket. Test real roles before any use.
begin;

create table public.jt_page_drafts (
  page_key text not null check (page_key ~ '^[a-z][a-z0-9_-]{0,63}$'),
  owner_id uuid not null references auth.users(id),
  content jsonb not null check (jsonb_typeof(content) = 'object'),
  base_version_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (page_key, owner_id)
);
alter table public.jt_page_drafts enable row level security;
revoke all on public.jt_page_drafts from public, anon, authenticated;
grant select, insert, update, delete on public.jt_page_drafts to authenticated;
create policy jt_drafts_select on public.jt_page_drafts for select to authenticated
  using (owner_id = (select auth.uid()) and exists (select 1 from public.admin_users where user_id = (select auth.uid())));
create policy jt_drafts_insert on public.jt_page_drafts for insert to authenticated
  with check (owner_id = (select auth.uid()) and exists (select 1 from public.admin_users where user_id = (select auth.uid())));
create policy jt_drafts_update on public.jt_page_drafts for update to authenticated
  using (owner_id = (select auth.uid()) and exists (select 1 from public.admin_users where user_id = (select auth.uid())))
  with check (owner_id = (select auth.uid()) and exists (select 1 from public.admin_users where user_id = (select auth.uid())));
create policy jt_drafts_delete on public.jt_page_drafts for delete to authenticated
  using (owner_id = (select auth.uid()) and exists (select 1 from public.admin_users where user_id = (select auth.uid())));
create trigger jt_drafts_updated_at before update on public.jt_page_drafts
  for each row execute function public.homepage_set_updated_at();

create table public.jt_page_versions (
  id uuid primary key default gen_random_uuid(),
  page_key text not null check (page_key ~ '^[a-z][a-z0-9_-]{0,63}$'),
  content jsonb not null check (jsonb_typeof(content) = 'object'),
  published_by uuid not null references auth.users(id),
  created_at timestamptz not null default now()
);
alter table public.jt_page_versions enable row level security;
revoke all on public.jt_page_versions from public, anon, authenticated;
grant select on public.jt_page_versions to authenticated;
create policy jt_versions_select on public.jt_page_versions for select to authenticated
  using (exists (select 1 from public.admin_users where user_id = (select auth.uid())));
create index jt_page_versions_page_time on public.jt_page_versions (page_key, created_at desc);

-- Public can read only the separately published document; no client writes.
create table public.jt_pages_published (
  page_key text primary key check (page_key ~ '^[a-z][a-z0-9_-]{0,63}$'),
  version_id uuid not null references public.jt_page_versions(id),
  content jsonb not null check (jsonb_typeof(content) = 'object'),
  updated_at timestamptz not null default now()
);
alter table public.jt_pages_published enable row level security;
revoke all on public.jt_pages_published from public, anon, authenticated;
grant select on public.jt_pages_published to anon, authenticated;
create policy jt_published_select on public.jt_pages_published for select to anon, authenticated using (true);

-- Private asset index. Never expose object paths or draft URLs publicly.
create table public.jt_page_assets (
  id uuid primary key default gen_random_uuid(),
  page_key text not null check (page_key ~ '^[a-z][a-z0-9_-]{0,63}$'),
  owner_id uuid not null references auth.users(id),
  object_path text not null unique,
  created_at timestamptz not null default now(),
  check (split_part(object_path, '/', 1) = owner_id::text)
);
alter table public.jt_page_assets enable row level security;
revoke all on public.jt_page_assets from public, anon, authenticated;
grant select, insert on public.jt_page_assets to authenticated;
create policy jt_assets_select on public.jt_page_assets for select to authenticated
  using (owner_id = (select auth.uid()) and exists (select 1 from public.admin_users where user_id = (select auth.uid())));
create policy jt_assets_insert on public.jt_page_assets for insert to authenticated
  with check (owner_id = (select auth.uid()) and exists (select 1 from public.admin_users where user_id = (select auth.uid())));

insert into storage.buckets (id, name, public) values ('jt-page-drafts', 'jt-page-drafts', false);
create policy jt_draft_files_select on storage.objects for select to authenticated
  using (bucket_id = 'jt-page-drafts' and (storage.foldername(name))[1] = (select auth.uid())::text and exists (select 1 from public.admin_users where user_id = (select auth.uid())));
create policy jt_draft_files_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'jt-page-drafts' and (storage.foldername(name))[1] = (select auth.uid())::text and exists (select 1 from public.admin_users where user_id = (select auth.uid())));
-- No update/delete policy: unique paths; cleanup needs separately reviewed design.

-- Privileged write is restricted to this validated transaction. Review its
-- owner, privileges and role behaviour in the target Supabase environment.
create function public.jt_publish_page(p_page_key text, p_content jsonb, p_base_version uuid)
returns uuid language plpgsql security definer set search_path = '' as $$
declare current_version uuid; new_version uuid; item jsonb; s text; asset_id uuid;
begin
  if auth.uid() is null or not exists (select 1 from public.admin_users where user_id = auth.uid()) then
    raise exception 'Administrator access required' using errcode = '42501';
  end if;
  if p_page_key is null or p_page_key !~ '^[a-z][a-z0-9_-]{0,63}$' or p_content is null or jsonb_typeof(p_content) <> 'object' then
    raise exception 'Invalid page data';
  end if;
  for item in select * from pg_catalog.jsonb_path_query(p_content, '$.** ? (@.type() == "string")') loop
    s := item #>> '{}';
    if s ~* '(blob:|data:|jt-page-drafts|/storage/v1/object/sign/|[?&]token=)' then
      raise exception 'Temporary or private URL is not publishable';
    end if;
    if s like 'asset://%' then
      if s !~ '^asset://[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
        raise exception 'Invalid asset identifier';
      end if;
      asset_id := substring(s from 9)::uuid;
      if not exists (select 1 from public.jt_page_assets a join storage.objects o on o.bucket_id = 'jt-page-drafts' and o.name = a.object_path where a.id = asset_id and a.page_key = p_page_key and a.owner_id = auth.uid()) then
        raise exception 'Asset missing or inaccessible';
      end if;
    end if;
  end loop;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_page_key, 0));
  select version_id into current_version from public.jt_pages_published where page_key = p_page_key for update;
  if current_version is distinct from p_base_version then
    raise exception 'Page changed since editing started' using errcode = '40001';
  end if;
  insert into public.jt_page_versions(page_key, content, published_by) values (p_page_key, p_content, auth.uid()) returning id into new_version;
  insert into public.jt_pages_published(page_key, version_id, content) values (p_page_key, new_version, p_content)
    on conflict (page_key) do update set version_id = excluded.version_id, content = excluded.content, updated_at = now();
  return new_version;
end;
$$;
revoke all on function public.jt_publish_page(text,jsonb,uuid) from public, anon;
grant execute on function public.jt_publish_page(text,jsonb,uuid) to authenticated;

-- A separately reviewed server endpoint must serve private images ONLY when the
-- asset is referenced by the current published document. No public copy or
-- draft signed URL may be exposed. Restore creates a new published version.
-- A separately reviewed server endpoint must serve private images ONLY when the
-- asset is referenced by the current published document. No public copy or
-- draft signed URL may be exposed. Restore creates a new published version.
-- Until the endpoint and role tests are complete, publishing is unavailable.
commit;
