import { useEffect, useState, type FormEvent } from 'react';
import { apiRequest } from '../api';
import { navigate } from '../router';
import { useStore } from '../store';
import { Icon } from '../components/Icons';
import { Avatar, PixelPal } from '../components/ui';

const AVATAR_COLORS = ['#d3006d', '#7da51c', '#1468a3', '#d66b00', '#5b3f99', '#b02a37', '#2b8a78', '#c2417a', '#3d6fb5', '#8a6d1f'];

type AccessMode = 'login' | 'register' | 'recover';

interface AdminStats {
  users: number;
  verifiedUsers: number;
  admins: number;
  media: number;
  posts: number;
  comments: number;
  messages: number;
  groups: number;
  sessions: number;
  uploadFiles: number;
  uploadBytes: number;
  dbBytes: number;
}

interface AdminUser {
  id: string;
  username: string;
  email: string;
  role: string;
  verified: boolean;
  name: string;
  uploads: number;
  created_at: string;
}

export function AccountPage({ initialMode }: { initialMode?: string }) {
  const {
    currentUser,
    locale,
    t,
    login,
    loginDemo,
    register,
    logout,
    openAuth,
    showToast,
    verifyNotice,
    verifyEmail,
    resendVerification,
    requestPasswordReset,
    resetPassword,
    updateMe,
    isAdmin,
  } = useStore();
  const tx = (en: string, ro: string) => (locale === 'en' ? en : ro);

  const initial: AccessMode = initialMode === 'register' || initialMode === 'recover' || initialMode === 'login' ? initialMode : 'login';
  const [mode, setMode] = useState<AccessMode>(initial);

  useEffect(() => {
    if (initialMode === 'register' || initialMode === 'recover' || initialMode === 'login') setMode(initialMode);
  }, [initialMode]);

  // Login form
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  // Register form
  const [username, setUsername] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  // Recovery form
  const [recoverEmail, setRecoverEmail] = useState('');
  const [recoverStep, setRecoverStep] = useState<'email' | 'reset' | 'sent'>('email');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newConfirm, setNewConfirm] = useState('');
  // Shared
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const switchMode = (next: AccessMode) => {
    setMode(next);
    setError(null);
    setInfo(null);
    if (next === 'recover') setRecoverStep('email');
  };

  const finishLogin = (displayName?: string) => {
    showToast(t('auth.welcomeBackToast', { name: displayName || 'friend' }));
    navigate('/');
  };

  const handleLogin = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    setError(null);
    setInfo(null);
    setBusy(true);
    const message = await login(identifier, password);
    setBusy(false);
    if (message) {
      setError(message);
      return;
    }
    setPassword('');
    finishLogin();
  };

  const handleDemo = async () => {
    if (busy) return;
    setError(null);
    setBusy(true);
    const ok = await loginDemo();
    setBusy(false);
    if (ok) {
      closeDemo();
      navigate('/');
      showToast(t('auth.welcomeBackToast', { name: 'Andrei' }));
    }
  };
  const closeDemo = () => {
    setIdentifier('');
    setPassword('');
  };

  const handleRegister = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    setError(null);
    setInfo(null);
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
    showToast(t('auth.welcomeNew', { name: displayName }));
    navigate('/');
  };

  const handleRecoverEmail = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    setError(null);
    setInfo(null);
    setBusy(true);
    const result = await requestPasswordReset(recoverEmail);
    setBusy(false);
    if (result.error) {
      setError(result.error);
      return;
    }
    if (result.token) {
      setResetToken(result.token);
      setRecoverStep('reset');
    } else {
      setRecoverStep('sent');
      setInfo(
        tx(
          'If that email belongs to a TRILORA account, a reset link has been created. Check your inbox.',
          'Dacă acest email aparține unui cont TRILORA, a fost creat un link de resetare. Verifică-ți căsuța de email.',
        ),
      );
    }
  };

  const handleReset = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    setError(null);
    if (newPassword !== newConfirm) {
      setError(t('auth.errorMatch'));
      return;
    }
    setBusy(true);
    const message = await resetPassword(resetToken.trim(), newPassword);
    setBusy(false);
    if (message) {
      setError(message);
      return;
    }
    setIdentifier(recoverEmail);
    setNewPassword('');
    setNewConfirm('');
    setResetToken('');
    setRecoverStep('email');
    setMode('login');
    setError(null);
    setInfo(tx('Password changed. Sign in with your new password.', 'Parola a fost schimbată. Intră în cont cu parola nouă.'));
  };

  const hero = (
    <div className="page-hero account-hero">
      <div className="page-hero-text">
        <div className="breadcrumb">
          <a href="#/">{t('nav.home')}</a>
          <span aria-hidden="true">/</span>
          <span>{t('topnav.account')}</span>
        </div>
        <h1>{currentUser ? tx('MY TRILORA ACCOUNT', 'CONTUL MEU TRILORA') : tx('SIGN UP / LOG IN', 'ÎNREGISTRARE / INTRARE')}</h1>
        <p>
          {currentUser
            ? tx('Your TRILORA account, profile settings and verification live here.', 'Aici găsești contul TRILORA, setările profilului și verificarea.')
            : tx('Create a TRILORA account or sign in. One account works on this website and in the TRILORA mobile apps.', 'Creează un cont TRILORA sau intră în cont. Un singur cont funcționează pe acest site și în aplicațiile mobile TRILORA.')}
        </p>
      </div>
      <div className="info-hero-side" aria-hidden="true">
        <span className="info-hero-icon"><Icon name="user" size={30} /></span>
        <span className="page-hero-pal"><PixelPal variant="pink" /></span>
      </div>
    </div>
  );

  if (currentUser) {
    return (
      <div className="sheet info-sheet account-sheet">
        {hero}
        <AccountDashboardView
          user={currentUser}
          isAdmin={isAdmin}
          verifyNotice={verifyNotice}
          verifyEmail={verifyEmail}
          resendVerification={resendVerification}
          updateMe={updateMe}
          logout={logout}
          t={t}
          tx={tx}
          locale={locale}
        />
      </div>
    );
  }

  return (
    <div className="sheet info-sheet account-sheet">
      {hero}

      {info && (
        <div className="account-note account-note-ok" role="status">
          <Icon name="check" size={13} /> {info}
        </div>
      )}

      <div className="account-access-grid">
        {/* Existing account login */}
        <section className={`info-card account-card ${mode === 'login' ? 'is-focus' : ''}`} id="account-login">
          <div className="account-card-head">
            <span className="info-card-icon"><Icon name="lock" size={18} /></span>
            <div>
              <h2>{tx('Existing account login', 'Intră în contul existent')}</h2>
              <p>{tx('Members sign in here with a username or email.', 'Membrii intră aici cu numele de utilizator sau emailul.')}</p>
            </div>
          </div>
          <form className="account-form" onSubmit={handleLogin}>
            <label htmlFor="account-identifier">{t('auth.identifier')}</label>
            <input
              id="account-identifier"
              type="text"
              value={identifier}
              onChange={(event) => setIdentifier(event.target.value)}
              autoComplete="username"
              placeholder="andrei"
              required
            />
            <label htmlFor="account-password">{t('auth.password')}</label>
            <input
              id="account-password"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
              placeholder="••••••••"
              required
            />
            {error && mode !== 'register' && mode !== 'recover' && (
              <p className="form-error" role="alert">{error}</p>
            )}
            <button type="submit" className="btn btn-primary btn-wide" disabled={busy}>
              <Icon name="lock" size={13} /> {busy && mode === 'login' ? tx('Signing in…', 'Se intră în cont…') : t('auth.login')}
            </button>
          </form>
          <div className="account-divider"><span>{tx('or', 'sau')}</span></div>
          <button type="button" className="btn btn-fakebook btn-wide" onClick={handleDemo} disabled={busy}>
            <Icon name="user" size={14} /> {t('auth.demo')}
          </button>
          <p className="account-small">{t('auth.demoPassword')}</p>
          <div className="account-card-links">
            <button type="button" className="link-button" onClick={() => switchMode('register')}>
              {tx('Create a new account', 'Creează un cont nou')}
            </button>
            <button type="button" className="link-button" onClick={() => switchMode('recover')}>
              {tx('Forgot your password?', 'Ai uitat parola?')}
            </button>
          </div>
        </section>

        {/* Create account */}
        <section className={`info-card account-card ${mode === 'register' ? 'is-focus' : ''}`} id="account-register">
          <div className="account-card-head">
            <span className="info-card-icon info-card-icon-pink"><Icon name="plus" size={18} /></span>
            <div>
              <h2>{tx('Create account', 'Creează cont')}</h2>
              <p>{tx('Username, email and password. You can sign in right after you register.', 'Nume de utilizator, email și parolă. Poți intra imediat după înregistrare.')}</p>
            </div>
          </div>
          <form className="account-form" onSubmit={handleRegister}>
            <div className="form-row-2">
              <div>
                <label htmlFor="register-username">{t('auth.username')}</label>
                <input
                  id="register-username"
                  type="text"
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  autoComplete="username"
                  placeholder="ion_pop"
                  pattern="[A-Za-z0-9_]{3,20}"
                  title={tx('3–20 letters, numbers or underscores', '3–20 litere, cifre sau liniuțe')}
                  required
                  maxLength={20}
                />
              </div>
              <div>
                <label htmlFor="register-name">{t('auth.displayName')}</label>
                <input
                  id="register-name"
                  type="text"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  autoComplete="name"
                  placeholder="Ion Pop"
                  required
                  maxLength={40}
                />
              </div>
            </div>
            <label htmlFor="register-email">{t('auth.email')}</label>
            <input
              id="register-email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="email"
              placeholder="ion@example.ro"
              required
            />
            <div className="form-row-2">
              <div>
                <label htmlFor="register-password">{t('auth.password')}</label>
                <input
                  id="register-password"
                  type="password"
                  value={regPassword}
                  onChange={(event) => setRegPassword(event.target.value)}
                  autoComplete="new-password"
                  minLength={6}
                  required
                />
              </div>
              <div>
                <label htmlFor="register-confirm">{t('auth.confirm')}</label>
                <input
                  id="register-confirm"
                  type="password"
                  value={confirm}
                  onChange={(event) => setConfirm(event.target.value)}
                  autoComplete="new-password"
                  minLength={6}
                  required
                />
              </div>
            </div>
            {error && mode === 'register' && <p className="form-error" role="alert">{error}</p>}
            <button type="submit" className="btn btn-pink btn-wide" disabled={busy}>
              <Icon name="plus" size={13} /> {busy && mode === 'register' ? tx('Creating account…', 'Se creează contul…') : t('auth.register')}
            </button>
            <p className="account-small">
              {tx('By creating an account you accept the ', 'Prin crearea unui cont accepți ')}
              <a href="#/rules">{tx('community rules', 'regulile comunității')}</a>.
            </p>
          </form>
        </section>
      </div>

      {/* Password recovery */}
      <section className={`info-card account-recover ${mode === 'recover' ? 'is-focus' : ''}`} id="account-recover">
        <div className="account-card-head">
          <span className="info-card-icon"><Icon name="mail" size={18} /></span>
          <div>
            <h2>{tx('Password recovery and account help', 'Recuperarea parolei și ajutor pentru cont')}</h2>
            <p>{tx('Forgot your password? Enter the email you used to register. The reset link is valid for one hour.', 'Ai uitat parola? Introdu emailul cu care te-ai înregistrat. Linkul de resetare este valabil o oră.')}</p>
          </div>
          {mode !== 'recover' && (
            <button type="button" className="btn btn-small btn-ghost account-recover-toggle" onClick={() => switchMode('recover')}>
              {tx('Recover account', 'Recuperează contul')}
            </button>
          )}
        </div>

        {mode === 'recover' && (
          <div className="account-recover-body">
            {error && mode === 'recover' && <p className="form-error" role="alert">{error}</p>}
            {recoverStep !== 'reset' && (
              <form className="account-form account-recover-form" onSubmit={handleRecoverEmail}>
                <label htmlFor="recover-email">{t('auth.email')}</label>
                <input
                  id="recover-email"
                  type="email"
                  value={recoverEmail}
                  onChange={(event) => setRecoverEmail(event.target.value)}
                  autoComplete="email"
                  placeholder="you@example.ro"
                  required
                />
                <button type="submit" className="btn btn-primary" disabled={busy}>
                  <Icon name="mail" size={13} /> {busy ? tx('Checking…', 'Se verifică…') : tx('Create reset link', 'Creează linkul de resetare')}
                </button>
                <button type="button" className="btn btn-ghost" onClick={() => switchMode('login')}>
                  {tx('Back to sign in', 'Înapoi la intrare')}
                </button>
              </form>
            )}
            {recoverStep === 'sent' && (
              <p className="account-note" role="status">
                {tx('If that email belongs to an account, a reset link has been created. Check your inbox (or ask the server administrator if email delivery is not configured).', 'Dacă emailul aparține unui cont, a fost creat un link de resetare. Verifică-ți căsuța de email (sau întreabă administratorul serverului dacă livrarea emailurilor nu este configurată).')}
              </p>
            )}
            {recoverStep === 'reset' && (
              <form className="account-form account-recover-form" onSubmit={handleReset}>
                <div className="account-inline-note">
                  <Icon name="info" size={13} />
                  <span>
                    {tx('This server has no mail provider connected, so the one-hour reset token is shown here. With mail delivery enabled it is sent to your email instead.', 'Acest server nu are un furnizor de email conectat, așa că tokenul de resetare valabil o oră este afișat aici. Cu livrare de email activată, el ajunge în schimb pe email.')}
                  </span>
                </div>
                <label htmlFor="reset-token">{tx('Reset token', 'Token de resetare')}</label>
                <input id="reset-token" type="text" value={resetToken} onChange={(event) => setResetToken(event.target.value)} required className="account-token-input" />
                <div className="form-row-2">
                  <div>
                    <label htmlFor="reset-password">{tx('New password', 'Parola nouă')}</label>
                    <input id="reset-password" type="password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} autoComplete="new-password" minLength={6} required />
                  </div>
                  <div>
                    <label htmlFor="reset-confirm">{t('auth.confirm')}</label>
                    <input id="reset-confirm" type="password" value={newConfirm} onChange={(event) => setNewConfirm(event.target.value)} autoComplete="new-password" minLength={6} required />
                  </div>
                </div>
                <button type="submit" className="btn btn-primary" disabled={busy}>
                  <Icon name="check" size={13} /> {busy ? tx('Saving…', 'Se salvează…') : tx('Set new password', 'Setează parola nouă')}
                </button>
              </form>
            )}
          </div>
        )}
      </section>

      <div className="account-security-strip">
        <span><Icon name="lock" size={13} /> {tx('Passwords are hashed with scrypt. Sessions use private tokens and expire after 30 days.', 'Parolele sunt protejate cu scrypt. Sesiunile folosesc tokenuri private și expiră după 30 de zile.')}</span>
        <button
          type="button"
          className="link-button"
          onClick={() => {
            openAuth('register');
          }}
        >
          {tx('Prefer the classic dialog? Open it', 'Preferi dialogul clasic? Deschide-l')}
        </button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Signed-in account dashboard
// ---------------------------------------------------------------------------
function AccountDashboardView({
  user,
  isAdmin,
  verifyNotice,
  verifyEmail,
  resendVerification,
  updateMe,
  logout,
  t,
  tx,
  locale,
}: {
  user: NonNullable<ReturnType<typeof useStore>['currentUser']>;
  isAdmin: boolean;
  verifyNotice: string | null;
  verifyEmail: (token: string) => Promise<string | null>;
  resendVerification: () => Promise<{ token?: string; error?: string }>;
  updateMe: (input: { name?: string; location?: string; bio?: { en: string; ro: string }; color?: string }) => Promise<boolean>;
  logout: () => void;
  t: (key: Parameters<ReturnType<typeof useStore>['t']>[0], vars?: Record<string, string | number>) => string;
  tx: (en: string, ro: string) => string;
  locale: string;
}) {
  const [verifyToken, setVerifyToken] = useState(verifyNotice ?? '');
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [verifyOk, setVerifyOk] = useState(false);
  const [verifyBusy, setVerifyBusy] = useState(false);
  const [name, setName] = useState(user.name);
  const [location, setLocation] = useState(user.location);
  const [bioEn, setBioEn] = useState(user.bio.en);
  const [bioRo, setBioRo] = useState(user.bio.ro);
  const [color, setColor] = useState(user.color || AVATAR_COLORS[0]);
  const [profileBusy, setProfileBusy] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);

  useEffect(() => {
    if (verifyNotice) setVerifyToken(verifyNotice);
  }, [verifyNotice]);

  useEffect(() => {
    setName(user.name);
    setLocation(user.location);
    setBioEn(user.bio.en);
    setBioRo(user.bio.ro);
    setColor(user.color || AVATAR_COLORS[0]);
  }, [user.id, user.name, user.location, user.bio.en, user.bio.ro, user.color]);

  const verified = Boolean(user.verified);

  const handleResend = async () => {
    setVerifyError(null);
    setVerifyOk(false);
    const result = await resendVerification();
    if (result.error) {
      setVerifyError(result.error);
      return;
    }
    if (result.token) setVerifyToken(result.token);
  };

  const handleVerify = async (event: FormEvent) => {
    event.preventDefault();
    setVerifyError(null);
    setVerifyOk(false);
    setVerifyBusy(true);
    const message = await verifyEmail(verifyToken.trim());
    setVerifyBusy(false);
    if (message) {
      setVerifyError(message);
      return;
    }
    setVerifyOk(true);
    setVerifyToken('');
  };

  const handleProfile = async (event: FormEvent) => {
    event.preventDefault();
    setProfileError(null);
    if (!name.trim()) {
      setProfileError(tx('Display name cannot be empty.', 'Numele afișat nu poate fi gol.'));
      return;
    }
    setProfileBusy(true);
    const ok = await updateMe({ name: name.trim(), location: location.trim(), bio: { en: bioEn.trim(), ro: bioRo.trim() }, color });
    setProfileBusy(false);
    if (!ok) setProfileError(tx('Could not save the profile. Try again.', 'Profilul nu a putut fi salvat. Încearcă din nou.'));
  };

  return (
    <>
      <div className="account-dashboard">
        <aside className="account-id-card">
          <div className="account-id-top">
            <Avatar user={{ ...user, color }} size={74} />
            <div>
              <strong>{name || user.name}</strong>
              <span>@{user.username}</span>
              <span className="account-badges">
                {user.vip && <span className="vip-badge">VIP</span>}
                <span className={`status-pill ${verified ? 'status-ok' : 'status-warn'}`}>
                  <Icon name={verified ? 'check' : 'info'} size={11} /> {verified ? tx('Verified', 'Verificat') : tx('Not verified', 'Neverificat')}
                </span>
                {isAdmin && <span className="status-pill status-admin">ADMIN</span>}
              </span>
            </div>
          </div>
          <dl className="account-meta">
            <div><dt>{tx('Email', 'Email')}</dt><dd>{user.email || '—'}</dd></div>
            <div><dt>{tx('Member since', 'Membru din')}</dt><dd>{user.joined}</dd></div>
            <div><dt>{tx('Location', 'Localitate')}</dt><dd>{user.location || '—'}</dd></div>
            <div><dt>{tx('Session', 'Sesiune')}</dt><dd>{tx('30 days, stored on this device', '30 de zile, salvată pe acest dispozitiv')}</dd></div>
          </dl>
          <div className="account-id-actions">
            <a className="btn btn-small btn-primary" href={`#/profile/${user.username}`}><Icon name="user" size={12} /> {t('nav.profile')}</a>
            <a className="btn btn-small btn-ghost" href="#/upload"><Icon name="upload" size={12} /> {t('nav.upload')}</a>
            <button type="button" className="btn btn-small btn-ghost" onClick={logout}><Icon name="logout" size={12} /> {t('nav.logout')}</button>
          </div>
        </aside>

        <div className="account-main-col">
          {!verified && (
            <section className="info-card verify-box" id="verify">
              <div className="info-card-head">
                <span className="info-card-icon"><Icon name="mail" size={18} /></span>
                <div>
                  <h2>{tx('Verify your email', 'Verifică-ți emailul')}</h2>
                  <p>{tx('Your account works, but verification is needed for full account recovery. Enter the token from your verification message.', 'Contul funcționează, dar verificarea este necesară pentru recuperarea completă a contului. Introdu tokenul din mesajul de verificare.')}</p>
                </div>
              </div>
              {verifyOk && <p className="account-note account-note-ok" role="status"><Icon name="check" size={13} /> {tx('Email verified. Thank you!', 'Email verificat. Mulțumim!')}</p>}
              <form className="account-form verify-form" onSubmit={handleVerify}>
                <label htmlFor="verify-token">{tx('Verification token', 'Token de verificare')}</label>
                <div className="verify-row">
                  <input
                    id="verify-token"
                    type="text"
                    value={verifyToken}
                    onChange={(event) => setVerifyToken(event.target.value)}
                    placeholder={tx('Paste the verification token', 'Lipește tokenul de verificare')}
                    className="account-token-input"
                    required
                  />
                  <button type="submit" className="btn btn-primary" disabled={verifyBusy}>
                    <Icon name="check" size={13} /> {verifyBusy ? tx('Checking…', 'Se verifică…') : tx('Verify now', 'Verifică acum')}
                  </button>
                </div>
                {verifyError && <p className="form-error" role="alert">{verifyError}</p>}
              </form>
              <div className="verify-help">
                <p>
                  {verifyToken
                    ? tx('This demo server has no mail provider. The token above was created for this account; press “Verify now”.', 'Acest server demo nu are furnizor de email. Tokenul de mai sus a fost creat pentru acest cont; apasă „Verifică acum”.')
                    : tx('No token on this page? Generate a new one. With mail delivery connected it would arrive by email.', 'Nu ai token pe această pagină? Generează unul nou. Cu livrare de email conectată, ar ajunge pe email.')}
                </p>
                <button type="button" className="btn btn-small btn-ghost" onClick={handleResend}>
                  <Icon name="mail" size={12} /> {tx('Generate / resend verification token', 'Generează / retrimite tokenul de verificare')}
                </button>
              </div>
            </section>
          )}

          <section className="info-card account-profile-card">
            <div className="info-card-head">
              <span className="info-card-icon"><Icon name="edit" size={18} /></span>
              <div>
                <h2>{tx('Profile settings', 'Setările profilului')}</h2>
                <p>{tx('Changes are saved to the TRILORA server and appear on every device.', 'Modificările se salvează pe serverul TRILORA și apar pe toate dispozitivele.')}</p>
              </div>
            </div>
            <form className="account-form" onSubmit={handleProfile}>
              <div className="form-row-2">
                <div>
                  <label htmlFor="profile-name">{t('auth.displayName')}</label>
                  <input id="profile-name" type="text" value={name} onChange={(event) => setName(event.target.value)} maxLength={60} required />
                </div>
                <div>
                  <label htmlFor="profile-location">{tx('Location', 'Localitate')}</label>
                  <input id="profile-location" type="text" value={location} onChange={(event) => setLocation(event.target.value)} maxLength={60} />
                </div>
              </div>
              <div className="form-row-2">
                <div>
                  <label htmlFor="profile-bio-en">{tx('Bio (English)', 'Descriere (engleză)')}</label>
                  <textarea id="profile-bio-en" rows={3} value={bioEn} onChange={(event) => setBioEn(event.target.value)} maxLength={300} />
                </div>
                <div>
                  <label htmlFor="profile-bio-ro">{tx('Bio (Romanian)', 'Descriere (română)')}</label>
                  <textarea id="profile-bio-ro" rows={3} value={bioRo} onChange={(event) => setBioRo(event.target.value)} maxLength={300} />
                </div>
              </div>
              <div>
                <label>{tx('Profile colour', 'Culoarea profilului')}</label>
                <div className="color-row">
                  {AVATAR_COLORS.map((option) => (
                    <button
                      key={option}
                      type="button"
                      className={`color-swatch ${color === option ? 'active' : ''}`}
                      style={{ background: option }}
                      onClick={() => setColor(option)}
                      aria-label={option}
                      aria-pressed={color === option}
                    />
                  ))}
                  <input type="color" value={color} onChange={(event) => setColor(event.target.value)} aria-label={tx('Custom colour', 'Culoare personalizată')} />
                </div>
              </div>
              {profileError && <p className="form-error" role="alert">{profileError}</p>}
              <div className="account-form-actions">
                <button type="submit" className="btn btn-primary" disabled={profileBusy}>
                  <Icon name="check" size={13} /> {profileBusy ? tx('Saving…', 'Se salvează…') : tx('Save profile', 'Salvează profilul')}
                </button>
                <a className="btn btn-ghost" href={`#/profile/${user.username}`}>{tx('View public profile', 'Vezi profilul public')}</a>
              </div>
            </form>
          </section>

          {isAdmin && <AdminPanel tx={tx} />}

          <section className="info-card account-links-card">
            <div className="info-card-head">
              <span className="info-card-icon"><Icon name="list" size={18} /></span>
              <h2>{tx('Help and downloads', 'Ajutor și descărcări')}</h2>
            </div>
            <div className="account-quick-links">
              <a href="#/faq"><Icon name="info" size={13} /> {tx('FAQ: accounts, uploads, apps and recovery', 'Întrebări frecvente: conturi, încărcări, aplicații și recuperare')}</a>
              <a href="#/downloads"><Icon name="upload" size={13} /> {tx('Download TRILORA for Android and iOS', 'Descarcă TRILORA pentru Android și iOS')}</a>
              <a href="#/rules"><Icon name="lock" size={13} /> {tx('Community rules and privacy', 'Regulile comunității și confidențialitate')}</a>
              <a href="#/messages"><Icon name="message" size={13} /> {tx('Open private messages', 'Deschide mesajele private')}</a>
            </div>
            <p className="account-small account-locale-note">{locale === 'en' ? 'Current interface: English. Switch language from EN / RO in the top bar.' : 'Interfața curentă: română. Schimbă limba din EN / RO în bara de sus.'}</p>
          </section>
        </div>
      </div>
    </>
  );
}

