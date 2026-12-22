import { useEffect, useState, type FormEvent } from 'react';
import { useStore } from '../store';
import type { User } from '../types';
import { Icon } from './Icons';

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function Avatar({ user, size = 28, className = '' }: { user: User; size?: number; className?: string }) {
  return (
    <span
      className={`avatar ${className}`}
      style={{
        width: size,
        height: size,
        fontSize: Math.max(9, Math.round(size * 0.36)),
        background: `linear-gradient(145deg, ${user.color} 0%, ${user.color} 45%, #1b1e20 135%)`,
      }}
      title={user.name}
      aria-hidden="true"
    >
      {initials(user.name)}
    </span>
  );
}

export function VipBadge() {
  return <span className="vip-badge">VIP</span>;
}

export function PixelPal({ variant = 'green' }: { variant?: 'green' | 'pink' | 'blue' }) {
  const palettes: Record<string, { body: string; dark: string; cheek: string; light: string }> = {
    green: { body: '#a1cb2f', dark: '#4e6a10', cheek: '#f08ab8', light: '#ffffff' },
    pink: { body: '#e2298a', dark: '#7c073f', cheek: '#ffd34d', light: '#ffffff' },
    blue: { body: '#4b9bc9', dark: '#1d5a80', cheek: '#ffd34d', light: '#ffffff' },
  };
  const c = palettes[variant] ?? palettes.green;
  return (
    <svg
      className="pixel-pal"
      width="42"
      height="30"
      viewBox="0 0 14 10"
      shapeRendering="crispEdges"
      aria-hidden="true"
      focusable="false"
    >
      <rect x="1" y="1" width="3" height="2" fill={c.body} />
      <rect x="10" y="1" width="3" height="2" fill={c.body} />
      <rect x="2" y="1" width="1" height="2" fill={c.cheek} />
      <rect x="11" y="1" width="1" height="2" fill={c.cheek} />
      <rect x="0" y="3" width="14" height="6" fill={c.body} />
      <rect x="0" y="8" width="1" height="1" fill={c.dark} />
      <rect x="13" y="8" width="1" height="1" fill={c.dark} />
      <rect x="3" y="4" width="2" height="2" fill={c.dark} />
      <rect x="9" y="4" width="2" height="2" fill={c.dark} />
      <rect x="4" y="4" width="1" height="1" fill={c.light} />
      <rect x="9" y="4" width="1" height="1" fill={c.light} />
      <rect x="1" y="6" width="2" height="1" fill={c.cheek} />
      <rect x="11" y="6" width="2" height="1" fill={c.cheek} />
      <rect x="6" y="6" width="2" height="1" fill={c.dark} />
      <rect x="5" y="7" width="4" height="1" fill={c.dark} />
      <rect x="6" y="7" width="2" height="1" fill={c.cheek} />
    </svg>
  );
}

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <a className={`logo ${compact ? 'logo-compact' : ''}`} href="#/" aria-label="TRILORA — home">
      <span className="logo-mark" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
      <span className="logo-word">
        <span className="logo-trilo">trilo</span>
        <span className="logo-ra">ra</span>
        <span className="logo-dot">.ro</span>
      </span>
    </a>
  );
}

