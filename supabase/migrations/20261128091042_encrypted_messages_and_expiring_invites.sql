
-- All new messages must use a versioned encrypted envelope; never store filenames in plaintext.
alter table public.ledger_messages add constraint encrypted_message_format check (
 body ~ '^lj-e2ee-v1\.[A-Za-z0-9_-]{16}\.[A-Za-z0-9_-]+$'
 and char_length(body) between 42 and 20000
);
alter table public.ledger_messages add constraint encrypted_attachment_marker check (attachment_name is null or attachment_name='Encrypted attachment');
update storage.buckets set file_size_limit=10485788,allowed_mime_types=array['application/octet-stream'] where id='ledger-attachments';

create table public.ledger_invites (
 token uuid primary key default gen_random_uuid(),
 ledger_id uuid not null references public.ledgers(id) on delete cascade,
 created_at timestamptz not null default now(),
 expires_at timestamptz not null default (now()+interval '7 days')
);
create index ledger_invites_ledger_idx on public.ledger_invites(ledger_id);
alter table public.ledger_invites enable row level security;
revoke all on public.ledger_invites from public,anon,authenticated;
grant select,delete on public.ledger_invites to authenticated;
grant insert(ledger_id) on public.ledger_invites to authenticated;
create policy invites_owner_read on public.ledger_invites for select to authenticated using(ledger_private.owns(ledger_id));
create policy invites_owner_create on public.ledger_invites for insert to authenticated with check(ledger_private.owns(ledger_id));
create policy invites_owner_delete on public.ledger_invites for delete to authenticated using(ledger_private.owns(ledger_id));
drop policy requests_create on public.ledger_access_requests;
create policy requests_existing_member on public.ledger_access_requests for insert to authenticated with check(ledger_private.is_account() and requester_id=(select auth.uid()) and not ledger_private.owns(ledger_id) and ledger_private.can_read(ledger_id));

create function ledger_private.request_invited_access(invite_token uuid, desired text) returns void
language plpgsql security definer set search_path='' as $$
declare target uuid;
begin
 if not ledger_private.is_account() or desired is null or desired not in ('viewer','editor') then raise exception 'Invalid access request'; end if;
 select i.ledger_id into target from public.ledger_invites i where i.token=invite_token and i.expires_at>now();
 if target is null or ledger_private.owns(target) then raise exception 'Invalid or expired invitation';end if;
 insert into public.ledger_access_requests(ledger_id,requester_id,requested_level) values(target,auth.uid(),desired)
 on conflict(ledger_id,requester_id) do nothing;
end $$;
revoke all on function ledger_private.request_invited_access(uuid,text) from public,anon,authenticated;
grant execute on function ledger_private.request_invited_access(uuid,text) to authenticated;
create function public.request_ledger_access(invite_token uuid, desired text) returns void
language sql security invoker set search_path='' as $$
 select ledger_private.request_invited_access(invite_token,desired)
$$;
revoke all on function public.request_ledger_access(uuid,text) from public,anon,authenticated;
grant execute on function public.request_ledger_access(uuid,text) to authenticated;

