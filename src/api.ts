import type { AppNotification, AppState, Comment, Group, LText, MediaItem, Message, Post, User } from './types';

/**
 * TRILORA client for the existing Supabase project.
 *
 * Every request goes directly to the TRILORA Supabase backend:
 *   - Supabase Auth  (/auth/v1)    for accounts and sessions
 *   - PostgREST      (/rest/v1)    for data (Row Level Security applies)
 *   - Storage        (/storage/v1) for uploaded media
 *
 * Configuration comes from Vite environment variables (see .env.example):
 *   VITE_SUPABASE_URL               https://<project-ref>.supabase.co
 *   VITE_SUPABASE_PUBLISHABLE_KEY   sb_publishable_... (public by design)
 * The Supabase secret key is never used in the browser, the APK or the IPA.
 */
const env = (import.meta as ImportMeta & { env?: Record<string, string | undefined> }).env ?? {};
const DEFAULT_SUPABASE_URL = 'https://gsgtjmlaaegvapowklgz.supabase.co';
const DEFAULT_PUBLISHABLE_KEY = 'sb_publishable_IEWiOrrPh44vCDyKGwZpIg_QUir0CT0';

export const SUPABASE_URL = (env.VITE_SUPABASE_URL?.trim() || DEFAULT_SUPABASE_URL).replace(/\/+$/, '');
export const SUPABASE_PUBLISHABLE_KEY = (env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim() || DEFAULT_PUBLISHABLE_KEY).trim();
export const API_BASE = `${SUPABASE_URL}/rest/v1`;
export const API_ORIGIN = SUPABASE_URL;
export const API_DOCS_URL = 'https://github.com/Ianrex933464/trilora-social/blob/main/docs/API.md';
export const STORAGE_BUCKET = 'trilora-media';

const SESSION_KEY = 'trilora:supabase:session:v1';
const MAX_UPLOAD_BYTES = 6 * 1024 * 1024;
const MIME_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'audio/mpeg': 'mp3',
  'audio/mp4': 'm4a',
  'audio/ogg': 'ogg',
  'audio/wav': 'wav',
  'video/mp4': 'mp4',
  'video/webm': 'webm',
};

export interface StoredSession {
  access_token: string;
  refresh_token: string;
  expires_at: number;
  user: { id: string; email?: string };
}

let memorySession: StoredSession | null = null;

function readSession(): StoredSession | null {
  if (typeof window === 'undefined') return memorySession;
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    if (!raw) return memorySession;
    const parsed = JSON.parse(raw) as StoredSession;
    if (!parsed?.access_token || !parsed?.user?.id) return memorySession;
    return parsed;
  } catch {
    return memorySession;
  }
}

function writeSession(session: StoredSession | null): void {
  memorySession = session;
  if (typeof window === 'undefined') return;
  try {
    if (session) window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    else window.localStorage.removeItem(SESSION_KEY);
  } catch {
    // Private mode or full storage: the in-memory session still works for this tab.
  }
}

interface AuthResponse {
  access_token?: string;
  refresh_token?: string;
  expires_at?: number;
  expires_in?: number;
  user?: { id?: string; email?: string; identities?: unknown[] };
}

function sessionFromAuth(data: AuthResponse, previous?: StoredSession | null): StoredSession | null {
  if (!data?.access_token) return null;
  const userId = data.user?.id || previous?.user.id;
  if (!userId) return null;
  const expiresAt = typeof data.expires_at === 'number' ? data.expires_at : Math.floor(Date.now() / 1000) + (data.expires_in ?? 3600);
  return {
    access_token: data.access_token,
    refresh_token: data.refresh_token || previous?.refresh_token || '',
    expires_at: expiresAt,
    user: { id: userId, email: data.user?.email || previous?.user.email },
  };
}

export function getToken(): string | null {
  return readSession()?.access_token ?? null;
}

export function setToken(token: string | null): void {
  if (!token) {
    writeSession(null);
    return;
  }
  const current = readSession();
  if (current && current.access_token === token) return;
  if (current) writeSession({ ...current, access_token: token });
}

