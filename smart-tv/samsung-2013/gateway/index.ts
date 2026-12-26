// TRILORA TV gateway — Supabase Edge Function (Deno).
//
// Purpose: give the 2013 Samsung Smart TV (Orsay) one small JSON API that only
// uses GET/POST and plain query strings. The TV never sees a Supabase key.
// The gateway calls the existing TRILORA Supabase project server-side with the
// public publishable key and Row Level Security applies as usual.
//
// Deploy:  supabase functions deploy trilora-tv --no-verify-jwt --project-ref gsgtjmlaaegvapowklgz
// URL:     https://gsgtjmlaaegvapowklgz.supabase.co/functions/v1/trilora-tv
//
// Endpoints:
//   GET  ?action=ping
//   GET  ?action=state&lang=ro|en          -> { ok, media: [...], users: [...] }
//   POST ?action=login   { identifier, password } -> { ok, session, user }
//   GET  ?action=me      (Authorization: Bearer <access token>) -> { ok, user }
//
// JSONP: any GET action accepts ?callback=<jsFunctionName>. The gateway then
// answers with "<jsFunctionName>({ ... });" (application/javascript). Old TV
// browsers that block cross-domain XMLHttpRequest can load this with a <script>
// tag instead. The callback name must be a plain JavaScript identifier.
//
// 2013 Smart TV compatibility mode: add ?compat=1 or ?tv=2013 to any GET
// request, or use ?action=compat. The gateway then answers with a smaller,
// ASCII-only script (non-ASCII letters are written as \uXXXX) so old Orsay
// browsers never depend on UTF-8 decoding. The payload is the same real data.
//   GET  ?action=compat&tv=2013        -> { ok, mode: "compat-2013", users, media }
//   GET  ?action=state&compat=1&callback=name -> name({ ok, mode, users, media });

const SUPABASE_URL = (Deno.env.get('SUPABASE_URL') || 'https://gsgtjmlaaegvapowklgz.supabase.co').replace(/\/+$/, '');
// Public, publishable key. It is designed to be public and RLS protects the data.
// Never put a secret / service_role key in this file.
const SUPABASE_KEY = Deno.env.get('TRILORA_PUBLISHABLE_KEY') || 'sb_publishable_IEWiOrrPh44vCDyKGwZpIg_QUir0CT0';
const SITE_BASE = 'https://ianrex933464.github.io/trilora-social/';

const CORS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, apikey',
  'Access-Control-Max-Age': '86400',
};

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...CORS,
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

// ASCII-only JSON text. Characters above 0x7E are written as \uXXXX so old TV
// browsers and script tags do not need UTF-8 support to read the reply.
function asciiJson(value: unknown): string {
  return JSON.stringify(value).replace(/[\u007f-\uffff]/g, (ch) => {
    return '\\u' + ('0000' + ch.charCodeAt(0).toString(16)).slice(-4);
  });
}

function absUrl(value: unknown): string {
  const url = String(value || '').trim();
  if (!url) return '';
  if (/^https?:\/\//i.test(url)) return url;
  if (url.indexOf('data:') === 0) return '';
  return SITE_BASE + url.replace(/^\/+/, '');
}

function text(value: unknown, lang: 'ro' | 'en'): string {
  if (typeof value === 'string') return value;
  if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    const picked = record[lang] ?? record.ro ?? record.en;
    if (typeof picked === 'string') return picked;
  }
  return '';
}

async function rest(path: string, init: RequestInit = {}, token?: string): Promise<Response> {
  const headers: Record<string, string> = {
    apikey: SUPABASE_KEY,
    Authorization: `Bearer ${token || SUPABASE_KEY}`,
    ...(init.headers as Record<string, string> | undefined),
  };
  return await fetch(`${SUPABASE_URL}${path}`, { ...init, headers });
}

interface RawUser {
  id: string;
  username: string;
  name: string;
  avatar_url?: string | null;
  location?: string;
  joined?: string;
  followers?: string[];
  following?: string[];
  verified?: boolean;
  vip?: boolean;
}

interface RawMedia {
  id: string;
  type: string;
  title: unknown;
  description?: unknown;
  userId: string;
  category?: string;
  thumb?: string;
  fileUrl?: string;
  mimeType?: string | null;
  duration?: number;
  views?: number;
  tags?: string[];
  featured?: boolean;
  createdAt?: string;
  likes?: string[];
}

