import { BATTLE_REWARD, DEFAULT_SKILLS } from '../gameData.js';
import { data, makeItem, persist, uid } from '../store.js';

export function newSkillsFor(user) {
  const db = data();
  const approved = db.skills.filter((s) => s.userId === user.id && s.status === 'approved');
  return approved.length ? approved : DEFAULT_SKILLS;
}

function shuffle(list) {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function connected(cells, spawns) {
  const size = cells.length;
  const seen = new Set();
  const queue = [spawns[0]];
  seen.add(`${spawns[0].x},${spawns[0].y}`);
  while (queue.length) {
    const { x, y } = queue.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx;
      const ny = y + dy;
      const key = `${nx},${ny}`;
      if (nx < 0 || ny < 0 || nx >= size || ny >= size || seen.has(key)) continue;
      if (cells[ny][nx] === 'wall') continue;
      seen.add(key);
      queue.push({ x: nx, y: ny });
    }
  }
  return spawns.every((s) => seen.has(`${s.x},${s.y}`));
}

export function createBoard(size, spawns) {
  for (let attempt = 0; attempt < 40; attempt += 1) {
    const cells = Array.from({ length: size }, () => Array(size).fill('plain'));
    const spots = [];
    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) {
        if (spawns.some((s) => s.x === x && s.y === y)) continue;
        spots.push({ x, y });
      }
    }
    const picked = shuffle(spots).slice(0, 15 + Math.floor(Math.random() * 11));
    for (const spot of picked) {
      const roll = Math.random();
      cells[spot.y][spot.x] = roll < 0.42 ? 'wall' : roll < 0.72 ? 'fire' : 'cloud';
    }
    if (connected(cells, spawns)) return cells;
  }
  return Array.from({ length: size }, () => Array(size).fill('plain'));
}

const SPAWNS = [
  { x: 0, y: 0 },
  { x: 9, y: 9 },
  { x: 0, y: 9 },
  { x: 9, y: 0 },
];

function makePlayer(user, index, isRobot) {
  const spawn = SPAWNS[index];
  return {
    id: isRobot ? `robot-${index}-${uid().slice(0, 6)}` : user.id,
    name: isRobot ? ['唐城守卫·甲', '唐城守卫·乙', '唐城守卫·丙'][index - 1] || `守卫${index}` : user.username,
    userName: isRobot ? `守卫${index}` : user.userName,
    avatar: isRobot ? 'preset:tiger:orange' : user.avatar,
    animal: isRobot ? 'tiger' : user.animal,
    isRobot,
    x: spawn.x,
    y: spawn.y,
    hp: 100,
    maxHp: 100,
    mp: 10,
    maxMp: 10,
    diceValue: 0,
    remainingSteps: 0,
    diceRolled: false,
    skillUsed: false,
    frozen: 0,
    alive: true,
    skills: isRobot
      ? DEFAULT_SKILLS
      : newSkillsFor(user).map((s) => ({
          key: s.key,
          name: s.name,
          desc: s.desc,
          damage: s.damage,
          cost: s.cost,
          type: s.type,
          range: s.range,
        })),
  };
}

function logOf(battle, text) {
  battle.boardData.log.unshift({ id: uid(), text, time: Date.now() });
  if (battle.boardData.log.length > 40) battle.boardData.log.length = 40;
}

export function buildBoardData(users, mode) {
  const size = 10;
  const spawns = SPAWNS.slice(0, Math.max(users.length, mode === 'pvp' ? 4 : 2));
  return {
    size,
    cells: createBoard(size, spawns),
    players: users.map((user, index) => makePlayer(user, index, false)),
    currentIndex: 0,
    round: 1,
    maxRounds: mode === 'pvp' ? 12 : 10,
    status: 'playing',
    winnerIndex: null,
    isDraw: false,
    lastRoll: 0,
    log: [],
  };
}

export function createBattle(mode, users, extra = {}) {
  const battle = {
    id: uid(),
    mode,
    roomCode: extra.roomCode || null,
    status: 'playing',
    playerIds: users.map((u) => u.id),
    createdAt: Date.now(),
    finishedAt: null,
    winnerId: null,
    boardData: buildBoardData(users, mode),
  };
  logOf(battle, `${users.map((u) => u.userName).join('、')} 进入棋盘`);
  data().battles.push(battle);
  persist();
  return battle;
}

