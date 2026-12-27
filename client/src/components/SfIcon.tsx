import type { ReactNode } from 'react';

export type IconName =
  | 'home'
  | 'sparkles'
  | 'swords'
  | 'store'
  | 'message'
  | 'person'
  | 'coin'
  | 'plus'
  | 'chevron-left'
  | 'chevron-right'
  | 'close'
  | 'check'
  | 'search'
  | 'trash'
  | 'ban'
  | 'bell'
  | 'moon'
  | 'sun'
  | 'lock'
  | 'dice'
  | 'heart'
  | 'refresh'
  | 'logout'
  | 'shield'
  | 'crown'
  | 'users'
  | 'gift'
  | 'key'
  | 'image'
  | 'edit'
  | 'arrow-right'
  | 'clock'
  | 'alert'
  | 'copy'
  | 'bank'
  | 'flame'
  | 'snow'
  | 'sword'
  | 'scroll'
  | 'wallet'
  | 'sparkle';

const paths: Record<IconName, ReactNode> = {
  home: (
    <>
      <path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1z" />
    </>
  ),
  sparkles: (
    <>
      <path d="M12 3.5 13.7 9l5.5 1.7-5.5 1.7L12 18l-1.7-5.6L4.8 10.7 10.3 9z" />
      <path d="M18.5 16.5 19.3 19l2.5.8-2.5.8-.8 2.5-.8-2.5-2.5-.8 2.5-.8z" />
    </>
  ),
  swords: (
    <>
      <path d="M4 4h4l10 10-2 2L6 6z" />
      <path d="M14 18l4-4 2 2-4 4z" />
      <path d="M20 4h-4L6 14l2 2L18 6z" />
      <path d="M10 18l-4-4-2 2 4 4z" />
    </>
  ),
  store: (
    <>
      <path d="M4 9.5 5.5 4h13L20 9.5" />
      <path d="M4 9.5a2.5 2.5 0 0 0 5 0 2.5 2.5 0 0 0 5 0 2.5 2.5 0 0 0 5 0" />
      <path d="M5 12v8h14v-8" />
      <path d="M9.5 20v-4h5v4" />
    </>
  ),
  message: (
    <>
      <path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v8a2.5 2.5 0 0 1-2.5 2.5H9l-5 4z" />
    </>
  ),
  person: (
    <>
      <circle cx="12" cy="8" r="3.6" />
      <path d="M4.5 20c.7-3.6 3.7-5.6 7.5-5.6s6.8 2 7.5 5.6" />
    </>
  ),
  coin: (
    <>
      <circle cx="12" cy="12" r="8.2" />
      <rect x="10" y="10" width="4" height="4" rx="0.6" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  'chevron-left': <path d="M14.5 5.5 8 12l6.5 6.5" />,
  'chevron-right': <path d="M9.5 5.5 16 12l-6.5 6.5" />,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  check: <path d="M4.5 12.5 9.5 17.5 19.5 6.5" />,
  search: (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="M16 16l4.5 4.5" />
    </>
  ),
  trash: (
    <>
      <path d="M4.5 7h15" />
      <path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
      <path d="M6.5 7l.9 12.2a1 1 0 0 0 1 .8h7.2a1 1 0 0 0 1-.8L17.5 7" />
      <path d="M10 11v6M14 11v6" />
    </>
  ),
  ban: (
    <>
      <circle cx="12" cy="12" r="8.2" />
      <path d="M6.5 17.5 17.5 6.5" />
    </>
  ),
  bell: (
    <>
      <path d="M6 16.5V11a6 6 0 1 1 12 0v5.5L20 19H4z" />
      <path d="M10 21.5a2.2 2.2 0 0 0 4 0" />
    </>
  ),
  moon: <path d="M20 14.5A8.2 8.2 0 0 1 9.5 4 8.4 8.4 0 1 0 20 14.5z" />,
  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5 5l1.4 1.4M17.6 17.6 19 19M19 5l-1.4 1.4M6.4 17.6 5 19" />
    </>
  ),
  lock: (
    <>
      <rect x="5" y="10" width="14" height="10" rx="2.4" />
      <path d="M8.5 10V7.8a3.5 3.5 0 0 1 7 0V10" />
    </>
  ),
  dice: (
    <>
      <rect x="4" y="4" width="16" height="16" rx="3.5" />
      <circle cx="9" cy="9" r="1.1" fill="currentColor" stroke="none" />
      <circle cx="15" cy="15" r="1.1" fill="currentColor" stroke="none" />
      <circle cx="15" cy="9" r="1.1" fill="currentColor" stroke="none" />
      <circle cx="9" cy="15" r="1.1" fill="currentColor" stroke="none" />
    </>
  ),
  heart: <path d="M12 20s-7.5-4.6-7.5-9.6A4.2 4.2 0 0 1 12 7.4a4.2 4.2 0 0 1 7.5 3C19.5 15.4 12 20 12 20z" />,
  refresh: (
    <>
      <path d="M20 12a8 8 0 1 1-2.4-5.7" />
      <path d="M20 4.5V10h-5.4" />
    </>
  ),
  logout: (
    <>
      <path d="M14 5H6.5A1.5 1.5 0 0 0 5 6.5v11A1.5 1.5 0 0 0 6.5 19H14" />
      <path d="M17 8.5 20.5 12 17 15.5M10 12h10" />
    </>
  ),
  shield: (
    <>
      <path d="M12 3.5 19 6v5.5c0 4.2-2.9 7.4-7 9-4.1-1.6-7-4.8-7-9V6z" />
      <path d="M9 12l2 2 4-4" />
    </>
  ),
  crown: <path d="M4 8l3.5 3L12 5l4.5 6L20 8l-1.5 10h-13z" />,
  users: (
    <>
      <circle cx="9" cy="9" r="3.2" />
      <path d="M3.5 19c.6-3 3-4.7 5.5-4.7s4.9 1.7 5.5 4.7" />
      <path d="M16 5.5a3 3 0 0 1 0 5.8M17.5 14.6c2 .4 3.4 2 3.9 4.4" />
    </>
  ),
  gift: (
    <>
      <rect x="4" y="9.5" width="16" height="11" rx="1.6" />
      <path d="M4 13h16M12 9.5V20.5" />
      <path d="M12 9.5C10.5 6 9 5 7.6 5.6 6.2 6.2 6.6 8.4 8.6 9.2M12 9.5c1.5-3.5 3-4.5 4.4-3.9 1.4.6 1 2.8-1 3.6" />
    </>
  ),
  key: (
    <>
      <circle cx="8" cy="15" r="3.5" />
      <path d="M10.6 12.4 19 4M16 7l2.5 2.5M14 9l2.5 2.5" />
    </>
  ),
  image: (
    <>
      <rect x="4" y="5" width="16" height="14" rx="2.4" />
      <circle cx="9" cy="10" r="1.4" />
      <path d="M4.5 17 9 12.5l3 3 2.5-2.5 5 5" />
    </>
  ),
  edit: <path d="M15.5 4.5 19.5 8.5 8 20H4v-4zM13.5 6.5l4 4" />,
  'arrow-right': <path d="M5 12h14M13 6l6 6-6 6" />,
  clock: (
    <>
      <circle cx="12" cy="12" r="8.2" />
      <path d="M12 7v5.5l3.5 2" />
    </>
  ),
  alert: (
    <>
      <circle cx="12" cy="12" r="8.2" />
      <path d="M12 7.5v5.5M12 16.4v.2" />
    </>
  ),
  copy: (
    <>
      <rect x="9" y="9" width="11" height="11" rx="2" />
      <path d="M15 5.5A1.5 1.5 0 0 0 13.5 4H6a2 2 0 0 0-2 2v7.5A1.5 1.5 0 0 0 5.5 15" />
    </>
  ),
  bank: (
    <>
      <path d="M3 9.5 12 4l9 5.5" />
      <path d="M5 10v7M9.5 10v7M14.5 10v7M19 10v7M3 20h18" />
    </>
  ),
  flame: <path d="M12 3.5c3.5 3.2 5.6 6 5.6 9.1a5.6 5.6 0 0 1-11.2 0c0-1.7.6-3.2 1.8-4.8.4 1.4 1 2.3 2 2.7 0-2.3.8-4.6 1.8-7z" />,
  snow: (
    <>
      <path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9" />
      <path d="M9 5l3 2.5L15 5M9 19l3-2.5 3 2.5" />
    </>
  ),
  sword: (
    <>
      <path d="M5 19 19 5M19 5h-4M19 5v4" />
      <path d="M8 16l-2.5 2.5M5.5 13.5 10 18" />
    </>
  ),
  scroll: (
    <>
      <path d="M6 4h11a2 2 0 0 1 2 2v13a1.5 1.5 0 0 1-1.5 1.5H7A2.5 2.5 0 0 1 4.5 18V6.5A2.5 2.5 0 0 1 7 4" />
      <path d="M8 8h7M8 12h7M8 16h4" />
    </>
  ),
  wallet: (
    <>
      <path d="M4 7.5A2.5 2.5 0 0 1 6.5 5H18a2 2 0 0 1 2 2v2" />
      <rect x="4" y="7.5" width="16" height="11.5" rx="2.4" />
      <path d="M15.5 13.5h2.5" />
    </>
  ),
  sparkle: <path d="M12 3.5l2 6.5 6.5 2-6.5 2-2 6.5-2-6.5L3.5 12l6.5-2z" />,
};

export function SfIcon({
  name,
  size = 24,
  strokeWidth = 1.8,
  className,
}: {
  name: IconName;
  size?: number;
  strokeWidth?: number;
  className?: string;
}) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  );
}
