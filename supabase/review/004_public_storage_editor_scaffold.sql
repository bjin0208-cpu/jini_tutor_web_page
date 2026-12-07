-- REVIEW ONLY / INCOMPLETE: do not execute. Publication service is not implemented.
-- New objects only; does not change existing tables or existing Storage policies.
-- Audit broad pre-existing permissive Storage policies before creating a bucket.
begin;
create table public.jt_editor_drafts (
  page_key text not null check (page_key ~ '^[a-z][a-z0-9_-]{0,63}$'),
  owner_id uuid not null references auth.users(id),
  content jsonb not null check (jsonb_typeof(content) = 'object'),
  base_version_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (page_key, owner_id)
);
alter table public.jt_editor_drafts enable row level security;
revoke all on public.jt_editor_drafts from public, anon, authenticated;
grant select, insert, update, delete on public.jt_editor_drafts to authenticated;
create policy jt_editor_own_drafts on public.jt_editor_drafts for all to authenticated
 using (owner_id = (select auth.uid()) and exists (select 1 from public.admin_users where user_id = (select auth.uid())))
 with check (owner_id = (select auth.uid()) and exists (select 1 from public.admin_users where user_id = (select auth.uid())));
create trigger jt_editor_drafts_updated_at before update on public.jt_editor_drafts
 for each row execute function public.homepage_set_updated_at();

create table public.jt_editor_versions (
 id uuid primary key default gen_random_uuid(),
 page_key text not null check (page_key ~ '^[a-z][a-z0-9_-]{0,63}$'),
 content jsonb not null check (jsonb_typeof(content) = 'object'),
 published_by uuid not null references auth.users(id),
 created_at timestamptz not null default now()
);
alter table public.jt_editor_versions enable row level security;
revoke all on public.jt_editor_versions from public, anon, authenticated;
grant select on public.jt_editor_versions to authenticated;
create policy jt_editor_versions_admin_read on public.jt_editor_versions for select to authenticated
 using (exists (select 1 from public.admin_users where user_id = (select auth.uid())));

create table public.jt_editor_published (
 page_key text primary key check (page_key ~ '^[a-z][a-z0-9_-]{0,63}$'),
 version_id uuid not null references public.jt_editor_versions(id),
 content jsonb not null check (jsonb_typeof(content) = 'object'),
 updated_at timestamptz not null default now()
);
alter table public.jt_editor_published enable row level security;
revoke all on public.jt_editor_published from public, anon, authenticated;
grant select on public.jt_editor_published to anon, authenticated;
create policy jt_editor_published_read on public.jt_editor_published for select to anon, authenticated using (true);

-- Browser clients cannot create jobs or change publication state. A trusted,
-- authenticated server service must validate assets, ownership and revisions.
create table public.jt_editor_publication_jobs (
 id uuid primary key default gen_random_uuid(),
 page_key text not null check (page_key ~ '^[a-z][a-z0-9_-]{0,63}$'),
 requested_by uuid not null references auth.users(id),
 state text not null check (state in ('pending','copying','committed','failed')),
 base_version_id uuid,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
alter table public.jt_editor_publication_jobs enable row level security;
revoke all on public.jt_editor_publication_jobs from public, anon, authenticated;
grant select on public.jt_editor_publication_jobs to authenticated;
create policy jt_editor_job_admin_read on public.jt_editor_publication_jobs for select to authenticated
 using (exists (select 1 from public.admin_users where user_id = (select auth.uid())));

-- Deliberately omitted: buckets, storage policies, image index, atomic publish
-- function and job transitions. No deployment until these are completed and
-- validated with real admin and non-admin roles and recovery scenarios.
commit;
