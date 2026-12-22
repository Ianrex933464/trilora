import { useMemo, useState } from 'react';
import { MediaCard, TrackRow } from '../components/Media';
import { CommunitySidebar } from '../components/Sidebar';
import { PixelPal } from '../components/ui';
import { Icon } from '../components/Icons';
import { useStore } from '../store';
import type { TKey } from '../i18n';

type CategoryKind = 'video' | 'music' | 'image';
type SortMode = 'recent' | 'views' | 'likes';

const CATEGORY_ORDER: Record<CategoryKind, string[]> = {
  video: ['funny', 'animals', 'travel', 'city', 'music', 'food'],
  music: ['folk', 'rock', 'dance'],
  image: ['autumn', 'city', 'nature', 'food', 'animals'],
};

export function CategoryPage({ kind }: { kind: CategoryKind }) {
  const { state, L, t } = useStore();
  const [category, setCategory] = useState('all');
  const [sort, setSort] = useState<SortMode>('recent');

  const titleKey = kind === 'video' ? 'category.videoTitle' : kind === 'music' ? 'category.musicTitle' : 'category.imagesTitle';
  const subKey = kind === 'video' ? 'category.videoSub' : kind === 'music' ? 'category.musicSub' : 'category.imagesSub';
  const palVariant = kind === 'video' ? 'green' : kind === 'music' ? 'pink' : 'blue';
  const moreHref = kind === 'video' ? '#/video' : kind === 'music' ? '#/music' : '#/images';

  const baseItems = useMemo(() => state.media.filter((item) => item.type === kind), [state.media, kind]);
  const availableCategories = CATEGORY_ORDER[kind].filter((key) => baseItems.some((item) => item.category === key));
  const usedCategories = Array.from(new Set(baseItems.map((item) => item.category))).filter(
    (key) => !availableCategories.includes(key),
  );
  const categories = ['all', ...availableCategories, ...usedCategories];

  const items = useMemo(() => {
    const filtered = category === 'all' ? baseItems : baseItems.filter((item) => item.category === category);
    return [...filtered].sort((a, b) => {
      if (sort === 'views') return b.views - a.views;
      if (sort === 'likes') return b.likes.length - a.likes.length || b.views - a.views;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [baseItems, category, sort]);

  const sortLabel = t(`sort.${sort}` as TKey);

  return (
    <div className="sheet category-sheet">
      <div className={`category-hero category-hero-${kind}`}>
        <div className="category-hero-text">
          <div className="breadcrumb">
            <a href="#/">{t('nav.home')}</a>
            <span aria-hidden="true">/</span>
            <span>{t(titleKey)}</span>
          </div>
          <h1>{t(titleKey)}</h1>
          <p>{t(subKey)}</p>
        </div>
        <div className="category-hero-pal" aria-hidden="true">
          <PixelPal variant={palVariant} />
        </div>
      </div>

      <div className="category-layout">
        <div className="main-col category-main">
          <div className="category-toolbar">
            <div className="pill-tabs" role="group" aria-label={t('upload.category')}>
              {categories.map((key) => (
                <button
                  key={key}
                  type="button"
                  className={`pill-tab ${category === key ? 'active' : ''}`}
                  onClick={() => setCategory(key)}
                  aria-pressed={category === key}
                >
                  {t(`categories.${key}` as TKey)}
                </button>
              ))}
            </div>
            <label className="sort-select">
              <span>{t('sort.label')}:</span>
              <select value={sort} onChange={(event) => setSort(event.target.value as SortMode)}>
                <option value="recent">{t('sort.recent')}</option>
                <option value="views">{t('sort.views')}</option>
                <option value="likes">{t('sort.likes')}</option>
              </select>
            </label>
          </div>

          <p className="category-shown">{t('category.shown', { n: items.length, sort: sortLabel })}</p>

          {items.length === 0 ? (
            <div className="empty-box">
              <Icon name="info" size={28} />
              <p>{t('search.noResultsHint')}</p>
            </div>
          ) : kind === 'music' ? (
            <div className="track-list category-track-list">
              {items.map((item) => (
                <TrackRow item={item} key={item.id} />
              ))}
            </div>
          ) : (
            <div className="media-grid media-grid-4 category-grid">
              {items.map((item) => (
                <MediaCard item={item} key={item.id} />
              ))}
            </div>
          )}

          <div className="category-foot">
            <a href={moreHref} className="back-link">
              <Icon name="arrowLeft" size={12} /> {t('nav.home')}
            </a>
            <span className="category-foot-note">{L({ en: 'Classic 2012 layout · TRILORA content', ro: 'Aspect clasic 2012 · conținut TRILORA' })}</span>
          </div>
        </div>
        <CommunitySidebar />
      </div>
    </div>
  );
}
