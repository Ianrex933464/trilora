-- TRILORA core schema for Supabase (PostgreSQL).
-- Applied to project gsgtjmlaaegvapowklgz on 2026-12-23.
-- Non-destructive: the public schema had no tables before this migration.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique,
  name text not null,
  bio jsonb not null default '{"en":"New around here. Say hello!","ro":"Nou pe aici. Spune salut!"}'::jsonb,
  color text not null default '#1468a3',
  location text not null default 'Romania',
  joined date not null default current_date,
  verified boolean not null default false,
  role text not null default 'user' check (role in ('user','moderator','admin')),
  vip boolean not null default false,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_username_format check (username ~ '^[a-z0-9_]{3,20}$')
);

create table if not exists public.follows (
  follower_id uuid not null references public.profiles(id) on delete cascade,
  following_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, following_id),
  constraint follows_not_self check (follower_id <> following_id)
);
create index if not exists follows_following_idx on public.follows(following_id);

create table if not exists public.friendships (
  user_id uuid not null references public.profiles(id) on delete cascade,
  friend_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending','accepted','blocked')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, friend_id),
  constraint friendships_not_self check (user_id <> friend_id)
);
create index if not exists friendships_friend_idx on public.friendships(friend_id);

create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  text jsonb not null,
  created_at timestamptz not null default now()
);
create index if not exists posts_user_created_idx on public.posts(user_id, created_at desc);
create index if not exists posts_created_idx on public.posts(created_at desc);