export class ApiError extends Error {
  status: number;
  code: string;
  details?: unknown;

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export interface SessionUser extends User {
  email?: string;
  role?: 'user' | 'admin';
  verified?: boolean;
}

export interface SessionPayload {
  ok: true;
  apiVersion: string;
  state: AppState;
  currentUserId: string | null;
  user: SessionUser | null;
  role: 'user' | 'admin' | null;
  token?: string;
  verificationToken?: string;
  resetToken?: string;
  createdId?: string;
  result?: unknown;
  deleted?: string;
  [key: string]: unknown;
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE' | 'HEAD';
  body?: unknown;
  auth?: boolean;
  headers?: Record<string, string>;
  rawBody?: BodyInit;
}

interface SbResult {
  response: Response;
  data: unknown;
  text: string;
}

function parseJson(text: string): unknown {
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

function toApiError(status: number, payload: unknown, fallback = ''): ApiError {
  let body = payload;
  if (Array.isArray(body)) body = body[0];
  const record = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
  let message = String(record.msg ?? record.message ?? record.error_description ?? record.error ?? fallback ?? '').trim();
  let code = String(record.error_code ?? record.code ?? '').trim();
  if (!message) message = fallback || `TRILORA server returned HTTP ${status}.`;

  if (/Invalid login credentials/i.test(message)) {
    return new ApiError(401, 'auth.invalid', 'Wrong username or password.', payload);
  }
  if (/already been registered|already exists|User already registered/i.test(message)) {
    return new ApiError(409, 'auth.email_taken', 'An account with this email already exists.', payload);
  }
  if (/Database error saving new user/i.test(message)) {
    return new ApiError(409, 'auth.username_taken', 'That username is already taken.', payload);
  }
  if (/Password should be|password.*characters/i.test(message)) {
    return new ApiError(400, 'auth.weak_password', 'Password must be at least 6 characters.', payload);
  }
  if (/Unable to validate email|invalid email/i.test(message)) {
    return new ApiError(400, 'auth.invalid_email', 'Enter a valid email address.', payload);
  }
  if (status === 429 || /rate limit|too many/i.test(message)) {
    return new ApiError(429, 'rate.limited', 'Too many attempts. Try again in a few minutes.', payload);
  }
  if (code === '42501' || status === 401 || /JWT|Sign in to continue/i.test(message)) {
    if (/Sign in to continue/i.test(message) || code === '42501') {
      return new ApiError(401, 'auth.required', 'Sign in to continue.', payload);
    }
    return new ApiError(401, 'auth.invalid', message, payload);
  }
  if (code === 'P0002' || status === 404) {
    return new ApiError(404, code || 'not_found', message, payload);
  }
  return new ApiError(status, code || `http.${status}`, message, payload);
}

async function ensureSession(): Promise<StoredSession | null> {
  const session = readSession();
  if (!session) return null;
  const now = Math.floor(Date.now() / 1000);
  if (session.expires_at > now + 60 || !session.refresh_token) return session;
  try {
    const response = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=refresh_token`, {
      method: 'POST',
      headers: {
        apikey: SUPABASE_PUBLISHABLE_KEY,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({ refresh_token: session.refresh_token }),
    });
    const data = parseJson(await response.text()) as AuthResponse | null;
    if (response.ok && data?.access_token) {
      const next = sessionFromAuth(data, session);
      if (next) {
        writeSession(next);
        return next;
      }
    }
    if (response.status === 400 || response.status === 401) {
      writeSession(null);
      return null;
    }
    return session;
  } catch {
    return session;
  }
}

async function sbRequest(path: string, options: RequestOptions = {}): Promise<SbResult> {
  const { method = 'GET', body, auth = true, headers: extraHeaders = {}, rawBody } = options;
  const session = auth ? await ensureSession() : null;
  const headers: Record<string, string> = {
    apikey: SUPABASE_PUBLISHABLE_KEY,
    Accept: 'application/json',
    ...extraHeaders,
  };
  if (session?.access_token) headers.Authorization = `Bearer ${session.access_token}`;
  let payload: BodyInit | undefined;
  if (rawBody !== undefined) {
    payload = rawBody;
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }
  let response: Response;
  try {
    response = await fetch(`${SUPABASE_URL}${path}`, { method, headers, body: payload, cache: 'no-store' });
  } catch {
    throw new ApiError(0, 'network.offline', 'Cannot reach the TRILORA Supabase backend. Check your connection and try again.');
  }
  const text = await response.text();
  const data = parseJson(text);
  if (!response.ok) throw toApiError(response.status, data, '');
  return { response, data, text };
}

async function authRequest(path: string, body: unknown): Promise<Record<string, unknown>> {
  const result = await sbRequest(`/auth/v1${path}`, { method: 'POST', body, auth: false });
  return (result.data && typeof result.data === 'object' ? result.data : {}) as Record<string, unknown>;
}

async function restGet<T>(path: string, auth = true): Promise<T> {
  const result = await sbRequest(`/rest/v1${path}`, { method: 'GET', auth });
  return result.data as T;
}

async function rpc<T = unknown>(fn: string, args: Record<string, unknown> = {}, auth = true): Promise<T> {
  const result = await sbRequest(`/rest/v1/rpc/${fn}`, { method: 'POST', body: args, auth });
  return result.data as T;
}

export function assetUrl(path: string | undefined | null): string {
  if (!path) return '';
  if (/^(https?:|data:|blob:)/i.test(path)) return path;
  if (path.startsWith('/')) return path;
  return `${SUPABASE_URL}/storage/v1/object/public/${STORAGE_BUCKET}/${path}`;
}

// ---------------------------------------------------------------------------
// State and session payloads
// ---------------------------------------------------------------------------

interface RawState extends Partial<AppState> {
  currentUserId?: string | null;
}

async function loadState(): Promise<RawState> {
  try {
    return (await rpc<RawState>('app_state', {})) || {};
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      writeSession(null);
      const guest = await sbRequest('/rest/v1/rpc/app_state', { method: 'POST', body: {}, auth: false });
      return (guest.data as RawState) || {};
    }
    throw error;
  }
}

function emptyLText(value: unknown): LText {
  const record = (value && typeof value === 'object' ? value : {}) as Partial<LText>;
  return { en: String(record.en ?? ''), ro: String(record.ro ?? record.en ?? '') };
}

async function bootstrapPayload(extra: Record<string, unknown> = {}): Promise<SessionPayload> {
  const session = readSession();
  const raw = await loadState();
  const meId = session?.user.id ?? null;

  const rawUsers = Array.isArray(raw.users) ? raw.users : [];
  const users: User[] = rawUsers.map((entry) => {
    const u = entry as unknown as User & { email?: string };
    const mapped: User = {
      id: String(u.id),
      username: String(u.username ?? ''),
      name: String(u.name ?? u.username ?? ''),
      color: String(u.color ?? '#1468a3'),
      bio: emptyLText(u.bio),
      location: String(u.location ?? ''),
      joined: String(u.joined ?? '').slice(0, 10),
      following: Array.isArray(u.following) ? u.following.map(String) : [],
      followers: Array.isArray(u.followers) ? u.followers.map(String) : [],
      verified: Boolean(u.verified),
      role: String(u.role ?? 'user'),
      vip: Boolean(u.vip),
    };
    if (meId && mapped.id === meId) {
      mapped.email = session?.user.email;
    }
    return mapped;
  });

  const media: MediaItem[] = (Array.isArray(raw.media) ? raw.media : []).map((entry) => {
    const m = entry as unknown as MediaItem;
    return {
      id: String(m.id),
      type: m.type,
      title: emptyLText(m.title),
      description: emptyLText(m.description),
      userId: String(m.userId),
      category: String(m.category ?? 'funny'),
      thumb: String(m.thumb ?? ''),
      duration: Number(m.duration ?? 0),
      views: Number(m.views ?? 0),
      likes: Array.isArray(m.likes) ? m.likes.map(String) : [],
      createdAt: String(m.createdAt ?? ''),
      tags: Array.isArray(m.tags) ? m.tags.map(String) : [],
      featured: Boolean(m.featured),
    };
  });

  const posts: Post[] = (Array.isArray(raw.posts) ? raw.posts : []).map((entry) => {
    const p = entry as unknown as Post;
    return {
      id: String(p.id),
      userId: String(p.userId),
      text: emptyLText(p.text),
      createdAt: String(p.createdAt ?? ''),
      likes: Array.isArray(p.likes) ? p.likes.map(String) : [],
    };
  });

  const comments: Comment[] = (Array.isArray(raw.comments) ? raw.comments : []).map((entry) => {
    const c = entry as unknown as Comment;
    return {
      id: String(c.id),
      mediaId: String(c.mediaId),
      userId: String(c.userId),
      text: emptyLText(c.text),
      createdAt: String(c.createdAt ?? ''),
    };
  });

  const messages: Message[] = (Array.isArray(raw.messages) ? raw.messages : []).map((entry) => {
    const m = entry as unknown as Message;
    return {
      id: String(m.id),
      from: String(m.from),
      to: String(m.to),
      text: emptyLText(m.text),
      createdAt: String(m.createdAt ?? ''),
      read: Boolean(m.read),
    };
  });

  const groups: Group[] = (Array.isArray(raw.groups) ? raw.groups : []).map((entry) => {
    const g = entry as unknown as Group;
    const members = Array.isArray(g.members) ? g.members.map(String) : [];
    return {
      id: String(g.id),
      name: emptyLText(g.name),
      description: emptyLText(g.description),
      thumb: String(g.thumb ?? ''),
      members,
      memberCount: Number(g.memberCount ?? members.length),
      category: emptyLText(g.category),
    };
  });

  const notifications: AppNotification[] = (Array.isArray(raw.notifications) ? raw.notifications : []).map((entry) => {
    const n = entry as unknown as AppNotification;
    return {
      id: String(n.id),
      icon: n.icon,
      text: emptyLText(n.text),
      href: String(n.href ?? '/'),
      createdAt: String(n.createdAt ?? ''),
      read: Boolean(n.read),
    };
  });

  const state: AppState = {
    version: 1,
    users,
    media,
    posts,
    comments,
    messages,
    groups,
    collections: [],
    notifications,
    currentUserId: meId,
    locale: 'en',
    theme: 'light',
  };

  const me = meId ? users.find((user) => user.id === meId) ?? null : null;
  const role = me?.role === 'admin' ? 'admin' : me ? 'user' : null;

  return {
    ok: true,
    apiVersion: '1',
    state,
    currentUserId: meId,
    user: me ? ({ ...me, email: session?.user.email, role: role ?? 'user', verified: Boolean(me.verified) } as SessionUser) : null,
    role,
    ...extra,
  };
}

// ---------------------------------------------------------------------------
// Auth helpers
// ---------------------------------------------------------------------------

async function resolveLoginEmail(identifier: string): Promise<string | null> {
  if (identifier.includes('@')) return identifier.trim().toLowerCase();
  try {
    const email = await rpc<string | null>('resolve_login_email', { p_identifier: identifier.trim() }, false);
    return typeof email === 'string' && email ? email : null;
  } catch {
    return null;
  }
}

async function startSession(auth: AuthResponse): Promise<StoredSession> {
  const session = sessionFromAuth(auth, null);
  if (!session) {
    const identities = auth?.user?.identities;
    if (Array.isArray(identities) && identities.length === 0) {
      throw new ApiError(409, 'auth.email_taken', 'An account with this email already exists.');
    }
    throw new ApiError(400, 'auth.confirm_email', 'Check your email to confirm the account, then sign in.');
  }
  writeSession(session);
  return session;
}

function base64ToBytes(base64: string): Uint8Array {
  const clean = base64.includes(',') ? base64.slice(base64.indexOf(',') + 1) : base64;
  const binary = atob(clean);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

async function uploadToStorage(userId: string, fileBase64: string, mimeType: string, fileName?: string): Promise<string> {
  const bytes = base64ToBytes(fileBase64);
  if (!bytes.length) throw new ApiError(400, 'upload.empty', 'The uploaded file is empty.');
  if (bytes.length > MAX_UPLOAD_BYTES) throw new ApiError(413, 'upload.too_large', 'The file is larger than the 6 MB upload limit.');
  const ext = MIME_EXT[mimeType];
  if (!ext) throw new ApiError(415, 'upload.type', 'This file type is not supported.');
  const safeBase = (fileName || 'file').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 30) || 'file';
  const objectPath = `${userId}/${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}-${safeBase}.${ext}`;
  const result = await sbRequest(`/storage/v1/object/${STORAGE_BUCKET}/${objectPath}`, {
    method: 'POST',
    auth: true,
    rawBody: bytes as unknown as BodyInit,
    headers: { 'Content-Type': mimeType, 'x-upsert': 'false' },
  });
  if (result.response.status >= 400) throw new ApiError(result.response.status, 'upload.failed', 'The file could not be uploaded.');
  return `${SUPABASE_URL}/storage/v1/object/public/${STORAGE_BUCKET}/${objectPath}`;
}

// ---------------------------------------------------------------------------
// Releases
// ---------------------------------------------------------------------------

export interface ReleaseEntry {
  platform: 'android' | 'ios' | string;
  name: string;
  version: string;
  fileName: string | null;
  url: string | null;
  downloadUrl: string | null;
  minOs: string;
  releasedAt: string | null;
  sizeBytes: number | null;
  sha256: string | null;
  available: boolean;
  reason?: string;
  sourceUrl?: string;
  instructions?: string[];
  notes?: string[];
  [key: string]: unknown;
}

export interface ReleasesPayload {
  ok: true;
  updatedAt: string;
  android: ReleaseEntry | null;
  ios: ReleaseEntry | null;
  history: { version: string; releasedAt: string; platforms: string[]; notes: string[] }[];
}

interface ReleaseRow {
  platform: string;
  name: string;
  version: string;
  file_name: string | null;
  download_url: string | null;
  min_os: string;
  released_at: string | null;
  size_bytes: number | null;
  sha256: string | null;
  available: boolean;
  reason: string | null;
  source_url: string | null;
  notes: string[] | null;
  instructions: string[] | null;
}

function toReleaseEntry(row: ReleaseRow): ReleaseEntry {
  return {
    platform: row.platform,
    name: row.name,
    version: row.version,
    fileName: row.file_name,
    url: row.download_url,
    downloadUrl: row.download_url,
    minOs: row.min_os,
    releasedAt: row.released_at,
    sizeBytes: row.size_bytes,
    sha256: row.sha256,
    available: Boolean(row.available),
    reason: row.reason ?? undefined,
    sourceUrl: row.source_url ?? undefined,
    instructions: Array.isArray(row.instructions) ? row.instructions : [],
    notes: Array.isArray(row.notes) ? row.notes : [],
  };
}

async function fetchReleases(): Promise<ReleasesPayload> {
  const rows = await restGet<ReleaseRow[]>('/app_releases?select=*&order=released_at.desc.nullslast', false);
  const entries = (Array.isArray(rows) ? rows : []).map(toReleaseEntry);
  const android = entries.find((entry) => entry.platform === 'android') ?? null;
  const ios = entries.find((entry) => entry.platform === 'ios') ?? null;
  const byVersion = new Map<string, { version: string; releasedAt: string; platforms: string[]; notes: string[] }>();
  for (const entry of entries) {
    const existing = byVersion.get(entry.version) ?? {
      version: entry.version,
      releasedAt: entry.releasedAt ?? '',
      platforms: [],
      notes: [],
    };
    existing.platforms.push(entry.platform === 'android' ? 'Android' : entry.platform === 'ios' ? 'iOS' : entry.platform);
    if (entry.releasedAt && (!existing.releasedAt || entry.releasedAt > existing.releasedAt)) existing.releasedAt = entry.releasedAt;
    for (const note of entry.notes ?? []) {
      if (!existing.notes.includes(note)) existing.notes.push(note);
    }
    byVersion.set(entry.version, existing);
  }
  const history = [...byVersion.values()]
    .filter((item) => item.releasedAt || item.notes.length > 0)
    .sort((a, b) => (a.releasedAt < b.releasedAt ? 1 : -1));
  return {
    ok: true,
    updatedAt: new Date().toISOString(),
    android,
    ios,
    history,
  };
}

// ---------------------------------------------------------------------------
// Public request adapter (same paths the TRILORA UI already uses)
// ---------------------------------------------------------------------------

export async function apiRequest<T = SessionPayload>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body } = options;
  const clean = path.split('?')[0].replace(/\/+$/, '');
  const segments = clean.split('/').filter(Boolean).map((segment) => {
    try {
      return decodeURIComponent(segment);
    } catch {
      return segment;
    }
  });
  const input = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;

  // Bootstrap
  if (method === 'GET' && clean === '/bootstrap') {
    return (await bootstrapPayload()) as unknown as T;
  }

  // Releases
  if (method === 'GET' && clean === '/releases') {
    return (await fetchReleases()) as unknown as T;
  }

  // Auth
  if (method === 'POST' && clean === '/auth/login') {
    const identifier = String(input.identifier ?? '').trim();
    const password = String(input.password ?? '');
    if (!identifier || !password) throw new ApiError(401, 'auth.invalid', 'Wrong username or password.');
    const email = await resolveLoginEmail(identifier);
    if (!email) throw new ApiError(401, 'auth.invalid', 'Wrong username or password.');
    let data: Record<string, unknown>;
    try {
      data = await authRequest('/token?grant_type=password', { email, password });
    } catch (error) {
      if (error instanceof ApiError && error.status >= 400 && error.status < 500) {
        throw new ApiError(401, 'auth.invalid', 'Wrong username or password.');
      }
      throw error;
    }
    const session = await startSession(data as AuthResponse);
    return (await bootstrapPayload({ token: session.access_token })) as unknown as T;
  }

  if (method === 'POST' && clean === '/auth/demo') {
    throw new ApiError(403, 'auth.demo_disabled', 'Demo login is not available. Create an account or sign in with your username and password.');
  }

  if (method === 'POST' && clean === '/auth/register') {
    const username = String(input.username ?? '').trim().toLowerCase();
    const name = String(input.name ?? '').trim() || username;
    const email = String(input.email ?? '').trim().toLowerCase();
    const password = String(input.password ?? '');
    if (!/^[a-z0-9_]{3,20}$/.test(username)) throw new ApiError(400, 'auth.invalid_username', 'Use 3-20 letters, numbers or underscores for the username.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new ApiError(400, 'auth.invalid_email', 'Enter a valid email address.');
    if (password.length < 6) throw new ApiError(400, 'auth.weak_password', 'Password must be at least 6 characters.');
    const existing = await restGet<{ id: string }[]>(`/profiles?select=id&username=eq.${encodeURIComponent(username)}&limit=1`, false);
    if (Array.isArray(existing) && existing.length > 0) throw new ApiError(409, 'auth.username_taken', 'That username is already taken.');
    const data = await authRequest('/signup', { email, password, data: { username, name } });
    const session = await startSession(data as AuthResponse);
    return (await bootstrapPayload({ token: session.access_token })) as unknown as T;
  }

  if (method === 'POST' && clean === '/auth/logout') {
    try {
      if (readSession()) await sbRequest('/auth/v1/logout', { method: 'POST', body: {}, auth: true });
    } catch {
      // The local session is cleared even when the server session already expired.
    }
    writeSession(null);
    return { ok: true } as unknown as T;
  }

  if (method === 'POST' && clean === '/auth/recover') {
    const email = String(input.email ?? '').trim().toLowerCase();
    const redirect = typeof window !== 'undefined' ? `${window.location.origin}${window.location.pathname}` : undefined;
    await authRequest('/recover', { email, ...(redirect ? { redirect_to: redirect } : {}) });
    return { ok: true, message: 'If that email is registered, a reset link has been sent.' } as unknown as T;
  }

  if (method === 'POST' && clean === '/auth/verify') {
    throw new ApiError(400, 'auth.verify_token', 'Email verification is handled by the confirmation link sent to your inbox.');
  }

  if (method === 'POST' && clean === '/auth/verify/resend') {
    const session = readSession();
    if (!session?.user.email) throw new ApiError(401, 'auth.required', 'Sign in to continue.');
    await authRequest('/resend', { type: 'signup', email: session.user.email });
    return { ok: true } as unknown as T;
  }

  if (method === 'POST' && clean === '/auth/reset') {
    throw new ApiError(400, 'auth.reset_token', 'Open the password reset link from your email to choose a new password.');
  }

  // Profile
  if (method === 'PATCH' && clean === '/users/me') {
    const session = await ensureSession();
    if (!session) throw new ApiError(401, 'auth.required', 'Sign in to continue.');
    const update: Record<string, unknown> = {};
    if (typeof input.name === 'string') update.name = input.name.trim().slice(0, 60);
    if (typeof input.location === 'string') update.location = input.location.trim().slice(0, 60);
    if (input.bio && typeof input.bio === 'object') {
      const bio = input.bio as Partial<LText>;
      update.bio = { en: String(bio.en ?? '').slice(0, 300), ro: String(bio.ro ?? '').slice(0, 300) };
    }
    if (typeof input.color === 'string') update.color = input.color.slice(0, 20);
    if (Object.keys(update).length > 0) {
      await sbRequest(`/rest/v1/profiles?id=eq.${encodeURIComponent(session.user.id)}`, {
        method: 'PATCH',
        body: update,
        headers: { Prefer: 'return=minimal' },
      });
    }
    return (await bootstrapPayload()) as unknown as T;
  }

  // Likes, follows, posts, comments, messages, communities, notifications
  if (method === 'POST' && segments[0] === 'media' && segments.length === 3 && segments[2] === 'like') {
    await rpc('trilora_toggle_media_like', { p_media_id: segments[1] });
    return (await bootstrapPayload()) as unknown as T;
  }
  if (method === 'POST' && segments[0] === 'posts' && segments.length === 1) {
    const createdId = await rpc<string>('trilora_add_post', { p_text: String(input.text ?? '') });
    return (await bootstrapPayload({ createdId: typeof createdId === 'string' ? createdId : undefined })) as unknown as T;
  }
  if (method === 'POST' && segments[0] === 'posts' && segments.length === 3 && segments[2] === 'like') {
    await rpc('trilora_toggle_post_like', { p_post_id: segments[1] });
    return (await bootstrapPayload()) as unknown as T;
  }
  if (method === 'POST' && segments[0] === 'media' && segments.length === 3 && segments[2] === 'comments') {
    await rpc('trilora_add_comment', { p_media_id: segments[1], p_text: String(input.text ?? '') });
    return (await bootstrapPayload()) as unknown as T;
  }
  if (method === 'POST' && segments[0] === 'users' && segments.length === 3 && segments[2] === 'follow') {
    await rpc('trilora_toggle_follow', { p_username: segments[1] });
    return (await bootstrapPayload()) as unknown as T;
  }
  if (method === 'POST' && segments[0] === 'messages' && segments.length === 2) {
    await rpc('trilora_send_message', { p_recipient_username: segments[1], p_text: String(input.text ?? '') });
    return (await bootstrapPayload()) as unknown as T;
  }
  if (method === 'POST' && segments[0] === 'messages' && segments.length === 3 && segments[2] === 'read') {
    await rpc('trilora_mark_conversation_read', { p_other_username: segments[1] });
    return (await bootstrapPayload()) as unknown as T;
  }
  if (method === 'POST' && segments[0] === 'groups' && segments.length === 3 && segments[2] === 'join') {
    await rpc('trilora_toggle_community', { p_community_id: segments[1] });
    return (await bootstrapPayload()) as unknown as T;
  }
  if (method === 'POST' && clean === '/notifications/read') {
    const id = typeof input.id === 'string' && input.id ? input.id : null;
    await rpc('trilora_mark_notifications_read', { p_id: id });
    return (await bootstrapPayload()) as unknown as T;
  }

  // Media upload (optional file to Supabase Storage, then metadata row)
  if (method === 'POST' && clean === '/media') {
    const session = await ensureSession();
    if (!session) throw new ApiError(401, 'auth.required', 'Sign in to continue.');
    let fileUrl = '';
    if (typeof input.fileBase64 === 'string' && input.fileBase64) {
      fileUrl = await uploadToStorage(
        session.user.id,
        input.fileBase64,
        String(input.mimeType ?? 'image/jpeg'),
        typeof input.fileName === 'string' ? input.fileName : undefined,
      );
    }
    const createdId = await rpc<string>('trilora_register_media', {
      p_type: String(input.type ?? 'video'),
      p_title: String(input.title ?? ''),
      p_description: String(input.description ?? ''),
      p_category: String(input.category ?? 'funny'),
      p_thumb: String(input.thumb ?? ''),
      p_file_url: fileUrl,
      p_mime_type: input.mimeType ? String(input.mimeType) : null,
      p_duration: Number(input.duration ?? 0),
    });
    return (await bootstrapPayload({ createdId: typeof createdId === 'string' ? createdId : undefined })) as unknown as T;
  }

  // Admin
  if (method === 'GET' && clean === '/admin/stats') {
    const stats = await rpc<Record<string, number>>('admin_stats', {});
    return { ok: true, stats } as unknown as T;
  }
  if (method === 'GET' && clean === '/admin/users') {
    const users = await rpc<unknown[]>('admin_list_users', {});
    return { ok: true, users: Array.isArray(users) ? users : [] } as unknown as T;
  }
  if (method === 'PATCH' && segments[0] === 'admin' && segments[1] === 'users' && segments.length === 3) {
    await sbRequest(`/rest/v1/profiles?id=eq.${encodeURIComponent(segments[2])}`, {
      method: 'PATCH',
      body: { verified: Boolean(input.verified) },
      headers: { Prefer: 'return=minimal' },
    });
    return (await bootstrapPayload()) as unknown as T;
  }

  throw new ApiError(404, 'route.not_found', `Unknown TRILORA API route: ${method} ${clean}`);
}

// Kept for compatibility with existing imports.
export type ClientConfig = {
  ok: true;
  apiVersion: string;
  name: string;
  registrationOpen: boolean;
  demoLogin: boolean;
  verificationDelivery: 'inline' | 'email';
  exposesTokens: boolean;
  maxUploadBytes: number;
  supportedMedia: { image: string[]; audio: string[]; video: string[] };
};

export type AuthErrorKey =
  | 'auth.errorInvalid'
  | 'auth.errorExists'
  | 'auth.errorEmailExists'
  | 'auth.errorEmail'
  | 'auth.errorPassword'
  | 'auth.errorUsername'
  | 'auth.errorName'
  | 'auth.errorRate'
  | 'auth.errorConfirm'
  | 'auth.errorCreate'
  | 'auth.errorServer';

export function mapAuthError(error: unknown): AuthErrorKey {
  if (error instanceof ApiError) {
    switch (error.code) {
      case 'auth.invalid':
      case 'auth.invalid_username':
      case 'auth.invalid_email':
        return error.code === 'auth.invalid_username'
          ? 'auth.errorUsername'
          : error.code === 'auth.invalid_email'
            ? 'auth.errorEmail'
            : 'auth.errorInvalid';
      case 'auth.username_taken':
        return 'auth.errorExists';
      case 'auth.email_taken':
        return 'auth.errorEmailExists';
      case 'auth.weak_password':
        return 'auth.errorPassword';
      case 'rate.limited':
        return 'auth.errorRate';
      case 'auth.confirm_email':
        return 'auth.errorConfirm';
      case 'auth.demo_disabled':
        return 'auth.errorCreate';
      default:
        return 'auth.errorServer';
    }
  }
  return 'auth.errorServer';
}
