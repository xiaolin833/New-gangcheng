import type { ReactNode } from 'react';
import { SfIcon } from './SfIcon';

export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="auth-page">
      <aside className="auth-brandside">
        <div>
          <p className="brandside-eyebrow">唐 · 长安西市</p>
          <h1 className="brandside-title">新港城</h1>
          <p className="brandside-desc">
            盛世长安，万家灯火。你是一名初入唐城的寻宝人，在断壁残垣间挖出旧物，在鉴宝台上辨其真伪，
            再带着法宝走上棋盘，与四方来客一较高下。
          </p>
          <div className="brandside-list">
            <div>
              <SfIcon name="sparkles" size={17} />
              挖宝 · 鉴宝 · 收藏唐代文物
            </div>
            <div>
              <SfIcon name="swords" size={17} />
              掷骰行走，回合制法宝对战
            </div>
            <div>
              <SfIcon name="store" size={17} />
              市场交易 · 银行存贷 · 好友私聊
            </div>
          </div>
        </div>
        <p className="brandside-foot">一城旧梦，半卷盛唐</p>
      </aside>
      <section className="auth-formside">
        <div className="auth-card glass-card">{children}</div>
      </section>
    </div>
  );
}
