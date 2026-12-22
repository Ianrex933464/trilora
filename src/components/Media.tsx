import { formatClock, formatCount, timeAgo } from '../i18n';
import { useStore } from '../store';
import type { Collection, MediaItem, Post } from '../types';
import { Icon } from './Icons';
import { Avatar, PixelPal, VipBadge } from './ui';

export function MediaCard({ item }: { item: MediaItem }) {
  const { state, L, t, player, playMedia } = useStore();
  const author = state.users.find((user) => user.id === item.userId);
  if (!author) return null;
  const title = L(item.title);
  const commentCount = state.comments.filter((comment) => comment.mediaId === item.id).length;
  const isCurrent = player.queue[player.index] === item.id;
  const isPlaying = isCurrent && player.playing;

  return (
    <article className={`media-card media-card-${item.type}`}>
      <div className="media-thumb">
        <a href={`#/media/${item.id}`} aria-label={title}>
          <img src={item.thumb} alt={title} loading="lazy" />
        </a>
        {item.type !== 'image' ? (
          <>
            <span className="duration-badge">{formatClock(item.duration)}</span>
            <button
              type="button"
              className={`thumb-play ${isPlaying ? 'is-playing' : ''}`}
              onClick={() => playMedia(item.id)}
              aria-label={isPlaying ? `${t('media.pause')}: ${title}` : `${t('media.play')}: ${title}`}
              title={isPlaying ? t('media.pause') : t('media.play')}
            >
              <Icon name={isPlaying ? 'pause' : 'play'} size={11} />
            </button>
          </>
        ) : (
          <span className="type-badge" title={t('media.imageLabel')}>
            <Icon name="camera" size={11} />
          </span>
        )}
      </div>
      <div className="media-body">
        <a className="media-title" href={`#/media/${item.id}`} title={title}>
          {title}
        </a>
        <a className="media-author" href={`#/profile/${author.username}`}>
          {author.name}
        </a>
        <div className="media-meta">
          <span title={t('media.views')}>
            <Icon name="eye" size={12} /> {formatCount(item.views)}
          </span>
          <span title={t('media.likes')}>
            <Icon name="heart" size={12} /> {item.likes.length}
          </span>
          <span title={t('media.comments')}>
            <Icon name="comment" size={12} /> {commentCount}
          </span>
        </div>
      </div>
    </article>
  );
}

export function TrackRow({ item, showCover = true }: { item: MediaItem; showCover?: boolean }) {
  const { state, L, t, player, playMedia, togglePlay } = useStore();
  const author = state.users.find((user) => user.id === item.userId);
  if (!author) return null;
  const title = L(item.title);
  const isCurrent = player.queue[player.index] === item.id;
  const isPlaying = isCurrent && player.playing;

  return (
    <div className={`track-row ${isCurrent ? 'current' : ''}`}>
      <button
        type="button"
        className={`track-play ${isPlaying ? 'is-playing' : ''}`}
        onClick={() => (isCurrent ? togglePlay() : playMedia(item.id))}
        aria-label={isPlaying ? `${t('media.pause')}: ${title}` : `${t('media.play')}: ${title}`}
        title={isPlaying ? t('media.pause') : t('media.play')}
      >
        <Icon name={isPlaying ? 'pause' : 'play'} size={11} />
      </button>
      {showCover && (
        <a className="track-thumb" href={`#/media/${item.id}`} aria-label={title}>
          <img src={item.thumb} alt="" loading="lazy" />
        </a>
      )}
      <div className="track-info">
        <a className="track-title" href={`#/media/${item.id}`}>
          {title}
        </a>
        <a className="track-author" href={`#/profile/${author.username}`}>
          {author.name}
        </a>
      </div>
      {isPlaying && (
        <span className="equalizer" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
      )}
      <span className="track-views">
        <Icon name="eye" size={11} /> {formatCount(item.views)}
      </span>
      <span className="track-duration">{formatClock(item.duration)}</span>
    </div>
  );
}

export function CollectionCard({ collection }: { collection: Collection }) {
  const { state, L, t } = useStore();
  const author = state.users.find((user) => user.id === collection.userId);
  if (!author) return null;
  const hours = Math.max(1, Math.round(collection.minutes / 60));
  const durationText =
    collection.minutes >= 60
      ? t(collection.kind === 'audio' ? 'home.hoursMusic' : 'home.hoursVideo', { n: hours })
      : t(collection.kind === 'audio' ? 'home.minutesMusic' : 'home.minutesVideo', { n: collection.minutes });

  return (
    <a className="collection-card" href={collection.kind === 'audio' ? '#/music' : '#/video'}>
      <span className="collection-cover">
        <img src={collection.cover} alt="" loading="lazy" />
      </span>
      <span className="collection-title">{L(collection.title)}</span>
      <span className="collection-kind">{t(collection.kind === 'audio' ? 'home.collectionAudio' : 'home.collectionVideo')}</span>
      <span className="collection-credits">
        <strong>{durationText}</strong>
        <span>{author.username}</span>
      </span>
    </a>
  );
}

export function CategoryBar({
  type,
  moreHref,
  moreLabel,
}: {
  type: MediaItem['type'];
  moreHref: string;
  moreLabel: string;
}) {
  const { t } = useStore();
  const key = type === 'video' ? 'section.video' : type === 'music' ? 'section.music' : 'section.images';
  const variant = type === 'video' ? 'green' : type === 'music' ? 'pink' : 'blue';
  const icon = type === 'video' ? 'video' : type === 'music' ? 'music' : 'image';
  return (
    <div className={`category-bar category-bar-${type}`}>
      <PixelPal variant={variant} />
      <a className="category-bar-label" href={moreHref}>
        <Icon name={icon} size={14} />
        <span>{t(key)}</span>
      </a>
      <a className="category-bar-more" href={moreHref}>
        {moreLabel} <Icon name="arrowRight" size={12} />
      </a>
      <span className="category-bar-pal category-bar-pal-right" aria-hidden="true">
        <PixelPal variant={variant} />
      </span>
    </div>
  );
}

export function PostItem({ post }: { post: Post }) {
  const { state, currentUser, L, t, togglePostLike } = useStore();
  const author = state.users.find((user) => user.id === post.userId);
  if (!author) return null;
  const liked = Boolean(currentUser && post.likes.includes(currentUser.id));

  return (
    <article className="post-item">
      <a className="post-avatar" href={`#/profile/${author.username}`} aria-label={author.name}>
        <Avatar user={author} size={34} />
      </a>
      <div className="post-content">
        <div className="post-head">
          <a className="post-author" href={`#/profile/${author.username}`}>
            {author.name}
          </a>
          {author.vip && <VipBadge />}
          <span className="post-time">{timeAgo(post.createdAt, state.locale)}</span>
        </div>
        <p className="post-text">{L(post.text)}</p>
        <div className="post-actions">
          <button
            type="button"
            className={`post-like ${liked ? 'liked' : ''}`}
            onClick={() => togglePostLike(post.id)}
            aria-pressed={liked}
          >
            <Icon name="heart" size={12} filled={liked} /> {liked ? t('sidebar.liked') : t('sidebar.like')}
            {post.likes.length > 0 && <span className="post-like-count">({post.likes.length})</span>}
          </button>
        </div>
      </div>
    </article>
  );
}
