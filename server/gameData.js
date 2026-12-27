export const ANIMALS = [
  { key: 'fox', name: '灵狐', emoji: '🦊', desc: '机敏灵动，擅长先手' },
  { key: 'panda', name: '食铁兽', emoji: '🐼', desc: '皮糙肉厚，稳如泰山' },
  { key: 'tiger', name: '山君', emoji: '🐯', desc: '勇猛刚烈，攻势凌厉' },
  { key: 'rabbit', name: '玉兔', emoji: '🐰', desc: '身法轻盈，来去无踪' },
  { key: 'deer', name: '灵鹿', emoji: '🦌', desc: '通晓草木，善于回春' },
  { key: 'dragon', name: '青龙', emoji: '🐲', desc: '呼风唤雨，气吞山河' },
  { key: 'crane', name: '仙鹤', emoji: '🕊️', desc: '御风而行，超然物外' },
  { key: 'koi', name: '锦鲤', emoji: '🐟', desc: '福缘深厚，常得奇珍' },
  { key: 'owl', name: '夜枭', emoji: '🦉', desc: '博闻强识，洞察先机' },
  { key: 'monkey', name: '灵猿', emoji: '🐒', desc: '灵巧敏捷，善用奇技' },
  { key: 'horse', name: '天马', emoji: '🐴', desc: '日行千里，进退自如' },
  { key: 'cat', name: '狸奴', emoji: '🐱', desc: '静若处子，动若脱兔' },
];

export const AVATAR_BG = ['red', 'orange', 'yellow', 'green', 'teal', 'blue', 'purple', 'pink'];

export const RARITY = {
  common: { name: '普通', color: 'common' },
  rare: { name: '稀有', color: 'rare' },
  epic: { name: '史诗', color: 'epic' },
  legendary: { name: '传说', color: 'legendary' },
};

export const ITEM_TEMPLATES = [
  { key: 'horse', name: '唐三彩小马', desc: '釉色流转，鬃毛如生，长安西市常见之物。', rarity: 'common', baseValue: 60, type: '文物' },
  { key: 'coin', name: '开元通宝', desc: '一枚铜钱，方孔圆钱，见证盛唐市井繁华。', rarity: 'common', baseValue: 30, type: '文物' },
  { key: 'mirror', name: '素面铜镜', desc: '镜面斑驳，背面素净无纹，照见过往人面。', rarity: 'common', baseValue: 48, type: '文物' },
  { key: 'figurine', name: '陶俑残片', desc: '半截衣袖，仍可辨唐时衣冠风骨。', rarity: 'common', baseValue: 25, type: '文物' },
  { key: 'bowl', name: '青瓷小碗', desc: '釉色如雨过天青，碗底有细密冰裂。', rarity: 'common', baseValue: 70, type: '文物' },
  { key: 'slip', name: '木简残卷', desc: '墨迹模糊，隐约可辨边关驿路之名。', rarity: 'common', baseValue: 40, type: '文物' },
  { key: 'gilt-mirror', name: '鎏金铜镜', desc: '镜背錾刻双鸾衔绶，金水犹存。', rarity: 'rare', baseValue: 260, type: '文物' },
  { key: 'jade', name: '白玉玉佩', desc: '温润如脂，雕作游龙穿云之形。', rarity: 'rare', baseValue: 320, type: '文物' },
  { key: 'sachet', name: '银质香囊', desc: '内置同心机环，香灰不落，巧夺天工。', rarity: 'rare', baseValue: 380, type: '法宝' },
  { key: 'camel', name: '唐三彩骆驼', desc: '昂首嘶鸣，驼囊满载西域奇珍。', rarity: 'rare', baseValue: 300, type: '文物' },
  { key: 'celadon', name: '越窑秘色瓷', desc: '千峰翠色，釉面似有烟岚浮动。', rarity: 'rare', baseValue: 420, type: '法宝' },
  { key: 'silver-pot', name: '舞马衔杯银壶', desc: '壶身鎏金舞马，曲颈衔杯，传为宫廷宴器。', rarity: 'epic', baseValue: 1200, type: '文物' },
  { key: 'pipa', name: '螺钿紫檀琵琶', desc: '紫檀为身，螺钿为饰，弦上犹带胡音。', rarity: 'epic', baseValue: 1500, type: '法宝' },
  { key: 'lotus', name: '秘色瓷莲花碗', desc: '一碗莲花，盛住千年月色。', rarity: 'epic', baseValue: 980, type: '法宝' },
  { key: 'night-pearl', name: '唐宫夜明珠', desc: '夜半自明，光可照室，宫人以为神物。', rarity: 'legendary', baseValue: 5200, type: '法宝' },
  { key: 'gold-crown', name: '九龙纹金冠', desc: '九条金龙盘绕冠顶，唯王者可戴。', rarity: 'legendary', baseValue: 6800, type: '法宝' },
  { key: 'steed', name: '昭陵六骏拓本', desc: '六骏腾跃，鬃如烈焰，唐人笔意尽在纸上。', rarity: 'epic', baseValue: 1100, type: '文物' },
  { key: 'scroll', name: '兰亭序摹本', desc: '行云流水，落笔如神，墨香未散。', rarity: 'legendary', baseValue: 8800, type: '法宝' },
];

export const DEFAULT_SKILLS = [
  { key: 'strike', name: '普通攻击', desc: '对相邻敌人造成 10 点伤害。', damage: 10, cost: 0, type: 'attack', range: 1 },
  { key: 'flame', name: '烈焰符', desc: '对 3 格内敌人造成 22 点火焰伤害。', damage: 22, cost: 3, type: 'attack', range: 3 },
  { key: 'heal', name: '回春诀', desc: '恢复自身 25 点气血。', damage: 0, cost: 2, type: 'heal', range: 0 },
  { key: 'frost', name: '玄冰咒', desc: '冻结 2 格内敌一回合，并造成 8 点伤害。', damage: 8, cost: 3, type: 'freeze', range: 2 },
];

export const RESERVED_NAMES = ['admin', 'administrator', 'system', 'root', 'support', 'official', 'moderator', 'staff', 'null', 'undefined'];

export const BOARD_SIZE = 10;
export const DIG_IDENTIFY_COST = 8;
export const INITIAL_COINS = 100;
export const BATTLE_REWARD = { pvp: 30, duel: 40 };
export const MAX_COIN_AMOUNT = 2147483647;
export const LOAN_LIMIT = 500;
