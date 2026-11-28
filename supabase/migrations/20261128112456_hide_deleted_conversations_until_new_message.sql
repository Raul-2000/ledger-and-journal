
create table public.hidden_direct_chats (
 user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 peer_id uuid not null references auth.users(id) on delete cascade,
 primary key(user_id,peer_id),
 check(user_id<>peer_id)
);
alter table public.hidden_direct_chats enable row level security;
revoke all on public.hidden_direct_chats from public,anon,authenticated;
grant select,delete on public.hidden_direct_chats to authenticated;
grant insert(peer_id) on public.hidden_direct_chats to authenticated;
create policy hidden_chat_read on public.hidden_direct_chats for select to authenticated using(ledger_private.is_account() and user_id=(select auth.uid()));
create policy hidden_chat_insert on public.hidden_direct_chats for insert to authenticated with check(ledger_private.is_account() and user_id=(select auth.uid()) and ledger_private.is_contact(peer_id));
create policy hidden_chat_delete on public.hidden_direct_chats for delete to authenticated using(ledger_private.is_account() and user_id=(select auth.uid()));
create function public.delete_direct_chat(peer uuid) returns integer language plpgsql security invoker set search_path='' as $$
declare n integer;
begin
 if not ledger_private.is_contact(peer) then raise exception 'Contact not available' using errcode='42501';end if;
 n:=ledger_private.clear_chat_history('direct',peer);
 insert into public.hidden_direct_chats(peer_id) values(peer) on conflict do nothing;
 return n;
end $$;
create function public.hidden_chat_peers() returns table(peer_id uuid) language sql stable security invoker set search_path='' as $$
 select h.peer_id from public.hidden_direct_chats h where h.user_id=auth.uid()
 and not exists(select 1 from public.direct_messages m where m.body like 'lj-e2ee-v2.%' and ((m.sender_id=auth.uid() and m.recipient_id=h.peer_id) or (m.recipient_id=auth.uid() and m.sender_id=h.peer_id)))
$$;
revoke all on function public.delete_direct_chat(uuid),public.hidden_chat_peers() from public,anon,authenticated;
grant execute on function public.delete_direct_chat(uuid),public.hidden_chat_peers() to authenticated;

