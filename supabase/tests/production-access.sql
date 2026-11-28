-- Rollback-only integration check. Run as a database administrator, preferably against staging.
-- Fixtures are synthetic and never committed. Do not modify real account records.
begin;
insert into auth.users(id,aud,role,email,email_confirmed_at) values
('00000000-0000-4000-8000-000000009001','authenticated','authenticated','production-test-a@example.invalid',now()),
('00000000-0000-4000-8000-000000009002','authenticated','authenticated','production-test-b@example.invalid',now()),
('00000000-0000-4000-8000-000000009003','authenticated','authenticated','production-test-c@example.invalid',now());
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000009002","role":"authenticated","is_anonymous":false}',true);
insert into public.profiles(username,display_name,discoverable) values('prod_test_b','Synthetic B',true);
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000009001","role":"authenticated","is_anonymous":false}',true);
insert into public.profiles(username,display_name,discoverable) values('prod_test_a','Synthetic A',true);
with x as (insert into public.ledgers(name) values('Synthetic production test') returning id) select set_config('test.ledger',id::text,true) from x;
insert into public.ledger_members(ledger_id,user_id,access_level) values(current_setting('test.ledger')::uuid,'00000000-0000-4000-8000-000000009002','viewer');
with x as (insert into public.social_posts(caption,audience) values('Synthetic private post','me') returning id) select set_config('test.post',id::text,true) from x;
update public.social_posts set published=true where id=current_setting('test.post')::uuid;
insert into public.contacts(recipient_id) values('00000000-0000-4000-8000-000000009002');
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000009002","role":"authenticated","is_anonymous":false}',true);
update public.contacts set status='accepted' where sender_id='00000000-0000-4000-8000-000000009001';
do $$ begin
 if not exists(select 1 from public.ledger_contents where ledger_id=current_setting('test.ledger')::uuid) then raise exception 'viewer cannot read';end if;
 update public.ledger_contents set revision=revision+1 where ledger_id=current_setting('test.ledger')::uuid;
 if found then raise exception 'viewer can edit';end if;
 if exists(select 1 from public.social_posts where id=current_setting('test.post')::uuid) then raise exception 'private post leaked';end if;
end $$;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000009001","role":"authenticated","is_anonymous":false}',true);
-- Synthetic ciphertext-shaped fixture tests database constraints and access, not cryptography.
with x as (insert into public.direct_messages(recipient_id,body,attachment_name) values('00000000-0000-4000-8000-000000009002','lj-e2ee-v2.'||repeat('A',16)||'.'||repeat('B',64),'Encrypted attachment') returning id) select set_config('test.message',id::text,true) from x;
do $$ begin
 if not ledger_private.direct_attachment_allowed(current_setting('test.message'),true) then raise exception 'sender attachment write denied';end if;
 begin insert into public.direct_messages(recipient_id,body) values('00000000-0000-4000-8000-000000009002','plaintext');raise exception 'plaintext accepted';exception when check_violation then null;end;
end $$;
update public.ledger_members set access_level='editor' where ledger_id=current_setting('test.ledger')::uuid;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000009002","role":"authenticated","is_anonymous":false}',true);
do $$ begin
 update public.ledger_contents set revision=revision+1 where ledger_id=current_setting('test.ledger')::uuid;
 if not found then raise exception 'editor update denied';end if;
 if not exists(select 1 from public.direct_messages where id=current_setting('test.message')::uuid) then raise exception 'recipient cannot read';end if;
 if not ledger_private.direct_attachment_allowed(current_setting('test.message'),false) or ledger_private.direct_attachment_allowed(current_setting('test.message'),true) then raise exception 'recipient attachment permissions incorrect';end if;
end $$;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000009003","role":"authenticated","is_anonymous":false}',true);
do $$ begin
 if exists(select 1 from public.ledgers where id=current_setting('test.ledger')::uuid) then raise exception 'outsider ledger read';end if;
 if exists(select 1 from public.direct_messages where id=current_setting('test.message')::uuid) or ledger_private.direct_attachment_allowed(current_setting('test.message'),false) then raise exception 'outsider message read';end if;
end $$;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000009001","role":"authenticated","is_anonymous":false}',true);
delete from public.ledger_members where ledger_id=current_setting('test.ledger')::uuid;
do $$ begin
 for i in 1..19 loop insert into public.ledgers(name) values('Synthetic quota test');end loop;
 begin insert into public.ledgers(name) values('Synthetic overflow');raise exception 'quota failed';exception when sqlstate 'PT429' then null;end;
end $$;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000009002","role":"authenticated","is_anonymous":false}',true);
do $$ begin
 if exists(select 1 from public.ledger_contents where ledger_id=current_setting('test.ledger')::uuid) then raise exception 'revoked ledger still visible';end if;
end $$;
reset role;
select 'PASS' as test;
rollback;
