
create function ledger_private.can_share_post(target uuid,recipient uuid) returns boolean language sql stable security definer set search_path='' as $$
 select ledger_private.can_read_post(target) and ledger_private.is_contact(recipient) and exists(select 1 from public.social_posts p where p.id=target and p.published and p.audience='contacts' and (p.author_id=recipient or exists(select 1 from public.contacts c where c.status='accepted' and ((c.sender_id=p.author_id and c.recipient_id=recipient) or (c.recipient_id=p.author_id and c.sender_id=recipient)))))
$$;
create function public.can_share_post(target uuid,recipient uuid) returns boolean language sql stable security invoker set search_path='' as $$ select ledger_private.can_share_post(target,recipient) $$;
revoke all on function ledger_private.can_share_post(uuid,uuid),public.can_share_post(uuid,uuid) from public,anon,authenticated;
grant execute on function ledger_private.can_share_post(uuid,uuid),public.can_share_post(uuid,uuid) to authenticated;

