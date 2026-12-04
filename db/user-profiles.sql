-- Dedicated Bubbli profile table. No conversation data is persisted here.
begin;
create table public.user_profiles (
 owner_id uuid primary key references auth.users(id) on delete cascade,
 username text not null check (username ~ '^[A-Za-z0-9_]{3,24}$'),
 display_name text not null check (char_length(btrim(display_name)) between 1 and 60),
 avatar_style text not null default 'sparkle' check (avatar_style in ('sparkle','cat','bear','rabbit','flower','planet','heart','initials')),
 avatar_color text not null default 'lavender' check (avatar_color in ('lavender','blue','mint','peach','rose','gold'))
);
create unique index user_profiles_username_ci on public.user_profiles(lower(username));
alter table public.user_profiles enable row level security;
revoke all on public.user_profiles from public, anon, authenticated;
grant select, insert, update on public.user_profiles to authenticated;
create policy profiles_select on public.user_profiles for select to authenticated using ((select auth.uid()) = owner_id);
create policy profiles_insert on public.user_profiles for insert to authenticated with check ((select auth.uid()) = owner_id);
create policy profiles_update on public.user_profiles for update to authenticated using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
commit;