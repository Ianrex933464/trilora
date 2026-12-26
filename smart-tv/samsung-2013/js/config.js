// TRILORA TV — configuration.
// The app is installed from a USB drive (see docs/USB_INSTALL.md). No laptop
// IP address, sync server or IP Setting is used. The TV connects directly to
// the TRILORA gateway over HTTPS after the app starts.

window.TRILORA_CONFIG = {
  // TRILORA TV gateway (Supabase Edge Function). It talks to the TRILORA Supabase
  // project on the server side, so no Supabase key is stored on the TV.
  GATEWAY_URL: 'https://gsgtjmlaaegvapowklgz.supabase.co/functions/v1/trilora-tv',

  // Compatibility mode for the 2013 Samsung Smart TV (Orsay).
  // When true, the app asks the Supabase gateway for the compat-2013 reply
  // (ASCII-only JSONP, no UTF-8 decoding, no CORS preflight) and tries a
  // <script> request before XMLHttpRequest. Keep this true on the TV.
  TV_COMPAT: true,

  // Shown on the loading and error screens.
  VERSION: '1.1.0',

  // Language used for titles and descriptions returned by the gateway: 'ro' or 'en'.
  LANG: 'ro',

  // Public TRILORA website. Used only as a text reference on error screens.
  SITE_URL: 'https://ianrex933464.github.io/trilora-social/',

  // Network timeout in milliseconds.
  REQUEST_TIMEOUT: 15000,

  // Seconds skipped by FF / RW and LEFT / RIGHT in the player.
  SEEK_STEP: 10
};
