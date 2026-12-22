import { useState, type FormEvent } from 'react';
import { formatClock, formatCount } from '../i18n';
import { CategoryBar, CollectionCard, MediaCard, PostItem, TrackRow } from '../components/Media';
import { CommunitySidebar } from '../components/Sidebar';
import { Icon } from '../components/Icons';
import { Avatar } from '../components/ui';
import { useStore } from '../store';
import type { MediaItem } from '../types';

type HomeTab = 'hottest' | 'friends' | 'recommended' | 'new';

const TABS: { key: HomeTab; href: string }[] = [
  { key: 'hottest', href: '#/' },
  { key: 'friends', href: '#/?tab=friends' },
  { key: 'recommended', href: '#/?tab=recommended' },
  { key: 'new', href: '#/?tab=new' },
];

function HomeTabs({ active }: { active: HomeTab }) {
  const { t } = useStore();
  return (
    <div className="tabs-strip">
      <div className="tabs-row" role="tablist" aria-label={t('nav.home')}>
        {TABS.map((tab) => (
          <a
            key={tab.key}
            href={tab.href}
            role="tab"
            aria-selected={active === tab.key}
            className={`sheet-tab ${active === tab.key ? 'active' : ''}`}
          >
            {t(`tabs.${tab.key}`)}
          </a>
        ))}
      </div>
    </div>
  );
}

function VideoListRow({ item }: { item: MediaItem }) {
  const { state, L, t } = useStore();
  const author = state.users.find((user) => user.id === item.userId);
  if (!author) return null;
  const title = L(item.title);
  return (
    <article className="video-list-row">
      <a className="video-list-thumb" href={`#/media/${item.id}`} aria-label={title}>
        <img src={item.thumb} alt="" loading="lazy" />
        <span className="duration-badge">{formatClock(item.duration)}</span>
      </a>
      <div className="video-list-info">
        <a className="video-list-title" href={`#/media/${item.id}`}>
          {title}
        </a>
        <span className="video-list-meta">
          <a href={`#/profile/${author.username}`}>{author.name}</a>
          <span aria-hidden="true"> · </span>
          <Icon name="eye" size={11} /> {formatCount(item.views)} {t('media.views')}
          <span aria-hidden="true"> · </span>
          <Icon name="heart" size={11} /> {item.likes.length}
        </span>
      </div>
      <a className="video-list-play" href={`#/media/${item.id}`} aria-label={`${t('media.watch')}: ${title}`}>
        <Icon name="play" size={13} />
      </a>
    </article>
  );
}

function StatusComposer() {
  const { currentUser, t, addPost } = useStore();
  const [draft, setDraft] = useState('');
  if (!currentUser) return null;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (addPost(draft)) setDraft('');
  };

  return (
    <form className="status-composer" onSubmit={submit}>
      <Avatar user={currentUser} size={42} />
      <div className="status-composer-main">
        <textarea
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder={t('sidebar.composerPlaceholder', { name: currentUser.name.split(' ')[0] })}
          rows={3}
          maxLength={280}
          aria-label={t('sidebar.composerPlaceholder', { name: currentUser.name.split(' ')[0] })}
        />
        <div className="status-composer-actions">
          <span>{draft.length}/280</span>
          <button type="submit" className="btn btn-pink">
            <Icon name="edit" size={12} /> {t('sidebar.post')}
          </button>
        </div>
      </div>
    </form>
  );
}

function LoginPrompt({ title, text, icon = 'users' }: { title: string; text: string; icon?: 'users' | 'lock' }) {
  const { t, openAuth } = useStore();
  return (
    <div className="login-prompt">
      <span className="login-prompt-icon">
        <Icon name={icon} size={28} />
      </span>
      <h2>{title}</h2>
      <p>{text}</p>
      <div className="login-prompt-actions">
        <button type="button" className="btn btn-primary" onClick={() => openAuth('login')}>
          <Icon name="lock" size={13} /> {t('auth.login')}
        </button>
        <button type="button" className="btn btn-ghost" onClick={() => openAuth('register')}>
          <Icon name="plus" size={13} /> {t('auth.register')}
        </button>
      </div>
    </div>
  );
}

