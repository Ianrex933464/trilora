import { useEffect, useState, type FormEvent } from 'react';
import { formatCount } from '../i18n';
import { navigate } from '../router';
import { useStore } from '../store';
import type { Group, User } from '../types';
import { Icon } from '../components/Icons';
import { MediaCard } from '../components/Media';
import { CommunitySidebar } from '../components/Sidebar';
import { Avatar, VipBadge } from '../components/ui';

type SearchType = 'all' | 'video' | 'music' | 'images' | 'people' | 'groups';

const SEARCH_TABS: { key: SearchType; labelKey: 'search.tabAll' | 'search.video' | 'search.music' | 'search.images' | 'search.tabPeople' | 'search.tabGroups' }[] = [
  { key: 'all', labelKey: 'search.tabAll' },
  { key: 'video', labelKey: 'search.video' },
  { key: 'music', labelKey: 'search.music' },
  { key: 'images', labelKey: 'search.images' },
  { key: 'people', labelKey: 'search.tabPeople' },
  { key: 'groups', labelKey: 'search.tabGroups' },
];

const POPULAR = ['pisici', 'folk', 'București', 'sarmale', 'rock', 'toamnă', 'Bucegi', 'cozonac'];

function isSearchType(value: string | null): value is SearchType {
  return value !== null && ['all', 'video', 'music', 'images', 'people', 'groups'].includes(value);
}

function MemberCard({ user }: { user: User }) {
  const { currentUser, L, t, toggleFollow } = useStore();
  const isSelf = currentUser?.id === user.id;
  const isFollowing = Boolean(currentUser?.following.includes(user.id));
  return (
    <article className="member-card">
      <a href={`#/profile/${user.username}`} className="member-card-avatar" aria-label={user.name}>
        <Avatar user={user} size={52} />
      </a>
      <div className="member-card-body">
        <div className="member-card-name">
          <a href={`#/profile/${user.username}`}>{user.name}</a>
          {user.vip && <VipBadge />}
        </div>
        <span className="member-card-handle">@{user.username} · {user.location}</span>
        <p>{L(user.bio)}</p>
        <div className="member-card-stats">
          <span><strong>{user.followers.length}</strong> {t('profile.followers')}</span>
          <span><strong>{user.following.length}</strong> {t('profile.following')}</span>
        </div>
      </div>
      {!isSelf && (
        <button
          type="button"
          className={`btn btn-small ${isFollowing ? 'btn-ghost' : 'btn-primary'}`}
          onClick={() => toggleFollow(user.id)}
        >
          <Icon name={isFollowing ? 'check' : 'plus'} size={12} />
          {isFollowing ? t('profile.followingBtn') : t('profile.followBtn')}
        </button>
      )}
    </article>
  );
}

function GroupCard({ group }: { group: Group }) {
  const { currentUser, L, t, toggleGroup } = useStore();
  const isMember = Boolean(currentUser && group.members.includes(currentUser.id));
  return (
    <article className="group-card">
      <a href="#/groups" className="group-card-cover" aria-label={L(group.name)}>
        <img src={group.thumb} alt="" loading="lazy" />
        <span className="group-card-tag">{L(group.category)}</span>
      </a>
      <div className="group-card-body">
        <h3><a href="#/groups">{L(group.name)}</a></h3>
        <p>{L(group.description)}</p>
        <div className="group-card-foot">
          <span><Icon name="users" size={12} /> {t('groups.membersCount', { n: formatCount(group.memberCount) })}</span>
          <button
            type="button"
            className={`btn btn-small ${isMember ? 'btn-ghost' : 'btn-primary'}`}
            onClick={() => toggleGroup(group.id)}
          >
            <Icon name={isMember ? 'check' : 'plus'} size={12} />
            {isMember ? t('groups.joined') : t('groups.join')}
          </button>
        </div>
      </div>
    </article>
  );
}

