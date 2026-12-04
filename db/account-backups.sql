-- Account-bound encrypted snapshots. No plaintext chat storage.
create table public.account_backups (
 owner_id uuid primary key references auth.users(id) on delete cascade,
 revision uuid not null,
 envelope text not null check (char_length(envelope) between 100 and 4000000),
 updated_at timestamptz not null default now()
);
alter table public.account_backups enable row level security;
revoke all on public.account_backups from public, anon, authenticated;
grant select, insert, update, delete on public.account_backups to authenticated;
create policy backup_select on public.account_backups for select to authenticated using ((select auth.uid()) = owner_id);
create policy backup_insert on public.account_backups for insert to authenticated with check ((select auth.uid()) = owner_id);
create policy backup_update on public.account_backups for update to authenticated using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
create policy backup_delete on public.account_backups for delete to authenticated using ((select auth.uid()) = owner_id);
