#!/usr/bin/env node
/**
 * TRILORA API server — independent backend for the website and mobile clients.
 *
 * Zero npm dependencies. Uses Node's built-in SQLite, crypto and HTTP modules.
 * All application data lives in one SQLite database (JSON document for community
 * state + relational accounts/sessions/audit tables). Uploaded files are stored
 * on disk under DATA_DIR/uploads and served by this server.
 *
 * Run: node server/index.mjs
 * Environment: see server/.env.example
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const API_VERSION = '1';
const PORT = Number(process.env.PORT || process.env.TRILORA_PORT || 8787);
const HOST = process.env.HOST || '0.0.0.0';
const DATA_DIR = path.resolve(process.env.TRILORA_DATA_DIR || path.join(__dirname, 'data'));
const UPLOAD_DIR = path.join(DATA_DIR, 'uploads');
const DB_FILE = path.join(DATA_DIR, 'trilora.db');
const ASSET_DIR = path.join(__dirname, 'assets', 'images');
const DOWNLOAD_DIR = path.join(__dirname, 'downloads');
const DIST_DIR = path.join(ROOT_DIR, 'dist', 'web');
const SERVE_WEB = process.env.TRILORA_SERVE_WEB === '1';
const DEMO_LOGIN = process.env.TRILORA_DEMO_LOGIN !== '0';
const DEMO_PASSWORD = process.env.TRILORA_DEMO_PASSWORD || 'trilora2009';
const ADMIN_USERNAME = (process.env.TRILORA_ADMIN_USERNAME || 'andrei').toLowerCase();
// Without an email provider, verification and reset links are returned by the API
// so the account page can show them. Set TRILORA_EXPOSE_TOKENS=0 behind real mail.
const EXPOSE_TOKENS = process.env.TRILORA_EXPOSE_TOKENS !== '0';
const SESSION_DAYS = Math.max(1, Number(process.env.TRILORA_SESSION_DAYS || 30));
const MAX_JSON_BYTES = 10 * 1024 * 1024;
const MAX_UPLOAD_BYTES = 6 * 1024 * 1024;
const CORS_ORIGINS = (process.env.TRILORA_CORS_ORIGINS || '*')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

const MIME_EXT = {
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
const IMAGE_MIME = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
const AUDIO_MIME = new Set(['audio/mpeg', 'audio/mp4', 'audio/ogg', 'audio/wav']);
const VIDEO_MIME = new Set(['video/mp4', 'video/webm']);
const AVATAR_COLORS = ['#d3006d', '#7da51c', '#1468a3', '#d66b00', '#5b3f99', '#b02a37', '#2b8a78', '#c2417a', '#3d6fb5', '#8a6d1f'];
const MEDIA_TYPES = new Set(['video', 'music', 'image']);
const CATEGORIES = new Set([
  'funny', 'animals', 'sports', 'travel', 'city', 'food', 'dance', 'folk', 'rock', 'pop',
  'nature', 'autumn', 'music', 'retro', 'culture',
]);

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

// ---------------------------------------------------------------------------
// Database
// ---------------------------------------------------------------------------
const db = new DatabaseSync(DB_FILE);
db.exec(`
  PRAGMA journal_mode = WAL;
  CREATE TABLE IF NOT EXISTS kv (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS accounts (
    id TEXT PRIMARY KEY,
    username TEXT NOT NULL UNIQUE COLLATE NOCASE,
    email TEXT NOT NULL,
    email_lower TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'user',
    verified INTEGER NOT NULL DEFAULT 0,
    verification_token TEXT,
    reset_token_hash TEXT,
    reset_expires TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    created_at TEXT NOT NULL,
    expires_at TEXT NOT NULL,
    user_agent TEXT
  );
  CREATE INDEX IF NOT EXISTS sessions_user ON sessions(user_id);
  CREATE TABLE IF NOT EXISTS audit_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    actor_id TEXT,
    action TEXT NOT NULL,
    detail TEXT,
    ip TEXT,
    created_at TEXT NOT NULL
  );
`);

const kvGetStmt = db.prepare('SELECT value FROM kv WHERE key = ?');
const kvSetStmt = db.prepare('INSERT INTO kv (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value');
const accByIdStmt = db.prepare('SELECT * FROM accounts WHERE id = ?');
const accByLoginStmt = db.prepare('SELECT * FROM accounts WHERE username = ? COLLATE NOCASE OR email_lower = ? LIMIT 1');
const accByEmailStmt = db.prepare('SELECT * FROM accounts WHERE email_lower = ?');
const accByUsernameStmt = db.prepare('SELECT * FROM accounts WHERE username = ? COLLATE NOCASE');
const accByVerifyStmt = db.prepare('SELECT * FROM accounts WHERE verification_token = ?');
const accByResetStmt = db.prepare('SELECT * FROM accounts WHERE reset_token_hash = ?');
const insertAccStmt = db.prepare(`
  INSERT INTO accounts (id, username, email, email_lower, password_hash, role, verified, verification_token, created_at, updated_at)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`);
const insertSessionStmt = db.prepare('INSERT INTO sessions (token_hash, user_id, created_at, expires_at, user_agent) VALUES (?, ?, ?, ?, ?)');
const sessionStmt = db.prepare('SELECT * FROM sessions WHERE token_hash = ?');
const deleteSessionStmt = db.prepare('DELETE FROM sessions WHERE token_hash = ?');
const deleteUserSessionsStmt = db.prepare('DELETE FROM sessions WHERE user_id = ?');
const auditStmt = db.prepare('INSERT INTO audit_log (actor_id, action, detail, ip, created_at) VALUES (?, ?, ?, ?, ?)');

function nowIso() {
  return new Date().toISOString();
}

function logAudit(actorId, action, detail, req) {
  try {
    auditStmt.run(actorId || null, action, detail ? JSON.stringify(detail) : null, clientIp(req), nowIso());
  } catch {
    // Audit failures must never break requests.
  }
}

// ---------------------------------------------------------------------------
// Passwords and tokens
// ---------------------------------------------------------------------------
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `scrypt$${salt}$${hash}`;
}

function verifyPassword(password, stored) {
  if (typeof stored !== 'string') return false;
  const parts = stored.split('$');
  if (parts.length === 3 && parts[0] === 'scrypt') {
    try {
      const calc = crypto.scryptSync(String(password), parts[1], 64);
      const expected = Buffer.from(parts[2], 'hex');
      return expected.length === calc.length && crypto.timingSafeEqual(expected, calc);
    } catch {
      return false;
    }
  }
  // Backward compatibility with old local demo SHA-256 hashes (not used for new accounts).
  if (/^[a-f0-9]{64}$/.test(stored)) {
    const digest = crypto.createHash('sha256').update(String(password)).digest('hex');
    return crypto.timingSafeEqual(Buffer.from(digest), Buffer.from(stored));
  }
  return false;
}

function randomToken(bytes = 32) {
  return crypto.randomBytes(bytes).toString('base64url');
}

function hashToken(token) {
  return crypto.createHash('sha256').update(String(token)).digest('hex');
}

// ---------------------------------------------------------------------------
// Application state (community data document)
// ---------------------------------------------------------------------------
function sanitizeUser(user) {
  const { passwordHash: _passwordHash, email: _email, ...safe } = user;
  return safe;
}

function sanitizeState(state) {
  return {
    ...state,
    users: (state.users || []).map(sanitizeUser),
    currentUserId: null,
  };
}

function seedAccounts(state) {
  for (const user of state.users) {
    if (accByIdStmt.get(user.id)) continue;
    const email = (user.email || `${user.username}@trilora.demo`).toLowerCase();
    const role = user.username.toLowerCase() === ADMIN_USERNAME ? 'admin' : 'user';
    // Seed accounts use the documented demo password. Replace them in production.
    const passwordHash = hashPassword(DEMO_PASSWORD);
    insertAccStmt.run(user.id, user.username.toLowerCase(), email, email, passwordHash, role, 1, null, nowIso(), nowIso());
  }
}

function initState() {
  const existing = kvGetStmt.get('state');
  if (existing?.value) {
    const state = JSON.parse(existing.value);
    seedAccounts(state);
    return;
  }
  let seed;
  const seedFile = path.join(__dirname, 'seed.json');
  if (fs.existsSync(seedFile)) {
    seed = JSON.parse(fs.readFileSync(seedFile, 'utf8'));
  } else {
    seed = { version: 1, users: [], media: [], posts: [], comments: [], messages: [], groups: [], collections: [], notifications: [], currentUserId: null, locale: 'en', theme: 'light' };
  }
  const state = sanitizeState(seed);
  kvSetStmt.run('state', JSON.stringify(state));
  seedAccounts(seed);
}

function readState() {
  const row = kvGetStmt.get('state');
  return row ? JSON.parse(row.value) : sanitizeState({ users: [], media: [], posts: [], comments: [], messages: [], groups: [], collections: [], notifications: [] });
}

function writeState(state) {
  kvSetStmt.run('state', JSON.stringify(sanitizeState(state)));
}

function mutateState(fn) {
  const state = readState();
  const result = fn(state);
  writeState(state);
  return result;
}

initState();

// ---------------------------------------------------------------------------
// Sessions and accounts
// ---------------------------------------------------------------------------
function createSession(userId, req) {
  const token = randomToken(32);
  const created = new Date();
  const expires = new Date(created.getTime() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  insertSessionStmt.run(hashToken(token), userId, created.toISOString(), expires.toISOString(), String(req.headers['user-agent'] || '').slice(0, 250));
  return token;
}

function getAuth(req) {
  const header = req.headers.authorization || '';
  const match = /^Bearer\s+(.+)$/i.exec(header);
  if (!match) return null;
  const tokenHash = hashToken(match[1].trim());
  const session = sessionStmt.get(tokenHash);
  if (!session) return null;
  if (new Date(session.expires_at).getTime() <= Date.now()) {
    deleteSessionStmt.run(tokenHash);
    return null;
  }
  const account = accByIdStmt.get(session.user_id);
  if (!account) return null;
  return { account, tokenHash, session };
}

function publicAccount(account) {
  if (!account) return null;
  const stateUser = readState().users.find((user) => user.id === account.id);
  return {
    ...(stateUser || { id: account.id, username: account.username, name: account.username }),
    email: account.email,
    role: account.role,
    verified: Boolean(account.verified),
  };
}

function bootstrapPayload(account, extra = {}) {
  const state = readState();
  if (account) {
    state.users = state.users.map((user) =>
      user.id === account.id ? { ...user, verified: Boolean(account.verified), role: account.role } : user,
    );
  }
  return {
    ok: true,
    apiVersion: API_VERSION,
    state,
    currentUserId: account?.id ?? null,
    user: publicAccount(account),
    role: account?.role ?? null,
    ...extra,
  };
}

function sessionPayload(res, account, token, extra = {}) {
  const payload = bootstrapPayload(account, extra);
  if (token) payload.token = token;
  return sendJson(res, 200, payload);
}

function findUser(state, id) {
  return state.users.find((user) => user.id === id);
}

function makeId(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}`;
}

function addNotification(state, notification) {
  state.notifications = state.notifications || [];
  state.notifications.unshift({
    ...notification,
    id: makeId('n'),
    createdAt: nowIso(),
    read: false,
  });
  state.notifications = state.notifications.slice(0, 80);
}

// ---------------------------------------------------------------------------
// HTTP helpers
// ---------------------------------------------------------------------------
class HttpError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

function corsHeaders(req) {
  const origin = req.headers.origin;
  let allow = '*';
  if (!CORS_ORIGINS.includes('*')) {
    if (origin && CORS_ORIGINS.includes(origin)) allow = origin;
    else allow = CORS_ORIGINS[0] || 'null';
  }
  return {
    'Access-Control-Allow-Origin': allow,
    'Access-Control-Allow-Methods': 'GET,POST,PATCH,DELETE,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Max-Age': '600',
    Vary: 'Origin',
  };
}

function baseHeaders(req) {
  return {
    ...corsHeaders(req),
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
    'X-Frame-Options': 'DENY',
    'Cache-Control': 'no-store',
  };
}

function sendJson(res, status, data, req) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    ...baseHeaders(req || res.req),
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
  });
  res.end(body);
}

function sendError(res, status, code, message, details) {
  sendJson(res, status, { ok: false, error: { code, message, ...(details ? { details } : {}) } }, res.req);
}

async function readJson(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_JSON_BYTES) throw new HttpError(413, 'request.too_large', 'Request body is too large.');
    chunks.push(chunk);
  }
  if (!chunks.length) return {};
  const text = Buffer.concat(chunks).toString('utf8');
  try {
    const parsed = JSON.parse(text);
    if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('not an object');
    }
    return parsed;
  } catch {
    throw new HttpError(400, 'request.invalid_json', 'Request body must be a JSON object.');
  }
}

function clientIp(req) {
  return String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown').split(',')[0].trim();
}

function requireAuth(req) {
  const auth = getAuth(req);
  if (!auth) throw new HttpError(401, 'auth.required', 'Sign in to continue.');
  return auth;
}

function requireAdmin(req) {
  const auth = requireAuth(req);
  if (auth.account.role !== 'admin') throw new HttpError(403, 'admin.forbidden', 'Administrator access is required.');
  return auth;
}

// Simple sliding-window limiter for authentication endpoints.
const rateBuckets = new Map();
function rateLimit(req, bucket, limit = 40, windowMs = 5 * 60 * 1000) {
  const key = `${bucket}:${clientIp(req)}`;
  const now = Date.now();
  const entry = rateBuckets.get(key);
  if (!entry || entry.reset < now) {
    rateBuckets.set(key, { count: 1, reset: now + windowMs });
    return;
  }
  entry.count += 1;
  if (entry.count > limit) {
    throw new HttpError(429, 'rate.limited', 'Too many attempts. Try again in a few minutes.');
  }
}

function cleanText(value, max) {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, max);
}

function decodeBase64Payload(data) {
  const match = /^data:([^;,]+)?(?:;base64)?,(.*)$/s.exec(data);
  const raw = match ? match[2] : data;
  const buffer = Buffer.from(raw, 'base64');
  if (!buffer.length) throw new HttpError(400, 'upload.empty', 'The uploaded file is empty.');
  if (buffer.length > MAX_UPLOAD_BYTES) throw new HttpError(413, 'upload.too_large', 'The file is larger than the 6 MB upload limit.');
  return buffer;
}

function saveUpload(buffer, mimeType) {
  const ext = MIME_EXT[mimeType];
  if (!ext) throw new HttpError(415, 'upload.type', 'Only JPEG, PNG, WebP, GIF, MP3, M4A, OGG, WAV, MP4 and WebM files are accepted.');
  const filename = `${Date.now().toString(36)}-${crypto.randomBytes(6).toString('hex')}.${ext}`;
  fs.writeFileSync(path.join(UPLOAD_DIR, filename), buffer);
  return `/uploads/${filename}`;
}

function validateMediaFile(type, mimeType) {
  const allowed = type === 'image' ? IMAGE_MIME : type === 'music' ? AUDIO_MIME : VIDEO_MIME;
  if (!allowed.has(mimeType)) {
    throw new HttpError(415, 'upload.type', `This file type is not valid for ${type} uploads.`);
  }
}

// ---------------------------------------------------------------------------
// Auth handlers
// ---------------------------------------------------------------------------
async function handleRegister(req, res) {
  rateLimit(req, 'register');
  const body = await readJson(req);
  const username = cleanText(body.username, 40).toLowerCase();
  const name = cleanText(body.name, 60) || username;
  const email = cleanText(body.email, 120).toLowerCase();
  const password = typeof body.password === 'string' ? body.password : '';
  if (!/^[a-z0-9_]{3,20}$/.test(username)) throw new HttpError(400, 'auth.invalid_username', 'Use 3–20 letters, numbers or underscores for the username.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new HttpError(400, 'auth.invalid_email', 'Enter a valid email address.');
  if (password.length < 6) throw new HttpError(400, 'auth.weak_password', 'Password must be at least 6 characters.');
  if (password.length > 128) throw new HttpError(400, 'auth.weak_password', 'Password is too long.');
  if (accByUsernameStmt.get(username)) throw new HttpError(409, 'auth.username_taken', 'That username is already taken.');
  if (accByEmailStmt.get(email)) throw new HttpError(409, 'auth.email_taken', 'An account with this email already exists.');

  const id = makeId('u');
  const verificationToken = randomToken(18);
  const color = AVATAR_COLORS[Math.abs([...username].reduce((sum, ch) => sum + ch.charCodeAt(0), 0)) % AVATAR_COLORS.length];
  try {
    insertAccStmt.run(id, username, email, email, hashPassword(password), 'user', 0, verificationToken, nowIso(), nowIso());
  } catch (error) {
    if (String(error?.message || '').includes('UNIQUE')) throw new HttpError(409, 'auth.username_taken', 'That username or email is already in use.');
    throw error;
  }
  mutateState((state) => {
    state.users.push({
      id,
      username,
      name,
      color,
      bio: {
        en: 'New around here. Say hello!',
        ro: 'Nou pe aici. Spune salut!',
      },
      location: 'Romania',
      joined: nowIso().slice(0, 10),
      following: [],
      followers: [],
    });
    addNotification(state, {
      icon: 'user',
      text: {
        en: `Welcome to TRILORA, ${name}! Browse the hottest clips or upload your first one.`,
        ro: `Bine ai venit pe TRILORA, ${name}! Răsfoiește cele mai tari clipuri sau încarcă primul.`,
      },
      href: '/account',
    });
  });
  const account = accByIdStmt.get(id);
  const token = createSession(id, req);
  logAudit(id, 'auth.register', { username }, req);
  return sessionPayload(res, account, token, EXPOSE_TOKENS ? { verificationToken } : {});
}

async function handleLogin(req, res) {
  rateLimit(req, 'login');
  const body = await readJson(req);
  const identifier = cleanText(body.identifier, 120).toLowerCase();
  const password = typeof body.password === 'string' ? body.password : '';
  const account = identifier ? accByLoginStmt.get(identifier, identifier) : null;
  if (!account || !verifyPassword(password, account.password_hash)) {
    throw new HttpError(401, 'auth.invalid', 'Wrong username or password.');
  }
  const token = createSession(account.id, req);
  logAudit(account.id, 'auth.login', null, req);
  const extra = {};
  if (EXPOSE_TOKENS && !account.verified && account.verification_token) extra.verificationToken = account.verification_token;
  return sessionPayload(res, account, token, extra);
}

async function handleDemoLogin(req, res) {
  if (!DEMO_LOGIN) throw new HttpError(403, 'auth.demo_disabled', 'Demo login is disabled on this server.');
  rateLimit(req, 'demo', 60);
  const account = accByUsernameStmt.get(ADMIN_USERNAME) || db.prepare("SELECT * FROM accounts WHERE role = 'admin' LIMIT 1").get();
  if (!account) throw new HttpError(404, 'auth.demo_unavailable', 'The demo account is not available.');
  const token = createSession(account.id, req);
  logAudit(account.id, 'auth.demo_login', null, req);
  return sessionPayload(res, account, token);
}

async function handleLogout(req, res) {
  const auth = requireAuth(req);
  deleteSessionStmt.run(auth.tokenHash);
  logAudit(auth.account.id, 'auth.logout', null, req);
  return sendJson(res, 200, { ok: true }, req);
}

async function handleVerify(req, res) {
  rateLimit(req, 'verify');
  const body = await readJson(req);
  const token = cleanText(body.token, 200);
  if (!token) throw new HttpError(400, 'auth.verify_token', 'Verification token is missing.');
  const account = accByVerifyStmt.get(token);
  if (!account) throw new HttpError(400, 'auth.verify_token', 'This verification link is not valid or was already used.');
  db.prepare('UPDATE accounts SET verified = 1, verification_token = NULL, updated_at = ? WHERE id = ?').run(nowIso(), account.id);
  logAudit(account.id, 'auth.verify', null, req);
  return sendJson(res, 200, { ok: true, verified: true }, req);
}

async function handleResendVerification(req, res) {
  const auth = requireAuth(req);
  rateLimit(req, 'verify');
  if (auth.account.verified) return sendJson(res, 200, { ok: true, alreadyVerified: true }, req);
  const token = randomToken(18);
  db.prepare('UPDATE accounts SET verification_token = ?, updated_at = ? WHERE id = ?').run(token, nowIso(), auth.account.id);
  return sendJson(res, 200, { ok: true, ...(EXPOSE_TOKENS ? { verificationToken: token } : {}) }, req);
}

async function handleRecover(req, res) {
  rateLimit(req, 'recover', 20);
  const body = await readJson(req);
  const email = cleanText(body.email, 120).toLowerCase();
  const account = email ? accByEmailStmt.get(email) : null;
  const extra = {};
  if (account) {
    const token = randomToken(24);
    const expires = new Date(Date.now() + 60 * 60 * 1000).toISOString();
    db.prepare('UPDATE accounts SET reset_token_hash = ?, reset_expires = ?, updated_at = ? WHERE id = ?').run(hashToken(token), expires, nowIso(), account.id);
    logAudit(account.id, 'auth.recover_request', null, req);
    if (EXPOSE_TOKENS) extra.resetToken = token;
  }
  // Always answer the same way so the endpoint does not reveal registered emails.
  return sendJson(res, 200, { ok: true, message: 'If that email is registered, a reset link has been created.', ...extra }, req);
}

async function handleResetPassword(req, res) {
  rateLimit(req, 'reset', 20);
  const body = await readJson(req);
  const token = cleanText(body.token, 200);
  const password = typeof body.password === 'string' ? body.password : '';
  if (password.length < 6) throw new HttpError(400, 'auth.weak_password', 'Password must be at least 6 characters.');
  if (!token) throw new HttpError(400, 'auth.reset_token', 'Reset token is missing.');
  const account = accByResetStmt.get(hashToken(token));
  if (!account || !account.reset_expires || new Date(account.reset_expires).getTime() < Date.now()) {
    throw new HttpError(400, 'auth.reset_token', 'This reset link is invalid or has expired.');
  }
  db.prepare('UPDATE accounts SET password_hash = ?, reset_token_hash = NULL, reset_expires = NULL, updated_at = ? WHERE id = ?').run(hashPassword(password), nowIso(), account.id);
  deleteUserSessionsStmt.run(account.id);
  logAudit(account.id, 'auth.reset_password', null, req);
  return sendJson(res, 200, { ok: true }, req);
}

async function handleChangePassword(req, res) {
  const auth = requireAuth(req);
  const body = await readJson(req);
  const currentPassword = typeof body.currentPassword === 'string' ? body.currentPassword : '';
  const newPassword = typeof body.newPassword === 'string' ? body.newPassword : '';
  if (!verifyPassword(currentPassword, auth.account.password_hash)) throw new HttpError(401, 'auth.invalid', 'Current password is wrong.');
  if (newPassword.length < 6) throw new HttpError(400, 'auth.weak_password', 'Password must be at least 6 characters.');
  db.prepare('UPDATE accounts SET password_hash = ?, updated_at = ? WHERE id = ?').run(hashPassword(newPassword), nowIso(), auth.account.id);
  deleteUserSessionsStmt.run(auth.account.id);
  const token = createSession(auth.account.id, req);
  logAudit(auth.account.id, 'auth.change_password', null, req);
  return sessionPayload(res, accByIdStmt.get(auth.account.id), token);
}

// ---------------------------------------------------------------------------
// Community handlers
// ---------------------------------------------------------------------------
function relativeMediaUrl(state, media) {
  return media.thumb || media.mediaUrl || '/images/mixer.jpg';
}

async function handleCreateMedia(req, res) {
  const auth = requireAuth(req);
  const body = await readJson(req);
  const type = cleanText(body.type, 12).toLowerCase();
  if (!MEDIA_TYPES.has(type)) throw new HttpError(400, 'media.type', 'Type must be video, music or image.');
  const title = cleanText(body.title, 100);
  const description = cleanText(body.description, 2000);
  if (!title) throw new HttpError(400, 'media.title', 'Title is required.');
  if (!description) throw new HttpError(400, 'media.description', 'Description is required.');
  const category = cleanText(body.category, 24).toLowerCase() || (type === 'video' ? 'funny' : type === 'music' ? 'folk' : 'nature');
  if (!CATEGORIES.has(category)) throw new HttpError(400, 'media.category', 'Unknown category.');
  const duration = type === 'image' ? 0 : Math.max(1, Math.min(36000, Math.round(Number(body.duration) || 0)));
  if (type !== 'image' && !Number.isFinite(duration)) throw new HttpError(400, 'media.duration', 'Duration must be a number of seconds.');

  let mediaUrl = null;
  let thumb = typeof body.thumb === 'string' && /^(\/images\/|\/uploads\/)[a-zA-Z0-9._-]+$/.test(body.thumb) ? body.thumb : null;
  const mimeType = cleanText(body.mimeType, 60).toLowerCase();
  let fileBuffer = null;
  if (typeof body.fileBase64 === 'string' && body.fileBase64) {
    validateMediaFile(type, mimeType);
    fileBuffer = decodeBase64Payload(body.fileBase64);
    mediaUrl = saveUpload(fileBuffer, mimeType);
    if (type === 'image') thumb = mediaUrl;
  } else if (typeof body.thumb === 'string' && body.thumb.startsWith('data:')) {
    const match = /^data:([^;]+);base64,/.exec(body.thumb);
    const thumbMime = match?.[1] || 'image/jpeg';
    if (!IMAGE_MIME.has(thumbMime)) throw new HttpError(415, 'upload.type', 'Cover images must be JPEG, PNG, WebP or GIF.');
    thumb = saveUpload(decodeBase64Payload(body.thumb), thumbMime);
  }
  if (!thumb) thumb = '/images/mixer.jpg';

  const id = makeId('m');
  const tags = Array.isArray(body.tags) ? body.tags.map((tag) => cleanText(tag, 24)).filter(Boolean).slice(0, 10) : [];
  const item = mutateState((state) => {
    const mediaItem = {
      id,
      type,
      title: { en: title, ro: title },
      description: { en: description, ro: description },
      userId: auth.account.id,
      category,
      thumb,
      duration,
      views: 0,
      likes: [],
      createdAt: nowIso(),
      tags: tags.length ? tags : [type, category],
      ...(mediaUrl ? { mediaUrl, mimeType } : {}),
    };
    state.media.unshift(mediaItem);
    const uploader = findUser(state, auth.account.id);
    addNotification(state, {
      icon: 'upload',
      text: {
        en: `Your upload “${title}” is live.`,
        ro: `Încărcarea ta „${title}” este publică.`,
      },
      href: `/media/${id}`,
    });
    if (uploader && !uploader.vip) {
      // No automatic VIP promotion; kept for future moderation hooks.
    }
    return mediaItem;
  });
  logAudit(auth.account.id, 'media.create', { id, type, category }, req);
  return sessionPayload(res, auth.account, null, { createdId: item.id, media: item });
}

async function handleToggleMediaLike(req, res, params) {
  const auth = requireAuth(req);
  const id = params.id;
  const result = mutateState((state) => {
    const item = state.media.find((entry) => entry.id === id);
    if (!item) throw new HttpError(404, 'media.not_found', 'This clip is no longer on TRILORA.');
    const me = auth.account.id;
    const liked = item.likes.includes(me);
    item.likes = liked ? item.likes.filter((userId) => userId !== me) : [...item.likes, me];
    return { liked: !liked, mediaId: id };
  });
  return sessionPayload(res, auth.account, null, { result });
}

async function handleViewMedia(req, res, params) {
  const result = mutateState((state) => {
    const item = state.media.find((entry) => entry.id === params.id);
    if (!item) throw new HttpError(404, 'media.not_found', 'This clip is no longer on TRILORA.');
    item.views = (item.views || 0) + 1;
    return { views: item.views };
  });
  return sendJson(res, 200, { ok: true, ...result }, req);
}

async function handleAddComment(req, res, params) {
  const auth = requireAuth(req);
  const body = await readJson(req);
  const text = cleanText(body.text, 400);
  if (!text) throw new HttpError(400, 'comment.empty', 'Write a comment first.');
  const comment = mutateState((state) => {
    const item = state.media.find((entry) => entry.id === params.id);
    if (!item) throw new HttpError(404, 'media.not_found', 'This clip is no longer on TRILORA.');
    const entry = { id: makeId('cm'), mediaId: item.id, userId: auth.account.id, text: { en: text, ro: text }, createdAt: nowIso() };
    state.comments.push(entry);
    if (item.userId !== auth.account.id) {
      addNotification(state, {
        icon: 'comment',
        text: {
          en: `${findUser(state, auth.account.id)?.name || auth.account.username} commented on “${item.title.en}”.`,
          ro: `${findUser(state, auth.account.id)?.name || auth.account.username} a comentat la „${item.title.ro}”.`,
        },
        href: `/media/${item.id}`,
      });
    }
    return entry;
  });
  return sessionPayload(res, auth.account, null, { result: comment });
}

async function handleDeleteMedia(req, res, params) {
  const auth = requireAuth(req);
  const state = readState();
  const item = state.media.find((entry) => entry.id === params.id);
  if (!item) throw new HttpError(404, 'media_not_found', 'Media item not found.');
  if (item.userId !== auth.account.id && auth.account.role !== 'admin') throw new HttpError(403, 'media_forbidden', 'You can only delete your own uploads.');
  mutateState((draft) => {
    draft.media = draft.media.filter((entry) => entry.id !== params.id);
    draft.comments = draft.comments.filter((entry) => entry.mediaId !== params.id);
  });
  for (const rel of [item.thumb, item.mediaUrl]) {
    if (typeof rel === 'string' && rel.startsWith('/uploads/')) {
      const target = path.join(UPLOAD_DIR, path.basename(rel));
      try { fs.unlinkSync(target); } catch { /* file may already be gone */ }
    }
  }
  logAudit(auth.account.id, 'media.delete', { id: params.id }, req);
  return sessionPayload(res, auth.account, null, { deleted: params.id });
}

