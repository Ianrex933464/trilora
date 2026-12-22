import { useMemo, useState } from 'react';
import { formatCount } from '../i18n';
import { useStore } from '../store';
import { Icon } from '../components/Icons';
import { CommunitySidebar } from '../components/Sidebar';
import { Avatar, PixelPal, VipBadge } from '../components/ui';

export function MembersPage() {
  const { state, currentUser, L, t, toggleFollow } = useStore();
  const [sort, setSort] = useState<'active' | 'newest'>('active');

  const members = useMemo(() => {
    const list = [...state.users];
    if (sort === 'newest') {
      list.sort((a, b) => new Date(b.joined).getTime() - new Date(a.joined).getTime());
    } else {
      list.sort((a, b) => b.followers.length - a.followers.length || a.name.localeCompare(b.name));
    }
    return list;
  }, [state.users, sort]);

  return (
    <div className="sheet members-sheet">
      <div className="page-hero page-hero-members">
        <div className="page-hero-text">
          <div className="breadcrumb">
            <a href="#/">{t('nav.home')}</a>
            <span aria-hidden="true">/</span>
            <span>{t('members.title')}</span>
          </div>
          <h1>{t('members.title')}</h1>
          <p>{t('members.subtitle')}</p>
        </div>
        <span className="page-hero-pal" aria-hidden="true"><PixelPal variant="green" /></span>
      </div>

      <div className="page-layout">
        <div className="main-col">
          <div className="list-toolbar">
            <span>{t('category.shown', { n: members.length, sort: t(sort === 'active' ? 'members.sortActive' : 'members.sortNewest') })}</span>
            <label className="sort-select">
              <span>{t('sort.label')}:</span>
              <select value={sort} onChange={(event) => setSort(event.target.value as 'active' | 'newest')}>
                <option value="active">{t('members.sortActive')}</option>
                <option value="newest">{t('members.sortNewest')}</option>
              </select>
            </label>
          </div>

          <div className="member-list member-list-page">
            {members.map((user, index) => {
              const isSelf = currentUser?.id === user.id;
              const isFollowing = Boolean(currentUser?.following.includes(user.id));
              return (
                <article className="member-card" key={user.id}>
                  <span className="member-rank">{String(index + 1).padStart(2, '0')}</span>
                  <a href={`#/profile/${user.username}`} className="member-card-avatar" aria-label={user.name}>
                    <Avatar user={user} size={56} />
                  </a>
                  <div className="member-card-body">
                    <div className="member-card-name">
                      <a href={`#/profile/${user.username}`}>{user.name}</a>
                      {user.vip && <VipBadge />}
                    </div>
                    <span className="member-card-handle">
                      @{user.username} · {user.location} · {t('members.since', { year: new Date(user.joined).getFullYear() })}
                    </span>
                    <p>{L(user.bio)}</p>
                    <div className="member-card-stats">
                      <span><strong>{user.followers.length}</strong> {t('profile.followers')}</span>
                      <span><strong>{user.following.length}</strong> {t('profile.following')}</span>
                    </div>
                  </div>
                  <div className="member-card-actions">
                    {!isSelf ? (
                      <>
                        <button
                          type="button"
                          className={`btn btn-small ${isFollowing ? 'btn-ghost' : 'btn-primary'}`}
                          onClick={() => toggleFollow(user.id)}
                        >
                          <Icon name={isFollowing ? 'check' : 'plus'} size={12} />
                          {isFollowing ? t('profile.followingBtn') : t('profile.followBtn')}
                        </button>
                        <a className="btn btn-ghost btn-small" href={`#/messages/${user.username}`}>
                          <Icon name="message" size={12} /> {t('profile.messageBtn')}
                        </a>
                      </>
                    ) : (
                      <a className="btn btn-ghost btn-small" href={`#/profile/${user.username}`}>
                        <Icon name="user" size={12} /> {t('nav.profile')}
                      </a>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
        <CommunitySidebar />
      </div>
    </div>
  );
}

export function GroupsPage() {
  const { state, currentUser, L, t, toggleGroup } = useStore();
  const [category, setCategory] = useState('all');

  const categories = Array.from(new Set(state.groups.map((group) => group.category.en)));
  const filtered = category === 'all' ? state.groups : state.groups.filter((group) => group.category.en === category);
  const sorted = [...filtered].sort((a, b) => b.memberCount - a.memberCount);

  return (
    <div className="sheet groups-sheet">
      <div className="page-hero page-hero-groups">
        <div className="page-hero-text">
          <div className="breadcrumb">
            <a href="#/">{t('nav.home')}</a>
            <span aria-hidden="true">/</span>
            <span>{t('groups.title')}</span>
          </div>
          <h1>{t('groups.title')}</h1>
          <p>{t('groups.subtitle')}</p>
        </div>
        <span className="page-hero-pal" aria-hidden="true"><PixelPal variant="pink" /></span>
      </div>

      <div className="page-layout">
        <div className="main-col">
          <div className="list-toolbar">
            <div className="pill-tabs" role="group" aria-label={t('upload.category')}>
              <button
                type="button"
                className={`pill-tab ${category === 'all' ? 'active' : ''}`}
                onClick={() => setCategory('all')}
              >
                {t('categories.all')}
              </button>
              {categories.map((key) => {
                const sample = state.groups.find((group) => group.category.en === key);
                return (
                  <button
                    key={key}
                    type="button"
                    className={`pill-tab ${category === key ? 'active' : ''}`}
                    onClick={() => setCategory(key)}
                  >
                    {sample ? L(sample.category) : key}
                  </button>
                );
              })}
            </div>
            <span className="list-count">{sorted.length}</span>
          </div>

          <div className="group-list group-list-page">
            {sorted.map((group) => {
              const isMember = Boolean(currentUser && group.members.includes(currentUser.id));
              const memberUsers = group.members
                .map((id) => state.users.find((user) => user.id === id))
                .filter((user): user is NonNullable<typeof user> => Boolean(user));
              return (
                <article className="group-card group-card-page" key={group.id}>
                  <div className="group-card-cover">
                    <img src={group.thumb} alt="" loading="lazy" />
                    <span className="group-card-tag">{L(group.category)}</span>
                  </div>
                  <div className="group-card-body">
                    <h3>{L(group.name)}</h3>
                    <p>{L(group.description)}</p>
                    <div className="group-members-row">
                      <span className="group-avatar-stack">
                        {memberUsers.slice(0, 5).map((user) => (
                          <Avatar key={user.id} user={user} size={24} />
                        ))}
                      </span>
                      <span className="group-member-count">
                        <Icon name="users" size={12} /> {t('groups.membersCount', { n: formatCount(group.memberCount) })}
                      </span>
                    </div>
                    <div className="group-card-foot">
                      <span className="group-extra">
                        {t('search.groups')} · {L({ en: 'since 2008', ro: 'din 2008' })}
                      </span>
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
            })}
          </div>
        </div>
        <CommunitySidebar />
      </div>
    </div>
  );
}
