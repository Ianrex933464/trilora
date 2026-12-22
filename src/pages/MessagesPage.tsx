import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { timeAgo } from '../i18n';
import { navigate } from '../router';
import { useStore } from '../store';
import { Icon } from '../components/Icons';
import { Avatar, VipBadge } from '../components/ui';

export function MessagesPage({ username }: { username?: string }) {
  const {
    state,
    currentUser,
    t,
    L,
    sendMessage,
    markConversationRead,
    openAuth,
    showToast,
  } = useStore();
  const [text, setText] = useState('');
  const [newTo, setNewTo] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);

  const selectedFromRoute = username
    ? state.users.find((user) => user.username.toLowerCase() === username.toLowerCase())
    : undefined;

  const conversations = useMemo(() => {
    if (!currentUser) return [];
    const ids = new Set<string>();
    for (const message of state.messages) {
      if (message.from === currentUser.id) ids.add(message.to);
      if (message.to === currentUser.id) ids.add(message.from);
    }
    return state.users
      .filter((user) => ids.has(user.id) && user.id !== currentUser.id)
      .map((user) => {
        const thread = state.messages
          .filter(
            (message) =>
              (message.from === user.id && message.to === currentUser.id) ||
              (message.from === currentUser.id && message.to === user.id),
          )
          .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
        const last = thread[thread.length - 1];
        const unread = thread.filter((message) => message.from === user.id && !message.read).length;
        return { user, thread, last, unread };
      })
      .sort((a, b) => new Date(b.last?.createdAt ?? 0).getTime() - new Date(a.last?.createdAt ?? 0).getTime());
  }, [state.messages, state.users, currentUser]);

  const selected = selectedFromRoute ?? conversations[0]?.user ?? null;
  const selectedName = selected?.username;

  useEffect(() => {
    if (selectedName) markConversationRead(selectedName);
  }, [selectedName, markConversationRead, currentUser?.id]);

  const thread = useMemo(() => {
    if (!currentUser || !selected) return [];
    return state.messages
      .filter(
        (message) =>
          (message.from === selected.id && message.to === currentUser.id) ||
          (message.from === currentUser.id && message.to === selected.id),
      )
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  }, [state.messages, currentUser, selected]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: 'nearest' });
  }, [thread.length, selected?.id]);

  if (!currentUser) {
    return (
      <div className="sheet">
        <div className="upload-gate">
          <span className="login-prompt-icon"><Icon name="message" size={28} /></span>
          <h1>{t('messages.loginTitle')}</h1>
          <p>{t('messages.loginText')}</p>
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

  const totalUnread = conversations.reduce((sum, conversation) => sum + conversation.unread, 0);
  const existingIds = new Set(conversations.map((conversation) => conversation.user.id));
  const newCandidates = state.users.filter((user) => user.id !== currentUser.id && !existingIds.has(user.id));

  const submitMessage = (event: FormEvent) => {
    event.preventDefault();
    if (!selected) return;
    if (sendMessage(selected.username, text)) {
      setText('');
      showToast(t('messages.sent'));
    }
  };

  const startConversation = (value: string) => {
    setNewTo(value);
    if (value) navigate(`/messages/${value}`);
  };

  return (
    <div className="sheet messages-sheet">
      <div className="messages-head">
        <div>
          <div className="breadcrumb">
            <a href="#/">{t('nav.home')}</a>
            <span aria-hidden="true">/</span>
            <span>{t('messages.title')}</span>
          </div>
          <h1>{t('messages.title')}</h1>
          <p>{t('messages.subtitle')}</p>
        </div>
        <div className="messages-head-badge">
          <Icon name="mail" size={26} />
          {totalUnread > 0 && <span>{t('messages.unread', { n: totalUnread })}</span>}
        </div>
      </div>

      <div className="messages-layout">
        <aside className="messages-inbox" aria-label={t('messages.inbox')}>
          <div className="inbox-head">
            <h2>{t('messages.inbox')}</h2>
            {totalUnread > 0 && <span className="inbox-unread">{totalUnread}</span>}
          </div>

          {conversations.length === 0 ? (
            <p className="inbox-empty">{t('messages.empty')}</p>
          ) : (
            <nav className="conversation-list" aria-label={t('messages.inbox')}>
              {conversations.map(({ user, last, unread }) => (
                <a
                  key={user.id}
                  href={`#/messages/${user.username}`}
                  className={`conversation-item ${selected?.id === user.id ? 'active' : ''}`}
                  aria-current={selected?.id === user.id ? 'page' : undefined}
                >
                  <Avatar user={user} size={38} />
                  <span className="conversation-item-main">
                    <span className="conversation-item-top">
                      <strong>{user.name}</strong>
                      {user.vip && <VipBadge />}
                      {last && <time>{timeAgo(last.createdAt, state.locale)}</time>}
                    </span>
                    <span className="conversation-preview">
                      {last ? `${last.from === currentUser.id ? `${t('messages.send')}: ` : ''}${L(last.text)}` : ''}
                    </span>
                  </span>
                  {unread > 0 && <span className="conversation-unread">{unread}</span>}
                </a>
              ))}
            </nav>
          )}

          {newCandidates.length > 0 && (
            <div className="new-conversation">
              <label htmlFor="new-conversation-select">{t('messages.new')}</label>
              <select id="new-conversation-select" value={newTo} onChange={(event) => startConversation(event.target.value)}>
                <option value="">{t('messages.pickMember')}</option>
                {newCandidates.map((user) => (
                  <option key={user.id} value={user.username}>
                    {user.name} (@{user.username})
                  </option>
                ))}
              </select>
            </div>
          )}
        </aside>

        <section className="conversation" aria-label={selected ? t('messages.conversationWith', { name: selected.name }) : t('messages.select')}>
          {selected ? (
            <>
              <header className="conversation-head">
                <a href={`#/profile/${selected.username}`} aria-label={selected.name}>
                  <Avatar user={selected} size={42} />
                </a>
                <div className="conversation-head-info">
                  <a href={`#/profile/${selected.username}`}>
                    {selected.name} {selected.vip && <VipBadge />}
                  </a>
                  <span>@{selected.username} · {selected.location}</span>
                </div>
                <a className="btn btn-ghost btn-small" href={`#/profile/${selected.username}`}>
                  <Icon name="user" size={12} /> {t('nav.profile')}
                </a>
              </header>

              <div className="conversation-body">
                {thread.length === 0 ? (
                  <div className="conversation-empty">
                    <Icon name="message" size={26} />
                    <p>{t('messages.emptyThread')}</p>
                  </div>
                ) : (
                  thread.map((message) => {
                    const mine = message.from === currentUser.id;
                    const author = state.users.find((user) => user.id === message.from);
                    return (
                      <div key={message.id} className={`bubble-row ${mine ? 'mine' : 'theirs'}`}>
                        {!mine && author && <Avatar user={author} size={28} />}
                        <div className="bubble-wrap">
                          <div className="bubble-meta">
                            <strong>{mine ? currentUser.name : author?.name ?? 'TRILORA'}</strong>
                            <time>{timeAgo(message.createdAt, state.locale)}</time>
                          </div>
                          <div className="bubble">{L(message.text)}</div>
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={bottomRef} />
              </div>

              <form className="conversation-form" onSubmit={submitMessage}>
                <textarea
                  value={text}
                  onChange={(event) => setText(event.target.value)}
                  placeholder={t('messages.placeholder')}
                  rows={2}
                  maxLength={600}
                  aria-label={t('messages.placeholder')}
                />
                <button type="submit" className="btn btn-pink">
                  <Icon name="message" size={13} /> {t('messages.send')}
                </button>
              </form>
            </>
          ) : (
            <div className="conversation-placeholder">
              <span className="empty-icon"><Icon name="message" size={32} /></span>
              <h2>{t('messages.select')}</h2>
              <p>{t('messages.selectText')}</p>
              {newCandidates.length > 0 && (
                <a className="btn btn-primary" href={`#/messages/${newCandidates[0].username}`}>
                  <Icon name="plus" size={13} /> {t('messages.new')}
                </a>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