async function handleCreatePost(req, res) {
  const auth = requireAuth(req);
  const body = await readJson(req);
  const text = cleanText(body.text, 280);
  if (!text) throw new HttpError(400, 'post.empty', 'Write something first.');
  const post = mutateState((state) => {
    const entry = { id: makeId('p'), userId: auth.account.id, text: { en: text, ro: text }, createdAt: nowIso(), likes: [] };
    state.posts.unshift(entry);
    return entry;
  });
  return sessionPayload(res, auth.account, null, { result: post });
}

async function handleTogglePostLike(req, res, params) {
  const auth = requireAuth(req);
  const result = mutateState((state) => {
    const post = state.posts.find((entry) => entry.id === params.id);
    if (!post) throw new HttpError(404, 'post.not_found', 'Post not found.');
    const me = auth.account.id;
    const liked = post.likes.includes(me);
    post.likes = liked ? post.likes.filter((id) => id !== me) : [...post.likes, me];
    return { liked: !liked };
  });
  return sessionPayload(res, auth.account, null, { result });
}

async function handleToggleFollow(req, res, params) {
  const auth = requireAuth(req);
  const me = auth.account.id;
  const result = mutateState((state) => {
    const target = state.users.find((user) => user.username.toLowerCase() === String(params.username).toLowerCase());
    if (!target) throw new HttpError(404, 'user.not_found', 'Member not found.');
    if (target.id === me) throw new HttpError(400, 'follow.self', 'You cannot follow yourself.');
    const meUser = findUser(state, me);
    if (!meUser) throw new HttpError(404, 'user.not_found', 'Member not found.');
    const following = meUser.following.includes(target.id);
    if (following) {
      meUser.following = meUser.following.filter((id) => id !== target.id);
      target.followers = target.followers.filter((id) => id !== me);
    } else {
      meUser.following.push(target.id);
      if (!target.followers.includes(me)) target.followers.push(me);
      addNotification(state, {
        icon: 'user',
        text: { en: `${meUser.name} started following you.`, ro: `${meUser.name} a început să te urmărească.` },
        href: `/profile/${meUser.username}`,
      });
    }
    return { following: !following, targetId: target.id };
  });
  return sessionPayload(res, auth.account, null, { result });
}

