import { useState, type FormEvent } from 'react';
import { formatClock, formatCount, timeAgo, type TKey } from '../i18n';
import { useStore } from '../store';
import type { MediaItem } from '../types';
import { Icon } from '../components/Icons';
import { Avatar, VipBadge } from '../components/ui';

function RelatedRow({ item }: { item: MediaItem }) {
  const { state, L, t } = useStore();
  const author = state.users.find((user) => user.id === item.userId);
  if (!author) return null;
  return (
    <a className="related-row" href={`#/media/${item.id}`}>
      <span className="related-thumb">
        <img src={item.thumb} alt="" loading="lazy" />
        {item.type !== 'image' && <span className="related-duration">{formatClock(item.duration)}</span>}
      </span>
      <span className="related-info">
        <strong>{L(item.title)}</strong>
        <small>
          {author.name} · {formatCount(item.views)} {t('media.views')}
        </small>
      </span>
    </a>
  );
}

export function MediaPage({ id }: { id: string }) {
  const {
    state,
    currentUser,
    L,
    t,
    player,
    playMedia,
    togglePlay,
    toggleLike,
    toggleFollow,
    addComment,
    seek,
    openAuth,
    showToast,
  } = useStore();
  const [commentText, setCommentText] = useState('');

  const item = state.media.find((entry) => entry.id === id);
  if (!item) {
    return (
      <div className="sheet">
        <div className="empty-box not-found-box">
          <span className="empty-icon"><Icon name="film" size={34} /></span>
          <h1>{t('media.notFound')}</h1>
          <a href="#/" className="btn btn-primary">
            <Icon name="home" size={13} /> {t('media.backHome')}
          </a>
        </div>
      </div>
    );
  }

  const author = state.users.find((user) => user.id === item.userId);
  if (!author) {
    return (
      <div className="sheet">
        <div className="empty-box not-found-box">
          <h1>{t('profile.notFound')}</h1>
          <a href="#/" className="btn btn-primary">{t('media.backHome')}</a>
        </div>
      </div>
    );
  }

  const title = L(item.title);
  const liked = Boolean(currentUser && item.likes.includes(currentUser.id));
  const isCurrent = player.queue[player.index] === item.id;
  const isPlaying = isCurrent && player.playing;
  const progress = isCurrent ? player.progress : 0;
  const percent = item.duration > 0 ? Math.min(100, (progress / item.duration) * 100) : 0;
  const inQuicklist = player.queue.includes(item.id);
  const isSelf = currentUser?.id === author.id;
  const isFollowing = Boolean(currentUser?.following.includes(author.id));
  const comments = state.comments
    .filter((comment) => comment.mediaId === item.id)
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  const authorUploads = state.media.filter((entry) => entry.userId === author.id);
  const related = [...state.media]
    .filter((entry) => entry.id !== item.id)
    .map((entry) => ({
      entry,
      score:
        (entry.type === item.type ? 2 : 0) +
        (entry.category === item.category ? 2 : 0) +
        entry.tags.filter((tag) => item.tags.includes(tag)).length,
    }))
    .sort((a, b) => b.score - a.score || b.entry.views - a.entry.views)
    .slice(0, 5)
    .map(({ entry }) => entry);
  const imageItems = state.media.filter((entry) => entry.type === 'image');
  const imageIndex = imageItems.findIndex((entry) => entry.id === item.id);
  const prevImage = item.type === 'image' && imageIndex >= 0 ? imageItems[(imageIndex - 1 + imageItems.length) % imageItems.length] : null;
  const nextImage = item.type === 'image' && imageIndex >= 0 ? imageItems[(imageIndex + 1) % imageItems.length] : null;

  const kindLabel = item.type === 'video' ? t('nav.video') : item.type === 'music' ? t('nav.music') : t('nav.images');
  const categoryHref = item.type === 'video' ? '#/video' : item.type === 'music' ? '#/music' : '#/images';
  const playTitle = item.type === 'video' ? t('media.watch') : t('media.listen');

  const handlePlayArea = () => {
    if (item.type === 'image') return;
    if (isCurrent) togglePlay();
    else playMedia(item.id);
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      showToast(t('media.linkCopied'));
    } catch {
      showToast(window.location.href);
    }
  };

  const submitComment = (event: FormEvent) => {
    event.preventDefault();
    if (addComment(item.id, commentText)) setCommentText('');
  };

  return (
    <div className="sheet watch-sheet">
      <div className="breadcrumb watch-breadcrumb">
        <a href="#/">{t('nav.home')}</a>
        <span aria-hidden="true">/</span>
        <a href={categoryHref}>{kindLabel}</a>
        <span aria-hidden="true">/</span>
        <span className="crumb-current">{title}</span>
      </div>

      <div className="watch-layout">
        <div className="main-col watch-main">
          {item.type === 'video' && (
            <div className={`video-player ${isPlaying ? 'is-playing' : ''}`}>
              <button
                type="button"
                className="video-screen"
                onClick={handlePlayArea}
                aria-label={isPlaying ? `${t('media.pause')}: ${title}` : `${playTitle}: ${title}`}
              >
                <img src={item.thumb} alt={title} />
                <span className="video-shade" aria-hidden="true" />
                <span className="video-top-badge">
                  <span className="live-dot" aria-hidden="true" /> {isPlaying ? t('media.nowPlaying') : t('media.paused')}
                </span>
                <span className="big-play">
                  <Icon name={isPlaying ? 'pause' : 'play'} size={26} />
                </span>
                <span className="video-duration-badge">{formatClock(item.duration)}</span>
              </button>
              <div className="player-controls">
                <button
                  type="button"
                  className="pc-play"
                  onClick={handlePlayArea}
                  aria-label={isPlaying ? t('media.pause') : t('media.play')}
                >
                  <Icon name={isPlaying ? 'pause' : 'play'} size={14} />
                </button>
                <span className="pc-time">{formatClock(progress)} / {formatClock(item.duration)}</span>
                <input
                  type="range"
                  className="pc-range"
                  min={0}
                  max={Math.max(1, item.duration)}
                  step={1}
                  value={Math.round(progress)}
                  onChange={(event) => seek(Number(event.target.value))}
                  disabled={!isCurrent}
                  aria-label={t('media.player')}
                  style={{ ['--fill' as string]: `${percent}%` }}
                />
                <span className="pc-tag">
                  <Icon name="volume" size={13} /> {t('media.player')}
                </span>
              </div>
            </div>
          )}

          {item.type === 'music' && (
            <div className={`music-player ${isPlaying ? 'is-playing' : ''}`}>
              <div className="music-cover">
                <img src={item.thumb} alt={t('media.album')} />
                <span className="music-cover-glow" aria-hidden="true" />
              </div>
              <div className="music-main">
                <span className="music-kicker">
                  <Icon name="music" size={12} /> {t('media.album')} · {t(`categories.${item.category}` as TKey)}
                </span>
                <h1 className="music-title">{title}</h1>
                <a className="music-author" href={`#/profile/${author.username}`}>
                  {author.name}
                </a>
                <div className="player-controls music-controls">
                  <button
                    type="button"
                    className="pc-play pc-play-big"
                    onClick={handlePlayArea}
                    aria-label={isPlaying ? t('media.pause') : t('media.play')}
                  >
                    <Icon name={isPlaying ? 'pause' : 'play'} size={17} />
                  </button>
                  <div className="pc-stack">
                    <div className="pc-line">
                      <span>{isPlaying ? t('media.nowPlaying') : t('media.paused')}</span>
                      <span className="pc-time">{formatClock(progress)} / {formatClock(item.duration)}</span>
                    </div>
                    <input
                      type="range"
                      className="pc-range"
                      min={0}
                      max={Math.max(1, item.duration)}
                      step={1}
                      value={Math.round(progress)}
                      onChange={(event) => seek(Number(event.target.value))}
                      disabled={!isCurrent}
                      aria-label={t('media.player')}
                      style={{ ['--fill' as string]: `${percent}%` }}
                    />
                  </div>
                </div>
                <div className="music-eq" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                  <i />
                  <i />
                  <i />
                  <i />
                  <i />
                  <i />
                  <i />
                  <span>{isPlaying ? 'MIDNIGHT FM · 2012' : 'MIDNIGHT FM · PAUSED'}</span>
                </div>
              </div>
            </div>
          )}

          {item.type === 'image' && (
            <div className="image-viewer">
              <div className="image-viewer-frame">
                <img src={item.thumb} alt={title} />
                {prevImage && (
                  <a className="gallery-arrow prev" href={`#/media/${prevImage.id}`} aria-label={t('media.prevImage')} title={t('media.prevImage')}>
                    <Icon name="chevronLeft" size={24} />
                  </a>
                )}
                {nextImage && (
                  <a className="gallery-arrow next" href={`#/media/${nextImage.id}`} aria-label={t('media.nextImage')} title={t('media.nextImage')}>
                    <Icon name="chevronRight" size={24} />
                  </a>
                )}
                <span className="image-counter">
                  {imageIndex + 1} / {imageItems.length}
                </span>
              </div>
              <p className="image-caption">
                <Icon name="camera" size={12} /> {t('media.imageLabel')} · {t(`categories.${item.category}` as TKey)}
              </p>
            </div>
          )}

          {item.type === 'image' && <h1 className="watch-title">{title}</h1>}

          {item.type !== 'image' && (
            <div className="watch-head">
              <h1 className="watch-title">{title}</h1>
              <div className="watch-sub">
                <a href={`#/profile/${author.username}`} className="watch-author">
                  <Avatar user={author} size={22} /> {author.name}
                </a>
                {author.vip && <VipBadge />}
                <span className="watch-dot" aria-hidden="true">·</span>
                <span><Icon name="eye" size={12} /> {formatCount(item.views)} {t('media.views')}</span>
                <span className="watch-dot" aria-hidden="true">·</span>
                <span>{timeAgo(item.createdAt, state.locale)}</span>
              </div>
            </div>
          )}

          {item.type === 'image' && (
            <div className="watch-sub image-byline">
              <a href={`#/profile/${author.username}`} className="watch-author">
                <Avatar user={author} size={22} /> {author.name}
              </a>
              {author.vip && <VipBadge />}
              <span className="watch-dot" aria-hidden="true">·</span>
              <span><Icon name="eye" size={12} /> {formatCount(item.views)} {t('media.views')}</span>
              <span className="watch-dot" aria-hidden="true">·</span>
              <span>{timeAgo(item.createdAt, state.locale)}</span>
            </div>
          )}

          <div className="watch-actions">
            <button
              type="button"
              className={`btn btn-like ${liked ? 'active' : ''}`}
              onClick={() => toggleLike(item.id)}
              aria-pressed={liked}
            >
              <Icon name="heart" size={14} filled={liked} />
              {liked ? t('media.liked') : t('media.like')}
              <span className="btn-count">{item.likes.length}</span>
            </button>
            {item.type !== 'image' && (
              <button
                type="button"
                className={`btn btn-ghost ${isCurrent && isPlaying ? 'active-ghost' : ''}`}
                onClick={() => playMedia(item.id)}
              >
                <Icon name="list" size={13} />
                {inQuicklist ? t('media.inQuicklist') : t('media.addQuicklist')}
              </button>
            )}
            <button type="button" className="btn btn-ghost" onClick={copyLink}>
              <Icon name="share" size={13} /> {t('media.share')}
            </button>
            <span className="watch-action-spacer" />
            <span className="watch-heat">
              <Icon name="comment" size={13} /> {comments.length} {t('media.comments')}
            </span>
          </div>

          <section className="watch-box">
            <h2>{t('media.description')}</h2>
            <p className="watch-description">{L(item.description)}</p>
            <div className="watch-tags">
              <span className="tags-label">{t('media.tags')}:</span>
              {item.tags.map((tag) => (
                <a key={tag} href={`#/search?q=${encodeURIComponent(tag)}`} className="tag-chip">
                  #{tag}
                </a>
              ))}
            </div>
            {item.type !== 'image' && (
              <p className="demo-note">
                <Icon name="info" size={12} /> {t('media.demoNote')}
              </p>
            )}
          </section>

          <section className="comments" aria-labelledby="comments-heading">
            <div className="section-head">
              <h2 id="comments-heading">
                {t('media.commentsTitle')} <span className="count-badge">{comments.length}</span>
              </h2>
            </div>

            {currentUser ? (
              <form className="comment-form" onSubmit={submitComment}>
                <Avatar user={currentUser} size={34} />
                <div className="comment-form-main">
                  <textarea
                    value={commentText}
                    onChange={(event) => setCommentText(event.target.value)}
                    placeholder={t('media.addComment')}
                    rows={2}
                    maxLength={400}
                    aria-label={t('media.addComment')}
                  />
                  <button type="submit" className="btn btn-pink btn-small">
                    <Icon name="comment" size={12} /> {t('media.postComment')}
                  </button>
                </div>
              </form>
            ) : (
              <div className="comment-login">
                <span>{t('media.loginToComment')}</span>
                <button type="button" className="btn btn-primary btn-small" onClick={() => openAuth('login')}>
                  <Icon name="lock" size={12} /> {t('auth.login')}
                </button>
              </div>
            )}

            {comments.length === 0 ? (
              <p className="comments-empty">{t('media.noComments')}</p>
            ) : (
              <div className="comment-list">
                {comments.map((comment) => {
                  const commentAuthor = state.users.find((user) => user.id === comment.userId);
                  if (!commentAuthor) return null;
                  return (
                    <article className="comment-item" key={comment.id}>
                      <a href={`#/profile/${commentAuthor.username}`} aria-label={commentAuthor.name}>
                        <Avatar user={commentAuthor} size={32} />
                      </a>
                      <div className="comment-body">
                        <div className="comment-head">
                          <a href={`#/profile/${commentAuthor.username}`}>{commentAuthor.name}</a>
                          {commentAuthor.vip && <VipBadge />}
                          <span>{timeAgo(comment.createdAt, state.locale)}</span>
                        </div>
                        <p>{L(comment.text)}</p>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        <aside className="sidebar watch-aside">
          <section className="side-box uploader-card">
            <div className="side-box-head side-head-green">
              <h2>{t('media.uploader')}</h2>
            </div>
            <div className="uploader-body">
              <a href={`#/profile/${author.username}`} className="uploader-avatar" aria-label={author.name}>
                <Avatar user={author} size={58} />
              </a>
              <div className="uploader-name">
                <a href={`#/profile/${author.username}`}>{author.name}</a>
                {author.vip && <VipBadge />}
                <small>@{author.username}</small>
              </div>
              <p className="uploader-bio">{L(author.bio)}</p>
              <div className="uploader-stats">
                <span><strong>{authorUploads.length}</strong> {t('profile.uploads')}</span>
                <span><strong>{author.followers.length}</strong> {t('profile.followers')}</span>
              </div>
              {!isSelf && (
                <div className="uploader-actions">
                  <button
                    type="button"
                    className={`btn btn-small ${isFollowing ? 'btn-ghost' : 'btn-primary'}`}
                    onClick={() => toggleFollow(author.id)}
                  >
                    <Icon name={isFollowing ? 'check' : 'plus'} size={12} />
                    {isFollowing ? t('media.following') : t('media.follow')}
                  </button>
                  <a className="btn btn-ghost btn-small" href={`#/messages/${author.username}`}>
                    <Icon name="message" size={12} /> {t('media.message')}
                  </a>
                </div>
              )}
            </div>
          </section>

          <section className="side-box related-box">
            <div className="side-box-head side-head-pink">
              <h2>{t('media.related')}</h2>
            </div>
            <div className="related-list">
              {related.map((entry) => (
                <RelatedRow item={entry} key={entry.id} />
              ))}
            </div>
            <div className="side-more">
              <a href={categoryHref}>{t('media.moreInCategory', { category: kindLabel })} »</a>
            </div>
          </section>

          <section className="side-box watch-cta-box">
            <div className="side-box-head side-head-blue">
              <h2>{t('sidebar.community')}</h2>
            </div>
            <div className="watch-cta-body">
              <p>{t('sidebar.joinText')}</p>
              <a href="#/upload" className="btn btn-pink btn-wide btn-small">
                <Icon name="upload" size={12} /> {t('nav.upload')}
              </a>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
