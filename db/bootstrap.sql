-- Review and apply only to the dedicated ContextBridge test project.
-- No message storage is provisioned until permission and consent tests pass.
begin;
create table public.workspace_preferences (
 owner_id uuid primary key references auth.users(id) on delete cascade,
 workspace_label text not null check (char_length(btrim(workspace_label)) between 1 and 60)
);
alter table public.workspace_preferences enable row level security;
revoke all on public.workspace_preferences from public, anon, authenticated;
grant select, insert, update, delete on public.workspace_preferences to authenticated;
create policy workspace_preferences_select on public.workspace_preferences for select to authenticated using ((select auth.uid()) = owner_id);
create policy workspace_preferences_insert on public.workspace_preferences for insert to authenticated with check ((select auth.uid()) = owner_id);
create policy workspace_preferences_update on public.workspace_preferences for update to authenticated using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
create policy workspace_preferences_delete on public.workspace_preferences for delete to authenticated using ((select auth.uid()) = owner_id);
commit;
