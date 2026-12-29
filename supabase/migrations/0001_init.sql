-- Bulker — Postgres schema for Supabase (v1, phase 1)
-- Rules: RLS ON for every table, owner-only rows, private storage bucket for progress photos.
-- Apply order: extensions -> enums -> tables -> indexes -> triggers -> RLS -> storage.

create extension if not exists "pgcrypto";

-- ---------- enums ----------
do $$ begin
  create type sex_t as enum ('male','female');
  create type activity_t as enum ('sedentary','light','moderate','high','very_high');
  create type place_t as enum ('gym','home');
  create type plan_kind_t as enum ('full_body','upper_lower','ppl');
  create type session_state_t as enum ('in_progress','completed','abandoned');
  create type meal_source_t as enum ('manual','saved','quick');
  create type step_source_t as enum ('health_connect','pedometer','manual');
  create type photo_kind_t as enum ('face','front','back');
exception when duplicate_object then null; end $$;

-- ---------- profiles ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null,
  sex sex_t not null,
  birth_date date not null,
  height_cm numeric(5,1) not null check (height_cm between 120 and 230),
  start_weight_kg numeric(5,1) not null check (start_weight_kg between 30 and 300),
  target_weight_kg numeric(5,1) not null check (target_weight_kg between 30 and 300),
  activity activity_t not null default 'moderate',
  experience_months int not null default 0 check (experience_months >= 0),
  training_days smallint[] not null default '{1,3,5}',
  place place_t not null default 'gym',
  injuries text,
  conditions text,
  language text not null default 'ar' check (language in ('ar','en')),
  current_plan_id uuid,
  onboarding_done boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- plans / days / exercises ----------
create table if not exists public.plans (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name_ar text not null,
  name_en text not null,
  kind plan_kind_t not null,
  days_per_week smallint not null,
  level text not null check (level in ('beginner','intermediate','advanced')),
  is_builtin boolean not null default true,
  owner_id uuid references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.plan_days (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.plans(id) on delete cascade,
  day_index smallint not null,
  title_ar text not null,
  is_rest boolean not null default false,
  unique (plan_id, day_index)
);

-- Exercise catalogue. id mirrors RepDB exercise ids when the dataset is imported;
-- source marks where the row came from so RepDB rows can be refreshed separately.
create table if not exists public.exercises (
  id text primary key,
  name_ar text not null,
  name_en text not null,
  primary_muscle text not null,
  equipment text[] not null default '{}',
  source text not null default 'repdb' check (source in ('repdb','custom')),
  image_start_url text,
  image_peak_url text,
  instructions_ar text
);

create table if not exists public.plan_exercises (
  id uuid primary key default gen_random_uuid(),
  plan_day_id uuid not null references public.plan_days(id) on delete cascade,
  exercise_id text not null references public.exercises(id),
  position smallint not null,
  sets smallint not null check (sets between 1 and 10),
  rep_min smallint not null,
  rep_max smallint not null,
  target_rir numeric(3,1) not null check (target_rir between 0 and 5),
  rest_seconds int not null default 120,
  load_step_kg numeric(4,1) not null default 2.5,
  is_substitute boolean not null default false,
  unique (plan_day_id, position),
  check (rep_max >= rep_min)
);

-- ---------- training logs ----------
create table if not exists public.workout_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  plan_day_id uuid references public.plan_days(id) on delete set null,
  session_date date not null default current_date,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  state session_state_t not null default 'in_progress',
  note text,
  created_at timestamptz not null default now()
);
create index if not exists workout_sessions_user_date_idx on public.workout_sessions (user_id, session_date desc);

create table if not exists public.set_logs (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.workout_sessions(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  exercise_id text not null references public.exercises(id),
  set_index smallint not null check (set_index between 1 and 20),
  weight_kg numeric(5,1) not null check (weight_kg >= 0),
  reps smallint not null check (reps between 0 and 100),
  rir numeric(3,1) check (rir between 0 and 10),
  completed boolean not null default true,
  logged_at timestamptz not null default now(),
  unique (session_id, exercise_id, set_index)
);
create index if not exists set_logs_user_exercise_idx on public.set_logs (user_id, exercise_id, logged_at desc);

-- ---------- body metrics ----------
create table if not exists public.weight_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  log_date date not null default current_date,
  weight_kg numeric(5,1) not null check (weight_kg between 25 and 300),
  note text,
  created_at timestamptz not null default now(),
  unique (user_id, log_date)
);

create table if not exists public.step_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  log_date date not null default current_date,
  steps int not null check (steps >= 0),
  source step_source_t not null default 'manual',
  created_at timestamptz not null default now(),
  unique (user_id, log_date)
);

-- ---------- nutrition ----------
create table if not exists public.meal_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name_ar text not null,
  kcal int not null check (kcal >= 0),
  protein_g numeric(5,1) not null default 0,
  carbs_g numeric(5,1) not null default 0,
  fat_g numeric(5,1) not null default 0,
  is_quick boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.meal_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  log_date date not null default current_date,
  meal_item_id uuid references public.meal_items(id) on delete set null,
  name_ar text not null,
  kcal int not null check (kcal >= 0),
  protein_g numeric(5,1) not null default 0,
  source meal_source_t not null default 'manual',
  logged_at timestamptz not null default now()
);
create index if not exists meal_logs_user_date_idx on public.meal_logs (user_id, log_date);

