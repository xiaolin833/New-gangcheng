import type {
  Battle,
  ChatMessage,
  Conversation,
  FriendEntry,
  Item,
  MarketListing,
  NotificationMessage,
  Skill,
  User,
} from './types';

const TOKEN_KEY = 'xgc_token';

export function getToken(): string {
  return localStorage.getItem(TOKEN_KEY) || '';
}

export function setToken(token: string) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
}

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      method: init.method || 'GET',
      headers,
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
    });
  } catch {
    throw new ApiError(0, '网络连接失败，请稍后重试');
  }
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new ApiError(response.status, payload.message || '请求失败，请稍后再试');
  }
  return payload as T;
}

interface AuthResult {
  token: string;
  user: User;
}

export const authApi = {
  register: (body: { username: string; password: string; userName?: string; animal: string }) =>
    request<AuthResult>('/auth/register', { method: 'POST', body }),
  login: (body: { username: string; password: string }) =>
    request<AuthResult>('/auth/login', { method: 'POST', body }),
  me: () => request<{ user: User }>('/auth/me'),
  checkUsername: (username: string) =>
    request<{ available: boolean; message: string }>(`/auth/check-username?username=${encodeURIComponent(username)}`),
  checkUserName: (userName: string) =>
    request<{ available: boolean; message: string }>(`/auth/check-user-name?userName=${encodeURIComponent(userName)}`),
  updateProfile: (body: { userName?: string; avatar?: string | null; animal?: string }) =>
    request<{ user: User }>('/auth/profile', { method: 'PATCH', body }),
  changePassword: (body: { oldPassword: string; newPassword: string }) =>
    request<{ token: string; message: string }>('/auth/change-password', { method: 'POST', body }),
  deleteAccount: (password: string) =>
    request<{ ok: boolean; message: string }>('/auth/delete-account', { method: 'POST', body: { password } }),
  requestPasswordReset: (body: { username: string; pickupCode: string; note?: string }) =>
    request<{ ok: boolean; message: string }>('/auth/password-reset/request', { method: 'POST', body }),
  completePasswordReset: (body: { username: string; pickupCode: string; newPassword: string }) =>
    request<{ ok: boolean; message: string }>('/auth/password-reset/complete', { method: 'POST', body }),
};

export const gameApi = {
  dig: () => request<{ item: Item; message: string }>('/game/dig', { method: 'POST' }),
  inventory: () => request<{ items: Item[]; capacity: number }>('/game/inventory'),
  identify: (inventoryId: string) =>
    request<{ success: boolean; value: number; item: Item; message: string }>('/game/identify', {
      method: 'POST',
      body: { inventoryId },
    }),
  digLogs: () => request<{ logs: { id: string; itemName: string; rarity: string; createdAt: number }[] }>('/game/dig-logs'),
  skills: () => request<{ skills: Skill[] }>('/game/skills'),
  submitSkill: (body: { name: string; desc: string; damage: number; cost: number; type: string }) =>
    request<{ skill: Skill; message: string }>('/game/skills', { method: 'POST', body }),
  templates: () => request<{ templates: { key: string; name: string; rarity: string; baseValue: number; type: string }[] }>(
    '/game/templates',
  ),
};

export const battleApi = {
  create: () => request<{ battle: Battle }>('/battle/create', { method: 'POST' }),
  robot: () => request<{ battle: Battle }>('/battle/duel/robot', { method: 'POST' }),
  room: () => request<{ battle: Battle }>('/battle/duel/room', { method: 'POST' }),
  join: (roomCode: string) =>
    request<{ battle: Battle }>('/battle/duel/join', { method: 'POST', body: { roomCode } }),
  match: () => request<{ battle: Battle; message?: string }>('/battle/duel/match', { method: 'POST' }),
  list: () =>
    request<{
      battles: { id: string; mode: string; status: string; roomCode: string | null; winnerId: string | null; createdAt: number }[];
      rooms: { id: string; roomCode: string; owner: User }[];
    }>('/battle/list'),
  get: (id: string) => request<{ battle: Battle }>(`/battle/${id}`),
  roll: (id: string) => request<{ battle: Battle }>(`/battle/${id}/roll`, { method: 'POST' }),
  move: (id: string, x: number, y: number) =>
    request<{ battle: Battle }>(`/battle/${id}/move`, { method: 'POST', body: { x, y } }),
  skill: (id: string, skillKey: string, x?: number, y?: number) =>
    request<{ battle: Battle }>(`/battle/${id}/skill`, { method: 'POST', body: { skillKey, x, y } }),
  endTurn: (id: string) => request<{ battle: Battle }>(`/battle/${id}/end-turn`, { method: 'POST' }),
  quit: (id: string) => request<{ ok: boolean; message: string; battle?: Battle }>(`/battle/${id}/quit`, { method: 'POST' }),
};