export function SearchPage({ query, type }: { query: string; type: string | null }) {
  const { state, search, t } = useStore();
  const activeType: SearchType = isSearchType(type) ? type : 'all';
  const [draft, setDraft] = useState(query);

  useEffect(() => {
    setDraft(query);
  }, [query]);

  const q = query.trim();
  const results = search(q);
  const mediaResults = results.media.filter((item) => {
    if (activeType === 'video') return item.type === 'video';
    if (activeType === 'music') return item.type === 'music';
    if (activeType === 'images') return item.type === 'image';
    if (activeType === 'people' || activeType === 'groups') return false;
    return true;
  });
  const showPeople = activeType === 'all' || activeType === 'people';
  const showGroups = activeType === 'all' || activeType === 'groups';
  const showMedia = activeType !== 'people' && activeType !== 'groups';
  const totalFound = results.media.length + results.users.length + results.groups.length;
  const countFor = (key: SearchType): number => {
    if (key === 'all') return totalFound;
    if (key === 'video') return results.media.filter((item) => item.type === 'video').length;
    if (key === 'music') return results.media.filter((item) => item.type === 'music').length;
    if (key === 'images') return results.media.filter((item) => item.type === 'image').length;
    if (key === 'people') return results.users.length;
    return results.groups.length;
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const clean = draft.trim();
    if (!clean) {
      navigate('/search');
      return;
    }
    const params = new URLSearchParams({ q: clean });
    if (activeType !== 'all') params.set('type', activeType);
    navigate(`/search?${params.toString()}`);
  };

  const tabHref = (key: SearchType): string => {
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (key !== 'all') params.set('type', key);
    const qs = params.toString();
    return `#/search${qs ? `?${qs}` : ''}`;
  };

  const topMedia = [...state.media].sort((a, b) => b.views - a.views).slice(0, 8);

  return (
    <div className="sheet search-sheet">
      <div className="search-hero">
        <div className="search-hero-text">
          <div className="breadcrumb">
            <a href="#/">{t('nav.home')}</a>
            <span aria-hidden="true">/</span>
            <span>{t('search.title')}</span>
          </div>
          <h1>{q ? t('search.resultsFor', { q }) : t('search.title')}</h1>
          <p>{t('search.subtitle')}</p>
        </div>
        <span className="search-hero-icon" aria-hidden="true"><Icon name="search" size={34} /></span>
      </div>

      <form className="search-page-form" onSubmit={submit} role="search">
        <input
          type="search"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder={t('search.placeholder')}
          aria-label={t('search.placeholder')}
        />
        <button type="submit" className="btn btn-primary">
          <Icon name="search" size={14} /> {t('search.button')}
        </button>
      </form>

      {!q ? (
        <div className="search-layout">
          <div className="main-col">
            <div className="search-discovery">
              <h2>{t('search.popular')}</h2>
              <div className="popular-chips">
                {POPULAR.map((term) => (
                  <a key={term} href={`#/search?q=${encodeURIComponent(term)}`} className="popular-chip">
                    <Icon name="search" size={11} /> {term}
                  </a>
                ))}
              </div>
            </div>
            <div className="section-head">
              <h2>{t('home.quickPick')}</h2>
            </div>
            <div className="media-grid media-grid-4">
              {topMedia.map((item) => (
                <MediaCard item={item} key={item.id} />
              ))}
            </div>
          </div>
          <CommunitySidebar />
        </div>
      ) : (
        <div className="search-layout">
          <div className="main-col">
            <div className="pill-tabs search-tabs" role="tablist" aria-label={t('search.title')}>
              {SEARCH_TABS.map((tab) => (
                <a
                  key={tab.key}
                  href={tabHref(tab.key)}
                  role="tab"
                  aria-selected={activeType === tab.key}
                  className={`pill-tab ${activeType === tab.key ? 'active' : ''}`}
                >
                  {t(tab.labelKey)} <span className="pill-count">{countFor(tab.key)}</span>
                </a>
              ))}
            </div>

            {totalFound === 0 && (
              <div className="empty-box search-empty">
                <span className="empty-icon"><Icon name="search" size={30} /></span>
                <h2>{t('search.noResults', { q })}</h2>
                <p>{t('search.noResultsHint')}</p>
                <div className="popular-chips">
                  {POPULAR.slice(0, 5).map((term) => (
                    <a key={term} href={`#/search?q=${encodeURIComponent(term)}`} className="popular-chip">
                      {term}
                    </a>
                  ))}
                </div>
              </div>
            )}

            {showMedia && mediaResults.length > 0 && (
              <section className="search-section">
                <div className="section-head">
                  <h2>{t('search.tabMedia')} <span className="count-badge">{mediaResults.length}</span></h2>
                </div>
                <div className="media-grid media-grid-4">
                  {mediaResults.map((item) => (
                    <MediaCard item={item} key={item.id} />
                  ))}
                </div>
              </section>
            )}

            {showMedia && totalFound > 0 && mediaResults.length === 0 && (activeType === 'video' || activeType === 'music' || activeType === 'images') && (
              <div className="empty-box">
                <p>{t('search.noResults', { q })}</p>
              </div>
            )}

            {showPeople && (
              <section className="search-section">
                <div className="section-head">
                  <h2>{t('search.tabPeople')} <span className="count-badge">{results.users.length}</span></h2>
                </div>
                {results.users.length === 0 ? (
                  totalFound > 0 && <p className="search-none">{t('search.noPeople')}</p>
                ) : (
                  <div className="member-list">
                    {results.users.map((user) => (
                      <MemberCard user={user} key={user.id} />
                    ))}
                  </div>
                )}
              </section>
            )}

            {showGroups && (
              <section className="search-section">
                <div className="section-head">
                  <h2>{t('search.tabGroups')} <span className="count-badge">{results.groups.length}</span></h2>
                </div>
                {results.groups.length === 0 ? (
                  totalFound > 0 && <p className="search-none">{t('search.noGroups')}</p>
                ) : (
                  <div className="group-list">
                    {results.groups.map((group) => (
                      <GroupCard group={group} key={group.id} />
                    ))}
                  </div>
                )}
              </section>
            )}
          </div>
          <CommunitySidebar />
        </div>
      )}
    </div>
  );
}
