-- TRILORA REST API RPCs used by the website and both mobile apps.
-- All functions run as the caller (security invoker) unless noted, so RLS applies.

create or replace function public.app_state() returns jsonb
language sql stable security invoker set search_path = public as $$
  select jsonb_build_object(
    'users', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', p.id, 'username', p.username, 'name', p.name, 'bio', p.bio, 'color', p.color,
        'location', p.location, 'joined', to_char(p.joined, 'YYYY-MM-DD'), 'verified', p.verified,
        'role', p.role, 'vip', p.vip, 'avatar_url', p.avatar_url,
        'following', coalesce((select jsonb_agg(f.following_id) from public.follows f where f.follower_id = p.id), '[]'::jsonb),
        'followers', coalesce((select jsonb_agg(f.follower_id) from public.follows f where f.following_id = p.id), '[]'::jsonb)
      ) order by p.created_at)
      from public.profiles p
    ), '[]'::jsonb),
    'media', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', m.id, 'type', m.type, 'title', m.title, 'description', m.description, 'userId', m.user_id,
        'category', m.category, 'thumb', m.thumb, 'fileUrl', m.file_url, 'mimeType', m.mime_type,
        'duration', m.duration, 'views', m.views, 'tags', to_jsonb(m.tags), 'featured', m.featured,
        'createdAt', m.created_at,
        'likes', coalesce((select jsonb_agg(l.user_id) from public.likes l where l.media_id = m.id), '[]'::jsonb)
      ) order by m.created_at desc)
      from public.media m
    ), '[]'::jsonb),
    'posts', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', p.id, 'userId', p.user_id, 'text', p.text, 'createdAt', p.created_at,
        'likes', coalesce((select jsonb_agg(l.user_id) from public.likes l where l.post_id = p.id), '[]'::jsonb)
      ) order by p.created_at desc)
      from public.posts p
    ), '[]'::jsonb),
    'comments', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', c.id, 'mediaId', c.media_id, 'userId', c.user_id, 'text', c.text, 'createdAt', c.created_at
      ) order by c.created_at asc)
      from public.comments c
    ), '[]'::jsonb),
    'messages', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', msg.id, 'from', msg.sender_id, 'to', msg.recipient_id, 'text', msg.text, 'read', msg.read, 'createdAt', msg.created_at
      ) order by msg.created_at asc)
      from public.messages msg
    ), '[]'::jsonb),
    'groups', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', c.id, 'name', c.name, 'description', c.description, 'thumb', c.thumb, 'category', c.category,
        'members', coalesce((select jsonb_agg(cm.user_id) from public.community_members cm where cm.community_id = c.id), '[]'::jsonb),
        'memberCount', (select count(*) from public.community_members cm where cm.community_id = c.id)
      ) order by c.created_at asc)
      from public.communities c
    ), '[]'::jsonb),
    'collections', '[]'::jsonb,
    'notifications', case when auth.uid() is null then '[]'::jsonb else coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', n.id, 'icon', n.icon, 'text', n.text, 'href', n.href, 'read', n.read, 'createdAt', n.created_at
      ) order by n.created_at desc)
      from public.notifications n
      where n.user_id = auth.uid()
    ), '[]'::jsonb) end,
    'currentUserId', auth.uid()::text,
    'version', 1
  );
$$;
revoke all on function public.app_state() from public;
grant execute on function public.app_state() to anon, authenticated;

create or replace function public.trilora_toggle_media_like(p_media_id uuid) returns void
language plpgsql security invoker set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Sign in to continue.' using errcode = '42501'; end if;
  delete from public.likes where user_id = auth.uid() and media_id = p_media_id;
  if not found then insert into public.likes (user_id, media_id) values (auth.uid(), p_media_id); end if;
end $$;

create or replace function public.trilora_toggle_post_like(p_post_id uuid) returns void
language plpgsql security invoker set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Sign in to continue.' using errcode = '42501'; end if;
  delete from public.likes where user_id = auth.uid() and post_id = p_post_id;
  if not found then insert into public.likes (user_id, post_id) values (auth.uid(), p_post_id); end if;
end $$;

