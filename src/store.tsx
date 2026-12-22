import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  ApiError,
  apiRequest,
  getToken,
  mapAuthError,
  setToken,
  type SessionPayload,
} from './api';
import { createSeedState, STORAGE_KEY } from './data';
import { translate, type TKey } from './i18n';
import type {
  AppState,
  LText,
  Locale,
  MediaItem,
  SearchResult,
  Theme,
  ToastMessage,
  User,
} from './types';

export interface UploadInput {
  type: MediaItem['type'];
  title: string;
  description: string;
  category: string;
  thumb: string;
  duration: number;
  fileBase64?: string;
  mimeType?: string;
  fileName?: string;
}

interface AuthModalState {
  open: boolean;
  mode: 'login' | 'register';
}

interface PlayerState {
  queue: string[];
  index: number;
  playing: boolean;
  progress: number;
  minimized: boolean;
  volume: number;
}

interface StoreValue {
  state: AppState;
  currentUser: User | null;
  locale: Locale;
  theme: Theme;
  t: (key: TKey, vars?: Record<string, string | number>) => string;
  L: (text: LText) => string;
  login: (identifier: string, password: string) => Promise<string | null>;
  loginDemo: () => Promise<boolean>;
  register: (input: { username: string; name: string; email?: string; password: string }) => Promise<string | null>;
  logout: () => void;
  openAuth: (mode?: 'login' | 'register') => void;
  closeAuth: () => void;
  authModal: AuthModalState;
  toggleLike: (mediaId: string) => void;
  toggleFollow: (targetId: string) => void;
  addPost: (text: string) => boolean;
  togglePostLike: (postId: string) => void;
  addComment: (mediaId: string, text: string) => boolean;
  sendMessage: (toUsername: string, text: string) => boolean;
  markConversationRead: (otherUsername: string) => void;
  uploadMedia: (input: UploadInput) => Promise<string | null>;
  toggleGroup: (groupId: string) => void;
  search: (query: string) => SearchResult;
  setLocale: (locale: Locale) => void;
  toggleTheme: () => void;
  resetDemo: () => void;
  player: PlayerState;
  playMedia: (mediaId: string) => void;
  togglePlay: () => void;
  playNext: () => void;
  playPrev: () => void;
  removeFromQueue: (mediaId: string) => void;
  clearQueue: () => void;
  seek: (seconds: number) => void;
  setVolume: (volume: number) => void;
  toggleQuicklist: () => void;
  toasts: ToastMessage[];
  showToast: (text: string) => void;
  unreadNotifications: number;
  unreadMessages: number;
  markNotificationsRead: () => void;
  markNotificationRead: (id: string) => void;
  refresh: () => Promise<void>;
  serverOnline: boolean;
  serverError: string | null;
  isAdmin: boolean;
  verifyNotice: string | null;
  verifyEmail: (token: string) => Promise<string | null>;
  resendVerification: () => Promise<{ token?: string; error?: string }>;
  requestPasswordReset: (email: string) => Promise<{ token?: string; error?: string }>;
  resetPassword: (token: string, password: string) => Promise<string | null>;
  updateMe: (input: { name?: string; location?: string; bio?: LText; color?: string }) => Promise<boolean>;
}

const StoreContext = createContext<StoreValue | undefined>(undefined);

export function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

/**
 * The server is the source of truth for accounts and community data. Local
 * storage keeps only the visitor's language, theme and API session token.
 * Before the first bootstrap response, seeded demo content is shown.
 */
