import crypto from 'node:crypto';
import { Router } from 'express';
import { authenticate, requireAdmin } from '../auth.js';
import { createUser, fail, publicUser, removeUserCascade, selfUser } from '../lib.js';
import { MAX_COIN_AMOUNT } from '../gameData.js';
import { data, makeItem, persist } from '../store.js';

const router = Router();
router.use(authenticate, requireAdmin);

function inventoryView(item) {
  const db = data();
  const owner = db.users.find((u) => u.id === item.userId);
  const listing = db.marketListings.find((l) => l.inventoryId === item.id && l.status === 'active');
  return {
    ...item,
    owner: publicUser(owner),
    listing: listing ? { id: listing.id, price: listing.price, status: listing.status } : null,
  };
}

router.get('/stats', (req, res) => {
  const db = data();
  res.json({
    users: db.users.filter((u) => !u.isAdmin).length,
    inventory: db.inventory.length,
    listings: db.marketListings.filter((l) => l.status === 'active').length,
    battles: db.battles.filter((b) => b.status === 'playing').length,
    pendingSkills: db.skills.filter((s) => s.status === 'pending').length,
    pendingPasswords: db.passwordRequests.filter((r) => r.status === 'pending').length,
  });
});

router.get('/users', (req, res) => {
  const q = String(req.query.q || '').trim().toLowerCase();
  const db = data();
  const users = db.users
    .filter((u) => !q || u.username.toLowerCase().includes(q) || (u.userName || '').toLowerCase().includes(q))
    .sort((a, b) => Number(b.isAdmin) - Number(a.isAdmin) || b.createdAt - a.createdAt)
    .map((u) => ({
      ...selfUser(u),
      inventoryCount: db.inventory.filter((i) => i.userId === u.id).length,
      isAdminFriend: !u.isAdmin,
    }));
  res.json({ users });
});

router.post('/users', (req, res) => {
  const { username, password, userName, animal, coins } = req.body || {};
  const user = createUser({ username, password, userName, animal, coins });
  res.json({ user: selfUser(user), message: '用户已创建' });
});

router.post('/users/:id/ban', (req, res) => {
  const user = data().users.find((u) => u.id === req.params.id);
  if (!user) throw fail(404, '用户不存在');
  if (user.isAdmin) throw fail(400, '管理员账号不可封禁');
  user.isBanned = Boolean((req.body || {}).banned);
  persist();
  res.json({ ok: true, message: user.isBanned ? '已封号' : '已解封' });
});

router.delete('/users/:id', (req, res) => {
  const user = data().users.find((u) => u.id === req.params.id);
  if (!user) throw fail(404, '用户不存在');
  removeUserCascade(user.id);
  res.json({ ok: true, message: '账号已删除' });
});

router.post('/users/:id/reward', (req, res) => {
  const user = data().users.find((u) => u.id === req.params.id);
  if (!user) throw fail(404, '用户不存在');
  const { coins, templateKey, quantity } = req.body || {};
  const coinAmount = Math.round(Number(coins) || 0);
  if (coinAmount < 0 || coinAmount > MAX_COIN_AMOUNT) throw fail(400, '唐币数量不合法');
  const count = Math.max(1, Math.min(50, Math.round(Number(quantity) || 1)));
  if (templateKey) {
    for (let i = 0; i < count; i += 1) {
      data().inventory.push(makeItem(user.id, templateKey, true));
    }
  }
  if (coinAmount > 0) user.coins = Math.min(MAX_COIN_AMOUNT, user.coins + coinAmount);
  persist();
  res.json({ ok: true, message: `已向 ${user.userName} 发放奖励` });
});

router.get('/inventory', (req, res) => {
  const userId = String(req.query.userId || '');
  const items = data()
    .inventory.filter((i) => !userId || i.userId === userId)
    .sort((a, b) => b.createdAt - a.createdAt)
    .map(inventoryView);
  res.json({ items });
});