create table if not exists public.water_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  log_date date not null default current_date,
  amount_ml int not null check (amount_ml between 1 and 5000),
  logged_at timestamptz not null default now()
);
create index if not exists water_logs_user_date_idx on public.water_logs (user_id, log_date);

-- ---------- progress photos (private) ----------
create table if not exists public.progress_photos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind photo_kind_t not null,
  storage_path text not null,
  taken_on date not null default current_date,
  created_at timestamptz not null default now()
);

create table if not exists public.coaching_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  body_ar text not null,
  rule_key text not null,
  shown_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.user_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  workout_reminder boolean not null default true,
  water_reminder boolean not null default true,
  water_interval_minutes int not null default 120 check (water_interval_minutes >= 30),
  quiet_hours_start time not null default '23:00',
  quiet_hours_end time not null default '07:00',
  weekly_review boolean not null default true,
  updated_at timestamptz not null default now()
);

-- ---------- triggers ----------
create or replace function public.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

drop trigger if exists profiles_touch on public.profiles;
create trigger profiles_touch before update on public.profiles
for each row execute function public.touch_updated_at();

-- create a profile + settings row on signup
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.user_settings (user_id) values (new.id) on conflict do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

-- ---------- RLS ----------
alter table public.profiles          enable row level security;
alter table public.workout_sessions  enable row level security;
alter table public.set_logs          enable row level security;
alter table public.weight_logs       enable row level security;
alter table public.step_logs         enable row level security;
alter table public.meal_items        enable row level security;
alter table public.meal_logs         enable row level security;
alter table public.water_logs        enable row level security;
alter table public.progress_photos   enable row level security;
alter table public.coaching_messages enable row level security;
alter table public.user_settings     enable row level security;
-- catalogue tables are read-only for clients; writes happen with the service role only
alter table public.plans             enable row level security;
alter table public.plan_days         enable row level security;
alter table public.plan_exercises    enable row level security;
alter table public.exercises         enable row level security;

create policy "own profile" on public.profiles
  for all using (auth.uid() = id) with check (auth.uid() = id);

do $$
declare t text;
begin
  foreach t in array array['workout_sessions','set_logs','weight_logs','step_logs','meal_items','meal_logs','water_logs','progress_photos','coaching_messages']
  loop
    execute format('drop policy if exists "own rows" on public.%I', t);
    execute format('create policy "own rows" on public.%I for all using (auth.uid() = user_id) with check (auth.uid() = user_id)', t);
  end loop;
end $$;

create policy "own settings" on public.user_settings
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "read builtin plans" on public.plans for select using (is_builtin or owner_id = auth.uid());
create policy "read plan days"     on public.plan_days for select using (true);
create policy "read plan exercises" on public.plan_exercises for select using (true);
create policy "read exercises"     on public.exercises for select using (true);

-- ---------- storage: private bucket for progress photos ----------
insert into storage.buckets (id, name, public) values ('progress-photos','progress-photos', false)
on conflict (id) do nothing;

drop policy if exists "own photo files" on storage.objects;
create policy "own photo files" on storage.objects for all
  using (bucket_id = 'progress-photos' and owner = auth.uid())
  with check (bucket_id = 'progress-photos' and owner = auth.uid());

-- ---------- seed: builtin plans (Upper/Lower model from the research doc) ----------
insert into public.plans (slug, name_ar, name_en, kind, days_per_week, level) values
  ('upper_lower','علوي / سفلي','Upper / Lower','upper_lower',4,'intermediate'),
  ('full_body','جسم كامل','Full Body','full_body',3,'beginner'),
  ('ppl','Push / Pull / Legs','Push / Pull / Legs','ppl',3,'intermediate')
on conflict (slug) do nothing;

insert into public.plan_days (plan_id, day_index, title_ar, is_rest)
select p.id, v.day_index, v.title_ar, v.is_rest
from public.plans p
join (values (1,'علوي (أ)',false),(2,'سفلي (أ)',false),(3,'راحة',true),(4,'علوي (ب)',false),(5,'سفلي (ب)',false),(6,'راحة',true),(7,'راحة',true)) as v(day_index,title_ar,is_rest) on true
where p.slug = 'upper_lower'
on conflict (plan_id, day_index) do nothing;

-- ---------- app_state: the mirror for what has no table yet ----------
-- The phone keeps a dozen small keys (language, reminder prefs, water presets,
-- the last Health Connect reading, the picked plan's id). Each one is mirrored
-- here as-is so a wipe or a new phone can restore it, and so a key that grows a
-- real table later can be migrated out without losing what was written before.
-- Nothing else may read it: the policy is the same owner-only rule as the rest.
create table if not exists public.app_state (
  user_id uuid not null references auth.users(id) on delete cascade,
  key text not null,
  value jsonb,
  updated_at timestamptz not null default now(),
  primary key (user_id, key)
);

alter table public.app_state enable row level security;

drop policy if exists "own state" on public.app_state;
create policy "own state" on public.app_state
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop trigger if exists app_state_touch on public.app_state;
create trigger app_state_touch before update on public.app_state
for each row execute function public.touch_updated_at();

-- ---------- API grants ----------
-- The project is created with "grant API access to new tables automatically" on, but
-- the migration must not depend on a dashboard toggle: without these grants PostgREST
-- answers 401/403 before RLS is ever consulted, and the app would look broken with no
-- error in the database. RLS still decides which rows each role may see.
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant select on public.plans, public.plan_days, public.plan_exercises, public.exercises to authenticated;
grant select on public.exercises to anon;
revoke all on public.app_state from anon;
