-- REVIEW DRAFT ONLY. Not executed and not in an automatic migrations directory.
-- Approve before running in Supabase SQL Editor. Existing objects cause failure
-- rather than being dropped/replaced. No changes to storage.objects policies.
begin;

create table public.admin_users (
  user_id uuid primary key references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.admin_users enable row level security;
revoke all on public.admin_users from public, anon, authenticated;
grant select on public.admin_users to authenticated;
create policy admin_read_own_membership on public.admin_users
  for select to authenticated using (user_id = (select auth.uid()));
-- No client write policy or write grant. Only a trusted SQL Editor operator may
-- register an existing Auth user's real UID after separate approval.

create table public.site_content (
  key text primary key,
  value jsonb not null,
  visible boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.courses (
  id uuid primary key default gen_random_uuid(),
  legacy_id bigint unique,
  title text not null,
  category text not null,
  category_name text not null,
  regular_price numeric(12,2) not null check (regular_price >= 0),
  sale_price numeric(12,2) check (sale_price >= 0),
  description text not null default '',
  key_points jsonb not null default '[]'::jsonb check (jsonb_typeof(key_points) = 'array'),
  student_count integer not null default 0 check (student_count >= 0),
  rating numeric(3,2) not null default 0 check (rating between 0 and 5),
  course_type text not null check (course_type in ('online', 'ebook', 'offline')),
  type_name text not null,
  instructor text not null default '',
  reviews_count integer not null default 0 check (reviews_count >= 0),
  is_best boolean not null default false,
  pass_available boolean not null default false,
  thumbnail_url text check (thumbnail_url !~* '^(blob:|data:)'),
  preview_video_url text check (preview_video_url !~* '^(blob:|data:)'),
  preview_link text,
  enroll_link text,
  visible boolean not null default true,
  display_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.faqs (
  id uuid primary key default gen_random_uuid(),
  legacy_id bigint unique,
  question text not null,
  answer text not null,
  visible boolean not null default true,
  display_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  legacy_id bigint unique,
  author_name text not null,
  course_name text not null,
  review_date date not null,
  rating integer not null check (rating between 1 and 5),
  content text not null,
  author_description text,
  highlight_tag text,
  photo_url text check (photo_url !~* '^(blob:|data:)'),
  admin_reply text,
  visible boolean not null default true,
  display_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create function public.homepage_set_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.created_at := old.created_at;
  new.updated_at := now();
  return new;
end;
$$;
revoke all on function public.homepage_set_updated_at() from public, anon, authenticated;

-- Same explicit SELECT/INSERT/UPDATE/DELETE policy set on all four content tables.
do $$
declare table_name text;
begin
  foreach table_name in array array['site_content', 'courses', 'faqs', 'reviews'] loop
    execute format('alter table public.%I enable row level security', table_name);
    execute format('revoke all on public.%I from public, anon, authenticated', table_name);
    execute format('grant select on public.%I to anon, authenticated', table_name);
    execute format('grant insert, update, delete on public.%I to authenticated', table_name);
    execute format('create policy public_read_visible on public.%I for select to anon, authenticated using (visible = true)', table_name);
    execute format('create policy admin_read_all on public.%I for select to authenticated using (exists (select 1 from public.admin_users where user_id = (select auth.uid())))', table_name);
    execute format('create policy admin_insert on public.%I for insert to authenticated with check (exists (select 1 from public.admin_users where user_id = (select auth.uid())))', table_name);
    execute format('create policy admin_update on public.%I for update to authenticated using (exists (select 1 from public.admin_users where user_id = (select auth.uid()))) with check (exists (select 1 from public.admin_users where user_id = (select auth.uid())))', table_name);
    execute format('create policy admin_delete on public.%I for delete to authenticated using (exists (select 1 from public.admin_users where user_id = (select auth.uid())))', table_name);
  end loop;
  foreach table_name in array array['admin_users', 'site_content', 'courses', 'faqs', 'reviews'] loop
    execute format('create trigger homepage_updated_at before update on public.%I for each row execute function public.homepage_set_updated_at()', table_name);
  end loop;
end;
$$;

commit;
-- STOP. This draft deliberately contains neither an admin UID nor seed INSERTs.
