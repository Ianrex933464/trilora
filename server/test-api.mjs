#!/usr/bin/env node
/**
 * End-to-end API test. Starts the server on a free port with a temporary data
 * directory, then checks auth, verification, password recovery, uploads,
 * community actions, cross-client sync, admin routes and releases.
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function freePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.listen(0, '127.0.0.1', () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
    srv.on('error', reject);
  });
}

function assert(condition, message, extra) {
  if (!condition) {
    console.error(`FAIL: ${message}`, extra !== undefined ? extra : '');
    process.exitCode = 1;
    throw new Error(message);
  }
  console.log(`PASS: ${message}`);
}

const port = await freePort();
const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'trilora-api-test-'));
const base = `http://127.0.0.1:${port}/api/v1`;
const child = spawn(process.execPath, [path.join(__dirname, 'index.mjs')], {
  env: { ...process.env, PORT: String(port), TRILORA_DATA_DIR: dataDir, HOST: '127.0.0.1', TRILORA_DEMO_LOGIN: '1' },
  stdio: ['ignore', 'pipe', 'pipe'],
});
let serverLog = '';
child.stdout.on('data', (chunk) => { serverLog += chunk; });
child.stderr.on('data', (chunk) => { serverLog += chunk; });

async function waitForServer() {
  for (let i = 0; i < 80; i += 1) {
    try {
      const res = await fetch(`${base}/health`);
      if (res.ok) return;
    } catch { /* not ready */ }
    await new Promise((resolve) => setTimeout(resolve, 150));
  }
  throw new Error(`Server did not start.\n${serverLog}`);
}

