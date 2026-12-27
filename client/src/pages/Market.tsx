import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ApiError, gameApi, marketApi } from '../api';
import {
  ConfirmDialog,
  EmptyState,
  Loading,
  Notice,
  PageHead,
  RarityBadge,
  UserAvatar,
} from '../components/Bits';
import { SfIcon } from '../components/SfIcon';
import { useAuth } from '../context/AuthContext';
import { animalOf, cn, formatCoins, timeAgo } from '../lib/game';
import type { Item, MarketListing } from '../types';

interface MyListing {
  id: string;
  itemName: string;
  rarity: string;
  price: number;
  status: string;
  createdAt: number;
}

export function MarketPage() {
  const { user, refresh } = useAuth();
  const [listings, setListings] = useState<MarketListing[]>([]);
  const [inventory, setInventory] = useState<Item[]>([]);
  const [mine, setMine] = useState<MyListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);
  const [buying, setBuying] = useState<MarketListing | null>(null);
  const [selectedItem, setSelectedItem] = useState('');
  const [price, setPrice] = useState('');

  const load = useCallback(async () => {
    try {
      const [market, inventoryData, mineData] = await Promise.all([
        marketApi.listings(),
        gameApi.inventory(),
        marketApi.mine(),
      ]);
      setListings(market.listings);
      setInventory(inventoryData.items);
      setMine(mineData.listings);
    } catch (error) {
      setNotice({ type: 'error', text: error instanceof ApiError ? error.message : '加载市场失败' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const sellable = useMemo(
    () => inventory.filter((item) => item.identified && !item.isDestroyed && !item.listing),
    [inventory],
  );

  const buy = async () => {
    if (!buying) return;
    setBusy(true);
    try {
      const result = await marketApi.buy(buying.id);
      setNotice({ type: 'success', text: result.message });
      setBuying(null);
      await Promise.all([load(), refresh()]);
    } catch (error) {
      setNotice({ type: 'error', text: error instanceof ApiError ? error.message : '购买失败' });
    } finally {
      setBusy(false);
    }
  };

  const list = async () => {
    if (!selectedItem) {
      setNotice({ type: 'error', text: '请选择要上架的文物' });
      return;
    }
    const priceNumber = Number(price);
    if (!Number.isInteger(priceNumber) || priceNumber < 1) {
      setNotice({ type: 'error', text: '请输入大于 0 的整数价格' });
      return;
    }
    setBusy(true);
    try {
      const result = await marketApi.list(selectedItem, priceNumber);
      setNotice({ type: 'success', text: result.message });
      setSelectedItem('');
      setPrice('');
      await load();
    } catch (error) {
      setNotice({ type: 'error', text: error instanceof ApiError ? error.message : '上架失败' });
    } finally {
      setBusy(false);
    }
  };

  const cancel = async (id: string) => {
    setBusy(true);
    try {
      const result = await marketApi.cancel(id);
      setNotice({ type: 'success', text: result.message });
      await load();
    } catch (error) {
      setNotice({ type: 'error', text: error instanceof ApiError ? error.message : '下架失败' });
    } finally {
      setBusy(false);
    }
  };

  const selectedInventory = inventory.find((item) => item.id === selectedItem);

  return (
    <div className="page">
      <PageHead
        title="市场"
        sub="唐城西市，奇珍异宝，价高者得。"
        action={<span className="chip">{listings.length} 件在售</span>}
      />

      {notice ? (
        <Notice type={notice.type} onClose={() => setNotice(null)}>
          {notice.text}
        </Notice>
      ) : null}

      {loading ? (
        <Loading text="正在开市…" />
      ) : (
        <>
          {listings.length === 0 ? (
            <section className="glass-card section">
              <EmptyState icon="store" title="市场今日冷清" desc="你可以先把背包中的文物鉴定后再上架。" />
            </section>
          ) : (
            <div className="market-grid">
              {listings.map((listing) => {
                const isMine = listing.seller?.id === user?.id;
                return (
                  <article key={listing.id} className="listing-card">
                    <div className="listing-top">
                      <span className="listing-emoji">
                        <SfIcon name={listing.item?.type === '法宝' ? 'sparkle' : 'scroll'} size={24} />
                      </span>
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div className="listing-title">
                          {listing.itemName}
                          <RarityBadge rarity={listing.rarity} />
                        </div>
                        <p className="listing-desc">{listing.item?.desc || '一件来历不明的旧物'}</p>
                      </div>
                    </div>
                    <div className="listing-bottom">
                      <span className="seller">
                        <UserAvatar
                          avatar={listing.seller?.avatar}
                          animal={listing.seller?.animal}
                          name={listing.seller?.userName}
                          size={22}
                          online={listing.seller?.isOnline}
                        />
                        @{listing.seller?.userName || '未知'}
                        <span className="tiny muted">· {timeAgo(listing.createdAt)}</span>
                      </span>
                      <div className="row-side">
                        <span className="price tnum">
                          {formatCoins(listing.price)}
                          <small>唐币</small>
                        </span>
                        <button
                          type="button"
                          className="btn btn-sm btn-primary"
                          disabled={isMine || busy}
                          onClick={() => setBuying(listing)}
                        >
                          {isMine ? '自己的' : '购买'}
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          <div className="home-grid">
            <section className="glass-card section">
              <div className="card-head">
                <h2 className="card-title">
                  <SfIcon name="store" size={18} />
                  出售藏品
                </h2>
                <span className="card-sub">
                  已鉴定 {sellable.length} 件可售
                </span>
              </div>
              {sellable.length === 0 ? (
                <EmptyState
                  icon="sparkles"
                  title="暂无可出售的文物"
                  desc="先去挖宝并完成鉴定，已鉴定且未损毁的文物才能上架。"
                />
              ) : (
                <div className="form">
                  <label className="field">
                    <span className="field-label">选择文物</span>
                    <select className="input" value={selectedItem} onChange={(event) => setSelectedItem(event.target.value)}>
                      <option value="">请选择一件文物</option>
                      {sellable.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.name} · 估值 {item.identifiedValue} 唐币
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="field">
                    <span className="field-label">售价（唐币）</span>
                    <input
                      className="input"
                      type="number"
                      min={1}
                      value={price}
                      onChange={(event) => setPrice(event.target.value)}
                      placeholder={selectedInventory ? `参考估值 ${selectedInventory.identifiedValue}` : '请输入整数价格'}
                    />
                  </label>
                  <div className="inline-form">
                    {selectedInventory ? (
                      <button
                        type="button"
                        className="btn btn-sm btn-ghost"
                        onClick={() => setPrice(String(selectedInventory.identifiedValue))}
                      >
                        按估值填写
                      </button>
                    ) : null}
                    <button type="button" className="btn btn-sm btn-primary" onClick={list} disabled={busy}>
                      上架市场
                    </button>
                  </div>
                  <p className="form-hint">上架后文物会锁定，售出所得进入你的唐币余额。</p>
                </div>
              )}
            </section>

            <section className="glass-card section">
              <div className="card-head">
                <h2 className="card-title">
                  <SfIcon name="scroll" size={18} />
                  我的挂单
                </h2>
                <Link to="/dig" className="small">
                  去鉴定
                </Link>
              </div>
              {mine.length === 0 ? (
                <EmptyState icon="store" title="没有挂单" desc="把鉴定好的文物挂到市场，等待有缘人。" />
              ) : (
                <div className="stack">
                  {mine.map((listing) => (
                    <div key={listing.id} className="row">
                      <div className="row-main">
                        <p className="row-title">
                          {listing.itemName}
                          <span className={cn('tag', listing.status === 'active' ? 'success' : '')}>
                            {listing.status === 'active' ? '在售' : listing.status === 'sold' ? '已售出' : '已下架'}
                          </span>
                        </p>
                        <p className="row-sub">
                          {formatCoins(listing.price)} 唐币 · {timeAgo(listing.createdAt)}
                        </p>
                      </div>
                      {listing.status === 'active' ? (
                        <button
                          type="button"
                          className="btn btn-sm btn-ghost"
                          onClick={() => cancel(listing.id)}
                          disabled={busy}
                        >
                          下架
                        </button>
                      ) : null}
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </>
      )}

      <ConfirmDialog
        open={Boolean(buying)}
        title="购买文物"
        desc={
          buying
            ? `确认以 ${formatCoins(buying.price)} 唐币购买「${buying.itemName}」吗？购买后文物进入你的背包。`
            : undefined
        }
        confirmText="确认购买"
        busy={busy}
        onCancel={() => setBuying(null)}
        onConfirm={buy}
      />

      <p className="tiny muted" style={{ textAlign: 'center' }}>
        当前持有 {formatCoins(user?.coins)} 唐币 · {animalOf(user?.animal).name} · @{user?.userName}
      </p>
    </div>
  );
}
