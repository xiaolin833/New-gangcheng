import { useRef, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { ApiError } from '../api';
import { Modal, Notice, PageHead, Segmented, UserAvatar } from '../components/Bits';
import { SfIcon } from '../components/SfIcon';
import { useAuth } from '../context/AuthContext';
import { useNotifications } from '../context/NotificationContext';
import { useTheme } from '../context/ThemeContext';
import { ANIMALS, animalOf, cn, formatCoins, parseAvatar } from '../lib/game';

export function ProfilePage() {
  const { user, logout, updateProfile, changePassword, deleteAccount } = useAuth();
  const { theme, setTheme } = useTheme();
  const { enableNotifications } = useNotifications();
  const navigate = useNavigate();
  const fileRef = useRef<HTMLInputElement | null>(null);

  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [idOpen, setIdOpen] = useState(false);
  const [idDraft, setIdDraft] = useState(user?.userName || '');
  const [avatarOpen, setAvatarOpen] = useState(false);
  const [avatarAnimal, setAvatarAnimal] = useState(user?.animal || 'fox');
  const [avatarBg, setAvatarBg] = useState(parseAvatar(user?.avatar, user?.animal).bg);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [passwordForm, setPasswordForm] = useState({ oldPassword: '', newPassword: '', confirm: '' });
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [busy, setBusy] = useState(false);

  if (!user) return null;
  const animal = animalOf(user.animal);
  const permission =
    'Notification' in window ? Notification.permission : 'unsupported';

  const saveId = async () => {
    setBusy(true);
    try {
      await updateProfile({ userName: idDraft.trim() });
      setNotice({ type: 'success', text: '自定义 ID 已更新' });
      setIdOpen(false);
    } catch (error) {
      setNotice({ type: 'error', text: error instanceof ApiError ? error.message : '修改失败' });
    } finally {
      setBusy(false);
    }
  };

  const saveAvatar = async () => {
    setBusy(true);
    try {
      await updateProfile({
        animal: avatarAnimal,
        avatar: avatarPreview || `preset:${avatarAnimal}:${avatarBg}`,
      });
      setNotice({ type: 'success', text: '头像已更新' });
      setAvatarOpen(false);
      setAvatarPreview(null);
    } catch (error) {
      setNotice({ type: 'error', text: error instanceof ApiError ? error.message : '修改失败' });
    } finally {
      setBusy(false);
    }
  };

  const uploadAvatar = async (file: File) => {
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setNotice({ type: 'error', text: '仅支持 PNG / JPEG / WebP 图片' });
      return;
    }
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error('读取失败'));
        reader.onload = () => {
          const image = new Image();
          image.onerror = () => reject(new Error('图片解析失败'));
          image.onload = () => {
            const canvas = document.createElement('canvas');
            canvas.width = 256;
            canvas.height = 256;
            const ctx = canvas.getContext('2d');
            if (!ctx) {
              reject(new Error('浏览器不支持图片裁剪'));
              return;
            }
            const scale = Math.max(256 / image.width, 256 / image.height);
            const width = image.width * scale;
            const height = image.height * scale;
            ctx.drawImage(image, (256 - width) / 2, (256 - height) / 2, width, height);
            resolve(canvas.toDataURL('image/jpeg', 0.82));
          };
          image.src = String(reader.result);
        };
        reader.readAsDataURL(file);
      });
      if (dataUrl.length > 300000) {
        setNotice({ type: 'error', text: '图片过大，请换一张更小的图片' });
        return;
      }
      setAvatarPreview(dataUrl);
    } catch {
      setNotice({ type: 'error', text: '头像读取失败' });
    }
  };

  const savePassword = async () => {
    if (!passwordForm.newPassword || passwordForm.newPassword !== passwordForm.confirm) {
      setNotice({ type: 'error', text: '两次输入的新密码不一致' });
      return;
    }
    setBusy(true);
    try {
      const message = await changePassword(passwordForm.oldPassword, passwordForm.newPassword);
      setNotice({ type: 'success', text: message });
      setPasswordOpen(false);
      setPasswordForm({ oldPassword: '', newPassword: '', confirm: '' });
    } catch (error) {
      setNotice({ type: 'error', text: error instanceof ApiError ? error.message : '修改失败' });
    } finally {
      setBusy(false);
    }
  };

  const confirmDelete = async () => {
    setBusy(true);
    try {
      await deleteAccount(deletePassword);
      navigate('/login', { replace: true });
    } catch (error) {
      setNotice({ type: 'error', text: error instanceof ApiError ? error.message : '注销失败' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="page">
      <PageHead title="我的" sub="唐城档案，随你心意打理。" action={<span className="chip">{animal.emoji} {animal.name}</span>} />

      {notice ? (
        <Notice type={notice.type} onClose={() => setNotice(null)}>
          {notice.text}
        </Notice>
      ) : null}

      <section className="profile-hero glass-card">
        <UserAvatar
          avatar={user.avatar}
          animal={user.animal}
          name={user.userName}
          size={72}
          online={user.isOnline}
        />
        <div className="profile-main">
          <p className="profile-handle">
            @{user.userName}
            {user.isAdmin ? <span className="tag warning">管理员</span> : null}
          </p>
          <p className="profile-username">登录名 {user.username}</p>
          <div className="profile-chips">
            <span className="chip">{animal.emoji} {animal.name}</span>
            <span className="chip coin">
              <SfIcon name="coin" size={13} />
              {formatCoins(user.coins)} 唐币
            </span>
            <span className={cn('chip', user.isOnline ? 'primary' : '')}>
              {user.isOnline ? '在线' : '离线'}
            </span>
          </div>
        </div>
      </section>

      <section className="glass-card section">
        <div className="profile-stats">
          <div className="stat">
            <b className="tnum">{user.wins}</b>
            <span>胜场</span>
          </div>
          <div className="stat">
            <b className="tnum">{user.losses}</b>
            <span>败场</span>
          </div>
          <div className="stat">
            <b className="tnum">{formatCoins(user.coins)}</b>
            <span>唐币</span>
          </div>
        </div>
      </section>

      <div className="settings">
        <section className="glass-card section settings-wide">
          <div className="card-head">
            <h2 className="card-title">
              <SfIcon name="person" size={18} />
              个人资料
            </h2>
          </div>
          <div className="setting-row">
            <span className="setting-icon">
              <SfIcon name="edit" size={17} />
            </span>
            <div className="setting-label">
              自定义 ID
              <p className="setting-desc">@{user.userName} · 全服唯一，不区分大小写</p>
            </div>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => {
                setIdDraft(user.userName);
                setIdOpen(true);
              }}
            >
              修改
            </button>
          </div>
          <div className="setting-row">
            <span className="setting-icon">
              <SfIcon name="image" size={17} />
            </span>
            <div className="setting-label">
              头像
              <p className="setting-desc">{user.avatar?.startsWith('data:') ? '自定义图片头像' : '内置动物头像'}</p>
            </div>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => {
                setAvatarAnimal(user.animal);
                setAvatarBg(parseAvatar(user.avatar, user.animal).bg);
                setAvatarPreview(null);
                setAvatarOpen(true);
              }}
            >
              更换
            </button>
          </div>
          <div className="setting-row">
            <span className="setting-icon">
              <SfIcon name="sparkles" size={17} />
            </span>
            <div className="setting-label">
              动物角色
              <p className="setting-desc">{animal.name} · {animal.desc}</p>
            </div>
            <select
              className="input"
              style={{ width: 132, height: 36, fontSize: 13 }}
              value={user.animal}
              onChange={async (event) => {
                try {
                  await updateProfile({ animal: event.target.value });
                  setNotice({ type: 'success', text: '动物角色已更新' });
                } catch (error) {
                  setNotice({ type: 'error', text: error instanceof ApiError ? error.message : '修改失败' });
                }
              }}
            >
              {ANIMALS.map((item) => (
                <option key={item.key} value={item.key}>
                  {item.emoji} {item.name}
                </option>
              ))}
            </select>
          </div>
        </section>

        <section className="glass-card section">
          <div className="card-head">
            <h2 className="card-title">
              <SfIcon name={theme === 'dark' ? 'moon' : 'sun'} size={18} />
              外观
            </h2>
          </div>
          <Segmented
            value={theme}
            onChange={setTheme}
            options={[
              { value: 'system', label: '跟随系统' },
              { value: 'light', label: '浅色' },
              { value: 'dark', label: '深色' },
            ]}
          />
          <p className="form-hint" style={{ marginTop: 10 }}>
            玻璃材质会随深浅色自动调整，也可以在系统里开启「降低透明度」。
          </p>
        </section>

        <section className="glass-card section">
          <div className="card-head">
            <h2 className="card-title">
              <SfIcon name="bell" size={18} />
              通知
            </h2>
          </div>
          <div className="setting-row">
            <div className="setting-label">
              浏览器通知
              <p className="setting-desc">
                {permission === 'granted'
                  ? '已开启，好友消息会弹出系统通知'
                  : permission === 'denied'
                    ? '已被浏览器拒绝，可在站点设置中重新允许'
                    : permission === 'unsupported'
                      ? '当前浏览器不支持系统通知'
                      : '未开启，开启后不会错过好友消息'}
              </p>
            </div>
            <button
              type="button"
              className="btn btn-sm"
              disabled={permission === 'granted' || permission === 'unsupported'}
              onClick={enableNotifications}
            >
              {permission === 'granted' ? '已开启' : '开启'}
            </button>
          </div>
        </section>

        <section className="glass-card section">
          <div className="card-head">
            <h2 className="card-title">
              <SfIcon name="shield" size={18} />
              账号安全
            </h2>
          </div>
          <div className="setting-row">
            <div className="setting-label">修改密码</div>
            <button type="button" className="btn btn-sm" onClick={() => setPasswordOpen(true)}>
              修改
            </button>
          </div>
          <div className="setting-row">
            <div className="setting-label">退出登录</div>
            <button
              type="button"
              className="btn btn-sm btn-ghost"
              onClick={() => {
                logout();
                navigate('/login');
              }}
            >
              <SfIcon name="logout" size={15} />
              退出
            </button>
          </div>
          {!user.isAdmin ? (
            <div className="setting-row">
              <div className="setting-label">
                注销账号
                <p className="setting-desc">注销后账号与背包数据将被清理，无法恢复</p>
              </div>
              <button type="button" className="btn btn-sm btn-danger" onClick={() => setDeleteOpen(true)}>
                注销
              </button>
            </div>
          ) : null}
        </section>
      </div>

      {/* 修改 ID */}
      <ModalShell open={idOpen} title="修改自定义 ID" onClose={() => setIdOpen(false)}>
        <div className="form">
          <label className="field">
            <span className="field-label">新的 ID</span>
            <input
              className="input"
              value={idDraft}
              onChange={(event) => setIdDraft(event.target.value)}
              maxLength={16}
              placeholder="1–16 位汉字、字母、数字或下划线"
            />
          </label>
          <div className="mode-actions">
            <button type="button" className="btn btn-ghost" onClick={() => setIdOpen(false)} disabled={busy}>
              取消
            </button>
            <button type="button" className="btn btn-primary" onClick={saveId} disabled={busy}>
              保存
            </button>
          </div>
        </div>
      </ModalShell>

      {/* 更换头像 */}
      <ModalShell open={avatarOpen} title="更换头像" onClose={() => setAvatarOpen(false)}>
        <div className="stack">
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <UserAvatar
              avatar={avatarPreview || `preset:${avatarAnimal}:${avatarBg}`}
              animal={avatarAnimal}
              size={84}
            />
          </div>
          <div>
            <p className="field-label" style={{ marginBottom: 6 }}>底色</p>
            <div className="color-row">
              {['red', 'orange', 'yellow', 'green', 'teal', 'blue', 'purple', 'pink'].map((bg) => (
                <button
                  key={bg}
                  type="button"
                  className={cn('color-dot', `av-bg-${bg}`, avatarBg === bg && 'is-active')}
                  onClick={() => setAvatarBg(bg)}
                  aria-label={`底色 ${bg}`}
                />
              ))}
            </div>
          </div>
          <div>
            <p className="field-label" style={{ marginBottom: 6 }}>动物头像</p>
            <div className="avatar-picker">
              {ANIMALS.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  className={cn('avatar-option', avatarAnimal === item.key && !avatarPreview && 'is-active')}
                  onClick={() => {
                    setAvatarAnimal(item.key);
                    setAvatarPreview(null);
                  }}
                >
                  <span className={cn('avatar', `av-bg-${avatarBg}`)} style={{ width: 38, height: 38, borderRadius: 12, fontSize: 20 }}>
                    {item.emoji}
                  </span>
                  {item.name}
                </button>
              ))}
            </div>
          </div>
          <div className="mode-actions">
            <button type="button" className="btn btn-sm" onClick={() => fileRef.current?.click()}>
              <SfIcon name="image" size={15} />
              上传图片
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              hidden
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) uploadAvatar(file);
                event.target.value = '';
              }}
            />
            <button type="button" className="btn btn-primary btn-sm" onClick={saveAvatar} disabled={busy}>
              保存头像
            </button>
          </div>
          <p className="form-hint">图片会居中裁剪为 256×256，压缩后不超过 200KB。</p>
        </div>
      </ModalShell>

      {/* 修改密码 */}
      <ModalShell open={passwordOpen} title="修改密码" onClose={() => setPasswordOpen(false)}>
        <div className="form">
          <label className="field">
            <span className="field-label">旧密码</span>
            <input
              className="input"
              type="password"
              value={passwordForm.oldPassword}
              onChange={(event) => setPasswordForm({ ...passwordForm, oldPassword: event.target.value })}
            />
          </label>
          <label className="field">
            <span className="field-label">新密码</span>
            <input
              className="input"
              type="password"
              value={passwordForm.newPassword}
              onChange={(event) => setPasswordForm({ ...passwordForm, newPassword: event.target.value })}
              placeholder="至少 4 位"
            />
          </label>
          <label className="field">
            <span className="field-label">确认新密码</span>
            <input
              className="input"
              type="password"
              value={passwordForm.confirm}
              onChange={(event) => setPasswordForm({ ...passwordForm, confirm: event.target.value })}
            />
          </label>
          <div className="mode-actions">
            <button type="button" className="btn btn-ghost" onClick={() => setPasswordOpen(false)} disabled={busy}>
              取消
            </button>
            <button type="button" className="btn btn-primary" onClick={savePassword} disabled={busy}>
              保存
            </button>
          </div>
        </div>
      </ModalShell>

      {/* 注销账号 */}
      <ModalShell open={deleteOpen} title="注销账号" onClose={() => setDeleteOpen(false)}>
        <div className="form">
          <Notice type="error">注销后账号、背包、挂单与聊天数据都会被清理，且无法恢复。</Notice>
          <label className="field">
            <span className="field-label">输入密码确认</span>
            <input
              className="input"
              type="password"
              value={deletePassword}
              onChange={(event) => setDeletePassword(event.target.value)}
              placeholder="请输入当前密码"
            />
          </label>
          <div className="mode-actions">
            <button type="button" className="btn btn-ghost" onClick={() => setDeleteOpen(false)} disabled={busy}>
              再想想
            </button>
            <button
              type="button"
              className="btn btn-danger"
              onClick={confirmDelete}
              disabled={busy || !deletePassword}
            >
              确认注销
            </button>
          </div>
        </div>
      </ModalShell>
    </div>
  );
}

function ModalShell({
  open,
  title,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <Modal open={open} onClose={onClose} title={title}>
      {children}
    </Modal>
  );
}
