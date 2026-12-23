-- Rebuilt TRILORA Android APK (Supabase backend) metadata and final release notes.
update public.app_releases
set size_bytes = 117076,
    sha256 = 'a17378c10c6baa47461cf8e9b28c5173e3dc10b8bf77b8b0f656257f86190547',
    download_url = 'https://github.com/Ianrex933464/trilora-social/releases/download/v1.0.0/trilora-android-1.0.0.apk',
    instructions = '["Download the official TRILORA APK on this page.","Open the downloaded file on your Android device.","If Android asks, allow installation from this source in Settings.","Install the app, open MENU and choose Server settings, then check the Supabase project URL.","Create an account or sign in with your TRILORA username and password."]'::jsonb,
    notes = '["Native Java interface for Android 4.0+ (minSdk 14, targetSdk 34) with no WebView and no AndroidX dependencies.","Classic Trilulilu-style mobile layout: green action bar, Feed / Prieteni / Cont tabs, white feed cards, category bar, round upload button, friends grid, profile cover and dark media detail page.","Connected directly to the TRILORA Supabase project: accounts, profiles, uploads up to 6 MB, comments, likes and follows.","Configurable Supabase project URL. Only the public publishable key is embedded. TLS 1.2 is enabled when the device supports it.","English and Romanian interface."]'::jsonb
where platform = 'android' and version = '1.0.0';