export const marketApi = {
  listings: () => request<{ listings: MarketListing[] }>('/market/listings'),
  mine: () =>
    request<{ listings: { id: string; itemName: string; rarity: string; price: number; status: string; createdAt: number }[] }>(
      '/market/mine',
    ),
  list: (inventoryId: string, price: number) =>
    request<{ message: string }>('/market/list', { method: 'POST', body: { inventoryId, price } }),
  buy: (listingId: string) => request<{ message: string; item: Item }>('/market/buy', { method: 'POST', body: { listingId } }),
  cancel: (listingId: string) => request<{ message: string }>('/market/cancel', { method: 'POST', body: { listingId } }),
};

export interface BankInfo {
  coins: number;
  bankBalance: number;
  loanPrincipal: number;
  loanInterest: number;
  loanLimit: number;
  depositRate: number;
  loanRate: number;
  records: { id: string; type: string; amount: number; balanceAfter: number; createdAt: number }[];
  message?: string;
}

export const bankApi = {
  get: () => request<BankInfo>('/bank'),
  deposit: (amount: number) => request<BankInfo>('/bank/deposit', { method: 'POST', body: { amount } }),
  withdraw: (amount: number) => request<BankInfo>('/bank/withdraw', { method: 'POST', body: { amount } }),
  loan: (amount: number) => request<BankInfo>('/bank/loan', { method: 'POST', body: { amount } }),
  repay: (amount: number) => request<BankInfo>('/bank/repay', { method: 'POST', body: { amount } }),
};

export const chatApi = {
  heartbeat: () => request<{ ok: boolean; unreadTotal: number }>('/chat/heartbeat', { method: 'POST' }),
  conversations: () => request<{ conversations: Conversation[]; unreadTotal: number }>('/chat/conversations'),
  messages: (userId: string) =>
    request<{ messages: ChatMessage[]; partner: User }>(`/chat/messages?userId=${encodeURIComponent(userId)}`),
  send: (receiverId: string, content: string) =>
    request<{ message: ChatMessage }>('/chat/messages', { method: 'POST', body: { receiverId, content } }),
  notifications: () =>
    request<{ messages: NotificationMessage[]; offlineCount: number; unreadTotal: number }>('/chat/notifications'),
};

export const friendsApi = {
  list: () => request<{ friends: FriendEntry[] }>('/friends/list'),
  requests: () => request<{ incoming: { id: string; user: User; createdAt: number }[]; outgoing: { id: string; user: User }[] }>(
    '/friends/requests',
  ),
  search: (q: string) => request<{ users: (User & { relation: string; friendshipId: string | null })[] }>(
    `/friends/search?q=${encodeURIComponent(q)}`,
  ),
  request: (userId: string) => request<{ message: string }>('/friends/request', { method: 'POST', body: { userId } }),
  respond: (id: string, action: 'accept' | 'reject') =>
    request<{ message: string }>('/friends/respond', { method: 'POST', body: { id, action } }),
  remove: (id: string) => request<{ message: string }>(`/friends/${id}`, { method: 'DELETE' }),
};

export const adminApi = {
  stats: () =>
    request<{ users: number; inventory: number; listings: number; battles: number; pendingSkills: number; pendingPasswords: number }>(
      '/admin/stats',
    ),
  users: (q = '') => request<{ users: User[] }>(`/admin/users?q=${encodeURIComponent(q)}`),
  createUser: (body: { username: string; password: string; userName?: string; animal: string; coins: number }) =>
    request<{ user: User; message: string }>('/admin/users', { method: 'POST', body }),
  ban: (id: string, banned: boolean) =>
    request<{ message: string }>(`/admin/users/${id}/ban`, { method: 'POST', body: { banned } }),
  removeUser: (id: string) => request<{ message: string }>(`/admin/users/${id}`, { method: 'DELETE' }),
  reward: (id: string, body: { coins: number; templateKey?: string; quantity?: number }) =>
    request<{ message: string }>(`/admin/users/${id}/reward`, { method: 'POST', body }),
  inventory: (userId = '') => request<{ items: Item[] }>(`/admin/inventory?userId=${encodeURIComponent(userId)}`),
  removeItem: (id: string) => request<{ message: string }>(`/admin/inventory/${id}`, { method: 'DELETE' }),
  repairItem: (id: string) => request<{ message: string }>(`/admin/inventory/${id}/repair`, { method: 'POST' }),
  listItem: (id: string, price: number) =>
    request<{ message: string }>(`/admin/inventory/${id}/list`, { method: 'POST', body: { price } }),
  skills: (status = '') => request<{ skills: Skill[] }>(`/admin/skills?status=${encodeURIComponent(status)}`),
  reviewSkill: (id: string, status: 'approved' | 'rejected') =>
    request<{ message: string }>(`/admin/skills/${id}/review`, { method: 'POST', body: { status } }),
  passwordRequests: () =>
    request<{
      requests: {
        id: string;
        username: string;
        pickupCode: string;
        note: string;
        status: string;
        rejectReason: string | null;
        createdAt: number;
        user: User;
      }[];
    }>('/admin/password-requests'),
  approvePassword: (id: string) => request<{ message: string }>(`/admin/password-requests/${id}/approve`, { method: 'POST' }),
  rejectPassword: (id: string, reason: string) =>
    request<{ message: string }>(`/admin/password-requests/${id}/reject`, { method: 'POST', body: { reason } }),
};