create or replace function public.trilora_toggle_follow(p_username text) returns void
language plpgsql security invoker set search_path = public as $$
declare target uuid;
begin
  if auth.uid() is null then raise exception 'Sign in to continue.' using errcode = '42501'; end if;
  select id into target from public.profiles where lower(username) = lower(trim(p_username));
  if target is null then raise exception 'Profile not found.' using errcode = 'P0002'; end if;
  if target = auth.uid() then raise exception 'You cannot follow yourself.' using errcode = 'P0001'; end if;
  delete from public.follows where follower_id = auth.uid() and following_id = target;
  if not found then insert into public.follows (follower_id, following_id) values (auth.uid(), target); end if;
end $$;

create or replace function public.trilora_add_post(p_text text) returns uuid
language plpgsql security invoker set search_path = public as $$
declare new_id uuid; clean text := left(trim(coalesce(p_text, '')), 2000);
begin
  if auth.uid() is null then raise exception 'Sign in to continue.' using errcode = '42501'; end if;
  if length(clean) = 0 then raise exception 'Write something first.' using errcode = 'P0001'; end if;
  insert into public.posts (user_id, text) values (auth.uid(), jsonb_build_object('en', clean, 'ro', clean)) returning id into new_id;
  return new_id;
end $$;

create or replace function public.trilora_add_comment(p_media_id uuid, p_text text) returns uuid
language plpgsql security invoker set search_path = public as $$
declare new_id uuid; clean text := left(trim(coalesce(p_text, '')), 1000);
begin
  if auth.uid() is null then raise exception 'Sign in to continue.' using errcode = '42501'; end if;
  if length(clean) = 0 then raise exception 'Write a comment first.' using errcode = 'P0001'; end if;
  insert into public.comments (media_id, user_id, text) values (p_media_id, auth.uid(), jsonb_build_object('en', clean, 'ro', clean)) returning id into new_id;
  return new_id;
end $$;

create or replace function public.trilora_send_message(p_recipient_username text, p_text text) returns uuid
language plpgsql security invoker set search_path = public as $$
declare target uuid; new_id uuid; clean text := left(trim(coalesce(p_text, '')), 2000);
begin
  if auth.uid() is null then raise exception 'Sign in to continue.' using errcode = '42501'; end if;
  if length(clean) = 0 then raise exception 'Write a message first.' using errcode = 'P0001'; end if;
  select id into target from public.profiles where lower(username) = lower(trim(p_recipient_username));
  if target is null then raise exception 'Profile not found.' using errcode = 'P0002'; end if;
  if target = auth.uid() then raise exception 'You cannot message yourself.' using errcode = 'P0001'; end if;
  insert into public.messages (sender_id, recipient_id, text) values (auth.uid(), target, jsonb_build_object('en', clean, 'ro', clean)) returning id into new_id;
  return new_id;
end $$;

create or replace function public.trilora_mark_conversation_read(p_other_username text) returns void
language plpgsql security invoker set search_path = public as $$
declare other uuid;
begin
  if auth.uid() is null then raise exception 'Sign in to continue.' using errcode = '42501'; end if;
  select id into other from public.profiles where lower(username) = lower(trim(p_other_username));
  if other is null then return; end if;
  update public.messages set read = true where recipient_id = auth.uid() and sender_id = other and read = false;
end $$;

create or replace function public.trilora_mark_notifications_read(p_id uuid default null) returns void
language plpgsql security invoker set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Sign in to continue.' using errcode = '42501'; end if;
  update public.notifications set read = true where user_id = auth.uid() and read = false and (p_id is null or id = p_id);
end $$;

create or replace function public.trilora_toggle_community(p_community_id uuid) returns void
language plpgsql security invoker set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Sign in to continue.' using errcode = '42501'; end if;
  delete from public.community_members where community_id = p_community_id and user_id = auth.uid();
  if not found then insert into public.community_members (community_id, user_id) values (p_community_id, auth.uid()); end if;
end $$;

