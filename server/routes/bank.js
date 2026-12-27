import { Router } from 'express';
import { authenticate } from '../auth.js';
import { addBankRecord, fail } from '../lib.js';
import { LOAN_LIMIT, MAX_COIN_AMOUNT } from '../gameData.js';
import { data, persist } from '../store.js';

const router = Router();
router.use(authenticate);

const DAY = 24 * 60 * 60 * 1000;

function accrue(user) {
  const now = Date.now();
  if (user.bankBalance > 0 && user.bankAccruedAt) {
    const days = (now - user.bankAccruedAt) / DAY;
    const interest = Math.floor(user.bankBalance * 0.01 * days);
    if (interest > 0) {
      user.bankBalance += interest;
      user.bankAccruedAt = now;
    }
  } else {
    user.bankAccruedAt = now;
  }
  if (user.loanPrincipal > 0 && user.loanAccruedAt) {
    const days = (now - user.loanAccruedAt) / DAY;
    const interest = Math.ceil(user.loanPrincipal * 0.02 * days);
    if (interest > 0) {
      user.loanInterest = (user.loanInterest || 0) + interest;
      user.loanAccruedAt = now;
    }
  } else {
    user.loanAccruedAt = now;
  }
  persist();
}

function bankView(user) {
  accrue(user);
  const records = data()
    .bankRecords.filter((r) => r.userId === user.id)
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, 20)
    .map((r) => ({ ...r }));
  return {
    coins: user.coins,
    bankBalance: user.bankBalance || 0,
    loanPrincipal: user.loanPrincipal || 0,
    loanInterest: user.loanInterest || 0,
    loanLimit: LOAN_LIMIT,
    depositRate: 1,
    loanRate: 2,
    records,
  };
}

function readAmount(value) {
  const amount = Number(value);
  if (!Number.isInteger(amount) || amount < 1 || amount > MAX_COIN_AMOUNT) {
    throw fail(400, '金额需为 1–2147483647 的整数');
  }
  return amount;
}

router.get('/', (req, res) => {
  res.json(bankView(req.user));
});

router.post('/deposit', (req, res) => {
  const amount = readAmount((req.body || {}).amount);
  if (req.user.coins < amount) throw fail(400, '唐币不足');
  req.user.coins -= amount;
  req.user.bankBalance = (req.user.bankBalance || 0) + amount;
  req.user.bankAccruedAt = Date.now();
  addBankRecord(req.user.id, 'deposit', amount, req.user.bankBalance);
  persist();
  res.json({ ...bankView(req.user), message: `已存入 ${amount} 唐币` });
});

router.post('/withdraw', (req, res) => {
  const amount = readAmount((req.body || {}).amount);
  if ((req.user.bankBalance || 0) < amount) throw fail(400, '存款不足');
  req.user.bankBalance -= amount;
  req.user.coins += amount;
  addBankRecord(req.user.id, 'withdraw', amount, req.user.bankBalance);
  persist();
  res.json({ ...bankView(req.user), message: `已取出 ${amount} 唐币` });
});

router.post('/loan', (req, res) => {
  const amount = readAmount((req.body || {}).amount);
  if ((req.user.loanPrincipal || 0) + amount > LOAN_LIMIT) {
    throw fail(400, `借款本金上限为 ${LOAN_LIMIT} 唐币`);
  }
  req.user.loanPrincipal = (req.user.loanPrincipal || 0) + amount;
  req.user.loanAccruedAt = Date.now();
  req.user.coins += amount;
  addBankRecord(req.user.id, 'loan', amount, req.user.bankBalance || 0);
  persist();
  res.json({ ...bankView(req.user), message: `已借得 ${amount} 唐币，日息 2%` });
});

router.post('/repay', (req, res) => {
  const amount = readAmount((req.body || {}).amount);
  const debt = (req.user.loanPrincipal || 0) + (req.user.loanInterest || 0);
  if (debt <= 0) throw fail(400, '当前没有欠款');
  if (req.user.coins < amount) throw fail(400, '唐币不足');
  if (amount > debt) throw fail(400, '还款金额超过欠款总额');
  let remaining = amount;
  const interestPaid = Math.min(req.user.loanInterest || 0, remaining);
  req.user.loanInterest = (req.user.loanInterest || 0) - interestPaid;
  remaining -= interestPaid;
  if (remaining > 0) {
    req.user.loanPrincipal = Math.max(0, (req.user.loanPrincipal || 0) - remaining);
    remaining = 0;
  }
  req.user.coins -= amount;
  addBankRecord(req.user.id, 'repay', amount, req.user.bankBalance || 0);
  persist();
  res.json({ ...bankView(req.user), message: `已还款 ${amount} 唐币` });
});

export default router;
