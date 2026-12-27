import { Router } from 'express';
import { ANIMALS } from '../gameData.js';
import { authenticate } from '../auth.js';
import {
  createUser,
  fail,
  findUserByUsername,
  normalizeText,
  removeUserCascade,
  selfUser,
  validateUserName,
  validateUsername,
} from '../lib.js';
import { hashPassword, signToken, verifyPassword } from '../security.js';
import { data, persist, uid } from '../store.js';

const router = Router();

function isValidAvatar(value) {
  if (value === null || value === '') return true;
  if (/^preset:[a-z]+:(red|orange|yellow|green|teal|blue|purple|pink)$/.test(value)) return true;
  if (/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(value) && value.length <= 300000) return true;
  return false;
}

router.post('/register', (req, res) => {
  const { username, password, userName, animal } = req.body || {};
  if (!ANIMALS.some((a) => a.key === animal)) throw fail(400, '请选择动物角色');
  const user = createUser({
    username,
    password,
    userName: userName ? normalizeText(userName).replace(/^@/, '') : '',
    animal,
  });
  res.json({ token: signToken(user), user: selfUser(user) });
});

router.post('/login', (req, res) => {
  const { username, password } = req.body || {};
  const user = findUserByUsername(username);
  if (!user || !verifyPassword(password, user.passwordHash)) {
    throw fail(401, '用户名或密码不正确');
  }
  if (user.isBanned) throw fail(401, '账号已被封禁，请联系管理员');
  user.lastActiveAt = Date.now();
  persist();
  res.json({ token: signToken(user), user: selfUser(user) });
});

router.get('/me', authenticate, (req, res) => {
  res.json({ user: selfUser(req.user) });
});

router.get('/check-username', (req, res) => {
  const raw = normalizeText(req.query.username);
  const pattern = /^[\p{Script=Han}A-Za-z0-9_]{2,16}$/u;
  if (!pattern.test(raw)) {
    res.json({ available: false, message: '用户名需为 2–16 位汉字、字母、数字或下划线' });
    return;
  }
  const taken =
    raw.toLowerCase() === 'admin' || data().users.some((u) => u.username.toLowerCase() === raw.toLowerCase());
  res.json({ available: !taken, message: taken ? '该用户名已被占用' : '该用户名可以使用' });
});

router.get('/check-user-name', (req, res) => {
  const raw = normalizeText(req.query.userName).replace(/^@/, '');
  const pattern = /^[\p{Script=Han}A-Za-z0-9_]{1,16}$/u;
  if (!pattern.test(raw)) {
    res.json({ available: false, message: '自定义 ID 需为 1–16 位汉字、字母、数字或下划线' });
    return;
  }
  const taken = data().users.some((u) => (u.userName || '').toLowerCase() === raw.toLowerCase());
  res.json({ available: !taken, message: taken ? '该 ID 已被占用' : '该 ID 可以使用' });
});

router.patch('/profile', authenticate, (req, res) => {
  const { userName, avatar, animal } = req.body || {};
  const user = req.user;

  if (userName !== undefined) {
    const next = validateUserName(userName);
    const taken = data().users.some(
      (u) => u.id !== user.id && (u.userName || '').toLowerCase() === next.toLowerCase(),
    );
    if (taken) throw fail(409, '该 ID 已被占用');
    user.userName = next;
  }
  if (avatar !== undefined) {
    if (!isValidAvatar(avatar)) throw fail(400, '头像格式不正确');
    user.avatar = avatar || null;
  }
  if (animal !== undefined) {
    if (!ANIMALS.some((a) => a.key === animal)) throw fail(400, '动物角色不正确');
    user.animal = animal;
  }
  persist();
  res.json({ user: selfUser(user) });
});

router.post('/change-password', authenticate, (req, res) => {
  const { oldPassword, newPassword } = req.body || {};
  if (!verifyPassword(oldPassword, req.user.passwordHash)) throw fail(400, '旧密码不正确');
  if (String(newPassword || '').length < 4) throw fail(400, '新密码至少 4 位');
  if (String(newPassword).length > 100) throw fail(400, '新密码不能超过 100 位');
  if (String(oldPassword) === String(newPassword)) throw fail(400, '新密码不能与旧密码相同');
  req.user.passwordHash = hashPassword(newPassword);
  persist();
  res.json({ token: signToken(req.user), message: '密码修改成功，下次请用新密码登录' });
});

router.post('/delete-account', authenticate, (req, res) => {
  const { password } = req.body || {};
  if (!verifyPassword(password, req.user.passwordHash)) throw fail(400, '密码不正确');
  removeUserCascade(req.user.id);
  res.json({ ok: true, message: '账号已注销' });
});

router.post('/password-reset/request', (req, res) => {
  const username = validateUsername((req.body || {}).username);
  const pickupCode = normalizeText((req.body || {}).pickupCode);
  const note = normalizeText((req.body || {}).note).slice(0, 100);
  if (!/^[A-Za-z0-9]{4,8}$/.test(pickupCode)) throw fail(400, '取件码需为 4–8 位字母或数字');
  const user = data().users.find((u) => u.username.toLowerCase() === username.toLowerCase());
  if (!user) throw fail(404, '该用户名不存在');
  if (user.isAdmin) throw fail(400, '管理员账号不可通过此方式重置密码');
  if (data().passwordRequests.some((r) => r.userId === user.id && r.status === 'pending')) {
    throw fail(409, '你已有一条待审核的申请，请耐心等待');
  }
  data().passwordRequests.push({
    id: uid(),
    userId: user.id,
    username: user.username,
    pickupCode,
    note,
    status: 'pending',
    rejectReason: null,
    reviewedAt: null,
    createdAt: Date.now(),
  });
  persist();
  res.json({ ok: true, message: '申请已提交，请联系管理员审核' });
});

router.post('/password-reset/complete', (req, res) => {
  const username = validateUsername((req.body || {}).username);
  const pickupCode = normalizeText((req.body || {}).pickupCode);
  const newPassword = String((req.body || {}).newPassword || '');
  if (newPassword.length < 4) throw fail(400, '新密码至少 4 位');
  const user = data().users.find((u) => u.username.toLowerCase() === username.toLowerCase());
  if (!user) throw fail(404, '该用户名不存在');
  const request = data()
    .passwordRequests.filter((r) => r.userId === user.id)
    .sort((a, b) => b.createdAt - a.createdAt)[0];
  if (!request) throw fail(404, '没有找到重置申请');
  if (normalizeText(request.pickupCode) !== pickupCode) throw fail(400, '取件码不正确');
  if (request.status === 'pending') throw fail(409, '申请正在审核中，请稍后再试');
  if (request.status === 'rejected') throw fail(400, `申请已被驳回：${request.rejectReason || '请重新提交申请'}`);
  if (request.status === 'completed') throw fail(409, '该申请已使用，不可重复使用');
  request.status = 'completed';
  request.reviewedAt = Date.now();
  user.passwordHash = hashPassword(newPassword);
  persist();
  res.json({ ok: true, message: '密码已重置，请使用新密码登录' });
});

export default router;