function AdminPanel({ tx }: { tx: (en: string, ro: string) => string }) {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = async () => {
    try {
      const [statsPayload, usersPayload] = await Promise.all([
        apiRequest<{ ok: true; stats: AdminStats }>('/admin/stats'),
        apiRequest<{ ok: true; users: AdminUser[] }>('/admin/users'),
      ]);
      setStats(statsPayload.stats);
      setUsers(usersPayload.users);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'admin.error');
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const setVerified = async (account: AdminUser, verified: boolean) => {
    setBusyId(account.id);
    try {
      await apiRequest(`/admin/users/${encodeURIComponent(account.id)}`, { method: 'PATCH', body: { verified } });
      setUsers((prev) => prev.map((item) => (item.id === account.id ? { ...item, verified } : item)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'admin.error');
    } finally {
      setBusyId(null);
    }
  };

  const tiles: { label: string; value: number | string }[] = stats
    ? [
        { label: tx('Members', 'Membri'), value: stats.users },
        { label: tx('Verified', 'Verificați'), value: stats.verifiedUsers },
        { label: tx('Media items', 'Conținut media'), value: stats.media },
        { label: tx('Posts', 'Postări'), value: stats.posts },
        { label: tx('Comments', 'Comentarii'), value: stats.comments },
        { label: tx('Messages', 'Mesaje'), value: stats.messages },
        { label: tx('Active sessions', 'Sesiuni active'), value: stats.sessions },
        { label: tx('Upload files', 'Fișiere încărcate'), value: stats.uploadFiles },
      ]
    : [];

  return (
    <section className="info-card admin-panel">
      <div className="info-card-head">
        <span className="info-card-icon info-card-icon-dark"><Icon name="lock" size={18} /></span>
        <div>
          <h2>{tx('Administration', 'Administrare')}</h2>
          <p>{tx('Server statistics and account moderation. Only administrators can open this panel.', 'Statistici ale serverului și moderarea conturilor. Doar administratorii pot deschide acest panou.')}</p>
        </div>
        <button type="button" className="btn btn-small btn-ghost account-recover-toggle" onClick={() => void load()}>
          <Icon name="list" size={12} /> {tx('Refresh', 'Reîncarcă')}
        </button>
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
      {!stats && !error && <p className="account-small">{tx('Loading server statistics…', 'Se încarcă statisticile serverului…')}</p>}
      {stats && (
        <>
          <div className="admin-stats">
            {tiles.map((tile) => (
              <div className="admin-stat" key={tile.label}>
                <strong>{tile.value}</strong>
                <span>{tile.label}</span>
              </div>
            ))}
          </div>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>{tx('Member', 'Membru')}</th>
                  <th>{tx('Email', 'Email')}</th>
                  <th>{tx('Role', 'Rol')}</th>
                  <th>{tx('Verified', 'Verificat')}</th>
                  <th>{tx('Uploads', 'Încărcări')}</th>
                  <th>{tx('Action', 'Acțiune')}</th>
                </tr>
              </thead>
              <tbody>
                {users.map((account) => (
                  <tr key={account.id}>
                    <td><strong>{account.name}</strong><br /><span>@{account.username}</span></td>
                    <td>{account.email}</td>
                    <td><span className={`status-pill ${account.role === 'admin' ? 'status-admin' : ''}`}>{account.role.toUpperCase()}</span></td>
                    <td>{account.verified ? tx('Yes', 'Da') : tx('No', 'Nu')}</td>
                    <td>{account.uploads}</td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-small btn-ghost"
                        disabled={busyId === account.id}
                        onClick={() => void setVerified(account, !account.verified)}
                      >
                        {account.verified ? tx('Unverify', 'Scoate verificarea') : tx('Verify', 'Verifică')}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
