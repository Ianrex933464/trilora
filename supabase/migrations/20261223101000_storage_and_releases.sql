-- TRILORA storage bucket and mobile release catalog.
-- Public bucket, 6 MB limit, uploads must stay in the user's own folder.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('trilora-media', 'trilora-media', true, 6291456, array['image/jpeg','image/png','image/webp','image/gif','audio/mpeg','audio/mp4','audio/ogg','audio/wav','video/mp4','video/webm'])
on conflict (id) do update set public = true, file_size_limit = 6291456, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "trilora media public read" on storage.objects;
create policy "trilora media public read" on storage.objects for select to anon, authenticated using (bucket_id = 'trilora-media');

drop policy if exists "trilora media authenticated upload" on storage.objects;
create policy "trilora media authenticated upload" on storage.objects for insert to authenticated with check (bucket_id = 'trilora-media' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "trilora media owner update" on storage.objects;
create policy "trilora media owner update" on storage.objects for update to authenticated using (bucket_id = 'trilora-media' and owner = (select auth.uid())) with check (bucket_id = 'trilora-media' and owner = (select auth.uid()));

drop policy if exists "trilora media owner delete" on storage.objects;
create policy "trilora media owner delete" on storage.objects for delete to authenticated using (bucket_id = 'trilora-media' and owner = (select auth.uid()));

-- Real release catalog. The APK is the GitHub release asset of this repository.
insert into public.app_releases (platform, name, version, file_name, download_url, min_os, released_at, size_bytes, sha256, available, source_url, instructions, notes) values
('android', 'TRILORA for Android', '1.0.0', 'trilora-android-1.0.0.apk', 'https://github.com/Ianrex933464/trilora-social/releases/download/v1.0.0/trilora-android-1.0.0.apk', 'Android 4.0 (API 14) or newer', '2026-12-22', 117076, 'a17378c10c6baa47461cf8e9b28c5173e3dc10b8bf77b8b0f656257f86190547', true, null,
 '["Download the official TRILORA APK on this page.","Open the downloaded file on your Android device.","If Android asks, allow installation from this source in Settings.","Install the app, open MENU and choose Server settings, then check the Supabase project URL.","Create an account or sign in with your TRILORA username and password."]'::jsonb,
 '["Native Java interface for Android 4.0+ (minSdk 14, targetSdk 34) with no WebView and no AndroidX dependencies.","Classic Trilulilu-style mobile layout: green action bar, Feed / Prieteni / Cont tabs, white feed cards, category bar, round upload button, friends grid, profile cover and dark media detail page.","Connected directly to the TRILORA Supabase project: accounts, profiles, uploads up to 6 MB, comments, likes and follows.","Configurable Supabase project URL. Only the public publishable key is embedded. TLS 1.2 is enabled when the device supports it.","English and Romanian interface."]'::jsonb),
('ios', 'TRILORA for iOS', '1.0.0', null, null, 'iOS 5.0 or newer', null, null, null, false, 'https://github.com/Ianrex933464/trilora-social/tree/main/apps/ios',
 '["Open apps/ios on a Mac with Xcode command line tools and run ./build.sh (see apps/ios/README.md).","The source uses only iOS 5 compatible APIs and sets MinimumOSVersion 5.0.","Set CODE_SIGN_IDENTITY and PROVISIONING_PROFILE to produce a signed IPA.","Install the signed IPA with Xcode, Apple Configurator or a mobile device management tool.","No signed IPA exists because no macOS or Apple signing identity is available."]'::jsonb,
 '["Native Objective-C UIKit interface with iOS 5 compatible APIs (no Swift, no modern-only frameworks).","Talks directly to the TRILORA Supabase project with NSURLConnection and NSJSONSerialization.","Source only. No iOS build toolchain exists on the Linux build machine, so no IPA was produced or tested."]'::jsonb)
on conflict (platform, version) do update set name = excluded.name, file_name = excluded.file_name, download_url = excluded.download_url, min_os = excluded.min_os, released_at = excluded.released_at, size_bytes = excluded.size_bytes, sha256 = excluded.sha256, available = excluded.available, source_url = excluded.source_url, instructions = excluded.instructions, notes = excluded.notes;
