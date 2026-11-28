
create schema ledger_private;
revoke all on schema ledger_private from public, anon, authenticated;
grant usage on schema ledger_private to authenticated;

create table public.ledgers (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 name text not null check(char_length(btrim(name)) between 1 and 120),
 created_at timestamptz not null default now()
);
create index ledgers_owner_idx on public.ledgers(owner_id);
create table public.ledger_members (
 ledger_id uuid not null references public.ledgers(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 access_level text not null check(access_level in ('viewer','editor')),
 primary key(ledger_id,user_id)
);
create index ledger_members_user_idx on public.ledger_members(user_id);
create table public.ledger_contents (
 ledger_id uuid primary key references public.ledgers(id) on delete cascade,
 content jsonb not null default '{"version":2,"records":[],"notes":[]}'::jsonb,
 revision bigint not null default 1 check(revision>0),
 updated_at timestamptz not null default now(),
 check (jsonb_typeof(content)='object' and content->'version'='2'::jsonb and content ? 'records' and content ? 'notes' and jsonb_typeof(content->'records')='array' and jsonb_typeof(content->'notes')='array' and octet_length(content::text)<=10000000),
 check (jsonb_array_length(content->'records')<=5000 and jsonb_array_length(content->'notes')<=5000)
);
create table public.ledger_access_requests (
 ledger_id uuid not null references public.ledgers(id) on delete cascade,
 requester_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 requested_level text not null check(requested_level in ('viewer','editor')),
 created_at timestamptz not null default now(),
 primary key(ledger_id,requester_id)
);
create index ledger_requests_requester_idx on public.ledger_access_requests(requester_id);
create table public.ledger_messages (
 id uuid primary key default gen_random_uuid(),
 ledger_id uuid not null references public.ledgers(id) on delete cascade,
 sender_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 recipient_id uuid not null references auth.users(id) on delete cascade,
 body text not null check(char_length(btrim(body)) between 1 and 20000),
 created_at timestamptz not null default now(),
 check(sender_id<>recipient_id)
);
create index ledger_messages_sender_idx on public.ledger_messages(sender_id,created_at desc);
create index ledger_messages_recipient_idx on public.ledger_messages(recipient_id,created_at desc);
create index ledger_messages_ledger_idx on public.ledger_messages(ledger_id);
create table public.ledger_audit (
 id bigint generated always as identity primary key,
 ledger_id uuid not null references public.ledgers(id) on delete cascade,
 actor_id uuid references auth.users(id) on delete set null,
 event_type text not null,
 created_at timestamptz not null default now()
);
create index ledger_audit_ledger_idx on public.ledger_audit(ledger_id,created_at desc);

create function ledger_private.is_account() returns boolean
 language sql stable security invoker set search_path='' as $$
 select auth.uid() is not null and coalesce(auth.jwt()->>'is_anonymous','false')='false'
 $$;
create function ledger_private.owns(target uuid) returns boolean
 language sql stable security definer set search_path='' as $$
 select ledger_private.is_account() and exists(select 1 from public.ledgers l where l.id=target and l.owner_id=auth.uid())
 $$;
create function ledger_private.can_read(target uuid) returns boolean
 language sql stable security definer set search_path='' as $$
 select ledger_private.is_account() and (ledger_private.owns(target) or exists(select 1 from public.ledger_members m where m.ledger_id=target and m.user_id=auth.uid()))
 $$;
create function ledger_private.can_edit(target uuid) returns boolean
 language sql stable security definer set search_path='' as $$
 select ledger_private.is_account() and (ledger_private.owns(target) or exists(select 1 from public.ledger_members m where m.ledger_id=target and m.user_id=auth.uid() and m.access_level='editor'))
 $$;
create function ledger_private.can_message(target uuid, recipient uuid) returns boolean
 language sql stable security definer set search_path='' as $$
 select ledger_private.can_read(target) and recipient<>auth.uid() and (exists(select 1 from public.ledgers l where l.id=target and l.owner_id=recipient) or exists(select 1 from public.ledger_members m where m.ledger_id=target and m.user_id=recipient))
 $$;
revoke all on all functions in schema ledger_private from public, anon, authenticated;
grant execute on function ledger_private.is_account(), ledger_private.owns(uuid), ledger_private.can_read(uuid),ledger_private.can_edit(uuid),ledger_private.can_message(uuid,uuid) to authenticated;

alter table public.ledgers enable row level security;
alter table public.ledger_members enable row level security;
alter table public.ledger_contents enable row level security;
alter table public.ledger_access_requests enable row level security;
alter table public.ledger_messages enable row level security;
alter table public.ledger_audit enable row level security;

revoke all on public.ledgers,public.ledger_members,public.ledger_contents,public.ledger_access_requests,public.ledger_messages,public.ledger_audit from public,anon,authenticated;
grant select,delete on public.ledgers to authenticated;
grant insert(name) ,update(name) on public.ledgers to authenticated;
grant select,delete on public.ledger_members to authenticated;
grant insert(ledger_id,user_id,access_level),update(access_level) on public.ledger_members to authenticated;
grant select on public.ledger_contents to authenticated;
grant update(content,revision) on public.ledger_contents to authenticated;
grant select,delete on public.ledger_access_requests to authenticated;
grant insert(ledger_id,requested_level) on public.ledger_access_requests to authenticated;
grant select on public.ledger_messages to authenticated;
grant insert(ledger_id,recipient_id,body) on public.ledger_messages to authenticated;
grant select on public.ledger_audit to authenticated;

create policy ledgers_read on public.ledgers for select to authenticated using(ledger_private.can_read(id));
create policy ledgers_create on public.ledgers for insert to authenticated with check(ledger_private.is_account() and owner_id=(select auth.uid()));
create policy ledgers_rename on public.ledgers for update to authenticated using(ledger_private.owns(id)) with check(ledger_private.owns(id));
create policy ledgers_delete on public.ledgers for delete to authenticated using(ledger_private.owns(id));
create policy members_read on public.ledger_members for select to authenticated using(ledger_private.is_account() and (user_id=(select auth.uid()) or ledger_private.owns(ledger_id)));
create policy members_create on public.ledger_members for insert to authenticated with check(ledger_private.owns(ledger_id) and user_id<>(select auth.uid()));
create policy members_change on public.ledger_members for update to authenticated using(ledger_private.owns(ledger_id)) with check(ledger_private.owns(ledger_id) and user_id<>(select auth.uid()));
create policy members_remove on public.ledger_members for delete to authenticated using(ledger_private.owns(ledger_id) or (ledger_private.is_account() and user_id=(select auth.uid())));
create policy contents_read on public.ledger_contents for select to authenticated using(ledger_private.can_read(ledger_id));
create policy contents_edit on public.ledger_contents for update to authenticated using(ledger_private.can_edit(ledger_id)) with check(ledger_private.can_edit(ledger_id));
create policy requests_read on public.ledger_access_requests for select to authenticated using(ledger_private.is_account() and (requester_id=(select auth.uid()) or ledger_private.owns(ledger_id)));
create policy requests_create on public.ledger_access_requests for insert to authenticated with check(ledger_private.is_account() and requester_id=(select auth.uid()) and not ledger_private.owns(ledger_id));
create policy requests_delete on public.ledger_access_requests for delete to authenticated using(ledger_private.is_account() and (requester_id=(select auth.uid()) or ledger_private.owns(ledger_id)));
create policy messages_read on public.ledger_messages for select to authenticated using(ledger_private.is_account() and (sender_id=(select auth.uid()) or recipient_id=(select auth.uid())));
create policy messages_send on public.ledger_messages for insert to authenticated with check(ledger_private.is_account() and sender_id=(select auth.uid()) and ledger_private.can_message(ledger_id,recipient_id));
create policy audit_read on public.ledger_audit for select to authenticated using(ledger_private.owns(ledger_id));

create function ledger_private.init_ledger() returns trigger
 language plpgsql security definer set search_path='' as $$
 begin
 insert into public.ledger_contents(ledger_id) values(new.id);
 return new;
 end $$;
create trigger ledger_init after insert on public.ledgers for each row execute function ledger_private.init_ledger();
create function ledger_private.check_revision() returns trigger
 language plpgsql security invoker set search_path='' as $$
 begin
 if new.revision<>old.revision+1 then raise exception 'Stale ledger revision' using errcode='40001'; end if;
 new.updated_at=now(); return new;
 end $$;
create trigger content_revision before update on public.ledger_contents for each row execute function ledger_private.check_revision();
create function ledger_private.audit_change() returns trigger
 language plpgsql security definer set search_path='' as $$
 declare target uuid;
 begin
 if tg_table_name='ledgers' then target=new.id;
 elsif tg_op='DELETE' then target=old.ledger_id;
 else target=new.ledger_id;
 end if;
 if exists(select 1 from public.ledgers where id=target) then
 insert into public.ledger_audit(ledger_id,actor_id,event_type) values(target,auth.uid(),tg_table_name||':'||lower(tg_op));
 end if;
 return null;
 end $$;
create trigger audit_ledger after insert or update on public.ledgers for each row execute function ledger_private.audit_change();
create trigger audit_content after update on public.ledger_contents for each row execute function ledger_private.audit_change();
create trigger audit_members after insert or update or delete on public.ledger_members for each row execute function ledger_private.audit_change();
create trigger audit_requests after insert or delete on public.ledger_access_requests for each row execute function ledger_private.audit_change();
revoke all on function ledger_private.init_ledger(),ledger_private.check_revision(),ledger_private.audit_change() from public,anon,authenticated;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('ledger-attachments','ledger-attachments',false,10485760,array['application/pdf','image/png','image/jpeg','image/webp']);
-- No storage access policies yet: attachment uploads/downloads intentionally denied until security tests and message-to-object authorization are implemented.

