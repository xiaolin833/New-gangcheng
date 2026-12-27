import { Router } from 'express';
import { authenticate } from '../auth.js';
import { fail, publicUser } from '../lib.js';
import { data, persist, uid } from '../store.js';
import {
  buildBoardData,
  createRobotBattle,
  createWaitingRoom,
  endTurn,
  moveTo,
  rollFor,
  runAutoTurns,
  sanitizeBattle,
  settleQuit,
  useSkill,
} from '../battle/engine.js';

const router = Router();
router.use(authenticate);

function battleView(battle) {
  const db = data();
  return {
    ...sanitizeBattle(battle),
    players: battle.playerIds.map((id) => publicUser(db.users.find((u) => u.id === id))).filter(Boolean),
  };
}

function getBattle(id) {
  const battle = data().battles.find((b) => b.id === id);
  if (!battle) throw fail(404, '对战不存在');
  return battle;
}

function myPlayer(battle, userId) {
  if (!battle.boardData) return null;
  return battle.boardData.players.find((p) => p.id === userId) || null;
}

function assertMyTurn(battle, userId) {
  if (battle.status !== 'playing') throw fail(400, '对战已结束');
  const board = battle.boardData;
  const current = board.players[board.currentIndex];
  if (!current || current.id !== userId) throw fail(400, '还没轮到你行动');
  return current;
}

function log(battle, text) {
  if (!battle.boardData) return;
  battle.boardData.log.unshift({ id: uid(), text, time: Date.now() });
  if (battle.boardData.log.length > 40) battle.boardData.log.length = 40;
}

router.post('/create', (req, res) => {
  const battle = createRobotBattle(req.user, 'pvp');
  res.json({ battle: battleView(battle) });
});

router.post('/duel/robot', (req, res) => {
  const battle = createRobotBattle(req.user, 'duel');
  res.json({ battle: battleView(battle) });
});

router.post('/duel/room', (req, res) => {
  const db = data();
  const existing = db.battles.find(
    (b) => b.mode === 'duel' && b.status === 'waiting' && b.playerIds.length === 1 && b.playerIds[0] === req.user.id,
  );
  if (existing) {
    res.json({ battle: battleView(existing) });
    return;
  }
  const battle = createWaitingRoom(req.user);
  res.json({ battle: battleView(battle) });
});

router.post('/duel/join', (req, res) => {
  const code = String((req.body || {}).roomCode || '').trim().toUpperCase();
  if (!/^[A-Z0-9]{6}$/.test(code)) throw fail(400, '请输入 6 位房间号');
  const db = data();
  const battle = db.battles.find((b) => b.mode === 'duel' && b.roomCode === code);
  if (!battle || battle.status !== 'waiting') throw fail(404, '房间不存在或已开始');
  if (battle.playerIds.includes(req.user.id)) throw fail(400, '不能加入自己的房间');
  if (battle.playerIds.length >= 2) throw fail(400, '房间已满');
  const owner = db.users.find((u) => u.id === battle.playerIds[0]);
  battle.playerIds.push(req.user.id);
  battle.status = 'playing';
  battle.boardData = buildBoardData([owner, req.user], 'duel');
  log(battle, `${owner.userName} 与 ${req.user.userName} 的对决开始`);
  persist();
  res.json({ battle: battleView(battle) });
});

router.post('/duel/match', (req, res) => {
  const db = data();
  const waiting = db.battles.find(
    (b) => b.mode === 'duel' && b.status === 'waiting' && b.playerIds.length === 1 && b.playerIds[0] !== req.user.id,
  );
  if (waiting) {
    const owner = db.users.find((u) => u.id === waiting.playerIds[0]);
    waiting.playerIds.push(req.user.id);
    waiting.status = 'playing';
    waiting.boardData = buildBoardData([owner, req.user], 'duel');
    log(waiting, `${owner.userName} 与 ${req.user.userName} 的对决开始`);
    persist();
    res.json({ battle: battleView(waiting) });
    return;
  }
  const battle = createWaitingRoom(req.user);
  res.json({ battle: battleView(battle), message: '暂无可用房间，已为你创建房间' });
});

