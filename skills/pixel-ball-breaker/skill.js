/*!
 * 像素消方块 · Pixel Ball Breaker (KCS-PIXEL-BREAKER)
 * MIT License · Author: bbbbbbo
 * 8-bit 复古像素弹球消块 · 纯前端 Canvas · 100% 本地离线沙箱运行
 * 只申请 storage.local（技能隔离存储 ≤64 KB）+ v5.2.4 Skill Dock 联动
 * v1.1.0：6 种可解锁发射器 + 6 种球属性 + 方块数字按下降格数成长
 * v1.2.0：炮台旁的像素小黑猫（瞄准/开火/捞球/清关/失败五种状态）
 * v1.3.0：去掉关卡改为无限下降 + 6 种特殊方块 + 发射器全按分数解锁 + 依次发射 + 炮台移到虚线下方 + 开火按爪
 */
(function () {
  'use strict';

  /* ------------------------------------------------------------------ *
   * 0. 常量
   * ------------------------------------------------------------------ */
  var COLS = 7;
  var ROWS = 12;
  var CELL = 32;
  var PAD = 8;
  var BOARD_W = COLS * CELL;
  var BAND_H = 60;
  var CANVAS_W = BOARD_W + PAD * 2;
  var CANVAS_H = ROWS * CELL + BAND_H;
  var BAND_TOP = ROWS * CELL;
  var LAUNCH_ROW = ROWS;
  var BALL_R = 2.4;
  var SPEED = 3.1;
  var MAX_TRAVEL = 40000;
  var NO_HIT_LIMIT = 1400;
  var START_BALLS = 3;
  var MAX_BALLS = 24;
  var MAX_ALIVE = 60;
  var MAX_DAMAGE = 99;
  var HEAVY_CAP = 149;
  var ANGLE_LIMIT = 1.2;
  var PIERCE_MAX = 3;
  var STAGE_ROWS = 5;
  var PERK_EVERY = 12;
  var FAN_ANGLE = 0.21;
  var CLONE_OFFSET = 2;
  var HEAVY_DELAY = 140;
  var CLASSIC_DELAY = 90;
  var SHIELD_MAX = 1;
  var LIFT_MAX = 2;
  var LIFT_ROWS = 2;
  var XP_BASE = 10;
  var XP_PER_BLOCK = 1;
  var XP_BLOCK_BONUS = 25;
  var SPLASH_ON_PICK = 2;
  var HP_CAP = 999e9;      /* 方块数字上限：999B */
  var TURN_CAP_MS = 45000; /* 硬上限：一回合最长 45 秒 */
  var TURN_IDLE_MS = 6000; /* 只要还在削方块就不收球；连续 6 秒没打中才回收 */
  var SIZE_STEP = 0.35;
  var SIZE_CAP = 10;
  var CRIT_STEP = 0.05;
  var CRIT_CAP = 0.9;
  var GREED_STEP = 30;
  /* 桌宠小黑猫 */
  var CAT_H = 32;
  var CAT_W = 18;
  var CAT_FLOOR = 34;
  var CAT_BODY = '#232338';
  var CAT_DARK = '#0b0b12';
  var CAT_RIM = '#6e6ea8';
  var CAT_INNER = '#3a3a5c';
  var CAT_PINK = '#f58fb4';
  var SAVE_KEY = 'save';
  var PERK_IDS = ['pierce', 'size', 'split', 'crit', 'greed', 'splash'];
  var DEMO = (function () {
    var src = String(window.location.search || '') + String(window.location.hash || '');
    var m = /demo=([a-z]+)/.exec(src);
    return m ? m[1] : '';
  })();

  var PAL = {
    bg: '#0a0b12',
    line: '#1c2138',
    lineHot: '#5a3a1e',
    danger: '#ff9a4d',
    band: '#0d0f18',
    dim: '#7c86ad',
    text: '#e9eeff',
    launcher: '#6f7dff',
    launcherLit: '#a6b0ff',
    ghost: '#414a86',
    plate: '#4bd6a0',
    heavy: '#ffb347',
    ball: '#ffffff',
    amber: '#ffd84d'
  };

  var SPEC = {
    ball: { color: '#ffd84d', glyph: '\u25cf' },
    mult: { color: '#ff86d0', glyph: '\u00d7' },
    xp: { color: '#5be5a0', glyph: '\u2726' },
    lift: { color: '#66d9ff', glyph: '\u21ba' },
    shield: { color: '#ff7a7a', glyph: '\u2665' },
    splash: { color: '#9fd8ff', glyph: '\u25ce' }
  };

  /* 发射器定义（解锁条件：只看分数） */
  var TURRETS = [
    { id: 'classic', free: 1 },
    { id: 'fan', score: 20000 },
    { id: 'clone', score: 80000 },
    { id: 'bumper', score: 250000 },
    { id: 'mirror', score: 600000 },
    { id: 'heavy', score: 1200000 }
  ];

  var TURRET_TEXT = {
    zh: {
      classic: { name: '标准发射器', desc: '单管依次发射：小球一颗接一颗沿同一角度出手，节奏稳、看得清' },
      fan: { name: '扇形发射器', desc: '球分左右两股、夹角 ±12°，左右交替依次出手，交叉夹击' },
      clone: { name: '克隆发射器', desc: '旁移两格克隆副炮，与主炮交替依次发射（副炮伤害减半）' },
      bumper: { name: '挡板发射器', desc: '发射器正上方一格架一块宽两格的单向挡板，只接下落的球，把球留在场上更久' },
      mirror: { name: '镜像发射器', desc: '副炮按左右对称角出手，与主炮交替依次发射，两股弹道向内对撞' },
      heavy: { name: '连发重炮', desc: '沿同一路径依次连发，出球数减半，重球伤害 ×1.5' }
    },
    en: {
      classic: { name: 'Classic', desc: 'One barrel, serial fire: balls leave one after another along the same angle' },
      fan: { name: 'Fan', desc: 'Balls split into two streams at ±12° for a crossfire' },
      clone: { name: 'Clone', desc: 'A shadow turret two columns away fires in parallel (half damage)' },
      bumper: { name: 'Bumper', desc: 'A one-way two-cell plate one row above the launcher catches only falling balls' },
      mirror: { name: 'Mirror', desc: 'The shadow turret fires at the mirrored angle, streams converge' },
      heavy: { name: 'Heavy', desc: 'Serial fire along one path, half the balls, x1.5 damage' }
    }
  };

  var PERK_TEXT = {
    zh: {
      pierce: '穿透',
      size: '体积',
      split: '分裂',
      crit: '暴击',
      greed: '赏金',
      splash: '溅射'
    },
    en: {
      pierce: 'Pierce',
      size: 'Size',
      split: 'Split',
      crit: 'Crit',
      greed: 'Bounty',
      splash: 'Splash'
    }
  };

  /* 升级三选一词条 */
  var CARD_POOL = [
    {
      id: 'dmg',
      zh: ['伤害 +2', '每次命中多削 2 点方块数字'],
      en: ['Damage +2', 'Every hit shaves 2 more off the block number'],
      apply: function () {
        damage = Math.min(MAX_DAMAGE, damage + 2);
      }
    },
    {
      id: 'ball',
      zh: ['球数 +1', '永久多一颗小球（上限 24 颗）'],
      en: ['Ball +1', 'One more ball for the rest of the run (max 24)'],
      apply: function () {
        ownedBalls = Math.min(MAX_BALLS, ownedBalls + 1);
      }
    },
    {
      id: 'pierce',
      zh: ['穿透 +1', '每层多穿过 1 个方块，撞完不反弹继续飞（最多 3 层）'],
      en: ['Pierce +1', 'Pass through one more block per level (max 3)'],
      apply: function () {
        perks.pierce = Math.min(PIERCE_MAX, perks.pierce + 1);
      }
    },
    {
      id: 'crit',
      zh: ['暴击 +2', '暴击率 +10%，暴击伤害 ×3'],
      en: ['Crit +2', '+10% chance to hit for x3 damage'],
      apply: function () {
        perks.crit += 2;
      }
    },
    {
      id: 'size',
      zh: ['体积 +1', '小球半径变大，更容易蹭到边角'],
      en: ['Size +1', 'A fatter ball that clips more corners'],
      apply: function () {
        perks.size += 1;
      }
    },
    {
      id: 'split',
      zh: ['分裂 +1', '下次发射多一颗球在首次撞块时裂出一颗临时球'],
      en: ['Split +1', 'One more ball splits on its first block hit'],
      apply: function () {
        perks.split += 1;
      }
    },
    {
      id: 'splash',
      zh: ['溅射 +1', '每次撞击对上下左右相邻方块额外造成 1 点伤害'],
      en: ['Splash +1', 'Each hit also deals 1 damage to the four neighbours'],
      apply: function () {
        perks.splash += 1;
      }
    },
    {
      id: 'greed',
      zh: ['赏金 +1', '每击碎 1 个方块多拿 30 分'],
      en: ['Bounty +1', '+30 score for every block you break'],
      apply: function () {
        perks.greed += 1;
      }
    }
  ];

  /* ------------------------------------------------------------------ *
   * 1. 小工具
   * ------------------------------------------------------------------ */
  function now() {
    return Date.now();
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function randInt(lo, hi) {
    if (hi < lo) return lo;
    return lo + Math.floor(Math.random() * (hi - lo + 1));
  }

  function noop() {}

  function pad2(n) {
    return (n < 10 ? '0' : '') + n;
  }

  function fmtNum(n) {
    var s = String(Math.round(n));
    var out = '';
    var c = 0;
    for (var i = s.length - 1; i >= 0; i--) {
      out = s.charAt(i) + out;
      c++;
      if (c % 3 === 0 && i > 0) out = ',' + out;
    }
    return out;
  }

  function shade(hex, amt) {
    var r = parseInt(hex.slice(1, 3), 16);
    var g = parseInt(hex.slice(3, 5), 16);
    var b = parseInt(hex.slice(5, 7), 16);
    function mix(v) {
      var o = amt >= 0 ? v + (255 - v) * amt : v * (1 + amt);
      return clamp(Math.round(o), 0, 255);
    }
    return '#' + pad2x(mix(r)) + pad2x(mix(g)) + pad2x(mix(b));
  }

  function pad2x(v) {
    var s = v.toString(16);
    return s.length < 2 ? '0' + s : s;
  }

  /* 方块数字用千进制缩写：1000 = 1K、1000K = 1M、1000M = 1B */
  function fmtHp(v) {
    var n = Math.max(1, Math.round(v));
    if (n < 1000) return String(n);
    var units = [
      { v: 1e12, s: 'T' },
      { v: 1e9, s: 'B' },
      { v: 1e6, s: 'M' },
      { v: 1e3, s: 'K' }
    ];
    for (var i = 0; i < units.length; i++) {
      var u = units[i];
      if (n < u.v) continue;
      var q = n / u.v;
      if (q >= 999.5 && i > 0) {
        var up = units[i - 1];
        return trimZero((n / up.v).toFixed(1)) + up.s;
      }
      return trimZero(q < 10 ? q.toFixed(1) : String(Math.round(q))) + u.s;
    }
    return String(n);
  }

  function trimZero(s) {
    return s.indexOf('.') >= 0 ? s.replace(/\.0$/, '') : s;
  }

  /* 数字越大越硬，颜色按量级跨档 */
  function hpColor(hp) {
    if (hp < 10) return '#57e389';
    if (hp < 100) return '#37d6e0';
    if (hp < 1e3) return '#a68cff';
    if (hp < 1e4) return '#ffcc4d';
    if (hp < 1e5) return '#ff8a6b';
    if (hp < 1e6) return '#ff5f8f';
    if (hp < 1e7) return '#c94bff';
    if (hp < 1e8) return '#8f7bff';
    if (hp < 1e9) return '#4dc4ff';
    return '#ffb347';
  }

  /* ------------------------------------------------------------------ *
   * 2. 文案（中文 / English）
   * ------------------------------------------------------------------ */
  var I18N = {
    zh: {
      title: '像素消方块',
      sub: '8-BIT 弹球消块 · 一发定生死',
      lvl: '下降',
      balls: '球',
      power: '伤害',
      best: '最高',
      gap: '距失败',
      fire: '发射',
      restart: '重开',
      privacy: '🔒 纯本机离线 · 只读写本技能存储',
      helps: '玩法说明',
      sheetHelp: '玩法说明',
      sheetTurret: '切换发射器',
      overlayStart: '准备发射',
      overlayStartSub: '移动鼠标 / 手指瞄准，点击画面或按 Space 发射',
      startBtn: '开始',
      overlayOver: '方块压到发射器了',
      overlayOverSub: '本局 {score} 分 · 历史最高 {best} 分',
      againBtn: '再来一局',
      gainBall: '捡到 1 颗球',
      gainPower: '伤害 +1',
      gainXp: '经验 +{n}',
      gainLift: '存下 1 次上移（共 {n} 次）',
      gainLiftFull: '上移已满 2 次，折算 300 分',
      gainShield: '护盾 ×{n}',
      gainShieldFull: '护盾已满，折算 300 分',
      gainSplash: '溅射 +2（当前 {n} 级）',
      useLift: '方阵上移 2 格（还剩 {n} 次）',
      liftBtn: '上移 ×{n}',
      liftBtnEmpty: '\u21ba \u00d70',
      cardsTitle: '升级！选一个词条',
      cardPick: '已选 {name}',
      xpLabel: 'Lv.{lv} {xp}/{next}',
      shieldChip: '护盾 ×{n}',
      liftChip: '上移 ×{n}',
      perkGain: '{name} +1（当前 {n} 级）',
      perkFull: '属性满级，折算 200 分',
      turretUnlock: '解锁 {name}！',
      turretEquip: '已装备 {name}',
      turretLocked: '未解锁',
      turretOn: '使用中',
      turretPick: '点击装备',
      unlockScore: '解锁条件：{score} 分',
      boardClear: '全清！+{n} 分',
      shieldUsed: '护盾挡下一劫，方阵上移',
      gearKills: '击碎',
      dockUnit: '格',
      dockTip: '最高 {best} · 距失败 {gap} 格 · 伤害 ×{power} · {turret}',
      scoreLabel: 'SCORE',
      help: [
        '① 移动鼠标（或手指）决定角度，点击画面 / 按 Space / 点「发射」，小球会依次从炮口打出去。',
        '② 小球撞到方块，方块数字就减少「伤害 ×N」点；数字归零的方块当场炸开。',
        '③ 没有关卡：球全部回收后，方块整体下降 1 格、顶上补一行新方块，一直循环到压线为止。方块数字每下降 5 格翻一倍（1-10 → 5-20 → 15-40 …），超过 1000 就用千进制缩写：1K / 1M / 1B，上限 999B。只要球还在削方块就一直留在场上，连续 6 秒打不中方块才整场回收。',
        '④ 六种特殊方块：● 加 1 颗球、× 伤害 +1、✦ 经验 +25、↺ 存一次「上移」（最多存 2 次，按发射器旁的上移键主动放）、♥ 护盾 +1（上限 1，压线时自动顶掉一次）、◎ 溅射 +2。',
        '⑤ 每击碎 1 格 +1 经验，攒满就升级并暂停，从三个词条里挑一个：伤害 +2、球数 +1、穿透 +1、暴击 +2、体积 +1、分裂 +1、溅射 +1、赏金 +1。升级所需经验 = 10 × 当前等级。',
        '⑥ 球属性：穿透（最多 3 级，每级多穿过 1 个方块）、体积、分裂、暴击、赏金（每碎 1 格 +30 分）、溅射，本局内累积，输掉就清空。',
        '⑦ 点顶部「发射器」可查看并切换，全部按分数解锁：20,000 / 80,000 / 250,000 / 600,000 / 1,200,000，六种发射器一律依次出手，不齐射。',
        '⑧ 方块降到最底一行时，有护盾会消耗掉并把方阵整体上移，没护盾就判负。',
        '⑨ 100% 本地离线：只申请 storage.local 存最高分、解锁进度与音效开关，不联网、无广告、不收费。'
      ],
      note: '作者 bbbbbbo · MIT 开源 · 技能码 KCS-PIXEL-BREAKER'
    },
    en: {
      title: 'Pixel Ball Breaker',
      sub: '8-BIT brick breaker · one angle per turn',
      lvl: 'DROP',
      balls: 'BALLS',
      power: 'POWER',
      best: 'BEST',
      gap: 'ROWS',
      fire: 'FIRE',
      restart: 'RESTART',
      privacy: '🔒 100% local · this skill\u2019s own storage only',
      helps: 'How to play',
      sheetHelp: 'How to play',
      sheetTurret: 'Turrets',
      overlayStart: 'Ready to launch',
      overlayStartSub: 'Move the mouse or finger to aim, then click the board or press Space',
      startBtn: 'START',
      overlayOver: 'A block reached the launcher',
      overlayOverSub: 'Run score {score} · personal best {best}',
      againBtn: 'PLAY AGAIN',
      gainBall: '+1 ball',
      gainPower: 'Damage +1',
      gainXp: '+{n} XP',
      gainLift: 'Lift stored ({n} ready)',
      gainLiftFull: 'Lift full (2) · +300 score',
      gainShield: 'Shield ×{n}',
      gainShieldFull: 'Shield full · +300 score',
      gainSplash: 'Splash +2 (level {n})',
      useLift: 'Wall lifted 2 rows ({n} left)',
      liftBtn: 'LIFT ×{n}',
      liftBtnEmpty: 'LIFT ×0',
      cardsTitle: 'LEVEL UP — pick one',
      cardPick: 'Picked {name}',
      xpLabel: 'Lv.{lv} {xp}/{next}',
      shieldChip: 'SHIELD ×{n}',
      liftChip: 'LIFT ×{n}',
      perkGain: '{name} +1 (now level {n})',
      perkFull: 'Perk maxed · +200 score',
      turretUnlock: '{name} unlocked!',
      turretEquip: '{name} equipped',
      turretLocked: 'Locked',
      turretOn: 'Equipped',
      turretPick: 'Tap to equip',
      unlockScore: 'Unlock: {score} score',
      boardClear: 'Board clear! +{n}',
      shieldUsed: 'Shield spent, wall pushed up',
      gearKills: 'BROKEN',
      dockUnit: ' ROW',
      dockTip: 'Best {best} · {gap} rows to defeat · power ×{power} · {turret}',
      scoreLabel: 'SCORE',
      help: [
        '1. Move the mouse (or finger) to pick an angle, then click the board, press Space or hit FIRE. Balls leave the barrel one after another.',
        '2. Each block hit loses "damage ×N" from its number; a block pops the moment its number reaches zero.',
        '3. There are no levels: after every turn the wall drops one row and a fresh row slides in, looping until it reaches the launcher. Block numbers double every 5 rows (1-10 → 5-20 → 15-40 …) and switch to K / M / B once they pass 1,000 (cap 999B). Balls stay on the board as long as they keep breaking blocks — the turn is only collected after 6 seconds without a single hit.',
        '4. Six special blocks: ● +1 ball, × +1 damage, ✦ +25 XP, ↺ store a "lift" (max 2, fire it with the LIFT button), ♥ +1 shield (max 1, auto-saves you once at the line), ◎ +2 splash.',
        '5. Every broken block gives 1 XP; when the bar fills the game pauses and you pick one of three perks: Damage +2, Ball +1, Pierce +1, Crit +2, Size +1, Split +1, Splash +1, Bounty +1. XP needed = 10 × current level.',
        '6. Ball perks: Pierce (max 3, one more block each), Size, Split, Crit, Bounty (+30 per block), Splash. They stack for the run and reset when you lose.',
        '7. Tap the turret chip on top to browse and equip turrets. All of them unlock by score: 20,000 / 80,000 / 250,000 / 600,000 / 1,200,000, and every turret fires one ball at a time.',
        '8. When the wall reaches the bottom row, a shield is spent and lifts it; without one the run ends.',
        '9. 100% local and offline: only storage.local is requested, for best score, unlocks and the sound toggle.'
      ],
      note: 'by bbbbbbo · MIT open source · skill code KCS-PIXEL-BREAKER'
    }
  };

  var lang = 'zh';

  function t(key, vars) {
    var pack = I18N[lang] || I18N.zh;
    var s = pack[key];
    if (typeof s !== 'string') s = I18N.zh[key];
    if (typeof s !== 'string') return key;
    if (vars) {
      for (var k in vars) {
        if (Object.prototype.hasOwnProperty.call(vars, k)) {
          s = s.split('{' + k + '}').join(String(vars[k]));
        }
      }
    }
    return s;
  }

  function turretName(id) {
    var pack = TURRET_TEXT[lang] || TURRET_TEXT.zh;
    return pack[id] ? pack[id].name : id;
  }

  function perkName(id) {
    var pack = PERK_TEXT[lang] || PERK_TEXT.zh;
    return pack[id] || id;
  }

  /* ------------------------------------------------------------------ *
   * 3. DOM
   * ------------------------------------------------------------------ */
  var canvas = null;
  var ctx = null;
  var elOverlay = null;
  var elOverlayTitle = null;
  var elOverlaySub = null;
  var elOverlayBtn = null;
  var elToast = null;
  var elSheet = null;
  var elSheetBody = null;
  var elSheetTitle = null;
  var elGapCell = null;
  var elGearName = null;
  var elGearPerks = null;
  var elGearBtn = null;
  var elCards = null;
  var elCardsBody = null;
  var elCardsTitle = null;
  var elCardsLv = null;
  var elLiftBtn = null;
  var overlayMode = '';
  var sheetMode = 'help';

  function $(id) {
    return document.getElementById(id);
  }

  function setText(id, str) {
    var el = $(id);
    if (el) el.textContent = str;
  }

  /* ------------------------------------------------------------------ *
   * 4. 游戏状态
   * ------------------------------------------------------------------ */
  var scene = 'aim';
  var grid = emptyGrid();
  var balls = [];
  var shotQueue = [];
  var ownedBalls = START_BALLS;
  var damage = 1;
  var score = 0;
  var highScore = 0;
  var plays = 0;
  var kills = 0;
  var turnKills = 0;
  var shields = 0;
  var liftStock = 0;
  var plv = 1;
  var xp = 0;
  var xpNext = XP_BASE;
  var cardQueue = 0;
  var cardChoices = [];
  var pauseAt = 0;
  var paused = false;
  var soundOn = true;
  var aim = 0;
  var descends = 0;
  var launcher = 'classic';
  var unlocked = ['classic'];
  var perks = { pierce: 0, size: 0, split: 0, crit: 0, greed: 0, splash: 0 };
  var launcherCol = 3;
  var launcherLitAt = 0;
  var shake = 0;
  var endTurnTimer = 0;
  var particles = [];
  var toastUntil = 0;
  var newRecord = false;
  /* 小黑猫状态 */
  var catX = 0;
  var catFacing = -1;
  var catLitUntil = 0;
  var catCatchAt = 0;
  var catCatchX = 0;
  var catHappyUntil = 0;
  var catSadUntil = 0;
  var catPawAt = 0;
  var turnStartAt = 0;
  var lastHitAt = 0;

  function makeCell(hp, type) {
    var h = Math.max(1, Math.round(hp));
    return { hp: h, max: h, type: type || 'n', hitAt: 0 };
  }

  /* 经验：每击碎 1 格 +1，经验块额外给。升级时暂停游戏，弹三选一 */
  function gainXp(n) {
    if (n <= 0) return;
    xp += n;
    while (xp >= xpNext) {
      xp -= xpNext;
      plv += 1;
      xpNext = XP_BASE * plv;
      cardQueue += 1;
    }
    if (cardQueue > 0 && !paused) openCards();
  }

  function cardAvailable(card) {
    if (card.id === 'pierce') return perks.pierce < PIERCE_MAX;
    return true;
  }

  function pickCards() {
    var pool = [];
    var i;
    for (i = 0; i < CARD_POOL.length; i++) {
      if (cardAvailable(CARD_POOL[i])) pool.push(CARD_POOL[i]);
    }
    var out = [];
    while (out.length < 3 && pool.length) {
      out.push(pool.splice(randInt(0, pool.length - 1), 1)[0]);
    }
    return out;
  }

  function openCards() {
    if (!elCards) {
      cardQueue = 0;
      return;
    }
    cardChoices = pickCards();
    if (!paused) pauseAt = now();
    paused = true;
    var html = '';
    for (var i = 0; i < cardChoices.length; i++) {
      var c = cardChoices[i];
      var txt = lang === 'en' ? c.en : c.zh;
      html +=
        '<button type="button" class="card-item" data-card="' + c.id + '">' +
        '<span class="card-name">' + txt[0] + '</span>' +
        '<span class="card-desc">' + txt[1] + '</span>' +
        '</button>';
    }
    elCardsBody.innerHTML = html;
    if (elCardsTitle) elCardsTitle.textContent = t('cardsTitle');
    if (elCardsLv) elCardsLv.textContent = 'Lv.' + plv;
    elCards.classList.remove('hidden');
    sfx('level');
  }

  function closeCards() {
    if (elCards) elCards.classList.add('hidden');
    paused = false;
    // 暂停期间排队出球的时刻不能作废，整体往后顺延，避免恢复瞬间一窝蜂喷出来
    var gap = now() - pauseAt;
    if (gap > 0) {
      for (var i = 0; i < shotQueue.length; i++) shotQueue[i].at += gap;
      if (turnStartAt) turnStartAt += gap;
      pauseAt = 0;
    }
  }

  function chooseCard(id) {
    var i;
    for (i = 0; i < cardChoices.length; i++) {
      if (cardChoices[i].id !== id) continue;
      cardChoices[i].apply();
      break;
    }
    cardQueue = Math.max(0, cardQueue - 1);
    showToast(t('cardPick', { name: cardChoices[i] ? (lang === 'en' ? cardChoices[i].en[0] : cardChoices[i].zh[0]) : id }));
    if (cardQueue > 0) {
      openCards();
    } else {
      closeCards();
    }
    updateHud();
    syncDock(true);
  }

  function emptyGrid() {
    var g = [];
    for (var r = 0; r < ROWS; r++) {
      var row = [];
      for (var c = 0; c < COLS; c++) row.push(null);
      g.push(row);
    }
    return g;
  }

  function countFilled(row) {
    var n = 0;
    for (var c = 0; c < COLS; c++) if (row[c]) n++;
    return n;
  }

  /* 方块数字成长：每下降 STAGE_ROWS 格翻一倍 */
  function stageOf() {
    return Math.floor(descends / STAGE_ROWS);
  }

  function hpRange() {
    var g = stageOf();
    var hi = Math.min(HP_CAP, 10 * Math.pow(2, g));
    var lo = g === 0 ? 1 : Math.max(1, Math.floor(hi / 2) - 5);
    return { lo: lo, hi: hi };
  }

  /* 特殊方块掉落：一行 1–2 个，权重见 SPECIAL_W */
  var SPECIAL_W = [
    { type: 'ball', w: 30 },
    { type: 'mult', w: 26 },
    { type: 'xp', w: 12 },
    { type: 'lift', w: 10 },
    { type: 'shield', w: 8 },
    { type: 'splash', w: 14 }
  ];

  function rollSpecial() {
    var total = 0;
    var i;
    for (i = 0; i < SPECIAL_W.length; i++) total += SPECIAL_W[i].w;
    var r = Math.random() * total;
    var acc = 0;
    for (i = 0; i < SPECIAL_W.length; i++) {
      acc += SPECIAL_W[i].w;
      if (r <= acc) return SPECIAL_W[i].type;
    }
    return 'ball';
  }

  function newRow(forcePerk) {
    var rg = hpRange();
    var row = [];
    var c;
    for (c = 0; c < COLS; c++) {
      row.push(Math.random() < 0.84 ? makeCell(randInt(rg.lo, rg.hi)) : null);
    }
    var filled = countFilled(row);
    while (filled < 3) {
      var idx = randInt(0, COLS - 1);
      if (!row[idx]) {
        row[idx] = makeCell(randInt(rg.lo, rg.hi));
        filled++;
      }
    }
    // 每行 1–2 个特殊方块（第一个 85%，第二个 45%）
    var slot = function () {
      var open = [];
      for (c = 0; c < COLS; c++) if (row[c] && row[c].type === 'n') open.push(c);
      if (!open.length) return;
      row[open[randInt(0, open.length - 1)]] = makeCell(randInt(1, 3), rollSpecial());
    };
    if (Math.random() < 0.85) slot();
    if (Math.random() < 0.45) slot();
    // 每下降 PERK_EVERY 格保底一个经验方块
    if (forcePerk) {
      var cells = [];
      for (c = 0; c < COLS; c++) if (row[c]) cells.push(c);
      if (cells.length) {
        row[cells[randInt(0, cells.length - 1)]] = makeCell(randInt(1, 3), 'xp');
      }
    }
    return row;
  }

  function blocksLeft() {
    var n = 0;
    for (var r = 0; r < ROWS; r++) for (var c = 0; c < COLS; c++) if (grid[r][c]) n++;
    return n;
  }

  function lowestRow() {
    for (var r = ROWS - 1; r >= 0; r--) {
      if (!grid[r]) continue;
      for (var c = 0; c < COLS; c++) if (grid[r][c]) return r;
    }
    return -1;
  }

  function gapToLauncher() {
    var lr = lowestRow();
    if (lr < 0) return ROWS;
    return LAUNCH_ROW - lr;
  }

  function rowEmpty(r) {
    for (var c = 0; c < COLS; c++) if (grid[r][c]) return false;
    return true;
  }

  function bottomOccupied() {
    for (var c = 0; c < COLS; c++) if (grid[ROWS - 1][c]) return true;
    return false;
  }

  /* ------------------------------------------------------------------ *
   * 5. 开局 / 方阵下降
   * ------------------------------------------------------------------ */
  function newGame() {
    scene = 'aim';
    grid = emptyGrid();
    balls = [];
    shotQueue = [];
    particles = [];
    ownedBalls = START_BALLS;
    damage = 1;
    score = 0;
    aim = 0;
    kills = 0;
    turnKills = 0;
    shields = 0;
    descends = 0;
    liftStock = 0;
    plv = 1;
    xp = 0;
    xpNext = XP_BASE;
    cardQueue = 0;
    cardChoices = [];
    pauseAt = 0;
    paused = false;
    if (elCards) elCards.classList.add('hidden');
    perks = { pierce: 0, size: 0, split: 0, crit: 0, greed: 0, splash: 0 };
    newRecord = false;
    launcherCol = Math.floor(COLS / 2);
    launcherLitAt = 0;
    shake = 0;
    endTurnTimer = 0;
    turnStartAt = 0;
    // 开局只铺 2 行，留出更多喘息空间（难度靠后面的道具/特殊方块调节）
    for (var r = 0; r <= 1; r++) grid[r] = newRow(false);
    // 保底送一颗加球方块，保证滚得起来
    grid[1][Math.floor(COLS / 2)] = makeCell(2, 'ball');
    resetCat();
    renderGear();
  }

  function descend() {
    descends += 1;
    for (var r = ROWS - 1; r >= 1; r--) grid[r] = grid[r - 1];
    grid[0] = newRow(descends % PERK_EVERY === 0);
  }

  /* ------------------------------------------------------------------ *
   * 6. 发射器与发射
   * ------------------------------------------------------------------ */
  function launcherX() {
    return PAD + launcherCol * CELL + CELL / 2;
  }

  function ghostCol() {
    var g = launcherCol + CLONE_OFFSET;
    if (g > COLS - 1) g = launcherCol - CLONE_OFFSET;
    return clamp(g, 0, COLS - 1);
  }

  function ghostX() {
    return PAD + ghostCol() * CELL + CELL / 2;
  }

  function launchPoint() {
    return { x: launcherX(), y: BAND_TOP + 14 };
  }

  function aimFromPoint(x, y) {
    var lx = launcherX();
    var ly = BAND_TOP + 14;
    var dx = x - lx;
    var dy = ly - y;
    if (dy < 5) dy = 5;
    return clamp(Math.atan2(dx, dy), -ANGLE_LIMIT, ANGLE_LIMIT);
  }

  function platY() {
    return BAND_TOP - 12;
  }

  function platRange() {
    var lx = launcherX();
    return { x0: lx - CELL, x1: lx + CELL };
  }

  /* ------------------------------------------------------------------ *
   * 6.5 桌宠小黑猫：蹲在炮台旁瞄方向，球落回来时跑过去捞
   * ------------------------------------------------------------------ */
  function catHomeX() {
    var lx = launcherX();
    var x = lx + 24;
    if (x > PAD + BOARD_W - CAT_W / 2 - 2) x = lx - 24;
    return clamp(x, PAD + CAT_W / 2 + 2, PAD + BOARD_W - CAT_W / 2 - 2);
  }

  function resetCat() {
    catX = catHomeX();
    catFacing = catX >= launcherX() ? -1 : 1;
    catCatchAt = 0;
    catCatchX = catX;
    catLitUntil = 0;
    catHappyUntil = 0;
    catSadUntil = 0;
    catPawAt = 0;
  }

  function catCatch(x) {
    catCatchX = clamp(x, PAD + CAT_W / 2 + 2, PAD + BOARD_W - CAT_W / 2 - 2);
    catCatchAt = now();
    catFacing = catCatchX >= catX ? 1 : -1;
  }

  function updateCat() {
    var t = now();
    var chasing = t - catCatchAt >= 0 && t - catCatchAt < 300;
    var target = chasing ? catCatchX : catHomeX();
    var dx = target - catX;
    if (Math.abs(dx) > 0.5) {
      catX += dx * 0.26;
      catFacing = dx > 0 ? 1 : -1;
    } else {
      catX = target;
      if (!chasing) catFacing = catX >= launcherX() ? -1 : 1;
    }
  }

  function ballRadius() {
    return clamp(BALL_R + SIZE_STEP * perks.size, BALL_R, SIZE_CAP);
  }

  function critChance() {
    return Math.min(CRIT_CAP, CRIT_STEP * perks.crit);
  }

  function spawnBall(s) {
    var b = {
      x: clamp(s.x, PAD + s.r, PAD + BOARD_W - s.r),
      y: s.y,
      vx: Math.sin(s.aim),
      vy: -Math.cos(s.aim),
      travel: 0,
      noHit: 0,
      trail: [],
      dmg: s.dmg,
      pierce: s.pierce || 0,
      lastKey: '',
      split: s.split ? 1 : 0,
      r: s.r,
      temp: s.temp ? 1 : 0
    };
    balls.push(b);
  }

  function fire() {
    if (scene !== 'aim') return;
    if (paused) return;
    if (ownedBalls <= 0) return;
    if (overlayMode) return;
    var n = Math.min(ownedBalls, MAX_BALLS);
    var from = launchPoint();
    var bR = ballRadius();
    var shots = [];
    var i;
    if (launcher === 'heavy') {
      var hn = Math.floor(n / 2);
      var hd = Math.min(HEAVY_CAP, Math.round(damage * 1.5));
      for (i = 0; i < hn; i++) {
        shots.push({ x: from.x, y: from.y, aim: aim, dmg: hd, r: bR + 1.2, delay: i * HEAVY_DELAY });
      }
      if (n % 2 === 1) {
        shots.push({ x: from.x, y: from.y, aim: aim, dmg: damage, r: bR, delay: hn * HEAVY_DELAY });
      }
      if (!shots.length) {
        shots.push({ x: from.x, y: from.y, aim: aim, dmg: damage, r: bR, delay: 0 });
      }
    } else if (launcher === 'fan') {
      // 扇形：左右交替依次出手，不再齐射
      for (i = 0; i < n; i++) {
        var sa = aim + (i % 2 === 0 ? -FAN_ANGLE : FAN_ANGLE);
        shots.push({
          x: from.x, y: from.y,
          aim: clamp(sa, -ANGLE_LIMIT, ANGLE_LIMIT),
          dmg: damage, r: bR, delay: i * CLASSIC_DELAY
        });
      }
    } else if (launcher === 'clone' || launcher === 'mirror') {
      // 双管交替：主炮一颗、副炮一颗，依次咬上去
      var gx = ghostX();
      var gAim = launcher === 'mirror' ? -aim : aim;
      var subDmg = Math.max(1, Math.floor(damage / 2));
      var k = 0;
      for (i = 0; i < n; i++) {
        shots.push({ x: from.x, y: from.y, aim: aim, dmg: damage, r: bR, delay: k * CLASSIC_DELAY });
        k += 1;
        shots.push({
          x: gx, y: from.y,
          aim: clamp(gAim, -ANGLE_LIMIT, ANGLE_LIMIT),
          dmg: subDmg, r: bR * 0.9, delay: k * CLASSIC_DELAY
        });
        k += 1;
      }
    } else {
      // 标准 / 挡板：一颗接一颗依次出手
      for (i = 0; i < n; i++) {
        shots.push({ x: from.x, y: from.y, aim: aim, dmg: damage, r: bR, delay: i * CLASSIC_DELAY });
      }
    }
    var splitN = Math.min(perks.split, shots.length);
    for (i = 0; i < splitN; i++) shots[i].split = 1;
    var pierceN = Math.min(PIERCE_MAX, perks.pierce);
    for (i = 0; i < shots.length; i++) if (!shots[i].temp) shots[i].pierce = pierceN;
    balls = [];
    shotQueue = [];
    turnKills = 0;
    for (i = 0; i < shots.length; i++) {
      if (shots[i].delay > 0) {
        shots[i].at = now() + shots[i].delay;
        shotQueue.push(shots[i]);
      } else {
        spawnBall(shots[i]);
      }
    }
    scene = 'fly';
    launcherLitAt = now() + 160;
    catLitUntil = now() + 240;
    catPawAt = now();
    turnStartAt = now();
    lastHitAt = now();
    hideOverlay();
    sfx('fire');
    updateHud();
    syncDock(true);
  }

  function splitBall(src, x, y) {
    if (balls.length >= MAX_ALIVE) return;
    var ang = Math.atan2(src.vx, -src.vy);
    var na = clamp(ang + (Math.random() < 0.5 ? -0.44 : 0.44), -ANGLE_LIMIT - 0.2, ANGLE_LIMIT + 0.2);
    spawnBall({
      x: x,
      y: y,
      aim: na,
      dmg: src.dmg,
      r: Math.max(BALL_R, src.r * 0.9),
      temp: 1
    });
    sfx('catch');
  }

  /* ------------------------------------------------------------------ *
   * 7. 碰撞 / 伤害 / 道具
   * ------------------------------------------------------------------ */
  function hitAt(x, y) {
    var col = Math.floor((x - PAD) / CELL);
    var row = Math.floor(y / CELL);
    if (col < 0 || col >= COLS || row < 0 || row >= ROWS) return null;
    if (!grid[row]) return null;
    var cell = grid[row][col];
    if (!cell) return null;
    return { row: row, col: col, cell: cell };
  }

  function reflect(ball, hit, x, y) {
    var cx = PAD + hit.col * CELL;
    var cy = hit.row * CELL;
    var dl = x - cx;
    var dr = cx + CELL - x;
    var dt2 = y - cy;
    var db = cy + CELL - y;
    var minH = Math.min(dl, dr);
    var minV = Math.min(dt2, db);
    if (minH <= minV) {
      ball.vx = -ball.vx;
      ball.x = dl < dr ? cx - ball.r : cx + CELL + ball.r;
    } else {
      ball.vy = -ball.vy;
      ball.y = dt2 < db ? cy - ball.r : cy + CELL + ball.r;
    }
  }

  function addKill() {
    kills += 1;
    turnKills += 1;
    gainXp(XP_PER_BLOCK);
  }

  function hitBlock(row, col, x, y, ball) {
    var cell = grid[row][col];
    if (!cell) return;
    lastHitAt = now();
    var d = ball ? ball.dmg : damage;
    var crit = false;
    if (ball && perks.crit > 0 && Math.random() < critChance()) {
      d = Math.round(d * 3);
      crit = true;
    }
    cell.hitAt = now();
    cell.hp -= d;
    score += 10 * d;
    burst(x, y, cell.type === 'n' ? hpColor(cell.hp + d) : SPEC[cell.type].color, crit ? 6 : 3);
    if (cell.hp <= 0) {
      grid[row][col] = null;
      score += 20;
      if (perks.greed > 0) score += GREED_STEP * perks.greed;
      burst(x, y, '#ffffff', 7);
      addKill();
      sfx('break');
      applyPickup(cell);
      checkUnlocks();
    } else {
      sfx('hit');
    }
    if (perks.splash > 0) splashAround(row, col, perks.splash, ball);
  }

  function splashAround(row, col, dmg, ball) {
    lastHitAt = now();
    var dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
    for (var i = 0; i < 4; i++) {
      var r = row + dirs[i][0];
      var c = col + dirs[i][1];
      if (r < 0 || r >= ROWS || c < 0 || c >= COLS) continue;
      var cell = grid[r][c];
      if (!cell) continue;
      cell.hitAt = now();
      cell.hp -= dmg;
      score += 10 * dmg;
      if (cell.hp <= 0) {
        grid[r][c] = null;
        score += 20;
        addKill();
        burst(PAD + c * CELL + CELL / 2, r * CELL + CELL / 2, '#ffffff', 5);
        applyPickup(cell);
      }
    }
    checkUnlocks();
  }

  function applyPickup(cell) {
    if (cell.type === 'ball') {
      ownedBalls = Math.min(MAX_BALLS, ownedBalls + 1);
      showToast(t('gainBall'));
    } else if (cell.type === 'mult') {
      if (damage < MAX_DAMAGE) {
        damage += 1;
        showToast(t('gainPower'));
      } else {
        score += 150;
      }
    } else if (cell.type === 'xp') {
      gainXp(XP_BLOCK_BONUS);
      showToast(t('gainXp', { n: XP_BLOCK_BONUS }));
    } else if (cell.type === 'lift') {
      if (liftStock < LIFT_MAX) {
        liftStock += 1;
        showToast(t('gainLift', { n: liftStock }));
      } else {
        score += 300;
        showToast(t('gainLiftFull'));
      }
    } else if (cell.type === 'shield') {
      if (shields < SHIELD_MAX) {
        shields = SHIELD_MAX;
        showToast(t('gainShield', { n: shields }));
      } else {
        score += 300;
        showToast(t('gainShieldFull'));
      }
    } else if (cell.type === 'splash') {
      perks.splash += SPLASH_ON_PICK;
      showToast(t('gainSplash', { n: perks.splash }));
      sfx('level');
    }
    updateHud();
    syncDock(true);
  }

  /* 方阵整体上移 n 格（底部补空行）；被顶出画面的方块当场碎裂并计分。
     返回 false 表示这一下没有任何方块被顶出（道具不消耗）。 */
  function liftBoard(n) {
    var popped = 0;
    for (var k = 0; k < n; k++) {
      var top = grid[0];
      for (var c = 0; c < COLS; c++) {
        if (!top[c]) continue;
        popped += 1;
        score += 30 * (1 + perks.greed);
        addKill();
        burst(PAD + c * CELL + CELL / 2, CELL / 2, '#66d9ff', 4);
      }
      for (var r = 0; r < ROWS - 1; r++) grid[r] = grid[r + 1];
      var blank = [];
      for (var cc = 0; cc < COLS; cc++) blank.push(null);
      grid[ROWS - 1] = blank;
    }
    if (popped) {
      shake = now() + 160;
      sfx('break');
      gainXp(Math.ceil(popped / 4));
    }
    return popped > 0;
  }

  /* 手动使用储存的上移道具：方阵整体上移 n 格 */
  function useLift() {
    if (paused || liftStock <= 0) return;
    if (!liftBoard(LIFT_ROWS)) return;
    liftStock -= 1;
    showToast(t('useLift', { n: liftStock }));
    updateHud();
    syncDock(true);
  }

  /* ------------------------------------------------------------------ *
   * 8. 球体推进
   * ------------------------------------------------------------------ */
  function updateBalls() {
    for (var i = balls.length - 1; i >= 0; i--) {
      var b = balls[i];
      var moved = 0;
      var done = false;
      while (moved < SPEED) {
        var stepLen = Math.min(1, SPEED - moved);
        moved += stepLen;
        var nx = b.x + b.vx * stepLen;
        var ny = b.y + b.vy * stepLen;
        if (nx - b.r < PAD) {
          nx = PAD + b.r;
          b.vx = Math.abs(b.vx);
        } else if (nx + b.r > PAD + BOARD_W) {
          nx = PAD + BOARD_W - b.r;
          b.vx = -Math.abs(b.vx);
        }
        if (ny - b.r < 0) {
          ny = b.r;
          b.vy = Math.abs(b.vy);
        }
        // 单向挡板：只在下落时接球，发射时直接穿过
        if (launcher === 'bumper' && b.vy > 0) {
          var py = platY();
          if (b.y + b.r <= py + 1 && ny + b.r >= py) {
            var rg = platRange();
            if (nx >= rg.x0 && nx <= rg.x1) {
              ny = py - b.r;
              b.vy = -Math.abs(b.vy);
            }
          }
        }
        var hit = hitAt(nx, ny);
        var hk = hit ? hit.row + ':' + hit.col : '';
        // 只在「还压在同一个格子里」时免二次伤害：
        // 离开该格后再撞回来，照常结算并反弹。
        if (hk !== b.lastKey) {
          b.lastKey = hk;
          if (hit) {
            b.noHit = 0;
            hitBlock(hit.row, hit.col, nx, ny, b);
            if (b.split) {
              b.split = 0;
              splitBall(b, nx, ny);
            }
            if (b.pierce > 0) {
              b.pierce -= 1; // 穿透：不反弹，继续前进
            } else {
              reflect(b, hit, nx, ny);
              nx = b.x;
              ny = b.y;
            }
          }
        }
        b.x = nx;
        b.y = ny;
        b.travel += stepLen;
        b.noHit += stepLen;
        // 只有「一段时间没打到任何方块」才判定这颗球废了；
        // 只要还在削方块就一直留在场上，不会因为飞行距离长被强行收走。
        if (b.noHit > NO_HIT_LIMIT || (b.vy > 0 && b.y >= BAND_TOP - 3)) {
          done = true;
          break;
        }
      }
      b.trail.push({ x: b.x, y: b.y, t: b.temp });
      if (b.trail.length > 7) b.trail.shift();
      if (done) {
        catCatch(b.x); // 黑猫跑过去把球捞回来
        balls.splice(i, 1);
        if (balls.length > 0) sfx('catch');
      }
    }
  }

  function recallAll() {
    balls = [];
    shotQueue = [];
  }

  function finishTurn() {
    endTurnTimer = 0;
    if (blocksLeft() === 0) {
      var bonus = 300 + descends * 20;
      score += bonus;
      showToast(t('boardClear', { n: fmtNum(bonus) }));
      catHappyUntil = now() + 1200;
      sfx('level');
    }
    if (bottomOccupied()) {
      if (shields > 0) {
        shields -= 1;
        liftBoard(3);
        showToast(t('shieldUsed'));
        catHappyUntil = now() + 900;
        sfx('level');
      } else {
        gameOver();
        return;
      }
    }
    descend();
    scene = 'aim';
    sfx('drop');
    checkUnlocks();
    if (ownedBalls <= 0) {
      gameOver();
      return;
    }
    updateHud();
    persist();
    syncDock(true);
  }

  function gameOver() {
    scene = 'over';
    catSadUntil = now() + 2400;
    recallAll();
    plays += 1;
    newRecord = score > highScore;
    if (newRecord) highScore = score;
    checkUnlocks();
    persist();
    syncDock(true);
    sfx('over');
    updateHud();
    showOverlay('over');
  }

  /* ------------------------------------------------------------------ *
   * 9. 发射器解锁
   * ------------------------------------------------------------------ */
  function isUnlocked(id) {
    return unlocked.indexOf(id) >= 0;
  }

  function unlockOf(tu) {
    return typeof tu.score === 'number' && score >= tu.score;
  }

  function checkUnlocks() {
    var changed = false;
    for (var i = 0; i < TURRETS.length; i++) {
      var tu = TURRETS[i];
      if (isUnlocked(tu.id)) continue;
      if (!unlockOf(tu)) continue;
      unlocked.push(tu.id);
      changed = true;
      showToast(t('turretUnlock', { name: turretName(tu.id) }));
      sfx('level');
    }
    if (changed) {
      renderGear();
      persist();
    }
  }

  function equipTurret(id) {
    if (!isUnlocked(id)) return;
    if (launcher === id) return;
    launcher = id;
    launcherLitAt = now() + 500;
    showToast(t('turretEquip', { name: turretName(id) }));
    renderGear();
    persist();
    syncDock(true);
  }

  /* ------------------------------------------------------------------ *
   * 10. 粒子 / 抖动
   * ------------------------------------------------------------------ */
  function burst(x, y, color, n) {
    for (var i = 0; i < n; i++) {
      particles.push({
        x: x,
        y: y,
        vx: (Math.random() - 0.5) * 2.4,
        vy: -Math.random() * 2.2,
        life: 260 + randInt(0, 160),
        color: color
      });
    }
    if (particles.length > 160) particles = particles.slice(particles.length - 160);
  }

  function updateParticles() {
    for (var i = particles.length - 1; i >= 0; i--) {
      var p = particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.18;
      p.life -= 16;
      if (p.life <= 0) particles.splice(i, 1);
    }
  }

  /* ------------------------------------------------------------------ *
   * 11. 音效（纯 Web Audio 合成，无外部素材）
   * ------------------------------------------------------------------ */
  var audioCtx = null;
  var sfxAt = 0;

  function sfx(kind) {
    if (!soundOn) return;
    var ts = now();
    if (ts - sfxAt < 42 && kind !== 'level' && kind !== 'over') return;
    sfxAt = ts;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === 'suspended' && typeof audioCtx.resume === 'function') audioCtx.resume();
      var t0 = audioCtx.currentTime;
      var osc = audioCtx.createOscillator();
      var gain = audioCtx.createGain();
      var freq = 440;
      var dur = 0.06;
      var vol = 0.12;
      var wave = 'square';
      if (kind === 'hit') {
        freq = 660;
        dur = 0.05;
        vol = 0.1;
      } else if (kind === 'break') {
        freq = 200;
        dur = 0.11;
        vol = 0.16;
      } else if (kind === 'fire') {
        freq = 520;
        dur = 0.07;
        vol = 0.14;
      } else if (kind === 'catch') {
        freq = 880;
        dur = 0.04;
        vol = 0.06;
      } else if (kind === 'drop') {
        freq = 160;
        dur = 0.16;
        vol = 0.1;
      } else if (kind === 'level') {
        freq = 1040;
        dur = 0.28;
        vol = 0.16;
      } else if (kind === 'over') {
        freq = 120;
        dur = 0.4;
        vol = 0.18;
      }
      osc.type = wave;
      osc.frequency.setValueAtTime(freq, t0);
      if (kind === 'level') osc.frequency.exponentialRampToValueAtTime(1560, t0 + 0.26);
      if (kind === 'over') osc.frequency.exponentialRampToValueAtTime(56, t0 + 0.36);
      gain.gain.setValueAtTime(vol, t0);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    } catch (e) {}
  }

  /* ------------------------------------------------------------------ *
   * 12. 绘制
   * ------------------------------------------------------------------ */
  function px(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  function label(str, x, y, size, color, align) {
    ctx.font = 'bold ' + size + 'px "Courier New", monospace';
    ctx.textAlign = align || 'left';
    ctx.fillStyle = color;
    ctx.fillText(str, Math.round(x), Math.round(y));
  }

  function drawGrid() {
    px(0, 0, CANVAS_W, CANVAS_H, PAL.bg);
    for (var r = 0; r <= ROWS; r++) {
      for (var c = 0; c <= COLS; c++) {
        px(PAD + c * CELL - 0.5, r * CELL - 0.5, 1, 1, '#242c48');
      }
    }
    px(0, BAND_TOP, CANVAS_W, BAND_H, PAL.band);
    px(0, BAND_TOP, CANVAS_W, 1, PAL.line);
    // 黑猫走的地板
    px(PAD, BAND_TOP + CAT_FLOOR, BOARD_W, 1, '#232a45');
  }

  function drawDangerLine() {
    var gap = gapToLauncher();
    var hot = gap <= 3;
    var y = BAND_TOP - 5;
    var color = hot ? PAL.danger : PAL.line;
    for (var x = PAD; x < PAD + BOARD_W; x += 5) {
      px(x, y, 3, 1, color);
    }
    if (hot) {
      label(String(gap), PAD + BOARD_W - 1, BAND_TOP - 10, 8, PAL.danger, 'right');
    }
  }

  function drawBlocks(stamp) {
    for (var r = 0; r < ROWS; r++) {
      for (var c = 0; c < COLS; c++) {
        var cell = grid[r][c];
        if (cell) drawBlock(r, c, cell, stamp);
      }
    }
  }

  function drawBlock(row, col, cell, stamp) {
    var x = PAD + col * CELL;
    var y = row * CELL;
    var base = cell.type === 'n' ? hpColor(cell.hp) : SPEC[cell.type].color;
    px(x, y, CELL, CELL, '#07080d');
    px(x + 1, y + 1, CELL - 2, CELL - 2, base);
    px(x + 1, y + 1, CELL - 2, 2, shade(base, 0.42));
    px(x + 1, y + 1, 2, CELL - 2, shade(base, 0.22));
    px(x + 1, y + CELL - 3, CELL - 2, 2, shade(base, -0.45));
    px(x + CELL - 3, y + 1, 2, CELL - 2, shade(base, -0.3));
    px(x + 4, y + 4, CELL - 8, CELL - 8, shade(base, -0.14));
    px(x + 4, y + 4, CELL - 8, 1, shade(base, 0.1));
    px(x + 4, y + 4, 2, 2, shade(base, 0.6));
    px(x + CELL - 6, y + CELL - 6, 2, 2, shade(base, -0.62));

    if (cell.type === 'n') {
      var str = fmtHp(cell.hp);
      var size = str.length >= 5 ? 8 : str.length === 4 ? 9 : str.length === 3 ? 11 : str.length === 2 ? 14 : 16;
      label(str, x + CELL / 2 + 1, y + CELL / 2 + size * 0.36 + 1, size, '#05060c', 'center');
      label(str, x + CELL / 2, y + CELL / 2 + size * 0.36, size, '#ffffff', 'center');
    } else {
      var glyph = SPEC[cell.type].glyph;
      label(glyph, x + CELL / 2, y + CELL / 2 + 5, 15, '#05060c', 'center');
      label(glyph, x + CELL / 2 - 1, y + CELL / 2 + 4, 15, '#ffffff', 'center');
      label(fmtHp(cell.hp), x + CELL - 4, y + CELL - 4, 8, '#0a0b12', 'right');
    }

    if (stamp - cell.hitAt < 70) {
      ctx.globalAlpha = 0.55;
      px(x + 1, y + 1, CELL - 2, CELL - 2, '#ffffff');
      ctx.globalAlpha = 1;
    }
  }

  function drawBalls() {
    for (var i = 0; i < balls.length; i++) {
      var b = balls[i];
      for (var k = 0; k < b.trail.length; k++) {
        var tp = b.trail[k];
        ctx.globalAlpha = 0.3 + 0.6 * (k / b.trail.length);
        var tc = tp.t ? '#5ad7ff' : '#b7a3ff';
        if (k === b.trail.length - 1) tc = '#ffe066';
        px(tp.x - 1.5, tp.y - 1.5, 3, 3, tc);
      }
      ctx.globalAlpha = 1;
      var s = b.r;
      px(b.x - s - 1.4, b.y - s - 1.4, s * 2 + 2.8, s * 2 + 2.8, '#05060c');
      px(b.x - s, b.y - s, s * 2, s * 2, b.temp ? '#bfeaff' : PAL.ball);
      px(b.x - s, b.y - s, s * 2, Math.max(1, s * 0.6), b.temp ? '#ffffff' : '#ffffff');
      if (b.pierce > 0) {
        px(b.x + s, b.y - s, 2, 2, '#a68cff');
        px(b.x - s - 2, b.y + s - 2, 2, 2, '#a68cff');
      }
    }
  }

  function drawBarrel(cx, cy, ang, color) {
    var dx = Math.sin(ang);
    var dy = -Math.cos(ang);
    for (var i = 1; i <= 9; i++) {
      var t = i * 2.6;
      px(cx + dx * t - 3, cy + dy * t - 3, 6, 6, i > 7 ? shade(color, 0.38) : color);
    }
  }

  function drawPlate(stamp) {
    var py = platY();
    var rg = platRange();
    var w = rg.x1 - rg.x0;
    px(rg.x0 - 1, py - 1, w + 2, 5, '#05060c');
    px(rg.x0, py, w, 3, PAL.plate);
    px(rg.x0, py, w, 1, shade(PAL.plate, 0.45));
    px(rg.x0 - 2, py - 2, 4, 7, '#0c1a16');
    px(rg.x1 - 2, py - 2, 4, 7, '#0c1a16');
    var lit = now() < launcherLitAt;
    if (lit) px(rg.x0, py, w, 1, '#ffffff');
  }

  function catDisc(ccx, ccy, r, color) {
    var dy, dx;
    for (dy = -r; dy <= r; dy++) {
      dx = Math.round(Math.sqrt(r * r - dy * dy));
      px(ccx - dx, ccy + dy, dx * 2 + 1, 1, color);
    }
  }

  function drawCat(stamp) {
    var t = stamp || now();
    var feetY = BAND_TOP + CAT_FLOOR;
    var since = t - catCatchAt;
    var hop = 0;
    if (since >= 0 && since < 240) hop = Math.sin((since / 240) * Math.PI) * 5;
    else if (since >= 240 && since < 520) hop = Math.sin(((since - 240) / 280) * Math.PI) * 2;
    var cx = Math.round(catX);
    var fy = Math.round(feetY - hop);
    var lit = t < catLitUntil;
    var happy = t < catHappyUntil;
    var sad = t < catSadUntil;
    var blink = t % 3200 < 110;
    var dir = catFacing;
    var swish = Math.round(Math.sin(t / 240) * 2);

    // 影子
    ctx.globalAlpha = 0.45;
    px(cx - 9, feetY - 1, 19, 2, '#05050a');
    ctx.globalAlpha = 1;

    // 小像素格拼出的圆头圆脑猫：头与身子是逐行算半宽的像素圆，耳朵 / 四肢 / 尾巴用小像素块
    var tailDir = -dir;
    var seg, tx, ty;

    // 尾巴：身后一串 2×2 像素，越往外越亮，整条按 sin 摆动
    for (seg = 0; seg < 7; seg++) {
      tx = cx + tailDir * (4 + Math.round(seg * 1.15));
      ty = fy - 8 - Math.round(seg * 1.0) + Math.round(Math.sin(t / 300 + seg * 0.62) * 1.6);
      px(tx, ty, 2, 2, seg >= 4 ? CAT_RIM : CAT_INNER);
    }

    // 四肢：两条后腿长、两条前腿短，脚掌用亮色做「白袜子」，中间留 1 px 缝才看得出是四条腿
    var legs = [[cx - 5, 5], [cx - 2, 4], [cx + 1, 4], [cx + 4, 5]];
    var li, lx0, lh;
    for (li = 0; li < legs.length; li++) {
      lx0 = legs[li][0];
      lh = legs[li][1];
      px(lx0, fy - lh, 2, lh, CAT_BODY);
      px(lx0, fy - 2, 2, 2, CAT_RIM);
    }

    // 身子（r=4，外圈 r=5 当轮廓）
    catDisc(cx, fy - 10, 5, CAT_RIM);
    catDisc(cx, fy - 10, 4, CAT_BODY);

    // 按爪：玩家一发射，前爪朝炮口方向拍出去
    var ps = t - catPawAt;
    if (ps >= 0 && ps < 260) {
      var pk = Math.sin((ps / 260) * Math.PI);
      var baseX = cx + dir * 3;
      var baseY = fy - 13;
      var si, sx2, sy2;
      for (si = 0; si < 3; si++) {
        sx2 = baseX + dir * Math.round(si * 3 * pk);
        sy2 = baseY - Math.round(si * 1.2 * pk);
        px(sx2, sy2, 3, 3, CAT_RIM);
        px(sx2 + 1, sy2 + 1, 1, 1, CAT_BODY);
      }
      sx2 = baseX + dir * Math.round(9 * pk);
      sy2 = baseY - Math.round(3.6 * pk);
      px(sx2, sy2 - 1, 4, 4, CAT_RIM);
      px(sx2 + 1, sy2, 2, 2, CAT_BODY);
      px(sx2 + (dir > 0 ? 3 : 0), sy2 - 1, 1, 1, CAT_PINK);
    }

    // 头（r=6，外圈 r=7）—— 头比身子大一圈才是圆头圆脑
    catDisc(cx, fy - 21, 7, CAT_RIM);
    catDisc(cx, fy - 21, 6, CAT_BODY);

    // 耳朵：像素三角，先轮廓后填充，最后点一点粉内耳
    px(cx - 6, fy - 31, 2, 1, CAT_RIM);
    px(cx - 7, fy - 30, 3, 1, CAT_RIM);
    px(cx - 8, fy - 29, 4, 1, CAT_RIM);
    px(cx - 8, fy - 28, 5, 1, CAT_RIM);
    px(cx - 6, fy - 30, 2, 1, CAT_BODY);
    px(cx - 7, fy - 29, 3, 1, CAT_BODY);
    px(cx - 7, fy - 28, 4, 1, CAT_BODY);
    px(cx + 4, fy - 31, 2, 1, CAT_RIM);
    px(cx + 4, fy - 30, 3, 1, CAT_RIM);
    px(cx + 4, fy - 29, 4, 1, CAT_RIM);
    px(cx + 3, fy - 28, 5, 1, CAT_RIM);
    px(cx + 4, fy - 30, 2, 1, CAT_BODY);
    px(cx + 4, fy - 29, 3, 1, CAT_BODY);
    px(cx + 3, fy - 28, 4, 1, CAT_BODY);
    px(cx - 6, fy - 28, 1, 2, CAT_PINK);
    px(cx + 5, fy - 28, 1, 2, CAT_PINK);

    // 项圈 + 铃铛
    px(cx - 4, fy - 15, 9, 2, PAL.heavy);
    px(cx - 4, fy - 15, 9, 1, '#ffd88a');
    px(cx - 1, fy - 13, 2, 2, PAL.amber);
    px(cx - 1, fy - 13, 1, 1, '#fff4c2');

    // 眼睛
    var eyeY = fy - 23;
    var eye = lit ? PAL.amber : '#f4f7ff';
    if (happy) {
      px(cx - 5, eyeY + 2, 3, 1, eye);
      px(cx - 5, eyeY + 1, 1, 1, eye);
      px(cx - 3, eyeY + 1, 1, 1, eye);
      px(cx + 2, eyeY + 2, 3, 1, eye);
      px(cx + 2, eyeY + 1, 1, 1, eye);
      px(cx + 4, eyeY + 1, 1, 1, eye);
    } else if (sad) {
      px(cx - 5, eyeY, 3, 1, eye);
      px(cx - 4, eyeY + 1, 1, 1, eye);
      px(cx + 2, eyeY, 3, 1, eye);
      px(cx + 3, eyeY + 1, 1, 1, eye);
    } else if (blink) {
      px(cx - 5, eyeY + 2, 3, 1, CAT_RIM);
      px(cx + 2, eyeY + 2, 3, 1, CAT_RIM);
    } else {
      px(cx - 5, eyeY, 3, 3, eye);
      px(cx + 2, eyeY, 3, 3, eye);
      // 瞳孔跟着瞄准方向瞟
      var look = aim > 0.12 ? 1 : aim < -0.12 ? -1 : 0;
      px(cx - 4 + look, eyeY + 1, 1, 1, '#101018');
      px(cx + 3 + look, eyeY + 1, 1, 1, '#101018');
    }
    // 鼻子与胡须
    px(cx - 1, fy - 19, 2, 1, CAT_PINK);
    px(cx - 9, fy - 19, 3, 1, '#4a4a72');
    px(cx + 7, fy - 19, 3, 1, '#4a4a72');
    // 开火瞬间嘴边一点火光
    if (lit) px(cx - 2, fy - 18, 4, 1, PAL.amber);
  }

  function drawLauncher(stamp) {
    var lx = launcherX();
    var from = launchPoint();
    var lit = stamp < launcherLitAt;
    var main = lit ? PAL.launcherLit : PAL.launcher;
    var i;

    if (launcher === 'fan') {
      drawBarrel(lx, from.y, aim - FAN_ANGLE, main);
      drawBarrel(lx, from.y, aim + FAN_ANGLE, shade(PAL.launcher, -0.2));
    } else if (launcher === 'clone' || launcher === 'mirror') {
      var gx = ghostX();
      var gAim = launcher === 'mirror' ? -aim : aim;
      drawBarrel(gx, from.y, gAim, PAL.ghost);
      // 副炮：和主炮一样的炮身 + 小底座，只是配色压暗，读起来像第二门炮
      px(gx - 9, from.y - 2, 18, 12, '#05060c');
      px(gx - 8, from.y - 1, 16, 10, shade(PAL.ghost, 0.1));
      px(gx - 8, from.y - 1, 16, 2, shade(PAL.ghost, 0.45));
      px(gx - 8, from.y + 7, 16, 2, shade(PAL.ghost, -0.5));
      px(gx - 11, from.y + 12, 22, 7, '#05060c');
      px(gx - 10, from.y + 13, 20, 5, '#12141f');
      px(gx - 10, from.y + 13, 20, 1, '#222741');
      drawBarrel(lx, from.y, aim, main);
    } else if (launcher === 'heavy') {
      var hdx = Math.sin(aim);
      var hdy = -Math.cos(aim);
      for (i = 1; i <= 9; i++) {
        var ht = i * 3.0;
        px(lx + hdx * ht - 4.5, from.y + hdy * ht - 4.5, 9, 9, i > 6 ? shade(PAL.heavy, 0.3) : PAL.heavy);
      }
    } else {
      drawBarrel(lx, from.y, aim, main);
    }

    // 炮塔（发射器本体，整个在虚线下方的压舱带里）
    px(lx - 11, from.y - 2, 22, 12, '#05060c');
    px(lx - 10, from.y - 1, 20, 10, main);
    px(lx - 10, from.y - 1, 20, 2, shade(PAL.launcher, 0.5));
    px(lx - 10, from.y + 7, 20, 2, shade(PAL.launcher, -0.45));

    if (launcher === 'bumper') drawPlate(stamp);

    // 底座
    px(lx - 15, from.y + 12, 30, 7, '#05060c');
    px(lx - 14, from.y + 13, 28, 5, '#171b2c');
    px(lx - 14, from.y + 13, 28, 1, '#2b3152');

    // 操控台：发射器左边一块带圆钮和两粒指示灯的小面板，纯装饰 —— 按了什么都不会发生
    var cx0 = lx - 29;
    var cy0 = from.y + 14;
    px(cx0 - 1, cy0 - 1, 17, 11, '#05060c');
    px(cx0, cy0, 15, 9, '#141828');
    px(cx0, cy0, 15, 1, '#262d4a');
    var knobOn = stamp % 1400 < 700;
    px(cx0 + 2, cy0 + 2, 5, 5, '#05060c');
    px(cx0 + 3, cy0 + 3, 3, 3, knobOn ? PAL.amber : '#3a4066');
    px(cx0 + 4, cy0 + 4, 1, 1, knobOn ? '#fff4c2' : '#4a5480');
    px(cx0 + 9, cy0 + 3, 2, 1, lit ? PAL.amber : '#2b3152');
    px(cx0 + 9, cy0 + 6, 2, 1, '#2b3152');
    px(cx0 + 12, cy0 + 3, 1, 4, '#0a0c14');

    // 顶部球堆计数
    px(2, BAND_TOP + 8, 5, 5, '#ffffff');
    label('\u00d7' + ownedBalls, 9, BAND_TOP + 13, 10, PAL.text, 'left');

    // 护盾层数（有才画）
    if (shields > 0) {
      var sx0 = PAD + BOARD_W - 2;
      label('\u2665\u00d7' + shields, sx0, BAND_TOP + 13, 9, '#ff8fb1', 'right');
    }
  }

  function drawBandScore() {
    label(t('scoreLabel'), PAD + 2, BAND_TOP + 47, 7, PAL.dim, 'left');
    label(fmtNum(score), PAD + BOARD_W, BAND_TOP + 47, 11, PAL.text, 'right');
  }

  function drawParticles() {
    for (var i = 0; i < particles.length; i++) {
      var p = particles[i];
      ctx.globalAlpha = clamp(p.life / 300, 0, 1);
      px(p.x, p.y, 2, 2, p.color);
    }
    ctx.globalAlpha = 1;
  }

  function rayFirstHit(from, dirX, dirY, limit) {
    var step = 2;
    var traveled = 0;
    // 护栏：limit 可能是 Infinity / 1e9（近乎垂直的弹道），必须封顶，否则这里会空转上亿次
    if (!(limit > 0) || limit > 6000) limit = 6000;
    while (traveled < limit) {
      traveled += step;
      var x = from.x + dirX * traveled;
      var y = from.y + dirY * traveled;
      var hit = hitAt(x, y);
      if (hit) return traveled;
      if (y < 0 || x < PAD || x > PAD + BOARD_W) return null;
    }
    return null;
  }

  function aimPath() {
    var from = launchPoint();
    var x = from.x;
    var y = from.y;
    var dx = Math.sin(aim);
    var dy = -Math.cos(aim);
    var pts = [[x, y]];
    var left = PAD + 1;
    var right = PAD + BOARD_W - 1;
    var top = 1;
    for (var bounceIdx = 0; bounceIdx < 6; bounceIdx++) {
      var tWall = 1e9;
      if (dx > 0.0001) tWall = Math.min(tWall, (right - x) / dx);
      if (dx < -0.0001) tWall = Math.min(tWall, (left - x) / dx);
      if (dy < -0.0001) tWall = Math.min(tWall, (top - y) / dy);
      if (tWall <= 0) tWall = 0.5;
      if (!(tWall < 6000)) tWall = 6000;
      var hitT = rayFirstHit({ x: x, y: y }, dx, dy, tWall);
      if (hitT !== null) {
        pts.push([x + dx * hitT, y + dy * hitT]);
        return pts;
      }
      x += dx * tWall;
      y += dy * tWall;
      pts.push([x, y]);
      if ((x <= left + 1 || x >= right - 1) && Math.abs(dx) > 0.0001) dx = -dx;
      if (y <= top + 1 && dy < 0) dy = -dy;
      // 已经打到顶壁开始往下走了：方块都在上方，预览到此为止（否则垂直弹道会算出无穷大的 tWall）
      if (dy >= -0.0001) break;
      if (y >= BAND_TOP) break;
    }
    return pts;
  }

  function drawAimGuide() {
    var pts = aimPath();
    ctx.globalAlpha = 0.75;
    for (var i = 0; i < pts.length - 1; i++) {
      var a = pts[i];
      var b = pts[i + 1];
      var dist = Math.sqrt((b[0] - a[0]) * (b[0] - a[0]) + (b[1] - a[1]) * (b[1] - a[1]));
      var segs = Math.max(1, Math.floor(dist / 7));
      for (var s = 0; s < segs; s += 2) {
        var k = s / segs;
        px(a[0] + (b[0] - a[0]) * k - 0.5, a[1] + (b[1] - a[1]) * k - 0.5, 2, 2, '#cfc6ff');
      }
    }
    var last = pts[pts.length - 1];
    px(last[0] - 2, last[1] - 2, 4, 4, '#ffd84d');
    ctx.globalAlpha = 1;
  }

  function draw() {
    if (!ctx) return;
    var stamp = now();
    ctx.save();
    if (shake > stamp) {
      var k = (shake - stamp) / 200;
      ctx.translate(Math.round((Math.random() - 0.5) * 3 * k), Math.round((Math.random() - 0.5) * 3 * k));
    }
    drawGrid();
    drawDangerLine();
    drawBlocks(stamp);
    if (scene === 'aim') drawAimGuide();
    drawBalls();
    drawParticles();
    drawLauncher(stamp);
    drawCat(stamp);
    drawBandScore();
    ctx.restore();
  }

  /* ------------------------------------------------------------------ *
   * 13. HUD / 装备条 / 提示 / 遮罩 / 面板
   * ------------------------------------------------------------------ */
  function updateHud() {
    setText('hud-level', String(descends));
    setText('hud-balls', String(ownedBalls));
    setText('hud-power', '\u00d7' + damage);
    setText('hud-best', fmtNum(Math.max(highScore, score)));
    setText('hud-gap', String(gapToLauncher()));
    if (elGapCell) {
      if (gapToLauncher() <= 3) elGapCell.classList.add('is-danger');
      else elGapCell.classList.remove('is-danger');
    }
    if (elLiftBtn) {
      elLiftBtn.textContent = t('liftBtn', { n: liftStock, max: LIFT_MAX });
      var usable = liftStock > 0 && scene === 'aim' && !paused;
      elLiftBtn.disabled = !usable;
    }
    renderGear();
  }

  function renderGear() {
    if (elGearName) elGearName.textContent = turretName(launcher);
    if (!elGearPerks) return;
    var html = '';
    html += '<span class="perk-chip perk-lv">Lv.' + plv + ' ' + xp + '/' + xpNext + '</span>';
    if (shields > 0) {
      html += '<span class="perk-chip">' + t('shieldChip', { n: shields }) + '</span>';
    }
    if (liftStock > 0) {
      html += '<span class="perk-chip perk-lift">' + t('liftChip', { n: liftStock }) + '</span>';
    }
    for (var i = 0; i < PERK_IDS.length; i++) {
      var id = PERK_IDS[i];
      if (perks[id] > 0) {
        html += '<span class="perk-chip perk-' + id + '">' + perkName(id) + ' \u00d7' + perks[id] + '</span>';
      }
    }
    elGearPerks.innerHTML = html;
  }

  function showToast(str) {
    if (!elToast) return;
    elToast.textContent = str;
    elToast.classList.add('is-show');
    toastUntil = now() + 1400;
  }

  function hideToastIfDue() {
    if (toastUntil && now() > toastUntil) {
      toastUntil = 0;
      if (elToast) elToast.classList.remove('is-show');
    }
  }

  function showOverlay(kind) {
    overlayMode = kind;
    if (!elOverlay) return;
    elOverlay.classList.remove('hidden');
    if (kind === 'over') {
      if (elOverlayTitle) elOverlayTitle.textContent = t('overlayOver');
      if (elOverlaySub) {
        elOverlaySub.textContent = t('overlayOverSub', {
          score: fmtNum(score),
          best: fmtNum(highScore)
        });
      }
      if (elOverlayBtn) elOverlayBtn.textContent = t('againBtn');
    } else {
      if (elOverlayTitle) elOverlayTitle.textContent = t('overlayStart');
      if (elOverlaySub) elOverlaySub.textContent = t('overlayStartSub');
      if (elOverlayBtn) elOverlayBtn.textContent = t('startBtn');
    }
  }

  function hideOverlay() {
    if (elOverlay) elOverlay.classList.add('hidden');
    overlayMode = '';
  }

  function applyI18n() {
    var nodes = document.querySelectorAll('[data-i18n]');
    for (var i = 0; i < nodes.length; i++) {
      var key = nodes[i].getAttribute('data-i18n');
      nodes[i].textContent = t(key);
    }
    if (overlayMode) showOverlay(overlayMode);
    renderSheet();
    updateHud();
  }

  function unlockText(tu) {
    return t('unlockScore', { score: fmtNum(tu.score) });
  }

  function turretHtml() {
    var pack = TURRET_TEXT[lang] || TURRET_TEXT.zh;
    var out = '';
    for (var i = 0; i < TURRETS.length; i++) {
      var tu = TURRETS[i];
      var on = isUnlocked(tu.id);
      var cls = 'turret-item' + (on ? '' : ' is-locked') + (tu.id === launcher ? ' is-active' : '');
      var tag = tu.id === launcher ? t('turretOn') : on ? t('turretPick') : t('turretLocked');
      var desc = pack[tu.id] ? pack[tu.id].desc : '';
      if (!on) desc += '<br>' + unlockText(tu);
      out +=
        '<div class="' + cls + '" data-turret="' + tu.id + '">' +
        '<div class="turret-head"><strong>' + turretName(tu.id) + '</strong>' +
        '<span class="turret-tag">' + tag + '</span></div>' +
        '<p class="turret-desc">' + desc + '</p></div>';
    }
    return out;
  }

  function renderSheet() {
    if (!elSheetBody) return;
    if (elSheetTitle) elSheetTitle.textContent = t(sheetMode === 'launcher' ? 'sheetTurret' : 'sheetHelp');
    if (sheetMode === 'launcher') {
      elSheetBody.innerHTML = turretHtml();
      return;
    }
    var pack = I18N[lang] || I18N.zh;
    var lines = pack.help || [];
    var html = '';
    for (var i = 0; i < lines.length; i++) {
      html += '<p>' + lines[i] + '</p>';
    }
    html += '<p class="note">' + pack.note + '</p>';
    elSheetBody.innerHTML = html;
  }

  function openSheet(mode) {
    sheetMode = mode;
    renderSheet();
    if (elSheet) elSheet.classList.remove('hidden');
  }

  function setLang(locale) {
    lang = String(locale || '').toLowerCase().indexOf('zh') === 0 ? 'zh' : 'en';
    applyI18n();
  }

  /* ------------------------------------------------------------------ *
   * 14. 宿主桥接：locale / 本地存储 / Skill Dock
   * ------------------------------------------------------------------ */
  function api() {
    return window.KuroSkill || null;
  }

  function readLocale() {
    var k = api();
    if (!k || typeof k.ready !== 'function') return;
    try {
      var res = k.ready();
      if (res && typeof res.then === 'function') {
        res.then(function (info) {
          if (info && typeof info.locale === 'string') setLang(info.locale);
        }).catch(noop);
      }
    } catch (e) {}
  }

  function readSave(done) {
    var k = api();
    var settled = false;
    function finish(save) {
      if (settled) return;
      settled = true;
      if (save && typeof save === 'object') {
        if (typeof save.highScore === 'number' && isFinite(save.highScore)) {
          highScore = Math.max(0, Math.round(save.highScore));
        }
        if (typeof save.bestLevel === 'number' && isFinite(save.bestLevel)) {
          // 1.3.0 起没有关卡概念，旧的 bestLevel 读进来直接丢弃
        }
        if (typeof save.soundOn === 'boolean') soundOn = save.soundOn;
        if (typeof save.plays === 'number' && isFinite(save.plays)) {
          plays = Math.max(0, Math.round(save.plays));
        }
        if (typeof save.kills === 'number' && isFinite(save.kills)) {
          kills = Math.max(0, Math.round(save.kills));
        }
        if (Object.prototype.toString.call(save.unlocked) === '[object Array]') {
          var list = ['classic'];
          for (var i = 0; i < save.unlocked.length; i++) {
            var id = save.unlocked[i];
            if (typeof id === 'string' && id !== 'classic' && list.indexOf(id) < 0) {
              for (var j = 0; j < TURRETS.length; j++) {
                if (TURRETS[j].id === id) list.push(id);
              }
            }
          }
          unlocked = list;
        }
        if (typeof save.launcher === 'string' && isUnlocked(save.launcher)) {
          launcher = save.launcher;
        }
      }
      done();
    }
    if (!k || !k.storage || typeof k.storage.get !== 'function') {
      finish(null);
      return;
    }
    try {
      var res = k.storage.get(SAVE_KEY);
      if (res && typeof res.then === 'function') {
        res.then(finish).catch(function () {
          finish(null);
        });
      } else {
        finish(res);
      }
    } catch (e) {
      finish(null);
    }
    setTimeout(function () {
      finish(null);
    }, 1200);
  }

  function persist() {
    var k = api();
    if (!k || !k.storage || typeof k.storage.set !== 'function') return;
    try {
      var res = k.storage.set(SAVE_KEY, {
        highScore: highScore,
        soundOn: soundOn,
        plays: plays,
        kills: kills,
        unlocked: unlocked,
        launcher: launcher,
        updatedAt: now()
      });
      if (res && typeof res.catch === 'function') res.catch(noop);
    } catch (e) {}
  }

  function dockPayload() {
    var gap = gapToLauncher();
    var accent = 'lime';
    if (gap <= 3 || scene === 'over') accent = 'amber';
    else if (score > highScore) accent = 'violet';
    return {
      value: String(descends),
      unit: t('dockUnit'),
      badge: '\u25cf\u00d7' + ownedBalls,
      tooltip: t('dockTip', {
        best: fmtNum(Math.max(highScore, score)),
        gap: gap,
        power: damage,
        turret: turretName(launcher)
      }),
      accent: accent
    };
  }

  var dockSig = '';
  var dockTimer = null;

  function syncDock(force) {
    var k = api();
    if (!k || !k.dock || typeof k.dock.set !== 'function') return;
    var payload = dockPayload();
    var sig = payload.value + '|' + payload.unit + '|' + payload.badge + '|' + payload.accent + '|' + payload.tooltip;
    if (!force && sig === dockSig) return;
    if (dockTimer) return;
    dockTimer = setTimeout(function () {
      dockTimer = null;
      dockSig = sig;
      try {
        var res = k.dock.set(payload);
        if (res && typeof res.catch === 'function') res.catch(noop);
      } catch (e) {}
    }, 60);
  }

  /* ------------------------------------------------------------------ *
   * 15. 输入
   * ------------------------------------------------------------------ */
  function canvasPos(ev) {
    var rect = canvas.getBoundingClientRect();
    var sx = rect.width ? CANVAS_W / rect.width : 1;
    var sy = rect.height ? CANVAS_H / rect.height : 1;
    return { x: (ev.clientX - rect.left) * sx, y: (ev.clientY - rect.top) * sy };
  }

  function bindEvents() {
    if (canvas) {
      canvas.addEventListener('pointermove', function (ev) {
        if (scene !== 'aim') return;
        var p = canvasPos(ev);
        aim = aimFromPoint(p.x, p.y);
        ev.preventDefault();
      });
      canvas.addEventListener('pointerdown', function (ev) {
        if (scene !== 'aim') return;
        var p = canvasPos(ev);
        aim = aimFromPoint(p.x, p.y);
        ev.preventDefault();
        fire();
      });
      canvas.addEventListener('contextmenu', function (ev) {
        ev.preventDefault();
      });
    }

    var fireBtn = $('btn-fire');
    if (fireBtn) {
      fireBtn.addEventListener('click', function () {
        fire();
      });
    }

    var restartBtn = $('btn-restart');
    if (restartBtn) {
      restartBtn.addEventListener('click', function () {
        newGame();
        hideOverlay();
        updateHud();
        syncDock(true);
        persist();
      });
    }

    if (elLiftBtn) {
      elLiftBtn.addEventListener('click', function () {
        useLift();
      });
    }

    if (elCardsBody) {
      elCardsBody.addEventListener('click', function (ev) {
        var node = ev.target;
        while (node && node !== elCardsBody) {
          var id = node.getAttribute && node.getAttribute('data-card');
          if (id) {
            chooseCard(id);
            return;
          }
          node = node.parentNode;
        }
      });
    }

    var soundBtn = $('btn-sound');
    if (soundBtn) {
      soundBtn.classList.toggle('is-off', !soundOn);
      soundBtn.addEventListener('click', function () {
        soundOn = !soundOn;
        soundBtn.classList.toggle('is-off', !soundOn);
        if (soundOn) sfx('catch');
        persist();
      });
    }

    var helpBtn = $('btn-help');
    if (helpBtn && elSheet) {
      helpBtn.addEventListener('click', function () {
        openSheet('help');
      });
    }
    if (elGearBtn && elSheet) {
      elGearBtn.addEventListener('click', function () {
        openSheet('launcher');
      });
    }
    var sheetClose = $('btn-sheet-close');
    if (sheetClose && elSheet) {
      sheetClose.addEventListener('click', function () {
        elSheet.classList.add('hidden');
      });
    }
    if (elSheet) {
      elSheet.addEventListener('click', function (ev) {
        if (ev.target === elSheet) elSheet.classList.add('hidden');
      });
    }
    if (elSheetBody) {
      elSheetBody.addEventListener('click', function (ev) {
        if (sheetMode !== 'launcher') return;
        var node = ev.target;
        while (node && node !== elSheetBody) {
          if (node.getAttribute && node.getAttribute('data-turret')) {
            equipTurret(node.getAttribute('data-turret'));
            renderSheet();
            return;
          }
          node = node.parentNode;
        }
      });
    }

    if (elOverlayBtn) {
      elOverlayBtn.addEventListener('click', function () {
        if (overlayMode === 'over') {
          newGame();
          hideOverlay();
          updateHud();
          syncDock(true);
          persist();
        } else {
          hideOverlay();
        }
      });
    }

    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'ArrowLeft' || ev.key === 'a' || ev.key === 'A') {
        aim = clamp(aim - 0.06, -ANGLE_LIMIT, ANGLE_LIMIT);
        ev.preventDefault();
      } else if (ev.key === 'ArrowRight' || ev.key === 'd' || ev.key === 'D') {
        aim = clamp(aim + 0.06, -ANGLE_LIMIT, ANGLE_LIMIT);
        ev.preventDefault();
      } else if (ev.key === ' ' || ev.key === 'Enter') {
        if (scene === 'aim') {
          fire();
          ev.preventDefault();
        }
      } else if (ev.key === 'r' || ev.key === 'R') {
        newGame();
        hideOverlay();
        updateHud();
        syncDock(true);
      } else if (ev.key === 'm' || ev.key === 'M') {
        soundOn = !soundOn;
        var sb = $('btn-sound');
        if (sb) sb.classList.toggle('is-off', !soundOn);
        persist();
      }
    });
  }

  /* ------------------------------------------------------------------ *
   * 16. 主循环
   * ------------------------------------------------------------------ */
  var lastT = 0;
  var acc = 0;

  function update() {
    updateCat();
    if (paused) return;   // 三选一词条期间暂停全场
    if (scene === 'fly') {
      if (shotQueue.length) {
        var ts = now();
        var guard = 0;
        while (shotQueue.length && shotQueue[0].at <= ts && guard < 8) {
          spawnBall(shotQueue.shift());
          guard++;
        }
      }
      // 清屏即收球：场上没有方块就没有继续弹的意义
      if (blocksLeft() === 0) recallAll();
      // 兜底：只要还在削方块就不收；连续 3.5 秒没打中方块、或一回合超过 45 秒才收球
      var idleMs = now() - (lastHitAt || turnStartAt);
      if (idleMs > TURN_IDLE_MS || now() - turnStartAt > TURN_CAP_MS) recallAll();
      updateBalls();
      if (endTurnTimer > 0 && balls.length === 0 && shotQueue.length === 0) {
        endTurnTimer -= 16;
        if (endTurnTimer <= 0) finishTurn();
      } else if (balls.length === 0 && shotQueue.length === 0 && endTurnTimer <= 0) {
        endTurnTimer = 320;
      }
    }
    updateParticles();
    hideToastIfDue();
  }

  function loop(ts) {
    if (!lastT) lastT = ts;
    var dt = ts - lastT;
    lastT = ts;
    if (dt > 120) dt = 120;
    acc += dt;
    var guard = 0;
    while (acc >= 16 && guard < 8) {
      update();
      acc -= 16;
      guard++;
    }
    draw();
    window.requestAnimationFrame(loop);
  }

  /* ------------------------------------------------------------------ *
   * 17. 截图用示例局面（#demo=battle / #demo=aim / #demo=gear）
   * ------------------------------------------------------------------ */
  function fillRow(row, list) {
    for (var c = 0; c < COLS; c++) {
      var v = list[c];
      if (v === null || typeof v === 'undefined') continue;
      if (typeof v === 'string') grid[row][c] = makeCell(2, v);
      else grid[row][c] = makeCell(v);
    }
  }

  function seedBattle() {
    score = 18420;
    highScore = 26100;
    ownedBalls = 9;
    damage = 3;
    kills = 612;
    descends = 12;
    shields = 1;
    liftStock = 1;
    plv = 4;
    xp = 14;
    xpNext = XP_BASE * plv;
    launcher = 'clone';
    unlocked = ['classic', 'fan', 'clone', 'bumper'];
    perks = { pierce: 2, size: 1, split: 1, crit: 1, greed: 1, splash: 1 };
    launcherCol = 3;
    aim = -0.3;
    grid = emptyGrid();
    fillRow(3, [18, null, 22, 17, null, 26, 19]);
    fillRow(4, [15, 21, null, 34, 18, null, 23]);
    fillRow(5, ['mult', null, 28, 16, 31, null, 'splash']);
    fillRow(6, [19, 24, null, 11, null, 22, 17]);
    fillRow(7, [12, null, 26, null, 15, 20, null]);
    resetCat();
    renderGear();
    updateHud();
    hideOverlay();
    fire();
    for (var f = 0; f < 70; f++) update();
    launcherLitAt = now() + 300;
    catLitUntil = now() + 300;
    catPawAt = now() - 110; // 让截图正好停在按爪抬到最高的一帧
  }

  function seedAim() {
    scene = 'aim';
    score = 9120;
    ownedBalls = 6;
    damage = 2;
    descends = 9;
    shields = 1;
    liftStock = 2;
    plv = 3;
    xp = 6;
    xpNext = XP_BASE * plv;
    launcher = 'bumper';
    unlocked = ['classic', 'fan', 'bumper'];
    perks = { pierce: 1, size: 1, split: 0, crit: 0, greed: 1, splash: 0 };
    launcherCol = 3;
    aim = -0.42;
    grid = emptyGrid();
    fillRow(5, [12, null, 18, 14, null, 20, 11]);
    fillRow(6, [9, 15, null, 22, 13, null, 16]);
    fillRow(7, ['shield', null, 11, null, 19, 'xp', null]);
    resetCat();
    renderGear();
    updateHud();
    hideOverlay();
  }

  function seedGear() {
    score = 18420;
    highScore = 26100;
    ownedBalls = 9;
    damage = 3;
    kills = 612;
    descends = 12;
    shields = 1;
    liftStock = 1;
    plv = 4;
    xp = 14;
    xpNext = XP_BASE * plv;
    launcher = 'clone';
    unlocked = ['classic', 'fan', 'clone', 'bumper'];
    renderGear();
    updateHud();
    hideOverlay();
    openSheet('launcher');
  }

  /* 大数字展示：千进制 K / M / B 的可读性验收 */
  function seedBig() {
    scene = 'aim';
    score = 486300;
    highScore = 512900;
    ownedBalls = 14;
    damage = 12;
    kills = 3120;
    descends = 66;
    shields = 1;
    liftStock = 2;
    plv = 12;
    xp = 74;
    xpNext = XP_BASE * 12;
    launcher = 'mirror';
    unlocked = ['classic', 'fan', 'clone', 'bumper', 'mirror'];
    perks = { pierce: 2, size: 2, split: 2, crit: 3, greed: 3, splash: 4 };
    launcherCol = 3;
    aim = -0.22;
    grid = emptyGrid();
    fillRow(3, [82000, null, 131000, 96000, null, 164000, 108000]);
    fillRow(4, [74000, 118000, null, 152000, 88000, null, 143000]);
    fillRow(5, ['ball', null, 126000, 91000, 158000, null, 'splash']);
    fillRow(6, [1050000, null, 99000, 134000, null, 121000, 87000]);
    fillRow(7, [null, 2340000, 115000, null, 1420000, 103000, null]);
    resetCat();
    renderGear();
    updateHud();
    hideOverlay();
  }

  function nnull() {
    return null;
  }

  /* 三选一词条弹层截图用 */
  function seedCards() {
    scene = 'aim';
    score = 26480;
    highScore = 26100;
    ownedBalls = 7;
    damage = 3;
    kills = 780;
    descends = 16;
    shields = 1;
    liftStock = 2;
    plv = 5;
    xp = 0;
    xpNext = XP_BASE * 5;
    launcher = 'fan';
    unlocked = ['classic', 'fan', 'clone', 'bumper'];
    perks = { pierce: 1, size: 1, split: 2, crit: 2, greed: 1, splash: 2 };
    launcherCol = 3;
    aim = -0.2;
    grid = emptyGrid();
    fillRow(4, [1240, null, 1580, 1120, null, 2060, 1330]);
    fillRow(5, [990, 1450, null, 1720, 1080, null, 1610]);
    fillRow(6, ['mult', null, 1390, 1010, 1880, null, 'xp']);
    resetCat();
    renderGear();
    updateHud();
    hideOverlay();
    cardQueue = 1;
    openCards();
    draw();
  }

  /* ------------------------------------------------------------------ *
   * 18. 启动
   * ------------------------------------------------------------------ */
  function boot() {
    canvas = $('board');
    if (canvas) {
      canvas.width = CANVAS_W;
      canvas.height = CANVAS_H;
      ctx = canvas.getContext('2d');
    }
    if (ctx) ctx.imageSmoothingEnabled = false;
    elOverlay = $('overlay');
    elOverlayTitle = $('overlay-title');
    elOverlaySub = $('overlay-sub');
    elOverlayBtn = $('overlay-btn');
    elToast = $('toast');
    elSheet = $('sheet');
    elSheetBody = $('sheet-body');
    elSheetTitle = $('sheet-title');
    elGapCell = $('hud-gap-cell');
    elGearName = $('gear-name');
    elGearPerks = $('gear-perks');
    elGearBtn = $('gear-launcher');
    elCards = $('cards');
    elCardsBody = $('cards-body');
    elCardsTitle = $('cards-title');
    elCardsLv = $('cards-lv');
    elLiftBtn = $('btn-lift');

    bindEvents();
    readLocale();

    readSave(function () {
      newGame();
      applyI18n();
      updateHud();
      syncDock(true);
      if (DEMO === 'battle') {
        seedBattle();
        draw();
        return;
      }
      if (DEMO === 'aim') {
        seedAim();
        draw();
        return;
      }
      if (DEMO === 'gear') {
        seedGear();
        draw();
        return;
      }
      if (DEMO === 'big') {
        seedBig();
        draw();
        return;
      }
      if (DEMO === 'cards') {
        seedCards();
        return;
      }
      showOverlay('start');
      window.requestAnimationFrame(loop);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();