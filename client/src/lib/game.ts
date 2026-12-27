export interface Animal {
  key: string;
  name: string;
  emoji: string;
  desc: string;
}

export const ANIMALS: Animal[] = [
  { key: 'fox', name: '灵狐', emoji: '🦊', desc: '机敏灵动，擅长先手' },
  { key: 'panda', name: '食铁兽', emoji: '🐼', desc: '皮糙肉厚，稳如泰山' },
  { key: 'tiger', name: '山君', emoji: '🐯', desc: '勇猛刚烈，攻势凌厉' },
  { key: 'rabbit', name: '玉兔', emoji: '🐰', desc: '身法轻盈，来去无踪' },
  { key: 'deer', name: '灵鹿', emoji: '🦌', desc: '通晓草木，善于回春' },
  { key: 'dragon', name: '青龙', emoji: '🐲', desc: '呼风唤雨，气吞山河' },
  { key: 'crane', name: '仙鹤', emoji: '🕊️', desc: '御风而行，超然物外' },
  { key: 'koi', name: '锦鲤', emoji: '🐟', desc: '福缘深厚，常得奇珍' },
  { key: 'owl', name: '夜枭', emoji: '🦉', desc: '博闻强识，洞察先机' },
  { key: 'monkey', name: '灵猿', emoji: '🐒', desc: '灵巧敏捷，善用奇技' },
  { key: 'horse', name: '天马', emoji: '🐴', desc: '日行千里，进退自如' },
  { key: 'cat', name: '狸奴', emoji: '🐱', desc: '静若处子，动若脱兔' },
];

export const AVATAR_BGS = ['red', 'orange', 'yellow', 'green', 'teal', 'blue', 'purple', 'pink'];

export function animalOf(key: string | undefined | null): Animal {
  return ANIMALS.find((a) => a.key === key) || ANIMALS[0];
}

export interface ParsedAvatar {
  kind: 'preset' | 'image' | 'animal';
  animal: Animal;
  bg: string;
  src?: string;
}

export function parseAvatar(value: string | null | undefined, animalKey?: string): ParsedAvatar {
  if (value && value.startsWith('preset:')) {
    const [, animalKey2, bg] = value.split(':');
    return { kind: 'preset', animal: animalOf(animalKey2), bg: AVATAR_BGS.includes(bg) ? bg : 'blue' };
  }
  if (value && value.startsWith('data:image/')) {
    return { kind: 'image', animal: animalOf(animalKey), bg: 'blue', src: value };
  }
  return { kind: 'animal', animal: animalOf(animalKey), bg: 'blue' };
}

export function formatCoins(value: number | undefined): string {
  return (value || 0).toLocaleString('zh-CN');
}

export function formatLongyan(value: number | undefined): string {
  const amount = (value || 0) / 10;
  return amount.toLocaleString('zh-CN', { maximumFractionDigits: 1 });
}

export function rarityName(rarity: string | undefined): string {
  switch (rarity) {
    case 'rare':
      return '稀有';
    case 'epic':
      return '史诗';
    case 'legendary':
      return '传说';
    default:
      return '普通';
  }
}

export function timeAgo(ts: number | undefined): string {
  if (!ts) return '很久以前';
  const diff = Date.now() - ts;
  if (diff < 60 * 1000) return '刚刚';
  if (diff < 60 * 60 * 1000) return `${Math.floor(diff / 60000)} 分钟前`;
  if (diff < 24 * 60 * 60 * 1000) return `${Math.floor(diff / 3600000)} 小时前`;
  if (diff < 7 * 24 * 60 * 60 * 1000) return `${Math.floor(diff / 86400000)} 天前`;
  return new Date(ts).toLocaleDateString('zh-CN', { month: 'numeric', day: 'numeric' });
}

export function formatClock(ts: number | undefined): string {
  if (!ts) return '';
  return new Date(ts).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
}

export function formatDate(ts: number | undefined): string {
  if (!ts) return '';
  return new Date(ts).toLocaleDateString('zh-CN', { month: 'numeric', day: 'numeric' });
}

export function presenceText(user: { isOnline: boolean; lastActiveAt: number } | null | undefined): string {
  if (!user) return '离线';
  if (user.isOnline) return '在线';
  if (!user.lastActiveAt) return '离线';
  return `离线 · ${timeAgo(user.lastActiveAt)}`;
}

export function cn(...values: (string | false | null | undefined)[]): string {
  return values.filter(Boolean).join(' ');
}