router.get('/list', (req, res) => {
  const db = data();
  const mine = db.battles
    .filter((b) => b.playerIds.includes(req.user.id))
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, 10)
    .map((b) => ({
      id: b.id,
      mode: b.mode,
      status: b.status,
      roomCode: b.roomCode,
      createdAt: b.createdAt,
      finishedAt: b.finishedAt,
      winnerId: b.winnerId,
    }));
  const rooms = db.battles
    .filter((b) => b.mode === 'duel' && b.status === 'waiting' && !b.playerIds.includes(req.user.id))
    .map((b) => ({
      id: b.id,
      roomCode: b.roomCode,
      owner: publicUser(db.users.find((u) => u.id === b.playerIds[0])),
      createdAt: b.createdAt,
    }));
  res.json({ battles: mine, rooms });
});

router.get('/:id', (req, res) => {
  const battle = getBattle(req.params.id);
  if (!battle.playerIds.includes(req.user.id) && !req.user.isAdmin) {
    throw fail(403, '无法查看他人对战');
  }
  res.json({ battle: battleView(battle) });
});

router.post('/:id/roll', (req, res) => {
  const battle = getBattle(req.params.id);
  const player = myPlayer(battle, req.user.id);
  if (!player) throw fail(403, '你不在本局对战中');
  assertMyTurn(battle, req.user.id);
  if (!rollFor(battle, player)) throw fail(400, '本回合已经掷过骰子');
  persist();
  res.json({ battle: battleView(battle) });
});

router.post('/:id/move', (req, res) => {
  const battle = getBattle(req.params.id);
  const player = myPlayer(battle, req.user.id);
  if (!player) throw fail(403, '你不在本局对战中');
  assertMyTurn(battle, req.user.id);
  const { x, y } = req.body || {};
  const result = moveTo(battle, player, Number(x), Number(y));
  if (!result.ok) throw fail(400, result.message);
  persist();
  res.json({ battle: battleView(battle) });
});

router.post('/:id/skill', (req, res) => {
  const battle = getBattle(req.params.id);
  const player = myPlayer(battle, req.user.id);
  if (!player) throw fail(403, '你不在本局对战中');
  assertMyTurn(battle, req.user.id);
  const { skillKey, x, y } = req.body || {};
  const result = useSkill(
    battle,
    player,
    skillKey,
    x === undefined ? undefined : Number(x),
    y === undefined ? undefined : Number(y),
  );
  if (!result.ok) throw fail(400, result.message);
  persist();
  res.json({ battle: battleView(battle) });
});

router.post('/:id/end-turn', (req, res) => {
  const battle = getBattle(req.params.id);
  const player = myPlayer(battle, req.user.id);
  if (!player) throw fail(403, '你不在本局对战中');
  assertMyTurn(battle, req.user.id);
  endTurn(battle);
  runAutoTurns(battle);
  persist();
  res.json({ battle: battleView(battle) });
});

router.post('/:id/quit', (req, res) => {
  const battle = getBattle(req.params.id);
  if (!battle.playerIds.includes(req.user.id) && !req.user.isAdmin) {
    throw fail(403, '你不在本局对战中');
  }
  if (battle.status === 'waiting') {
    battle.playerIds = battle.playerIds.filter((id) => id !== req.user.id);
    if (battle.playerIds.length === 0) {
      data().battles = data().battles.filter((b) => b.id !== battle.id);
    }
    persist();
    res.json({ ok: true, message: '已退出房间' });
    return;
  }
  if (battle.status === 'playing') {
    const player = battle.boardData.players.find((p) => p.id === req.user.id);
    if (player) settleQuit(battle, player);
  }
  res.json({ ok: true, message: '已退出对战', battle: battleView(battle) });
});

export default router;
