-- FINAL REVIEW FILE: execute only after user approval, in SQL Editor as postgres.
-- No content seed. No Storage changes. One-time creation; never drop/replace.
begin;

-- Fail closed before creating any objects if this is not a fresh target.
do $$
declare target_name text;
begin
  foreach target_name in array array['admin_users','site_content','courses','faqs','reviews'] loop
    if to_regclass('public.' || target_name) is not null then
      raise exception 'Existing public.% detected; stop and review without overwriting.', target_name;
    end if;
  end loop;
  if to_regprocedure('public.homepage_set_updated_at()') is not null then
    raise exception 'Existing timestamp function detected; stop and review.';
  end if;
  if not exists (select 1 from auth.users where id = '25200460-6cf9-4a82-8179-36218a6a166a'::uuid) then
    raise exception 'The approved administrator UID is missing from auth.users.';
  end if;
end;
$$;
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
  course_type text not null check (course_type in ('online', 'vod', 'ebook', 'ebook_vod', 'offline')),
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

-- site_content: public reads visible rows; registered administrators manage all rows.
alter table public.site_content enable row level security;
revoke all on public.site_content from public, anon, authenticated;
grant select on public.site_content to anon, authenticated;
grant insert, update, delete on public.site_content to authenticated;
create policy public_read_visible on public.site_content
  for select to anon, authenticated using (visible = true);
create policy admin_read_all on public.site_content
  for select to authenticated using (exists (select 1 from public.admin_users where user_id = (select auth.uid())));
create policy admin_insert on public.site_content
  for insert to authenticated with check (exists (select 1 from public.admin_users where user_id = (select auth.uid())));
create policy admin_update on public.site_content
  for update to authenticated using (exists (select 1 from public.admin_users where user_id = (select auth.uid()))) with check (exists (select 1 from public.admin_users where user_id = (select auth.uid())));
create policy admin_delete on public.site_content
  for delete to authenticated using (exists (select 1 from public.admin_users where user_id = (select auth.uid())));

-- courses: public reads visible rows; registered administrators manage all rows.
alter table public.courses enable row level security;
revoke all on public.courses from public, anon, authenticated;
grant select on public.courses to anon, authenticated;
grant insert, update, delete on public.courses to authenticated;
create policy public_read_visible on public.courses
  for select to anon, authenticated using (visible = true);
create policy admin_read_all on public.courses
  for select to authenticated using (exists (select 1 from public.admin_users where user_id = (select auth.uid())));
create policy admin_insert on public.courses
  for insert to authenticated with check (exists (select 1 from public.admin_users where user_id = (select auth.uid())));
create policy admin_update on public.courses
  for update to authenticated using (exists (select 1 from public.admin_users where user_id = (select auth.uid()))) with check (exists (select 1 from public.admin_users where user_id = (select auth.uid())));
create policy admin_delete on public.courses
  for delete to authenticated using (exists (select 1 from public.admin_users where user_id = (select auth.uid())));

-- faqs: public reads visible rows; registered administrators manage all rows.
alter table public.faqs enable row level security;
revoke all on public.faqs from public, anon, authenticated;
grant select on public.faqs to anon, authenticated;
grant insert, update, delete on public.faqs to authenticated;
create policy public_read_visible on public.faqs
  for select to anon, authenticated using (visible = true);
create policy admin_read_all on public.faqs
  for select to authenticated using (exists (select 1 from public.admin_users where user_id = (select auth.uid())));
create policy admin_insert on public.faqs
  for insert to authenticated with check (exists (select 1 from public.admin_users where user_id = (select auth.uid())));
create policy admin_update on public.faqs
  for update to authenticated using (exists (select 1 from public.admin_users where user_id = (select auth.uid()))) with check (exists (select 1 from public.admin_users where user_id = (select auth.uid())));
create policy admin_delete on public.faqs
  for delete to authenticated using (exists (select 1 from public.admin_users where user_id = (select auth.uid())));

-- reviews: public reads visible rows; registered administrators manage all rows.
alter table public.reviews enable row level security;
revoke all on public.reviews from public, anon, authenticated;
grant select on public.reviews to anon, authenticated;
grant insert, update, delete on public.reviews to authenticated;
create policy public_read_visible on public.reviews
  for select to anon, authenticated using (visible = true);
create policy admin_read_all on public.reviews
  for select to authenticated using (exists (select 1 from public.admin_users where user_id = (select auth.uid())));
create policy admin_insert on public.reviews
  for insert to authenticated with check (exists (select 1 from public.admin_users where user_id = (select auth.uid())));
create policy admin_update on public.reviews
  for update to authenticated using (exists (select 1 from public.admin_users where user_id = (select auth.uid()))) with check (exists (select 1 from public.admin_users where user_id = (select auth.uid())));
create policy admin_delete on public.reviews
  for delete to authenticated using (exists (select 1 from public.admin_users where user_id = (select auth.uid())));

create trigger homepage_updated_at before update on public.admin_users
  for each row execute function public.homepage_set_updated_at();
create trigger homepage_updated_at before update on public.site_content
  for each row execute function public.homepage_set_updated_at();
create trigger homepage_updated_at before update on public.courses
  for each row execute function public.homepage_set_updated_at();
create trigger homepage_updated_at before update on public.faqs
  for each row execute function public.homepage_set_updated_at();
create trigger homepage_updated_at before update on public.reviews
  for each row execute function public.homepage_set_updated_at();

-- The sole initial membership, inserted by SQL Editor's trusted database role.
-- Browsers have no INSERT/UPDATE/DELETE grant or policy on admin_users.
insert into public.admin_users (user_id) values ('25200460-6cf9-4a82-8179-36218a6a166a'::uuid);

commit;