async function call(method, route, { token, body } = {}) {
  const res = await fetch(`${base}${route}`, {
    method,
    headers: {
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json = null;
  try { json = text ? JSON.parse(text) : null; } catch { /* non-JSON */ }
  return { status: res.status, json, headers: res.headers, text };
}

try {
  await waitForServer();

  let r = await call('GET', '/health');
  assert(r.status === 200 && r.json?.apiVersion === '1', 'health endpoint responds with API version 1');

  r = await call('GET', '/config');
  assert(r.status === 200 && r.json?.exposesTokens === true && r.json?.demoLogin === true, 'config exposes token delivery mode and demo login');

  r = await call('GET', '/bootstrap');
  assert(r.status === 200 && r.json.state.users.length === 10 && r.json.state.media.length === 20, 'bootstrap returns seeded community');
  assert(r.json.state.users.every((user) => !('passwordHash' in user) && !('email' in user)), 'bootstrap never exposes password hashes or emails');
  assert(r.json.state.users[0]?.username === 'andrei' && r.json.state.users[0]?.vip === true, 'seed users are present');

  // Registration, verification and login
  const suffix = Date.now().toString(36);
  const username = `tester_${suffix}`.slice(0, 20);
  const email = `${username}@example.test`;
  r = await call('POST', '/auth/register', { body: { username, name: 'API Tester', email, password: 'firstpass1' } });
  assert(r.status === 200 && r.json.token && r.json.currentUserId && r.json.user?.username === username, 'registration creates account and session');
  assert(typeof r.json.verificationToken === 'string' && r.json.user.verified === false, 'registration returns verification token and unverified state');
  let userToken = r.json.token;
  const verifyToken = r.json.verificationToken;

  r = await call('POST', '/auth/register', { body: { username, name: 'Duplicate', email: `x${email}`, password: 'firstpass1' } });
  assert(r.status === 409 && r.json.error?.code === 'auth.username_taken', 'duplicate username is rejected');
  r = await call('POST', '/auth/register', { body: { username: 'bad name!', name: 'X', email: 'bad', password: '123' } });
  assert(r.status === 400 && r.json.error?.code === 'auth.invalid_username', 'invalid registration is rejected');

  r = await call('POST', '/auth/login', { body: { identifier: username, password: 'wrong-password' } });
  assert(r.status === 401 && r.json.error?.code === 'auth.invalid', 'wrong password is rejected');
  r = await call('POST', '/auth/login', { body: { identifier: email, password: 'firstpass1' } });
  assert(r.status === 200 && r.json.token && r.json.user.email === email, 'login by email works');
  const secondSession = r.json.token;

  r = await call('GET', '/auth/me', { token: secondSession });
  assert(r.status === 200 && r.json.currentUserId === r.json.user.id && r.json.user.verified === false, 'session token identifies the account');

  r = await call('POST', '/auth/verify', { body: { token: verifyToken } });
  assert(r.status === 200 && r.json.verified === true, 'email verification token works');
  r = await call('POST', '/auth/verify', { body: { token: verifyToken } });
  assert(r.status === 400 && r.json.error?.code === 'auth.verify_token', 'a used verification token is rejected');
  r = await call('GET', '/auth/me', { token: secondSession });
  assert(r.json.user.verified === true, 'verification state persists in session');

  r = await call('POST', '/auth/logout', { token: secondSession });
  assert(r.status === 200 && r.json.ok === true, 'logout succeeds');
  r = await call('GET', '/auth/me', { token: secondSession });
  assert(r.status === 401, 'a logged-out token is rejected');

  // Password recovery
  r = await call('POST', '/auth/recover', { body: { email } });
  assert(r.status === 200 && r.json.ok === true && typeof r.json.resetToken === 'string', 'password recovery issues a reset token');
  const resetToken = r.json.resetToken;
  r = await call('POST', '/auth/recover', { body: { email: 'nobody@example.test' } });
  assert(r.status === 200 && r.json.ok === true && !r.json.resetToken, 'recovery does not reveal unknown emails');
  r = await call('POST', '/auth/reset', { body: { token: resetToken, password: 'secondpass2' } });
  assert(r.status === 200 && r.json.ok === true, 'password reset succeeds');
  r = await call('POST', '/auth/login', { body: { identifier: username, password: 'firstpass1' } });
  assert(r.status === 401, 'old password stops working after reset');
  r = await call('POST', '/auth/login', { body: { identifier: username, password: 'secondpass2' } });
  assert(r.status === 200 && r.json.token, 'new password works after reset');
  const freshUserToken = r.json.token;
  r = await call('GET', '/auth/me', { token: userToken });
  assert(r.status === 401, 'password reset invalidates old sessions');
  userToken = freshUserToken;

  // Community writes as the new user
  r = await call('POST', '/media', { token: userToken, body: { type: 'image', title: 'API test photo', description: 'Uploaded through the API test.', category: 'nature', thumb: '/images/bucegi.jpg' } });
  assert(r.status === 200 && r.json.media?.id && r.json.state.media[0]?.id === r.json.media.id, 'media upload creates an item and notifies the uploader');
  assert(r.json.state.notifications[0]?.text?.en.includes('API test photo'), 'upload notification is added');
  const mediaId = r.json.media.id;
  r = await call('POST', `/media/${mediaId}/like`, { token: userToken });
  assert(r.status === 200 && r.json.result.liked === true, 'media like toggles on');
  r = await call('POST', `/media/${mediaId}/comments`, { token: userToken, body: { text: 'Nice test comment' } });
  assert(r.status === 200 && r.json.state.comments.at(-1)?.text?.en === 'Nice test comment', 'comment is stored');
  r = await call('POST', '/posts', { token: userToken, body: { text: 'Hello from the API test' } });
  assert(r.status === 200 && r.json.state.posts[0]?.text?.en === 'Hello from the API test', 'status post is stored');
  r = await call('POST', '/posts/p1/like', { token: userToken });
  assert(r.status === 200 && typeof r.json.result.liked === 'boolean', 'post like toggles');

  const manyDtoFollow = await call('POST', '/users/maria/follow', { token: userToken });
  assert(manyDtoFollow.status === 200 && manyDtoFollow.json.result.following === true, 'follow works for a seeded member');
  r = await call('POST', '/users/maria/follow', { token: userToken });
  assert(r.status === 200 && r.json.result.following === false, 'follow toggles off');
  r = await call('POST', '/users/maria/follow', { token: userToken });
  assert(r.json.result.following === true, 'follow toggles back on');

  r = await call('POST', '/messages/maria', { token: userToken, body: { text: 'Hello Maria from the test' } });
  assert(r.status === 200 && r.json.state.messages.at(-1)?.text?.en === 'Hello Maria from the test', 'direct message is stored');
  r = await call('GET', '/messages', { token: userToken });
  assert(r.status === 200 && r.json.messages.some((m) => m.text?.en === 'Hello Maria from the test'), 'message inbox returns own messages');
  r = await call('POST', '/messages/maria/read', { token: userToken });
  assert(r.status === 200 && r.json.ok === true, 'mark conversation read works');
  r = await call('POST', '/groups/g1/join', { token: userToken });
  assert(r.status === 200 && r.json.result.joined === true, 'group join works');

  r = await call('POST', '/media', { token: userToken, body: { type: 'image', title: '', description: 'x', category: 'nature' } });
  assert(r.status === 400 && r.json.error?.code === 'media.title', 'upload validation rejects a missing title');
  r = await call('POST', '/media', { token: userToken, body: { type: 'image', title: 'x', description: 'x', category: 'nature', thumb: 'javascript:alert(1)' } });
  assert(r.status === 200 && r.json.media?.thumb === '/images/mixer.jpg', 'unsafe cover URLs fall back to a local asset');

  // Base64 upload
  const tinyPng = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
  r = await call('POST', '/uploads', { token: userToken, body: { type: 'image', title: 'Real file upload', description: 'Base64 image upload test.', category: 'nature', fileName: 'pixel.png', mimeType: 'image/png', fileBase64: tinyPng } });
  assert(r.status === 200 && r.json.media?.mediaUrl?.startsWith('/uploads/') && r.json.media?.thumb === r.json.media.mediaUrl, 'base64 image upload is stored and served from uploads');
  const uploadedUrl = r.json.media.mediaUrl;
  const fileRes = await fetch(`http://127.0.0.1:${port}${uploadedUrl}`);
  assert(fileRes.status === 200 && fileRes.headers.get('content-type') === 'image/png', 'uploaded file is served with the correct content type');

  // Cross-client sync with the demo/admin account on another device
  r = await call('POST', '/auth/demo');
  assert(r.status === 200 && r.json.token && r.json.user.username === 'andrei' && r.json.role === 'admin', 'demo login works and is an administrator');
  const adminToken = r.json.token;
  r = await call('GET', '/bootstrap', { token: adminToken });
  assert(r.json.state.media.some((item) => item.id === mediaId), 'second device sees the upload made by the first account');
  assert(r.json.state.messages.some((m) => m.text?.en === 'Hello Maria from the test'), 'second device sees shared messages state');
  r = await call('GET', '/search?q=API%20test%20photo');
  assert(r.status === 200 && r.json.media.some((item) => item.id === mediaId), 'search endpoint finds uploaded media');

  // Authorization and admin
  r = await call('GET', '/admin/stats', { token: userToken });
  assert(r.status === 403 && r.json.error?.code === 'admin.forbidden', 'non-admin cannot open admin endpoints');
  r = await call('GET', '/admin/stats', { token: adminToken });
  assert(r.status === 200 && r.json.stats.users === 11 && r.json.stats.media >= 22 && r.json.stats.messages >= 8, 'admin stats reflect new users, media and messages');
  r = await call('GET', '/admin/users', { token: adminToken });
  assert(r.status === 200 && r.json.users.some((u) => u.username === username) && !('password_hash' in (r.json.users[0] || {})), 'admin user list hides password hashes');
  r = await call('GET', '/admin/audit', { token: adminToken });
  assert(r.status === 200 && r.json.entries.some((entry) => entry.action === 'auth.register'), 'admin audit log records actions');
  r = await call('PATCH', `/admin/users/${r.json.entries.find((e) => e.action === 'auth.register')?.actor_id}`, { token: adminToken, body: { verified: true } });
  assert(r.status === 200 && r.json.ok === true, 'admin can update account verification');
  r = await call('DELETE', `/media/${mediaId}`, { token: userToken });
  assert(r.status === 200 && r.json.deleted === mediaId, 'owner can delete own media');
  const deletedFile = await fetch(`http://127.0.0.1:${port}${uploadedUrl.replace('.png', '.png')}`);
  void deletedFile;

  // Releases and errors
  r = await call('GET', '/releases');
  assert(r.status === 200 && r.json.android?.platform === 'android' && r.json.ios?.platform === 'ios', 'releases endpoint returns Android and iOS metadata');
  assert(Array.isArray(r.json.ios?.instructions) && Array.isArray(r.json.history) && r.json.history.length >= 1, 'releases include instructions and version history');
  if (r.json.android?.available) {
    const dl = await fetch(`http://127.0.0.1:${port}${r.json.android.url}`);
    assert(dl.status === 200 && (dl.headers.get('content-type') || '').includes('android.package-archive'), 'Android artifact is downloadable with the APK content type');
  }
  r = await call('GET', '/does-not-exist');
  assert(r.status === 404 && r.json.error?.code === 'route.not_found', 'unknown API route returns a JSON 404');

  const cors = await fetch(`${base}/health`, { method: 'OPTIONS', headers: { Origin: 'http://localhost:3000', 'Access-Control-Request-Method': 'GET' } });
  assert(cors.status === 204 && cors.headers.get('access-control-allow-origin'), 'CORS preflight is handled');

  console.log('\nAll API checks passed.');
} catch (error) {
  console.error('\nAPI test failed:', error?.message || error);
  process.exitCode = 1;
} finally {
  child.kill('SIGTERM');
  await new Promise((resolve) => setTimeout(resolve, 300));
  try { fs.rmSync(dataDir, { recursive: true, force: true }); } catch { /* ignore */ }
  if (process.exitCode) {
    console.error('--- server log tail ---\n' + serverLog.split('\n').slice(-25).join('\n'));
  }
}