function loadInitialState(): AppState {
  const seed = createSeedState();
  if (typeof window === 'undefined') return seed;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return seed;
    const parsed = JSON.parse(raw) as Partial<AppState>;
    return {
      ...seed,
      locale: parsed.locale === 'ro' ? 'ro' : 'en',
      theme: parsed.theme === 'dark' ? 'dark' : 'light',
      currentUserId: null,
    };
  } catch {
    return seed;
  }
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(loadInitialState);
  const [authModal, setAuthModal] = useState<AuthModalState>({ open: false, mode: 'login' });
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const toastId = useRef(0);
  const [role, setRole] = useState<'user' | 'admin' | null>(null);
  const [serverOnline, setServerOnline] = useState(true);
  const [serverError, setServerError] = useState<string | null>(null);
  const [verifyNotice, setVerifyNotice] = useState<string | null>(null);
  const [player, setPlayer] = useState<PlayerState>({
    queue: [],
    index: 0,
    playing: false,
    progress: 0,
    minimized: false,
    volume: 0.8,
  });

  // Cache only display preferences locally. Accounts and community data come from the API.
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, locale: state.locale, theme: state.theme }));
    } catch {
      // Storage can be full or disabled; the app still works for this session.
    }
  }, [state.locale, state.theme]);

  useEffect(() => {
    document.documentElement.dataset.theme = state.theme;
    document.documentElement.lang = state.locale;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', state.theme === 'dark' ? '#151719' : '#2b2d2f');
  }, [state.theme, state.locale]);

  const t = useCallback(
    (key: TKey, vars?: Record<string, string | number>) => translate(state.locale, key, vars),
    [state.locale],
  );
  const L = useCallback((text: LText) => text[state.locale], [state.locale]);

  const showToast = useCallback((text: string) => {
    const id = ++toastId.current;
    setToasts((prev) => [...prev.slice(-2), { id, text }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((toast) => toast.id !== id));
    }, 3200);
  }, []);

  const applyPayload = useCallback((payload: SessionPayload) => {
    if (payload.token) setToken(payload.token);
    setRole((payload.role as 'user' | 'admin' | null) ?? null);
    setState((prev) => ({
      ...payload.state,
      locale: prev.locale,
      theme: prev.theme,
      currentUserId: payload.currentUserId,
    }));
  }, []);

  const refresh = useCallback(async () => {
    try {
      const payload = await apiRequest<SessionPayload>('/bootstrap');
      applyPayload(payload);
      setServerOnline(true);
      setServerError(null);
    } catch (error) {
      setServerOnline(false);
      setServerError(error instanceof Error ? error.message : 'Cannot reach the TRILORA server.');
    }
  }, [applyPayload]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const openAuth = useCallback((mode: 'login' | 'register' = 'login') => {
    setAuthModal({ open: true, mode });
  }, []);
  const closeAuth = useCallback(() => setAuthModal((prev) => ({ ...prev, open: false })), []);

  const currentUser = useMemo(
    () => state.users.find((user) => user.id === state.currentUserId) ?? null,
    [state.users, state.currentUserId],
  );

  const authErrorText = useCallback(
    (error: unknown): string => {
      if (error instanceof ApiError && error.code === 'auth.reset_token') return t('account.errorReset');
      if (error instanceof ApiError && error.code === 'auth.verify_token') return t('account.errorVerify');
      return t(mapAuthError(error));
    },
    [t],
  );

  const runMutation = useCallback(
    async (call: () => Promise<SessionPayload>): Promise<SessionPayload | null> => {
      try {
        const payload = await call();
        applyPayload(payload);
        setServerOnline(true);
        setServerError(null);
        return payload;
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) {
          setToken(null);
          setRole(null);
          setState((prev) => ({ ...prev, currentUserId: null }));
          showToast(translate(state.locale, 'auth.required'));
          return null;
        }
        if (error instanceof ApiError && error.status === 0) {
          setServerOnline(false);
          setServerError(error.message);
        }
        showToast(error instanceof ApiError ? error.message : translate(state.locale, 'auth.errorServer'));
        return null;
      }
    },
    [applyPayload, showToast, state.locale],
  );

  const requireAuth = useCallback((): boolean => {
    if (state.currentUserId) return true;
    openAuth('login');
    showToast(translate(state.locale, 'auth.required'));
    return false;
  }, [state.currentUserId, state.locale, openAuth, showToast]);

  const login = useCallback(
    async (identifier: string, password: string): Promise<string | null> => {
      try {
        const payload = await apiRequest<SessionPayload>('/auth/login', {
          method: 'POST',
          body: { identifier, password },
          auth: false,
        });
        applyPayload(payload);
        setServerOnline(true);
        setServerError(null);
        if (payload.verificationToken) setVerifyNotice(payload.verificationToken);
        return null;
      } catch (error) {
        return authErrorText(error);
      }
    },
    [applyPayload, authErrorText],
  );

  const loginDemo = useCallback(async (): Promise<boolean> => {
    try {
      const payload = await apiRequest<SessionPayload>('/auth/demo', { method: 'POST', auth: false });
      applyPayload(payload);
      setServerOnline(true);
      setServerError(null);
      return true;
    } catch (error) {
      showToast(error instanceof ApiError ? error.message : t('auth.errorServer'));
      return false;
    }
  }, [applyPayload, showToast, t]);

  const register = useCallback(
    async (input: { username: string; name: string; email?: string; password: string }): Promise<string | null> => {
      try {
        const payload = await apiRequest<SessionPayload>('/auth/register', {
          method: 'POST',
          body: {
            username: input.username.trim().toLowerCase(),
            name: input.name.trim(),
            email: input.email?.trim().toLowerCase() ?? '',
            password: input.password,
          },
          auth: false,
        });
        applyPayload(payload);
        setServerOnline(true);
        setServerError(null);
        setVerifyNotice(payload.verificationToken ?? null);
        return null;
      } catch (error) {
        return authErrorText(error);
      }
    },
    [applyPayload, authErrorText],
  );

  const logout = useCallback(() => {
    void apiRequest('/auth/logout', { method: 'POST' }).catch(() => undefined);
    setToken(null);
    setRole(null);
    setVerifyNotice(null);
    setState((prev) => ({ ...prev, currentUserId: null }));
    showToast(translate(state.locale, 'auth.loggedOut'));
  }, [state.locale, showToast]);

  const toggleLike = useCallback(
    (mediaId: string) => {
      if (!requireAuth()) return;
      void runMutation(() => apiRequest(`/media/${mediaId}/like`, { method: 'POST' }));
    },
    [requireAuth, runMutation],
  );

  const toggleFollow = useCallback(
    (targetId: string) => {
      if (!requireAuth()) return;
      const me = state.currentUserId;
      if (!me) return;
      if (me === targetId) {
        showToast(translate(state.locale, 'profile.cannotFollowSelf'));
        return;
      }
      const target = state.users.find((user) => user.id === targetId);
      if (!target) return;
      const meUser = state.users.find((user) => user.id === me);
      const followingNow = !(meUser?.following ?? []).includes(targetId);
      void (async () => {
        const payload = await runMutation(() => apiRequest(`/users/${encodeURIComponent(target.username)}/follow`, { method: 'POST' }));
        if (payload) {
          showToast(
            translate(state.locale, followingNow ? 'profile.followed' : 'profile.unfollowed', { name: target.name }),
          );
        }
      })();
    },
    [requireAuth, runMutation, showToast, state.currentUserId, state.locale, state.users],
  );

  const addPost = useCallback(
    (text: string): boolean => {
      const clean = text.trim();
      if (!clean) {
        showToast(translate(state.locale, 'sidebar.emptyPost'));
        return false;
      }
      if (!requireAuth()) return false;
      void (async () => {
        const payload = await runMutation(() => apiRequest('/posts', { method: 'POST', body: { text: clean } }));
        if (payload) showToast(translate(state.locale, 'sidebar.posted'));
      })();
      return true;
    },
    [requireAuth, runMutation, showToast, state.locale],
  );

  const togglePostLike = useCallback(
    (postId: string) => {
      if (!requireAuth()) return;
      void runMutation(() => apiRequest(`/posts/${postId}/like`, { method: 'POST' }));
    },
    [requireAuth, runMutation],
  );

  const addComment = useCallback(
    (mediaId: string, text: string): boolean => {
      const clean = text.trim();
      if (!clean) return false;
      if (!requireAuth()) return false;
      void (async () => {
        const payload = await runMutation(() => apiRequest(`/media/${mediaId}/comments`, { method: 'POST', body: { text: clean } }));
        if (payload) showToast(translate(state.locale, 'media.commentAdded'));
      })();
      return true;
    },
    [requireAuth, runMutation, showToast, state.locale],
  );

  const sendMessage = useCallback(
    (toUsername: string, text: string): boolean => {
      const clean = text.trim();
      if (!clean) return false;
      if (!requireAuth()) return false;
      void runMutation(() =>
        apiRequest(`/messages/${encodeURIComponent(toUsername)}`, { method: 'POST', body: { text: clean } }),
      );
      return true;
    },
    [requireAuth, runMutation],
  );

  const markConversationRead = useCallback(
    (otherUsername: string) => {
      const me = state.currentUserId;
      if (!me) return;
      const other = state.users.find((user) => user.username.toLowerCase() === otherUsername.toLowerCase());
      if (!other) return;
      const hasUnread = state.messages.some((message) => message.from === other.id && message.to === me && !message.read);
      if (!hasUnread) return;
      void runMutation(() =>
        apiRequest(`/messages/${encodeURIComponent(otherUsername)}/read`, { method: 'POST' }),
      );
    },
    [runMutation, state.currentUserId, state.messages, state.users],
  );

  const uploadMedia = useCallback(
    async (input: UploadInput): Promise<string | null> => {
      if (!requireAuth()) return null;
      const payload = await runMutation(() =>
        apiRequest('/media', {
          method: 'POST',
          body: {
            type: input.type,
            title: input.title.trim(),
            description: input.description.trim(),
            category: input.category,
            thumb: input.thumb,
            duration: input.type === 'image' ? 0 : input.duration,
            ...(input.fileBase64 ? { fileBase64: input.fileBase64, mimeType: input.mimeType, fileName: input.fileName } : {}),
          },
        }),
      );
      if (!payload) return null;
      return payload.createdId ?? null;
    },
    [requireAuth, runMutation],
  );

  const toggleGroup = useCallback(
    (groupId: string) => {
      if (!requireAuth()) return;
      const group = state.groups.find((entry) => entry.id === groupId);
      if (!group) return;
      const me = state.currentUserId;
      const isMember = Boolean(me && group.members.includes(me));
      void (async () => {
        const payload = await runMutation(() => apiRequest(`/groups/${groupId}/join`, { method: 'POST' }));
        if (payload) {
          showToast(
            translate(state.locale, isMember ? 'groups.leftToast' : 'groups.joinedToast', {
              name: group.name[state.locale],
            }),
          );
        }
      })();
    },
    [requireAuth, runMutation, showToast, state.currentUserId, state.groups, state.locale],
  );

  const search = useCallback(
    (query: string): SearchResult => {
      const q = normalizeText(query);
      if (!q) return { media: [], users: [], groups: [] };
      const tokens = q.split(/\s+/).filter(Boolean);
      const matches = (haystack: string): boolean => tokens.every((token) => haystack.includes(token));

      const media = state.media
        .map((item) => {
          const author = state.users.find((user) => user.id === item.userId);
          const haystack = normalizeText(
            [
              item.title.en,
              item.title.ro,
              item.description.en,
              item.description.ro,
              item.tags.join(' '),
              item.category,
              item.type,
              author?.name ?? '',
              author?.username ?? '',
            ].join(' '),
          );
          const title = normalizeText(`${item.title.en} ${item.title.ro}`);
          const score = matches(haystack) ? (title.includes(q) ? 2 : 1) : 0;
          return { item, score };
        })
        .filter((entry) => entry.score > 0)
        .sort((a, b) => b.score - a.score || b.item.views - a.item.views)
        .map((entry) => entry.item);

      const users = state.users.filter((user) =>
        matches(normalizeText([user.name, user.username, user.bio.en, user.bio.ro, user.location].join(' '))),
      );

      const groups = state.groups.filter((group) =>
        matches(
          normalizeText(
            [group.name.en, group.name.ro, group.description.en, group.description.ro, group.category.en, group.category.ro].join(' '),
          ),
        ),
      );

      return { media, users, groups };
    },
    [state.media, state.users, state.groups],
  );

  const setLocale = useCallback((locale: Locale) => setState((prev) => ({ ...prev, locale })), []);
  const toggleTheme = useCallback(
    () => setState((prev) => ({ ...prev, theme: prev.theme === 'light' ? 'dark' : 'light' })),
    [],
  );

  const resetDemo = useCallback(() => {
    const confirmed = window.confirm(translate(state.locale, 'footer.resetConfirm'));
    if (!confirmed) return;
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors and reload with defaults.
    }
    setToken(null);
    window.location.hash = '';
    window.location.reload();
  }, [state.locale]);

  const markNotificationsRead = useCallback(() => {
    if (!state.currentUserId) return;
    void runMutation(() => apiRequest('/notifications/read', { method: 'POST', body: {} }));
  }, [runMutation, state.currentUserId]);

  const markNotificationRead = useCallback(
    (id: string) => {
      if (!state.currentUserId) return;
      void runMutation(() => apiRequest('/notifications/read', { method: 'POST', body: { id } }));
    },
    [runMutation, state.currentUserId],
  );

  const verifyEmail = useCallback(
    async (token: string): Promise<string | null> => {
      try {
        await apiRequest('/auth/verify', { method: 'POST', body: { token }, auth: false });
        setVerifyNotice(null);
        await refresh();
        return null;
      } catch (error) {
        return authErrorText(error);
      }
    },
    [authErrorText, refresh],
  );

  const resendVerification = useCallback(async (): Promise<{ token?: string; error?: string }> => {
    try {
      const payload = await apiRequest<{ verificationToken?: string }>('/auth/verify/resend', { method: 'POST' });
      if (payload.verificationToken) setVerifyNotice(payload.verificationToken);
      return { token: payload.verificationToken };
    } catch (error) {
      return { error: authErrorText(error) };
    }
  }, [authErrorText]);

  const requestPasswordReset = useCallback(
    async (email: string): Promise<{ token?: string; error?: string }> => {
      try {
        const payload = await apiRequest<{ resetToken?: string }>('/auth/recover', {
          method: 'POST',
          body: { email },
          auth: false,
        });
        return { token: payload.resetToken };
      } catch (error) {
        return { error: authErrorText(error) };
      }
    },
    [authErrorText],
  );

  const resetPassword = useCallback(
    async (token: string, password: string): Promise<string | null> => {
      try {
        await apiRequest('/auth/reset', { method: 'POST', body: { token, password }, auth: false });
        return null;
      } catch (error) {
        return authErrorText(error);
      }
    },
    [authErrorText],
  );

  const updateMe = useCallback(
    async (input: { name?: string; location?: string; bio?: LText; color?: string }): Promise<boolean> => {
      if (!requireAuth()) return false;
      const payload = await runMutation(() => apiRequest('/users/me', { method: 'PATCH', body: input }));
      if (!payload) return false;
      showToast(translate(state.locale, 'account.profileSaved'));
      return true;
    },
    [requireAuth, runMutation, showToast, state.locale],
  );

  // Player actions.
  const playMedia = useCallback(
    (mediaId: string) => {
      const item = state.media.find((entry) => entry.id === mediaId);
      if (!item || item.type === 'image') return;
      setPlayer((prev) => {
        const existing = prev.queue.indexOf(mediaId);
        if (existing >= 0) {
          if (existing === prev.index && prev.playing) {
            return { ...prev, playing: false };
          }
          return {
            ...prev,
            index: existing,
            playing: true,
            progress: existing === prev.index ? prev.progress : 0,
            minimized: false,
          };
        }
        return {
          ...prev,
          queue: [...prev.queue, mediaId],
          index: prev.queue.length,
          playing: true,
          progress: 0,
          minimized: false,
        };
      });
    },
    [state.media],
  );

  const togglePlay = useCallback(() => {
    setPlayer((prev) => {
      if (!prev.queue.length) return prev;
      return { ...prev, playing: !prev.playing };
    });
  }, []);

  const playNext = useCallback(() => {
    setPlayer((prev) => {
      if (prev.index >= prev.queue.length - 1) return prev;
      return { ...prev, index: prev.index + 1, progress: 0, playing: true };
    });
  }, []);

  const playPrev = useCallback(() => {
    setPlayer((prev) => {
      if (prev.progress > 3) return { ...prev, progress: 0 };
      if (prev.index <= 0) return { ...prev, progress: 0 };
      return { ...prev, index: prev.index - 1, progress: 0, playing: true };
    });
  }, []);

  const removeFromQueue = useCallback((mediaId: string) => {
    setPlayer((prev) => {
      const removedIndex = prev.queue.indexOf(mediaId);
      if (removedIndex < 0) return prev;
      const queue = prev.queue.filter((id) => id !== mediaId);
      if (!queue.length) return { ...prev, queue: [], index: 0, playing: false, progress: 0, minimized: false };
      if (removedIndex === prev.index) {
        return {
          ...prev,
          queue,
          index: Math.min(removedIndex, queue.length - 1),
          progress: 0,
        };
      }
      return { ...prev, queue, index: removedIndex < prev.index ? prev.index - 1 : prev.index };
    });
  }, []);

  const clearQueue = useCallback(() => {
    setPlayer((prev) => ({ ...prev, queue: [], index: 0, playing: false, progress: 0, minimized: false }));
  }, []);

  const seek = useCallback(
    (seconds: number) => {
      setPlayer((prev) => {
        const current = state.media.find((item) => item.id === prev.queue[prev.index]);
        if (!current) return prev;
        return { ...prev, progress: Math.min(Math.max(0, seconds), current.duration) };
      });
    },
    [state.media],
  );

  const setVolume = useCallback((volume: number) => {
    setPlayer((prev) => ({ ...prev, volume: Math.min(1, Math.max(0, volume)) }));
  }, []);

  const toggleQuicklist = useCallback(() => {
    setPlayer((prev) => (prev.queue.length ? { ...prev, minimized: !prev.minimized } : prev));
  }, []);

  useEffect(() => {
    if (!player.playing || !player.queue.length) return;
    const timer = window.setInterval(() => {
      setPlayer((prev) => {
        if (!prev.playing) return prev;
        const current = state.media.find((item) => item.id === prev.queue[prev.index]);
        if (!current) return { ...prev, playing: false };
        const nextProgress = prev.progress + 0.25;
        if (nextProgress >= current.duration) {
          if (prev.index < prev.queue.length - 1) {
            return { ...prev, index: prev.index + 1, progress: 0 };
          }
          return { ...prev, playing: false, progress: current.duration };
        }
        return { ...prev, progress: nextProgress };
      });
    }, 250);
    return () => window.clearInterval(timer);
  }, [player.playing, player.queue.length, state.media]);

  const unreadNotifications = useMemo(
    () => (currentUser ? state.notifications.filter((notification) => !notification.read).length : 0),
    [state.notifications, currentUser],
  );

  const unreadMessages = useMemo(() => {
    if (!currentUser) return 0;
    return state.messages.filter((message) => message.to === currentUser.id && !message.read).length;
  }, [state.messages, currentUser]);

  const value: StoreValue = {
    state,
    currentUser,
    locale: state.locale,
    theme: state.theme,
    t,
    L,
    login,
    loginDemo,
    register,
    logout,
    openAuth,
    closeAuth,
    authModal,
    toggleLike,
    toggleFollow,
    addPost,
    togglePostLike,
    addComment,
    sendMessage,
    markConversationRead,
    uploadMedia,
    toggleGroup,
    search,
    setLocale,
    toggleTheme,
    resetDemo,
    player,
    playMedia,
    togglePlay,
    playNext,
    playPrev,
    removeFromQueue,
    clearQueue,
    seek,
    setVolume,
    toggleQuicklist,
    toasts,
    showToast,
    unreadNotifications,
    unreadMessages,
    markNotificationsRead,
    markNotificationRead,
    refresh,
    serverOnline,
    serverError,
    isAdmin: role === 'admin',
    verifyNotice,
    verifyEmail,
    resendVerification,
    requestPasswordReset,
    resetPassword,
    updateMe,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreValue {
  const context = useContext(StoreContext);
  if (!context) throw new Error('useStore must be used inside StoreProvider');
  return context;
}

export { getToken };
