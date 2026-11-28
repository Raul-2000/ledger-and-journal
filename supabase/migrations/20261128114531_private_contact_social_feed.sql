
create table public.social_posts (
 id uuid primary key default gen_random_uuid(), author_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 caption text not null default '' check(char_length(caption)<=4000),
 audience text not null default 'contacts' check(audience in ('contacts','me')),
 attachment_name text check(char_length(attachment_name) between 1 and 180),
 attachment_type text check(attachment_type in ('image/jpeg','image/png','image/webp','image/gif','video/mp4','video/webm','application/pdf','text/plain','text/csv','application/zip','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','application/vnd.openxmlformats-officedocument.presentationml.presentation')),
 attachment_size integer not null default 0 check(attachment_size between 0 and 20971520),
 published boolean not null default false, created_at timestamptz not null default now(),
 check((attachment_name is null and attachment_type is null and attachment_size=0 and char_length(btrim(caption))>0) or (attachment_name is not null and attachment_type is not null and attachment_size>0))
);
create index social_posts_author_time on public.social_posts(author_id,created_at desc,id desc);
create index social_posts_time on public.social_posts(created_at desc,id desc);
create table public.social_likes(post_id uuid not null references public.social_posts(id) on delete cascade,user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,created_at timestamptz not null default now(),primary key(post_id,user_id));
create index social_likes_user on public.social_likes(user_id);
create table public.social_comments(id uuid primary key default gen_random_uuid(),post_id uuid not null references public.social_posts(id) on delete cascade,author_id uuid not null default auth.uid() references auth.users(id) on delete cascade,body text not null check(char_length(btrim(body)) between 1 and 1000),created_at timestamptz not null default now());
create index social_comments_post on public.social_comments(post_id,created_at,id);
create index social_comments_author on public.social_comments(author_id);
create function ledger_private.can_read_post(target uuid) returns boolean language sql stable security definer set search_path='' as $$
 select ledger_private.is_account() and exists(select 1 from public.social_posts p where p.id=target and (p.author_id=auth.uid() or (p.published and p.audience='contacts' and ledger_private.is_contact(p.author_id))))
$$;
create function ledger_private.owns_post(target uuid) returns boolean language sql stable security definer set search_path='' as $$ select ledger_private.is_account() and exists(select 1 from public.social_posts p where p.id=target and p.author_id=auth.uid()) $$;
create function ledger_private.post_media_allowed(object_name text,writing boolean) returns boolean language sql stable security definer set search_path='' as $$
 select ledger_private.is_account() and exists(select 1 from public.social_posts p where p.author_id::text||'/'||p.id::text=object_name and p.attachment_name is not null and (case when writing then p.author_id=auth.uid() and not p.published else ledger_private.can_read_post(p.id) end))
$$;
create function ledger_private.check_post_insert() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if not ledger_private.is_account() or new.author_id<>auth.uid() then raise exception 'Not authorized';end if;
 perform pg_advisory_xact_lock(hashtextextended(new.author_id::text,778));
 if (select count(*) from public.social_posts where author_id=new.author_id)>=200 or (select coalesce(sum(attachment_size),0) from public.social_posts where author_id=new.author_id)+new.attachment_size>104857600 then raise exception 'Post quota exceeded (200 posts or 100 MiB of attachments)';end if;
 return new;
end $$;
create trigger social_posts_limit before insert on public.social_posts for each row execute function ledger_private.check_post_insert();
create function ledger_private.check_post_publish() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.published and not old.published and new.attachment_name is not null and not exists(select 1 from storage.objects o where o.bucket_id='post-media' and o.name=new.author_id::text||'/'||new.id::text and (o.metadata->>'size')::bigint=new.attachment_size) then raise exception 'Upload attachment before publishing';end if;
 return new;
