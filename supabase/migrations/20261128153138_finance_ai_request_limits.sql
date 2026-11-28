create table ledger_private.ai_usage (
 scope text not null, bucket timestamptz not null, used integer not null check(used>0), primary key(scope,bucket)
);
alter table ledger_private.ai_usage enable row level security;
revoke all on ledger_private.ai_usage from public, anon, authenticated;
grant usage on schema ledger_private to service_role;
grant select,insert,update,delete on ledger_private.ai_usage to service_role;
create function public.reserve_finance_ai(p_user uuid) returns boolean
language plpgsql security invoker set search_path='' as $$
declare d timestamptz := date_trunc('day',now(),'UTC'); m timestamptz := date_trunc('minute',now()); u text := 'user:'||p_user::text;
begin
 if p_user is null then return false; end if;
 perform pg_advisory_xact_lock(781563209::bigint);
 delete from ledger_private.ai_usage where bucket < d - interval '1 day';
 if coalesce((select used from ledger_private.ai_usage where scope='global-day' and bucket=d),0)>=100
 or coalesce((select used from ledger_private.ai_usage where scope=u and bucket=d),0)>=10
 or coalesce((select used from ledger_private.ai_usage where scope='global-minute' and bucket=m),0)>=5 then return false; end if;
 insert into ledger_private.ai_usage(scope,bucket,used) values ('global-day',d,1),(u,d,1),('global-minute',m,1)
 on conflict(scope,bucket) do update set used=ledger_private.ai_usage.used+1;
 return true;
end $$;
revoke all on function public.reserve_finance_ai(uuid) from public,anon,authenticated;
grant execute on function public.reserve_finance_ai(uuid) to service_role;
