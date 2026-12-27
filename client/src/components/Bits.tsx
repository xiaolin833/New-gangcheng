import { useEffect, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { cn, parseAvatar, rarityName } from '../lib/game';
import { SfIcon, type IconName } from './SfIcon';

export function PageHead({ title, sub, action }: { title: string; sub?: string; action?: ReactNode }) {
  return (
    <div className="page-head">
      <div>
        <h1 className="page-title">{title}</h1>
        {sub ? <p className="page-sub">{sub}</p> : null}
      </div>
      {action ? <div className="page-head-action">{action}</div> : null}
    </div>
  );
}

export function CoinAmount({
  value,
  longyan = false,
  unit = true,
  className,
}: {
  value: number | undefined;
  longyan?: boolean;
  unit?: boolean;
  className?: string;
}) {
  const amount = longyan ? (value || 0) / 10 : value || 0;
  const text = amount.toLocaleString('zh-CN', { maximumFractionDigits: 1 });
  return (
    <span className={cn('coin-amount', className)}>
      <SfIcon name={longyan ? 'sparkle' : 'coin'} size={16} />
      <span className="tnum">{text}</span>
      {unit ? <span className="coin-unit">{longyan ? '龙眼' : '唐币'}</span> : null}
    </span>
  );
}

export function RarityBadge({ rarity }: { rarity: string | undefined }) {
  return <span className={cn('rarity-badge', `rarity-${rarity || 'common'}`)}>{rarityName(rarity)}</span>;
}

export function UserAvatar({
  avatar,
  animal,
  name,
  size = 44,
  online,
  className,
}: {
  avatar?: string | null;
  animal?: string;
  name?: string;
  size?: number;
  online?: boolean;
  className?: string;
}) {
  const parsed = parseAvatar(avatar, animal);
  const radius = size >= 64 ? 20 : size >= 40 ? 14 : 10;
  return (
    <span
      className={cn('avatar-wrap', className)}
      style={{ width: size, height: size }}
      title={name}
    >
      <span
        className={cn('avatar', `av-bg-${parsed.bg}`)}
        style={{ width: size, height: size, borderRadius: radius, fontSize: Math.round(size * 0.5) }}
      >
        {parsed.kind === 'image' ? <img src={parsed.src} alt={name || '头像'} /> : parsed.animal.emoji}
      </span>
      {online !== undefined ? <span className={cn('online-dot', online ? 'is-online' : 'is-offline')} /> : null}
    </span>
  );
}

export function EmptyState({ icon = 'sparkles', title, desc }: { icon?: IconName; title: string; desc?: string }) {
  return (
    <div className="empty">
      <span className="empty-icon">
        <SfIcon name={icon} size={26} />
      </span>
      <p className="empty-title">{title}</p>
      {desc ? <p className="empty-desc">{desc}</p> : null}
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  children,
  footer,
  wide,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
  wide?: boolean;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previous;
    };
  }, [open, onClose]);

  if (!open) return null;
  return createPortal(
    <div className="overlay" onClick={onClose} role="presentation">
      <div
        className={cn('modal', wide && 'modal-wide')}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="modal-head">
          <h2>{title}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="关闭">
            <SfIcon name="close" size={20} />
          </button>
        </div>
        <div className="modal-body">{children}</div>
        {footer ? <div className="modal-foot">{footer}</div> : null}
      </div>
    </div>,
    document.body,
  );
}

export function ConfirmDialog({
  open,
  title,
  desc,
  confirmText = '确认',
  danger,
  busy,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  desc?: string;
  confirmText?: string;
  danger?: boolean;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <Modal
      open={open}
      onClose={onCancel}
      title={title}
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={onCancel} disabled={busy}>
            取消
          </button>
          <button
            type="button"
            className={cn('btn', danger ? 'btn-danger' : 'btn-primary')}
            onClick={onConfirm}
            disabled={busy}
          >
            {busy ? '处理中…' : confirmText}
          </button>
        </>
      }
    >
      {desc ? <p className="dialog-desc">{desc}</p> : null}
    </Modal>
  );
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  className,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
  className?: string;
}) {
  return (
    <div className={cn('segmented', className)} role="tablist">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="tab"
          aria-selected={value === option.value}
          className={cn('segmented-btn', value === option.value && 'is-active')}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export function Notice({
  type = 'info',
  children,
  onClose,
}: {
  type?: 'info' | 'success' | 'error';
  children: ReactNode;
  onClose?: () => void;
}) {
  return (
    <div className={cn('notice', `notice-${type}`)}>
      <SfIcon name={type === 'success' ? 'check' : type === 'error' ? 'alert' : 'sparkles'} size={17} />
      <span>{children}</span>
      {onClose ? (
        <button type="button" className="notice-close" onClick={onClose} aria-label="关闭提示">
          <SfIcon name="close" size={14} />
        </button>
      ) : null}
    </div>
  );
}

export function Loading({ text = '载入中…' }: { text?: string }) {
  return (
    <div className="loading">
      <span className="spinner" />
      <span>{text}</span>
    </div>
  );
}

export function Meter({ value, max, className }: { value: number; max: number; className?: string }) {
  const percent = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
  return (
    <span className={cn('meter', className)}>
      <span className="meter-fill" style={{ width: `${percent}%` }} />
    </span>
  );
}