async function handleToggleGroup(req, res, params) {
  const auth = requireAuth(req);
  const result = mutateState((state) => {
    const group = state.groups.find((entry) => entry.id === params.id);
    if (!group) throw new HttpError(404, 'group.not_found', 'Group not found.');
    const me = auth.account.id;
    const isMember = group.members.includes(me);
    group.members = isMember ? group.members.filter((id) => id !== me) : [...group.members, me];
    group.memberCount = Math.max(0, (group.memberCount || 0) + (isMember ? -1 : 1));
    return { joined: !isMember };
  });
  return sessionPayload(res, auth.account, null, { result });
}

async function handleSendMessage(req, res, params) {
  const auth = requireAuth(req);
  const body = await readJson(req);
  const text = cleanText(body.text, 600);
  if (!text) throw new HttpError(400, 'message.empty', 'Write a message first.');
  const message = mutateState((state) => {
    const recipient = state.users.find((user) => user.username.toLowerCase() === String(params.username).toLowerCase());
    if (!recipient) throw new HttpError(404, 'user.not_found', 'Member not found.');
    if (recipient.id === auth.account.id) throw new HttpError(400, 'message.self', 'You cannot message yourself.');
    const entry = { id: makeId('msg'), from: auth.account.id, to: recipient.id, text: { en: text, ro: text }, createdAt: nowIso(), read: false };
    state.messages.push(entry);
    addNotification(state, {
      icon: 'message',
      text: {
        en: `New message from ${findUser(state, auth.account.id)?.name || auth.account.username}.`,
        ro: `Mesaj nou de la ${findUser(state, auth.account.id)?.name || auth.account.username}.`,
      },
      href: `/messages/${auth.account.username}`,
    });
    return entry;
  });
  return sessionPayload(res, auth.account, null, { result: message });
}

