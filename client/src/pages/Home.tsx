import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { gameApi } from '../api';
import { EmptyState } from '../components/Bits';
import { SfIcon } from '../components/SfIcon';
import { useAuth } from '../context/AuthContext';
import { useNotifications } from '../context/NotificationContext';
import { ANIMALS, animalOf, formatCoins, formatLongyan, presenceText, timeAgo } from '../lib/game';

function HeroArt() {
  return (
    <svg viewBox="0 0 800 520" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="heroSky" x1="0" y1="0" x2="0.7" y2="1">
          <stop offset="0" stopColor="#23365f" />
          <stop offset="0.55" stopColor="#4a2b5c" />
          <stop offset="1" stopColor="#8a4450" />
        </linearGradient>
        <radialGradient id="heroSun">
          <stop offset="0" stopColor="#ffedc2" stopOpacity="0.95" />
          <stop offset="0.55" stopColor="#ffc879" stopOpacity="0.45" />
          <stop offset="1" stopColor="#ff9f5a" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="heroMountain" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2c2849" stopOpacity="0.9" />
          <stop offset="1" stopColor="#1a1630" stopOpacity="0.96" />
        </linearGradient>
      </defs>
      <rect width="800" height="520" fill="url(#heroSky)" />
      <circle cx="636" cy="182" r="168" fill="url(#heroSun)" />
      <circle cx="636" cy="182" r="54" fill="#ffe9b8" opacity="0.92" />
      <g fill="#ffffff" opacity="0.1">
        <ellipse cx="180" cy="120" rx="120" ry="26" />
        <ellipse cx="270" cy="150" rx="90" ry="18" />
        <ellipse cx="560" cy="92" rx="100" ry="20" />
      </g>
      <g fill="url(#heroMountain)">
        <path d="M0 420 150 300l110 70 120-110 130 105 100-70 90 80v145H0z" />
        <path d="M0 468 120 392l130 60 140-84 160 96 120-52 130 78v30H0z" opacity="0.85" />
      </g>
      <g fill="#15122a" opacity="0.9">
        <rect x="128" y="332" width="94" height="10" rx="4" />
        <path d="M116 332 175 296l59 36z" />
        <rect x="146" y="366" width="58" height="8" rx="3" />
        <path d="M136 366 175 340l39 26z" />
        <rect x="158" y="392" width="34" height="6" rx="2" />
        <path d="M150 392 175 374l25 18z" />
        <rect x="166" y="398" width="18" height="36" />
      </g>
      <g fill="#15122a" opacity="0.85">
        <rect x="606" y="382" width="88" height="9" rx="4" />
        <path d="M596 382 650 350l54 32z" />
        <rect x="622" y="410" width="56" height="7" rx="3" />
        <path d="M614 410 650 386l36 24z" />
        <rect x="640" y="432" width="20" height="26" />
      </g>
      <g stroke="#ffffff" strokeOpacity="0.35" strokeWidth="2" fill="none" strokeLinecap="round">
        <path d="M320 150c10-8 20-8 30 0M350 138c8-6 16-6 24 0" />
      </g>
      <g fill="#ffd9a0" opacity="0.55">
        <circle cx="210" cy="220" r="2.5" />
        <circle cx="260" cy="188" r="2" />
        <circle cx="470" cy="166" r="2.5" />
        <circle cx="520" cy="240" r="2" />
        <circle cx="380" cy="120" r="2" />
      </g>
    </svg>
  );
}

