import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ApiError, chatApi, friendsApi } from '../api';
import {
  ConfirmDialog,
  EmptyState,
  Loading,
  Notice,
  PageHead,
  Segmented,
  UserAvatar,
} from '../components/Bits';
import { SfIcon } from '../components/SfIcon';
import { useAuth } from '../context/AuthContext';
import { useNotifications } from '../context/NotificationContext';
import { cn, formatClock, presenceText, timeAgo } from '../lib/game';
import type { ChatMessage, Conversation, FriendEntry, User } from '../types';

type Tab = 'messages' | 'friends';

type SearchUser = User & { relation: string; friendshipId: string | null };

export function ChatPage() {
  const { user } = useAuth();
  const { refreshNotifications } = useNotifications();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeId = searchParams.get('userId') || '';
  const [tab, setTab] = useState<Tab>('messages');
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [partner, setPartner] = useState<User | null>(null);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [friends, setFriends] = useState<FriendEntry[]>([]);
  const [incoming, setIncoming] = useState<{ id: string; user: User; createdAt: number }[]>([]);
  const [outgoing, setOutgoing] = useState<{ id: string; user: User }[]>([]);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchUser[]>([]);
  const [searching, setSearching] = useState(false);
  const [removeTarget, setRemoveTarget] = useState<FriendEntry | null>(null);
  const [busy, setBusy] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const loadConversations = useCallback(async () => {
    try {
      const data = await chatApi.conversations();
      setConversations(data.conversations);
    } catch {
      // 列表轮询失败时保持现状
    } finally {
      setLoading(false);
    }
  }, []);

  const loadFriends = useCallback(async () => {
    try {
      const [list, requests] = await Promise.all([friendsApi.list(), friendsApi.requests()]);
      setFriends(list.friends);
      setIncoming(requests.incoming);
      setOutgoing(requests.outgoing);
    } catch (error) {
      if (error instanceof ApiError) setNotice({ type: 'error', text: error.message });
    }
  }, []);

  useEffect(() => {
    loadConversations();
    const timer = window.setInterval(loadConversations, 3000);
    return () => window.clearInterval(timer);
  }, [loadConversations]);

  useEffect(() => {
    loadFriends();
  }, [loadFriends]);

  useEffect(() => {
    if (!activeId) {
      setMessages([]);
      setPartner(null);
      return;
    }
    let alive = true;
    const fetchThread = async () => {
      try {
        const data = await chatApi.messages(activeId);
        if (!alive) return;
        setMessages(data.messages);
        setPartner(data.partner);
        refreshNotifications();
      } catch (error) {
        if (alive && error instanceof ApiError && error.status !== 401) {
          setNotice({ type: 'error', text: error.message });
        }
      }
    };
    fetchThread();
    const timer = window.setInterval(fetchThread, 3000);
    return () => {
      alive = false;
      window.clearInterval(timer);
    };
  }, [activeId, refreshNotifications]);

  useEffect(() => {
    if (bottomRef.current) {
      bottomRef.current.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [messages.length]);

  const openChat = (id: string) => {
    setSearchParams({ userId: id });
    setTab('messages');
  };

  const send = async (event: FormEvent) => {
    event.preventDefault();
    if (!activeId || !draft.trim()) return;
    const content = draft.trim();
    setDraft('');
    try {
      const data = await chatApi.send(activeId, content);
      setMessages((prev) => [...prev, data.message]);
      await loadConversations();
    } catch (error) {
      setDraft(content);
      setNotice({ type: 'error', text: error instanceof ApiError ? error.message : '发送失败' });
    }
  };

  const search = async (event?: FormEvent) => {
    event?.preventDefault();
    if (!query.trim()) {
      setResults([]);
      return;
    }
    setSearching(true);
    try {
      const data = await friendsApi.search(query.trim());
      setResults(data.users);
    } catch (error) {
      setNotice({ type: 'error', text: error instanceof ApiError ? error.message : '搜索失败' });
    } finally {
      setSearching(false);
    }
  };

  const addFriend = async (id: string) => {
    setBusy(true);
    try {
      const data = await friendsApi.request(id);
      setNotice({ type: 'success', text: data.message });
      setResults((prev) =>
        prev.map((item) => (item.id === id ? { ...item, relation: 'pending-out' } : item)),
      );
      await loadFriends();
    } catch (error) {
      setNotice({ type: 'error', text: error instanceof ApiError ? error.message : '操作失败' });
    } finally {
      setBusy(false);
    }
  };

  const respond = async (id: string, action: 'accept' | 'reject') => {
    setBusy(true);
    try {
      const data = await friendsApi.respond(id, action);
      setNotice({ type: 'success', text: data.message });
      await loadFriends();
    } catch (error) {
      setNotice({ type: 'error', text: error instanceof ApiError ? error.message : '操作失败' });
    } finally {
      setBusy(false);
    }
  };

  const removeFriend = async () => {
    if (!removeTarget) return;
    setBusy(true);
    try {
      const data = await friendsApi.remove(removeTarget.friendshipId);
      setNotice({ type: 'success', text: data.message });
      setRemoveTarget(null);
      await loadFriends();
    } catch (error) {
      setNotice({ type: 'error', text: error instanceof ApiError ? error.message : '删除失败' });
      setRemoveTarget(null);
    } finally {
      setBusy(false);
    }
  };

  const activeConversation = useMemo(
    () => conversations.find((item) => item.user.id === activeId),
    [conversations, activeId],
  );

  return (
    <div className="page">
      <PageHead
        title="聊天"
        sub="好友私聊、好友申请都在这儿。"
        action={
          <Segmented
            value={tab}
            onChange={setTab}
            options={[
              { value: 'messages', label: '消息' },
              { value: 'friends', label: '好友' },
            ]}
          />
        }
      />

      {notice ? (
        <Notice type={notice.type} onClose={() => setNotice(null)}>
          {notice.text}
        </Notice>
      ) : null}

      {tab === 'messages' ? (
        <div className="chat-shell glass-card">
          <div className={cn('chat-layout', activeId && 'has-thread')}>
            <aside className="conv-pane">
              <div className="conv-list">
                {loading ? (
                  <Loading />
                ) : conversations.length === 0 ? (
                  <EmptyState
                    icon="message"
                    title="还没有会话"
                    desc="去好友页搜索并添加好友，就能开始聊天了。"
                  />
                ) : (
                  conversations.map((conversation) => (
                    <button
                      key={conversation.user.id}
                      type="button"
                      className={cn('conv-item', conversation.user.id === activeId && 'is-active')}
                      onClick={() => openChat(conversation.user.id)}
                    >
                      <UserAvatar
                        avatar={conversation.user.avatar}
                        animal={conversation.user.animal}
                        name={conversation.user.userName}
                        size={40}
                        online={conversation.user.isOnline}
                      />
                      <span className="conv-info">
                        <span className="conv-top">
                          <span className="conv-name">@{conversation.user.userName}</span>
                          <span className="conv-time">{timeAgo(conversation.lastAt)}</span>
                        </span>
                        <span className="conv-top">
                          <span className="conv-preview">
                            {conversation.lastMine ? '我：' : ''}
                            {conversation.lastMessage}
                          </span>
                          {conversation.unread > 0 ? (
                            <span className="conv-unread">{conversation.unread > 99 ? '99+' : conversation.unread}</span>
                          ) : null}
                        </span>
                      </span>
                    </button>
                  ))
                )}
              </div>
            </aside>

            <section className="thread-pane">
              {activeId ? (
                <>
                  <div className="thread-head">
                    <button
                      type="button"
                      className="icon-btn conv-mobile-only"
                      onClick={() => setSearchParams({})}
                      aria-label="返回会话列表"
                    >
                      <SfIcon name="chevron-left" size={20} />
                    </button>
                    <UserAvatar
                      avatar={partner?.avatar}
                      animal={partner?.animal}
                      name={partner?.userName}
                      size={34}
                      online={partner?.isOnline}
                    />
                    <div className="thread-title">
                      <b>@{partner?.userName || activeConversation?.user.userName || '好友'}</b>
                      <span>{partner ? presenceText(partner) : '加载中…'}</span>
                    </div>
                  </div>
                  <div className="messages">
                    {messages.length === 0 ? (
                      <EmptyState icon="message" title="还没有消息" desc="发一句问候，开启这段对话。" />
                    ) : (
                      messages.map((message) => (
                        <div key={message.id} className={cn('msg-row', message.mine && 'mine')}>
                          {!message.mine ? (
                            <UserAvatar
                              avatar={message.sender?.avatar}
                              animal={message.sender?.animal}
                              name={message.sender?.userName}
                              size={28}
                            />
                          ) : null}
                          <span className="bubble">{message.content}</span>
                          <span className="msg-time">{formatClock(message.createdAt)}</span>
                        </div>
                      ))
                    )}
                    <div ref={bottomRef} />
                  </div>
                  <form className="chat-input" onSubmit={send}>
                    <input
                      className="input"
                      value={draft}
                      onChange={(event) => setDraft(event.target.value)}
                      placeholder={`给 @${partner?.userName || '好友'} 发消息…`}
                      maxLength={500}
                    />
                    <button type="submit" className="btn btn-primary" disabled={!draft.trim()}>
                      发送
                    </button>
                  </form>
                </>
              ) : (
                <EmptyState
                  icon="message"
                  title="选择一个会话"
                  desc="手机端会显示会话列表，点开后即可聊天；好友页也可以发起新对话。"
                />
              )}
            </section>
          </div>
        </div>
      ) : (
        <div className="chat-shell glass-card" style={{ display: 'flex', flexDirection: 'column', height: 'min(68dvh, 660px)' }}>
          <div className="friend-search">
            <form className="inline-form" onSubmit={search}>
              <input
                className="input"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="搜索用户，@ 开头优先匹配自定义 ID"
              />
              <button type="submit" className="btn btn-sm" disabled={searching}>
                <SfIcon name="search" size={15} />
                搜索
              </button>
            </form>
            {results.length > 0 ? (
              <div className="stack" style={{ maxHeight: 180, overflowY: 'auto' }}>
                {results.map((item) => (
                  <div key={item.id} className="friend-row">
                    <UserAvatar
                      avatar={item.avatar}
                      animal={item.animal}
                      name={item.userName}
                      size={34}
                      online={item.isOnline}
                    />
                    <div className="row-main">
                      <p className="row-title">@{item.userName}</p>
                      <p className="row-sub">
                        {item.username} · {presenceText(item)}
                      </p>
                    </div>
                    <div className="friend-actions">
                      {item.relation === 'friend' ? (
                        <button type="button" className="btn btn-sm" onClick={() => openChat(item.id)}>
                          发消息
                        </button>
                      ) : item.relation === 'pending-out' ? (
                        <span className="tag">已发送</span>
                      ) : item.relation === 'pending-in' ? (
                        <span className="tag warning">待处理</span>
                      ) : (
                        <button
                          type="button"
                          className="btn btn-sm btn-primary"
                          onClick={() => addFriend(item.id)}
                          disabled={busy}
                        >
                          加好友
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : null}
          </div>

          <div className="friend-list">
            {incoming.length > 0 ? (
              <div style={{ marginBottom: 10 }}>
                <p className="field-label" style={{ padding: '6px 4px' }}>
                  好友申请
                </p>
                {incoming.map((request) => (
                  <div key={request.id} className="friend-row">
                    <UserAvatar
                      avatar={request.user?.avatar}
                      animal={request.user?.animal}
                      name={request.user?.userName}
                      size={34}
                    />
                    <div className="row-main">
                      <p className="row-title">@{request.user?.userName}</p>
                      <p className="row-sub">{timeAgo(request.createdAt)} 申请加你为好友</p>
                    </div>
                    <div className="friend-actions">
                      <button
                        type="button"
                        className="btn btn-sm btn-primary"
                        onClick={() => respond(request.id, 'accept')}
                        disabled={busy}
                      >
                        接受
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm btn-ghost"
                        onClick={() => respond(request.id, 'reject')}
                        disabled={busy}
                      >
                        拒绝
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : null}

            <p className="field-label" style={{ padding: '6px 4px' }}>
              我的好友（{friends.length}）
            </p>
            {friends.length === 0 ? (
              <EmptyState icon="users" title="还没有好友" desc="搜索用户名或自定义 ID，向对方发送好友申请。" />
            ) : (
              friends.map((entry) => (
                <div key={entry.friendshipId} className="friend-row">
                  <UserAvatar
                    avatar={entry.user.avatar}
                    animal={entry.user.animal}
                    name={entry.user.userName}
                    size={38}
                    online={entry.user.isOnline}
                  />
                  <div className="row-main">
                    <p className="row-title">
                      @{entry.user.userName}
                      {entry.isSystem ? <span className="tag warning">管理员好友</span> : null}
                    </p>
                    <p className="row-sub">
                      {entry.user.username} · {presenceText(entry.user)}
                    </p>
                  </div>
                  <div className="friend-actions">
                    <button type="button" className="btn btn-sm" onClick={() => openChat(entry.user.id)}>
                      发消息
                    </button>
                    <button
                      type="button"
                      className="icon-btn"
                      disabled={entry.isSystem}
                      onClick={() => setRemoveTarget(entry)}
                      aria-label="删除好友"
                    >
                      <SfIcon name="trash" size={17} />
                    </button>
                  </div>
                </div>
              ))
            )}

            {outgoing.length > 0 ? (
              <p className="form-hint" style={{ padding: '10px 4px' }}>
                已发出 {outgoing.length} 条申请，等待对方处理。
              </p>
            ) : null}
          </div>
        </div>
      )}

      <p className="tiny muted" style={{ textAlign: 'center' }}>
        消息每 3 秒自动刷新 · 管理员与你自动互为好友，且不可删除
      </p>

      <ConfirmDialog
        open={Boolean(removeTarget)}
        title="删除好友"
        desc={removeTarget ? `删除后与 @${removeTarget.user.userName} 的聊天记录仍会保留在会话列表。` : undefined}
        confirmText="删除好友"
        danger
        busy={busy}
        onCancel={() => setRemoveTarget(null)}
        onConfirm={removeFriend}
      />
    </div>
  );
}
