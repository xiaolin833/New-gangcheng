import { Router } from 'express';
import { authenticate } from '../auth.js';
import { fail } from '../lib.js';
import { data, findTemplate, makeItem, persist, uid } from '../store.js';
import { DIG_IDENTIFY_COST, ITEM_TEMPLATES } from '../gameData.js';

const router = Router();
router.use(authenticate);

const RARITY_WEIGHT = { common: 55, rare: 27, epic: 13, legendary: 5 };

function pickTemplate() {
  const total = ITEM_TEMPLATES.reduce((sum, t) => sum + RARITY_WEIGHT[t.rarity], 0);
  let roll = Math.random() * total;
  for (const tpl of ITEM_TEMPLATES) {
    roll -= RARITY_WEIGHT[tpl.rarity];
    if (roll <= 0) return tpl;
  }
  return ITEM_TEMPLATES[0];
}

function listingFor(inventoryId) {
  return data().marketListings.find((l) => l.inventoryId === inventoryId && l.status === 'active') || null;
}

router.post('/dig', (req, res) => {
  const template = pickTemplate();
  const item = makeItem(req.user.id, template.key, false);
  data().inventory.push(item);
  data().digLogs.unshift({
    id: uid(),
    userId: req.user.id,
    itemName: item.name,
    rarity: item.rarity,
    createdAt: Date.now(),
  });
  if (data().digLogs.length > 200) data().digLogs.length = 200;
  persist();
  res.json({ item, message: `你在瓦砾中挖到了「${item.name}」` });
});

router.get('/inventory', (req, res) => {
  const items = data()
    .inventory.filter((i) => i.userId === req.user.id)
    .sort((a, b) => b.createdAt - a.createdAt)
    .map((item) => ({
      ...item,
      listing: listingFor(item.id),
    }));
  res.json({ items, capacity: 72 });
});

router.post('/identify', (req, res) => {
  const { inventoryId } = req.body || {};
  const item = data().inventory.find((i) => i.id === inventoryId && i.userId === req.user.id);
  if (!item) throw fail(404, '文物不存在');
  if (item.isDestroyed) throw fail(400, '该文物已碎裂，无法鉴定');
  if (item.identified) throw fail(400, '该文物已经鉴定过了');
  if (data().marketListings.some((l) => l.inventoryId === item.id && l.status === 'active')) {
    throw fail(400, '已上架的文物不可鉴定');
  }
  if (req.user.coins < DIG_IDENTIFY_COST) throw fail(400, '唐币不足，鉴定需要 8 唐币');

  req.user.coins -= DIG_IDENTIFY_COST;
  const success = Math.random() < 0.62;
  if (success) {
    const value = Math.max(10, Math.round(item.baseValue * (0.65 + Math.random() * 0.9)));
    item.identified = true;
    item.identifiedValue = value;
    persist();
    res.json({
      success: true,
      value,
      item: { ...item, listing: null },
      message: `鉴定成功！「${item.name}」估值 ${value} 唐币`,
    });
  } else {
    item.isDestroyed = true;
    item.identified = true;
    item.identifiedValue = 0;
    persist();
    res.json({
      success: false,
      value: 0,
      item: { ...item, listing: null },
      message: `鉴定失败，「${item.name}」碎裂，价值归零`,
    });
  }
});

router.get('/dig-logs', (req, res) => {
  res.json({ logs: data().digLogs.filter((l) => l.userId === req.user.id).slice(0, 12) });
});

router.get('/skills', (req, res) => {
  const skills = data()
    .skills.filter((s) => s.userId === req.user.id)
    .map((s) => ({ ...s }));
  res.json({ skills });
});

router.post('/skills', (req, res) => {
  const { name, desc, damage, cost, type } = req.body || {};
  const cleanName = String(name || '').trim();
  if (cleanName.length < 2 || cleanName.length > 16) throw fail(400, '技能名称需为 2–16 个字符');
  const cleanType = ['attack', 'heal', 'freeze'].includes(type) ? type : 'attack';
  const cleanDamage = Math.max(0, Math.min(60, Math.round(Number(damage) || 0)));
  const cleanCost = Math.max(0, Math.min(10, Math.round(Number(cost) || 0)));
  if (data().skills.some((s) => s.userId === req.user.id && s.name === cleanName)) {
    throw fail(409, '你已有同名技能');
  }
  const skill = {
    id: uid(),
    userId: req.user.id,
    key: `custom_${uid().slice(0, 8)}`,
    name: cleanName,
    desc: String(desc || '').trim().slice(0, 80),
    damage: cleanDamage,
    cost: cleanCost,
    type: cleanType,
    range: cleanType === 'attack' ? 2 : 1,
    status: 'pending',
    creatorId: req.user.id,
    createdAt: Date.now(),
  };
  data().skills.push(skill);
  persist();
  res.json({ skill, message: '技能已提交，等待管理员审核' });
});

router.get('/templates', (req, res) => {
  res.json({ templates: ITEM_TEMPLATES });
});

export default router;
