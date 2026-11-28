
create table public.profile_visibility (
 user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 field text not null check(field in ('profile','avatar','bio','designation','location','website','pronouns','date_of_birth')),
 audience text not null check(audience in ('me','contacts','selected','everyone')),
 selected_contacts uuid[] not null default '{}' check(cardinality(selected_contacts)<=100 and array_position(selected_contacts,null) is null),
 primary key(user_id,field)
);
alter table public.profile_visibility enable row level security;
revoke all on public.profile_visibility from public,anon,authenticated;
grant select on public.profile_visibility to authenticated;
grant insert(field,audience,selected_contacts),update(audience,selected_contacts) on public.profile_visibility to authenticated;
create policy visibility_read on public.profile_visibility for select to authenticated using(ledger_private.is_account() and user_id=(select auth.uid()));
create policy visibility_insert on public.profile_visibility for insert to authenticated with check(ledger_private.is_account() and user_id=(select auth.uid()));
create policy visibility_update on public.profile_visibility for update to authenticated using(ledger_private.is_account() and user_id=(select auth.uid())) with check(ledger_private.is_account() and user_id=(select auth.uid()));
alter policy details_read on public.profile_details using(ledger_private.is_account() and user_id=(select auth.uid()));
create function ledger_private.profile_field_allowed(target uuid,field_name text) returns boolean language sql stable security definer set search_path='' as $$
 select ledger_private.is_account() and (target=auth.uid() or coalesce(
 (select case v.audience when 'everyone' then true when 'contacts' then ledger_private.is_contact(target) when 'selected' then ledger_private.is_contact(target) and auth.uid()=any(v.selected_contacts) else false end from public.profile_visibility v where v.user_id=target and v.field=field_name),
 case when field_name='date_of_birth' then false else ledger_private.is_contact(target) end))
$$;
create function ledger_private.read_profile_card(target uuid) returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_strip_nulls(jsonb_build_object(
 'user_id',p.user_id,'username',p.username,'display_name',p.display_name,
 'avatar',case when ledger_private.profile_field_allowed(target,'avatar') then d.avatar end,
 'bio',case when ledger_private.profile_field_allowed(target,'bio') then d.bio end,
 'designation',case when ledger_private.profile_field_allowed(target,'designation') then d.designation end,
 'location',case when ledger_private.profile_field_allowed(target,'location') then d.location end,
 'website',case when ledger_private.profile_field_allowed(target,'website') then d.website end,
 'pronouns',case when ledger_private.profile_field_allowed(target,'pronouns') then d.pronouns end,
 'date_of_birth',case when ledger_private.profile_field_allowed(target,'date_of_birth') then a.date_of_birth end))
 from public.profiles p left join public.profile_details d on d.user_id=p.user_id left join public.account_preferences a on a.user_id=p.user_id
 where p.user_id=target and ledger_private.profile_field_allowed(target,'profile')
$$;
create function public.read_profile_card(target uuid) returns jsonb language sql stable security invoker set search_path='' as $$ select ledger_private.read_profile_card(target) $$;
create function public.read_contact_cards(targets uuid[]) returns setof jsonb language sql stable security invoker set search_path='' as $$
 select c.card from unnest(targets[1:500]) t(id) cross join lateral (select ledger_private.read_profile_card(t.id) card) c where ledger_private.is_contact(t.id) and c.card is not null
$$;
create function public.save_profile_privacy(rules jsonb) returns integer language plpgsql security invoker set search_path='' as $$
declare n integer;
begin
 if not ledger_private.is_account() or jsonb_typeof(rules) is distinct from 'array' or jsonb_array_length(rules)<>8 then raise exception 'Invalid privacy rules'; end if;
 insert into public.profile_visibility(field,audience,selected_contacts)
 select x.field,x.audience,coalesce(x.selected_contacts,'{}'::uuid[]) from jsonb_to_recordset(rules) x(field text,audience text,selected_contacts uuid[])
 on conflict(user_id,field) do update set audience=excluded.audience,selected_contacts=excluded.selected_contacts;
 get diagnostics n=row_count;return n;
end $$;
revoke all on function ledger_private.profile_field_allowed(uuid,text),ledger_private.read_profile_card(uuid),public.read_profile_card(uuid),public.read_contact_cards(uuid[]),public.save_profile_privacy(jsonb) from public,anon,authenticated;
grant execute on function ledger_private.profile_field_allowed(uuid,text),ledger_private.read_profile_card(uuid),public.read_profile_card(uuid),public.read_contact_cards(uuid[]),public.save_profile_privacy(jsonb) to authenticated;

