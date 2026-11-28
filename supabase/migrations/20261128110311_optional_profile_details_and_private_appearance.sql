
create table public.profile_details (
 user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
 bio text not null default '' check(char_length(bio)<=500),
 designation text not null default '' check(char_length(designation)<=100),
 location text not null default '' check(char_length(location)<=100),
 website text not null default '' check(char_length(website)<=200),
 pronouns text not null default '' check(char_length(pronouns)<=50),
 avatar text check(avatar is null or (char_length(avatar)<=180000 and avatar ~ '^data:image/jpeg;base64,[A-Za-z0-9+/]+={0,2}$'))
);
create table public.account_preferences (
 user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
 theme text not null default 'system' check(theme in ('system','light','dark')),
 background text not null default 'none' check(background in ('none','forest','mountains','coast','custom')),
 background_image text check(background_image is null or (char_length(background_image)<=700000 and background_image ~ '^data:image/jpeg;base64,[A-Za-z0-9+/]+={0,2}$')),
 date_of_birth date check(date_of_birth is null or date_of_birth between date '1900-01-01' and current_date),
 check(background<>'custom' or background_image is not null)
);
alter table public.profile_details enable row level security;
alter table public.account_preferences enable row level security;
revoke all on public.profile_details,public.account_preferences from public,anon,authenticated;
grant select on public.profile_details,public.account_preferences to authenticated;
grant insert(bio,designation,location,website,pronouns,avatar),update(bio,designation,location,website,pronouns,avatar) on public.profile_details to authenticated;
grant insert(theme,background,background_image,date_of_birth),update(theme,background,background_image,date_of_birth) on public.account_preferences to authenticated;
create policy details_read on public.profile_details for select to authenticated using(ledger_private.is_account() and (user_id=(select auth.uid()) or ledger_private.is_contact(user_id)));
create policy details_insert on public.profile_details for insert to authenticated with check(ledger_private.is_account() and user_id=(select auth.uid()));
create policy details_update on public.profile_details for update to authenticated using(ledger_private.is_account() and user_id=(select auth.uid())) with check(ledger_private.is_account() and user_id=(select auth.uid()));
create policy preferences_read on public.account_preferences for select to authenticated using(ledger_private.is_account() and user_id=(select auth.uid()));
create policy preferences_insert on public.account_preferences for insert to authenticated with check(ledger_private.is_account() and user_id=(select auth.uid()));
create policy preferences_update on public.account_preferences for update to authenticated using(ledger_private.is_account() and user_id=(select auth.uid())) with check(ledger_private.is_account() and user_id=(select auth.uid()));

