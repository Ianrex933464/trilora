import { useMemo, useState, type FormEvent } from 'react';
import { formatClock } from '../i18n';
import type { TKey } from '../i18n';
import { navigate } from '../router';
import { useStore } from '../store';
import type { MediaType } from '../types';
import { Icon } from '../components/Icons';
import { Avatar } from '../components/ui';

const COVERS = [
  '/images/cat-rocker.jpg',
  '/images/skate-fail.jpg',
  '/images/bigar-waterfall.jpg',
  '/images/blocuri.jpg',
  '/images/bucegi.jpg',
  '/images/folk-ensemble.jpg',
  '/images/sarmale.jpg',
  '/images/cozonac.jpg',
  '/images/park-autumn.jpg',
  '/images/dj-console.jpg',
  '/images/mixer.jpg',
];

const TYPE_CATEGORIES: Record<MediaType, string[]> = {
  video: ['funny', 'animals', 'travel', 'city', 'music', 'food'],
  music: ['folk', 'rock', 'dance', 'pop'],
  image: ['autumn', 'city', 'nature', 'food', 'animals'],
};

function parseDuration(value: string): number | null {
  const match = value.trim().match(/^(\d{1,2}):([0-5]\d)$/);
  if (!match) return null;
  const seconds = Number(match[1]) * 60 + Number(match[2]);
  return seconds > 0 ? seconds : null;
}

