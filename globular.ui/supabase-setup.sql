-- Globular: Supabase Database Setup
-- Run this in the Supabase SQL Editor

-- Enable UUID generation
create extension if not exists "uuid-ossp";

-- Users table (secret key auth)
create table public.users (
  id uuid primary key default uuid_generate_v4(),
  name text not null unique,
  secret_key text not null,
  created_at timestamptz not null default now()
);

-- Locations (pins) table
create table public.locations (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  lat float8 not null,
  lng float8 not null,
  type text not null check (type in ('past', 'upcoming', 'dream', 'idea', 'custom')),
  emoji text,
  description text default '',
  user_id uuid not null references public.users(id) on delete cascade,
  tags text[] default '{}',
  image_url text,
  upcoming_date text,
  visited_start text,
  visited_end text,
  upvotes integer default 0,
  created_at timestamptz not null default now()
);

-- Indexes
create index idx_locations_user_id on public.locations(user_id);
create index idx_locations_type on public.locations(type);

-- Enable RLS
alter table public.users enable row level security;
alter table public.locations enable row level security;

-- Permissive policies (auth is app-level via secret key, not Supabase Auth)
create policy "anon_read_users" on public.users
  for select using (true);

create policy "anon_read_locations" on public.locations
  for select using (true);

create policy "anon_insert_locations" on public.locations
  for insert with check (true);

create policy "anon_update_locations" on public.locations
  for update using (true);

create policy "anon_delete_locations" on public.locations
  for delete using (true);

-- Seed users (REPLACE these secret keys with your own!)
insert into public.users (name, secret_key) values
  ('Ryan', 'REPLACE_WITH_YOUR_SECRET_KEY'),
  ('Partner', 'REPLACE_WITH_PARTNER_SECRET_KEY');

-- ============================================
-- STORAGE SETUP (run in Supabase Dashboard)
-- ============================================
-- 1. Go to Storage > Create new bucket
-- 2. Name: "pin-images", Public bucket: ON
-- 3. Add these policies in Storage > Policies:

-- Policy: Allow public read
-- Target: SELECT
-- Expression: true

-- Policy: Allow authenticated upload
-- Target: INSERT  
-- Expression: true

-- Policy: Allow owner delete
-- Target: DELETE
-- Expression: true

-- Migration for existing database:
-- ALTER TABLE public.locations ADD COLUMN image_url text;
-- ALTER TABLE public.locations ADD COLUMN emoji text;
-- ALTER TABLE public.locations DROP CONSTRAINT locations_type_check;
-- ALTER TABLE public.locations ADD CONSTRAINT locations_type_check CHECK (type in ('past', 'upcoming', 'dream', 'idea', 'custom'));
-- CREATE POLICY "anon_update_locations" ON public.locations FOR UPDATE USING (true);