async function handleMarkConversationRead(req, res, params) {
  const auth = requireAuth(req);
  mutateState((state) => {
    const recipient = state.users.find((user) => user.username.toLowerCase() === String(params.username).toLowerCase());
    if (!recipient) return;
    for (const message of state.messages) {
      if (message.from === recipient.id && message.to === auth.account.id) message.read = true;
    }
  });
  return sessionPayload(res, auth.account, null, { ok: true });
}

async function handleMarkNotificationsRead(req, res) {
  const auth = requireAuth(req);
  const body = await readJson(req).catch(() => ({}));
  mutateState((state) => {
    for (const notification of state.notifications) {
      if (!body.id || notification.id === body.id) notification.read = true;
    }
  });
  return sessionPayload(res, auth.account, null, { ok: true });
}

async function handleUpdateMe(req, res) {
  const auth = requireAuth(req);
  const body = await readJson(req);
  mutateState((state) => {
    const user = findUser(state, auth.account.id);
    if (!user) throw new HttpError(404, 'user.not_found', 'Member not found.');
    if (typeof body.name === 'string' && body.name.trim()) user.name = body.name.trim().slice(0, 60);
    if (typeof body.location === 'string') user.location = body.location.trim().slice(0, 60);
    if (body.bio && typeof body.bio === 'object') {
      user.bio = {
        en: cleanText(body.bio.en, 300) || user.bio.en,
        ro: cleanText(body.bio.ro, 300) || user.bio.ro,
      };
    }
    if (typeof body.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(body.color)) user.color = body.color;
  });
  return sessionPayload(res, auth.account, null, { ok: true });
}

