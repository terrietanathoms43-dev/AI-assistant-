-- Chunked encrypted account sync. Existing v1/v2 backups stay readable.
alter table public.account_backups add column if not exists chunk_count integer, add column if not exists envelope_chars integer, add column if not exists envelope_sha256 text;
alter table public.account_backups add constraint account_backups_chunk_manifest_check check ((chunk_count is null and envelope_chars is null and envelope_sha256 is null) or (chunk_count is not null and chunk_count between 1 and 80 and envelope_chars is not null and envelope_chars between 100 and 80000000 and envelope_sha256 is not null and envelope_sha256 ~ '^[a-f0-9]{64}$' and envelope=repeat('0',100)));
create table public.account_backup_parts (
 owner_id uuid not null references auth.users(id) on delete cascade,
 revision uuid not null,
 part integer not null check (part between 0 and 79),
 ciphertext text not null check (char_length(ciphertext) between 1 and 1000000),
 created_at timestamptz not null default now(),
 primary key(owner_id,revision,part)
);
alter table public.account_backup_parts enable row level security;
revoke all on public.account_backup_parts from public,anon,authenticated;
grant select,insert,delete on public.account_backup_parts to authenticated;
create policy backup_parts_select on public.account_backup_parts for select to authenticated using ((select auth.uid())=owner_id);
create policy backup_parts_insert on public.account_backup_parts for insert to authenticated with check ((select auth.uid())=owner_id);
create policy backup_parts_delete on public.account_backup_parts for delete to authenticated using ((select auth.uid())=owner_id);
create function public.commit_account_backup(p_revision uuid,p_expected uuid,p_count integer,p_chars integer,p_sha text) returns boolean
language plpgsql security invoker set search_path='' as $$
declare u uuid:=auth.uid(); old_rev uuid; n integer; chars bigint; lo integer; hi integer;
begin
 if u is null or p_revision is null or p_revision=p_expected or p_count is null or p_count not between 1 and 80 or p_chars is null or p_chars not between 100 and 80000000 or p_sha is null or p_sha !~ '^[a-f0-9]{64}$' then raise exception 'Invalid backup manifest'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(u::text,0));
 select revision into old_rev from public.account_backups where owner_id=u for update;
 if old_rev is distinct from p_expected then return false; end if;
 select count(*),coalesce(sum(char_length(ciphertext)),0),min(part),max(part) into n,chars,lo,hi from public.account_backup_parts where owner_id=u and revision=p_revision;
 if n<>p_count or chars<>p_chars or lo<>0 or hi<>p_count-1 then raise exception 'Incomplete backup'; end if;
 if old_rev is null then
  insert into public.account_backups(owner_id,revision,envelope,chunk_count,envelope_chars,envelope_sha256,updated_at) values(u,p_revision,repeat('0',100),p_count,p_chars,p_sha,now());
 else
  update public.account_backups set revision=p_revision,envelope=repeat('0',100),chunk_count=p_count,envelope_chars=p_chars,envelope_sha256=p_sha,updated_at=now() where owner_id=u and revision=old_rev;
  delete from public.account_backup_parts where owner_id=u and revision=old_rev;
 end if;
 delete from public.account_backup_parts where owner_id=u and revision<>p_revision and created_at<now()-interval '1 day';
 return true;
end $$;
create function public.delete_account_backup(p_expected uuid) returns boolean
language plpgsql security invoker set search_path='' as $$
declare u uuid:=auth.uid(); old_rev uuid;
begin
 if u is null or p_expected is null then return false; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(u::text,0));
 select revision into old_rev from public.account_backups where owner_id=u for update;
 if old_rev is distinct from p_expected then return false; end if;
 delete from public.account_backups where owner_id=u and revision=p_expected;
 delete from public.account_backup_parts where owner_id=u;
 return true;
end $$;
revoke all on function public.commit_account_backup(uuid,uuid,integer,integer,text) from public,anon;
grant execute on function public.commit_account_backup(uuid,uuid,integer,integer,text) to authenticated;
revoke all on function public.delete_account_backup(uuid) from public,anon;
grant execute on function public.delete_account_backup(uuid) to authenticated;
