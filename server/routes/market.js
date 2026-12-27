import { Router } from 'express';
import { authenticate } from '../auth.js';
import { fail, publicUser } from '../lib.js';
import { MAX_COIN_AMOUNT } from '../gameData.js';
import { data, persist, uid } from '../store.js';

const router = Router();
router.use(authenticate);

function activeListings() {
  const db = data();
  return db.marketListings
    .filter((l) => l.status === 'active')
    .sort((a, b) => b.createdAt - a.createdAt)
    .map((l) => {
      const item = db.inventory.find((i) => i.id === l.inventoryId);
      const seller = db.users.find((u) => u.id === l.sellerId);
      return {
        id: l.id,
        price: l.price,
        createdAt: l.createdAt,
        itemName: l.itemName,
        rarity: l.rarity,
        seller: publicUser(seller),
        item: item
          ? {
              id: item.id,
              name: item.name,
              desc: item.desc,
              type: item.type,
              rarity: item.rarity,
              identifiedValue: item.identifiedValue,
              isDestroyed: item.isDestroyed,
            }
          : null,
      };
    });
}

router.get('/listings', (req, res) => {
  res.json({ listings: activeListings() });
});

router.get('/mine', (req, res) => {
  const db = data();
  const listings = db.marketListings
    .filter((l) => l.sellerId === req.user.id)
    .sort((a, b) => b.createdAt - a.createdAt)
    .map((l) => ({
      id: l.id,
      price: l.price,
      status: l.status,
      itemName: l.itemName,
      rarity: l.rarity,
      createdAt: l.createdAt,
    }));
  res.json({ listings });
});

router.post('/list', (req, res) => {
  const { inventoryId, price } = req.body || {};
  const priceNum = Number(price);
  if (!Number.isInteger(priceNum) || priceNum < 1 || priceNum > MAX_COIN_AMOUNT) {
    throw fail(400, '价格需为 1–2147483647 的整数');
  }
  const item = data().inventory.find((i) => i.id === inventoryId && i.userId === req.user.id);
  if (!item) throw fail(404, '文物不存在');
  if (item.isDestroyed) throw fail(400, '已损毁的文物不可上架');
  if (!item.identified) throw fail(400, '请先鉴定后再上架');
  if (data().marketListings.some((l) => l.inventoryId === item.id && l.status === 'active')) {
    throw fail(400, '该文物已在市场上');
  }
  const listing = {
    id: uid(),
    inventoryId: item.id,
    sellerId: req.user.id,
    itemName: item.name,
    rarity: item.rarity,
    price: priceNum,
    status: 'active',
    createdAt: Date.now(),
  };
  data().marketListings.push(listing);
  persist();
  res.json({ listing, message: '已上架市场' });
});

router.post('/buy', (req, res) => {
  const { listingId } = req.body || {};
  const db = data();
  const listing = db.marketListings.find((l) => l.id === listingId && l.status === 'active');
  if (!listing) throw fail(404, '该挂单已不存在');
  if (listing.sellerId === req.user.id) throw fail(400, '不能购买自己的文物');
  const item = db.inventory.find((i) => i.id === listing.inventoryId);
  if (!item) throw fail(404, '文物不存在');
  const seller = db.users.find((u) => u.id === listing.sellerId);
  if (!seller) throw fail(404, '卖家不存在');
  if (req.user.coins < listing.price) throw fail(400, '唐币不足');

  req.user.coins -= listing.price;
  seller.coins += listing.price;
  item.userId = req.user.id;
  item.identified = true;
  listing.status = 'sold';
  listing.buyerId = req.user.id;
  listing.soldAt = Date.now();
  persist();
  res.json({ message: `你以 ${listing.price} 唐币购得「${item.name}」`, item });
});

router.post('/cancel', (req, res) => {
  const { listingId } = req.body || {};
  const listing = data().marketListings.find((l) => l.id === listingId && l.status === 'active');
  if (!listing) throw fail(404, '挂单不存在');
  if (listing.sellerId !== req.user.id && !req.user.isAdmin) throw fail(403, '无法操作他人挂单');
  listing.status = 'cancelled';
  persist();
  res.json({ ok: true, message: '已下架' });
});

export default router;