export function createWaitingRoom(user) {
  const battle = {
    id: uid(),
    mode: 'duel',
    roomCode: generateRoomCode(),
    status: 'waiting',
    playerIds: [user.id],
    createdAt: Date.now(),
    finishedAt: null,
    winnerId: null,
    boardData: null,
  };
  data().battles.push(battle);
  persist();
  return battle;
}

export function generateRoomCode() {
  let code = '';
  do {
    code = '';
    for (let i = 0; i < 6; i += 1) {
      code += 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 32)];
    }
  } while (data().battles.some((b) => b.roomCode === code));
  return code;
}

export function sanitizeBattle(battle) {
  return {
    id: battle.id,
    mode: battle.mode,
    roomCode: battle.roomCode,
    status: battle.status,
    winnerId: battle.winnerId,
    createdAt: battle.createdAt,
    finishedAt: battle.finishedAt,
    playerIds: battle.playerIds,
    boardData: battle.boardData,
  };
}

function currentPlayer(battle) {
  return battle.boardData.players[battle.boardData.currentIndex];
}

function aliveEnemies(battle, player) {
  return battle.boardData.players.filter((p) => p.alive && p.id !== player.id);
}

function applyDamage(battle, target, damage, source) {
  if (!target.alive) return;
  target.hp = Math.max(0, target.hp - damage);
  logOf(battle, `${source.name} 对 ${target.name} 造成 ${damage} 点伤害${target.hp === 0 ? '，将其击倒' : ''}`);
  if (target.hp === 0) target.alive = false;
}

function finish(battle, winnerIndex, reason) {
  const board = battle.boardData;
  board.status = 'finished';
  battle.status = 'finished';
  battle.finishedAt = Date.now();
  if (winnerIndex === null) {
    board.isDraw = true;
    battle.winnerId = null;
    logOf(battle, `对战结束：平局${reason ? `（${reason}）` : ''}`);
  } else {
    board.winnerIndex = winnerIndex;
    const winner = board.players[winnerIndex];
    battle.winnerId = winner.isRobot ? null : winner.id;
    logOf(battle, `对战结束：${winner.name} 获胜${reason ? `（${reason}）` : ''}`);
  }

  const reward = BATTLE_REWARD[battle.mode] || 30;
  board.players.forEach((p, index) => {
    if (p.isRobot) return;
    const user = data().users.find((u) => u.id === p.id);
    if (!user) return;
    if (winnerIndex !== null && index === winnerIndex) {
      user.coins += reward;
      user.wins = (user.wins || 0) + 1;
    } else if (winnerIndex !== null) {
      user.losses = (user.losses || 0) + 1;
    }
  });
  persist();
}

function checkWin(battle) {
  const board = battle.boardData;
  if (board.status === 'finished') return true;
  const alive = board.players.filter((p) => p.alive);
  if (alive.length <= 1) {
    finish(battle, alive.length === 1 ? board.players.indexOf(alive[0]) : null, '只剩一人');
    return true;
  }
  return false;
}

function advanceTurn(battle) {
  const board = battle.boardData;
  if (board.status === 'finished') return;
  let guard = 0;
  do {
    board.currentIndex += 1;
    if (board.currentIndex >= board.players.length) {
      board.currentIndex = 0;
      board.round += 1;
    }
    if (board.round > board.maxRounds) {
      const alive = board.players.filter((p) => p.alive);
      const best = alive.reduce((a, b) => (b.hp > a.hp ? b : a), alive[0]);
      const tiedHp = alive.filter((p) => p.hp === best.hp);
      if (tiedHp.length > 1) {
        const bestMp = tiedHp.reduce((a, b) => (b.mp > a.mp ? b : a), tiedHp[0]);
        const tiedMp = tiedHp.filter((p) => p.mp === bestMp.mp);
        finish(battle, tiedMp.length === 1 ? board.players.indexOf(bestMp) : null, '回合用尽');
      } else {
        finish(battle, board.players.indexOf(best), '回合用尽，比气血');
      }
      return;
    }
    const player = board.players[board.currentIndex];
    if (!player || !player.alive) continue;
    player.diceRolled = false;
    player.remainingSteps = 0;
    player.diceValue = 0;
    player.skillUsed = false;
    if (player.frozen > 0) {
      player.frozen = 0;
      logOf(battle, `${player.name} 被玄冰冻结，跳过本回合`);
      guard += 1;
      continue;
    }
    break;
  } while (guard < 12);
}