export function UploadPage() {
  const { currentUser, t, uploadMedia, openAuth, showToast } = useStore();
  const [type, setType] = useState<MediaType>('video');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('funny');
  const [thumb, setThumb] = useState(COVERS[0]);
  const [duration, setDuration] = useState('3:24');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const categories = useMemo(() => TYPE_CATEGORIES[type], [type]);
  const parsedDuration = parseDuration(duration);
  const previewDuration = type === 'image' ? 0 : parsedDuration ?? 0;

  if (!currentUser) {
    return (
      <div className="sheet">
        <div className="upload-gate">
          <span className="login-prompt-icon"><Icon name="lock" size={28} /></span>
          <h1>{t('upload.loginTitle')}</h1>
          <p>{t('upload.loginText')}</p>
          <div className="login-prompt-actions">
            <button type="button" className="btn btn-primary" onClick={() => openAuth('login')}>
              <Icon name="lock" size={13} /> {t('auth.login')}
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => openAuth('register')}>
              <Icon name="plus" size={13} /> {t('auth.register')}
            </button>
          </div>
          <p className="upload-gate-hint">{t('auth.demoHint')}</p>
        </div>
      </div>
    );
  }

  const changeType = (next: MediaType) => {
    setType(next);
    setCategory(TYPE_CATEGORIES[next][0]);
    setError(null);
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    setError(null);
    if (!title.trim()) {
      setError(t('upload.requiredTitle'));
      return;
    }
    if (!description.trim()) {
      setError(t('upload.requiredDesc'));
      return;
    }
    if (type !== 'image' && parsedDuration === null) {
      setError(t('upload.invalidDuration'));
      return;
    }
    setBusy(true);
    const id = await uploadMedia({
      type,
      title,
      description,
      category,
      thumb,
      duration: type === 'image' ? 0 : parsedDuration ?? 0,
    });
    setBusy(false);
    if (!id) return;
    showToast(t('upload.published'));
    navigate(`/media/${id}`);
  };

  return (
    <div className="sheet upload-sheet">
      <div className="upload-hero">
        <div>
          <div className="breadcrumb">
            <a href="#/">{t('nav.home')}</a>
            <span aria-hidden="true">/</span>
            <span>{t('nav.upload')}</span>
          </div>
          <h1>{t('upload.title')}</h1>
          <p>{t('upload.subtitle')}</p>
        </div>
        <span className="upload-hero-icon" aria-hidden="true">
          <Icon name="upload" size={34} />
        </span>
      </div>

      <div className="upload-layout">
        <form className="upload-form" onSubmit={submit} noValidate>
          <fieldset className="upload-type-field">
            <legend>{t('upload.type')}</legend>
            <div className="type-picker">
              {(
                [
                  { key: 'video', icon: 'film' },
                  { key: 'music', icon: 'music' },
                  { key: 'image', icon: 'camera' },
                ] as { key: MediaType; icon: 'film' | 'music' | 'camera' }[]
              ).map((option) => (
                <label key={option.key} className={`type-option ${type === option.key ? 'active' : ''}`}>
                  <input
                    type="radio"
                    name="upload-type"
                    value={option.key}
                    checked={type === option.key}
                    onChange={() => changeType(option.key)}
                  />
                  <Icon name={option.icon} size={20} />
                  <span>{t(option.key === 'video' ? 'upload.video' : option.key === 'music' ? 'upload.music' : 'upload.image')}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="form-field">
            <label htmlFor="upload-title">{t('upload.mediaTitle')}</label>
            <input
              id="upload-title"
              type="text"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder={t('upload.titlePlaceholder')}
              maxLength={80}
            />
          </div>

          <div className="form-field">
            <label htmlFor="upload-description">{t('upload.description')}</label>
            <textarea
              id="upload-description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder={t('upload.descriptionPlaceholder')}
              rows={4}
              maxLength={600}
            />
          </div>

          <div className="form-row-2">
            <div className="form-field">
              <label htmlFor="upload-category">{t('upload.category')}</label>
              <select id="upload-category" value={category} onChange={(event) => setCategory(event.target.value)}>
                {categories.map((key) => (
                  <option value={key} key={key}>
                    {t(`categories.${key}` as TKey)}
                  </option>
                ))}
              </select>
            </div>
            {type !== 'image' && (
              <div className="form-field">
                <label htmlFor="upload-duration">{t('upload.duration')}</label>
                <input
                  id="upload-duration"
                  type="text"
                  inputMode="numeric"
                  value={duration}
                  onChange={(event) => setDuration(event.target.value)}
                  placeholder="3:45"
                  maxLength={5}
                />
                <small>{t('upload.durationHint')}</small>
              </div>
            )}
          </div>

          <fieldset className="cover-field">
            <legend>{t('upload.cover')}</legend>
            <div className="cover-grid">
              {COVERS.map((cover) => (
                <button
                  type="button"
                  key={cover}
                  className={`cover-option ${thumb === cover ? 'active' : ''}`}
                  onClick={() => setThumb(cover)}
                  aria-label={cover.split('/').pop()?.replace('.jpg', '') ?? cover}
                  aria-pressed={thumb === cover}
                >
                  <img src={cover} alt="" />
                  {thumb === cover && (
                    <span className="cover-check"><Icon name="check" size={13} /></span>
                  )}
                </button>
              ))}
            </div>
          </fieldset>

          {error && <p className="form-error" role="alert">{error}</p>}

          <div className="upload-submit-row">
            <button type="submit" className="btn btn-pink btn-big" disabled={busy}>
              <Icon name="upload" size={15} /> {t('upload.publish')}
            </button>
            <span className="upload-submit-note">{t('auth.demoHint')}</span>
          </div>
        </form>

        <aside className="sidebar upload-aside">
          <section className="side-box upload-preview-box">
            <div className="side-box-head side-head-green">
              <h2>{t('upload.preview')}</h2>
            </div>
            <div className="upload-preview-body">
              <div className="upload-preview-card">
                <div className="upload-preview-thumb">
                  <img src={thumb} alt="" />
                  {type === 'image' ? (
                    <span className="type-badge"><Icon name="camera" size={11} /></span>
                  ) : (
                    <span className="duration-badge">{formatClock(previewDuration)}</span>
                  )}
                </div>
                <strong>{title.trim() || t('upload.untitled')}</strong>
                <a href={`#/profile/${currentUser.username}`} className="upload-preview-author">
                  <Avatar user={currentUser} size={20} /> {currentUser.name}
                </a>
                <small>{t(`categories.${category}` as TKey)}</small>
              </div>
              <p className="upload-preview-desc">{description.trim() || t('upload.descriptionPlaceholder')}</p>
            </div>
          </section>

          <section className="side-box upload-tips">
            <div className="side-box-head side-head-pink">
              <h2>{t('upload.tipTitle')}</h2>
            </div>
            <ol>
              <li>{t('upload.tip1')}</li>
              <li>{t('upload.tip2')}</li>
              <li>{t('upload.tip3')}</li>
            </ol>
          </section>
        </aside>
      </div>
    </div>
  );
}
