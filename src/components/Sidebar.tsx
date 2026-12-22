import { useState, type FormEvent } from 'react';
import { formatCount } from '../i18n';
import { useStore } from '../store';
import { Icon } from './Icons';
import { PostItem } from './Media';
import { Avatar, VipBadge } from './ui';

const POSTS_PER_PAGE = 3;

export function CommunitySidebar({ className = '' }: { className?: string }) {
  const { state, currentUser, t, L, addPost, openAuth } = useStore();
  const [draft, setDraft] = useState('');
  const [page, setPage] = useState(0);

  const posts = [...state.posts].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );
  const pageCount = Math.max(1, Math.ceil(posts.length / POSTS_PER_PAGE));
  const safePage = Math.min(page, pageCount - 1);
  const visiblePosts = posts.slice(safePage * POSTS_PER_PAGE, safePage * POSTS_PER_PAGE + POSTS_PER_PAGE);

  const topUsers = [...state.users]
    .sort((a, b) => b.followers.length - a.followers.length || a.name.localeCompare(b.name))
    .slice(0, 6);
  const topGroups = [...state.groups].sort((a, b) => b.memberCount - a.memberCount).slice(0, 4);

  const submitPost = (event: FormEvent) => {
    event.preventDefault();
    if (addPost(draft)) {
      setDraft('');
      setPage(0);
    }
  };

  return (
    <aside className={`sidebar ${className}`} aria-label={t('tabs.friends')}>
      <section className="side-box side-community">
        <div className="side-box-head side-head-pink">
          <h2>{t('sidebar.community')}</h2>
          <span>{t('sidebar.communitySub')}</span>
        </div>
        <div className="side-box-body side-community-body">
          {currentUser ? (
            <form className="composer" onSubmit={submitPost}>
              <div className="composer-row">
                <Avatar user={currentUser} size={34} />
                <textarea
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  placeholder={t('sidebar.composerPlaceholder', { name: currentUser.name.split(' ')[0] })}
                  rows={2}
                  maxLength={280}
                  aria-label={t('sidebar.composerPlaceholder', { name: currentUser.name.split(' ')[0] })}
                />
              </div>
              <div className="composer-actions">
                <span className="composer-count">{draft.length}/280</span>
                <button type="submit" className="btn btn-pink btn-small">
                  <Icon name="edit" size={12} /> {t('sidebar.post')}
                </button>
              </div>
            </form>
          ) : (
            <div className="sidebar-login-box">
              <h3>{t('sidebar.joinTitle')}</h3>
              <p>{t('sidebar.joinText')}</p>
              <p className="sidebar-login-hint">
                <Icon name="lock" size={11} /> {t('sidebar.joinButton')}
              </p>
            </div>
          )}

          <div className="side-feed" aria-live="polite">
            {visiblePosts.length ? (
              visiblePosts.map((post) => <PostItem post={post} key={post.id} />)
            ) : (
              <p className="side-empty">{t('sidebar.postsEmpty')}</p>
            )}
          </div>

          {pageCount > 1 && (
            <div className="side-pager">
              <button
                type="button"
                onClick={() => setPage(Math.min(pageCount - 1, safePage + 1))}
                disabled={safePage >= pageCount - 1}
                aria-label={t('sidebar.prev')}
                title={t('sidebar.prev')}
              >
                <Icon name="chevronLeft" size={12} />
              </button>
              <span>
                {safePage + 1} / {pageCount}
              </span>
              <button
                type="button"
                onClick={() => setPage(Math.max(0, safePage - 1))}
                disabled={safePage <= 0}
                aria-label={t('sidebar.next')}
                title={t('sidebar.next')}
              >
                <Icon name="chevronRight" size={12} />
              </button>
            </div>
          )}
        </div>
      </section>

      {!currentUser && (
        <button
          type="button"
          className="btn btn-fakebook btn-wide side-join-main"
          onClick={() => openAuth('register')}
        >
          <Icon name="lock" size={13} /> {t('auth.join')}
        </button>
      )}

      <section className="side-box">
        <div className="side-box-head side-head-green">
          <h2>{t('sidebar.topUsers')}</h2>
        </div>
        <ul className="top-users">
          {topUsers.map((user, index) => (
            <li key={user.id}>
              <span className="rank">{index + 1}</span>
              <a className="top-user-avatar" href={`#/profile/${user.username}`} aria-label={user.name}>
                <Avatar user={user} size={26} />
              </a>
              <a className="top-user-name" href={`#/profile/${user.username}`}>
                {user.name}
              </a>
              {user.vip && <VipBadge />}
            </li>
          ))}
        </ul>
      </section>

      <section className="side-box">
        <div className="side-box-head side-head-green">
          <h2>{t('sidebar.topGroups')}</h2>
        </div>
        <ul className="top-groups">
          {topGroups.map((group) => (
            <li key={group.id}>
              <a href="#/groups" className="top-group-link">
                <img src={group.thumb} alt="" loading="lazy" />
                <span>
                  <strong>{L(group.name)}</strong>
                  <small>{t('groups.membersCount', { n: formatCount(group.memberCount) })}</small>
                </span>
              </a>
            </li>
          ))}
        </ul>
        <div className="side-more">
          <a href="#/groups">{t('sidebar.allGroups')} »</a>
        </div>
      </section>

      <section className="ad-box" aria-label={t('sidebar.recommends')}>
        <div className="ad-flag">AD · 2009</div>
        <h3>{t('sidebar.recommends')}</h3>
        <p className="ad-title">{t('sidebar.adTitle')}</p>
        <p>{t('sidebar.adText')}</p>
        <a href="#/help" className="btn btn-small btn-ghost">
          {t('sidebar.adButton')}
        </a>
      </section>

    </aside>
  );
}