export function HomePage({ tab }: { tab?: string | null }) {
  const { state, currentUser, t } = useStore();
  const active: HomeTab = tab === 'friends' || tab === 'recommended' || tab === 'new' ? tab : 'hottest';

  const videos = state.media.filter((item) => item.type === 'video');
  const hottestVideos = [...videos]
    .sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)) || b.views - a.views)
    .slice(0, 4);
  const hottestIds = new Set(hottestVideos.map((item) => item.id));
  const moreVideos = [...videos]
    .filter((item) => !hottestIds.has(item.id))
    .sort((a, b) => b.views - a.views)
    .slice(0, 4);
  const tracks = [...state.media.filter((item) => item.type === 'music')]
    .sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)) || b.views - a.views)
    .slice(0, 6);
  const images = [...state.media.filter((item) => item.type === 'image')]
    .sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)) || b.views - a.views)
    .slice(0, 4);

  const sortedPosts = [...state.posts].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );
  const followedIds = currentUser?.following ?? [];
  const friendPosts = sortedPosts.filter((post) => followedIds.includes(post.userId));
  const friendMedia = [...state.media]
    .filter((item) => followedIds.includes(item.userId))
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  const recommended = [...state.media]
    .sort((a, b) => b.likes.length - a.likes.length || b.views - a.views)
    .slice(0, 8);
  const newestMedia = [...state.media]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 8);

  return (
    <div className="sheet home-sheet">
      <HomeTabs active={active} />

      {active === 'hottest' && (
        <>
          <section className="home-collections" aria-labelledby="collections-heading">
            <div className="section-head">
              <h2 id="collections-heading">{t('home.collections')}</h2>
              <a className="more-link" href="#/music">
                {t('home.moreCollections')}
              </a>
            </div>
            <div className="collections-row">
              {state.collections.slice(0, 4).map((collection) => (
                <CollectionCard collection={collection} key={collection.id} />
              ))}
            </div>
          </section>

          <div className="home-columns">
            <div className="main-col">
              <section aria-labelledby="hottest-heading">
                <div className="section-head">
                  <h2 id="hottest-heading">{t('home.hottestVideos')}</h2>
                  <span className="section-note">{t('home.quickPick')}</span>
                </div>
                <div className="media-grid media-grid-4">
                  {hottestVideos.map((item) => (
                    <MediaCard item={item} key={item.id} />
                  ))}
                </div>
              </section>

              <section className="home-block" aria-label={t('section.video')}>
                <CategoryBar type="video" moreHref="#/video" moreLabel={t('home.moreVideos')} />
                <div className="video-list">
                  {moreVideos.map((item) => (
                    <VideoListRow item={item} key={item.id} />
                  ))}
                </div>
              </section>

              <section className="home-block" aria-label={t('section.music')}>
                <CategoryBar type="music" moreHref="#/music" moreLabel={t('home.moreMusic')} />
                <div className="track-list">
                  {tracks.map((item) => (
                    <TrackRow item={item} key={item.id} />
                  ))}
                </div>
              </section>

              <section className="home-block" aria-label={t('section.images')}>
                <CategoryBar type="image" moreHref="#/images" moreLabel={t('home.moreImages')} />
                <div className="media-grid media-grid-4">
                  {images.map((item) => (
                    <MediaCard item={item} key={item.id} />
                  ))}
                </div>
              </section>
            </div>
            <CommunitySidebar />
          </div>
        </>
      )}

      {active === 'friends' && (
        <div className="home-columns">
          <div className="main-col home-tab-col">
            <div className="section-head">
              <h2>{t('tabs.friends')}</h2>
              {currentUser && (
                <a className="more-link" href="#/members">
                  {t('home.findMembers')}
                </a>
              )}
            </div>
            {!currentUser ? (
              <LoginPrompt title={t('home.friendsLoginTitle')} text={t('home.friendsLoginText')} />
            ) : friendPosts.length === 0 && friendMedia.length === 0 ? (
              <div className="empty-box">
                <Icon name="users" size={30} />
                <h3>{t('home.noFriendsTitle')}</h3>
                <p>{t('home.noFriendsText')}</p>
                <a className="btn btn-primary" href="#/members">
                  {t('home.findMembers')}
                </a>
              </div>
            ) : (
              <>
                <p className="tab-intro">{t('home.friendsFeed')}</p>
                {friendMedia.length > 0 && (
                  <div className="media-grid media-grid-4 tab-grid">
                    {friendMedia.slice(0, 8).map((item) => (
                      <MediaCard item={item} key={item.id} />
                    ))}
                  </div>
                )}
                <div className="post-list">
                  {friendPosts.map((post) => (
                    <PostItem post={post} key={post.id} />
                  ))}
                </div>
              </>
            )}
          </div>
          <CommunitySidebar />
        </div>
      )}

      {active === 'recommended' && (
        <div className="home-columns">
          <div className="main-col home-tab-col">
            <div className="section-head">
              <h2>{t('tabs.recommended')}</h2>
            </div>
            <p className="tab-intro">{t('home.recommendedIntro')}</p>
            <div className="media-grid media-grid-4 tab-grid">
              {recommended.map((item) => (
                <MediaCard item={item} key={item.id} />
              ))}
            </div>
          </div>
          <CommunitySidebar />
        </div>
      )}

      {active === 'new' && (
        <div className="home-columns">
          <div className="main-col home-tab-col">
            <div className="section-head">
              <h2>{t('tabs.new')}</h2>
            </div>
            {currentUser ? <StatusComposer /> : <LoginPrompt title={t('sidebar.joinTitle')} text={t('sidebar.joinText')} icon="lock" />}
            <p className="tab-intro">{t('home.newIntro')}</p>
            {sortedPosts.length === 0 ? (
              <div className="empty-box">
                <h3>{t('home.postsEmpty')}</h3>
              </div>
            ) : (
              <div className="post-list">
                {sortedPosts.slice(0, 8).map((post) => (
                  <PostItem post={post} key={post.id} />
                ))}
              </div>
            )}
            <div className="section-head section-head-sub">
              <h2>{t('home.newTitle')}</h2>
            </div>
            <div className="media-grid media-grid-4 tab-grid">
              {newestMedia.map((item) => (
                <MediaCard item={item} key={item.id} />
              ))}
            </div>
          </div>
          <CommunitySidebar />
        </div>
      )}
    </div>
  );
}
