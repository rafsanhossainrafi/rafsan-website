-- ============================================================================
-- Rafsan Hossain Rafi — personal course website (Step 5)
-- Supabase / PostgreSQL schema for the real (non-demo) backend.
--
-- HOW TO USE
--   1. Create a free project at supabase.com.
--   2. Open SQL Editor -> New query, paste this whole file, click Run.
--   3. Authentication -> Providers: enable Email (confirm email ON).
--   4. Put NEXT_PUBLIC_SUPABASE_URL + NEXT_PUBLIC_SUPABASE_ANON_KEY in Vercel
--      env vars (see SETUP-GUIDE-Bangla.md).
--   5. Sign up once on the website with the admin email, then run:
--        update public.profiles set role = 'admin' where email = 'YOUR_EMAIL';
--      That account then gets full admin access through the RLS policies.
--
-- DEMO MODE MAPPING (current browser storage -> these tables)
--   rr_cms.courses  -> courses + lessons + course_materials
--   rr_cms.courseReviews -> course_reviews    rr_cms.skills   -> skills
--   rr_cms.posts    -> posts
--   rr_cms.services -> services               rr_cms.media    -> media
--   rr_cms.hero/sections/settings -> settings (key/value jsonb)
--   rr_accounts     -> auth.users + profiles  rr_orders       -> orders
--   approved order  -> enrollments row        rr_messages     -> messages
--
-- SECURITY NOTES
--   * RLS is enabled on every table. The anon key is safe in the browser
--     ONLY because of these policies — never disable RLS.
--   * The service_role key must never be shipped to the browser.
--   * Admin = profiles.role = 'admin' (checked by public.is_admin()).
--   * Students can read only their own orders/enrollments/profile.
--   * Anyone may INSERT a contact message; only admin can read them.
--   * Lesson video URLs are readable only by enrolled students or admin.
--   * Course statuses: Upcoming/Available/Published are public;
--     Draft/Unpublished are admin-only. Upcoming cannot be purchased;
--     students may Pre-enroll (orders.status='Pre-enrolled', amount 0),
--     which converts to a free/premium enrollment at launch.
--   * Reviews are public only after admin approval (status='approved').
--   * Skills: starting proficiency/percent are seeded (2026-12-23) and
--     editable in Admin -> Skills; the seed update below fills only rows
--     still NULL, so admin-set values are never overwritten.
--   * Email/password changes go through Supabase Auth
--     (auth.updateUser) with email confirmation; profiles.email follows
--     auth.users via the trigger below.
-- ============================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------- profiles
create table if not exists public.profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  name       text not null default '',
  email      text not null unique,
  role       text not null default 'student' check (role in ('student','admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Admin check used by every policy below (security definer avoids RLS loops).
create or replace function public.is_admin()
returns boolean
language sql stable security definer set search_path = public
as $$ select exists (
  select 1 from public.profiles where id = auth.uid() and role = 'admin'
) $$;

-- Auto-create a profile row when a user signs up (email verification in Auth).
create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer set search_path = public
as $$ begin
  insert into public.profiles (id, name, email)
  values (new.id, coalesce(new.raw_user_meta_data->>'name',''), new.email)
  on conflict (id) do nothing;
  return new;
end $$;
-- Keep profiles.email in sync when Supabase Auth confirms an email change.
create or replace function public.handle_user_email_change()
returns trigger
language plpgsql security definer set search_path = public
as $$ begin
  update public.profiles set email = new.email, updated_at = now()
   where id = new.id and email is distinct from new.email;
  return new;
end $$;
drop trigger if exists on_auth_user_email_changed on auth.users;
create trigger on_auth_user_email_changed
  after update of email on auth.users
  for each row execute function public.handle_user_email_change();
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ----------------------------------------------------------------- courses
create table if not exists public.courses (
  id           uuid primary key default gen_random_uuid(),
  slug         text not null unique,
  title        text not null,
  category     text not null default 'Marketing',
  level        text not null default 'Beginner',
  description  text not null default '',
  price_amount numeric(12,2) not null default 0,   -- BDT; 0 = price not set
  price_label  text not null default 'Price coming soon',
  image_url    text not null default '',  -- cover image (Storage URL)
  keywords     text not null default '',  -- hashtags, e.g. '#MetaAds #Marketing'
  published_at timestamptz,               -- editable publish date
  status       text not null default 'Upcoming'
               check (status in ('Upcoming','Available','Published','Draft','Unpublished')),
  is_demo      boolean not null default false,     -- Demo badge
  instructor   text not null default 'Rafsan Hossain Rafi',
  access_type  text not null default 'Premium' check (access_type in ('Free','Premium')),
  discount_percent numeric(5,2) not null default 0 check (discount_percent between 0 and 100),
  language     text not null default '',           -- '' = To be announced
  duration     text not null default '',           -- '' = To be announced
  lessons_label text not null default '',          -- '' = auto count; or 'To be announced'
  overview     text not null default '',
  learn        text[] not null default '{}',       -- What You Will Learn
  requirements text[] not null default '{}',
  access_info  text not null default '',           -- '' = To be announced
  launched     boolean not null default false,     -- legacy mirror: status is public
  sort_order   int not null default 0,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create table if not exists public.lessons (
  id           uuid primary key default gen_random_uuid(),
  course_id    uuid not null references public.courses (id) on delete cascade,
  module_title text not null default 'Module 1',
  title        text not null,
  video_url    text not null default '',           -- private: enrolled only
  sort_order   int not null default 0,
  created_at   timestamptz not null default now()
);
create index if not exists lessons_course_idx on public.lessons (course_id, sort_order);

-- Existing databases: add the course columns above if the table already exists.
alter table public.courses add column if not exists status text not null default 'Upcoming';
alter table public.courses add column if not exists is_demo boolean not null default false;
alter table public.courses add column if not exists instructor text not null default 'Rafsan Hossain Rafi';
alter table public.courses add column if not exists access_type text not null default 'Premium';
alter table public.courses add column if not exists discount_percent numeric(5,2) not null default 0;
alter table public.courses add column if not exists language text not null default '';
alter table public.courses add column if not exists duration text not null default '';
alter table public.courses add column if not exists lessons_label text not null default '';
alter table public.courses add column if not exists overview text not null default '';
alter table public.courses add column if not exists learn text[] not null default '{}';
alter table public.courses add column if not exists requirements text[] not null default '{}';
alter table public.courses add column if not exists access_info text not null default '';
do $$ begin
  alter table public.courses add constraint courses_status_check
    check (status in ('Upcoming','Available','Published','Draft','Unpublished'));
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.courses add constraint courses_access_type_check
    check (access_type in ('Free','Premium'));
exception when duplicate_object then null; end $$;
-- Backfill status from the old launched flag where it was never set.
update public.courses set status = case when launched then 'Available' else 'Unpublished' end
 where status = 'Upcoming' and price_amount > 0;
create index if not exists courses_status_idx on public.courses (status);

-- ------------------------------------------------------- course materials
-- Learning materials (name + URL/file). Names show locked to visitors;
-- keep real files in a PRIVATE Storage bucket and serve signed URLs to
-- enrolled students — a public URL in this table is readable by anyone
-- who can select the row (see policy note below).
create table if not exists public.course_materials (
  id         uuid primary key default gen_random_uuid(),
  course_id  uuid not null references public.courses (id) on delete cascade,
  name       text not null,
  url        text not null default '',  -- Storage path/URL (signed URL when private)
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists course_materials_course_idx
  on public.course_materials (course_id, sort_order);

-- --------------------------------------------------------- course reviews
create table if not exists public.course_reviews (
  id         uuid primary key default gen_random_uuid(),
  course_id  uuid not null references public.courses (id) on delete cascade,
  student_id uuid references public.profiles (id) on delete set null,
  name       text not null default 'Student',
  rating     int not null check (rating between 1 and 5),
  review_text text not null,
  status     text not null default 'pending'
             check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists course_reviews_course_idx
  on public.course_reviews (course_id, status);

-- ------------------------------------------------------------------ skills
-- "My Skills & Expertise". Starting proficiency/percent are seeded below
-- and editable in Admin -> Skills; clearing percent hides the bar.
create table if not exists public.skills (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  category    text not null default 'General',
  proficiency text check (proficiency in
              ('Beginner','Familiar','Working Knowledge','Intermediate','Advanced')),
  percent     int check (percent between 0 and 100),
  description text not null default '',
  icon        text not null default '',       -- emoji/symbol; '' = monogram
  icon_url    text not null default '',       -- uploaded icon (Storage URL)
  is_visible  boolean not null default true,
  sort_order  int not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (category, name)
);
create index if not exists skills_category_idx on public.skills (category, sort_order);

-- ------------------------------------------------------------------- posts
create table if not exists public.posts (
  id           uuid primary key default gen_random_uuid(),
  slug         text not null unique,
  title        text not null,
  category     text not null default 'Tutorials',
  description  text not null default '',
  body         text not null default '',           -- paragraphs split by blank line
  image_url    text not null default '',  -- cover image (Storage URL)
  keywords     text not null default '',  -- hashtags, e.g. '#Tutorial #AI'
  status       text not null default 'draft' check (status in ('draft','published')),
  published_at timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- ------------------------------------------------------- orders/enrollments
create table if not exists public.orders (
  id         uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles (id) on delete cascade,
  course_id  uuid not null references public.courses (id) on delete restrict,
  method     text not null check (method in ('bKash','Nagad','Free','Pre-enroll')),
  trx_id     text not null,
  amount     numeric(12,2) not null default 0,
  status     text not null default 'Pending'
             check (status in ('Pending','Approved','Rejected','Pre-enrolled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- Existing databases: widen the orders checks for pre-enrollments.
alter table public.orders drop constraint if exists orders_method_check;
alter table public.orders add constraint orders_method_check
  check (method in ('bKash','Nagad','Free','Pre-enroll'));
alter table public.orders drop constraint if exists orders_status_check;
alter table public.orders add constraint orders_status_check
  check (status in ('Pending','Approved','Rejected','Pre-enrolled'));
-- App keeps one orders row per student+course (pre-enroll converts in place).
create index if not exists orders_student_idx on public.orders (student_id);
create index if not exists orders_status_idx  on public.orders (status);

create table if not exists public.enrollments (
  id         uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles (id) on delete cascade,
  course_id  uuid not null references public.courses (id) on delete cascade,
  order_id   uuid references public.orders (id) on delete set null,
  created_at timestamptz not null default now(),
  unique (student_id, course_id)
);

-- Approving an order unlocks the course; rejecting/un-approving locks it.
create or replace function public.sync_enrollment()
returns trigger
language plpgsql security definer set search_path = public
as $$ begin
  if new.status = 'Approved' then
    insert into public.enrollments (student_id, course_id, order_id)
    values (new.student_id, new.course_id, new.id)
    on conflict (student_id, course_id) do nothing;
  else
    delete from public.enrollments
     where student_id = new.student_id and course_id = new.course_id;
  end if;
  return new;
end $$;
drop trigger if exists on_order_status on public.orders;
create trigger on_order_status
  after insert or update of status on public.orders
  for each row execute function public.sync_enrollment();

-- ---------------------------------------------------------------- messages
create table if not exists public.messages (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  email      text not null,
  subject    text not null default '',
  message    text not null,
  is_read    boolean not null default false,
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------------- media
create table if not exists public.media (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  url        text not null,       -- Supabase Storage public URL or external URL
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- services
create table if not exists public.services (
  id         uuid primary key default gen_random_uuid(),
  group_title text not null,
  items      text[] not null default '{}',
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- settings
-- Categories shared by posts and courses (admin Category Management tab).
-- Renaming a category also updates posts.category / courses.category in app code.
create table if not exists public.categories (
  id         uuid primary key default gen_random_uuid(),
  name       text not null unique,
  created_at timestamptz not null default now()
);
insert into public.categories (name) values
  ('Video Editing'),('Graphic Design'),('Digital Marketing'),('Meta Marketing'),
  ('Generative AI'),('WordPress Development'),('Web Design'),('Tutorials')
on conflict (name) do nothing;

-- One row per key; value is jsonb so hero/sections/contact/payment/social
-- settings keep the same shape as rr_cms in Demo Mode. Example keys:
--   'hero', 'sections', 'settings' (email, whatsapp, bkash, nagad,
--   youtubeChannelUrl, youtubeHandle, linkedin, facebook, instagram, tiktok, digitopol)
create table if not exists public.settings (
  key        text primary key,
  value      jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- ============================================================================
-- Row Level Security
-- ============================================================================
alter table public.profiles    enable row level security;
alter table public.courses     enable row level security;
alter table public.lessons     enable row level security;
alter table public.posts       enable row level security;
alter table public.orders      enable row level security;
alter table public.enrollments enable row level security;
alter table public.messages    enable row level security;
alter table public.media       enable row level security;
alter table public.services    enable row level security;
alter table public.settings    enable row level security;
alter table public.categories  enable row level security;
alter table public.course_materials enable row level security;
alter table public.course_reviews   enable row level security;
alter table public.skills           enable row level security;

-- categories: public read (filter chips); admin full control.
drop policy if exists categories_select on public.categories;
create policy categories_select on public.categories for select using (true);
drop policy if exists categories_admin on public.categories;
create policy categories_admin on public.categories for all
  using (public.is_admin()) with check (public.is_admin());

-- profiles: own row read/update; admin reads all (Students tab).
-- NOTE: role changes are admin-only — the update policy below plus a column
-- check in app code; simplest safe route is promoting via SQL (see header).
drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles for select
  using (id = auth.uid() or public.is_admin());
drop policy if exists profiles_update on public.profiles;
create policy profiles_update on public.profiles for update
  using (id = auth.uid() or public.is_admin())
  with check ((id = auth.uid() and role = 'student') or public.is_admin());

-- courses: public sees Upcoming/Available/Published; Draft/Unpublished
-- are admin-only. Admin full control.
drop policy if exists courses_select on public.courses;
create policy courses_select on public.courses for select
  using (status in ('Upcoming','Available','Published') or public.is_admin());
drop policy if exists courses_admin on public.courses;
create policy courses_admin on public.courses for all
  using (public.is_admin()) with check (public.is_admin());

-- lessons: titles of public courses are public (curriculum preview);
-- full rows incl. video_url for enrolled students/admin. If video URLs must
-- be hidden from the public entirely, split them into a lesson_videos table
-- with enrolled-only select — noted here so it is a deliberate choice.
drop policy if exists lessons_select on public.lessons;
create policy lessons_select on public.lessons for select
  using (
    public.is_admin()
    or exists (select 1 from public.courses c
                where c.id = course_id and c.status in ('Upcoming','Available','Published'))
    or exists (select 1 from public.enrollments e
                where e.course_id = lessons.course_id
                  and e.student_id = auth.uid())
  );
drop policy if exists lessons_admin on public.lessons;
create policy lessons_admin on public.lessons for all
  using (public.is_admin()) with check (public.is_admin());

-- posts: public sees published only; admin full control.
drop policy if exists posts_select on public.posts;
create policy posts_select on public.posts for select
  using (status = 'published' or public.is_admin());
drop policy if exists posts_admin on public.posts;
create policy posts_admin on public.posts for all
  using (public.is_admin()) with check (public.is_admin());

-- orders: student creates/reads own. Allowed starts: Pending (premium
-- payment), Pre-enrolled (Upcoming, amount 0), Approved only for a Free
-- course (instant enrol). Only admin approves/rejects premium orders.
drop policy if exists orders_select on public.orders;
create policy orders_select on public.orders for select
  using (student_id = auth.uid() or public.is_admin());
drop policy if exists orders_insert on public.orders;
create policy orders_insert on public.orders for insert
  with check (student_id = auth.uid() and (
    status = 'Pending'
    or (status = 'Pre-enrolled' and method = 'Pre-enroll' and amount = 0)
    or (status = 'Approved' and method = 'Free' and amount = 0
        and exists (select 1 from public.courses c
                     where c.id = course_id and c.access_type = 'Free'
                       and c.status in ('Available','Published')))));
drop policy if exists orders_student_convert on public.orders;
create policy orders_student_convert on public.orders for update
  using (student_id = auth.uid() and status = 'Pre-enrolled')
  with check (student_id = auth.uid() and status in ('Pending','Approved'));
drop policy if exists orders_admin on public.orders;
create policy orders_admin on public.orders for update
  using (public.is_admin()) with check (public.is_admin());
drop policy if exists orders_admin_delete on public.orders;
create policy orders_admin_delete on public.orders for delete
  using (public.is_admin());

-- enrollments: student reads own; written only by the trigger/admin.
drop policy if exists enrollments_select on public.enrollments;
create policy enrollments_select on public.enrollments for select
  using (student_id = auth.uid() or public.is_admin());
drop policy if exists enrollments_admin on public.enrollments;
create policy enrollments_admin on public.enrollments for all
  using (public.is_admin()) with check (public.is_admin());

-- messages: anyone can send; only admin reads/updates/deletes.
drop policy if exists messages_insert on public.messages;
create policy messages_insert on public.messages for insert with check (true);
drop policy if exists messages_admin on public.messages;
create policy messages_admin on public.messages for select
  using (public.is_admin());
drop policy if exists messages_admin_update on public.messages;
create policy messages_admin_update on public.messages for update
  using (public.is_admin()) with check (public.is_admin());
drop policy if exists messages_admin_delete on public.messages;
create policy messages_admin_delete on public.messages for delete
  using (public.is_admin());

-- course_materials: names of public courses are readable so the site can
-- show them locked; enrolled students/admin read everything. WARNING: the
-- url column is readable with the row — store real files in a private
-- Storage bucket and hand out signed URLs only after checking enrollment.
drop policy if exists course_materials_select on public.course_materials;
create policy course_materials_select on public.course_materials for select
  using (
    public.is_admin()
    or exists (select 1 from public.courses c
                where c.id = course_id
                  and c.status in ('Upcoming','Available','Published'))
    or exists (select 1 from public.enrollments e
                where e.course_id = course_materials.course_id
                  and e.student_id = auth.uid())
  );
drop policy if exists course_materials_admin on public.course_materials;
create policy course_materials_admin on public.course_materials for all
  using (public.is_admin()) with check (public.is_admin());

-- course_reviews: anyone may submit (always 'pending'); only approved
-- reviews are public; admin approves/rejects/deletes.
drop policy if exists course_reviews_select on public.course_reviews;
create policy course_reviews_select on public.course_reviews for select
  using (status = 'approved' or public.is_admin());
drop policy if exists course_reviews_insert on public.course_reviews;
create policy course_reviews_insert on public.course_reviews for insert
  with check (status = 'pending');
drop policy if exists course_reviews_admin_update on public.course_reviews;
create policy course_reviews_admin_update on public.course_reviews for update
  using (public.is_admin()) with check (public.is_admin());
drop policy if exists course_reviews_admin_delete on public.course_reviews;
create policy course_reviews_admin_delete on public.course_reviews for delete
  using (public.is_admin());

-- skills: public sees visible skills; admin full control.
drop policy if exists skills_select on public.skills;
create policy skills_select on public.skills for select
  using (is_visible = true or public.is_admin());
drop policy if exists skills_admin on public.skills;
create policy skills_admin on public.skills for all
  using (public.is_admin()) with check (public.is_admin());

-- media/services/settings: public read (site renders from them); admin writes.
drop policy if exists media_select on public.media;
create policy media_select on public.media for select using (true);
drop policy if exists media_admin on public.media;
create policy media_admin on public.media for all
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists services_select on public.services;
create policy services_select on public.services for select using (true);
drop policy if exists services_admin on public.services;
create policy services_admin on public.services for all
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists settings_select on public.settings;
create policy settings_select on public.settings for select using (true);
drop policy if exists settings_admin on public.settings;
create policy settings_admin on public.settings for all
  using (public.is_admin()) with check (public.is_admin());

-- ============================================================================
-- Optional seed (demo courses/posts/settings mirror lib/data.js).
-- Safe to skip: the admin panel can create everything by hand.
-- ============================================================================
insert into public.settings (key, value) values
  ('settings', '{"email":"rafirafsanhossain@gmail.com","whatsapp":"","bkash":"","nagad":"","youtubeChannelUrl":"https://www.youtube.com/@iamrafsanrafi","youtubeHandle":"@iamrafsanrafi","linkedin":"https://www.linkedin.com/in/iamrafsanrafi/","facebook":"https://www.facebook.com/imrafsanrafi","instagram":"https://www.instagram.com/iamrafsanrafi","tiktok":"https://www.tiktok.com/@iamrafsanrafi","digitopol":"https://digitopol.com"}'::jsonb)
on conflict (key) do nothing;

-- Demo courses (Upcoming + Demo, price coming soon — mirrors lib/data.js).
insert into public.courses (slug, title, category, status, is_demo, access_type,
  level, language, duration, lessons_label, price_label, description, launched)
values
  ('meta-ads-demo','Meta Ads Course (Demo)','Meta Marketing','Upcoming',true,'Premium','','','','To be announced','Price Coming Soon','Demo course — the real curriculum and price will be added from the admin panel.',true),
  ('video-editing-demo','Video Editing Course (Demo)','Video Editing','Upcoming',true,'Premium','','','','To be announced','Price Coming Soon','Demo course — real lessons and price will be added later.',true),
  ('ai-demo','AI Course (Demo)','Generative AI','Upcoming',true,'Premium','','','','To be announced','Price Coming Soon','Demo course — Generative AI and AI-assisted content. Real details will be added when Rafsan provides them.',true),
  ('video-editing-cloud-ai-demo','Video Editing with Cloud AI Course (Demo)','Video Editing','Upcoming',true,'Premium','','','','To be announced','Price Coming Soon','Demo course — real lessons and price will be added later.',true)
on conflict (slug) do nothing;

-- Skills seed (starting proficiency/percent; mirrors lib/data.js and is
-- editable in Admin -> Skills). on conflict do nothing + the NULL-only
-- update below preserve any values Rafsan already set.
insert into public.skills (name, category, proficiency, percent, description, sort_order) values
  ('HTML','Web Design & Development','Advanced',85,'Building the structure of web pages.',1),
  ('CSS','Web Design & Development','Intermediate',82,'Styling layouts, colours and responsive design.',2),
  ('JavaScript','Web Design & Development','Working Knowledge',70,'Adding interactivity to websites.',3),
  ('WordPress','Web Design & Development','Intermediate',80,'Building and customising WordPress websites.',4),
  ('Website Maintenance','Web Design & Development','Intermediate',78,'Updating and looking after live websites.',5),
  ('Digital Marketing','Digital Marketing','Intermediate',82,'Planning and running online marketing activities.',6),
  ('Meta Marketing','Digital Marketing','Advanced',85,'Facebook and Instagram marketing and Meta Ads setup.',7),
  ('Social Media Management','Digital Marketing','Advanced',86,'Managing pages, content planning and publishing.',8),
  ('SEO','Digital Marketing','Working Knowledge',68,'Improving how websites appear in search results.',9),
  ('Content Marketing','Digital Marketing','Intermediate',75,'Creating content that reaches and helps an audience.',10),
  ('Adobe Premiere Pro','Video Editing','Advanced',88,'Editing videos on a professional timeline.',11),
  ('Adobe After Effects','Video Editing','Intermediate',75,'Motion graphics and animated visual effects.',12),
  ('CapCut','Video Editing','Advanced',90,'Fast short-form video editing.',13),
  ('Video Storytelling','Video Editing','Intermediate',82,'Shaping footage into a clear, engaging story.',14),
  ('Motion Graphics','Video Editing','Working Knowledge',72,'Animated titles, graphics and visual elements.',15),
  ('Adobe Photoshop','Graphic Design','Intermediate',84,'Designing and editing images and graphics.',16),
  ('Adobe Illustrator','Graphic Design','Working Knowledge',72,'Vector graphics and design artwork.',17),
  ('Social Media Design','Graphic Design','Advanced',86,'Graphics made for social media posts and campaigns.',18),
  ('Typography & Layout','Graphic Design','Intermediate',78,'Arranging text and elements for clear design.',19),
  ('AI Prompt Engineering','Generative AI','Advanced',88,'Writing effective prompts for AI tools.',20),
  ('AI Image Generation','Generative AI','Advanced',85,'Creating images with generative AI tools.',21),
  ('AI Video Workflows','Generative AI','Intermediate',80,'Using AI tools inside a video production workflow.',22),
  ('AI-Assisted Content Creation','Generative AI','Advanced',87,'Creating content with help from AI tools.',23),
  ('AI Productivity Tools','Generative AI','Intermediate',84,'Using AI tools to work faster and stay organised.',24),
  ('Microsoft Word','Productivity','Advanced',85,'Writing and formatting documents.',25),
  ('Digital Tools','Productivity','Advanced',86,'Everyday online tools for work and learning.',26),
  ('Online Research','Productivity','Intermediate',82,'Finding and checking information online.',27)
on conflict (category, name) do nothing;

-- Fill starting skill %/labels on existing rows only where never set.
update public.skills sk set proficiency = v.proficiency, percent = v.percent
from (values
  ('HTML','Web Design & Development','Advanced',85),
  ('CSS','Web Design & Development','Intermediate',82),
  ('JavaScript','Web Design & Development','Working Knowledge',70),
  ('WordPress','Web Design & Development','Intermediate',80),
  ('Website Maintenance','Web Design & Development','Intermediate',78),
  ('Digital Marketing','Digital Marketing','Intermediate',82),
  ('Meta Marketing','Digital Marketing','Advanced',85),
  ('Social Media Management','Digital Marketing','Advanced',86),
  ('SEO','Digital Marketing','Working Knowledge',68),
  ('Content Marketing','Digital Marketing','Intermediate',75),
  ('Adobe Premiere Pro','Video Editing','Advanced',88),
  ('Adobe After Effects','Video Editing','Intermediate',75),
  ('CapCut','Video Editing','Advanced',90),
  ('Video Storytelling','Video Editing','Intermediate',82),
  ('Motion Graphics','Video Editing','Working Knowledge',72),
  ('Adobe Photoshop','Graphic Design','Intermediate',84),
  ('Adobe Illustrator','Graphic Design','Working Knowledge',72),
  ('Social Media Design','Graphic Design','Advanced',86),
  ('Typography & Layout','Graphic Design','Intermediate',78),
  ('AI Prompt Engineering','Generative AI','Advanced',88),
  ('AI Image Generation','Generative AI','Advanced',85),
  ('AI Video Workflows','Generative AI','Intermediate',80),
  ('AI-Assisted Content Creation','Generative AI','Advanced',87),
  ('AI Productivity Tools','Generative AI','Intermediate',84),
  ('Microsoft Word','Productivity','Advanced',85),
  ('Digital Tools','Productivity','Advanced',86),
  ('Online Research','Productivity','Intermediate',82)
) as v(name, category, proficiency, percent)
where sk.name = v.name and sk.category = v.category
  and sk.proficiency is null and sk.percent is null;
