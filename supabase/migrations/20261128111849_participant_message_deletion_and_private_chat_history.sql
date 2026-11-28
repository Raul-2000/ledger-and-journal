alter table public.direct_messages add column sender_hidden boolean not null default false, add column recipient_hidden boolean not null default false;
alter policy dm_read on public.direct_messages using(ledger_private.is_account() and ((sender_id=(select auth.uid()) and not sender_hidden) or (recipient_id=(select auth.uid()) and not recipient_hidden)));
create or replace function ledger_private.direct_attachment_allowed(object_name text,writing boolean) returns boolean language sql stable security definer set search_path='' as $$
 select ledger_private.is_account() and exists(select 1 from public.direct_messages m where m.id::text=object_name and m.attachment_name is not null and ((m.sender_id=auth.uid() and not m.sender_hidden) or (m.recipient_id=auth.uid() and not m.recipient_hidden)) and (not writing or (m.sender_id=auth.uid() and ledger_private.is_contact(m.recipient_id))))
$$;
alter table public.ledger_messages add column sender_hidden boolean not null default false, add column recipient_hidden boolean not null default false;
alter policy messages_read on public.ledger_messages using(ledger_private.is_account() and ((sender_id=(select auth.uid()) and not sender_hidden) or (recipient_id=(select auth.uid()) and not recipient_hidden)));
create or replace function ledger_private.attachment_allowed(object_name text,writing boolean) returns boolean language sql stable security definer set search_path='' as $$
 select ledger_private.is_account() and exists(select 1 from public.ledger_messages m where m.id::text=object_name and m.attachment_name is not null and ((m.sender_id=auth.uid() and not m.sender_hidden) or (m.recipient_id=auth.uid() and not m.recipient_hidden)) and (not writing or (m.sender_id=auth.uid() and ledger_private.can_message(m.ledger_id,m.recipient_id))))
$$;
create function ledger_private.manage_chat_message(kind text, message_id uuid, everyone boolean) returns integer language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); n integer;
begin
 if not ledger_private.is_account() or actor is null or everyone is null then raise exception 'Not authorized' using errcode='42501'; end if;
 if kind='direct' then
  if everyone then delete from public.direct_messages where id=message_id and sender_id=actor;
  else update public.direct_messages set sender_hidden=sender_hidden or sender_id=actor,recipient_hidden=recipient_hidden or recipient_id=actor where id=message_id and (sender_id=actor or recipient_id=actor); end if;
 elsif kind='ledger' then
  if everyone then delete from public.ledger_messages where id=message_id and sender_id=actor;
  else update public.ledger_messages set sender_hidden=sender_hidden or sender_id=actor,recipient_hidden=recipient_hidden or recipient_id=actor where id=message_id and (sender_id=actor or recipient_id=actor); end if;
 else raise exception 'Invalid chat type'; end if;
 get diagnostics n=row_count;
 if n=0 then raise exception 'Message not available or not yours to delete' using errcode='42501';end if;
 return n;
end $$;
create function ledger_private.clear_chat_history(kind text,target uuid) returns integer language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); n integer;
begin
 if not ledger_private.is_account() or actor is null or target is null then raise exception 'Not authorized' using errcode='42501';end if;
 if kind='direct' then
  update public.direct_messages set sender_hidden=sender_hidden or sender_id=actor,recipient_hidden=recipient_hidden or recipient_id=actor where (sender_id=actor and recipient_id=target and not sender_hidden) or (recipient_id=actor and sender_id=target and not recipient_hidden);
 elsif kind='ledger' then
  update public.ledger_messages set sender_hidden=sender_hidden or sender_id=actor,recipient_hidden=recipient_hidden or recipient_id=actor where ledger_id=target and ((sender_id=actor and not sender_hidden) or (recipient_id=actor and not recipient_hidden));
 else raise exception 'Invalid chat type';end if;
 get diagnostics n=row_count;return n;
end $$;
create function public.manage_chat_message(kind text,message_id uuid,everyone boolean) returns integer language sql security invoker set search_path='' as $$select ledger_private.manage_chat_message(kind,message_id,everyone)$$;
create function public.clear_chat_history(kind text,target uuid) returns integer language sql security invoker set search_path='' as $$select ledger_private.clear_chat_history(kind,target)$$;
revoke all on function ledger_private.manage_chat_message(text,uuid,boolean),ledger_private.clear_chat_history(text,uuid),public.manage_chat_message(text,uuid,boolean),public.clear_chat_history(text,uuid) from public,anon,authenticated;
grant execute on function ledger_private.manage_chat_message(text,uuid,boolean),ledger_private.clear_chat_history(text,uuid),public.manage_chat_message(text,uuid,boolean),public.clear_chat_history(text,uuid) to authenticated;
