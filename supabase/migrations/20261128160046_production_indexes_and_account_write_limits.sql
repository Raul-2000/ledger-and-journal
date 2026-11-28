create index if not exists hidden_direct_chats_peer_idx on public.hidden_direct_chats(peer_id);
create index if not exists ledger_audit_actor_idx on public.ledger_audit(actor_id);
create policy ai_usage_service_only on ledger_private.ai_usage for all to service_role using (true) with check (true);

create table ledger_private.account_write_limits (
 user_id uuid not null references auth.users(id) on delete cascade,
 operation text not null,
 day date not null,
 used integer not null check (used > 0),
 primary key(user_id,operation,day)
);
alter table ledger_private.account_write_limits enable row level security;
revoke all on ledger_private.account_write_limits from public,anon,authenticated;
create policy write_limits_service_only on ledger_private.account_write_limits for all to service_role using (true) with check (true);
create index account_write_limits_day_idx on ledger_private.account_write_limits(day);

create function ledger_private.enforce_write_limit() returns trigger
language plpgsql security definer set search_path='' as $$
declare actor uuid := auth.uid(); today date := (now() at time zone 'UTC')::date; cap integer; amount integer;
begin
 if not ledger_private.is_account() then raise exception 'Verified account required' using errcode='42501'; end if;
 if TG_TABLE_SCHEMA <> 'public' then raise exception 'Unexpected rate limit target'; end if;
 cap := case TG_TABLE_NAME
  when 'contacts' then 30
  when 'direct_messages' then 300
  when 'ledger_messages' then 300
  when 'social_comments' then 100
  when 'social_posts' then 30
  when 'ledgers' then 20
  when 'ledger_invites' then 30
  when 'ledger_access_requests' then 30
  else null end;
 if cap is null then raise exception 'Unknown rate limit target'; end if;
 delete from ledger_private.account_write_limits where user_id=actor and operation=TG_TABLE_NAME and day<today;
 insert into ledger_private.account_write_limits(user_id,operation,day,used)
 values(actor,TG_TABLE_NAME,today,1)
 on conflict(user_id,operation,day) do update set used=ledger_private.account_write_limits.used+1
 where ledger_private.account_write_limits.used<cap
 returning used into amount;
 if amount is null then raise exception 'Daily activity limit reached. Try again tomorrow (UTC).' using errcode='PT429'; end if;
 return new;
end $$;
revoke all on function ledger_private.enforce_write_limit() from public,anon,authenticated;
create trigger limit_contacts_insert before insert on public.contacts for each row execute function ledger_private.enforce_write_limit();
create trigger limit_direct_messages_insert before insert on public.direct_messages for each row execute function ledger_private.enforce_write_limit();
create trigger limit_ledger_messages_insert before insert on public.ledger_messages for each row execute function ledger_private.enforce_write_limit();
create trigger limit_social_comments_insert before insert on public.social_comments for each row execute function ledger_private.enforce_write_limit();
create trigger limit_social_posts_insert before insert on public.social_posts for each row execute function ledger_private.enforce_write_limit();
create trigger limit_ledgers_insert before insert on public.ledgers for each row execute function ledger_private.enforce_write_limit();
create trigger limit_ledger_invites_insert before insert on public.ledger_invites for each row execute function ledger_private.enforce_write_limit();
create trigger limit_ledger_requests_insert before insert on public.ledger_access_requests for each row execute function ledger_private.enforce_write_limit();
