
create function ledger_private.validate_snapshot() returns trigger language plpgsql security invoker set search_path='' as $$
declare r jsonb; n jsonb; ids integer[] := '{}'; rid integer; total numeric:=0; a numeric; d date; m int; y int; j int;
begin
 if jsonb_typeof(new.content) is distinct from 'object' or new.content->'version' is distinct from '2'::jsonb or jsonb_typeof(new.content->'records') is distinct from 'array' or jsonb_typeof(new.content->'notes') is distinct from 'array' or octet_length(new.content::text)>10000000 then raise exception 'Invalid ledger snapshot'; end if;
 if jsonb_array_length(new.content->'records')>5000 or jsonb_array_length(new.content->'notes')>5000 then raise exception 'Record limit exceeded'; end if;
 if new.content - array['version','records','notes'] <> '{}'::jsonb then raise exception 'Unknown snapshot fields'; end if;
 for r in select value from jsonb_array_elements(new.content->'records') loop
  if jsonb_typeof(r) is distinct from 'object' or not (r ?& array['id','month','day','payee','method','amount','page','reference','note','provisional']) or r - array['id','month','day','payee','method','amount','page','reference','note','provisional'] <> '{}'::jsonb then raise exception 'Invalid payment fields'; end if;
  if jsonb_typeof(r->'id') is distinct from 'number' or (r->>'id') !~ '^[0-9]{1,9}$' then raise exception 'Invalid payment ID'; end if;
  rid:=(r->>'id')::integer; if rid<1 or rid=any(ids) then raise exception 'Duplicate payment ID'; end if; ids:=array_append(ids,rid);
  if jsonb_typeof(r->'month') is distinct from 'string' or (r->>'month') !~ '^(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) (19[0-9]{2}|20[0-9]{2}|21[0-9]{2}|2200)$' then raise exception 'Invalid payment month'; end if;
  y:=right(r->>'month',4)::int; m:=array_position(array['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],left(r->>'month',3));
  if r->'day' <> 'null'::jsonb then
   if jsonb_typeof(r->'day') is distinct from 'number' or (r->>'day') !~ '^[0-9]{1,2}$' then raise exception 'Invalid day'; end if;
   d:=make_date(y,m,(r->>'day')::int);
  end if;
  if jsonb_typeof(r->'payee') is distinct from 'string' or char_length(btrim(r->>'payee'))=0 or char_length(r->>'payee')>120 or jsonb_typeof(r->'method') is distinct from 'string' or (r->>'method') not in ('Cash','Google Pay','Online','Loan','Bank transfer','Cheque','Other') then raise exception 'Invalid payee or payment method'; end if;
  if jsonb_typeof(r->'amount') is distinct from 'number' then raise exception 'Invalid amount'; end if;
  a:=(r->>'amount')::numeric;
  if a<=0 or a>99999999999 or a<>round(a,2) then raise exception 'Invalid amount'; end if;
  total:=total+a*100; if total>9007199254740991 then raise exception 'Amount total too large'; end if;
  if r->'page' <> 'null'::jsonb and (jsonb_typeof(r->'page') is distinct from 'number' or (r->>'page') !~ '^[1-9][0-9]{0,3}$') then raise exception 'Invalid notebook page'; end if;
  if jsonb_typeof(r->'reference') is distinct from 'string' or char_length(r->>'reference')>200 or jsonb_typeof(r->'note') is distinct from 'string' or char_length(r->>'note')>4000 or jsonb_typeof(r->'provisional') is distinct from 'boolean' then raise exception 'Invalid payment text'; end if;
 end loop;
 ids:='{}';
 for n in select value from jsonb_array_elements(new.content->'notes') loop
  if jsonb_typeof(n) is distinct from 'object' or not(n ?& array['id','date','title','category','text']) or n-array['id','date','title','category','text']<>'{}'::jsonb then raise exception 'Invalid note fields'; end if;
  if jsonb_typeof(n->'id') is distinct from 'number' or (n->>'id') !~ '^[0-9]{1,9}$' then raise exception 'Invalid note ID'; end if;
  rid:=(n->>'id')::int; if rid<1 or rid=any(ids) then raise exception 'Duplicate note ID'; end if; ids:=array_append(ids,rid);
  if n->'date'<>'null'::jsonb then
   if jsonb_typeof(n->'date') is distinct from 'string' or (n->>'date') !~ '^(19[0-9]{2}|20[0-9]{2}|21[0-9]{2}|2200)-[0-9]{2}-[0-9]{2}$' then raise exception 'Invalid note date'; end if; d:=(n->>'date')::date;
  end if;
  if jsonb_typeof(n->'title') is distinct from 'string' or char_length(n->>'title')>160 or jsonb_typeof(n->'category') is distinct from 'string' or (n->>'category') not in ('General','Payment confirmation','Agreement','Work progress','Reminder','Issue / follow-up','Other') or jsonb_typeof(n->'text') is distinct from 'string' or char_length(btrim(n->>'text'))=0 or char_length(n->>'text')>20000 then raise exception 'Invalid note text'; end if;
 end loop;
 return new;
end $$;
revoke all on function ledger_private.validate_snapshot() from public,anon,authenticated;
create trigger validate_snapshot before insert or update of content on public.ledger_contents for each row execute function ledger_private.validate_snapshot();

alter table public.ledger_messages add column attachment_name text check(attachment_name is null or char_length(attachment_name) between 1 and 180);
grant insert(attachment_name) on public.ledger_messages to authenticated;
create function ledger_private.attachment_allowed(object_name text, writing boolean) returns boolean
language sql stable security definer set search_path='' as $$
 select ledger_private.is_account() and exists(select 1 from public.ledger_messages m where m.id::text=object_name and m.attachment_name is not null and ((writing and m.sender_id=auth.uid() and ledger_private.can_message(m.ledger_id,m.recipient_id)) or (not writing and (m.sender_id=auth.uid() or m.recipient_id=auth.uid()))))
$$;
revoke all on function ledger_private.attachment_allowed(text,boolean) from public,anon,authenticated;
grant execute on function ledger_private.attachment_allowed(text,boolean) to authenticated;
create policy ledger_attachment_insert on storage.objects for insert to authenticated with check(bucket_id='ledger-attachments' and ledger_private.attachment_allowed(name,true));
create policy ledger_attachment_read on storage.objects for select to authenticated using(bucket_id='ledger-attachments' and ledger_private.attachment_allowed(name,false));