function searchState(state, query) {
  const normalize = (value) => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  const q = normalize(query);
  if (!q) return { media: [], users: [], groups: [] };
  const tokens = q.split(/\s+/).filter(Boolean);
  const matches = (haystack) => tokens.every((token) => normalize(haystack).includes(token));
  const media = state.media.filter((item) => {
    const author = findUser(state, item.userId);
    return matches([
      item.title?.en, item.title?.ro, item.description?.en, item.description?.ro, (item.tags || []).join(' '),
      item.category, item.type, author?.name, author?.username,
    ].join(' '));
  });
  const users = state.users.filter((user) => matches([user.name, user.username, user.bio?.en, user.bio?.ro, user.location].join(' ')));
  const groups = state.groups.filter((group) => matches([group.name?.en, group.name?.ro, group.description?.en, group.description?.ro, group.category?.en, group.category?.ro].join(' ')));
  return { media, users, groups };
}

// ---------------------------------------------------------------------------
// Releases and admin
// ---------------------------------------------------------------------------
function loadReleases(baseUrl) {
  const file = path.join(__dirname, 'releases.json');
  const fallback = { updatedAt: nowIso(), android: null, ios: null, history: [] };
  let data = fallback;
  try {
    data = JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return fallback;
  }
  const decorate = (platform) => {
    if (!platform) return null;
    const fileName = platform.fileName ? path.basename(platform.fileName) : null;
    const filePath = fileName ? path.join(DOWNLOAD_DIR, fileName) : null;
    const exists = Boolean(filePath && fs.existsSync(filePath));
    let sizeBytes = platform.sizeBytes ?? null;
    let sha256 = platform.sha256 ?? null;
    if (exists) {
      const stat = fs.statSync(filePath);
      sizeBytes = stat.size;
      if (!sha256) sha256 = crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
    }
    const relUrl = platform.url || (fileName ? `/downloads/${fileName}` : null);
    return {
      ...platform,
      available: platform.available === false ? false : exists,
      fileName,
      sizeBytes,
      sha256,
      url: relUrl,
      downloadUrl: exists && relUrl ? `${baseUrl || ''}${relUrl}` : null,
    };
  };
  return {
    ...data,
    android: decorate(data.android),
    ios: decorate(data.ios),
    history: (data.history || []).map((entry) => ({ ...entry })),
  };
}

