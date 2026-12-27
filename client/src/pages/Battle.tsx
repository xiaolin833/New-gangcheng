import { useCallback, useEffect, useState } from 'react';
import { ApiError, battleApi } from '../api';
import { UserAvatar, ConfirmDialog, EmptyState, Loading, Notice, PageHead } from '../components/Bits';
import { SfIcon } from '../components/SfIcon';
import { useAuth } from '../context/AuthContext';
import { animalOf, cn, formatClock } from '../lib/game';
import type { Battle, BattlePlayer } from '../types';

interface BattleSummary {
  id: string;
  mode: string;
  status: string;
  roomCode: string | null;
  winnerId: string | null;
  createdAt: number;
}

interface RoomSummary {
  id: string;
  roomCode: string;
  owner: { userName: string; username: string };
}

export function BattlePage() {
  const { user, refresh } = useAuth();
  const [battle, setBattle] = useState<Battle | null>(null);
  const [battles, setBattles] = useState<BattleSummary[]>([]);
  const [rooms, setRooms] = useState<RoomSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);
  const [roomInput, setRoomInput] = useState('');
  const [confirmQuit, setConfirmQuit] = useState(false);
  const [targeting, setTargeting] = useState<string | null>(null);
  const [rolling, setRolling] = useState(false);

  const applyBattle = useCallback(
    async (next: Battle) => {
      setBattle(next);
      if (next.status === 'finished') await refresh();
    },
    [refresh],
  );

  const loadList = useCallback(async () => {
    try {
      const data = await battleApi.list();
      setBattles(data.battles);
      setRooms(data.rooms);
      const active = data.battles.find((item) => item.status === 'playing' || item.status === 'waiting');
      if (active) {
        const current = await battleApi.get(active.id);
        await applyBattle(current.battle);
      }
    } catch (error) {
      setNotice({ type: 'error', text: error instanceof ApiError ? error.message : '加载对战失败' });
    } finally {
      setLoading(false);
    }
  }, [applyBattle]);

  useEffect(() => {
    loadList();
  }, [loadList]);

  useEffect(() => {
    if (!battle || battle.status === 'finished') return;
    const timer = window.setInterval(async () => {
      try {
        const data = await battleApi.get(battle.id);
        setBattle(data.battle);
        if (data.battle.status === 'finished') await refresh();
        if (battle.status === 'waiting' && data.battle.status === 'playing') {
          setNotice({ type: 'success', text: '对手已加入，对战开始！' });
        }
      } catch {
        // 轮询失败时保持当前画面
      }
    }, 2500);
    return () => window.clearInterval(timer);
  }, [battle?.id, battle?.status, refresh]);

  const run = async (task: () => Promise<Battle>, successMessage?: string) => {
    if (busy) return;
    setBusy(true);
    setNotice(null);
    try {
      const next = await task();
      await applyBattle(next);
      setTargeting(null);
      if (successMessage) setNotice({ type: 'success', text: successMessage });
    } catch (error) {
      setNotice({ type: 'error', text: error instanceof ApiError ? error.message : '操作失败' });
    } finally {
      setBusy(false);
    }
  };

  const startPvp = () => run(async () => (await battleApi.create()).battle);
  const startRobot = () => run(async () => (await battleApi.robot()).battle);
  const createRoom = () => run(async () => (await battleApi.room()).battle);
  const quickMatch = () =>
    run(async () => {
      const data = await battleApi.match();
      if (data.message) setNotice({ type: 'info', text: data.message });
      return data.battle;
    });
  const joinRoom = (code: string) =>
    run(async () => (await battleApi.join(code)).battle, '已加入房间');

  const roll = () =>
    run(async () => {
      setRolling(true);
      window.setTimeout(() => setRolling(false), 400);
      return (await battleApi.roll(battle!.id)).battle;
    });

  const move = (x: number, y: number) => run(async () => (await battleApi.move(battle!.id, x, y)).battle);

  const castSkill = (skillKey: string, x?: number, y?: number) =>
    run(async () => (await battleApi.skill(battle!.id, skillKey, x, y)).battle);

  const useSkill = (skillKey: string, type: string) => {
    if (type === 'heal') {
      castSkill(skillKey);
    } else {
      setTargeting(skillKey);
      setNotice({ type: 'info', text: '请选择攻击目标' });
    }
  };

  const endTurn = () => run(async () => (await battleApi.endTurn(battle!.id)).battle);

  const quit = async () => {
    if (!battle) return;
    setBusy(true);
    try {
      await battleApi.quit(battle.id);
      setBattle(null);
      setConfirmQuit(false);
      setNotice({ type: 'success', text: '已退出对战' });
      await refresh();
      await loadList();
    } catch (error) {
      setNotice({ type: 'error', text: error instanceof ApiError ? error.message : '退出失败' });
    } finally {
      setBusy(false);
    }
  };

  const copyRoom = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setNotice({ type: 'success', text: '房间号已复制，发给好友即可加入' });
    } catch {
      setNotice({ type: 'info', text: `房间号：${code}` });
    }
  };

  if (loading) {
    return (
      <div className="page">
        <Loading text="正在准备棋盘…" />
      </div>
    );
  }

  if (!battle) {
    return (
      <div className="page">
        <PageHead
          title="对战"
          sub="10×10 棋盘，掷骰行走，火、云、墙拦路。"
          action={<span className="chip coin">胜者 +30~40 唐币</span>}
        />
        {notice ? (
          <Notice type={notice.type} onClose={() => setNotice(null)}>
            {notice.text}
          </Notice>
        ) : null}

        {battles.length > 0 ? (
          <section className="glass-card section">
            <div className="card-head">
              <h2 className="card-title">
                <SfIcon name="clock" size={18} />
                近期战绩
              </h2>
              <span className="card-sub">最多 10 局</span>
            </div>
            <div className="stack">
              {battles.map((item) => (
                <div key={item.id} className="row">
                  <div className="row-main">
                    <p className="row-title">
                      {item.mode === 'duel' ? '1V1 对决' : '4 人混战'}
                      {item.status === 'playing' ? <span className="tag warning">进行中</span> : null}
                      {item.status === 'waiting' ? <span className="tag">等待中</span> : null}
                      {item.status === 'finished' ? <span className="tag">已结束</span> : null}
                    </p>
                    <p className="row-sub">
                      {formatClock(item.createdAt)}
                      {item.roomCode ? ` · 房间 ${item.roomCode}` : ''}
                      {item.status === 'finished'
                        ? item.winnerId === user?.id
                          ? ' · 你赢了'
                          : item.winnerId
                            ? ' · 惜败'
                            : ' · 平局'
                        : ''}
                    </p>
                  </div>
                  {item.status !== 'finished' ? (
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={async () => {
                        const data = await battleApi.get(item.id);
                        await applyBattle(data.battle);
                      }}
                    >
                      继续
                    </button>
                  ) : null}
                </div>
              ))}
            </div>
          </section>
        ) : null}

        <div className="mode-grid">
          <section className="glass-card mode-card">
            <span className="mode-icon">
              <SfIcon name="swords" size={22} />
            </span>
            <div className="mode-body">
              <p className="mode-title">4 人混战</p>
              <p className="mode-desc">
                你与三位唐城守卫同场，12 回合内活到最后。胜利可得 30 唐币与一场胜绩。
              </p>
              <div className="mode-actions">
                <button type="button" className="btn btn-primary btn-sm" onClick={startPvp} disabled={busy}>
                  <SfIcon name="sparkles" size={15} />
                  机器人补位开局
                </button>
              </div>
            </div>
          </section>

          <section className="glass-card mode-card">
            <span className="mode-icon duel">
              <SfIcon name="sword" size={22} />
            </span>
            <div className="mode-body">
              <p className="mode-title">1V1 对决</p>
              <p className="mode-desc">
                10 回合定胜负。可以先与守卫练手，也可以创建房间、邀请好友凭房间号加入。
              </p>
              <div className="mode-actions">
                <button type="button" className="btn btn-sm" onClick={startRobot} disabled={busy}>
                  对战守卫
                </button>
                <button type="button" className="btn btn-sm" onClick={quickMatch} disabled={busy}>
                  快速匹配
                </button>
                <button type="button" className="btn btn-sm" onClick={createRoom} disabled={busy}>
                  创建房间
                </button>
              </div>
              <div className="inline-form" style={{ marginTop: 10 }}>
                <input
                  className="input"
                  value={roomInput}
                  onChange={(event) => setRoomInput(event.target.value.toUpperCase())}
                  placeholder="输入 6 位房间号"
                  maxLength={6}
                />
                <button
                  type="button"
                  className="btn btn-sm"
                  disabled={busy || roomInput.trim().length !== 6}
                  onClick={() => joinRoom(roomInput.trim())}
                >
                  加入
                </button>
              </div>
            </div>
          </section>
        </div>

        {rooms.length > 0 ? (
          <section className="glass-card section">
            <div className="card-head">
              <h2 className="card-title">
                <SfIcon name="users" size={18} />
                可加入的房间
              </h2>
            </div>
            <div className="stack">
              {rooms.map((room) => (
                <div key={room.id} className="row">
                  <div className="row-main">
                    <p className="row-title">房间 {room.roomCode}</p>
                    <p className="row-sub">房主 @{room.owner.userName}</p>
                  </div>
                  <button type="button" className="btn btn-sm btn-primary" onClick={() => joinRoom(room.roomCode)}>
                    加入
                  </button>
                </div>
              ))}
            </div>
          </section>
        ) : null}
      </div>
    );
  }

  if (battle.status === 'waiting') {
    const owner = battle.players[0];
    return (
      <div className="page">
        <PageHead title="等待对手" sub="把房间号发给好友，对方输入后即可开局。" />
        <section className="waiting-card glass-card">
          <p className="waiting-title">房间号</p>
          <p className="room-code">{battle.roomCode}</p>
          <div className="mode-actions" style={{ justifyContent: 'center' }}>
            <button type="button" className="btn btn-sm" onClick={() => copyRoom(battle.roomCode || '')}>
              <SfIcon name="copy" size={15} />
              复制房间号
            </button>
            <button type="button" className="btn btn-sm btn-ghost" onClick={() => setConfirmQuit(true)}>
              取消房间
            </button>
          </div>
          <div className="row" style={{ width: '100%', maxWidth: 320 }}>
            <UserAvatar avatar={owner?.avatar} animal={owner?.animal} name={owner?.userName} size={38} online={owner?.isOnline} />
            <div className="row-main">
              <p className="row-title">@{owner?.userName || '你'}</p>
              <p className="row-sub">等待第二位寻宝人…</p>
            </div>
            <span className="spinner" />
          </div>
        </section>
        {notice ? (
          <Notice type={notice.type} onClose={() => setNotice(null)}>
            {notice.text}
          </Notice>
        ) : null}
        <ConfirmDialog
          open={confirmQuit}
          title="取消房间"
          desc="取消后房间号将失效。"
          confirmText="取消房间"
          danger
          busy={busy}
          onCancel={() => setConfirmQuit(false)}
          onConfirm={quit}
        />
      </div>
    );
  }

  const board = battle.boardData;
  if (!board) return null;
  const me = board.players.find((player) => player.id === user?.id);
  const current = board.players[board.currentIndex];
  const isMyTurn = battle.status === 'playing' && current?.id === user?.id;
  const winner = board.winnerIndex !== null ? board.players[board.winnerIndex] : null;
  const result = board.isDraw ? 'draw' : winner?.id === user?.id ? 'win' : 'lose';
  const adjacent = (player: BattlePlayer, x: number, y: number) =>
    Math.abs(player.x - x) + Math.abs(player.y - y) === 1;

  return (
    <div className="page">
      <PageHead
        title={battle.mode === 'duel' ? '1V1 对决' : '4 人混战'}
        sub={battle.roomCode ? `房间 ${battle.roomCode}` : `第 ${board.round}/${board.maxRounds} 回合`}
        action={
          <button type="button" className="btn btn-sm btn-ghost" onClick={() => setConfirmQuit(true)}>
            <SfIcon name="logout" size={15} />
            退出
          </button>
        }
      />

      {battle.status === 'finished' ? (
        <section className={cn('result-card glass-card', result)}>
          <p className="result-title">{result === 'win' ? '胜' : result === 'lose' ? '负' : '和'}</p>
          <p className="result-sub">
            {result === 'win'
              ? `${winner?.name || '你'} 笑到最后，获得 ${battle.mode === 'duel' ? 40 : 30} 唐币奖励`
              : result === 'lose'
                ? `${winner?.name || '对手'} 赢下了这一局，下次再来`
                : '回合用尽，双方未分胜负'}
          </p>
          <div className="result-actions">
            <button
              type="button"
              className="btn btn-light btn-sm"
              onClick={battle.mode === 'duel' ? startRobot : startPvp}
              disabled={busy}
            >
              再来一局
            </button>
            <button
              type="button"
              className="btn btn-glass btn-sm"
              onClick={() => {
                setBattle(null);
                loadList();
              }}
            >
              返回待机
            </button>
          </div>
        </section>
      ) : null}

      {notice ? (
        <Notice type={notice.type} onClose={() => setNotice(null)}>
          {notice.text}
        </Notice>
      ) : null}

      <div className="battle-top glass-card">
        <div className="battle-meta">
          <span className="title">
            {battle.status === 'finished' ? '对战结束' : `${current?.name || '—'} 的回合`}
          </span>
          <span className="sub">
            第 {board.round}/{board.maxRounds} 回合 · 掷骰 {board.lastRoll || '—'} 点
          </span>
        </div>
        <span className="chip">
          <SfIcon name="users" size={13} />
          存活 {board.players.filter((player) => player.alive).length}/{board.players.length}
        </span>
      </div>

      <div className="battle-layout">
        <section className="board-panel glass-card">
          <div className="player-strip">
            {board.players.map((player) => (
              <div
                key={player.id}
                className={cn(
                  'player-chip',
                  player.id === user?.id && 'is-me',
                  !player.alive && 'is-dead',
                  player.id === current?.id && 'is-current',
                )}
              >
                <UserAvatar avatar={player.avatar} animal={player.animal} name={player.name} size={26} />
                <div className="player-chip-info">
                  <span className="player-chip-name">{player.name}</span>
                  <span className="player-chip-hp">
                    <span className="meter">
                      <span className="meter-fill" style={{ width: `${(player.hp / player.maxHp) * 100}%` }} />
                    </span>
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div className="board">
            {board.cells.map((row, y) =>
              row.map((terrain, x) => {
                const occupant = board.players.find((player) => player.alive && player.x === x && player.y === y);
                const canMove =
                  isMyTurn &&
                  Boolean(me) &&
                  (me?.remainingSteps || 0) > 0 &&
                  !targeting &&
                  adjacent(me as BattlePlayer, x, y) &&
                  terrain !== 'wall' &&
                  terrain !== 'cloud' &&
                  !occupant;
                const canTarget =
                  Boolean(targeting) &&
                  isMyTurn &&
                  Boolean(occupant) &&
                  occupant?.id !== user?.id;
                return (
                  <button
                    key={`${x}-${y}`}
                    type="button"
                    className={cn('cell', terrain, canMove && 'can-move', canTarget && 'can-target')}
                    disabled={!canMove && !canTarget}
                    onClick={() => {
                      if (canTarget && targeting && occupant) {
                        castSkill(targeting, occupant.x, occupant.y);
                        return;
                      }
                      if (canMove) move(x, y);
                    }}
                    aria-label={`${x + 1},${y + 1} ${terrain}`}
                  >
                    {occupant ? (
                      <span
                        className={cn(
                          'token',
                          occupant.id === user?.id && 'is-me',
                          occupant.id === current?.id && 'is-current',
                        )}
                      >
                        <span className="token-emoji">{animalOf(occupant.animal).emoji}</span>
                        <span className="token-hp">
                          <i style={{ width: `${(occupant.hp / occupant.maxHp) * 100}%` }} />
                        </span>
                      </span>
                    ) : null}
                  </button>
                );
              }),
            )}
          </div>
        </section>

        <aside className="battle-side">
          <section className="dice-card glass-card">
            <div className={cn('dice-face', rolling && 'is-rolling')}>{board.lastRoll || 0}</div>
            <div className="dice-info">
              <span className="dice-turn">
                {isMyTurn ? (me?.diceRolled ? `还可走 ${me?.remainingSteps} 步` : '轮到你行动') : '等待对手行动'}
              </span>
              <span className="dice-sub">
                气血 {me?.hp ?? 0}/{me?.maxHp ?? 100} · 法力 {me?.mp ?? 0}/{me?.maxMp ?? 10}
                {me?.frozen ? ' · 被冰封' : ''}
              </span>
              <div className="dice-actions">
                <button
                  type="button"
                  className="btn btn-sm btn-primary"
                  onClick={roll}
                  disabled={!isMyTurn || Boolean(me?.diceRolled) || busy || battle.status === 'finished'}
                >
                  <SfIcon name="dice" size={15} />
                  掷骰子
                </button>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={endTurn}
                  disabled={!isMyTurn || busy || battle.status === 'finished'}
                >
                  结束回合
                </button>
                {targeting ? (
                  <button type="button" className="btn btn-sm btn-ghost" onClick={() => setTargeting(null)}>
                    取消施法
                  </button>
                ) : null}
              </div>
            </div>
          </section>

          <section className="glass-card section">
            <div className="card-head">
              <h2 className="card-title">
                <SfIcon name="sparkles" size={18} />
                技能
              </h2>
              <span className="card-sub">每回合一次</span>
            </div>
            <div className="skill-list">
              {(me?.skills || []).map((skill) => (
                <button
                  key={skill.key}
                  type="button"
                  className="skill-btn"
                  disabled={
                    !isMyTurn || Boolean(me?.skillUsed) || (me?.mp || 0) < skill.cost || busy || battle.status === 'finished'
                  }
                  onClick={() => useSkill(skill.key, skill.type)}
                >
                  <span className={cn('skill-icon', skill.type)}>
                    <SfIcon
                      name={skill.type === 'heal' ? 'heart' : skill.type === 'freeze' ? 'snow' : 'sword'}
                      size={17}
                    />
                  </span>
                  <span style={{ flex: 1, minWidth: 0 }}>
                    <span className="skill-name">{skill.name}</span>
                    <span className="skill-desc">
                      {skill.type === 'heal' ? '治疗自身' : `伤害 ${skill.damage}`} · 法力 {skill.cost}
                    </span>
                  </span>
                </button>
              ))}
            </div>
          </section>

          <section className="glass-card section">
            <div className="card-head">
              <h2 className="card-title">
                <SfIcon name="scroll" size={18} />
                战报
              </h2>
            </div>
            {board.log.length === 0 ? (
              <EmptyState icon="scroll" title="暂无战报" />
            ) : (
              <div className="battle-log">
                {board.log.map((entry) => (
                  <div key={entry.id} className="battle-log-item">
                    <time>{formatClock(entry.time)}</time>
                    <span>{entry.text}</span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </aside>
      </div>

      <ConfirmDialog
        open={confirmQuit}
        title="退出对战"
        desc="对局中途退出会判负并计入败场，确定要退出吗？"
        confirmText="确认退出"
        danger
        busy={busy}
        onCancel={() => setConfirmQuit(false)}
        onConfirm={quit}
      />
    </div>
  );
}
