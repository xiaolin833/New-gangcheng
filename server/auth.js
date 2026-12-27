import { fail } from './lib.js';
import { hashFingerprint, readToken } from './security.js';
import { data, persist } from './store.js';

export function authenticate(req, res, next) {
  try {
    const header = String(req.headers.authorization || '');
    const token = header.startsWith('Bearer ') ? header.slice(7) : '';
    const payload = readToken(token);
    if (!payload) throw fail(401, '登录已过期，请重新登录');
    const user = data().users.find((u) => u.id === payload.uid);
    if (!user) throw fail(401, '账号不存在');
    if (user.isBanned) throw fail(401, '账号已被封禁，请联系管理员');
    if (hashFingerprint(user.passwordHash) !== payload.fp) throw fail(401, '登录已过期，请重新登录');
    user.lastActiveAt = Date.now();
    persist();
    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
}

export function requireAdmin(req, res, next) {
  if (!req.user || !req.user.isAdmin) {
    next(fail(403, '仅管理员可操作'));
    return;
  }
  next();
}

export function optionalUser(req) {
  const header = String(req.headers.authorization || '');
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  const payload = readToken(token);
  if (!payload) return null;
  return data().users.find((u) => u.id === payload.uid) || null;
}