function requestBaseUrl(req) {
  if (process.env.TRILORA_PUBLIC_URL) return process.env.TRILORA_PUBLIC_URL.replace(/\/+$/, '');
  const proto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim() || 'http';
  return `${proto}://${req.headers.host || `localhost:${PORT}`}`;
}

async function handleAdminStats(req, res) {
  requireAdmin(req);
  const state = readState();
  const uploads = fs.existsSync(UPLOAD_DIR) ? fs.readdirSync(UPLOAD_DIR) : [];
  const uploadBytes = uploads.reduce((sum, name) => {
    try { return sum + fs.statSync(path.join(UPLOAD_DIR, name)).size; } catch { return sum; }
  }, 0);
  return sendJson(res, 200, {
    ok: true,
    stats: {
      users: state.users.length,
      verifiedUsers: db.prepare('SELECT COUNT(*) AS count FROM accounts WHERE verified = 1').get().count,
      admins: db.prepare("SELECT COUNT(*) AS count FROM accounts WHERE role = 'admin'").get().count,
      media: state.media.length,
      posts: state.posts.length,
      comments: state.comments.length,
      messages: state.messages.length,
      groups: state.groups.length,
      sessions: db.prepare('SELECT COUNT(*) AS count FROM sessions WHERE expires_at > ?').get(nowIso()).count,
      uploadFiles: uploads.length,
      uploadBytes,
      dbBytes: fs.existsSync(DB_FILE) ? fs.statSync(DB_FILE).size : 0,
    },
  }, req);
}

async function handleAdminUsers(req, res) {
  requireAdmin(req);
  const state = readState();
  const accounts = db.prepare('SELECT id, username, email, role, verified, created_at, updated_at FROM accounts ORDER BY created_at ASC').all();
  const users = accounts.map((account) => ({
    ...account,
    verified: Boolean(account.verified),
    name: findUser(state, account.id)?.name || account.username,
    uploads: state.media.filter((item) => item.userId === account.id).length,
  }));
  return sendJson(res, 200, { ok: true, users }, req);
}

async function handleAdminPatchUser(req, res, params) {
  const auth = requireAdmin(req);
  const body = await readJson(req);
  const account = accByIdStmt.get(params.id);
  if (!account) throw new HttpError(404, 'user.not_found', 'Member not found.');
  const role = body.role === 'admin' || body.role === 'user' ? body.role : account.role;
  if (account.role === 'admin' && role !== 'admin') {
    const admins = db.prepare("SELECT COUNT(*) AS count FROM accounts WHERE role = 'admin'").get().count;
    if (admins <= 1) throw new HttpError(400, 'admin.last_admin', 'The last administrator cannot be demoted.');
  }
  const verified = typeof body.verified === 'boolean' ? (body.verified ? 1 : 0) : account.verified;
  db.prepare('UPDATE accounts SET role = ?, verified = ?, updated_at = ? WHERE id = ?').run(role, verified, nowIso(), account.id);
  logAudit(auth.account.id, 'admin.user.update', { id: account.id, role, verified }, req);
  return sendJson(res, 200, { ok: true }, req);
}

async function handleAdminAudit(req, res) {
  requireAdmin(req);
  const rows = db.prepare('SELECT id, actor_id, action, detail, ip, created_at FROM audit_log ORDER BY id DESC LIMIT 100').all();
  return sendJson(res, 200, { ok: true, entries: rows.map((row) => ({ ...row, detail: row.detail ? JSON.parse(row.detail) : null })) }, req);
}