function terrainAt(battle, x, y) {
  return battle.boardData.cells[y]?.[x] || 'wall';
}

function occupiedBy(battle, x, y, exceptId) {
  return battle.boardData.players.find((p) => p.alive && p.id !== exceptId && p.x === x && p.y === y);
}

export function rollFor(battle, player) {
  if (battle.status !== 'playing' || !player || !player.alive) return false;
  if (player.diceRolled) return false;
  const value = 1 + Math.floor(Math.random() * 6);
  player.diceValue = value;
  player.remainingSteps = value;
  player.diceRolled = true;
  battle.boardData.lastRoll = value;
  logOf(battle, `${player.name} 掷出 ${value} 点`);
  return true;
}

export function moveTo(battle, player, x, y) {
  const board = battle.boardData;
  if (board.status !== 'playing') return { ok: false, message: '对战已结束' };
  if (!player || !player.alive) return { ok: false, message: '你已无法行动' };
  if (!player.diceRolled || player.remainingSteps <= 0) return { ok: false, message: '请先掷骰子' };
  if (Math.abs(player.x - x) + Math.abs(player.y - y) !== 1) return { ok: false, message: '只能移动到相邻一格' };
  if (x < 0 || y < 0 || x >= board.size || y >= board.size) return { ok: false, message: '超出棋盘范围' };
  const terrain = terrainAt(battle, x, y);
  if (terrain === 'wall') return { ok: false, message: '前方是断壁残垣，无法通行' };
  if (terrain === 'cloud') return { ok: false, message: '云障阻路，无法穿行' };
  const blocker = occupiedBy(battle, x, y, player.id);
  if (blocker) return { ok: false, message: `${blocker.name} 挡住了去路` };

  player.x = x;
  player.y = y;
  player.remainingSteps -= 1;
  if (terrain === 'fire') {
    applyDamage(battle, player, 15, { name: '烈焰' });
    logOf(battle, `${player.name} 踏入火海，损失 15 点气血`);
  }
  if (checkWin(battle)) return { ok: true };
  if (player.remainingSteps <= 0) {
    logOf(battle, `${player.name} 步数用尽`);
    endTurn(battle);
    runAutoTurns(battle);
  }
  persist();
  return { ok: true };
}

export function useSkill(battle, player, skillKey, targetX, targetY) {
  const board = battle.boardData;
  if (board.status !== 'playing') return { ok: false, message: '对战已结束' };
  if (!player || !player.alive) return { ok: false, message: '你已无法行动' };
  if (player.skillUsed) return { ok: false, message: '本回合已使用过技能' };
  const skill = player.skills.find((s) => s.key === skillKey);
  if (!skill) return { ok: false, message: '技能不存在' };
  if (player.mp < skill.cost) return { ok: false, message: '法力不足' };

  if (skill.type === 'heal') {
    player.mp -= skill.cost;
    player.hp = Math.min(player.maxHp, player.hp + Math.max(25, skill.damage || 25));
    player.skillUsed = true;
    logOf(battle, `${player.name} 施展「${skill.name}」，恢复气血`);
    endTurn(battle);
    runAutoTurns(battle);
    persist();
    return { ok: true };
  }

  const target = board.players.find(
    (p) => p.alive && p.id !== player.id && (targetX === undefined || (p.x === targetX && p.y === targetY)),
  );
  if (!target) return { ok: false, message: '请选择目标' };
  const distance = Math.abs(target.x - player.x) + Math.abs(target.y - player.y);
  if (distance > (skill.range || 1)) return { ok: false, message: '目标超出技能范围' };

  player.mp -= skill.cost;
  player.skillUsed = true;
  applyDamage(battle, target, skill.damage || 10, { name: `${player.name} 的「${skill.name}」` });
  if (skill.type === 'freeze' && target.alive) {
    target.frozen = 1;
    logOf(battle, `${target.name} 被冰封，下回合无法行动`);
  }
  if (checkWin(battle)) {
    persist();
    return { ok: true };
  }
  endTurn(battle);
  runAutoTurns(battle);
  persist();
  return { ok: true };
}

export function endTurn(battle) {
  if (battle.status !== 'playing') return;
  const board = battle.boardData;
  if (checkWin(battle)) return;
  advanceTurn(battle);
  if (board.status === 'finished') {
    persist();
  }
}