end $$;
create trigger social_posts_publish before update on public.social_posts for each row execute function ledger_private.check_post_publish();
alter table public.social_posts enable row level security;
alter table public.social_likes enable row level security;
alter table public.social_comments enable row level security;
revoke all on public.social_posts,public.social_likes,public.social_comments from public,anon,authenticated;
grant select,delete on public.social_posts to authenticated;
grant insert(caption,audience,attachment_name,attachment_type,attachment_size),update(caption,audience,published) on public.social_posts to authenticated;
grant select,delete on public.social_likes,public.social_comments to authenticated;
grant insert(post_id) on public.social_likes to authenticated;
grant insert(post_id,body) on public.social_comments to authenticated;
create policy posts_read on public.social_posts for select to authenticated using(ledger_private.is_account() and (author_id=(select auth.uid()) or (published and audience='contacts' and ledger_private.is_contact(author_id))));
create policy posts_insert on public.social_posts for insert to authenticated with check(ledger_private.is_account() and author_id=(select auth.uid()) and not published and exists(select 1 from public.profiles p where p.user_id=(select auth.uid())));
create policy posts_update on public.social_posts for update to authenticated using(ledger_private.owns_post(id)) with check(ledger_private.is_account() and author_id=(select auth.uid()));
create policy posts_delete on public.social_posts for delete to authenticated using(ledger_private.owns_post(id));
create policy likes_read on public.social_likes for select to authenticated using(ledger_private.can_read_post(post_id));
create policy likes_add on public.social_likes for insert to authenticated with check(user_id=(select auth.uid()) and ledger_private.can_read_post(post_id) and exists(select 1 from public.social_posts p where p.id=post_id and p.published));
create policy likes_remove on public.social_likes for delete to authenticated using(ledger_private.is_account() and user_id=(select auth.uid()));
create policy comments_read on public.social_comments for select to authenticated using(ledger_private.can_read_post(post_id));
create policy comments_add on public.social_comments for insert to authenticated with check(author_id=(select auth.uid()) and ledger_private.can_read_post(post_id) and exists(select 1 from public.social_posts p where p.id=post_id and p.published));
create policy comments_remove on public.social_comments for delete to authenticated using(ledger_private.is_account() and (author_id=(select auth.uid()) or ledger_private.owns_post(post_id)));
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('post-media','post-media',false,20971520,array['image/jpeg','image/png','image/webp','image/gif','video/mp4','video/webm','application/pdf','text/plain','text/csv','application/zip','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','application/vnd.openxmlformats-officedocument.presentationml.presentation']);
create policy post_media_insert on storage.objects for insert to authenticated with check(bucket_id='post-media' and ledger_private.post_media_allowed(name,true));
create policy post_media_read on storage.objects for select to authenticated using(bucket_id='post-media' and ledger_private.post_media_allowed(name,false));
create policy post_media_delete on storage.objects for delete to authenticated using(bucket_id='post-media' and ledger_private.is_account() and split_part(name,'/',1)=auth.uid()::text);
create function public.social_post_counts(targets uuid[]) returns table(post_id uuid,likes bigint,comments bigint,liked boolean) language sql stable security invoker set search_path='' as $$
 select p.id,(select count(*) from public.social_likes l where l.post_id=p.id),(select count(*) from public.social_comments c where c.post_id=p.id),exists(select 1 from public.social_likes l where l.post_id=p.id and l.user_id=auth.uid()) from public.social_posts p where p.published and p.id=any(targets[1:100])
$$;
create function ledger_private.post_comment_names(target uuid) returns table(user_id uuid,display_name text) language sql stable security definer set search_path='' as $$
 select distinct p.user_id,p.display_name from public.social_comments c join public.profiles p on p.user_id=c.author_id where c.post_id=target and ledger_private.can_read_post(target)
$$;
create function public.post_comment_names(target uuid) returns table(user_id uuid,display_name text) language sql stable security invoker set search_path='' as $$select * from ledger_private.post_comment_names(target)$$;
revoke all on function ledger_private.can_read_post(uuid),ledger_private.owns_post(uuid),ledger_private.post_media_allowed(text,boolean),ledger_private.check_post_insert(),ledger_private.check_post_publish(),public.social_post_counts(uuid[]),ledger_private.post_comment_names(uuid),public.post_comment_names(uuid) from public,anon,authenticated;
grant execute on function ledger_private.can_read_post(uuid),ledger_private.owns_post(uuid),ledger_private.post_media_allowed(text,boolean),public.social_post_counts(uuid[]),ledger_private.post_comment_names(uuid),public.post_comment_names(uuid) to authenticated;