// ---------------------------------------------------------------------------
// Static file serving
// ---------------------------------------------------------------------------
function safeJoin(baseDir, relativePath) {
  const clean = decodeURIComponent(relativePath).replace(/\\/g, '/').replace(/^\/+/, '');
  const target = path.resolve(baseDir, clean);
  if (!target.startsWith(path.resolve(baseDir) + path.sep) && target !== path.resolve(baseDir)) return null;
  return target;
}

function serveFile(req, res, filePath, options = {}) {
  let stat;
  try {
    stat = fs.statSync(filePath);
    if (!stat.isFile()) throw new Error('not a file');
  } catch {
    return false;
  }
  const ext = path.extname(filePath).toLowerCase();
  const types = {
    '.apk': 'application/vnd.android.package-archive',
    '.ipa': 'application/octet-stream',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.webp': 'image/webp',
    '.gif': 'image/gif',
    '.svg': 'image/svg+xml',
    '.mp3': 'audio/mpeg',
    '.m4a': 'audio/mp4',
    '.ogg': 'audio/ogg',
    '.wav': 'audio/wav',
    '.mp4': 'video/mp4',
    '.webm': 'video/webm',
    '.md': 'text/markdown; charset=utf-8',
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
  };
  const headers = {
    ...baseHeaders(req),
    'Content-Type': types[ext] || 'application/octet-stream',
    'Content-Length': stat.size,
    'Cache-Control': options.cache || 'public, max-age=3600',
    'Accept-Ranges': 'bytes',
  };
  if (options.download) {
    headers['Content-Disposition'] = `attachment; filename="${path.basename(filePath)}"`;
  }
  const range = req.headers.range;
  if (range && typeof range === 'string') {
    const match = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
    if (match) {
      const start = match[1] ? Number(match[1]) : 0;
      const end = match[2] ? Math.min(Number(match[2]), stat.size - 1) : stat.size - 1;
      if (start <= end && start < stat.size) {
        res.writeHead(206, {
          ...headers,
          'Content-Range': `bytes ${start}-${end}/${stat.size}`,
          'Content-Length': end - start + 1,
        });
        fs.createReadStream(filePath, { start, end }).pipe(res);
        return true;
      }
    }
  }
  res.writeHead(200, headers);
  if (req.method === 'HEAD') res.end();
  else fs.createReadStream(filePath).pipe(res);
  return true;
}

function handleStatic(req, res, pathname) {
  if (pathname.startsWith('/images/')) {
    const target = safeJoin(ASSET_DIR, pathname.slice('/images/'.length));
    return target ? serveFile(req, res, target, { cache: 'public, max-age=86400' }) : false;
  }
  if (pathname.startsWith('/uploads/')) {
    const target = safeJoin(UPLOAD_DIR, pathname.slice('/uploads/'.length));
    return target ? serveFile(req, res, target, { cache: 'public, max-age=86400' }) : false;
  }
  if (pathname.startsWith('/downloads/')) {
    const target = safeJoin(DOWNLOAD_DIR, pathname.slice('/downloads/'.length));
    return target ? serveFile(req, res, target, { cache: 'public, max-age=300', download: true }) : false;
  }
  return false;
}

