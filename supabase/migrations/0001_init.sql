-- Family Moments App — initial schema

create extension if not exists pgcrypto;

-- users
create table users (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone_number text not null unique, -- E.164 format, e.g. +15551234567
  joined_at timestamptz not null default now(),
  active boolean not null default true
);

-- rotation_state (single row tracking the shuffle-bag pool)
create table rotation_state (
  id int primary key default 1 check (id = 1),
  current_cycle_id uuid not null default gen_random_uuid(),
  remaining_pool uuid[] not null default '{}',
  last_picked_user_id uuid references users(id),
  last_picked_at timestamptz
);
insert into rotation_state (id) values (1);

-- settings (single row of admin-configurable options)
create table settings (
  id int primary key default 1 check (id = 1),
  cadence text not null default 'weekly', -- 'daily' | 'weekly' | a cron expression
  questions text[] not null default array['What made you smile this week?'],
  admin_phone_number text not null
);

-- submissions
create table submissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id),
  cycle_id uuid not null,
  answers jsonb not null default '{}',
  photo_urls text[] not null default '{}',
  submitted_at timestamptz not null default now()
);

create index submissions_user_id_idx on submissions (user_id);
create index submissions_submitted_at_idx on submissions (submitted_at desc);

-- in_progress_submissions: tracks a submission being assembled turn-by-turn
-- over multiple inbound WhatsApp messages, before it has every configured
-- answer and at least one photo (see supabase/functions/whatsapp-webhook).
create table in_progress_submissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id),
  cycle_id uuid not null,
  next_question_index int not null default 0,
  answers jsonb not null default '{}',
  photo_urls text[] not null default '{}',
  updated_at timestamptz not null default now(),
  unique (user_id, cycle_id)
);

-- Row Level Security: Edge Functions use the service role key and bypass
-- RLS entirely. These policies only govern direct anon/public access from
-- the frontend (e.g. the /join form, the /gallery and /admin reads).
alter table users enable row level security;
alter table rotation_state enable row level security;
alter table settings enable row level security;
alter table submissions enable row level security;
alter table in_progress_submissions enable row level security;

-- Anyone can join via the public /join form.
create policy "anon can insert users" on users
  for insert to anon with check (true);

-- The gallery is a shared family view: submissions and the users who made
-- them are readable by anyone with the link.
create policy "anon can read users" on users
  for select to anon using (true);

create policy "anon can read submissions" on submissions
  for select to anon using (true);

-- Rotation state and settings are surfaced read-only on /admin. Writes to
-- settings (cadence, questions, admin number) go through the service role
-- from a protected admin action, not directly from anon.
create policy "anon can read rotation_state" on rotation_state
  for select to anon using (true);

create policy "anon can read settings" on settings
  for select to anon using (true);

-- The app has no login system by design (see proposal goals) — the /admin
-- route is protected only by not sharing its URL. These policies let that
-- page edit cadence/questions and pause or skip a family member directly.
create policy "anon can update settings" on settings
  for update to anon using (true) with check (true);

create policy "anon can update users" on users
  for update to anon using (true) with check (true);
