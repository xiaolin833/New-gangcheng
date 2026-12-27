import { Router } from 'express';
import { authenticate } from '../auth.js';
import { fail, publicUser, touchUser } from '../lib.js';
import { data, persist, uid } from '../store.js';

const router = Router();
router.use(authenticate);

function unreadTotal(userId) {
  return data().chatMessages.filter((m) => m.receiverId === userId && !m.isRead).length;
}

function messageView(message, viewerId) {
  const db = data();
  const sender = db.users.find((u) => u.id === message.senderId);
  const receiver = db.users.find((u) => u.id === message.receiverId);
  return {
    id: message.id,
    senderId: message.senderId,
    receiverId: message.receiverId,
    content: message.content,
    isRead: message.isRead,
    createdAt: message.createdAt,
    sender: publicUser(sender),
    receiver: publicUser(receiver),
    mine: message.senderId === viewerId,
  };
}

router.post('/heartbeat', (req, res) => {
  touchUser(req.user);
  res.json({ ok: true, unreadTotal: unreadTotal(req.user.id) });
});

router.get('/conversations', (req, res) => {
  const db = data();
  const me = req.user.id;
  const related = db.chatMessages.filter((m) => m.senderId === me || m.receiverId === me);
  const map = new Map();
  for (const message of related) {
    const partnerId = message.senderId === me ? message.receiverId : message.senderId;
    const partner = db.users.find((u) => u.id === partnerId);
    if (!partner) continue;
    const entry = map.get(partnerId) || { partner, last: message, unread: 0 };
    if (message.createdAt > entry.last.createdAt) entry.last = message;
    if (message.receiverId === me && !message.isRead) entry.unread += 1;
    map.set(partnerId, entry);
  }
  const conversations = [...map.values()]
    .sort((a, b) => b.last.createdAt - a.last.createdAt)
    .map(({ partner, last, unread }) => ({
      user: publicUser(partner),
      lastMessage: last.content,
      lastAt: last.createdAt,
      lastMine: last.senderId === me,
      unread,
    }));
  res.json({ conversations, unreadTotal: unreadTotal(me) });
});

router.get('/messages', (req, res) => {
  const partnerId = String(req.query.userId || '');
  const db = data();
  const partner = db.users.find((u) => u.id === partnerId);
  if (!partner) throw fail(404, '用户不存在');
  const messages = db.chatMessages
    .filter(
      (m) =>
        (m.senderId === req.user.id && m.receiverId === partnerId) ||
        (m.senderId === partnerId && m.receiverId === req.user.id),
    )
    .sort((a, b) => a.createdAt - b.createdAt)
    .map((m) => {
      if (m.receiverId === req.user.id) {
        m.isRead = true;
        m.notified = true;
      }
      return messageView(m, req.user.id);
    });
  persist();
  res.json({ messages, partner: publicUser(partner) });
});

router.post('/messages', (req, res) => {
  const receiverId = String((req.body || {}).receiverId || '');
  const content = String((req.body || {}).content || '').trim();
  if (!content) throw fail(400, '消息不能为空');
  if (content.length > 500) throw fail(400, '消息不能超过 500 字');
  const db = data();
  const receiver = db.users.find((u) => u.id === receiverId);
  if (!receiver) throw fail(404, '收信人不存在');
  if (receiver.id === req.user.id) throw fail(400, '不能给自己发消息');
  const message = {
    id: uid(),
    senderId: req.user.id,
    receiverId,
    content,
    isRead: false,
    notified: false,
    offline: !receiver.lastActiveAt || Date.now() - receiver.lastActiveAt > 60 * 1000,
    createdAt: Date.now(),
  };
  db.chatMessages.push(message);
  persist();
  res.json({ message: messageView(message, req.user.id) });
});

router.get('/notifications', (req, res) => {
  const db = data();
  const pending = db.chatMessages.filter((m) => m.receiverId === req.user.id && !m.notified);
  for (const message of pending) message.notified = true;
  persist();
  const messages = pending
    .sort((a, b) => a.createdAt - b.createdAt)
    .map((m) => ({
      id: m.id,
      content: m.content,
      createdAt: m.createdAt,
      offline: Boolean(m.offline),
      sender: publicUser(db.users.find((u) => u.id === m.senderId)),
    }));
  res.json({
    messages,
    offlineCount: messages.filter((m) => m.offline).length,
    unreadTotal: unreadTotal(req.user.id),
  });
});

export default router;
