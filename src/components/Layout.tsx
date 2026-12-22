import { useState, type FormEvent, type MouseEvent } from 'react';
import { formatClock, timeAgo } from '../i18n';
import { navigate } from '../router';
import { useStore } from '../store';
import { Icon, type IconName } from './Icons';
import { Avatar, Logo, VipBadge } from './ui';

const NAV_ITEMS: { key: 'home' | 'video' | 'music' | 'images' | 'groups' | 'upload'; href: string; match: string }[] = [
  { key: 'home', href: '#/', match: '/' },
  { key: 'video', href: '#/video', match: '/video' },
  { key: 'music', href: '#/music', match: '/music' },
  { key: 'images', href: '#/images', match: '/images' },
  { key: 'groups', href: '#/groups', match: '/groups' },
  { key: 'upload', href: '#/upload', match: '/upload' },
];

const PRIMARY_NAV: { key: 'home' | 'faq' | 'downloads' | 'rules' | 'account'; href: string; match: string }[] = [
  { key: 'home', href: '#/', match: '/' },
  { key: 'faq', href: '#/faq', match: '/faq' },
  { key: 'downloads', href: '#/downloads', match: '/downloads' },
  { key: 'rules', href: '#/rules', match: '/rules' },
  { key: 'account', href: '#/account', match: '/account' },
];

const notifIcons: Record<string, IconName> = {
  heart: 'heart',
  user: 'user',
  comment: 'comment',
  upload: 'upload',
  message: 'message',
};

function closeDetails(event: MouseEvent<HTMLElement> | { currentTarget: EventTarget & HTMLElement }) {
  const details = (event.currentTarget as HTMLElement).closest('details');
  if (details) details.removeAttribute('open');
}