function passable(battle, x, y, selfId) {
  if (x < 0 || y < 0 || x >= battle.boardData.size || y >= battle.boardData.size) return false;
  const terrain = terrainAt(battle, x, y);
  if (terrain === 'wall' || terrain === 'cloud') return false;
  return !occupiedBy(battle, x, y, selfId);
}

function stepToward(battle, player, target) {
  const size = battle.boardData.size;
  const start = `${player.x},${player.y}`;
  const queue = [{ x: player.x, y: player.y, first: null }];
  const seen = new Set([start]);
  while (queue.length) {
    const node = queue.shift();
    if (node.x === target.x && node.y === target.y) return node.first;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = node.x + dx;
      const ny = node.y + dy;
      const key = `${nx},${ny}`;
      if (seen.has(key) || !passable(battle, nx, ny, player.id)) continue;
      if (nx === target.x && ny === target.y) return node.first || { x: nx, y: ny };
      seen.add(key);
      queue.push({ x: nx, y: ny, first: node.first || { x: nx, y: ny } });
    }
  }
  return null;
}

function robotTurn(battle) {
  const board = battle.boardData;
  const robot = currentPlayer(battle);
  if (!robot || !robot.alive || !robot.isRobot) return;
  rollFor(battle, robot);
  let guard = 0;
  while (robot.remainingSteps > 0 && board.status === 'playing' && guard < 14) {
    guard += 1;
    const enemies = aliveEnemies(battle, robot);
    if (!enemies.length) break;
    const nearest = enemies.reduce((a, b) => {
      const da = Math.abs(a.x - robot.x) + Math.abs(a.y - robot.y);
      const db = Math.abs(b.x - robot.x) + Math.abs(b.y - robot.y);
      return db < da ? b : a;
    });
    const distance = Math.abs(nearest.x - robot.x) + Math.abs(nearest.y - robot.y);
    if (distance === 1) {
      applyDamage(battle, nearest, 10, { name: robot.name });
      robot.remainingSteps = 0;
      logOf(battle, `${robot.name} 挥出重拳`);
      break;
    }
    const step = stepToward(battle, robot, nearest);
    if (!step) break;
    robot.x = step.x;
    robot.y = step.y;
    robot.remainingSteps -= 1;
    if (terrainAt(battle, step.x, step.y) === 'fire') {
      applyDamage(battle, robot, 15, { name: '烈焰' });
    }
    if (checkWin(battle)) break;
  }
  if (board.status === 'playing') {
    logOf(battle, `${robot.name} 结束回合`);
    endTurn(battle);
  }
}

export function runAutoTurns(battle) {
  let guard = 0;
  while (battle.status === 'playing' && guard < 80) {
    guard += 1;
    const player = currentPlayer(battle);
    if (!player || !player.isRobot) break;
    robotTurn(battle);
  }
  persist();
}

export function settleQuit(battle, player) {
  const board = battle.boardData;
  if (!battle || !player) return;
  if (battle.status === 'waiting') return;
  if (battle.status === 'finished') return;
  logOf(battle, `${player.name} 退出了对战`);
  player.alive = false;
  player.hp = 0;
  const alive = board.players.filter((p) => p.alive);
  if (alive.length <= 1) {
    finish(battle, alive.length ? board.players.indexOf(alive[0]) : null, '对手退出');
  } else if (!alive.some((p) => !p.isRobot)) {
    const best = alive.reduce((a, b) => (b.hp > a.hp ? b : a), alive[0]);
    finish(battle, board.players.indexOf(best), '守卫清场');
  } else if (currentPlayer(battle).id === player.id) {
    endTurn(battle);
    runAutoTurns(battle);
  }
  persist();
}

export function createRobotBattle(user, mode) {
  const battle = createBattle(mode, [user]);
  const board = battle.boardData;
  if (mode === 'duel') {
    board.players.push(makePlayer(user, 1, true));
    board.players[1].id = 'robot';
    logOf(battle, '唐城守卫·甲 应邀入局');
  } else {
    for (let i = 1; i <= 3; i += 1) {
      board.players.push(makePlayer(user, i, true));
    }
    logOf(battle, '三位唐城守卫入局');
  }
  persist();
  return battle;
}

export function addInventoryItem(userId, templateKey, identified = false) {
  const item = makeItem(userId, templateKey, identified);
  data().inventory.push(item);
  persist();
  return item;
}
