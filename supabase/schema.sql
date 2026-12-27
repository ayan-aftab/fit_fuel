-- FitFuel: run once in Supabase > SQL Editor
create table if not exists profiles(id uuid primary key references auth.users on delete cascade, name text not null default '', lang text default 'en', fit jsonb, created_at timestamptz default now());
create table if not exists weight_logs(id uuid primary key default gen_random_uuid(), user_id uuid not null default auth.uid() references auth.users on delete cascade, date date not null, weight numeric(5,1) not null check (weight between 20 and 400), unique(user_id,date));
create table if not exists food_logs(id uuid primary key default gen_random_uuid(), user_id uuid not null default auth.uid() references auth.users on delete cascade, date date not null, meal text default 'snack', name text not null, kcal int not null, protein numeric(5,1) default 0, carb numeric(5,1) default 0, fat numeric(5,1) default 0, created_at timestamptz default now());
create table if not exists water_logs(id uuid primary key default gen_random_uuid(), user_id uuid not null default auth.uid() references auth.users on delete cascade, date date not null, glasses int not null default 0 check (glasses between 0 and 40), unique(user_id,date));
create table if not exists workout_logs(id uuid primary key default gen_random_uuid(), user_id uuid not null default auth.uid() references auth.users on delete cascade, date date not null, day_idx int default 0, exercises int default 0, minutes int default 0, unique(user_id,date));
create table if not exists reminders(id uuid primary key default gen_random_uuid(), user_id uuid not null default auth.uid() references auth.users on delete cascade, kind text not null, label text default '', time text not null, on_ boolean default true);
create table if not exists push_subscriptions(id uuid primary key default gen_random_uuid(), user_id uuid not null default auth.uid() references auth.users on delete cascade, endpoint text unique not null, p256dh text not null, auth text not null, tz_offset int default 0);
do $$ declare t text; begin
 foreach t in array array['profiles','weight_logs','food_logs','water_logs','workout_logs','reminders','push_subscriptions'] loop
  execute format('alter table %I enable row level security',t);
  execute format('create policy "own rows" on %I for all using (%s = auth.uid()) with check (%s = auth.uid())',t,case when t='profiles' then 'id' else 'user_id' end,case when t='profiles' then 'id' else 'user_id' end);
 end loop; end $$;