export function Header({ pathname }: { pathname: string }) {
  const {
    state,
    currentUser,
    t,
    locale,
    setLocale,
    theme,
    toggleTheme,
    player,
    toggleQuicklist,
    unreadNotifications,
    unreadMessages,
    markNotificationsRead,
    markNotificationRead,
    logout,
    openAuth,
    serverOnline,
  } = useStore();
  const [query, setQuery] = useState('');
  const [scope, setScope] = useState('all');

  const submitSearch = (event: FormEvent) => {
    event.preventDefault();
    const clean = query.trim();
    if (!clean) return;
    const params = new URLSearchParams({ q: clean });
    if (scope !== 'all') params.set('type', scope);
    navigate(`/search?${params.toString()}`);
    setQuery('');
  };

  const isActive = (match: string): boolean => {
    if (match === '/') return pathname === '/';
    return pathname === match || pathname.startsWith(`${match}/`);
  };

  return (
    <>
      <div className="top-strip">
        <div className="top-strip-inner">
          <nav className="primary-nav" aria-label={t('topnav.mainLabel')}>
            {PRIMARY_NAV.map((item) => (
              <a
                key={item.key}
                href={item.href}
                className={`primary-tab primary-tab-${item.key} ${isActive(item.match) ? 'active' : ''}`}
                aria-current={isActive(item.match) ? 'page' : undefined}
              >
                {t(`topnav.${item.key}`)}
              </a>
            ))}
          </nav>
          <div className="top-actions">
            <span className="lang-switch" role="group" aria-label={t('top.language')}>
              <button
                type="button"
                className={locale === 'en' ? 'active' : ''}
                onClick={() => setLocale('en')}
                aria-pressed={locale === 'en'}
              >
                EN
              </button>
              <span aria-hidden="true">/</span>
              <button
                type="button"
                className={locale === 'ro' ? 'active' : ''}
                onClick={() => setLocale('ro')}
                aria-pressed={locale === 'ro'}
              >
                RO
              </button>
            </span>
            <button
              type="button"
              className="theme-switch"
              onClick={toggleTheme}
              title={theme === 'light' ? t('top.theme.toDark') : t('top.theme.toLight')}
              aria-label={theme === 'light' ? t('top.theme.toDark') : t('top.theme.toLight')}
            >
              <Icon name={theme === 'light' ? 'moon' : 'sun'} size={12} />
              <span>{theme === 'light' ? t('top.theme.darkShort') : t('top.theme.lightShort')}</span>
            </button>
          </div>
        </div>
      </div>

      {!serverOnline && (
        <div className="server-banner server-banner-offline" role="alert">
          <Icon name="info" size={14} />
          <span>{t('footer.serverOffline')}</span>
        </div>
      )}
      {currentUser && currentUser.verified === false && (
        <div className="server-banner server-banner-verify" role="status">
          <Icon name="mail" size={14} />
          <span>{t('account.verifiedBanner')}</span>
          <a href="#/account">{t('account.verifyLink')}</a>
        </div>
      )}

      <header className="site-header">
        <div className="header-inner">
          <div className="header-brand">
            <Logo />
            <button
              type="button"
              className={`quicklist-toggle ${player.playing ? 'playing' : ''}`}
              onClick={toggleQuicklist}
              title={t('nav.quicklist')}
              aria-label={t('nav.quicklist')}
              disabled={!player.queue.length}
            >
              <Icon name="list" size={15} />
              {player.queue.length > 0 && <span className="quicklist-count">{player.queue.length}</span>}
            </button>
          </div>

          <form className="header-search" onSubmit={submitSearch} role="search">
            <select
              value={scope}
              onChange={(event) => setScope(event.target.value)}
              aria-label={t('search.placeholder')}
            >
              <option value="all">{t('search.all')}</option>
              <option value="video">{t('search.video')}</option>
              <option value="music">{t('search.music')}</option>
              <option value="images">{t('search.images')}</option>
              <option value="people">{t('search.people')}</option>
              <option value="groups">{t('search.groups')}</option>
            </select>
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t('search.placeholder')}
              aria-label={t('search.placeholder')}
            />
            <button type="submit" aria-label={t('search.button')} title={t('search.button')}>
              <Icon name="search" size={15} />
            </button>
          </form>

          <nav className="main-nav" aria-label={t('footer.sections')}>
            {NAV_ITEMS.map((item) => (
              <a
                key={item.key}
                href={item.href}
                className={`nav-tab nav-tab-${item.key} ${isActive(item.match) ? 'active' : ''}`}
                aria-current={isActive(item.match) ? 'page' : undefined}
              >
                {t(`nav.${item.key}`)}
              </a>
            ))}
          </nav>

          <div className="header-auth">
            {currentUser ? (
              <>
                <details className="notif-menu">
                  <summary
                    className="header-icon-btn"
                    title={t('notif.title')}
                    aria-label={t('notif.unread', { n: unreadNotifications })}
                  >
                    <Icon name="bell" size={16} />
                    {unreadNotifications > 0 && <span className="badge-dot">{unreadNotifications}</span>}
                  </summary>
                  <div className="dropdown notif-dropdown">
                    <div className="dropdown-head">
                      <strong>{t('notif.title')}</strong>
                      {unreadNotifications > 0 && (
                        <button type="button" className="link-button" onClick={markNotificationsRead}>
                          {t('notif.markAll')}
                        </button>
                      )}
                    </div>
                    <div className="notif-list">
                      {state.notifications.length === 0 && <p className="notif-empty">{t('notif.empty')}</p>}
                      {state.notifications.slice(0, 8).map((notification) => (
                        <a
                          key={notification.id}
                          href={`#${notification.href}`}
                          className={`notif-item ${notification.read ? '' : 'unread'}`}
                          onClick={(event) => {
                            markNotificationRead(notification.id);
                            closeDetails(event);
                          }}
                        >
                          <span className={`notif-icon notif-icon-${notification.icon}`}>
                            <Icon name={notifIcons[notification.icon] ?? 'bell'} size={13} />
                          </span>
                          <span className="notif-text">
                            {notification.text[locale]}
                            <small>{timeAgo(notification.createdAt, locale)}</small>
                          </span>
                        </a>
                      ))}
                    </div>
                  </div>
                </details>

                <a className="header-icon-btn header-msg-link" href="#/messages" title={t('nav.messages')}>
                  <Icon name="message" size={16} />
                  <span className="header-msg-label">{t('nav.messages')}</span>
                  {unreadMessages > 0 && <span className="badge-dot">{unreadMessages}</span>}
                </a>

                <details className="user-menu">
                  <summary className="user-summary">
                    <Avatar user={currentUser} size={26} />
                    <span className="user-summary-name">{currentUser.name.split(' ')[0]}</span>
                    <Icon name="chevronDown" size={11} />
                  </summary>
                  <div className="dropdown user-dropdown">
                    <div className="user-dropdown-head">
                      <Avatar user={currentUser} size={38} />
                      <div>
                        <strong>{currentUser.name}</strong>
                        <span>
                          @{currentUser.username} {currentUser.vip && <VipBadge />}
                        </span>
                      </div>
                    </div>
                    <a href={`#/profile/${currentUser.username}`} onClick={closeDetails}>
                      <Icon name="user" size={13} /> {t('nav.profile')}
                    </a>
                    <a href="#/upload" onClick={closeDetails}>
                      <Icon name="upload" size={13} /> {t('nav.upload')}
                    </a>
                    <a href="#/messages" onClick={closeDetails}>
                      <Icon name="message" size={13} /> {t('nav.messages')}
                    </a>
                    <button
                      type="button"
                      onClick={(event) => {
                        logout();
                        closeDetails(event);
                      }}
                    >
                      <Icon name="logout" size={13} /> {t('nav.logout')}
                    </button>
                  </div>
                </details>
              </>
            ) : (
              <button type="button" className="btn-login" onClick={() => openAuth('login')}>
                <Icon name="lock" size={13} />
                <span>{t('auth.loginRegister')}</span>
              </button>
            )}
          </div>
        </div>
      </header>
    </>
  );
}

