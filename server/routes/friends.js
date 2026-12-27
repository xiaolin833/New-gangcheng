import { Router } from 'express';
import { authenticate } from '../auth.js';
import { fail, publicUser } from '../lib.js';
import { data, persist, uid } from '../store.js';

const router = Router();
router.use(authenticate);

function friendshipBetween(a, b) {
  return data().friendships.find(
    (f) =>
      (f.requesterId === a && f.addresseeId === b) || (f.requesterId === b && f.addresseeId === a),
  );
}

function relationOf(viewerId, otherId, friendship) {
  if (!friendship) return 'none';
  if (friendship.status === 'accepted') return 'friend';
  if (friendship.status === 'pending') {
    return friendship.requesterId === viewerId ? 'pending-out' : 'pending-in';
  }
  return 'none';
}

router.get('/list', (req, res) => {
  const db = data();
  const friendships = db.friendships.filter(
    (f) => f.status === 'accepted' && (f.requesterId === req.user.id || f.addresseeId === req.user.id),
  );
  const friends = friendships
    .map((f) => {
      const otherId = f.requesterId === req.user.id ? f.addresseeId : f.requesterId;
      const other = db.users.find((u) => u.id === otherId);
      if (!other) return null;
      return { friendshipId: f.id, user: publicUser(other), isSystem: Boolean(f.isSystem), since: f.createdAt };
    })
    .filter(Boolean)
    .sort((a, b) => Number(b.user.isOnline) - Number(a.user.isOnline) || b.since - a.since);
  res.json({ friends });
});

router.get('/requests', (req, res) => {
  const db = data();
  const incoming = db.friendships
    .filter((f) => f.addresseeId === req.user.id && f.status === 'pending')
    .sort((a, b) => b.createdAt - a.createdAt)
    .map((f) => ({
      id: f.id,
      user: publicUser(db.users.find((u) => u.id === f.requesterId)),
      createdAt: f.createdAt,
    }));
  const outgoing = db.friendships
    .filter((f) => f.requesterId === req.user.id && f.status === 'pending')
    .sort((a, b) => b.createdAt - a.createdAt)
    .map((f) => ({
      id: f.id,
      user: publicUser(db.users.find((u) => u.id === f.addresseeId)),
      createdAt: f.createdAt,
    }));
  res.json({ incoming, outgoing });
});

router.get('/search', (req, res) => {
  const raw = String(req.query.q || '').trim();
  if (!raw) {
    res.json({ users: [] });
    return;
  }
  const keyword = raw.replace(/^@/, '').toLowerCase();
  const db = data();
  const users = db.users
    .filter((u) => u.id !== req.user.id && !u.isBanned)
    .filter((u) => {
      if (raw.startsWith('@')) return (u.userName || '').toLowerCase().includes(keyword);
      return (u.userName || '').toLowerCase().includes(keyword) || u.username.toLowerCase().includes(keyword);
    })
    .slice(0, 12)
    .map((u) => {
      const friendship = friendshipBetween(req.user.id, u.id);
      return { ...publicUser(u), relation: relationOf(req.user.id, u.id, friendship), friendshipId: friendship?.id || null };
    });
  res.json({ users });
});

router.post('/request', (req, res) => {
  const userId = String((req.body || {}).userId || '');
  const db = data();
  if (userId === req.user.id) throw fail(400, '不能添加自己为好友');
  const target = db.users.find((u) => u.id === userId);
  if (!target) throw fail(404, '用户不存在');
  const existing = friendshipBetween(req.user.id, userId);
  if (existing && existing.status === 'accepted') throw fail(409, '你们已经是好友');
  if (existing && existing.status === 'pending') {
    throw fail(409, existing.requesterId === req.user.id ? '已发送过申请，请等待对方处理' : '对方已向你发送申请，请到申请中处理');
  }
  if (existing && existing.status === 'rejected') {
    if (existing.requesterId === req.user.id) throw fail(409, '对方暂未接受你的好友申请');
    existing.requesterId = req.user.id;
    existing.addresseeId = userId;
    existing.status = 'pending';
    existing.createdAt = Date.now();
    persist();
    res.json({ ok: true, message: '好友申请已发送' });
    return;
  }
  db.friendships.push({
    id: uid(),
    requesterId: req.user.id,
    addresseeId: userId,
    status: 'pending',
    isSystem: false,
    createdAt: Date.now(),
  });
  persist();
  res.json({ ok: true, message: '好友申请已发送' });
});

router.post('/respond', (req, res) => {
  const { id, action } = req.body || {};
  if (!['accept', 'reject'].includes(action)) throw fail(400, '操作不正确');
  const friendship = data().friendships.find((f) => f.id === id);
  if (!friendship) throw fail(404, '申请不存在');
  if (friendship.addresseeId !== req.user.id) throw fail(403, '无法处理该申请');
  if (friendship.status !== 'pending') throw fail(409, '该申请已处理');
  friendship.status = action === 'accept' ? 'accepted' : 'rejected';
  persist();
  res.json({ ok: true, message: action === 'accept' ? '已添加好友' : '已拒绝申请' });
});

router.delete('/:id', (req, res) => {
  const friendship = data().friendships.find((f) => f.id === req.params.id);
  if (!friendship) throw fail(404, '好友关系不存在');
  if (friendship.requesterId !== req.user.id && friendship.addresseeId !== req.user.id) {
    throw fail(403, '无法操作该好友关系');
  }
  if (friendship.isSystem) throw fail(403, '管理员好友无法删除');
  data().friendships = data().friendships.filter((f) => f.id !== friendship.id);
  persist();
  res.json({ ok: true, message: '已删除好友' });
});

export default router;
