import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useNotifications } from '../context/NotificationContext';
import { cn } from '../lib/game';
import { CoinAmount, UserAvatar } from './Bits';
import { SfIcon, type IconName } from './SfIcon';

const NAV: { to: string; label: string; icon: IconName }[] = [
  { to: '/', label: '首页', icon: 'home' },
  { to: '/dig', label: '挖宝', icon: 'sparkles' },
  { to: '/battle', label: '对战', icon: 'swords' },
  { to: '/market', label: '市场', icon: 'store' },
  { to: '/chat', label: '聊天', icon: 'message' },
  { to: '/me', label: '我的', icon: 'person' },
];

function isActive(pathname: string, to: string) {
  if (to === '/') return pathname === '/';
  return pathname === to || pathname.startsWith(`${to}/`);
}

function ChatNotificationBanner() {
  const { banners, dismissBanner } = useNotifications();
  const navigate = useNavigate();
  if (banners.length === 0) return null;
  return (
    <div className="banner-stack">
      {banners.map((banner) => (
        <div
          key={banner.id}
          className="chat-banner"
          role="button"
          tabIndex={0}
          onClick={() => {
            dismissBanner(banner.id);
            navigate(`/chat?userId=${banner.sender.id}`);
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              dismissBanner(banner.id);
              navigate(`/chat?userId=${banner.sender.id}`);
            }
          }}
        >
          <UserAvatar avatar={banner.sender.avatar} animal={banner.sender.animal} name={banner.sender.userName} size={38} />
          <div className="banner-body">
            <p className="banner-title">
              {banner.sender.userName}
              {banner.offline ? <span className="banner-tag">离线留言</span> : null}
            </p>
            <p className="banner-text">{banner.content}</p>
          </div>
          <button
            type="button"
            className="icon-btn banner-close"
            aria-label="关闭提醒"
            onClick={(event) => {
              event.stopPropagation();
              dismissBanner(banner.id);
            }}
          >
            <SfIcon name="close" size={16} />
          </button>
        </div>
      ))}
    </div>
  );
}

function PermissionTip() {
  const { permissionTip, enableNotifications, dismissPermissionTip } = useNotifications();
  if (!permissionTip) return null;
  return (
    <div className="permission-tip">
      <span className="permission-icon">
        <SfIcon name="bell" size={18} />
      </span>
      <p>开启浏览器通知，好友消息第一时间知道</p>
      <button type="button" className="btn btn-sm btn-primary" onClick={enableNotifications}>
        开启
      </button>
      <button type="button" className="icon-btn" onClick={dismissPermissionTip} aria-label="稍后再说">
        <SfIcon name="close" size={16} />
      </button>
    </div>
  );
}

export function Layout() {
  const { user } = useAuth();
  const { unreadTotal } = useNotifications();
  const location = useLocation();

  return (
    <div className="app-shell">
      <div className="app-bg" aria-hidden="true" />
      <header className="app-header">
        <div className="header-inner">
          <Link to="/" className="brand" aria-label="新港城首页">
            <span className="brand-mark">城</span>
            <span className="brand-text">新港城</span>
          </Link>
          <div className="header-actions">
            {user ? (
              <Link to="/bank" className="coin-chip" aria-label="我的唐币">
                <CoinAmount value={user.coins} unit={false} />
              </Link>
            ) : null}
            {user?.isAdmin ? (
              <Link to="/admin" className="icon-btn" aria-label="管理后台">
                <SfIcon name="crown" size={20} />
              </Link>
            ) : null}
            <Link to="/me" className="header-avatar" aria-label="个人中心">
              <UserAvatar avatar={user?.avatar} animal={user?.animal} name={user?.userName} size={32} />
            </Link>
          </div>
        </div>
      </header>

      <div className="top-stack">
        <PermissionTip />
        <ChatNotificationBanner />
      </div>

      <main className="app-main">
        <Outlet />
      </main>

      <nav className="dock" aria-label="主导航">
        {NAV.map((item) => {
          const active = isActive(location.pathname, item.to);
          return (
            <Link key={item.to} to={item.to} className={cn('dock-item', active && 'is-active')}>
              <span className="dock-icon">
                <SfIcon name={item.icon} size={22} />
                {item.to === '/chat' && unreadTotal > 0 ? (
                  <span className="dock-badge">{unreadTotal > 99 ? '99+' : unreadTotal}</span>
                ) : null}
              </span>
              <span className="dock-label">{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