export function Quicklist() {
  const { state, player, L, t, togglePlay, playNext, playPrev, seek, clearQueue, toggleQuicklist } = useStore();
  if (!player.queue.length) return null;
  const current = state.media.find((item) => item.id === player.queue[player.index]);
  if (!current) return null;
  const author = state.users.find((user) => user.id === current.userId);
  const title = L(current.title);
  const progressPercent = current.duration > 0 ? Math.min(100, (player.progress / current.duration) * 100) : 0;

  if (player.minimized) {
    return (
      <div className="quicklist quicklist-minimized" role="region" aria-label={t('quicklist.title')}>
        <div className="quicklist-inner">
          <button type="button" className="ql-mini-main" onClick={togglePlay} aria-label={player.playing ? t('media.pause') : t('media.play')}>
            <span className="ql-play ql-play-small">
              <Icon name={player.playing ? 'pause' : 'play'} size={10} />
            </span>
          </button>
          <span className="ql-mini-title">
            {t('quicklist.nowPlaying')}: <strong>{title}</strong>
            {author ? ` — ${author.name}` : ''}
            <span className="ql-mini-bar">
              <span style={{ width: `${progressPercent}%` }} />
            </span>
          </span>
          <span className="ql-mini-count">{t('quicklist.count', { n: player.queue.length })}</span>
          <button type="button" className="ql-btn" onClick={toggleQuicklist} title={t('quicklist.expand')} aria-label={t('quicklist.expand')}>
            <Icon name="maximize" size={13} />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="quicklist" role="region" aria-label={t('quicklist.title')}>
      <div className="quicklist-inner">
        <div className="ql-controls">
          <button type="button" className="ql-btn" onClick={playPrev} title={t('quicklist.prev')} aria-label={t('quicklist.prev')}>
            <Icon name="skipBack" size={14} />
          </button>
          <button
            type="button"
            className="ql-play"
            onClick={togglePlay}
            title={player.playing ? t('media.pause') : t('media.play')}
            aria-label={player.playing ? t('media.pause') : t('media.play')}
          >
            <Icon name={player.playing ? 'pause' : 'play'} size={13} />
          </button>
          <button type="button" className="ql-btn" onClick={playNext} title={t('quicklist.next')} aria-label={t('quicklist.next')}>
            <Icon name="skipForward" size={14} />
          </button>
        </div>

        <div className="ql-current">
          <div className="ql-line">
            <span className="ql-kicker">{player.playing ? t('quicklist.nowPlaying') : t('quicklist.paused')}:</span>{' '}
            <strong className="ql-title">{title}</strong>
            {author && <span className="ql-author"> — {author.name}</span>}
            <span className="ql-time">
              {formatClock(player.progress)} / {formatClock(current.duration)}
            </span>
          </div>
          <input
            className="ql-range"
            type="range"
            min={0}
            max={Math.max(1, current.duration)}
            step={1}
            value={Math.round(player.progress)}
            onChange={(event) => seek(Number(event.target.value))}
            aria-label={t('quicklist.nowPlaying')}
            style={{ ['--fill' as string]: `${progressPercent}%` }}
          />
        </div>

        <div className="ql-actions">
          <span className="ql-count">{t('quicklist.count', { n: player.queue.length })}</span>
          <button
            type="button"
            className="ql-btn"
            onClick={clearQueue}
            title={t('quicklist.clear')}
            aria-label={t('quicklist.clear')}
          >
            <Icon name="trash" size={13} />
          </button>
          <button
            type="button"
            className="ql-btn"
            onClick={toggleQuicklist}
            title={t('quicklist.minimize')}
            aria-label={t('quicklist.minimize')}
          >
            <Icon name="minimize" size={13} />
          </button>
        </div>
      </div>
    </div>
  );
}

export function Footer() {
  const { t, locale, setLocale, theme, toggleTheme, resetDemo, player } = useStore();
  const currentYear = new Date().getFullYear();

  return (
    <footer className={`site-footer ${player.queue.length ? 'has-quicklist' : ''}`}>
      <div className="footer-inner">
        <div className="footer-grid">
          <div className="footer-about">
            <Logo compact />
            <h3>{t('footer.aboutTitle')}</h3>
            <p>{t('footer.aboutText')}</p>
            <p className="footer-credits">
              <a href="/HISTORICAL_RESEARCH.md" target="_blank" rel="noreferrer">
                {t('footer.research')}
              </a>
              <span aria-hidden="true">·</span>
              <a href="/images/CREDITS.md" target="_blank" rel="noreferrer">
                {t('footer.credits')}
              </a>
            </p>
          </div>

          <div className="footer-col">
            <h3>{t('footer.sections')}</h3>
            <a href="#/video"><Icon name="video" size={12} /> {t('nav.video')}</a>
            <a href="#/music"><Icon name="music" size={12} /> {t('nav.music')}</a>
            <a href="#/images"><Icon name="image" size={12} /> {t('nav.images')}</a>
            <a href="#/groups"><Icon name="users" size={12} /> {t('nav.groups')}</a>
            <a href="#/members"><Icon name="user" size={12} /> {t('nav.members')}</a>
            <a href="#/upload"><Icon name="upload" size={12} /> {t('nav.upload')}</a>
          </div>

          <div className="footer-col">
            <h3>{t('footer.community')}</h3>
            <a href="#/"><Icon name="message" size={12} /> {t('sidebar.community')}</a>
            <a href="#/?tab=friends"><Icon name="users" size={12} /> {t('footer.friendsActivity')}</a>
            <a href="#/members"><Icon name="star" size={12} /> {t('sidebar.topUsers')}</a>
            <a href="#/groups"><Icon name="home" size={12} /> {t('groups.title')}</a>
            <a href="#/messages"><Icon name="mail" size={12} /> {t('messages.title')}</a>
            <a href="#/search"><Icon name="search" size={12} /> {t('footer.search')}</a>
          </div>

          <div className="footer-col footer-classic">
            <h3>{t('footer.classicEra')}</h3>
            <p>{t('footer.classicText')}</p>
            <div className="era-tags" aria-hidden="true">
              <span>2007</span>
              <span>2008</span>
              <span className="hot">2009</span>
              <span>2010</span>
              <span className="hot">2011</span>
              <span className="hot">2012</span>
              <span>2013</span>
              <span>2014</span>
              <span>2015</span>
            </div>
            <div className="footer-controls">
              <span className="footer-control-label">{t('footer.language')}:</span>
              <span className="lang-switch" role="group" aria-label={t('footer.language')}>
                <button type="button" className={locale === 'en' ? 'active' : ''} onClick={() => setLocale('en')}>
                  EN
                </button>
                <span>/</span>
                <button type="button" className={locale === 'ro' ? 'active' : ''} onClick={() => setLocale('ro')}>
                  RO
                </button>
              </span>
              <button type="button" className="footer-theme-btn" onClick={toggleTheme}>
                <Icon name={theme === 'light' ? 'moon' : 'sun'} size={12} />
                {theme === 'light' ? t('top.theme.darkShort') : t('top.theme.lightShort')}
              </button>
            </div>
            <button type="button" className="footer-reset" onClick={resetDemo}>
              {t('footer.reset')}
            </button>
          </div>
        </div>

        <div className="footer-bottom">
          <span>© {currentYear} TRILORA. {t('footer.rights').replace(/^© \d{4} TRILORA\.\s*/, '')}</span>
          <span>{t('footer.demoNote')}</span>
        </div>
      </div>
    </footer>
  );
}