create or replace function public.trilora_register_media(
  p_type text, p_title text, p_description text, p_category text, p_thumb text,
  p_file_url text default '', p_mime_type text default null, p_duration integer default 0
) returns uuid
language plpgsql security invoker set search_path = public as $$
declare new_id uuid; clean_title text := left(trim(coalesce(p_title, '')), 160); clean_desc text := left(trim(coalesce(p_description, '')), 1000);
begin
  if auth.uid() is null then raise exception 'Sign in to continue.' using errcode = '42501'; end if;
  if p_type not in ('video','music','image') then raise exception 'Invalid media type.' using errcode = 'P0001'; end if;
  if length(clean_title) = 0 then raise exception 'Title is required.' using errcode = 'P0001'; end if;
  insert into public.media (user_id, type, title, description, category, thumb, file_url, mime_type, duration)
  values (auth.uid(), p_type, jsonb_build_object('en', clean_title, 'ro', clean_title), jsonb_build_object('en', clean_desc, 'ro', clean_desc), coalesce(nullif(p_category, ''), 'funny'), coalesce(p_thumb, ''), coalesce(p_file_url, ''), p_mime_type, greatest(coalesce(p_duration, 0), 0))
  returning id into new_id;
  return new_id;
end $$;

-- Admin helpers. Security definer, but they refuse every non-admin caller.
create or replace function public.admin_list_users() returns jsonb
language plpgsql stable security definer set search_path = public, auth as $$
begin
  if not public.is_admin() then raise exception 'Administrator access is required.' using errcode = '42501'; end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', p.id, 'username', p.username, 'name', p.name, 'email', u.email, 'role', p.role,
      'verified', p.verified, 'created_at', p.created_at,
      'uploads', (select count(*) from public.media m where m.user_id = p.id)
    ) order by p.created_at)
    from public.profiles p left join auth.users u on u.id = p.id
  ), '[]'::jsonb);
end $$;

create or replace function public.admin_stats() returns jsonb
language plpgsql stable security definer set search_path = public, auth as $$
begin
  if not public.is_admin() then raise exception 'Administrator access is required.' using errcode = '42501'; end if;
  return jsonb_build_object(
    'users', (select count(*) from public.profiles),
    'verifiedUsers', (select count(*) from public.profiles where verified),
    'admins', (select count(*) from public.profiles where role = 'admin'),
    'media', (select count(*) from public.media),
    'posts', (select count(*) from public.posts),
    'comments', (select count(*) from public.comments),
    'messages', (select count(*) from public.messages),
    'groups', (select count(*) from public.communities),
    'sessions', (select count(*) from auth.sessions),
    'uploadFiles', (select count(*) from public.media where coalesce(file_url, '') <> ''),
    'uploadBytes', 0,
    'dbBytes', pg_database_size(current_database())
  );
end $$;

revoke all on function public.trilora_toggle_media_like(uuid) from public;
revoke all on function public.trilora_toggle_post_like(uuid) from public;
revoke all on function public.trilora_toggle_follow(text) from public;
revoke all on function public.trilora_add_post(text) from public;
revoke all on function public.trilora_add_comment(uuid, text) from public;
revoke all on function public.trilora_send_message(text, text) from public;
revoke all on function public.trilora_mark_conversation_read(text) from public;
revoke all on function public.trilora_mark_notifications_read(uuid) from public;
revoke all on function public.trilora_toggle_community(uuid) from public;
revoke all on function public.trilora_register_media(text, text, text, text, text, text, text, integer) from public;
revoke all on function public.admin_list_users() from public;
revoke all on function public.admin_stats() from public;

grant execute on function public.trilora_toggle_media_like(uuid) to authenticated;
grant execute on function public.trilora_toggle_post_like(uuid) to authenticated;
grant execute on function public.trilora_toggle_follow(text) to authenticated;
grant execute on function public.trilora_add_post(text) to authenticated;
grant execute on function public.trilora_add_comment(uuid, text) to authenticated;
grant execute on function public.trilora_send_message(text, text) to authenticated;
grant execute on function public.trilora_mark_conversation_read(text) to authenticated;
grant execute on function public.trilora_mark_notifications_read(uuid) to authenticated;
grant execute on function public.trilora_toggle_community(uuid) to authenticated;
grant execute on function public.trilora_register_media(text, text, text, text, text, text, text, integer) to authenticated;
grant execute on function public.trilora_admin_list_users() to authenticated;
grant execute on function public.admin_stats() to authenticated;
