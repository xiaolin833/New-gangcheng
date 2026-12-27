import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ApiError, gameApi } from '../api';
import { EmptyState, Loading, Modal, Notice, PageHead, RarityBadge } from '../components/Bits';
import { SfIcon } from '../components/SfIcon';
import { useAuth } from '../context/AuthContext';
import { cn, formatCoins, timeAgo } from '../lib/game';
import type { Item, Skill } from '../types';

const IDENTIFY_COST = 8;

interface LogEntry {
  id: string;
  itemName: string;
  rarity: string;
  createdAt: number;
}

export function DigPage() {
  const { user, refresh } = useAuth();
  const [items, setItems] = useState<Item[]>([]);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [skills, setSkills] = useState<Skill[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Item | null>(null);
  const [busyDig, setBusyDig] = useState(false);
  const [busyIdentify, setBusyIdentify] = useState(false);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [skillOpen, setSkillOpen] = useState(false);
  const [skillBusy, setSkillBusy] = useState(false);
  const [skillError, setSkillError] = useState('');
  const [skillForm, setSkillForm] = useState({ name: '', desc: '', damage: 15, cost: 2, type: 'attack' });

  const load = async () => {
    try {
      const [inventory, digLogs, skillData] = await Promise.all([
        gameApi.inventory(),
        gameApi.digLogs(),
        gameApi.skills(),
      ]);
      setItems(inventory.items);
      setLogs(digLogs.logs);
      setSkills(skillData.skills);
    } catch (error) {
      setNotice({ type: 'error', text: error instanceof ApiError ? error.message : '加载失败' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const dig = async () => {
    setBusyDig(true);
    setNotice(null);
    try {
      const result = await gameApi.dig();
      setItems((prev) => [result.item, ...prev]);
      setLogs((prev) => [
        { id: result.item.id, itemName: result.item.name, rarity: result.item.rarity, createdAt: Date.now() },
        ...prev,
      ].slice(0, 12));
      setNotice({ type: 'success', text: result.message });
      setSelected(result.item);
    } catch (error) {
      setNotice({ type: 'error', text: error instanceof ApiError ? error.message : '挖宝失败' });
    } finally {
      setBusyDig(false);
    }
  };

  const identify = async (item: Item) => {
    setBusyIdentify(true);
    setNotice(null);
    try {
      const result = await gameApi.identify(item.id);
      const updated = { ...result.item, listing: null };
      setItems((prev) => prev.map((row) => (row.id === updated.id ? updated : row)));
      setSelected(updated);
      setNotice({ type: result.success ? 'success' : 'error', text: result.message });
      await refresh();
    } catch (error) {
      setNotice({ type: 'error', text: error instanceof ApiError ? error.message : '鉴定失败' });
    } finally {
      setBusyIdentify(false);
    }
  };

  const submitSkill = async (event: FormEvent) => {
    event.preventDefault();
    setSkillError('');
    setSkillBusy(true);
    try {
      const result = await gameApi.submitSkill({
        name: skillForm.name,
        desc: skillForm.desc,
        damage: Number(skillForm.damage),
        cost: Number(skillForm.cost),
        type: skillForm.type,
      });
      setSkills((prev) => [...prev, result.skill]);
      setSkillOpen(false);
      setSkillForm({ name: '', desc: '', damage: 15, cost: 2, type: 'attack' });
      setNotice({ type: 'success', text: result.message });
    } catch (error) {
      setSkillError(error instanceof ApiError ? error.message : '提交失败');
    } finally {
      setSkillBusy(false);
    }
  };

  const coins = user?.coins || 0;
  const slots = Array.from({ length: 72 }, (_, index) => items[index] || null);

  return (
    <div className="page">
      <PageHead title="挖宝" sub="后院瓦砾之下，藏着盛唐的旧物。" action={<span className="chip coin">鉴定 8 唐币</span>} />

      <section className="dig-card glass-card">
        <div className="card-head">
          <h2 className="card-title">
            <SfIcon name="sparkles" size={18} />
            长安后院
          </h2>
          <span className="chip" style={{ background: 'rgba(255,255,255,.16)', color: '#fff' }}>
            背包 {items.length}/72
          </span>
        </div>
        <p className="dig-hint">
          挥下第一铲，可能挖到开元通宝，也可能是传世孤品。挖宝不花唐币，鉴定每件 8 唐币，失败会碎裂。
        </p>
        <div className="dig-actions">
          <button type="button" className="btn btn-light" onClick={dig} disabled={busyDig}>
            <SfIcon name="sparkles" size={17} />
            {busyDig ? '正在挖掘…' : '挥铲挖宝'}
          </button>
          <Link to="/market" className="btn btn-glass">
            <SfIcon name="store" size={17} />
            去市场
          </Link>
        </div>
      </section>

      {notice ? (
        <Notice type={notice.type} onClose={() => setNotice(null)}>
          {notice.text}
        </Notice>
      ) : null}

      <section className="glass-card section">
        <div className="card-head">
          <h2 className="card-title">
            <SfIcon name="scroll" size={18} />
            我的背包
          </h2>
          <span className="card-sub">
            唐币 {formatCoins(coins)} · 已鉴定 {items.filter((i) => i.identified).length} 件
          </span>
        </div>
        {loading ? (
          <Loading />
        ) : (
          <div className="backpack-grid">
            {slots.map((item, index) =>
              item ? (
                <button
                  key={item.id}
                  type="button"
                  className={cn(
                    'slot',
                    `rarity-${item.rarity}`,
                    item.identified && !item.isDestroyed && 'is-identified',
                    item.isDestroyed && 'is-destroyed',
                  )}
                  onClick={() => setSelected(item)}
                  title={item.name}
                >
                  <SfIcon name={item.type === '法宝' ? 'sparkle' : 'scroll'} size={19} />
                  <span className="slot-name">{item.name}</span>
                  {!item.identified ? <span className="slot-badge tiny muted">未鉴</span> : null}
                  {item.listing ? <span className="slot-badge tiny" style={{ color: 'var(--warning)' }}>售</span> : null}
                </button>
              ) : (
                <span key={`empty-${index}`} className="slot is-empty" aria-hidden="true" />
              ),
            )}
          </div>
        )}
      </section>

      <section className="glass-card section">
        <div className="card-head">
          <h2 className="card-title">
            <SfIcon name="clock" size={18} />
            最近挖掘
          </h2>
          <span className="card-sub">最多保留 12 条</span>
        </div>
        {logs.length === 0 ? (
          <EmptyState icon="clock" title="暂无记录" desc="挖到的文物会出现在这里。" />
        ) : (
          <div className="stack">
            {logs.map((log) => (
              <div key={log.id} className="row">
                <div className="row-main">
                  <p className="row-title">
                    {log.itemName}
                    <RarityBadge rarity={log.rarity} />
                  </p>
                  <p className="row-sub">{timeAgo(log.createdAt)}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="glass-card section">
        <div className="card-head">
          <h2 className="card-title">
            <SfIcon name="sparkles" size={18} />
            我的技能
          </h2>
          <button type="button" className="btn btn-sm" onClick={() => setSkillOpen(true)}>
            <SfIcon name="plus" size={15} />
            自创技能
          </button>
        </div>
        <div className="stack">
          {skills.map((skill) => (
            <div key={skill.id || skill.key} className="row">
              <span className="skill-icon">
                <SfIcon name={skill.type === 'heal' ? 'heart' : skill.type === 'freeze' ? 'snow' : 'sword'} size={17} />
              </span>
              <div className="row-main">
                <p className="row-title">
                  {skill.name}
                  <span
                    className={cn(
                      'tag',
                      skill.status === 'approved' ? 'success' : skill.status === 'pending' ? 'warning' : 'danger',
                    )}
                  >
                    {skill.status === 'approved' ? '已通过' : skill.status === 'pending' ? '审核中' : '已驳回'}
                  </span>
                </p>
                <p className="row-sub">{skill.desc || '暂无描述'}</p>
              </div>
              <div className="row-side tiny muted">
                伤害 {skill.damage} · 法力 {skill.cost}
              </div>
            </div>
          ))}
        </div>
        <p className="form-hint" style={{ marginTop: 10 }}>
          已通过审核的技能可在对战中施展；新技能需管理员审核。
        </p>
      </section>

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title="文物详情"
        footer={
          selected ? (
            selected.identified ? (
              selected.isDestroyed ? (
                <>
                  <button type="button" className="btn btn-ghost" onClick={() => setSelected(null)}>
                    关闭
                  </button>
                  <Link to="/market" className="btn btn-primary">
                    去市场看看
                  </Link>
                </>
              ) : (
                <>
                  <button type="button" className="btn btn-ghost" onClick={() => setSelected(null)}>
                    关闭
                  </button>
                  <Link to="/market" className="btn btn-primary">
                    去市场出售
                  </Link>
                </>
              )
            ) : (
              <>
                <button type="button" className="btn btn-ghost" onClick={() => setSelected(null)}>
                  稍后再说
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => selected && identify(selected)}
                  disabled={busyIdentify || coins < IDENTIFY_COST}
                >
                  {busyIdentify ? '鉴定中…' : `鉴定 · ${IDENTIFY_COST} 唐币`}
                </button>
              </>
            )
          ) : null
        }
      >
        {selected ? (
          <>
            <div className="item-hero">
              <span className="item-emoji">
                <SfIcon name={selected.type === '法宝' ? 'sparkle' : 'scroll'} size={30} />
              </span>
              <div>
                <p className="item-name">{selected.name}</p>
                <div className="item-meta">
                  <RarityBadge rarity={selected.rarity} />
                  <span>{selected.type}</span>
                  <span>
                    {selected.identified
                      ? selected.isDestroyed
                        ? '已损毁 · 价值 0 唐币'
                        : `已鉴定 · ${selected.identifiedValue} 唐币`
                      : '未鉴定'}
                  </span>
                </div>
              </div>
            </div>
            <p className="item-desc">{selected.desc}</p>
            <div className="divider" style={{ margin: '12px 0' }} />
            <div className="stack">
              <p className="small muted">
                {selected.identified
                  ? selected.isDestroyed
                    ? '这件文物在鉴定中碎裂，只剩残片，无法上架出售。'
                    : '已鉴定文物可以上架市场，也可以在对战中作为法宝使用。'
                  : '鉴定需要 8 唐币。成功会得到一个估值，失败则文物碎裂、价值归零。'}
              </p>
              {selected.listing ? (
                <Notice type="info">该文物正在市场挂单，价格 {selected.listing.price} 唐币</Notice>
              ) : null}
              {!selected.identified && coins < IDENTIFY_COST ? <Notice type="error">唐币不足，无法鉴定</Notice> : null}
            </div>
          </>
        ) : null}
      </Modal>

      <Modal
        open={skillOpen}
        onClose={() => setSkillOpen(false)}
        title="自创技能"
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setSkillOpen(false)} disabled={skillBusy}>
              取消
            </button>
            <button type="submit" form="skill-form" className="btn btn-primary" disabled={skillBusy}>
              {skillBusy ? '提交中…' : '提交审核'}
            </button>
          </>
        }
      >
        <form id="skill-form" className="form" onSubmit={submitSkill}>
          <label className="field">
            <span className="field-label">技能名称（2–16 字）</span>
            <input
              className="input"
              value={skillForm.name}
              onChange={(event) => setSkillForm({ ...skillForm, name: event.target.value })}
              placeholder="例如：长安落霞斩"
              maxLength={16}
            />
          </label>
          <label className="field">
            <span className="field-label">技能描述</span>
            <input
              className="input"
              value={skillForm.desc}
              onChange={(event) => setSkillForm({ ...skillForm, desc: event.target.value })}
              placeholder="描述一下技能的来历与效果"
              maxLength={80}
            />
          </label>
          <div className="inline-form">
            <label className="field" style={{ flex: 1 }}>
              <span className="field-label">伤害</span>
              <input
                className="input"
                type="number"
                min={0}
                max={60}
                value={skillForm.damage}
                onChange={(event) => setSkillForm({ ...skillForm, damage: Number(event.target.value) })}
              />
            </label>
            <label className="field" style={{ flex: 1 }}>
              <span className="field-label">法力消耗</span>
              <input
                className="input"
                type="number"
                min={0}
                max={10}
                value={skillForm.cost}
                onChange={(event) => setSkillForm({ ...skillForm, cost: Number(event.target.value) })}
              />
            </label>
          </div>
          <label className="field">
            <span className="field-label">类型</span>
            <select
              className="input"
              value={skillForm.type}
              onChange={(event) => setSkillForm({ ...skillForm, type: event.target.value })}
            >
              <option value="attack">攻击</option>
              <option value="heal">治疗</option>
              <option value="freeze">冰冻</option>
            </select>
          </label>
          {skillError ? <Notice type="error">{skillError}</Notice> : null}
        </form>
      </Modal>
    </div>
  );
}
