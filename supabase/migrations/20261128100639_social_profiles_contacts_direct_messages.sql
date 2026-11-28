
create table public.profiles (
 user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
 username text not null unique check(username ~ '^[a-z0-9_]{3,30}$'),
 display_name text not null check(char_length(btrim(display_name)) between 1 and 80),
 discoverable boolean not null default true,
 created_at timestamptz not null default now()
);
create table public.contacts (
 id uuid primary key default gen_random_uuid(),
 sender_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 recipient_id uuid not null references auth.users(id) on delete cascade,
 status text not null default 'pending' check(status in ('pending','accepted')),
 created_at timestamptz not null default now(),
 check(sender_id<>recipient_id)
);
create unique index contacts_pair_unique on public.contacts(least(sender_id,recipient_id),greatest(sender_id,recipient_id));
create index contacts_sender_idx on public.contacts(sender_id);
create index contacts_recipient_idx on public.contacts(recipient_id);
create table public.direct_messages (
 id uuid primary key default gen_random_uuid(),
 sender_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 recipient_id uuid not null references auth.users(id) on delete cascade,
 body text not null check(body ~ '^lj-e2ee-v1\.[A-Za-z0-9_-]{16}\.[A-Za-z0-9_-]+$' and char_length(body) between 42 and 20000),
 attachment_name text check(attachment_name is null or attachment_name='Encrypted attachment'),
 created_at timestamptz not null default now(),
 check(sender_id<>recipient_id)
);
create index dm_sender_idx on public.direct_messages(sender_id,created_at desc);
create index dm_recipient_idx on public.direct_messages(recipient_id,created_at desc);
create function ledger_private.profile_visible(target uuid) returns boolean
language sql stable security definer set search_path='' as $$
 select ledger_private.is_account() and (target=auth.uid() or exists(select 1 from public.contacts c where (c.sender_id=auth.uid() and c.recipient_id=target) or (c.recipient_id=auth.uid() and c.sender_id=target)))
$$;
create function ledger_private.is_contact(target uuid) returns boolean
language sql stable security definer set search_path='' as $$
 select ledger_private.is_account() and exists(select 1 from public.contacts c where c.status='accepted' and ((c.sender_id=auth.uid() and c.recipient_id=target) or (c.recipient_id=auth.uid() and c.sender_id=target)))
$$;
create function ledger_private.contact_target(target uuid) returns boolean
language sql stable security definer set search_path='' as $$
 select ledger_private.is_account() and target<>auth.uid() and exists(select 1 from public.profiles p where p.user_id=target and p.discoverable) and exists(select 1 from public.profiles p where p.user_id=auth.uid())
$$;
create function ledger_private.find_username(handle text) returns table(user_id uuid,username text,display_name text)
language sql stable security definer set search_path='' as $$
 select p.user_id,p.username,p.display_name from public.profiles p
 where ledger_private.is_account() and p.username=lower(btrim(handle)) and p.discoverable and p.user_id<>auth.uid()
$$;
create function public.find_username(handle text) returns table(user_id uuid,username text,display_name text)
language sql stable security invoker set search_path='' as $$
 select * from ledger_private.find_username(handle)
$$;
create function ledger_private.direct_attachment_allowed(object_name text,writing boolean) returns boolean
language sql stable security definer set search_path='' as $$
 select ledger_private.is_account() and exists(select 1 from public.direct_messages m where m.id::text=object_name and m.attachment_name is not null and ((writing and m.sender_id=auth.uid() and ledger_private.is_contact(m.recipient_id)) or (not writing and (m.sender_id=auth.uid() or m.recipient_id=auth.uid()))))
$$;
revoke all on function ledger_private.profile_visible(uuid),ledger_private.is_contact(uuid),ledger_private.contact_target(uuid),ledger_private.find_username(text),ledger_private.direct_attachment_allowed(text,boolean),public.find_username(text) from public,anon,authenticated;
grant execute on function ledger_private.profile_visible(uuid),ledger_private.is_contact(uuid),ledger_private.contact_target(uuid),ledger_private.find_username(text),ledger_private.direct_attachment_allowed(text,boolean),public.find_username(text) to authenticated;
alter table public.profiles enable row level security;
alter table public.contacts enable row level security;
alter table public.direct_messages enable row level security;
revoke all on public.profiles,public.contacts,public.direct_messages from public,anon,authenticated;
grant select on public.profiles to authenticated;
grant insert(username,display_name,discoverable),update(username,display_name,discoverable) on public.profiles to authenticated;
grant select,delete on public.contacts to authenticated;
grant insert(recipient_id),update(status) on public.contacts to authenticated;
grant select on public.direct_messages to authenticated;
grant insert(recipient_id,body,attachment_name) on public.direct_messages to authenticated;
create policy profiles_read on public.profiles for select to authenticated using(ledger_private.profile_visible(user_id));
create policy profiles_create on public.profiles for insert to authenticated with check(ledger_private.is_account() and user_id=(select auth.uid()));
create policy profiles_edit on public.profiles for update to authenticated using(ledger_private.is_account() and user_id=(select auth.uid())) with check(ledger_private.is_account() and user_id=(select auth.uid()));
create policy contacts_read on public.contacts for select to authenticated using(ledger_private.is_account() and (sender_id=(select auth.uid()) or recipient_id=(select auth.uid())));
create policy contacts_send on public.contacts for insert to authenticated with check(sender_id=(select auth.uid()) and status='pending' and ledger_private.contact_target(recipient_id));
create policy contacts_accept on public.contacts for update to authenticated using(ledger_private.is_account() and recipient_id=(select auth.uid()) and status='pending') with check(ledger_private.is_account() and recipient_id=(select auth.uid()) and status='accepted');
create policy contacts_remove on public.contacts for delete to authenticated using(ledger_private.is_account() and (sender_id=(select auth.uid()) or recipient_id=(select auth.uid())));
create policy dm_read on public.direct_messages for select to authenticated using(ledger_private.is_account() and (sender_id=(select auth.uid()) or recipient_id=(select auth.uid())));
create policy dm_send on public.direct_messages for insert to authenticated with check(sender_id=(select auth.uid()) and ledger_private.is_contact(recipient_id));
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('direct-attachments','direct-attachments',false,10485788,array['application/octet-stream']);
create policy direct_attachment_insert on storage.objects for insert to authenticated with check(bucket_id='direct-attachments' and ledger_private.direct_attachment_allowed(name,true));
create policy direct_attachment_read on storage.objects for select to authenticated using(bucket_id='direct-attachments' and ledger_private.direct_attachment_allowed(name,false));

