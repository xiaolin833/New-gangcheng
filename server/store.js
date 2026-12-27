import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DEFAULT_SKILLS, ITEM_TEMPLATES } from './gameData.js';
import { hashPassword } from './security.js';

const DATA_DIR =
  process.env.DATA_DIR ||
  (process.env.NODE_ENV === 'production'
    ? path.join(os.tmpdir(), 'xingangcheng-data')
    : path.join(import.meta.dirname, '..', '.data'));
const DB_FILE = path.join(DATA_DIR, 'db.json');

export function uid() {
  return crypto.randomUUID();
}

export function findTemplate(key) {
  return ITEM_TEMPLATES.find((t) => t.key === key);
}

export function makeItem(userId, templateKey, identified = false) {
  const tpl = findTemplate(templateKey) || ITEM_TEMPLATES[0];
  return {
    id: uid(),
    userId,
    templateKey: tpl.key,
    name: tpl.name,
    desc: tpl.desc,
    rarity: tpl.rarity,
    type: tpl.type,
    baseValue: tpl.baseValue,
    identified,
    identifiedValue: identified ? tpl.baseValue : 0,
    isDestroyed: false,
    createdAt: Date.now(),
  };
}

export function ensureUserSkills(db, userId) {
  for (const skill of DEFAULT_SKILLS) {
    const exists = db.skills.some((s) => s.userId === userId && s.key === skill.key);
    if (!exists) {
      db.skills.push({
        ...skill,
        id: uid(),
        userId,
        status: 'approved',
        creatorId: 'system',
        createdAt: Date.now(),
      });
    }
  }
}

export function ensureAdminFriendship(db, userId) {
  const admin = db.users.find((u) => u.isAdmin);
  if (!admin || admin.id === userId) return;
  const user = db.users.find((u) => u.id === userId);
  if (!user || user.isAdmin) return;
  const exists = db.friendships.some(
    (f) => f.isSystem && ((f.requesterId === admin.id && f.addresseeId === userId) || (f.requesterId === userId && f.addresseeId === admin.id)),
  );
  if (!exists) {
    db.friendships.push({
      id: uid(),
      requesterId: admin.id,
      addresseeId: userId,
      status: 'accepted',
      isSystem: true,
      createdAt: Date.now(),
    });
  }
}

function seed() {
  const db = {
    users: [],
    inventory: [],
    skills: [],
    battles: [],
    marketListings: [],
    bankRecords: [],
    digLogs: [],
    chatMessages: [],
    friendships: [],
    passwordRequests: [],
  };

  const admin = {
    id: 'admin-0001',
    username: 'Admin',
    userName: 'admin',
    passwordHash: hashPassword('12345678'),
    avatar: 'preset:dragon:blue',
    animal: 'dragon',
    coins: 100000,
    bankBalance: 0,
    loanPrincipal: 0,
    loanInterest: 0,
    loanAccruedAt: Date.now(),
    bankAccruedAt: Date.now(),
    wins: 0,
    losses: 0,
    isAdmin: true,
    isBanned: false,
    createdAt: Date.now(),
    lastActiveAt: 0,
  };
  db.users.push(admin);
  ensureUserSkills(db, admin.id);

  const shopItems = ['silver-pot', 'night-pearl', 'gilt-mirror', 'celadon', 'scroll', 'jade'];
  const priced = { 'silver-pot': 1500, 'night-pearl': 6200, 'gilt-mirror': 360, celadon: 520, scroll: 9600, jade: 420 };
  for (const key of shopItems) {
    const item = makeItem(admin.id, key, true);
    db.inventory.push(item);
    db.marketListings.push({
      id: uid(),
      inventoryId: item.id,
      sellerId: admin.id,
      itemName: item.name,
      rarity: item.rarity,
      price: priced[key],
      status: 'active',
      createdAt: Date.now(),
    });
  }

  return db;
}

function load() {
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed.users) && parsed.users.length > 0) return parsed;
  } catch {
    // 首次运行或数据损坏时重新播种
  }
  return null;
}

fs.mkdirSync(DATA_DIR, { recursive: true });

const db = load() || seed();

for (const user of db.users) {
  ensureUserSkills(db, user.id);
  ensureAdminFriendship(db, user.id);
}

let saveTimer = null;
export function persist() {
  if (saveTimer) return;
  saveTimer = setTimeout(() => {
    saveTimer = null;
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
  }, 30);
}

export function persistNow() {
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
}

export function data() {
  return db;
}

persistNow();
