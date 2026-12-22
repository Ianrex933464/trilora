import type { AppState, User } from './types';

/**
 * Central API configuration for every TRILORA client build.
 *
 * Development: Vite proxies /api to the local TRILORA server (server/index.mjs).
 * Production: set VITE_API_BASE to your HTTPS endpoint, for example
 *   VITE_API_BASE=https://api.trilora.example/api/v1
 * Never put the original Trilulilu servers or any private API URL here.
 */
const rawBase = (import.meta as ImportMeta & { env?: Record<string, string | undefined> }).env?.VITE_API_BASE?.trim();
export const API_BASE = (rawBase || '/api/v1').replace(/\/+$/, '');
export const API_ORIGIN = /^https?:\/\//i.test(API_BASE) ? new URL(API_BASE).origin : '';
export const API_DOCS_URL = 'https://github.com/Ianrex933464/trilora/blob/main/docs/API.md';

const TOKEN_KEY = 'trilora:token:v1';

export function getToken(): string | null {
  try {
    return window.localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token: string | null): void {
  try {
    if (token) window.localStorage.setItem(TOKEN_KEY, token);
    else window.localStorage.removeItem(TOKEN_KEY);
  } catch {
    // Private mode or full storage: the in-memory session still works for this tab.
  }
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
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: unknown;
  auth?: boolean;
}

export async function apiRequest<T = SessionPayload>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, auth = true } = options;
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (auth) {
    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }
  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      cache: 'no-store',
    });
  } catch {
    throw new ApiError(0, 'network.offline', 'Cannot reach the TRILORA server. Check your connection and API URL.');
  }
  let payload: unknown = null;
  const text = await response.text();
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = null;
    }
  }
  if (!response.ok) {
    const error = (payload as { error?: { code?: string; message?: string; details?: unknown } } | null)?.error;
    throw new ApiError(
      response.status,
      error?.code || `http.${response.status}`,
      error?.message || `TRILORA server returned HTTP ${response.status}.`,
      error?.details,
    );
  }
  return payload as T;
}

/**
 * Turn a stored relative asset path into a URL the client can load.
 * On the website (API_BASE=/api/v1) paths stay relative to the website origin.
 * In a native app, media.thumb = "/images/x.jpg" resolves to the API origin.
 */
export function assetUrl(path: string | undefined | null): string {
  if (!path) return '';
  if (/^(https?:|data:|blob:)/i.test(path)) return path;
  return `${API_ORIGIN}${path.startsWith('/') ? path : `/${path}`}`;
}

export interface ClientConfig {
  ok: true;
  apiVersion: string;
  name: string;
  registrationOpen: boolean;
  demoLogin: boolean;
  verificationDelivery: 'inline' | 'email';
  exposesTokens: boolean;
  maxUploadBytes: number;
  supportedMedia: { image: string[]; audio: string[]; video: string[] };
}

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

export type AuthErrorKey =
  | 'auth.errorInvalid'
  | 'auth.errorExists'
  | 'auth.errorEmailExists'
  | 'auth.errorEmail'
  | 'auth.errorPassword'
  | 'auth.errorUsername'
  | 'auth.errorName'
  | 'auth.errorRate'
  | 'auth.errorServer';

export function mapAuthError(error: unknown): AuthErrorKey {
  if (error instanceof ApiError) {
    switch (error.code) {
      case 'auth.invalid':
        return 'auth.errorInvalid';
      case 'auth.username_taken':
        return 'auth.errorExists';
      case 'auth.email_taken':
        return 'auth.errorEmailExists';
      case 'auth.invalid_email':
        return 'auth.errorEmail';
      case 'auth.weak_password':
        return 'auth.errorPassword';
      case 'auth.invalid_username':
        return 'auth.errorUsername';
      case 'rate.limited':
        return 'auth.errorRate';
      default:
        return 'auth.errorServer';
    }
  }
  return 'auth.errorServer';
}