// ---------------------------------------------------------------------------
// Router
// ---------------------------------------------------------------------------
async function routeApi(req, res, url) {
  const method = req.method || 'GET';
  const pathname = url.pathname;
  const apiPath = pathname === '/api/v1' || pathname === '/api/v1/' ? '/' : pathname.startsWith('/api/v1/') ? pathname.slice('/api/v1'.length) : null;
  if (apiPath === null) return false;
  const query = Object.fromEntries(url.searchParams.entries());

  // Auth
  if (method === 'POST' && apiPath === '/auth/register') { await handleRegister(req, res); return true; }
  if (method === 'POST' && apiPath === '/auth/login') { await handleLogin(req, res); return true; }
  if (method === 'POST' && apiPath === '/auth/demo') { await handleDemoLogin(req, res); return true; }
  if (method === 'POST' && apiPath === '/auth/logout') { await handleLogout(req, res); return true; }
  if (method === 'POST' && apiPath === '/auth/verify') { await handleVerify(req, res); return true; }
  if (method === 'POST' && apiPath === '/auth/verify/resend') { await handleResendVerification(req, res); return true; }
  if (method === 'POST' && apiPath === '/auth/recover') { await handleRecover(req, res); return true; }
  if (method === 'POST' && apiPath === '/auth/reset') { await handleResetPassword(req, res); return true; }
  if (method === 'POST' && apiPath === '/auth/change-password') { await handleChangePassword(req, res); return true; }

  // Public reads
  if (method === 'GET' && apiPath === '/health') {
    return sendJson(res, 200, { ok: true, service: 'trilora-api', apiVersion: API_VERSION, time: nowIso() }, req), true;
  }
  if (method === 'GET' && apiPath === '/config') {
    return sendJson(res, 200, {
      ok: true,
      apiVersion: API_VERSION,
      name: 'TRILORA API',
      registrationOpen: true,
      demoLogin: DEMO_LOGIN,
      verificationDelivery: EXPOSE_TOKENS ? 'inline' : 'email',
      exposesTokens: EXPOSE_TOKENS,
      maxUploadBytes: MAX_UPLOAD_BYTES,
      supportedMedia: { image: [...IMAGE_MIME], audio: [...AUDIO_MIME], video: [...VIDEO_MIME] },
    }, req), true;
  }
  if (method === 'GET' && apiPath === '/bootstrap') {
    const auth = getAuth(req);
    return sendJson(res, 200, bootstrapPayload(auth?.account ?? null), req), true;
  }
  if (method === 'GET' && apiPath === '/auth/me') {
    const auth = requireAuth(req);
    return sendJson(res, 200, bootstrapPayload(auth.account), req), true;
  }
  if (method === 'GET' && apiPath === '/releases') {
    return sendJson(res, 200, { ok: true, ...loadReleases(requestBaseUrl(req)) }, req), true;
  }
  if (method === 'GET' && apiPath === '/media') {
    const state = readState();
    let items = state.media;
    if (query.type && MEDIA_TYPES.has(query.type)) items = items.filter((item) => item.type === query.type);
    if (query.category) items = items.filter((item) => item.category === query.category.toLowerCase());
    if (query.user) {
      const user = state.users.find((entry) => entry.username.toLowerCase() === query.user.toLowerCase());
      items = user ? items.filter((item) => item.userId === user.id) : [];
    }
    return sendJson(res, 200, { ok: true, media: items }, req), true;
  }
  const mediaMatch = /^\/media\/([^/]+)$/.exec(apiPath);
  if (method === 'GET' && mediaMatch) {
    const state = readState();
    const item = state.media.find((entry) => entry.id === mediaMatch[1]);
    if (!item) throw new HttpError(404, 'media.not_found', 'This clip is no longer on TRILORA.');
    const likes = item.likes || [];
    const uploader = state.users.find((entry) => entry.id === item.userId) || null;
    return sendJson(res, 200, { ok: true, media: { ...item, likes: likes.length, uploader, comments: state.comments.filter((c) => c.mediaId === item.id) } }, req), true;
  }
  if (method === 'GET' && apiPath === '/users') {
    return sendJson(res, 200, { ok: true, users: readState().users }, req), true;
  }
  const userMatch = /^\/users\/([^/]+)$/.exec(apiPath);
  if (method === 'GET' && userMatch) {
    const state = readState();
    const user = state.users.find((entry) => entry.username.toLowerCase() === userMatch[1].toLowerCase());
    if (!user) throw new HttpError(404, 'user.not_found', 'Member not found.');
    return sendJson(res, 200, { ok: true, user, media: state.media.filter((item) => item.userId === user.id), posts: state.posts.filter((p) => p.userId === user.id) }, req), true;
  }
  if (method === 'GET' && apiPath === '/search') {
    return sendJson(res, 200, { ok: true, query: query.q || '', ...searchState(readState(), query.q || '') }, req), true;
  }
  const releaseMatch = /^\/releases\/([^/]+)$/.exec(apiPath);
  if (method === 'GET' && releaseMatch) {
    const releases = loadReleases(requestBaseUrl(req));
    const item = [releases.android, releases.ios].find((entry) => entry && (entry.platform === releaseMatch[1] || entry.version === releaseMatch[1]));
    if (!item) throw new HttpError(404, 'release.not_found', 'Release not found.');
    return sendJson(res, 200, { ok: true, release: item }, req), true;
  }

  // Authenticated writes
  if (method === 'POST' && apiPath === '/media') { await handleCreateMedia(req, res); return true; }
  if (method === 'POST' && apiPath === '/uploads') { await handleCreateMedia(req, res); return true; }
  let match = /^\/media\/([^/]+)\/like$/.exec(apiPath);
  if (method === 'POST' && match) { await handleToggleMediaLike(req, res, { id: match[1] }); return true; }
  match = /^\/media\/([^/]+)\/view$/.exec(apiPath);
  if (method === 'POST' && match) { await handleViewMedia(req, res, { id: match[1] }); return true; }
  match = /^\/media\/([^/]+)\/comments$/.exec(apiPath);
  if (method === 'POST' && match) { await handleAddComment(req, res, { id: match[1] }); return true; }
  match = /^\/media\/([^/]+)$/.exec(apiPath);
  if (method === 'DELETE' && match) { await handleDeleteMedia(req, res, { id: match[1] }); return true; }
  if (method === 'POST' && apiPath === '/posts') { await handleCreatePost(req, res); return true; }
  match = /^\/posts\/([^/]+)\/like$/.exec(apiPath);
  if (method === 'POST' && match) { await handleTogglePostLike(req, res, { id: match[1] }); return true; }
  match = /^\/users\/([^/]+)\/follow$/.exec(apiPath);
  if (method === 'POST' && match) { await handleToggleFollow(req, res, { username: match[1] }); return true; }
  if (method === 'PATCH' && apiPath === '/users/me') { await handleUpdateMe(req, res); return true; }
  match = /^\/groups\/([^/]+)\/join$/.exec(apiPath);
  if (method === 'POST' && match) { await handleToggleGroup(req, res, { id: match[1] }); return true; }
  match = /^\/messages\/([^/]+)\/read$/.exec(apiPath);
  if (method === 'POST' && match) { await handleMarkConversationRead(req, res, { username: match[1] }); return true; }
  match = /^\/messages\/([^/]+)$/.exec(apiPath);
  if (method === 'POST' && match) { await handleSendMessage(req, res, { username: match[1] }); return true; }
  if (method === 'GET' && apiPath === '/messages') {
    const auth = requireAuth(req);
    const state = readState();
    return sendJson(res, 200, { ok: true, messages: state.messages.filter((m) => m.from === auth.account.id || m.to === auth.account.id) }, req), true;
  }
  if (method === 'GET' && apiPath === '/notifications') {
    requireAuth(req);
    return sendJson(res, 200, { ok: true, notifications: readState().notifications }, req), true;
  }
  if (method === 'POST' && apiPath === '/notifications/read') { await handleMarkNotificationsRead(req, res); return true; }

  // Admin
  if (method === 'GET' && apiPath === '/admin/stats') { await handleAdminStats(req, res); return true; }
  if (method === 'GET' && apiPath === '/admin/users') { await handleAdminUsers(req, res); return true; }
  if (method === 'GET' && apiPath === '/admin/audit') { await handleAdminAudit(req, res); return true; }
  match = /^\/admin\/users\/([^/]+)$/.exec(apiPath);
  if (method === 'PATCH' && match) { await handleAdminPatchUser(req, res, { id: match[1] }); return true; }

  throw new HttpError(404, 'route.not_found', `No API route matches ${method} ${pathname}.`);
}

const server = http.createServer(async (req, res) => {
  res.req = req;
  let url;
  try {
    url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  } catch {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Bad request');
    return;
  }
  const method = req.method || 'GET';

  if (method === 'OPTIONS') {
    res.writeHead(204, baseHeaders(req));
    res.end();
    return;
  }

  try {
    if (url.pathname.startsWith('/api/')) {
      const handled = await routeApi(req, res, url);
      if (!handled && !res.writableEnded) throw new HttpError(404, 'route.not_found', 'API route not found.');
      return;
    }

    if (method === 'GET' || method === 'HEAD') {
      if (url.pathname === '/' && !SERVE_WEB) {
        sendJson(res, 200, {
          ok: true,
          service: 'trilora-api',
          apiVersion: API_VERSION,
          message: 'TRILORA API is running. Use /api/v1/health or /api/v1/bootstrap.',
        }, req);
        return;
      }
      if (handleStatic(req, res, url.pathname)) return;
      if (SERVE_WEB) {
        const distTarget = safeJoin(DIST_DIR, url.pathname.slice(1) || 'index.html');
        if (distTarget && fs.existsSync(distTarget) && fs.statSync(distTarget).isFile()) {
          serveFile(req, res, distTarget);
          return;
        }
        const indexFile = path.join(DIST_DIR, 'index.html');
        if (fs.existsSync(indexFile)) {
          serveFile(req, res, indexFile, { cache: 'no-cache' });
          return;
        }
      }
    }
    throw new HttpError(404, 'not_found', 'Resource not found.');
  } catch (error) {
    if (res.writableEnded) return;
    if (error instanceof HttpError) {
      sendError(res, error.status, error.code, error.message, error.details);
      return;
    }
    console.error('[TRILORA API] Unhandled error:', error);
    sendError(res, 500, 'server.error', 'Something went wrong on the TRILORA server.');
  }
});

server.listen(PORT, HOST, () => {
  console.log(`[TRILORA API] listening on http://${HOST}:${PORT}`);
  console.log(`[TRILORA API] data dir: ${DATA_DIR}`);
  console.log(`[TRILORA API] demo login: ${DEMO_LOGIN ? 'enabled' : 'disabled'}; inline tokens: ${EXPOSE_TOKENS ? 'enabled' : 'disabled'}`);
});

function shutdown() {
  try { db.close(); } catch { /* ignore */ }
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 1500).unref();
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

export { server };
