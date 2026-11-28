
alter table public.social_posts drop constraint social_posts_audience_check;
alter table public.social_posts add constraint social_posts_audience_check check(audience in ('contacts','me','everyone'));
alter policy posts_read on public.social_posts using(ledger_private.is_account() and (author_id=(select auth.uid()) or (published and (audience='everyone' or (audience='contacts' and ledger_private.is_contact(author_id))))));
create or replace function ledger_private.can_read_post(target uuid) returns boolean language sql stable security definer set search_path='' as $$
 select ledger_private.is_account() and exists(select 1 from public.social_posts p where p.id=target and (p.author_id=auth.uid() or (p.published and (p.audience='everyone' or (p.audience='contacts' and ledger_private.is_contact(p.author_id))))))
$$;
create or replace function ledger_private.can_share_post(target uuid,recipient uuid) returns boolean language sql stable security definer set search_path='' as $$
 select ledger_private.can_read_post(target) and ledger_private.is_contact(recipient) and exists(select 1 from public.social_posts p where p.id=target and p.published and (p.audience='everyone' or (p.audience='contacts' and (p.author_id=recipient or exists(select 1 from public.contacts c where c.status='accepted' and ((c.sender_id=p.author_id and c.recipient_id=recipient) or (c.recipient_id=p.author_id and c.sender_id=recipient)))))))
$$;
create or replace function ledger_private.contact_target(target uuid) returns boolean language sql stable security definer set search_path='' as $$
 select ledger_private.is_account() and target<>auth.uid() and exists(select 1 from public.profiles p where p.user_id=auth.uid()) and exists(select 1 from public.profiles p where p.user_id=target and (p.discoverable or exists(select 1 from public.social_posts s where s.author_id=target and s.published and s.audience='everyone')))
$$;
create function ledger_private.post_author_cards(targets uuid[]) returns table(user_id uuid,username text,display_name text,avatar text) language sql stable security definer set search_path='' as $$
 select distinct p.user_id,p.username,p.display_name,case when ledger_private.profile_field_allowed(p.user_id,'profile') and ledger_private.profile_field_allowed(p.user_id,'avatar') then d.avatar end
 from public.social_posts s join public.profiles p on p.user_id=s.author_id left join public.profile_details d on d.user_id=p.user_id
 where s.id=any(targets[1:100]) and s.published and ledger_private.can_read_post(s.id)
$$;
create function public.post_author_cards(targets uuid[]) returns table(user_id uuid,username text,display_name text,avatar text) language sql stable security invoker set search_path='' as $$ select * from ledger_private.post_author_cards(targets) $$;
revoke all on function ledger_private.post_author_cards(uuid[]),public.post_author_cards(uuid[]) from public,anon,authenticated;
grant execute on function ledger_private.post_author_cards(uuid[]),public.post_author_cards(uuid[]) to authenticated;