async function loadState(lang: 'ro' | 'en') {
  const response = await rest('/rest/v1/rpc/app_state', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{}',
  });
  if (!response.ok) {
    throw new Error(`TRILORA backend answered HTTP ${response.status}.`);
  }
  const data = (await response.json()) as {
    users?: RawUser[];
    media?: RawMedia[];
    comments?: { mediaId: string }[];
  };
  const commentCounts: Record<string, number> = {};
  (data.comments || []).forEach((comment) => {
    commentCounts[comment.mediaId] = (commentCounts[comment.mediaId] || 0) + 1;
  });

  const users = (data.users || []).map((user) => ({
    id: user.id,
    username: user.username,
    name: user.name,
    avatar: absUrl(user.avatar_url),
    location: user.location || '',
    joined: user.joined || '',
    followers: (user.followers || []).length,
    following: (user.following || []).length,
    verified: !!user.verified,
    vip: !!user.vip,
  }));
  const byId: Record<string, { username: string; name: string; avatar: string }> = {};
  users.forEach((user) => {
    byId[user.id] = { username: user.username, name: user.name, avatar: user.avatar };
  });

  const media = (data.media || []).map((item) => {
    const author = byId[item.userId] || { username: '', name: 'TRILORA', avatar: '' };
    return {
      id: item.id,
      type: item.type,
      title: text(item.title, lang),
      description: text(item.description, lang),
      category: item.category || 'funny',
      thumb: absUrl(item.thumb),
      url: absUrl(item.fileUrl),
      mime: item.mimeType || '',
      duration: Math.max(0, Number(item.duration) || 0),
      views: Math.max(0, Number(item.views) || 0),
      likes: (item.likes || []).length,
      comments: commentCounts[item.id] || 0,
      tags: item.tags || [],
      featured: !!item.featured,
      createdAt: item.createdAt || '',
      author: { username: author.username, name: author.name, avatar: author.avatar },
    };
  });

  return { users, media };
}

Deno.serve(async (request: Request): Promise<Response> => {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  const url = new URL(request.url);
  const action = url.searchParams.get('action') || 'state';
  const rawLang = (url.searchParams.get('lang') || 'ro').toLowerCase();
  const lang: 'ro' | 'en' = rawLang === 'en' ? 'en' : 'ro';
  const rawCallback = url.searchParams.get('callback') || '';
  const callback = /^[A-Za-z_$][A-Za-z0-9_$]{0,63}$/.test(rawCallback) ? rawCallback : '';
  // Compatibility mode for the 2013 Samsung Smart TV (Orsay) app only.
  const compat = url.searchParams.get('compat') === '1' || url.searchParams.get('tv') === '2013' || action === 'compat';

  // GET actions can answer as JSONP when the TV sends ?callback=name.
  function reply(body: unknown, status = 200): Response {
    const mode: Record<string, string> = compat ? { 'X-TRILORA-Mode': 'compat-2013' } : {};
    const text = compat ? asciiJson(body) : JSON.stringify(body);
    if (callback && request.method === 'GET') {
      return new Response(callback + '(' + text + ');', {
        status,
        headers: {
          ...CORS,
          ...mode,
          'Content-Type': 'application/javascript; charset=utf-8',
          'Cache-Control': 'no-store',
        },
      });
    }
    if (compat) {
      return new Response(text, {
        status,
        headers: {
          ...CORS,
          ...mode,
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'no-store',
        },
      });
    }
    return json(body, status);
  }

  try {
    if (action === 'ping') {
      return reply({ ok: true, service: 'trilora-tv', time: new Date().toISOString() });
    }

    if (action === 'state' || action === 'compat') {
      const state = await loadState(lang);
      const response: Record<string, unknown> = {
        ok: true,
        updatedAt: new Date().toISOString(),
        users: state.users,
        media: state.media,
      };
      if (compat) response.mode = 'compat-2013';
      return reply(response);
    }

    if (action === 'login') {
      if (request.method !== 'POST') return reply({ ok: false, error: 'Use POST.' }, 405);
      const body = (await request.json().catch(() => ({}))) as { identifier?: string; password?: string };
      const identifier = String(body.identifier || '').trim();
      const password = String(body.password || '');
      if (!identifier || !password) return reply({ ok: false, error: 'Enter your username and password.' }, 400);

      let email = identifier;
      if (identifier.indexOf('@') === -1) {
        const lookup = await rest('/rest/v1/rpc/resolve_login_email', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ p_identifier: identifier }),
        });
        if (!lookup.ok) return reply({ ok: false, error: 'TRILORA backend is not available.' }, 502);
        email = String((await lookup.json().catch(() => '')) || '');
        if (!email) return reply({ ok: false, error: 'Wrong username or password.' }, 401);
      }

      const token = await rest('/auth/v1/token?grant_type=password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const session = await token.json().catch(() => ({}));
      if (!token.ok || !session.access_token) {
        const message = String(session.error_description || session.msg || session.error || '');
        const error = /invalid/i.test(message) ? 'Wrong username or password.' : message || 'Sign in failed.';
        return reply({ ok: false, error }, token.status === 400 ? 401 : token.status);
      }

      return reply({
        ok: true,
        session: {
          accessToken: session.access_token,
          refreshToken: session.refresh_token || '',
          expiresAt: session.expires_at || 0,
          userId: session.user?.id || '',
          email: session.user?.email || '',
        },
      });
    }

    if (action === 'me') {
      const header = request.headers.get('Authorization') || '';
      const token = header.replace(/^Bearer\s+/i, '').trim();
      if (!token) return reply({ ok: false, error: 'Sign in first.' }, 401);
      const userResponse = await rest('/auth/v1/user', {}, token);
      if (!userResponse.ok) return reply({ ok: false, error: 'Session expired.' }, 401);
      const authUser = (await userResponse.json().catch(() => ({}))) as { id?: string; email?: string };
      const state = await loadState(lang);
      const profile = state.users.find((user) => user.id === authUser.id) || null;
      return reply({ ok: true, user: profile, email: authUser.email || '' });
    }

    return reply({ ok: false, error: 'Unknown action.' }, 404);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return reply({ ok: false, error: message || 'Gateway error.' }, 502);
  }
});