create table if not exists public.media (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  type text not null check (type in ('video','music','image')),
  title jsonb not null,
  description jsonb not null default '{"en":"","ro":""}'::jsonb,
  category text not null default 'funny',
  thumb text not null default '',
  file_url text not null default '',
  mime_type text,
  duration integer not null default 0 check (duration >= 0),
  views integer not null default 0 check (views >= 0),
  tags text[] not null default '{}',
  featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists media_created_idx on public.media(created_at desc);
create index if not exists media_user_idx on public.media(user_id);
create index if not exists media_type_idx on public.media(type);

create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  media_id uuid not null references public.media(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  text jsonb not null,
  created_at timestamptz not null default now()
);
create index if not exists comments_media_idx on public.comments(media_id, created_at);

create table if not exists public.likes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  media_id uuid references public.media(id) on delete cascade,
  post_id uuid references public.posts(id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint likes_one_target check ((media_id is not null) <> (post_id is not null))
);
create unique index if not exists likes_user_media_uidx on public.likes(user_id, media_id) where media_id is not null;
create unique index if not exists likes_user_post_uidx on public.likes(user_id, post_id) where post_id is not null;
create index if not exists likes_media_idx on public.likes(media_id);
create index if not exists likes_post_idx on public.likes(post_id);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references public.profiles(id) on delete cascade,
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  text jsonb not null,
  read boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists messages_pair_idx on public.messages(sender_id, recipient_id, created_at);
create index if not exists messages_recipient_idx on public.messages(recipient_id, read);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  actor_id uuid references public.profiles(id) on delete set null,
  icon text not null default 'user',
  text jsonb not null,
  href text not null default '/',
  read boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists notifications_user_idx on public.notifications(user_id, created_at desc);

create table if not exists public.communities (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  owner_id uuid references public.profiles(id) on delete set null,
  name jsonb not null,
  description jsonb not null default '{"en":"","ro":""}'::jsonb,
  thumb text not null default '',
  category jsonb not null default '{"en":"General","ro":"General"}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.community_members (
  community_id uuid not null references public.communities(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null default 'member' check (role in ('member','moderator','owner')),
  joined_at timestamptz not null default now(),
  primary key (community_id, user_id)
);
create index if not exists community_members_user_idx on public.community_members(user_id);

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  target_type text not null check (target_type in ('media','post','comment','profile','message')),
  target_id uuid not null,
  reason text not null,
  details text,
  status text not null default 'open' check (status in ('open','reviewing','resolved','dismissed')),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid references public.profiles(id) on delete set null
);
create index if not exists reports_status_idx on public.reports(status, created_at desc);

create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  title jsonb not null,
  body jsonb not null,
  pinned boolean not null default false,
  published boolean not null default true,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.faq (
  id uuid primary key default gen_random_uuid(),
  question jsonb not null,
  answer jsonb not null,
  sort_order integer not null default 0,
  published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.rules (
  id uuid primary key default gen_random_uuid(),
  title jsonb not null,
  body jsonb not null,
  sort_order integer not null default 0,
  published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.app_releases (
  id uuid primary key default gen_random_uuid(),
  platform text not null check (platform in ('android','ios')),
  name text not null,
  version text not null,
  file_name text,
  download_url text,
  min_os text not null default '',
  released_at date,
  size_bytes bigint,
  sha256 text,
  available boolean not null default false,
  reason text,
  source_url text,
  notes jsonb not null default '[]'::jsonb,
  instructions jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (platform, version)
);

-- ---------------------------------------------------------------------------
-- Functions and triggers
-- ---------------------------------------------------------------------------

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- Resolve username or email to the email Supabase Auth needs for password sign-in.
-- Trade-off: any anonymous caller can map a known username to its email. Remove this
-- function and require email sign-in if that is not acceptable.
create or replace function public.resolve_login_email(p_identifier text) returns text
language sql stable security definer set search_path = public, auth as $$
  select u.email from auth.users u join public.profiles p on p.id = u.id
  where lower(p.username) = lower(trim(coalesce(p_identifier, '')))
     or lower(u.email) = lower(trim(coalesce(p_identifier, '')))
  limit 1;
$$;
revoke all on function public.resolve_login_email(text) from public;
grant execute on function public.resolve_login_email(text) to anon, authenticated;

create or replace function public.set_updated_at() returns trigger
language plpgsql set search_path = public as $$ begin new.updated_at = now(); return new; end $$;

create or replace function public.protect_profile_fields() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    new.id := old.id;
    new.username := old.username;
    new.role := old.role;
    new.verified := old.verified;
    new.vip := old.vip;
    new.created_at := old.created_at;
  end if;
  new.updated_at := now();
  return new;
end $$;

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  uname text := lower(regexp_replace(coalesce(new.raw_user_meta_data->>'username', ''), '[^a-z0-9_]', '', 'g'));
  dname text := coalesce(nullif(trim(new.raw_user_meta_data->>'name'), ''), uname);
  palette text[] := array['#d3006d','#7da51c','#1468a3','#d66b00','#5b3f99','#b02a37','#2b8a78','#c2417a','#3d6fb5','#8a6d1f'];
begin
  if length(uname) < 3 then uname := 'user' || substr(replace(new.id::text, '-', ''), 1, 8); end if;
  if dname is null or length(dname) = 0 then dname := uname; end if;
  insert into public.profiles (id, username, name, color, verified)
  values (new.id, uname, dname, palette[1 + (abs(hashtext(uname)) % array_length(palette, 1))], new.email_confirmed_at is not null);
  insert into public.notifications (user_id, icon, text, href)
  values (new.id, 'user', jsonb_build_object('en', 'Welcome to TRILORA, ' || dname || '! Browse the latest clips or upload your first one.', 'ro', 'Bine ai venit pe TRILORA, ' || dname || '! Răsfoiește cele mai noi clipuri sau încarcă primul.'), '/account');
  return new;
end $$;

create or replace function public.handle_user_confirmed() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.email_confirmed_at is not null and old.email_confirmed_at is null then
    update public.profiles set verified = true where id = new.id;
  end if;
  return new;
end $$;

create or replace function public.notify_follow() returns trigger
language plpgsql security definer set search_path = public as $$
declare actor public.profiles;
begin
  select * into actor from public.profiles where id = new.follower_id;
  insert into public.notifications (user_id, actor_id, icon, text, href)
  values (new.following_id, new.follower_id, 'user',
    jsonb_build_object('en', coalesce(actor.name, 'Someone') || ' started following you.', 'ro', coalesce(actor.name, 'Cineva') || ' a început să te urmărească.'),
    '/profile/' || coalesce(actor.username, ''));
  return new;
end $$;

create or replace function public.notify_like() returns trigger
language plpgsql security definer set search_path = public as $$
declare actor public.profiles; owner_id uuid; link text; label_en text; label_ro text;
begin
  if new.media_id is not null then
    select user_id into owner_id from public.media where id = new.media_id;
    link := '/media/' || new.media_id::text;
    label_en := ' liked your upload.'; label_ro := ' a apreciat încărcarea ta.';
  else
    select user_id into owner_id from public.posts where id = new.post_id;
    link := '/';
    label_en := ' liked your post.'; label_ro := ' a apreciat postarea ta.';
  end if;
  if owner_id is null or owner_id = new.user_id then return new; end if;
  select * into actor from public.profiles where id = new.user_id;
  insert into public.notifications (user_id, actor_id, icon, text, href)
  values (owner_id, new.user_id, 'heart', jsonb_build_object('en', coalesce(actor.name, 'Someone') || label_en, 'ro', coalesce(actor.name, 'Cineva') || label_ro), link);
  return new;
end $$;

create or replace function public.notify_comment() returns trigger
language plpgsql security definer set search_path = public as $$
declare actor public.profiles; owner_id uuid;
begin
  select user_id into owner_id from public.media where id = new.media_id;
  if owner_id is null or owner_id = new.user_id then return new; end if;
  select * into actor from public.profiles where id = new.user_id;
  insert into public.notifications (user_id, actor_id, icon, text, href)
  values (owner_id, new.user_id, 'comment', jsonb_build_object('en', coalesce(actor.name, 'Someone') || ' commented on your upload.', 'ro', coalesce(actor.name, 'Cineva') || ' a comentat la încărcarea ta.'), '/media/' || new.media_id::text);
  return new;
end $$;

create or replace function public.notify_message() returns trigger
language plpgsql security definer set search_path = public as $$
declare actor public.profiles;
begin
  select * into actor from public.profiles where id = new.sender_id;
  insert into public.notifications (user_id, actor_id, icon, text, href)
  values (new.recipient_id, new.sender_id, 'message', jsonb_build_object('en', coalesce(actor.name, 'Someone') || ' sent you a message.', 'ro', coalesce(actor.name, 'Cineva') || ' ți-a trimis un mesaj.'), '/messages');
  return new;
end $$;

create or replace function public.add_community_owner() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.owner_id is not null then
    insert into public.community_members (community_id, user_id, role) values (new.id, new.owner_id, 'owner') on conflict do nothing;
  end if;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();
drop trigger if exists on_auth_user_confirmed on auth.users;
create trigger on_auth_user_confirmed after update of email_confirmed_at on auth.users for each row execute function public.handle_user_confirmed();

drop trigger if exists profiles_protect on public.profiles;
create trigger profiles_protect before update on public.profiles for each row execute function public.protect_profile_fields();
drop trigger if exists follows_notify on public.follows;
create trigger follows_notify after insert on public.follows for each row execute function public.notify_follow();
drop trigger if exists likes_notify on public.likes;
create trigger likes_notify after insert on public.likes for each row execute function public.notify_like();
drop trigger if exists comments_notify on public.comments;
create trigger comments_notify after insert on public.comments for each row execute function public.notify_comment();
drop trigger if exists messages_notify on public.messages;
create trigger messages_notify after insert on public.messages for each row execute function public.notify_message();
drop trigger if exists communities_add_owner on public.communities;
create trigger communities_add_owner after insert on public.communities for each row execute function public.add_community_owner();
drop trigger if exists friendships_touch on public.friendships;
create trigger friendships_touch before update on public.friendships for each row execute function public.set_updated_at();
drop trigger if exists media_touch on public.media;
create trigger media_touch before update on public.media for each row execute function public.set_updated_at();
drop trigger if exists communities_touch on public.communities;
create trigger communities_touch before update on public.communities for each row execute function public.set_updated_at();
drop trigger if exists announcements_touch on public.announcements;
create trigger announcements_touch before update on public.announcements for each row execute function public.set_updated_at();
drop trigger if exists faq_touch on public.faq;
create trigger faq_touch before update on public.faq for each row execute function public.set_updated_at();
drop trigger if exists rules_touch on public.rules;
create trigger rules_touch before update on public.rules for each row execute function public.set_updated_at();
drop trigger if exists app_releases_touch on public.app_releases;
create trigger app_releases_touch before update on public.app_releases for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.follows enable row level security;
alter table public.friendships enable row level security;
alter table public.posts enable row level security;
alter table public.media enable row level security;
alter table public.comments enable row level security;
alter table public.likes enable row level security;
alter table public.messages enable row level security;
alter table public.notifications enable row level security;
alter table public.communities enable row level security;
alter table public.community_members enable row level security;
alter table public.reports enable row level security;
alter table public.announcements enable row level security;
alter table public.faq enable row level security;
alter table public.rules enable row level security;
alter table public.app_releases enable row level security;

drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles for select to anon, authenticated using (true);
drop policy if exists profiles_insert on public.profiles;
create policy profiles_insert on public.profiles for insert to authenticated with check (id = (select auth.uid()));
drop policy if exists profiles_update on public.profiles;
create policy profiles_update on public.profiles for update to authenticated using (id = (select auth.uid()) or public.is_admin()) with check (id = (select auth.uid()) or public.is_admin());

drop policy if exists follows_select on public.follows;
create policy follows_select on public.follows for select to anon, authenticated using (true);
drop policy if exists follows_insert on public.follows;
create policy follows_insert on public.follows for insert to authenticated with check (follower_id = (select auth.uid()));
drop policy if exists follows_delete on public.follows;
create policy follows_delete on public.follows for delete to authenticated using (follower_id = (select auth.uid()));

drop policy if exists friendships_select on public.friendships;
create policy friendships_select on public.friendships for select to authenticated using (user_id = (select auth.uid()) or friend_id = (select auth.uid()));
drop policy if exists friendships_insert on public.friendships;
create policy friendships_insert on public.friendships for insert to authenticated with check (user_id = (select auth.uid()));
drop policy if exists friendships_update on public.friendships;
create policy friendships_update on public.friendships for update to authenticated using (user_id = (select auth.uid()) or friend_id = (select auth.uid())) with check (user_id = (select auth.uid()) or friend_id = (select auth.uid()));
drop policy if exists friendships_delete on public.friendships;
create policy friendships_delete on public.friendships for delete to authenticated using (user_id = (select auth.uid()) or friend_id = (select auth.uid()));

drop policy if exists posts_select on public.posts;
create policy posts_select on public.posts for select to anon, authenticated using (true);
drop policy if exists posts_insert on public.posts;
create policy posts_insert on public.posts for insert to authenticated with check (user_id = (select auth.uid()));
drop policy if exists posts_update on public.posts;
create policy posts_update on public.posts for update to authenticated using (user_id = (select auth.uid()) or public.is_admin()) with check (user_id = (select auth.uid()) or public.is_admin());
drop policy if exists posts_delete on public.posts;
create policy posts_delete on public.posts for delete to authenticated using (user_id = (select auth.uid()) or public.is_admin());

drop policy if exists media_select on public.media;
create policy media_select on public.media for select to anon, authenticated using (true);
drop policy if exists media_insert on public.media;
create policy media_insert on public.media for insert to authenticated with check (user_id = (select auth.uid()));
drop policy if exists media_update on public.media;
create policy media_update on public.media for update to authenticated using (user_id = (select auth.uid()) or public.is_admin()) with check (user_id = (select auth.uid()) or public.is_admin());
drop policy if exists media_delete on public.media;
create policy media_delete on public.media for delete to authenticated using (user_id = (select auth.uid()) or public.is_admin());

drop policy if exists comments_select on public.comments;
create policy comments_select on public.comments for select to anon, authenticated using (true);
drop policy if exists comments_insert on public.comments;
create policy comments_insert on public.comments for insert to authenticated with check (user_id = (select auth.uid()));
drop policy if exists comments_update on public.comments;
create policy comments_update on public.comments for update to authenticated using (user_id = (select auth.uid()) or public.is_admin()) with check (user_id = (select auth.uid()) or public.is_admin());
drop policy if exists comments_delete on public.comments;
create policy comments_delete on public.comments for delete to authenticated using (user_id = (select auth.uid()) or public.is_admin());

drop policy if exists likes_select on public.likes;
create policy likes_select on public.likes for select to anon, authenticated using (true);
drop policy if exists likes_insert on public.likes;
create policy likes_insert on public.likes for insert to authenticated with check (user_id = (select auth.uid()));
drop policy if exists likes_delete on public.likes;
create policy likes_delete on public.likes for delete to authenticated using (user_id = (select auth.uid()));

drop policy if exists messages_select on public.messages;
create policy messages_select on public.messages for select to authenticated using (sender_id = (select auth.uid()) or recipient_id = (select auth.uid()));
drop policy if exists messages_insert on public.messages;
create policy messages_insert on public.messages for insert to authenticated with check (sender_id = (select auth.uid()));
drop policy if exists messages_update on public.messages;
create policy messages_update on public.messages for update to authenticated using (sender_id = (select auth.uid()) or recipient_id = (select auth.uid())) with check (sender_id = (select auth.uid()) or recipient_id = (select auth.uid()));
drop policy if exists messages_delete on public.messages;
create policy messages_delete on public.messages for delete to authenticated using (sender_id = (select auth.uid()));

drop policy if exists notifications_select on public.notifications;
create policy notifications_select on public.notifications for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists notifications_update on public.notifications;
create policy notifications_update on public.notifications for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists notifications_delete on public.notifications;
create policy notifications_delete on public.notifications for delete to authenticated using (user_id = (select auth.uid()));
drop policy if exists notifications_insert on public.notifications;
create policy notifications_insert on public.notifications for insert to authenticated with check (public.is_admin());

drop policy if exists communities_select on public.communities;
create policy communities_select on public.communities for select to anon, authenticated using (true);
drop policy if exists communities_insert on public.communities;
create policy communities_insert on public.communities for insert to authenticated with check (owner_id = (select auth.uid()) or (owner_id is null and public.is_admin()));
drop policy if exists communities_update on public.communities;
create policy communities_update on public.communities for update to authenticated using (owner_id = (select auth.uid()) or public.is_admin()) with check (owner_id = (select auth.uid()) or public.is_admin());
drop policy if exists communities_delete on public.communities;
create policy communities_delete on public.communities for delete to authenticated using (owner_id = (select auth.uid()) or public.is_admin());

drop policy if exists community_members_select on public.community_members;
create policy community_members_select on public.community_members for select to anon, authenticated using (true);
drop policy if exists community_members_insert on public.community_members;
create policy community_members_insert on public.community_members for insert to authenticated with check (user_id = (select auth.uid()));
drop policy if exists community_members_delete on public.community_members;
create policy community_members_delete on public.community_members for delete to authenticated using (user_id = (select auth.uid()) or public.is_admin() or exists(select 1 from public.communities c where c.id = community_id and c.owner_id = (select auth.uid())));

drop policy if exists reports_select on public.reports;
create policy reports_select on public.reports for select to authenticated using (reporter_id = (select auth.uid()) or public.is_admin());
drop policy if exists reports_insert on public.reports;
create policy reports_insert on public.reports for insert to authenticated with check (reporter_id = (select auth.uid()));
drop policy if exists reports_update on public.reports;
create policy reports_update on public.reports for update to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists reports_delete on public.reports;
create policy reports_delete on public.reports for delete to authenticated using (public.is_admin());

drop policy if exists announcements_select on public.announcements;
create policy announcements_select on public.announcements for select to anon, authenticated using (published or public.is_admin());
drop policy if exists announcements_write on public.announcements;
create policy announcements_write on public.announcements for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists faq_select on public.faq;
create policy faq_select on public.faq for select to anon, authenticated using (published or public.is_admin());
drop policy if exists faq_write on public.faq;
create policy faq_write on public.faq for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists rules_select on public.rules;
create policy rules_select on public.rules for select to anon, authenticated using (published or public.is_admin());
drop policy if exists rules_write on public.rules;
create policy rules_write on public.rules for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists app_releases_select on public.app_releases;
create policy app_releases_select on public.app_releases for select to anon, authenticated using (true);
drop policy if exists app_releases_write on public.app_releases;
create policy app_releases_write on public.app_releases for all to authenticated using (public.is_admin()) with check (public.is_admin());

grant usage on schema public to anon, authenticated;
grant select on all tables in schema public to anon, authenticated;
grant insert, update, delete on all tables in schema public to authenticated;
revoke insert, update, delete on all tables in schema public from anon;

-- Official TRILORA communities (system owned; no fake user activity).
insert into public.communities (slug, owner_id, name, description, thumb, category) values
  ('trilora-official', null, '{"en":"TRILORA Official","ro":"TRILORA Oficial"}', '{"en":"News, releases and platform updates from the TRILORA team.","ro":"Noutăți, lansări și actualizări ale platformei TRILORA."}', '/images/park-autumn.jpg', '{"en":"Official","ro":"Oficial"}'),
  ('retro-clips', null, '{"en":"Retro Clips","ro":"Clipuri Retro"}', '{"en":"Classic clips that still make us laugh.","ro":"Clipuri clasice care ne fac încă să râdem."}', '/images/park-autumn.jpg', '{"en":"Funny","ro":"Amuzant"}'),
  ('romanian-folk', null, '{"en":"Romanian Folk","ro":"Folclor Românesc"}', '{"en":"Doine, balade and folk music from Romania.","ro":"Doine, balade și muzică folk din România."}', '/images/park-autumn.jpg', '{"en":"Folk","ro":"Folk"}')
on conflict (slug) do nothing;

insert into public.announcements (title, body, pinned, published)
select '{"en":"TRILORA is live on Supabase","ro":"TRILORA este live pe Supabase"}'::jsonb,
       '{"en":"Accounts, clips, comments, messages and communities now use the TRILORA Supabase project.","ro":"Conturile, clipurile, comentariile, mesajele și comunitățile folosesc acum proiectul Supabase TRILORA."}'::jsonb,
       true, true
where not exists (select 1 from public.announcements);