router.delete('/inventory/:id', (req, res) => {
  const item = data().inventory.find((i) => i.id === req.params.id);
  if (!item) throw fail(404, '文物不存在');
  data().marketListings = data().marketListings.filter((l) => l.inventoryId !== item.id);
  data().inventory = data().inventory.filter((i) => i.id !== item.id);
  persist();
  res.json({ ok: true, message: '文物已删除' });
});

router.post('/inventory/:id/repair', (req, res) => {
  const item = data().inventory.find((i) => i.id === req.params.id);
  if (!item) throw fail(404, '文物不存在');
  const listing = data().marketListings.find(
    (l) => l.inventoryId === item.id && ['active', 'sold'].includes(l.status),
  );
  if (listing) throw fail(400, '已上架或已售出的文物不可修复');
  if (!item.isDestroyed) throw fail(400, '该文物无需修复');
  item.isDestroyed = false;
  item.identified = false;
  item.identifiedValue = 0;
  persist();
  res.json({ ok: true, message: '文物已修复' });
});

router.post('/inventory/:id/list', (req, res) => {
  const item = data().inventory.find((i) => i.id === req.params.id);
  if (!item) throw fail(404, '文物不存在');
  const price = Number((req.body || {}).price);
  if (!Number.isInteger(price) || price < 1 || price > MAX_COIN_AMOUNT) throw fail(400, '价格不合法');
  if (!item.identified) throw fail(400, '请先鉴定后再上架');
  if (item.isDestroyed) throw fail(400, '已损毁的文物不可上架');
  if (data().marketListings.some((l) => l.inventoryId === item.id && l.status === 'active')) {
    throw fail(400, '该文物已在市场上');
  }
  data().marketListings.push({
    id: crypto.randomUUID(),
    inventoryId: item.id,
    sellerId: item.userId,
    itemName: item.name,
    rarity: item.rarity,
    price,
    status: 'active',
    createdAt: Date.now(),
  });
  persist();
  res.json({ ok: true, message: '已上架市场' });
});

router.get('/skills', (req, res) => {
  const db = data();
  const status = String(req.query.status || '');
  const skills = db.skills
    .filter((s) => s.creatorId !== 'system')
    .filter((s) => !status || s.status === status)
    .sort((a, b) => b.createdAt - a.createdAt)
    .map((s) => ({ ...s, user: publicUser(db.users.find((u) => u.id === s.userId)) }));
  res.json({ skills });
});

router.post('/skills/:id/review', (req, res) => {
  const skill = data().skills.find((s) => s.id === req.params.id);
  if (!skill) throw fail(404, '技能不存在');
  const status = (req.body || {}).status;
  if (!['approved', 'rejected'].includes(status)) throw fail(400, '审核状态不正确');
  skill.status = status;
  skill.reviewedAt = Date.now();
  persist();
  res.json({ ok: true, message: status === 'approved' ? '技能已通过审核' : '技能已驳回' });
});

router.get('/password-requests', (req, res) => {
  const db = data();
  const requests = db.passwordRequests
    .sort((a, b) => b.createdAt - a.createdAt)
    .map((r) => ({ ...r, user: publicUser(db.users.find((u) => u.id === r.userId)) }));
  res.json({ requests });
});

router.post('/password-requests/:id/approve', (req, res) => {
  const request = data().passwordRequests.find((r) => r.id === req.params.id);
  if (!request) throw fail(404, '申请不存在');
  if (request.status !== 'pending') throw fail(409, '该申请已处理');
  request.status = 'approved';
  request.reviewedAt = Date.now();
  persist();
  res.json({ ok: true, message: '已通过申请，玩家现在可以重置密码' });
});

router.post('/password-requests/:id/reject', (req, res) => {
  const request = data().passwordRequests.find((r) => r.id === req.params.id);
  if (!request) throw fail(404, '申请不存在');
  if (request.status !== 'pending') throw fail(409, '该申请已处理');
  request.status = 'rejected';
  request.rejectReason = String((req.body || {}).reason || '信息不完整').slice(0, 60);
  request.reviewedAt = Date.now();
  persist();
  res.json({ ok: true, message: '已驳回申请' });
});

export default router;
