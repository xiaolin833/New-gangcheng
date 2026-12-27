export interface User {
  id: string;
  username: string;
  userName: string;
  avatar: string | null;
  animal: string;
  wins: number;
  losses: number;
  isOnline: boolean;
  lastActiveAt: number;
  isAdmin: boolean;
  isBanned: boolean;
  coins?: number;
  bankBalance?: number;
  loanPrincipal?: number;
  loanInterest?: number;
  createdAt?: number;
}

export type Rarity = 'common' | 'rare' | 'epic' | 'legendary';

export interface ListingRef {
  id: string;
  price: number;
  status: string;
}

export interface Item {
  id: string;
  userId?: string;
  name: string;
  desc: string;
  rarity: Rarity;
  type: string;
  baseValue: number;
  identified: boolean;
  identifiedValue: number;
  isDestroyed: boolean;
  createdAt: number;
  listing?: ListingRef | null;
  owner?: User;
}

export interface Skill {
  id?: string;
  key: string;
  name: string;
  desc: string;
  damage: number;
  cost: number;
  type: 'attack' | 'heal' | 'freeze' | string;
  range?: number;
  status?: 'approved' | 'pending' | 'rejected';
  user?: User;
  createdAt?: number;
}

export interface BattlePlayer {
  id: string;
  name: string;
  userName: string;
  avatar: string | null;
  animal: string;
  isRobot: boolean;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  diceValue: number;
  remainingSteps: number;
  diceRolled: boolean;
  skillUsed: boolean;
  frozen: number;
  alive: boolean;
  skills: Skill[];
}

export interface BattleLog {
  id: string;
  text: string;
  time: number;
}

export interface BoardData {
  size: number;
  cells: string[][];
  players: BattlePlayer[];
  currentIndex: number;
  round: number;
  maxRounds: number;
  status: 'playing' | 'finished';
  winnerIndex: number | null;
  isDraw: boolean;
  lastRoll: number;
  log: BattleLog[];
}

export interface Battle {
  id: string;
  mode: 'pvp' | 'duel';
  roomCode: string | null;
  status: 'waiting' | 'playing' | 'finished';
  winnerId: string | null;
  createdAt: number;
  finishedAt: number | null;
  playerIds: string[];
  players: User[];
  boardData: BoardData | null;
}

export interface MarketListing {
  id: string;
  price: number;
  createdAt: number;
  itemName: string;
  rarity: Rarity;
  seller: User;
  item: {
    id: string;
    name: string;
    desc: string;
    type: string;
    rarity: Rarity;
    identifiedValue: number;
    isDestroyed: boolean;
  } | null;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  receiverId: string;
  content: string;
  isRead: boolean;
  createdAt: number;
  sender: User;
  receiver: User;
  mine: boolean;
}

export interface NotificationMessage {
  id: string;
  content: string;
  createdAt: number;
  offline: boolean;
  sender: User;
}

export interface Conversation {
  user: User;
  lastMessage: string;
  lastAt: number;
  lastMine: boolean;
  unread: number;
}

export interface FriendEntry {
  friendshipId: string;
  user: User;
  isSystem: boolean;
  since: number;
  relation?: string;
}
