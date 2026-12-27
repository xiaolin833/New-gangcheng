import crypto from 'node:crypto';
import { hashPassword } from './security.js';
import { data, ensureAdminFriendship, ensureUserSkills, persist } from './store.js';

export class AppError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function fail(status, message) {
  return new AppError(status, message);
}

export function normalizeText(value) {
  return String(value ?? '')
    .replace(/[\uFF01-\uFF5E]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xfee0))
    .replace(/\u3000/g, ' ')
    .replace(/＠/g, '@')
    .trim();
}

const NAME_RE = /^[\p{Script=Han}A-Za-z0-9_]{2,16}$/u;
const USER_NAME_RE = /^[\p{Script=Han}A-Za-z0-9_]{1,16}$/u;

export function validateUsername(value) {
  const name = normalizeText(value);
  if (!NAME_RE.test(name)) throw fail(400, '用户名需为 2–16 位汉字、字母、数字或下划线');
  return name;
}

export function validateUserName(value) {
  const name = normalizeText(value).replace(/^@/, '');
  if (!name) throw fail(400, '请输入自定义 ID');
  if (!USER_NAME_RE.test(name)) throw fail(400, '自定义 ID 需为 1–16 位汉字、字母、数字或下划线');
  return name;
}

export function isOnline(user) {
  return Boolean(user && user.lastActiveAt && Date.now() - user.lastActiveAt < 60 * 1000);
}

export function publicUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    username: user.username,
    userName: user.userName || user.username,
    avatar: user.avatar || null,
    animal: user.animal,
    wins: user.wins || 0,
    losses: user.losses || 0,
    isOnline: isOnline(user),
    lastActiveAt: user.lastActiveAt || 0,
    isAdmin: Boolean(user.isAdmin),
    isBanned: Boolean(user.isBanned),
  };
}

export function selfUser(user) {
  return {
    ...publicUser(user),
    coins: user.coins,
    bankBalance: user.bankBalance || 0,
    loanPrincipal: user.loanPrincipal || 0,
    loanInterest: user.loanInterest || 0,
    createdAt: user.createdAt,
  };
}

export function touchUser(user) {
  user.lastActiveAt = Date.now();
  persist();
}

export function findUser(id) {
  return data().users.find((u) => u.id === id);
}

export function getUserOrThrow(id) {
  const user = findUser(id);
  if (!user) throw fail(404, '用户不存在');
  return user;
}

export function findUserByUsername(username) {
  const name = normalizeText(username).toLowerCase();
  return data().users.find(
    (u) => u.username.toLowerCase() === name || (u.userName || '').toLowerCase() === name,
  );
}

export function addCoins(user, amount) {
  user.coins = Math.max(0, Math.round(user.coins + amount));
  persist();
}

export function addBankRecord(userId, type, amount, balanceAfter) {
  data().bankRecords.push({
    id: crypto.randomUUID(),
    userId,
    type,
    amount,
    balanceAfter,
    createdAt: Date.now(),
  });
}

export function removeUserCascade(userId) {
  const db = data();
  const user = db.users.find((u) => u.id === userId);
  if (!user) return;
  if (user.isAdmin) throw fail(400, '管理员账号不可删除');
  db.inventory = db.inventory.filter((i) => i.userId !== userId);
  db.marketListings = db.marketListings.filter((l) => l.sellerId !== userId);
  db.chatMessages = db.chatMessages.filter((m) => m.senderId !== userId && m.receiverId !== userId);
  db.friendships = db.friendships.filter((f) => f.requesterId !== userId && f.addresseeId !== userId);
  db.skills = db.skills.filter((s) => s.userId !== userId);
  db.passwordRequests = db.passwordRequests.filter((r) => r.userId !== userId);
  db.users = db.users.filter((u) => u.id !== userId);
  for (const battle of db.battles) {
    if (battle.playerIds.includes(userId)) {
      battle.playerIds = battle.playerIds.filter((id) => id !== userId);
      if (battle.winnerId === userId) battle.winnerId = null;
    }
  }
  persist();
}

export function createUser({ username, password, userName, animal, coins = 100, isAdmin = false }) {
  const db = data();
  const normalized = validateUsername(username);
  const finalUserName = userName
    ? validateUserName(userName)
    : `user_${String(Math.floor(Math.random() * 90000000) + 10000000)}`;
  const lower = normalized.toLowerCase();
  if (lower === 'admin' && !isAdmin) throw fail(409, '该用户名已被占用');
  if (db.users.some((u) => u.username.toLowerCase() === lower)) throw fail(409, '该用户名已被占用');
  if (db.users.some((u) => (u.userName || '').toLowerCase() === finalUserName.toLowerCase())) {
    throw fail(409, '该 ID 已被占用');
  }
  if (String(password ?? '').length < 4) throw fail(400, '密码至少 4 位');
  const user = {
    id: crypto.randomUUID(),
    username: normalized,
    userName: finalUserName,
    passwordHash: hashPassword(password),
    avatar: null,
    animal: animal || 'fox',
    coins: Math.max(0, Math.min(100000000, Math.round(Number(coins) || 0))),
    bankBalance: 0,
    loanPrincipal: 0,
    loanInterest: 0,
    loanAccruedAt: Date.now(),
    bankAccruedAt: Date.now(),
    wins: 0,
    losses: 0,
    isAdmin,
    isBanned: false,
    createdAt: Date.now(),
    lastActiveAt: Date.now(),
  };
  db.users.push(user);
  ensureAdminFriendship(db, user.id);
  ensureUserSkills(db, user.id);
  persist();
  return user;
}
