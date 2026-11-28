
create function public.share_ledger_with_contact(target_ledger uuid, target_contact uuid, permission text, encrypted_message text) returns uuid
language plpgsql security invoker set search_path='' as $$
declare message_id uuid;
begin
 if not ledger_private.owns(target_ledger) or not ledger_private.is_contact(target_contact) or permission is null or permission not in ('viewer','editor') then
 raise exception 'Only an owner may share with an accepted contact' using errcode='42501';
 end if;
 if encrypted_message is null or encrypted_message !~ '^lj-e2ee-v2\.[A-Za-z0-9_-]{16}\.[A-Za-z0-9_-]+$' then raise exception 'Encrypted share message required'; end if;
 insert into public.ledger_members(ledger_id,user_id,access_level) values(target_ledger,target_contact,permission)
 on conflict(ledger_id,user_id) do update set access_level=excluded.access_level;
 delete from public.ledger_access_requests where ledger_id=target_ledger and requester_id=target_contact;
 insert into public.direct_messages(recipient_id,body) values(target_contact,encrypted_message) returning id into message_id;
 return message_id;
end $$;
revoke all on function public.share_ledger_with_contact(uuid,uuid,text,text) from public,anon,authenticated;
grant execute on function public.share_ledger_with_contact(uuid,uuid,text,text) to authenticated;

