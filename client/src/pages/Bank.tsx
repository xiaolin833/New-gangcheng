import { useEffect, useState } from 'react';
import { ApiError, bankApi, type BankInfo } from '../api';
import { Loading, Notice, PageHead, Segmented } from '../components/Bits';
import { SfIcon } from '../components/SfIcon';
import { useAuth } from '../context/AuthContext';
import { formatCoins, formatLongyan, timeAgo } from '../lib/game';

type Tab = 'deposit' | 'withdraw' | 'loan' | 'repay';

const TAB_META: Record<Tab, { label: string; button: string; hint: string }> = {
  deposit: { label: '存款', button: '存入', hint: '存款按日息 1% 计息，随时可取。' },
  withdraw: { label: '取款', button: '取出', hint: '从你的存款中取回唐币。' },
  loan: { label: '借款', button: '借入', hint: '借款本金上限 500 唐币，按日息 2% 计息。' },
  repay: { label: '还款', button: '还款', hint: '还款优先抵扣利息，再抵扣本金。' },
};

const RECORD_LABEL: Record<string, string> = {
  deposit: '存入',
  withdraw: '取出',
  loan: '借款',
  repay: '还款',
};

export function BankPage() {
  const { refresh } = useAuth();
  const [info, setInfo] = useState<BankInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<Tab>('deposit');
  const [amount, setAmount] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const load = async () => {
    try {
      setInfo(await bankApi.get());
    } catch (error) {
      setNotice({ type: 'error', text: error instanceof ApiError ? error.message : '加载失败' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const submit = async () => {
    const value = Number(amount);
    if (!Number.isInteger(value) || value < 1) {
      setNotice({ type: 'error', text: '请输入大于 0 的整数金额' });
      return;
    }
    setBusy(true);
    setNotice(null);
    try {
      const result =
        tab === 'deposit'
          ? await bankApi.deposit(value)
          : tab === 'withdraw'
            ? await bankApi.withdraw(value)
            : tab === 'loan'
              ? await bankApi.loan(value)
              : await bankApi.repay(value);
      setInfo(result);
      setNotice({ type: 'success', text: result.message || '操作成功' });
      setAmount('');
      await refresh();
    } catch (error) {
      setNotice({ type: 'error', text: error instanceof ApiError ? error.message : '操作失败' });
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="page">
        <Loading text="正在清点银库…" />
      </div>
    );
  }

  if (!info) {
    return (
      <div className="page">
        <PageHead title="银行" />
        <Notice type="error">银行数据加载失败，请刷新重试</Notice>
      </div>
    );
  }

  const debt = info.loanPrincipal + info.loanInterest;
  const quickValues =
    tab === 'deposit'
      ? [100, 500, 1000, info.coins]
      : tab === 'withdraw'
        ? [100, 500, info.bankBalance]
        : tab === 'loan'
          ? [100, 300, info.loanLimit - info.loanPrincipal]
          : [info.loanInterest, debt, info.coins];

  return (
    <div className="page">
      <PageHead title="银行" sub="长安钱庄，存取借贷，周转有力。" action={<span className="chip">日息透明</span>} />

      <section className="bank-hero glass-card">
        <p className="label">钱庄总览 · 唐币</p>
        <p className="value tnum">
          {formatCoins(info.coins)}
          <small>唐币</small>
        </p>
        <div className="bank-split">
          <div className="bank-stat">
            <span>存款余额</span>
            <b className="tnum">{formatCoins(info.bankBalance)}</b>
          </div>
          <div className="bank-stat">
            <span>待还欠款</span>
            <b className="tnum">{formatCoins(debt)}</b>
          </div>
          <div className="bank-stat">
            <span>折合龙眼</span>
            <b className="tnum">{formatLongyan(info.coins + info.bankBalance)}</b>
          </div>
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
            <SfIcon name="bank" size={18} />
            存取借贷
          </h2>
          <span className="card-sub">
            存款 {info.depositRate}% / 日 · 借款 {info.loanRate}% / 日
          </span>
        </div>
        <Segmented
          value={tab}
          onChange={(value) => {
            setTab(value);
            setAmount('');
            setNotice(null);
          }}
          options={[
            { value: 'deposit', label: '存款' },
            { value: 'withdraw', label: '取款' },
            { value: 'loan', label: '借款' },
            { value: 'repay', label: '还款' },
          ]}
        />
        <div className="form" style={{ marginTop: 14 }}>
          <label className="field">
            <span className="field-label">{TAB_META[tab].label}金额（唐币）</span>
            <input
              className="input"
              type="number"
              min={1}
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              placeholder="请输入整数金额"
            />
          </label>
          <div className="amount-quick">
            {quickValues
              .filter((value) => Number.isFinite(value) && value > 0)
              .map((value, index) => (
                <button
                  key={`${value}-${index}`}
                  type="button"
                  className="amount-chip"
                  onClick={() => setAmount(String(Math.round(value)))}
                >
                  {formatCoins(Math.round(value))}
                </button>
              ))}
          </div>
          <button type="button" className="btn btn-primary" onClick={submit} disabled={busy}>
            {busy ? '处理中…' : TAB_META[tab].button}
          </button>
          <p className="form-hint">
            {TAB_META[tab].hint} 利息按天累计，页面打开时自动结算；借款本金上限 {info.loanLimit} 唐币。
          </p>
        </div>
      </section>

      <section className="glass-card section">
        <div className="card-head">
          <h2 className="card-title">
            <SfIcon name="scroll" size={18} />
            最近流水
          </h2>
          <span className="card-sub">最近 20 条</span>
        </div>
        {info.records.length === 0 ? (
          <p className="small muted">还没有银行流水，先存一笔试试。</p>
        ) : (
          <div className="stack">
            {info.records.map((record) => (
              <div key={record.id} className="row">
                <span className="setting-icon">
                  <SfIcon
                    name={record.type === 'deposit' ? 'arrow-right' : record.type === 'loan' ? 'coin' : 'wallet'}
                    size={17}
                  />
                </span>
                <div className="row-main">
                  <p className="row-title">{RECORD_LABEL[record.type] || record.type}</p>
                  <p className="row-sub">
                    {timeAgo(record.createdAt)} · 存余 {formatCoins(record.balanceAfter)}
                  </p>
                </div>
                <span className="tnum small" style={{ color: 'var(--coin)' }}>
                  {record.type === 'deposit' || record.type === 'repay' ? '−' : '+'}
                  {formatCoins(record.amount)}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
