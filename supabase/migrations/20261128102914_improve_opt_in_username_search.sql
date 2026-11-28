create or replace function ledger_private.find_username(handle text) returns table(user_id uuid,username text,display_name text)
language sql stable security definer set search_path='' as $$
 select p.user_id,p.username,p.display_name from public.profiles p
 where ledger_private.is_account() and lower(btrim(handle)) ~ '^[a-z0-9_]{3,30}$'
 and (p.discoverable or p.user_id=auth.uid()) and left(p.username,char_length(btrim(handle)))=lower(btrim(handle))
 order by (p.username=lower(btrim(handle))) desc,p.username limit 20
$$;
revoke all on function ledger_private.find_username(text) from public,anon;
grant execute on function ledger_private.find_username(text) to authenticated;
