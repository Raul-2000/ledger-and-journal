
create table public.chat_identity_keys (
 user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
 public_key jsonb not null check(jsonb_typeof(public_key)='object' and public_key->>'kty'='EC' and public_key->>'crv'='P-256' and public_key->>'x' ~ '^[A-Za-z0-9_-]{43}$' and public_key->>'y' ~ '^[A-Za-z0-9_-]{43}$' and not(public_key ? 'd') and public_key - array['kty','crv','x','y']='{}'::jsonb),
 salt text not null check(salt ~ '^[A-Za-z0-9_-]{22}$'),
 iv text not null check(iv ~ '^[A-Za-z0-9_-]{16}$'),
 wrapped_key text not null check(wrapped_key ~ '^[A-Za-z0-9_-]{100,2000}$'),
 created_at timestamptz not null default now()
);
alter table public.chat_identity_keys enable row level security;
revoke all on public.chat_identity_keys from public,anon,authenticated;
grant select on public.chat_identity_keys to authenticated;
grant insert(public_key,salt,iv,wrapped_key) on public.chat_identity_keys to authenticated;
create policy chat_identity_read on public.chat_identity_keys for select to authenticated using(ledger_private.is_account() and user_id=(select auth.uid()));
create policy chat_identity_create on public.chat_identity_keys for insert to authenticated with check(ledger_private.is_account() and user_id=(select auth.uid()));
create function ledger_private.chat_peer_key(peer uuid) returns jsonb language sql stable security definer set search_path='' as $$
 select k.public_key from public.chat_identity_keys k where k.user_id=peer and ledger_private.is_contact(peer)
$$;
revoke all on function ledger_private.chat_peer_key(uuid) from public,anon,authenticated;
grant execute on function ledger_private.chat_peer_key(uuid) to authenticated;
create function public.chat_peer_key(peer uuid) returns jsonb language sql stable security invoker set search_path='' as $$
 select ledger_private.chat_peer_key(peer)
$$;
revoke all on function public.chat_peer_key(uuid) from public,anon,authenticated;
grant execute on function public.chat_peer_key(uuid) to authenticated;
alter table public.direct_messages add constraint dm_envelope_version check(body ~ '^lj-e2ee-v[12]\.[A-Za-z0-9_-]{16}\.[A-Za-z0-9_-]+$');
alter table public.direct_messages drop constraint direct_messages_body_check;
alter table public.direct_messages add constraint dm_envelope_length check(char_length(body) between 42 and 20000);