export function HomePage() {
  const { user, refresh } = useAuth();
  const { unreadTotal, offlineCount, clearOffline } = useNotifications();
  const [logs, setLogs] = useState<{ id: string; itemName: string; rarity: string; createdAt: number }[]>([]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    gameApi
      .digLogs()
      .then((data) => setLogs(data.logs.slice(0, 4)))
      .catch(() => undefined);
  }, []);

  if (!user) return null;
  const animal = animalOf(user.animal);
  const wins = user.wins || 0;
  const losses = user.losses || 0;

  const entries = [
    {
      to: '/dig',
      icon: 'sparkles' as const,
      title: '挖宝',
      desc: '免费挖取唐代文物，花 8 唐币鉴定真伪',
      tone: '',
    },
    {
      to: '/battle',
      icon: 'swords' as const,
      title: '对战',
      desc: '10×10 棋盘掷骰行走，争夺唐币奖金',
      tone: 'tone-violet',
    },
    {
      to: '/market',
      icon: 'store' as const,
      title: '市场',
      desc: '买卖已鉴定文物，把藏品挂单出售',
      tone: 'tone-amber',
    },
    {
      to: '/bank',
      icon: 'bank' as const,
      title: '银行',
      desc: '存取款、借贷周转，存款日息 1%',
      tone: 'tone-green',
    },
    {
      to: '/chat',
      icon: 'message' as const,
      title: '消息',
      desc: unreadTotal > 0 ? `有 ${unreadTotal} 条未读私信` : '与好友私聊，结识同城玩家',
      tone: '',
    },
    {
      to: '/me',
      icon: 'person' as const,
      title: '我的',
      desc: '头像、自定义 ID、外观与账号安全',
      tone: 'tone-violet',
    },
  ];

  return (
    <div className="page">
      <section className="hero">
        <div className="hero-art">
          <HeroArt />
        </div>
        <div className="hero-scrim" />
        <span className="hero-badge">
          <SfIcon name="scroll" size={24} />
        </span>
        <div className="hero-content">
          <span className="hero-chip">
            {animal.emoji} {animal.name} · @{user.userName}
          </span>
          <h1 className="hero-title">新港城</h1>
          <p className="hero-sub">挖宝 · 鉴宝 · 对战 · 交易</p>
          <div className="hero-actions">
            <Link to="/dig" className="btn btn-light">
              <SfIcon name="sparkles" size={17} />
              开始挖宝
            </Link>
            <Link to="/battle" className="btn btn-glass">
              <SfIcon name="swords" size={17} />
              进入棋盘
            </Link>
          </div>
          <div className="hero-stats">
            <span>
              <b className="tnum">{wins}</b>胜
            </span>
            <span>
              <b className="tnum">{losses}</b>负
            </span>
            <span>
              <b className="tnum">{formatLongyan(user.coins)}</b>龙眼
            </span>
          </div>
        </div>
      </section>

      {offlineCount > 0 ? (
        <button type="button" className="offline-note" onClick={clearOffline}>
          <SfIcon name="bell" size={17} />
          <span>你不在线时收到 {offlineCount} 条新消息</span>
          <SfIcon name="chevron-right" size={16} />
        </button>
      ) : null}

      <div className="home-grid">
        <section className="glass-card balance-card">
          <div className="balance-main">
            <span className="balance-label">我的唐币</span>
            <span className="balance-value tnum">
              {formatCoins(user.coins)}
              <small>唐币</small>
            </span>
            <span className="tiny muted">1 龙眼 = 10 唐币 · 挖宝与鉴定都用得上</span>
          </div>
          <div className="balance-side">
            <span>折合龙眼</span>
            <b className="tnum">{formatLongyan(user.coins)}</b>
            <span>状态 · {presenceText({ isOnline: user.isOnline, lastActiveAt: user.lastActiveAt })}</span>
          </div>
        </section>

        <section className="glass-card section">
          <div className="card-head">
            <h2 className="card-title">
              <SfIcon name="sparkles" size={18} />
              最近挖宝
            </h2>
            <Link to="/dig" className="small">
              去挖宝
            </Link>
          </div>
          {logs.length === 0 ? (
            <EmptyState icon="scroll" title="还没有挖到东西" desc="去后院翻一翻，说不定能挖出唐代旧物。" />
          ) : (
            <div className="stack">
              {logs.map((log) => (
                <div key={log.id} className="row">
                  <span className="setting-icon">
                    <SfIcon name="scroll" size={16} />
                  </span>
                  <div className="row-main">
                    <p className="row-title">
                      {log.itemName}
                      <span className={`tag rarity-${log.rarity}`}>{log.rarity === 'legendary' ? '传说' : log.rarity === 'epic' ? '史诗' : log.rarity === 'rare' ? '稀有' : '普通'}</span>
                    </p>
                    <p className="row-sub">{timeAgo(log.createdAt)} · 待鉴定</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <div className="entries">
        {entries.map((entry) => (
          <Link key={entry.to} to={entry.to} className="entry-card">
            <span className={`entry-icon ${entry.tone}`}>
              <SfIcon name={entry.icon} size={20} />
            </span>
            <span>
              <span className="entry-title">{entry.title}</span>
              <p className="entry-desc">{entry.desc}</p>
            </span>
          </Link>
        ))}
      </div>

      <section className="glass-card section">
        <div className="card-head">
          <h2 className="card-title">
            <SfIcon name="scroll" size={18} />
            唐城小贴士
          </h2>
          <span className="chip">{ANIMALS.length} 种动物角色</span>
        </div>
        <div className="stack">
          <p className="small muted">· 鉴定有风险：失败文物会碎裂，价值归零，鉴定前请留足唐币。</p>
          <p className="small muted">· 1V1 对战回合用尽时先比气血，再比法力；平局双方都不扣战绩。</p>
          <p className="small muted">· 管理员会自动成为你的好友，遇到问题可以直接私信。</p>
        </div>
      </section>
    </div>
  );
}
