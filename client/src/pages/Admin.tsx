import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Navigate } from 'react-router-dom';
import { adminApi, ApiError, gameApi } from '../api';
import {
  ConfirmDialog,
  EmptyState,
  Loading,
  Modal,
  Notice,
  PageHead,
  RarityBadge,
  Segmented,
  UserAvatar,
} from '../components/Bits';
import { SfIcon } from '../components/SfIcon';
import { useAuth } from '../context/AuthContext';
import { ANIMALS, cn, formatCoins, timeAgo } from '../lib/game';
import type { Item, Skill, User } from '../types';

type Tab = 'users' | 'items' | 'skills' | 'passwords';

interface AdminUser extends User {
  inventoryCount?: number;
  isAdminFriend?: boolean;
}

interface PasswordRequest {
  id: string;
  username: string;
  pickupCode: string;
  note: string;
  status: string;
  rejectReason: string | null;
  createdAt: number;
  user: User;
}

interface Stats {
  users: number;
  inventory: number;
  listings: number;
  battles: number;
  pendingSkills: number;
  pendingPasswords: number;
}

const STATUS_TEXT: Record<string, string> = {
  pending: '待审核',
  approved: '已通过',
  rejected: '已驳回',
  completed: '已完成',
};

export function AdminPage() {
  const { user } = useAuth();
  const [tab, setTab] = useState<Tab>('users');
  const [stats, setStats] = useState<Stats | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [inventory, setInventory] = useState<Item[]>([]);
  const [skills, setSkills] = useState<Skill[]>([]);
  const [requests, setRequests] = useState<PasswordRequest[]>([]);
  const [templates, setTemplates] = useState<{ key: string; name: string; rarity: string }[]>([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [addOpen, setAddOpen] = useState(false);
  const [addForm, setAddForm] = useState({ username: '', password: '', userName: '', animal: 'fox', coins: 100 });
  const [rewardTarget, setRewardTarget] = useState<AdminUser | null>(null);
  const [rewardForm, setRewardForm] = useState({ coins: 0, templateKey: '', quantity: 1 });
  const [listTarget, setListTarget] = useState<Item | null>(null);
  const [listPrice, setListPrice] = useState('');
  const [rejectTarget, setRejectTarget] = useState<PasswordRequest | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [confirmState, setConfirmState] = useState<
    | { type: 'ban' | 'unban' | 'deleteUser'; id: string; label: string }
    | { type: 'deleteItem'; id: string; label: string }
    | null
  >(null);

  const loadAll = useCallback(async (search = '') => {
    try {
      const [statsData, userData, itemData, skillData, requestData, templateData] = await Promise.all([
        adminApi.stats(),
        adminApi.users(search),
        adminApi.inventory(),
        adminApi.skills(),
        adminApi.passwordRequests(),
        gameApi.templates(),
      ]);
      setStats(statsData);
      setUsers(userData.users);
      setInventory(itemData.items);
      setSkills(skillData.skills);
      setRequests(requestData.requests);
      setTemplates(templateData.templates);
    } catch (error) {
      setNotice({ type: 'error', text: error instanceof ApiError ? error.message : '加载失败' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  if (!user) return null;
  if (!user.isAdmin) return <Navigate to="/" replace />;

  const searchUsers = async (event: FormEvent) => {
    event.preventDefault();
    try {
      const data = await adminApi.users(query.trim());
      setUsers(data.users);
    } catch (error) {
      setNotice({ type: 'error', text: error instanceof ApiError ? error.message : '搜索失败' });
    }
  };

  const createUser = async () => {
    setBusy(true);
    try {
      const data = await adminApi.createUser({
        username: addForm.username,
        password: addForm.password,
        userName: addForm.userName || undefined,
        animal: addForm.animal,
        coins: Number(addForm.coins),
      });
      setNotice({ type: 'success', text: data.message });
      setAddOpen(false);
      setAddForm({ username: '', password: '', userName: '', animal: 'fox', coins: 100 });
      await loadAll(query);
    } catch (error) {
      setNotice({ type: 'error', text: error instanceof ApiError ? error.message : '创建失败' });
    } finally {
      setBusy(false);
    }
  };

  const confirm = async () => {
    if (!confirmState) return;
    setBusy(true);
    try {
      let message = '';
      if (confirmState.type === 'ban' || confirmState.type === 'unban') {
        const data = await adminApi.ban(confirmState.id, confirmState.type === 'ban');
        message = data.message;
      } else if (confirmState.type === 'deleteUser') {
        const data = await adminApi.removeUser(confirmState.id);
        message = data.message;
      } else {
        const data = await adminApi.removeItem(confirmState.id);
        message = data.message;
      }
      setNotice({ type: 'success', text: message });
      setConfirmState(null);
      await loadAll(query);
    } catch (error) {
      setNotice({ type: 'error', text: error instanceof ApiError ? error.message : '操作失败' });
    } finally {
      setBusy(false);
    }
  };

  const reward = async () => {
    if (!rewardTarget) return;
    setBusy(true);
    try {
      const data = await adminApi.reward(rewardTarget.id, {
        coins: Number(rewardForm.coins) || 0,
        templateKey: rewardForm.templateKey || undefined,
        quantity: Number(rewardForm.quantity) || 1,
      });
      setNotice({ type: 'success', text: data.message });
      setRewardTarget(null);
      setRewardForm({ coins: 0, templateKey: '', quantity: 1 });
      await loadAll(query);
    } catch (error) {
      setNotice({ type: 'error', text: error instanceof ApiError ? error.message : '发放失败' });
    } finally {
      setBusy(false);
    }
  };

  const repair = async (item: Item) => {
    setBusy(true);
    try {
      const data = await adminApi.repairItem(item.id);
      setNotice({ type: 'success', text: data.message });
      await loadAll(query);
    } catch (error) {
      setNotice({ type: 'error', text: error instanceof ApiError ? error.message : '修复失败' });
    } finally {
      setBusy(false);
    }
  };

  const listItem = async () => {
    if (!listTarget) return;
    const price = Number(listPrice);
    if (!Number.isInteger(price) || price < 1) {
      setNotice({ type: 'error', text: '价格需为大于 0 的整数' });
      return;
    }
    setBusy(true);
    try {
      const data = await adminApi.listItem(listTarget.id, price);
      setNotice({ type: 'success', text: data.message });
      setListTarget(null);
      setListPrice('');
      await loadAll(query);
    } catch (error) {
      setNotice({ type: 'error', text: error instanceof ApiError ? error.message : '上架失败' });
    } finally {
      setBusy(false);
    }
  };

  const reviewSkill = async (id: string, status: 'approved' | 'rejected') => {
    setBusy(true);
    try {
      const data = await adminApi.reviewSkill(id, status);
      setNotice({ type: 'success', text: data.message });
      await loadAll(query);
    } catch (error) {
      setNotice({ type: 'error', text: error instanceof ApiError ? error.message : '审核失败' });
    } finally {
      setBusy(false);
    }
  };

  const approveRequest = async (id: string) => {
    setBusy(true);
    try {
      const data = await adminApi.approvePassword(id);
      setNotice({ type: 'success', text: data.message });
      await loadAll(query);
    } catch (error) {
      setNotice({ type: 'error', text: error instanceof ApiError ? error.message : '操作失败' });
    } finally {
      setBusy(false);
    }
  };

  const rejectRequest = async () => {
    if (!rejectTarget) return;
    setBusy(true);
    try {
      const data = await adminApi.rejectPassword(rejectTarget.id, rejectReason || '信息不完整');
      setNotice({ type: 'success', text: data.message });
      setRejectTarget(null);
      setRejectReason('');
      await loadAll(query);
    } catch (error) {
      setNotice({ type: 'error', text: error instanceof ApiError ? error.message : '操作失败' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="page">
      <PageHead
        title="管理后台"
        sub="唐城事务，皆在你一念之间。"
        action={<span className="chip">Admin</span>}
      />

      {notice ? (
        <Notice type={notice.type} onClose={() => setNotice(null)}>
          {notice.text}
        </Notice>
      ) : null}

      {loading ? (
        <Loading text="正在查阅唐城卷宗…" />
      ) : (
        <>
          <div className="admin-stats">
            {[
              { label: '玩家', value: stats?.users ?? 0 },
              { label: '文物', value: stats?.inventory ?? 0 },
              { label: '在售', value: stats?.listings ?? 0 },
              { label: '进行中对战', value: stats?.battles ?? 0 },
              { label: '待审技能', value: stats?.pendingSkills ?? 0 },
              { label: '密码申请', value: stats?.pendingPasswords ?? 0 },
            ].map((item) => (
              <div key={item.label} className="admin-stat">
                <b className="tnum">{item.value}</b>
                <span>{item.label}</span>
              </div>
            ))}
          </div>

          <Segmented
            value={tab}
            onChange={setTab}
            options={[
              { value: 'users', label: '用户' },
              { value: 'items', label: '文物' },
              { value: 'skills', label: '技能审核' },
              { value: 'passwords', label: '密码申请' },
            ]}
          />

          {tab === 'users' ? (
            <section className="glass-card admin-panel">
              <div className="admin-filters">
                <form className="inline-form" onSubmit={searchUsers} style={{ flex: 1 }}>
                  <input
                    className="input"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="搜索用户名或自定义 ID"
                  />
                  <button type="submit" className="btn btn-sm">
                    搜索
                  </button>
                </form>
                <button type="button" className="btn btn-sm btn-primary" onClick={() => setAddOpen(true)}>
                  <SfIcon name="plus" size={15} />
                  添加用户
                </button>
              </div>
              <div className="admin-list">
                {users.map((item) => (
                  <div key={item.id} className="admin-item">
                    <div className="admin-item-top">
                      <UserAvatar
                        avatar={item.avatar}
                        animal={item.animal}
                        name={item.userName}
                        size={36}
                        online={item.isOnline}
                      />
                      <div className="admin-item-main">
                        <p className="admin-item-title">
                          @{item.userName}
                          {item.isAdmin ? <span className="tag warning">管理员</span> : null}
                          {item.isBanned ? <span className="tag danger">已封禁</span> : null}
                          {!item.isAdmin && item.isAdminFriend ? <span className="tag">系统好友</span> : null}
                        </p>
                        <p className="admin-item-sub">
                          {item.username} · {formatCoins(item.coins)} 唐币 · 背包 {item.inventoryCount ?? 0} · 胜{' '}
                          {item.wins} 负 {item.losses}
                        </p>
                      </div>
                    </div>
                    <div className="admin-actions">
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() => {
                          setRewardTarget(item);
                          setRewardForm({ coins: 0, templateKey: '', quantity: 1 });
                        }}
                      >
                        <SfIcon name="gift" size={14} />
                        发放奖励
                      </button>
                      {!item.isAdmin ? (
                        <>
                          <button
                            type="button"
                            className="btn btn-sm btn-ghost"
                            onClick={() =>
                              setConfirmState({
                                type: item.isBanned ? 'unban' : 'ban',
                                id: item.id,
                                label: `@${item.userName}`,
                              })
                            }
                          >
                            <SfIcon name="ban" size={14} />
                            {item.isBanned ? '解封' : '封号'}
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-danger"
                            onClick={() =>
                              setConfirmState({ type: 'deleteUser', id: item.id, label: `@${item.userName}` })
                            }
                          >
                            <SfIcon name="trash" size={14} />
                            删除
                          </button>
                        </>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          {tab === 'items' ? (
            <section className="glass-card admin-panel">
              <div className="card-head">
                <h2 className="card-title">
                  <SfIcon name="scroll" size={18} />
                  全部文物（{inventory.length}）
                </h2>
              </div>
              <div className="admin-list">
                {inventory.length === 0 ? <EmptyState icon="scroll" title="还没有文物" /> : null}
                {inventory.map((item) => (
                  <div key={item.id} className="admin-item">
                    <div className="admin-item-top">
                      <span className="setting-icon">
                        <SfIcon name={item.type === '法宝' ? 'sparkle' : 'scroll'} size={17} />
                      </span>
                      <div className="admin-item-main">
                        <p className="admin-item-title">
                          {item.name}
                          <RarityBadge rarity={item.rarity} />
                          {item.isDestroyed ? <span className="tag danger">已损毁</span> : null}
                          {item.identified && !item.isDestroyed ? (
                            <span className="tag success">已鉴定</span>
                          ) : null}
                          {item.listing ? <span className="tag warning">在售 {item.listing.price}</span> : null}
                        </p>
                        <p className="admin-item-sub">
                          持有 @{item.owner?.userName || item.userId} · 估值 {item.identifiedValue} 唐币 ·{' '}
                          {timeAgo(item.createdAt)}
                        </p>
                      </div>
                    </div>
                    <div className="admin-actions">
                      {item.isDestroyed ? (
                        <button type="button" className="btn btn-sm" onClick={() => repair(item)} disabled={busy}>
                          <SfIcon name="refresh" size={14} />
                          修复
                        </button>
                      ) : null}
                      {!item.listing && item.identified && !item.isDestroyed ? (
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => {
                            setListTarget(item);
                            setListPrice(String(item.identifiedValue));
                          }}
                        >
                          <SfIcon name="store" size={14} />
                          上架
                        </button>
                      ) : null}
                      <button
                        type="button"
                        className="btn btn-sm btn-danger"
                        onClick={() => setConfirmState({ type: 'deleteItem', id: item.id, label: item.name })}
                      >
                        <SfIcon name="trash" size={14} />
                        删除
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          {tab === 'skills' ? (
            <section className="glass-card admin-panel">
              <div className="card-head">
                <h2 className="card-title">
                  <SfIcon name="sparkles" size={18} />
                  玩家自创技能（{skills.length}）
                </h2>
              </div>
              <div className="admin-list">
                {skills.length === 0 ? (
                  <EmptyState icon="sparkles" title="暂无提交" desc="玩家在挖宝页提交的技能会出现在这里。" />
                ) : null}
                {skills.map((skill) => (
                  <div key={skill.id} className="admin-item">
                    <div className="admin-item-top">
                      <span className="setting-icon">
                        <SfIcon name={skill.type === 'heal' ? 'heart' : skill.type === 'freeze' ? 'snow' : 'sword'} size={17} />
                      </span>
                      <div className="admin-item-main">
                        <p className="admin-item-title">
                          {skill.name}
                          <span
                            className={cn(
                              'tag',
                              skill.status === 'approved' ? 'success' : skill.status === 'pending' ? 'warning' : 'danger',
                            )}
                          >
                            {STATUS_TEXT[skill.status || 'pending']}
                          </span>
                        </p>
                        <p className="admin-item-sub">
                          @{skill.user?.userName || '未知'} · 伤害 {skill.damage} · 法力 {skill.cost} ·{' '}
                          {skill.desc || '无描述'}
                        </p>
                      </div>
                    </div>
                    {skill.status === 'pending' && skill.id ? (
                      <div className="admin-actions">
                        <button
                          type="button"
                          className="btn btn-sm btn-primary"
                          onClick={() => reviewSkill(skill.id!, 'approved')}
                          disabled={busy}
                        >
                          通过
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-ghost"
                          onClick={() => reviewSkill(skill.id!, 'rejected')}
                          disabled={busy}
                        >
                          驳回
                        </button>
                      </div>
                    ) : null}
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          {tab === 'passwords' ? (
            <section className="glass-card admin-panel">
              <div className="card-head">
                <h2 className="card-title">
                  <SfIcon name="key" size={18} />
                  密码重置申请（{requests.length}）
                </h2>
              </div>
              <div className="admin-list">
                {requests.length === 0 ? <EmptyState icon="key" title="暂无申请" /> : null}
                {requests.map((request) => (
                  <div key={request.id} className="admin-item">
                    <div className="admin-item-top">
                      <UserAvatar
                        avatar={request.user?.avatar}
                        animal={request.user?.animal}
                        name={request.user?.userName}
                        size={34}
                      />
                      <div className="admin-item-main">
                        <p className="admin-item-title">
                          @{request.user?.userName || request.username}
                          <span
                            className={cn(
                              'tag',
                              request.status === 'pending'
                                ? 'warning'
                                : request.status === 'approved' || request.status === 'completed'
                                  ? 'success'
                                  : 'danger',
                            )}
                          >
                            {STATUS_TEXT[request.status] || request.status}
                          </span>
                        </p>
                        <p className="admin-item-sub">
                          取件码 <b>{request.pickupCode}</b> · {timeAgo(request.createdAt)}
                          {request.note ? ` · 备注：${request.note}` : ''}
                          {request.rejectReason ? ` · 驳回原因：${request.rejectReason}` : ''}
                        </p>
                      </div>
                    </div>
                    {request.status === 'pending' ? (
                      <div className="admin-actions">
                        <button
                          type="button"
                          className="btn btn-sm btn-primary"
                          onClick={() => approveRequest(request.id)}
                          disabled={busy}
                        >
                          通过
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-ghost"
                          onClick={() => {
                            setRejectTarget(request);
                            setRejectReason('');
                          }}
                          disabled={busy}
                        >
                          驳回
                        </button>
                      </div>
                    ) : null}
                  </div>
                ))}
              </div>
            </section>
          ) : null}
        </>
      )}

      {/* 添加用户 */}
      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="添加用户"
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setAddOpen(false)} disabled={busy}>
              取消
            </button>
            <button type="button" className="btn btn-primary" onClick={createUser} disabled={busy}>
              创建
            </button>
          </>
        }
      >
        <div className="form">
          <label className="field">
            <span className="field-label">用户名</span>
            <input
              className="input"
              value={addForm.username}
              onChange={(event) => setAddForm({ ...addForm, username: event.target.value })}
              placeholder="2–16 位汉字、字母、数字或下划线"
            />
          </label>
          <label className="field">
            <span className="field-label">自定义 ID（可选）</span>
            <input
              className="input"
              value={addForm.userName}
              onChange={(event) => setAddForm({ ...addForm, userName: event.target.value })}
              placeholder="留空自动生成"
            />
          </label>
          <label className="field">
            <span className="field-label">初始密码</span>
            <input
              className="input"
              value={addForm.password}
              onChange={(event) => setAddForm({ ...addForm, password: event.target.value })}
              placeholder="至少 4 位"
            />
          </label>
          <label className="field">
            <span className="field-label">动物角色</span>
            <select
              className="input"
              value={addForm.animal}
              onChange={(event) => setAddForm({ ...addForm, animal: event.target.value })}
            >
              {ANIMALS.map((animal) => (
                <option key={animal.key} value={animal.key}>
                  {animal.emoji} {animal.name}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span className="field-label">初始唐币</span>
            <input
              className="input"
              type="number"
              min={0}
              max={100000000}
              value={addForm.coins}
              onChange={(event) => setAddForm({ ...addForm, coins: Number(event.target.value) })}
            />
          </label>
        </div>
      </Modal>

      {/* 发放奖励 */}
      <Modal
        open={Boolean(rewardTarget)}
        onClose={() => setRewardTarget(null)}
        title={`发放奖励 · @${rewardTarget?.userName || ''}`}
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setRewardTarget(null)} disabled={busy}>
              取消
            </button>
            <button type="button" className="btn btn-primary" onClick={reward} disabled={busy}>
              发放
            </button>
          </>
        }
      >
        <div className="form">
          <label className="field">
            <span className="field-label">唐币</span>
            <input
              className="input"
              type="number"
              min={0}
              value={rewardForm.coins}
              onChange={(event) => setRewardForm({ ...rewardForm, coins: Number(event.target.value) })}
            />
          </label>
          <label className="field">
            <span className="field-label">指定文物（可选）</span>
            <select
              className="input"
              value={rewardForm.templateKey}
              onChange={(event) => setRewardForm({ ...rewardForm, templateKey: event.target.value })}
            >
              <option value="">不发放文物</option>
              {templates.map((template) => (
                <option key={template.key} value={template.key}>
                  {template.name} · {template.rarity}
                </option>
              ))}
            </select>
          </label>
          {rewardForm.templateKey ? (
            <label className="field">
              <span className="field-label">数量</span>
              <input
                className="input"
                type="number"
                min={1}
                max={50}
                value={rewardForm.quantity}
                onChange={(event) => setRewardForm({ ...rewardForm, quantity: Number(event.target.value) })}
              />
            </label>
          ) : null}
          <p className="form-hint">发放的文物会直接进入玩家背包，并标记为已鉴定。</p>
        </div>
      </Modal>

      {/* 上架文物 */}
      <Modal
        open={Boolean(listTarget)}
        onClose={() => setListTarget(null)}
        title={`上架 · ${listTarget?.name || ''}`}
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setListTarget(null)} disabled={busy}>
              取消
            </button>
            <button type="button" className="btn btn-primary" onClick={listItem} disabled={busy}>
              上架
            </button>
          </>
        }
      >
        <div className="form">
          <label className="field">
            <span className="field-label">售价（唐币）</span>
            <input
              className="input"
              type="number"
              min={1}
              value={listPrice}
              onChange={(event) => setListPrice(event.target.value)}
            />
          </label>
          <p className="form-hint">卖家为文物当前持有者，售出后唐币归其所有。</p>
        </div>
      </Modal>

      {/* 驳回密码申请 */}
      <Modal
        open={Boolean(rejectTarget)}
        onClose={() => setRejectTarget(null)}
        title="驳回申请"
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setRejectTarget(null)} disabled={busy}>
              取消
            </button>
            <button type="button" className="btn btn-danger" onClick={rejectRequest} disabled={busy}>
              确认驳回
            </button>
          </>
        }
      >
        <div className="form">
          <label className="field">
            <span className="field-label">驳回原因</span>
            <input
              className="input"
              value={rejectReason}
              onChange={(event) => setRejectReason(event.target.value)}
              placeholder="例如：无法确认身份"
            />
          </label>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmState)}
        title={
          confirmState?.type === 'deleteUser'
            ? '删除用户'
            : confirmState?.type === 'deleteItem'
              ? '删除文物'
              : confirmState?.type === 'ban'
                ? '封禁账号'
                : '解封账号'
        }
        desc={
          confirmState
            ? confirmState.type === 'deleteUser'
              ? `确定删除 ${confirmState.label} 吗？该账号的背包、挂单、聊天与好友数据都会被清理。`
              : confirmState.type === 'deleteItem'
                ? `确定删除文物「${confirmState.label}」吗？其市场挂单也会一并删除。`
                : confirmState.type === 'ban'
                  ? `${confirmState.label} 将无法登录和调用业务接口。`
                  : `${confirmState.label} 将恢复登录权限。`
            : undefined
        }
        confirmText="确认"
        danger={confirmState?.type === 'deleteUser' || confirmState?.type === 'deleteItem' || confirmState?.type === 'ban'}
        busy={busy}
        onCancel={() => setConfirmState(null)}
        onConfirm={confirm}
      />
    </div>
  );
}