export function AuthModal() {
  const { authModal, closeAuth, openAuth, login, loginDemo, register, t, showToast, locale } = useStore();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setError(null);
    setBusy(false);
  }, [authModal.mode, authModal.open]);

  useEffect(() => {
    if (!authModal.open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeAuth();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [authModal.open, closeAuth]);

  useEffect(() => {
    document.body.classList.toggle('modal-open', authModal.open);
    return () => document.body.classList.remove('modal-open');
  }, [authModal.open]);

  if (!authModal.open) return null;

  const handleLogin = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setBusy(true);
    const message = await login(identifier, password);
    setBusy(false);
    if (message) {
      setError(message);
      return;
    }
    const greeting = identifier.trim().split('@')[0];
    setIdentifier('');
    setPassword('');
    closeAuth();
    showToast(t('auth.welcomeBackToast', { name: greeting || 'friend' }));
  };

  const handleDemo = async () => {
    setError(null);
    setBusy(true);
    const ok = await loginDemo();
    setBusy(false);
    if (ok) {
      closeAuth();
      showToast(t('auth.welcomeBackToast', { name: 'Andrei' }));
    }
  };

  const handleRegister = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    if (regPassword !== confirm) {
      setError(t('auth.errorMatch'));
      return;
    }
    setBusy(true);
    const message = await register({ username, name, email, password: regPassword });
    setBusy(false);
    if (message) {
      setError(message);
      return;
    }
    const displayName = name.trim();
    setUsername('');
    setName('');
    setEmail('');
    setRegPassword('');
    setConfirm('');
    closeAuth();
    showToast(t('auth.welcomeNew', { name: displayName }));
  };

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) closeAuth();
      }}
    >
      <div className="auth-modal" role="dialog" aria-modal="true" aria-labelledby="auth-title">
        <button type="button" className="modal-close" onClick={closeAuth} aria-label={t('auth.close')}>
          <Icon name="close" size={16} />
        </button>
        <div className="auth-brand">
          <Logo compact />
          <span>{t('brand.tagline')}</span>
        </div>
        <div className="auth-tabs" role="tablist" aria-label={t('auth.loginRegister')}>
          <button
            type="button"
            role="tab"
            aria-selected={authModal.mode === 'login'}
            className={authModal.mode === 'login' ? 'active' : ''}
            onClick={() => openAuth('login')}
          >
            {t('auth.login')}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={authModal.mode === 'register'}
            className={authModal.mode === 'register' ? 'active' : ''}
            onClick={() => openAuth('register')}
          >
            {t('auth.register')}
          </button>
        </div>

        {authModal.mode === 'login' ? (
          <form className="auth-form" onSubmit={handleLogin}>
            <h2 id="auth-title">{t('auth.welcomeBack')}</h2>
            <label>
              <span>{t('auth.identifier')}</span>
              <input
                type="text"
                value={identifier}
                onChange={(event) => setIdentifier(event.target.value)}
                autoComplete="username"
                autoFocus
                required
              />
            </label>
            <label>
              <span>{t('auth.password')}</span>
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="current-password"
                required
              />
            </label>
            {error && <p className="form-error" role="alert">{error}</p>}
            <button type="submit" className="btn btn-primary btn-wide" disabled={busy}>
              <Icon name="lock" size={13} /> {t('auth.login')}
            </button>
            <div className="auth-divider"><span>{t('auth.demoHint')}</span></div>
            <button type="button" className="btn btn-fakebook btn-wide" onClick={handleDemo}>
              <Icon name="user" size={14} /> {t('auth.demo')}
            </button>
            <p className="auth-hint">{t('auth.demoPassword')}</p>
            <p className="auth-switch">
              {t('auth.noAccount')}{' '}
              <button type="button" className="link-button" onClick={() => openAuth('register')}>
                {t('auth.register')}
              </button>
            </p>
            <p className="auth-switch">
              {locale === 'en' ? 'Forgot your password?' : 'Ai uitat parola?'}{' '}
              <a href="#/account?mode=recover" onClick={closeAuth}>
                {locale === 'en' ? 'Recover account' : 'Recuperează contul'}
              </a>
            </p>
          </form>
        ) : (
          <form className="auth-form" onSubmit={handleRegister}>
            <h2 id="auth-title">{t('auth.join')}</h2>
            <div className="form-row-2">
              <label>
                <span>{t('auth.username')}</span>
                <input
                  type="text"
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  autoComplete="username"
                  autoFocus
                  required
                  maxLength={20}
                />
              </label>
              <label>
                <span>{t('auth.displayName')}</span>
                <input
                  type="text"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  autoComplete="name"
                  required
                  maxLength={40}
                />
              </label>
            </div>
            <label>
              <span>{t('auth.email')}</span>
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="email"
                required
              />
            </label>
            <div className="form-row-2">
              <label>
                <span>{t('auth.password')}</span>
                <input
                  type="password"
                  value={regPassword}
                  onChange={(event) => setRegPassword(event.target.value)}
                  autoComplete="new-password"
                  required
                  minLength={6}
                />
              </label>
              <label>
                <span>{t('auth.confirm')}</span>
                <input
                  type="password"
                  value={confirm}
                  onChange={(event) => setConfirm(event.target.value)}
                  autoComplete="new-password"
                  required
                  minLength={6}
                />
              </label>
            </div>
            {error && <p className="form-error" role="alert">{error}</p>}
            <button type="submit" className="btn btn-primary btn-wide" disabled={busy}>
              <Icon name="plus" size={13} /> {t('auth.register')}
            </button>
            <div className="auth-divider"><span>{t('auth.demoHint')}</span></div>
            <p className="auth-switch">
              {t('auth.hasAccount')}{' '}
              <button type="button" className="link-button" onClick={() => openAuth('login')}>
                {t('auth.login')}
              </button>
            </p>
          </form>
        )}
        <p className="auth-locale-note">{locale === 'en' ? 'English interface' : 'Interfață în română'}</p>
      </div>
    </div>
  );
}

export function Toasts() {
  const { toasts } = useStore();
  return (
    <div className="toast-stack" aria-live="polite" aria-atomic="false">
      {toasts.map((toast) => (
        <div className="toast" key={toast.id}>
          <Icon name="check" size={14} />
          <span>{toast.text}</span>
        </div>
      ))}
    </div>
  );
}
