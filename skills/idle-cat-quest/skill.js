(function () {
  'use strict';

  /* KuroCat · 猫猫同频远征（16-bit 像素版）
   * 玩法：打字手速决定出爪频率，鼠标点击占比决定暴击率，连击与同频槽决定爆发窗口。
   * 隐私：只读取客户端已聚合的「每小时按键 / 点击次数」，不接触任何按键内容；零网络请求。 */

  var SAVE_KEY = 'quest-save-v1';
  var POLL_MS = 600;
  var CW = 214;            // 画布内部分辨率（逻辑像素，2x 上屏）
  var CH = 96;
  var GROUND = 74;
  var CAT_X = 54;
  var FOE_X = 152;
  var BOSS_WINDOW = 3.2;   // 首领蓄力窗口（秒），给玩家留够反应时间

  /* =========================================================
     1. 主题色板（画布内使用，与 CSS 变量同一套配色）
     ========================================================= */

  var PAL = {
    ink: {
      sky: ['#cde3ee', '#e4eff4', '#f6fafb'],
      sun: '#f5dfa0',
      sunDim: '#f8ecc4',
      glowRing: '#f2f4e4',
      cloud: '#ffffff',
      star: '#e6f1f6',
      far: '#c6d8c7',
      farLit: '#aecfa9',
      grass: '#b3d7a3',
      grass2: '#98c88c',
      trunk: '#a8836a',
      trunk2: '#8e6d57',
      blossom: '#efb6c6',
      blossomLit: '#fadde4',
      ground: '#b7dba7',
      groundLit: '#d2ecc2',
      accent: '#e8734a',
      accent2: '#e0a3b5',
      ink: '#2e2a3d',
      dim: '#7d7690',
      hp: '#e35d6a',
      hp2: '#e0a75c',
      violet: '#7f74d8',
      line: '#b9b0cd',
      shadow: 'rgba(74, 78, 92, 0.18)'
    },
    ember: {
      sky: ['#f0d6d6', '#f6e6e2', '#fdf8f4'],
      sun: '#f0d59c',
      sunDim: '#f7e8c4',
      glowRing: '#f8efe0',
      cloud: '#fffbf7',
      star: '#f7e8e5',
      far: '#d2cfc0',
      farLit: '#bcbdaa',
      grass: '#c3dcae',
      grass2: '#a8c996',
      trunk: '#ac8271',
      trunk2: '#8f6b5b',
      blossom: '#e0a2b3',
      blossomLit: '#f3d2da',
      ground: '#c8dfb4',
      groundLit: '#e0f0d2',
      accent: '#d9678a',
      accent2: '#d79bb0',
      ink: '#382b30',
      dim: '#8d767a',
      hp: '#d65a63',
      hp2: '#d8a763',
      violet: '#b06fb0',
      line: '#dcc6c6',
      shadow: 'rgba(96, 74, 76, 0.16)'
    },
    jade: {
      sky: ['#cbe2e2', '#e2f0ee', '#f6fbfa'],
      sun: '#eee0a6',
      sunDim: '#f5eec8',
      glowRing: '#f0f3e6',
      cloud: '#ffffff',
      star: '#dfeeeb',
      far: '#bcd6cb',
      farLit: '#9fc4b8',
      grass: '#a3cdb4',
      grass2: '#8bbb9f',
      trunk: '#9d8270',
      trunk2: '#836a5a',
      blossom: '#cfbede',
      blossomLit: '#e9e0f2',
      ground: '#a8d0b8',
      groundLit: '#c8e6d2',
      accent: '#3f9d8a',
      accent2: '#8fb8c9',
      ink: '#24363a',
      dim: '#6c8481',
      hp: '#d4676a',
      hp2: '#dcae67',
      violet: '#5f8fc4',
      line: '#b9d3c9',
      shadow: 'rgba(50, 82, 76, 0.16)'
    }
  };

  /* =========================================================
     2. 怪物图谱（程序化像素绘制，零图片资源）
     ========================================================= */

  var FOES = [
    { zh: '灰皮鼠妖', en: 'Gray Rat Imp', col: { dark: '#6b6274', body: '#c9cede', light: '#eef1f8', eye: '#ff7f96' }, draw: drawRat },
    { zh: '夜行蝠妖', en: 'Night Bat', col: { dark: '#6a5c86', body: '#b8a8dd', light: '#e2d8ff', eye: '#ffcf6b' }, draw: drawBat },
    { zh: '毒丝蜘蛛', en: 'Venom Spider', col: { dark: '#4f6b52', body: '#a8d49a', light: '#d6f0c9', eye: '#ff8f6b' }, draw: drawSpider },
    { zh: '青鳞小蛇', en: 'Jade Snake', col: { dark: '#3f7a68', body: '#8ee0be', light: '#c8f7e2', eye: '#ffcf6b' }, draw: drawSnake },
    { zh: '獠牙野猪', en: 'Tusk Boar', col: { dark: '#7a5a52', body: '#e0b39c', light: '#f7dccb', eye: '#ffcf6b' }, draw: drawBoar },
    { zh: '游荡冤魂', en: 'Lost Wraith', col: { dark: '#5f6b96', body: '#c6d3f2', light: '#eaf0ff', eye: '#6a5c9c' }, draw: drawGhost }
  ];

  var BOSSES = [
    { zh: '赤鬼大将', en: 'Red Oni General', col: { dark: '#8a4a46', body: '#ff9a8f', light: '#ffd0c6', eye: '#fff2a8' }, draw: drawOni },
    { zh: '守塔蛟龙', en: 'Tower Drake', col: { dark: '#3f7a96', body: '#93d0ea', light: '#d3f0fb', eye: '#fff2a8' }, draw: drawDrake },
    { zh: '白骨妖王', en: 'Bone King', col: { dark: '#6a6a7c', body: '#f0f2f8', light: '#ffffff', eye: '#b9a7ff' }, draw: drawSkullKing }
  ];

  /* =========================================================
     3. 词条池：每五层三选一，构成真正的构筑
     ========================================================= */

  var PERKS = [
    { id: 'claw', mark: 'X', zh: '锋利爪尖', en: 'Sharpened Claw', dzh: '每击伤害 +15%（可叠加）', den: '+15% damage per hit (stacks)' },
    { id: 'swift', mark: '>', zh: '快手', en: 'Quick Paws', dzh: '出爪频率 +12%（可叠加）', den: '+12% attack rate (stacks)' },
    { id: 'greed', mark: '$', zh: '贪吃', en: 'Greedy', dzh: '掉落金币 +30%（可叠加）', den: '+30% gold (stacks)' },
    { id: 'steady', mark: 'Z', zh: '养精蓄锐', en: 'Power Nap', dzh: '憋劲攒得更快、打得更狠', den: 'Naps charge faster and hit harder' },
    { id: 'combo', mark: '#', zh: '连击大师', en: 'Combo Master', dzh: '连击加成上限 +20 层', den: '+20 combo cap' },
    { id: 'lucky', mark: '*', zh: '幸运', en: 'Lucky', dzh: '暴击率 +8%（可叠加）', den: '+8% crit chance (stacks)' },
    { id: 'fish', mark: '~', zh: '鱼干雨', en: 'Fish Rain', dzh: '每层额外 +3 金币（可叠加）', den: '+3 gold per floor (stacks)' },
    { id: 'iron', mark: '[]', zh: '铁胃', en: 'Iron Gut', dzh: '首领不再靠回血拖时间', den: 'Bosses can no longer regen' },
    { id: 'sync', mark: '@', zh: '同频加速', en: 'Sync Boost', dzh: '同频槽积累 +40%（可叠加）', den: '+40% sync gain (stacks)' },
    { id: 'shriek', mark: '!', zh: '尖啸', en: 'Shriek', dzh: '暴击伤害 2.0× → 2.6×（可叠加）', den: 'Crit damage 2.0x to 2.6x (stacks)' }
  ];

  var GEAR_SLOTS = [
    { id: 'collar', zh: '项圈', en: 'Collar' },
    { id: 'bell', zh: '铃铛', en: 'Bell' },
    { id: 'cloak', zh: '披风', en: 'Cloak' }
  ];

  var RARITY = [
    { zh: '普通', en: 'COMMON', c: '#8d86a3', mul: 1, w: 0.7 },
    { zh: '稀有', en: 'RARE', c: '#4f8fd6', mul: 1.9, w: 0.24 },
    { zh: '传说', en: 'LEGEND', c: '#d9a23a', mul: 3.2, w: 0.06 }
  ];

  var AFFIXES = [
    { id: 'dmg', zh: '伤害', en: 'DMG' },
    { id: 'gold', zh: '金币', en: 'GOLD' },
    { id: 'crit', zh: '暴击', en: 'CRIT' },
    { id: 'speed', zh: '出爪', en: 'SPD' },
    { id: 'nap', zh: '憋劲', en: 'NAP' }
  ];

  var SOUL_RATE = 0.04;

  var REALMS = [
    { min: 1, zh: '喵修', en: 'Novice' },
    { min: 5, zh: '灵喵', en: 'Spirit' },
    { min: 10, zh: '猫将', en: 'Captain' },
    { min: 20, zh: '猫帅', en: 'Marshal' },
    { min: 35, zh: '猫尊', en: 'Lord' },
    { min: 50, zh: '猫仙', en: 'Immortal' }
  ];

  var UPGRADES = [
    { key: 'claw', icon: 'ATK', zh: '爪力特训', en: 'Claw Drill', dzh: '每级每击 +4', den: '+4 dmg / lv', base: 40, step: 25 },
    { key: 'speed', icon: 'SPD', zh: '身法步频', en: 'Footwork', dzh: '同样手速下出爪更快', den: 'Faster for same typing', base: 55, step: 30 },
    { key: 'coin', icon: 'GOLD', zh: '鱼干收成', en: 'Dried Fish', dzh: '每级掉落 +20%', den: '+20% gold / lv', base: 80, step: 45 }
  ];

  var TXT = {
    zh: {
      levelUp: '境界提升 {realm} · Lv.{lv}',
      perkGet: '获得词条：{name}',
      copied: '战绩图已复制，去聊天窗粘贴就能分享',
      saved: '已保存：{p}',
      exportNone: '当前环境不支持导出，请更新客户端到 5.2.3 以上',
      quotes: [
        '猫猫蹲在键盘边上，你敲一下，它就扑一下。',
        '你打字越快，它的爪子越忙，尾巴甩得越欢。',
        '连击不断，猫的爪子会发烫。',
        '每五层，猫能学到一招新的。',
        '你停下来喝口水，它就趴在键帽上打盹。',
        '同频槽满了记得按爆发，猫憋不住的。',
        '这一层的妖怪，是被你的回车键打死的。'
      ],
      cardTitle: '同频战绩',
      cardFloor: '当前层数',
      cardKeys: '今日按键',
      cardPeak: '峰值手速',
      cardKills: '累计击杀',
      cardCrit: '暴击率',
      cardFoot: 'KUROCAT · 100% LOCAL & OFFLINE',
      cardQuote: '你敲了 {k} 下，猫猫替你打到第 {n} 层。'
    },
    en: {
      levelUp: 'REALM UP {realm} · Lv.{lv}',
      perkGet: 'PERK: {name}',
      copied: 'Card copied — paste it anywhere',
      saved: 'Saved: {p}',
      exportNone: 'Export unavailable. Update the client to 5.2.3+',
      quotes: [
        'The cat sits by the keyboard: you tap, it pounces.',
        'The faster you type, the busier those paws.',
        'Keep the combo alive and the claws glow.',
        'Every five floors the cat learns something new.',
        'You pause for water; it naps on the keycaps.',
        'Sync full? Hit BURST. The cat cannot hold it.',
        'That monster died to your Enter key.'
      ],
      cardTitle: 'SYNC RECORD',
      cardFloor: 'CURRENT FLOOR',
      cardKeys: 'KEYS TODAY',
      cardPeak: 'PEAK KPM',
      cardKills: 'TOTAL KILLS',
      cardCrit: 'CRIT RATE',
      cardFoot: 'KUROCAT · 100% LOCAL & OFFLINE',
      cardQuote: 'You typed {k} times; your cat reached floor {n}.'
    }
  };

  /* =========================================================
     4. 运行时状态
     ========================================================= */

  var state = {
    lang: 'zh',
    theme: 'ink',
    catName: '',
    petBreed: '',
    phaseOverride: '',
    catFallback: true,
    catUrl: '',
    save: null,
    foe: null,
    isBoss: false,
    hpMax: 1,
    hp: 1,
    rate: 0,
    peakKpm: 0,
    keys: 0,
    clicks: 0,
    today: '',
    lastTotal: null,
    lastSampleAt: 0,
    lastActivityAt: 0,
    lastTick: 0,
    attackAcc: 0,
    combo: 0,
    comboTimer: 0,
    sync: 0,
    burst: 0,
    burstMul: 1.2,
    nap: 0,
    bossTimer: 0,
    bossCharge: 0,
    bossCharging: false,
    paused: false,
    shake: 0,
    foeFlash: 0,
    foeKnock: 0,
    foeDeath: null,
    atkAnim: 0,
    sadTimer: 0,
    hourly: [],
    hourBars: [],
    banner: null,
    catLunge: 0,
    particles: [],
    floats: [],
    slashes: [],
    upgRows: [],
    saveTimer: 0,
    toastTimer: 0,
    pollTimer: 0,
    raf: 0,
    time: 0,
    pixels: null,
    pixelReady: false
  };

  var C = null;

  /* =========================================================
     5. 小工具
     ========================================================= */

  function $(id) {
    return document.getElementById(id);
  }

  function t(key) {
    return (TXT[state.lang] && TXT[state.lang][key]) || TXT.zh[key] || key;
  }

  function fill(tpl, map) {
    return String(tpl).replace(/\{(\w+)\}/g, function (m, k) {
      return map[k] !== undefined ? map[k] : m;
    });
  }

  function num(n) {
    var v = Math.floor(n || 0);
    return String(v).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function nowMs() {
    return Date.now();
  }

  function todayStr() {
    var d = new Date();
    var m = d.getMonth() + 1;
    var day = d.getDate();
    return d.getFullYear() + '-' + (m < 10 ? '0' + m : m) + '-' + (day < 10 ? '0' + day : day);
  }

  /* 一天四个时段：清晨暖、白天原色、黄昏偏橙、夜晚偏蓝并挂月亮。
     只做色相轻推，保证小清新不被搞成夜景腔。 */
  var PHASE_KEY = ['dawn', 'day', 'dusk', 'night'];

  function phaseNow() {
    var h = new Date().getHours();
    if (h >= 5 && h < 9) return 'dawn';
    if (h >= 9 && h < 17) return 'day';
    if (h >= 17 && h < 20) return 'dusk';
    return 'night';
  }

  function tintPal(base, phase) {
    var o = {};
    for (var k in base) if (base.hasOwnProperty(k)) o[k] = base[k];
    o.phase = phase;
    o.sky = base.sky.slice();
    if (phase === 'dawn') {
      o.sky[0] = blendHex(base.sky[0], '#f8dcc4', 0.26);
      o.sky[1] = blendHex(base.sky[1], '#fbe8d6', 0.18);
      o.sun = blendHex(base.sun, '#ffcf9b', 0.35);
      o.far = blendHex(base.far, '#e3cfb4', 0.16);
    } else if (phase === 'dusk') {
      o.sky[0] = blendHex(base.sky[0], '#f4bfae', 0.34);
      o.sky[1] = blendHex(base.sky[1], '#fadcd2', 0.24);
      o.sun = blendHex(base.sun, '#f7b47d', 0.42);
      o.far = blendHex(base.far, '#d9bda9', 0.22);
      o.grass = blendHex(base.grass, '#c9cf9a', 0.12);
    } else if (phase === 'night') {
      o.sky[0] = blendHex(base.sky[0], '#9fb4d4', 0.62);
      o.sky[1] = blendHex(base.sky[1], '#c3d1e6', 0.5);
      o.sky[2] = blendHex(base.sky[2], '#e8eefa', 0.55);
      o.sun = '#f2f5fc';
      o.sunDim = '#dbe4f3';
      o.glowRing = 'rgba(238, 244, 255, 0.75)';
      o.star = '#ffffff';
      o.far = blendHex(base.far, '#9dabc4', 0.5);
      o.farLit = blendHex(base.farLit, '#8e9fbb', 0.45);
      o.grass = blendHex(base.grass, '#93a9b9', 0.35);
      o.grass2 = blendHex(base.grass2, '#8496ab', 0.4);
      o.ground = blendHex(base.ground, '#9db3c0', 0.32);
      o.groundLit = blendHex(base.groundLit, '#bccad6', 0.3);
      o.cloud = '#e9eff9';
    }
    return o;
  }

  var palCache = { theme: '', phase: '', obj: null };

  function pal() {
    var base = PAL[state.theme] || PAL.ink;
    var ph = state.phaseOverride || phaseNow();
    if (palCache.theme === state.theme && palCache.phase === ph) return palCache.obj;
    palCache = { theme: state.theme, phase: ph, obj: tintPal(base, ph) };
    return palCache.obj;
  }

  /* =========================================================
     6. 像素绘制原语
     ========================================================= */

  function px(x, y, w, h, c) {
    C.fillStyle = c;
    C.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  function ell(cx, cy, rx, ry, c) {
    if (rx < 1 || ry < 1) return;
    C.fillStyle = c;
    for (var dy = -ry; dy <= ry; dy++) {
      var k = 1 - (dy * dy) / (ry * ry);
      if (k < 0) continue;
      var w = Math.round(rx * Math.sqrt(k));
      C.fillRect(Math.round(cx - w), Math.round(cy + dy), w * 2 + 1, 1);
    }
  }

  function blob(cx, cy, rx, ry, col) {
    ell(cx, cy, rx + 1, ry + 1, col.dark);
    ell(cx, cy, rx, ry, col.body);
    ell(cx - Math.round(rx * 0.35), cy - Math.round(ry * 0.4), Math.max(1, Math.round(rx * 0.42)), Math.max(1, Math.round(ry * 0.35)), col.light);
  }

  function tri(ax, ay, bx, by, cx2, cy2, c) {
    C.fillStyle = c;
    var minY = Math.min(ay, by, cy2);
    var maxY = Math.max(ay, by, cy2);
    for (var y = minY; y <= maxY; y++) {
      var xs = [];
      var edges = [[ax, ay, bx, by], [bx, by, cx2, cy2], [cx2, cy2, ax, ay]];
      for (var i = 0; i < 3; i++) {
        var e = edges[i];
        var y0 = e[1];
        var y1 = e[3];
        if (y0 === y1) continue;
        if ((y >= y0 && y <= y1) || (y >= y1 && y <= y0)) {
          var k = (y - y0) / (y1 - y0);
          xs.push(e[0] + (e[2] - e[0]) * k);
        }
      }
      if (xs.length >= 2) {
        var lo = Math.min.apply(null, xs);
        var hi = Math.max.apply(null, xs);
        C.fillRect(Math.round(lo), Math.round(y), Math.max(1, Math.round(hi - lo)), 1);
      }
    }
  }

  function line(x0, y0, x1, y1, c) {
    C.fillStyle = c;
    var dx = Math.abs(x1 - x0);
    var dy = Math.abs(y1 - y0);
    var sx = x0 < x1 ? 1 : -1;
    var sy = y0 < y1 ? 1 : -1;
    var err = dx - dy;
    var x = x0;
    var y = y0;
    var guard = 0;
    while (guard < 400) {
      guard += 1;
      C.fillRect(Math.round(x), Math.round(y), 1, 1);
      if (x === x1 && y === y1) break;
      var e2 = err * 2;
      if (e2 > -dy) {
        err -= dy;
        x += sx;
      }
      if (e2 < dx) {
        err += dx;
        y += sy;
      }
    }
  }

  /* =========================================================
     7. 怪物像素造型（原点在脚底中心，向上为负 y）
     ========================================================= */

  function drawRat(col) {
    var t = state.time;
    var bob = Math.round(Math.sin(t * 3) * 1);
    var sway = Math.round(Math.sin(t * 3.4) * 2);
    // 长尾
    px(7, -3 + bob, 5, 1, col.dark);
    px(11, -5 + bob, 3, 1, col.dark);
    px(13 + sway, -9 + bob, 1, 5, col.dark);
    px(11 + sway, -9 + bob, 3, 1, col.dark);
    // 身体
    ell(0, -7 + bob, 8, 6, col.dark);
    ell(0, -7 + bob, 7, 5, col.body);
    px(-4, -10 + bob, 5, 2, col.light);
    px(-6, -4 + bob, 10, 1, col.dark);
    // 脚
    px(-5, -2 + bob, 3, 2, col.dark);
    px(2, -2 + bob, 3, 2, col.dark);
    // 尖头
    ell(-8, -12 + bob, 5, 4, col.dark);
    ell(-8, -12 + bob, 4, 3, col.body);
    px(-13, -12 + bob, 3, 2, col.dark);
    px(-12, -12 + bob, 2, 1, col.light);
    // 大耳
    ell(-10, -16 + bob, 3, 3, col.dark);
    ell(-10, -16 + bob, 2, 2, col.light);
    ell(-5, -17 + bob, 3, 3, col.dark);
    ell(-5, -17 + bob, 2, 2, col.light);
    // 眼 + 须 + 门牙
    px(-10, -13 + bob, 2, 2, col.eye);
    px(-10, -13 + bob, 1, 1, '#ffffff');
    px(-16, -12 + bob, 3, 1, col.light);
    px(-16, -10 + bob, 3, 1, col.light);
    px(-12, -9 + bob, 2, 2, '#ffffff');
  }

  function drawBat(col) {
    var t = state.time;
    var f = Math.round(Math.sin(t * 7) * 2);
    var bob = Math.round(Math.sin(t * 3.1));
    var OL = col.dark, BD = col.body, LT = col.light;
    // 翼膜（上缘抬起，下缘绷直）
    tri(-4, -13 + bob, -15, -17 + bob + f, -4, -6 + bob, OL);
    tri(-4, -12 + bob, -13, -15 + bob + f, -5, -8 + bob, BD);
    tri(4, -13 + bob, 15, -17 + bob + f, 4, -6 + bob, OL);
    tri(4, -12 + bob, 13, -15 + bob + f, 5, -8 + bob, BD);
    px(-11, -14 + bob + f, 1, 4, OL);
    px(10, -14 + bob + f, 1, 4, OL);
    // 身体
    ell(0, -10 + bob, 4, 5, OL);
    ell(0, -10 + bob, 3, 4, BD);
    // 耳朵
    tri(-4, -13 + bob, -3, -17 + bob, -1, -13 + bob, OL);
    tri(4, -13 + bob, 3, -17 + bob, 1, -13 + bob, OL);
    // 眼与獠牙
    px(-2, -11 + bob, 2, 2, col.eye);
    px(1, -11 + bob, 2, 2, col.eye);
    px(-2, -7 + bob, 1, 2, '#ffffff');
    px(1, -7 + bob, 1, 2, '#ffffff');
  }

  function drawSpider(col) {
    var t = state.time;
    var bob = Math.round(Math.sin(t * 3.4));
    var OL = col.dark, BD = col.body, LT = col.light;
    // 腿：三对，带关节
    for (var i = 0; i < 3; i++) {
      var ly = -9 + i * 3;
      var lx = 4 + i;
      px(lx, ly + bob, 4, 1, OL);
      px(lx + 4, ly - 2 + bob, 1, 3, OL);
      px(-lx - 4, ly + bob, 4, 1, OL);
      px(-lx - 5, ly - 2 + bob, 1, 3, OL);
    }
    // 腹部（大）+ 头（小）
    ell(2, -9 + bob, 7, 6, OL);
    ell(2, -9 + bob, 6, 5, BD);
    px(0, -12 + bob, 4, 2, LT);
    px(-3, -8 + bob, 2, 2, LT);
    ell(-6, -9 + bob, 4, 4, OL);
    ell(-6, -9 + bob, 3, 3, BD);
    // 眼：两对
    px(-8, -11 + bob, 2, 2, col.eye);
    px(-5, -11 + bob, 2, 2, col.eye);
    px(-8, -7 + bob, 1, 1, col.eye);
    px(-5, -7 + bob, 1, 1, col.eye);
  }

  function drawSnake(col) {
    var t = state.time;
    var bob = Math.round(Math.sin(t * 3) * 1);
    var OL = col.dark, BD = col.body, LT = col.light;
    // 盘身：一圈压一圈，横向椭圆
    ell(2, -3 + bob, 9, 3, OL);
    ell(2, -3 + bob, 8, 2, BD);
    ell(0, -6 + bob, 7, 3, OL);
    ell(0, -6 + bob, 6, 2, BD);
    ell(-2, -9 + bob, 5, 3, OL);
    ell(-2, -9 + bob, 4, 2, BD);
    px(3, -4 + bob, 5, 1, LT);
    px(0, -7 + bob, 4, 1, LT);
    // 脖颈
    px(-6, -14 + bob, 3, 6, OL);
    px(-5, -14 + bob, 2, 5, BD);
    // 头
    ell(-7, -16 + bob, 4, 3, OL);
    ell(-7, -16 + bob, 3, 2, BD);
    px(-10, -17 + bob, 3, 2, OL);
    px(-9, -17 + bob, 2, 1, BD);
    px(-9, -18 + bob, 2, 2, col.eye);
    // 信子
    px(-12, -16 + bob, 2, 1, '#e35d6a');
    px(-13, -17 + bob, 1, 1, '#e35d6a');
    px(-13, -15 + bob, 1, 1, '#e35d6a');
  }

  function drawBoar(col) {
    var t = state.time;
    var bob = Math.round(Math.sin(t * 3.2));
    var OL = col.dark, BD = col.body, LT = col.light;
    // 腿
    px(-6, -3 + bob, 2, 3, OL);
    px(-1, -3 + bob, 2, 3, OL);
    px(4, -3 + bob, 2, 3, OL);
    // 尾
    px(9, -10 + bob, 2, 1, OL);
    px(10, -11 + bob, 1, 1, OL);
    // 身体
    ell(1, -8 + bob, 9, 5, OL);
    ell(1, -8 + bob, 8, 4, BD);
    px(-4, -11 + bob, 6, 2, LT);
    // 鬃毛
    for (var i = -3; i <= 3; i += 2) px(i, -13 + bob, 1, 2, OL);
    // 头 + 猪鼻
    ell(-9, -9 + bob, 5, 4, OL);
    ell(-9, -9 + bob, 4, 3, BD);
    px(-14, -9 + bob, 3, 3, OL);
    px(-13, -9 + bob, 2, 1, BD);
    // 獠牙
    px(-13, -6 + bob, 1, 2, '#ffffff');
    px(-11, -6 + bob, 1, 1, '#ffffff');
    // 耳
    tri(-9, -12 + bob, -11, -16 + bob, -6, -12 + bob, OL);
    // 眼
    px(-11, -11 + bob, 2, 2, col.eye);
  }

  function drawGhost(col) {
    var t = state.time;
    var bob = Math.round(Math.sin(t * 2.6) * 2);
    var OL = col.dark, BD = col.body, LT = col.light;
    var y = bob;
    // 圆顶 + 直袍身
    ell(0, -18 + y, 7, 5, OL);
    ell(0, -18 + y, 6, 4, BD);
    px(-7, -15 + y, 15, 10, OL);
    px(-6, -15 + y, 13, 9, BD);
    px(-5, -20 + y, 4, 2, LT);
    px(-6, -12 + y, 2, 5, '#aebbdc');
    // 下摆：三段飘摆
    px(-6, -6 + y, 4, 2, BD);
    px(-2, -6 + y, 4, 3, BD);
    px(2, -6 + y, 4, 2, BD);
    px(-6, -4 + y, 4, 1, OL);
    px(-2, -3 + y, 4, 1, OL);
    px(2, -4 + y, 4, 1, OL);
    // 眼窝（内凹 + 微光）
    px(-4, -14 + y, 2, 3, '#3c374b');
    px(2, -14 + y, 2, 3, '#3c374b');
    px(-4, -14 + y, 1, 1, col.eye);
    px(2, -14 + y, 1, 1, col.eye);
    px(-1, -9 + y, 2, 2, '#3c374b');
    // 飘手
    px(-9, -12 + y, 2, 4, OL);
    px(-9, -12 + y, 1, 3, BD);
    px(7, -13 + y, 2, 4, OL);
    px(7, -13 + y, 1, 3, BD);
  }

  function drawOni(col) {
    var t = state.time;
    var bob = Math.round(Math.sin(t * 2) * 1);
    var OL = col.dark, BD = col.body, LT = col.light;
    var y = bob;
    // 腿
    px(-7, -6 + y, 5, 6, OL);
    px(-6, -6 + y, 3, 5, BD);
    px(3, -6 + y, 5, 6, OL);
    px(4, -6 + y, 3, 5, BD);
    // 身体
    px(-8, -18 + y, 17, 13, OL);
    px(-7, -18 + y, 15, 12, BD);
    px(-6, -16 + y, 6, 6, LT);
    // 腰布
    px(-8, -8 + y, 17, 3, '#8a4a46');
    px(-2, -8 + y, 5, 3, '#a85a52');
    // 手臂 + 狼牙棒
    px(-12, -16 + y, 4, 8, OL);
    px(-11, -16 + y, 3, 6, BD);
    px(-14, -22 + y, 3, 8, '#8d86a3');
    px(-15, -24 + y, 5, 3, '#6a6480');
    // 头
    ell(0, -24 + y, 7, 6, OL);
    ell(0, -24 + y, 6, 5, BD);
    // 角
    tri(-6, -28 + y, -8, -34 + y, -3, -29 + y, '#f7e6c8');
    tri(6, -28 + y, 8, -34 + y, 3, -29 + y, '#f7e6c8');
    // 脸
    px(-4, -26 + y, 3, 2, col.eye);
    px(2, -26 + y, 3, 2, col.eye);
    px(-3, -21 + y, 7, 2, '#8a4a46');
    px(-2, -21 + y, 2, 1, '#ffffff');
    px(1, -21 + y, 2, 1, '#ffffff');
  }

  function drawDrake(col) {
    var t = state.time;
    var bob = Math.round(Math.sin(t * 2.2) * 1);
    var OL = col.dark, BD = col.body, LT = col.light;
    var y = bob;
    var wing = Math.round(Math.sin(t * 4) * 2);
    // 尾
    px(7, -7 + y, 6, 2, OL);
    px(11, -9 + y, 4, 3, OL);
    tri(14, -11 + y, 19, -7 + y, 14, -6 + y, OL);
    px(8, -7 + y, 5, 1, BD);
    // 后腿
    px(2, -5 + y, 4, 5, OL);
    px(-6, -5 + y, 4, 5, OL);
    // 翼
    tri(-2, -20 + y, -14, -26 + y + wing, -4, -12 + y, OL);
    tri(-3, -19 + y, -12, -24 + y + wing, -5, -13 + y, BD);
    tri(3, -20 + y, 14, -25 + y + wing, 5, -12 + y, OL);
    tri(4, -19 + y, 12, -23 + y + wing, 6, -13 + y, BD);
    // 躯干
    ell(0, -10 + y, 7, 6, OL);
    ell(0, -10 + y, 6, 5, BD);
    px(-4, -14 + y, 5, 2, LT);
    // 长颈 + 头
    px(-8, -18 + y, 3, 8, OL);
    px(-7, -18 + y, 2, 7, BD);
    ell(-10, -20 + y, 5, 4, OL);
    ell(-10, -20 + y, 4, 3, BD);
    px(-15, -21 + y, 4, 3, OL);
    px(-13, -20 + y, 2, 1, BD);
    // 角 + 眼
    tri(-9, -24 + y, -8, -28 + y, -6, -24 + y, '#f7e6c8');
    px(-12, -21 + y, 2, 2, col.eye);
    // 背棘
    for (var i = -2; i <= 4; i += 2) px(i, -16 + y - (i % 4 === 0 ? 1 : 0), 1, 2, col.light);
  }

  function drawSkullKing(col) {
    var bob = Math.round(Math.sin(state.time * 2) * 2);
    var y = -14 + bob;
    // 披风：三层收窄 + 高领
    px(-9, -8 + bob, 18, 4, '#4a4459');
    px(-8, -11 + bob, 16, 4, '#5b5570');
    px(-6, -13 + bob, 12, 3, '#6a6480');
    px(-9, -8 + bob, 18, 1, '#3c374b');
    // 肩甲
    px(-9, -13 + bob, 4, 3, '#8d86a3');
    px(5, -13 + bob, 4, 3, '#8d86a3');
    // 头骨：颅 + 颧 + 颌
    ell(0, y, 7, 6, col.dark);
    ell(0, y, 6, 5, col.body);
    px(-6, y + 3, 13, 4, col.dark);
    px(-5, y + 3, 11, 3, col.body);
    px(-3, y + 6, 7, 2, '#d8d9e6');
    // 眼窝
    px(-5, y - 2, 4, 3, '#3c374b');
    px(2, y - 2, 4, 3, '#3c374b');
    px(-4, y - 1, 2, 2, col.eye);
    px(3, y - 1, 2, 2, col.eye);
    // 鼻 + 牙
    px(-1, y + 1, 2, 2, '#3c374b');
    for (var i = -4; i <= 4; i += 2) px(i, y + 5, 1, 1, '#c9c6d6');
    // 黄铜冠
    px(-6, y - 7, 13, 2, '#a8853c');
    px(-6, y - 7, 13, 1, '#e0bd6c');
    tri(-6, y - 7, -5, y - 11, -3, y - 7, '#c9a24a');
    tri(-2, y - 7, 0, y - 12, 2, y - 7, '#c9a24a');
    tri(3, y - 7, 5, y - 11, 7, y - 7, '#c9a24a');
    px(-1, y - 9, 2, 2, '#e35d6a');
  }

  /* =========================================================
     8. 猫咪（真实快照降采样成像素块）
     ========================================================= */

  function prepareCatPixels() {
    if (!state.catUrl) {
      state.pixelReady = false;
      state.catFallback = true;
      return;
    }
    var o = document.createElement('canvas');
    o.width = 26;
    o.height = 26;
    var oc = o.getContext('2d');
    var img = new Image();
    img.onload = function () {
      oc.clearRect(0, 0, 26, 26);
      var k = Math.max(26 / img.width, 26 / img.height);
      var w = img.width * k;
      var h = img.height * k;
      oc.drawImage(img, (26 - w) / 2, (26 - h) / 2, w, h);

      // 圆角贴纸遮罩：照片直接方块摆在草地上太硬，裁成圆角并加一圈浅描边
      var r = 6;
      function roundPath(c, x, y, ww, hh, rr) {
        c.beginPath();
        c.moveTo(x + rr, y);
        c.lineTo(x + ww - rr, y);
        c.quadraticCurveTo(x + ww, y, x + ww, y + rr);
        c.lineTo(x + ww, y + hh - rr);
        c.quadraticCurveTo(x + ww, y + hh, x + ww - rr, y + hh);
        c.lineTo(x + rr, y + hh);
        c.quadraticCurveTo(x, y + hh, x, y + hh - rr);
        c.lineTo(x, y + rr);
        c.quadraticCurveTo(x, y, x + rr, y);
        c.closePath();
      }
      oc.globalCompositeOperation = 'destination-in';
      roundPath(oc, 0, 0, 26, 26, r);
      oc.fillStyle = '#000';
      oc.fill();
      oc.globalCompositeOperation = 'source-over';
      roundPath(oc, 0.5, 0.5, 25, 25, r - 1);
      oc.lineWidth = 1;
      oc.strokeStyle = 'rgba(255, 250, 242, 0.95)';
      oc.stroke();

      state.pixels = o;
      state.pixelReady = true;
      state.catFallback = false;
    };
    img.src = state.catUrl;
  }

  var FURS = {
    orange: { ol: '#7a5844', bd: '#ffc68f', lt: '#ffe9cf', sh: '#e8a468' },
    black: { ol: '#3b3747', bd: '#6f6a7d', lt: '#8d88a0', sh: '#565064' },
    white: { ol: '#a89e94', bd: '#f7f4ee', lt: '#ffffff', sh: '#ded8d0' },
    gray: { ol: '#6b7686', bd: '#b9c2cf', lt: '#dde4ee', sh: '#98a3b3' },
    tabby: { ol: '#6b4f38', bd: '#c99e6d', lt: '#e8c79b', sh: '#a87c4f' },
    calico: { ol: '#8d7861', bd: '#f2e6d8', lt: '#fff6ea', sh: '#d9c3ad' }
  };

  function furOf() {
    var k = (state.petBreed || '') + ' ' + (state.catName || '');
    if (/black|kuro|黑|玄|煤/i.test(k)) return FURS.black;
    if (/white|shiro|白|奶|雪/i.test(k)) return FURS.white;
    if (/calico|三花|玳瑁|tortie/i.test(k)) return FURS.calico;
    if (/tabby|狸花|虎斑|橘|orange|ginger|yellow|黄/i.test(k)) return FURS.tabby;
    if (/gray|grey|grey|灰|蓝|blue|russian|british|英短|chartreux/i.test(k)) return FURS.gray;
    return FURS.orange;
  }

  function drawCatSprite(x, feet, col) {
    var t = state.time;
    var atk = state.atkAnim;
    var strikePhase = atk > 0 && atk <= 0.13;
    var sleep = atk <= 0 && asleep();
    var bob = sleep ? 1 : Math.round(Math.sin(t * 3.2));
    var back = atk > 0.13 ? 2 : 0;
    var push = strikePhase ? 3 : 0;
    var cx = Math.round(x - back + push);
    var by = feet + bob;

    if (state.pixelReady && state.pixels) {
      ell(cx, feet + 1, 11, 2, 'rgba(74, 78, 92, 0.16)');
      C.imageSmoothingEnabled = false;
      C.drawImage(state.pixels, Math.round(cx - 13), Math.round(by - 26), 26, 26);
      C.imageSmoothingEnabled = true;
      return;
    }

    var fur = furOf();
    var OL = fur.ol, BD = fur.bd, LT = fur.lt, SH = fur.sh, PK = '#e79aa6', WH = '#ffffff', EY = '#4a3a30';
    var sad = state.sadTimer > 0 && !strikePhase;
    var blink = sleep || sad || (t % 4.6) > 4.3;
    var sw = Math.round(Math.sin(t * 2.4));

    // 尾巴：待机卷尾 / 出爪拉直 / 打盹绕到身前
    if (strikePhase) {
      px(cx + 6, by - 4, 7, 2, OL);
      px(cx + 12, by - 6, 2, 4, OL);
      px(cx + 7, by - 4, 5, 1, BD);
      px(cx + 12, by - 7, 1, 2, LT);
    } else if (sleep) {
      px(cx + 6, by - 6, 3, 3, OL);
      px(cx + 8, by - 4, 3, 3, OL);
      px(cx + 4, by - 2, 8, 2, OL);
      px(cx + 7, by - 5, 1, 1, BD);
      px(cx + 5, by - 2, 6, 1, BD);
    } else {
      px(cx + 6, by - 6, 2, 4, OL);
      px(cx + 8, by - 10, 2, 4, OL);
      px(cx + 7 + sw, by - 13, 3, 3, OL);
      px(cx + 6, by - 5, 1, 3, BD);
      px(cx + 8, by - 10, 1, 3, BD);
      px(cx + 7 + sw, by - 13, 2, 2, LT);
    }

    // 坐垫（后腿）
    ell(cx, by - 4, 8, 4, OL);
    ell(cx, by - 4, 7, 3, BD);
    px(cx - 6, by - 3, 13, 1, SH);

    // 身体
    ell(cx, by - 8, 6, 6, OL);
    ell(cx, by - 8, 5, 5, BD);
    px(cx - 4, by - 12, 5, 3, LT);
    px(cx - 4, by - 5, 9, 1, SH);

    // 前腿：出爪时右爪抬起挥出并带三道爪光
    if (strikePhase) {
      // 左前腿撑地，右前腿向前探出、爪子张开
      px(cx - 5, by - 5, 3, 5, OL);
      px(cx - 4, by - 5, 2, 4, LT);
      px(cx + 2, by - 6, 4, 3, OL);
      px(cx + 2, by - 6, 3, 2, LT);
      px(cx + 5, by - 8, 3, 3, OL);
      px(cx + 6, by - 8, 2, 2, BD);
      px(cx + 7, by - 7, 1, 1, LT);

    } else {
      px(cx - 5, by - 5, 3, 5, OL);
      px(cx - 4, by - 5, 2, 4, LT);
      px(cx + 2, by - 5, 3, 5, OL);
      px(cx + 3, by - 5, 2, 4, LT);
      px(cx - 5, by - 1, 4, 1, OL);
      px(cx + 2, by - 1, 4, 1, OL);
    }

    // 头（打盹时略低一点）
    var hy = sleep ? by - 16 : by - 17;
    ell(cx, hy, 7, 6, OL);
    ell(cx, hy, 6, 5, BD);
    px(cx - 4, hy - 4, 3, 1, LT);
    px(cx - 5, hy - 3, 2, 2, LT);
    px(cx + 3, hy - 2, 3, 1, SH);

    // 耳朵（大三角，压住头顶外沿；挫败时向两侧塌下）
    if (sad) {
      tri(cx - 8, hy - 3, cx - 10, hy - 8, cx - 2, hy - 5, OL);
      tri(cx + 8, hy - 3, cx + 10, hy - 8, cx + 2, hy - 5, OL);
      tri(cx - 7, hy - 4, cx - 8, hy - 7, cx - 3, hy - 5, BD);
      tri(cx + 7, hy - 4, cx + 8, hy - 7, cx + 3, hy - 5, BD);
      px(cx - 6, hy - 6, 2, 1, PK);
      px(cx + 5, hy - 6, 2, 1, PK);
    } else {
      tri(cx - 8, hy - 2, cx - 6, hy - 10, cx - 1, hy - 4, OL);
      tri(cx + 8, hy - 2, cx + 6, hy - 10, cx + 1, hy - 4, OL);
      tri(cx - 7, hy - 3, cx - 6, hy - 8, cx - 2, hy - 5, BD);
      tri(cx + 7, hy - 3, cx + 6, hy - 8, cx + 2, hy - 5, BD);
      px(cx - 5, hy - 6, 2, 2, PK);
      px(cx + 4, hy - 6, 2, 2, PK);
    }

    // 眼
    if (!blink) {
      px(cx - 4, hy - 1, 2, 3, EY);
      px(cx + 2, hy - 1, 2, 3, EY);
      px(cx - 4, hy - 1, 1, 1, WH);
      px(cx + 2, hy - 1, 1, 1, WH);
    } else {
      px(cx - 4, hy, 2, 1, EY);
      px(cx + 2, hy, 2, 1, EY);
      px(cx - 5, hy - 1, 1, 1, EY);
      px(cx + 4, hy - 1, 1, 1, EY);
    }
    px(cx - 1, hy + 2, 2, 1, PK);
    px(cx - 1, hy + 3, 2, 1, OL);

    // 挫败：额角挂一颗汗珠
    if (sad) {
      var sy = Math.round(hy - 3 + Math.sin(t * 8) * 1);
      px(cx + 7, sy, 1, 2, '#9ec7dd');
      px(cx + 6, sy + 1, 1, 1, '#9ec7dd');
    }

    // 胡须
    px(cx - 9, hy, 3, 1, '#c9a98f');
    px(cx - 9, hy + 2, 3, 1, '#c9a98f');
    px(cx + 6, hy, 3, 1, '#c9a98f');
    px(cx + 6, hy + 2, 3, 1, '#c9a98f');

    // 出爪：三道粗爪光，最后画，压在脸与身体外侧
    if (strikePhase) {
      for (var ci = 0; ci < 3; ci++) {
        var ox = cx + 6 + ci, oy = by - 6 - ci * 2;
        for (var ck = 0; ck < 4; ck++) {
          px(ox + ck, oy - ck, 2, 2, '#ff8f6b');
          px(ox + ck, oy - ck, 1, 1, WH);
        }
      }
    }

    // 打盹：飘两个 z
    if (sleep) {
      var zt = (t * 0.75) % 1;
      var zx = cx + 9;
      var zy = Math.round(by - 22 - zt * 7);
      px(zx, zy, 3, 1, '#9fb3c2');
      px(zx + 2, zy + 1, 1, 1, '#9fb3c2');
      px(zx, zy + 2, 3, 1, '#9fb3c2');
      if (zt > 0.3) {
        var zy2 = zy - 5;
        px(zx + 4, zy2, 2, 1, '#bccbd7');
        px(zx + 5, zy2 + 1, 1, 1, '#bccbd7');
        px(zx + 4, zy2 + 2, 2, 1, '#bccbd7');
      }
    }
  }

  /* =========================================================
     9. 场景
     ========================================================= */

  function blendHex(a, b, k) {
    function hx(v) { return ('0' + Math.max(0, Math.min(255, Math.round(v))).toString(16)).slice(-2); }
    var pa = parseInt(a.slice(1), 16);
    var pb = parseInt(b.slice(1), 16);
    var r = ((pa >> 16) & 255) * (1 - k) + ((pb >> 16) & 255) * k;
    var g = ((pa >> 8) & 255) * (1 - k) + ((pb >> 8) & 255) * k;
    var bl = (pa & 255) * (1 - k) + (pb & 255) * k;
    return '#' + hx(r) + hx(g) + hx(bl);
  }

  function mixHex(a, b, k) {
    var pa = parseInt(a.slice(1), 16);
    var pb = parseInt(b.slice(1), 16);
    var r = Math.round(((pa >> 16) & 255) * (1 - k) + ((pb >> 16) & 255) * k);
    var g = Math.round(((pa >> 8) & 255) * (1 - k) + ((pb >> 8) & 255) * k);
    var bl = Math.round((pa & 255) * (1 - k) + (pb & 255) * k);
    return 'rgb(' + r + ',' + g + ',' + bl + ')';
  }

  function drawSky(p) {
    var steps = 10;
    var sh = CH / steps;
    for (var i = 0; i < steps; i++) {
      var k = i / (steps - 1);
      var c = k < 0.5 ? mixHex(p.sky[0], p.sky[1], k * 2) : mixHex(p.sky[1], p.sky[2], (k - 0.5) * 2);
      px(0, i * sh, CW, sh + 1, c);
    }
    var sx = 184;
    var sy = 12;
    if (p.phase === 'night') {
      // 夜：淡月 + 稀疏星点
      ell(sx, sy, 13, 13, 'rgba(244, 248, 255, 0.55)');
      ell(sx, sy, 7, 7, p.sun);
      ell(sx - 3, sy - 2, 6, 6, p.sky[0]);
      for (var si = 0; si < 7; si++) {
        var stx = (si * 31 + 12) % (CW - 12);
        var sty = 6 + ((si * 17) % 34);
        if (Math.abs(stx - sx) < 20 && Math.abs(sty - sy) < 16) continue;
        var tw = (Math.sin(state.time * 1.6 + si) + 1) / 2;
        C.globalAlpha = 0.35 + tw * 0.6;
        px(stx, sty, 1, 1, '#ffffff');
      }
      C.globalAlpha = 1;
    } else {
      // 像素太阳：三层实心环 + 1px 十字光芒
      ell(sx, sy, 14, 14, p.sky[2]);
      ell(sx, sy, 11, 11, p.glowRing);
      ell(sx, sy, 8, 8, p.sunDim);
      ell(sx, sy, 6, 6, p.sun);
      px(sx - 1, sy - 10, 2, 3, p.sunDim);
      px(sx - 1, sy + 8, 2, 3, p.sunDim);
      px(sx - 10, sy - 1, 3, 2, p.sunDim);
      px(sx + 8, sy - 1, 3, 2, p.sunDim);
    }
    // 飘云
    var d = (state.time * 1.5) % (CW + 80);
    drawCloud(((16 + d) % (CW + 80)) - 40, 10, 1, p);
    drawCloud(((104 + d * 0.72) % (CW + 80)) - 40, 24, 0.78, p);
    drawCloud(((166 + d * 1.18) % (CW + 80)) - 40, 5, 0.6, p);
    // 偶尔飘落的花瓣
    for (var i = 0; i < 5; i++) {
      var fx = (i * 47 + state.time * 9) % CW;
      var fy = 20 + ((i * 23 + state.time * 7) % 40);
      px(fx, fy, 1, 1, p.blossom);
    }
  }

  function drawCloud(x, y, s, p) {
    var w = Math.max(6, Math.round(16 * s));
    var h = Math.max(3, Math.round(5 * s));
    px(x, y + 1, w, h, p.cloud);
    ell(x + w * 0.32, y + 1, Math.max(2, w * 0.2), Math.max(2, h * 0.75), p.cloud);
    ell(x + w * 0.62, y, Math.max(2, w * 0.24), Math.max(2, h * 0.9), p.cloud);
    px(x + 1, y + h + 1, w - 2, 1, p.star);
  }

  function drawHills(p) {
    // 天边淡山（压住大块空天）
    var ridge = mixHex(p.far, p.sky[2], 0.62);
    ell(30, GROUND - 14, 84, 30, ridge);
    ell(128, GROUND - 18, 92, 34, ridge);
    ell(210, GROUND - 12, 70, 26, ridge);
    // 远山
    ell(22, GROUND + 10, 60, 30, p.far);
    ell(112, GROUND + 12, 66, 33, p.far);
    ell(198, GROUND + 10, 54, 26, p.far);
    // 近山（压低，避免出现横向色带）
    ell(58, GROUND + 7, 34, 11, p.farLit);
    ell(152, GROUND + 9, 40, 13, p.farLit);
    ell(214, GROUND + 6, 30, 10, p.farLit);
    // 灌木点缀
    drawBush(38, GROUND, p, 1);
    drawBush(122, GROUND, p, 0.85);
    drawBush(178, GROUND, p, 0.95);
    // 空中两只小鸟
    var bd = (state.time * 6) % (CW + 60);
    var bx = ((bd + 40) % (CW + 60)) - 30;
    px(bx, 26, 2, 1, p.dim);
    px(bx + 3, 25, 2, 1, p.dim);
    px(bx + 12, 32, 2, 1, p.dim);
    px(bx + 15, 33, 2, 1, p.dim);
    // 山间小树苗
    for (var i = 0; i < 14; i++) {
      var gx = 20 + ((i * 37) % (CW - 40));
      var gh = 3 + ((i * 5) % 4);
      px(gx, GROUND - gh, 1, gh, p.grass2);
      px(gx + 1, GROUND - gh + 1, 1, Math.max(1, gh - 1), p.grass);
    }
    // 樱花树
    drawSakura(15, GROUND, p, 1);
    drawSakura(200, GROUND, p, 0.92);
  }

  function drawSakura(x, base, p, s) {
    var sway = Math.round(Math.sin(state.time * 0.9 + x) * 1);
    var trunkH = Math.round(14 * s);
    var tx = Math.round(x);
    px(tx - 1, base - trunkH, 3, trunkH, p.trunk);
    px(tx, base - trunkH, 1, trunkH, p.trunk2);
    px(tx - 3, base - 2, 7, 2, p.trunk);
    px(tx - 4, base - trunkH - 2, 9, 2, p.trunk);
    var cy = base - trunkH - Math.round(7 * s) + sway;
    ell(tx - 4, cy + 2, Math.round(6 * s), Math.round(4 * s), p.blossom);
    ell(tx + 4, cy + 2, Math.round(6 * s), Math.round(4 * s), p.blossom);
    ell(tx, cy - 1, Math.round(8 * s), Math.round(5 * s), p.blossom);
    ell(tx - 2, cy - 3, Math.round(5 * s), Math.round(3 * s), p.blossomLit);
    for (var i = 0; i < 10; i++) {
      px(tx - 7 + ((i * 7) % 15), cy - 4 + ((i * 3) % 9), 1, 1, p.blossomLit);
    }
  }

  function drawBush(x, base, p, s) {
    var w = Math.round(9 * s);
    ell(x, base - 3, w, Math.round(4 * s), p.grass2);
    ell(x - Math.round(5 * s), base - 4, Math.round(5 * s), Math.round(3 * s), p.grass2);
    ell(x + Math.round(5 * s), base - 4, Math.round(5 * s), Math.round(3 * s), p.grass2);
    ell(x - Math.round(2 * s), base - 6, Math.round(4 * s), Math.round(2 * s), p.grass);
    px(x - Math.round(4 * s), base - 7, 3, 1, p.groundLit);
    px(x + Math.round(2 * s), base - 6, 2, 1, p.groundLit);
  }

  function drawGround(p) {
    px(0, GROUND, CW, CH - GROUND, p.ground);
    px(0, GROUND, CW, 1, p.grass2);
    // 坡顶亮边（像素锯齿）
    for (var x = 0; x < CW; x += 4) {
      px(x, GROUND - (x % 8 === 0 ? 1 : 0), 4, 1, p.groundLit);
    }
    // 草纹
    var gd = CH - GROUND;
    for (var i = 0; i < 20; i++) {
      px((i * 29 + 9) % CW, GROUND + 4 + ((i * 11) % Math.max(2, gd - 6)), 2, 1, p.grass2);
    }
    // 小花
    var fl = [[16, 6], [44, 10], [88, 4], [120, 11], [148, 6], [176, 9], [206, 3]];
    for (var j = 0; j < fl.length; j++) {
      var fx2 = fl[j][0];
      var fy2 = GROUND + fl[j][1];
      px(fx2, fy2, 2, 2, j % 2 ? '#ffffff' : '#fff2a8');
      px(fx2 + 1, fy2, 1, 1, p.accent2);
    }
    // 地影
    ell(CAT_X, GROUND + 1, 12, 2, p.shadow);
    ell(FOE_X, GROUND + 1, 14, 2, p.shadow);
  }

  function drawWarnings(p) {
    if (state.bossCharging) {
      var k = 1 - state.bossCharge / BOSS_WINDOW;
      var hot = Math.sin(state.time * 24) > 0;
      px(0, CH - 3, CW, 3, 'rgba(255, 226, 226, 0.85)');
      px(0, CH - 3, Math.max(1, CW * k), 3, hot ? '#ff6b81' : '#ffb057');
      px(FOE_X - 1, 7, 2, 7, hot ? '#ff6b81' : '#ffb057');
      px(FOE_X - 1, 16, 2, 2, hot ? '#ff6b81' : '#ffb057');
    }
    if (asleep() && state.nap > 0.03) {
      var w = 18;
      px(CAT_X - w / 2, GROUND - 34, w, 3, 'rgba(255, 255, 255, 0.9)');
      px(CAT_X - w / 2 + 1, GROUND - 33, (w - 2) * state.nap, 1, p.accent);
    }
  }

  function drawSlashes() {
    for (var i = 0; i < state.slashes.length; i++) {
      var s = state.slashes[i];
      var k = 1 - s.life / s.max;
      var len = 14 + k * 10;
      var a = s.angle + k * 0.2;
      var x0 = s.x - Math.cos(a) * len;
      var y0 = s.y - Math.sin(a) * len;
      var x1 = s.x + Math.cos(a) * len;
      var y1 = s.y + Math.sin(a) * len;
      line(x0, y0, x1, y1, s.crit ? '#ffd166' : '#ffb59f');
      line(x0, y0 + 2, x1, y1 + 2, s.crit ? '#ff9e5e' : '#ff8f6b');
    }
  }

  function drawParticles() {
    for (var i = 0; i < state.particles.length; i++) {
      var p = state.particles[i];
      px(p.x, p.y, p.size, p.size, p.c);
    }
  }

  function drawFloats() {
    C.textAlign = 'center';
    for (var i = 0; i < state.floats.length; i++) {
      var f = state.floats[i];
      var age = 1 - Math.max(0, f.life) / 0.85;
      var pop = age < 0.16 ? 1 + (0.16 - age) * 2.2 : 1;
      var size = Math.round((f.big ? 9 : 7) * pop);
      C.font = 'bold ' + size + 'px monospace';
      // 4 向白描边，像素字卡在天空上也看得清
      C.fillStyle = 'rgba(255,255,255,0.92)';
      C.fillText(f.text, f.x - 1, f.y);
      C.fillText(f.text, f.x + 1, f.y);
      C.fillText(f.text, f.x, f.y - 1);
      C.fillText(f.text, f.x, f.y + 1);
      C.fillStyle = f.c;
      C.fillText(f.text, f.x, f.y);
    }
    C.textAlign = 'left';
  }

  // 头顶小牌：深底 + 1px 亮边，模拟参考图里挂在角色身上的信息
  function drawPlate(x, y, w, h, fill, edge) {
    px(x - 1, y - 1, w + 2, h + 2, edge);
    px(x, y, w, h, fill);
  }

  function drawFoeTag(p) {
    var max = Math.max(1, state.hpMax || 1);
    var w = state.isBoss ? 46 : 34;
    var x = Math.round(FOE_X - w / 2);
    var y = GROUND - (state.isBoss ? 52 : 40);
    drawPlate(x, y, w, 4, '#fffaf2', p.line);
    var k = clamp(state.hp / max, 0, 1);
    var fw = Math.round(w * k);
    if (fw > 0) {
      px(x, y, fw, 4, p.hp2);
      px(x, y + 1, fw, 3, p.hp);
      px(x, y, fw, 1, '#ffffff');
    }
    // 等级小牌（左侧挂在血条下沿）
    C.font = 'bold 5px monospace';
    C.textAlign = 'center';
    var tw = 14;
    var ty = y + 6;
    drawPlate(x + 1, ty, tw, 7, p.ink, p.line);
    C.fillStyle = '#ffffff';
    C.fillText('L' + state.save.stage, x + 1 + tw / 2, ty + 5.5);
    C.textAlign = 'left';
  }

  function drawCatTag(p) {
    var nm = (state.catName || '').trim();
    if (nm.length > 5) nm = nm.slice(0, 5);
    var label = (nm ? nm + ' ' : '') + 'LV' + state.save.level;
    C.font = 'bold 5px monospace';
    C.textAlign = 'center';
    var w = Math.max(18, Math.min(56, Math.round(C.measureText(label).width) + 6));
    var x = Math.round(CAT_X - w / 2);
    var y = GROUND - 34;
    drawPlate(x, y, w, 7, '#fffaf2', p.accent2);
    C.fillStyle = p.ink;
    C.fillText(label, CAT_X, y + 5.5);

    C.textAlign = 'left';
    if (state.catFallback || !state.pixelReady) {
      C.font = '4px monospace';
      C.fillStyle = 'rgba(90, 78, 66, 0.66)';
      C.fillText(state.lang === 'zh' ? '手绘猫 · 未取到快照' : 'drawn cat - no snapshot', 4, CH - 3.5);
    }
  }

  function drawBanner(p) {
    var b = state.banner;
    if (!b) return;
    var k = clamp(b.t / b.max, 0, 1);
    var alpha = Math.min(clamp((1 - k) * 9, 0, 1), clamp(k * 4, 0, 1));
    if (alpha <= 0.01) return;
    C.save();
    C.globalAlpha = alpha;
    C.font = 'bold 10px monospace';
    C.textAlign = 'center';
    C.textBaseline = 'middle';
    var main = b.text;
    var w = Math.round(C.measureText(main).width) + 26;
    var x = Math.round(CW / 2 - w / 2);
    var y = 4;
    px(x - 1, y - 1, w + 2, 18, p.accent2 || '#7b6bd6');
    px(x, y, w, 16, b.boss ? '#3a2f45' : p.ink);
    px(x + 2, y + 2, w - 4, 1, b.boss ? '#5a4560' : '#4a4155');
    C.fillStyle = b.boss ? '#ffd0d8' : '#fff3d0';
    C.fillText(main, CW / 2, y + 9);
    C.textBaseline = 'alphabetic';
    C.textAlign = 'left';
    C.restore();
    C.globalAlpha = 1;
  }

  function renderScene() {
    var p = pal();
    C.imageSmoothingEnabled = false;
    px(0, 0, CW, CH, p.sky[0]);
    C.save();
    if (state.shake > 0) {
      C.translate(Math.round((Math.random() - 0.5) * state.shake), Math.round((Math.random() - 0.5) * state.shake));
    }

    drawSky(p);
    drawHills(p);
    drawGround(p);
    drawCatSprite(CAT_X, GROUND, p);

    // 击杀残影：先淡出旧怪，再画新怪
    if (state.foeDeath) {
      var d = state.foeDeath;
      var dk = clamp(d.t / d.max, 0, 1);
      C.save();
      C.globalAlpha = dk;
      C.translate(FOE_X, GROUND - (1 - dk) * 12);
      var dsc = (d.boss ? 1.6 : 1.22) * (1 + (1 - dk) * 0.24);
      C.scale(dsc, dsc);
      d.foe.draw({
        dark: mixHex(d.col.dark, '#ffffff', 0.55),
        body: mixHex(d.col.body, '#ffffff', 0.7),
        light: '#ffffff',
        eye: '#ff6b81'
      });
      C.restore();
      C.globalAlpha = 1;
    }

    var foe = state.foe || FOES[0];
    var bob = Math.round(Math.sin(state.time * 2.4) * 1.5);
    var scale = state.isBoss ? 1.6 : 1.22;
    var kx = Math.round(state.foeKnock * 13);
    var fcol = state.foeFlash > 0
      ? {
          dark: mixHex(foe.col.dark, '#ffffff', 0.62),
          body: mixHex(foe.col.body, '#ffffff', 0.72),
          light: '#ffffff',
          eye: foe.col.eye
        }
      : foe.col;
    C.save();
    if (state.foeDeath) {
      C.globalAlpha = clamp(1 - state.foeDeath.t / state.foeDeath.max, 0, 1);
    }
    C.translate(FOE_X + kx, GROUND + bob);
    C.scale(scale, scale);
    foe.draw(fcol);
    C.restore();
    C.globalAlpha = 1;

    drawFoeTag(p);
    drawCatTag(p);
    drawWarnings(p);
    drawSlashes();
    drawParticles();
    drawFloats();
    drawBanner(p);
    C.restore();
  }

  /* =========================================================
     10. 数值模型
     ========================================================= */

  function newSave() {
    return {
      v: 4,
      level: 1,
      exp: 0,
      gold: 0,
      stage: 1,
      kills: 0,
      hp: 0,
      up: { claw: 0, speed: 0, coin: 0 },
      perks: {},
      theme: 'ink',
      souls: 0,
      rebirths: 0,
      best: 1,
      gear: { collar: null, bell: null, cloak: null },
      dailyBoss: '',
      mile: 0,
      peakKpm: 0,
      today: todayStr(),
      dayKeys: 0,
      lastSeen: nowMs()
    };
  }

  function perkN(id) {
    return state.save.perks[id] || 0;
  }

  function soulMul() {
    return 1 + (state.save.souls || 0) * SOUL_RATE;
  }

  function gearMod(id) {
    var g = state.save.gear || {};
    var sum = 0;
    for (var i = 0; i < GEAR_SLOTS.length; i++) {
      var it = g[GEAR_SLOTS[i].id];
      if (it && it.a === id) sum += it.v;
    }
    return sum;
  }

  function gearScore(it) {
    return it ? it.r * 100 + it.v : -1;
  }

  function asleep() {
    return state.rate < 0.4;
  }

  function isBursting() {
    return state.burst > 0;
  }

  function comboCap() {
    return 40 + perkN('combo') * 20;
  }

  function comboBonus() {
    if (state.combo <= 0) return 1;
    return 1 + Math.min(state.combo, comboCap()) * 0.02;
  }

  function burstMulOf(combo) {
    return 1.2 + Math.min(Math.max(combo, 0), comboCap()) * 0.03;
  }

  function napMul() {
    return 1 + (2 + perkN('steady') * 0.6) * state.nap;
  }

  function napGain() {
    return (1 / 8) * (1 + perkN('steady') * 0.6) * (1 + gearMod('nap') / 100);
  }

  function damagePerHit() {
    var s = state.save;
    var base = 9 + s.up.claw * 4 + Math.floor((s.level - 1) * 1.2);
    base *= Math.pow(1.15, perkN('claw'));
    if (asleep()) base *= 0.5;
    if (isBursting()) base *= state.burstMul;
    base *= comboBonus();
    base *= soulMul() * (1 + gearMod('dmg') / 100);
    return Math.max(1, Math.round(base));
  }

  function attackInterval() {
    var s = state.save;
    var spd = (0.55 + s.up.speed * 0.06) * Math.pow(1.12, perkN('swift')) * (1 + gearMod('speed') / 100);
    var interval = 1.4 / (1 + state.rate * spd);
    if (isBursting()) interval *= 0.5;
    return clamp(interval, 0.12, 1.4);
  }

  function clickShare() {
    var total = state.keys + state.clicks;
    return total ? state.clicks / total : 0;
  }

  function critChance() {
    return clamp(0.05 + clickShare() * 0.35 + perkN('lucky') * 0.08 + gearMod('crit') / 100, 0.05, 0.9);
  }

  function critDamage() {
    return 2 + perkN('shriek') * 0.6;
  }

  function syncGain() {
    return state.rate * 2.2 * (1 + perkN('sync') * 0.4);
  }

  function hpOf(stage, boss) {
    var n = stage - 1;
    return Math.round((90 + 55 * n + 3.2 * n * n) * (boss ? 4 : 1));
  }

  function goldOf(stage, boss) {
    var g = (8 + stage * 3.2) * (boss ? 5 : 1);
    g = g * (1 + state.save.up.coin * 0.2) * Math.pow(1.3, perkN('greed'));
    g += perkN('fish') * 3;
    g *= soulMul() * (1 + gearMod('gold') / 100);
    return Math.round(g);
  }

  function expOf(stage, boss) {
    return Math.round((6 + stage * 2) * (boss ? 4 : 1));
  }

  function expNeed(level) {
    var n = level - 1;
    return Math.round(55 + 40 * n + 3 * n * n);
  }

  function realm() {
    var out = REALMS[0];
    for (var i = 0; i < REALMS.length; i++) {
      if (state.save.level >= REALMS[i].min) out = REALMS[i];
    }
    return out[state.lang] || out.zh;
  }

  function upgCost(item) {
    return item.base + item.step * (state.save.up[item.key] || 0);
  }

  /* =========================================================
     11. 战斗
     ========================================================= */

  function spawnFoe(keepHp) {
    var stage = state.save.stage;
    var boss = stage % 5 === 0;
    var list = boss ? BOSSES : FOES;
    var idx = boss ? Math.floor(stage / 5) - 1 : (stage - 1) % FOES.length;
    state.foe = list[((idx % list.length) + list.length) % list.length];
    state.isBoss = boss;
    state.hpMax = hpOf(stage, boss);
    state.hp = keepHp && state.save.hp > 0 ? clamp(state.save.hp, 1, state.hpMax) : state.hpMax;
    $('monster-name').textContent = state.foe[state.lang] || state.foe.zh;
    $('boss-tag').classList.toggle('hidden', !boss);
    if (!keepHp) {
      state.banner = {
        t: 1.25,
        max: 1.25,
        text: '第 ' + stage + ' 层',
        sub: boss ? (state.foe[state.lang] || state.foe.zh) : '',
        boss: boss
      };
    }
    state.bossTimer = 0;
    state.bossCharging = false;
    state.bossCharge = 0;
    paintCharge();
    paintHp();
  }

  function addParticles(x, y, n, colors) {
    for (var i = 0; i < n; i++) {
      state.particles.push({
        x: x,
        y: y,
        vx: (Math.random() - 0.5) * 46,
        vy: -Math.random() * 46 - 6,
        life: 0.35 + Math.random() * 0.4,
        size: Math.random() > 0.6 ? 2 : 1,
        c: colors[Math.floor(Math.random() * colors.length)]
      });
    }
  }

  function addFloat(text, x, y, color, big) {
    state.floats.push({ text: text, x: x, y: y, vy: -16, life: 0.85, c: color, big: !!big });
  }

  function strike() {
    var crit = Math.random() < critChance();
    var dmg = damagePerHit();
    if (!asleep() && state.nap > 0.02) {
      var nm = napMul();
      dmg = Math.round(dmg * nm);
      state.nap = 0;
      addFloat('憋劲 ×' + nm.toFixed(1), CAT_X - 6, GROUND - 44, '#2fae8c', true);
      addParticles(CAT_X + 4, GROUND - 20, 12, ['#2fae8c', '#baffe6', '#ffffff']);
    }
    dmg = Math.round(dmg * (crit ? critDamage() : 1));
    state.hp -= dmg;
    state.save.hp = Math.max(0, Math.round(state.hp));

    state.combo += 1;
    state.comboTimer = 1.6;
    state.catLunge = 0.12;
    state.atkAnim = 0.22;
    state.foeFlash = 0.07;
    state.foeKnock = 0.16;

    var p = pal();
    state.slashes.push({
      x: FOE_X + (Math.random() - 0.5) * 14,
      y: GROUND - 22 - Math.random() * 14,
      life: 0.16,
      max: 0.16,
      angle: -0.6 + Math.random() * 0.5,
      crit: crit
    });
    addFloat('-' + num(dmg), FOE_X + (Math.random() - 0.5) * 18, GROUND - 34, crit ? '#ff6b81' : p.ink, crit);
    addParticles(FOE_X + (Math.random() - 0.5) * 12, GROUND - 20, crit ? 8 : 4, ['#ffd166', '#ff8f6b', p.accent]);

    if (state.hp <= 0) {
      killFoe();
      return;
    }
    paintHp();
    paintCombo();
  }

  function killFoe() {
    var s = state.save;
    var gold = goldOf(s.stage, state.isBoss);
    var exp = expOf(s.stage, state.isBoss);
    s.gold += gold;
    s.exp += exp;
    s.kills += 1;

    addParticles(FOE_X, GROUND - 18, 22, ['#ffd166', '#ff8f6b', '#ffffff']);
    var wasBoss = state.isBoss;
    state.foeDeath = { t: 0.28, max: 0.28, foe: state.foe, col: (state.foe || FOES[0]).col, boss: wasBoss };
    addFloat('+' + num(gold) + 'G', FOE_X - 2, GROUND - 46, '#d9a23a', false);
    if (wasBoss) addFloat('第 ' + (s.stage + 1) + ' 层', CAT_X, GROUND - 50, '#7b6bd6', true);
    if (wasBoss) {
      state.particles.push({ x: FOE_X, y: GROUND - 16, vx: 0, vy: 0, life: 0.5, size: 6, c: '#ffffff' });
      dropGear(s.stage);
      if (s.dailyBoss !== state.today) {
        s.dailyBoss = state.today;
        s.souls += 1;
        showToast('今日首胜 · +1 命');
      }
    }

    var cleared = s.stage;
    if (cleared % 10 === 0 && cleared > s.mile) {
      s.mile = cleared;
      s.souls += 1;
      addFloat('里程 +1 命', CAT_X, GROUND - 72, '#b06ad0', true);
    }
    if (s.stage > s.best) s.best = s.stage;

    s.stage += 1;
    s.hp = 0;
    spawnFoe(false);
    levelCheck();
    addFloat('+' + num(gold), FOE_X, GROUND - 40, '#3fae7c');
    render();
    queueSave();

    if (wasBoss) openPerks();
  }

  function levelCheck() {
    var s = state.save;
    var need = expNeed(s.level);
    var guard = 0;
    while (s.exp >= need && guard < 200) {
      s.exp -= need;
      s.level += 1;
      need = expNeed(s.level);
      guard += 1;
    }
    if (guard > 0) showToast(fill(t('levelUp'), { realm: realm(), lv: s.level }));
  }

  /* =========================================================
     12. 词条选择
     ========================================================= */

  function openPerks() {
    var pool = PERKS.slice();
    var picks = [];
    for (var i = 0; i < 3 && pool.length; i++) {
      picks.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
    }
    var host = $('perk-list');
    host.innerHTML = '';
    picks.forEach(function (perk) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'perk-card';

      var already = perkN(perk.id);
      if (already > 0) btn.className = 'perk-card owned';

      var mark = document.createElement('span');
      mark.className = 'perk-mark';
      mark.textContent = perk.mark;

      var body = document.createElement('span');
      body.className = 'perk-text';
      var name = document.createElement('span');
      name.className = 'perk-name';
      name.textContent = perk[state.lang] || perk.zh;
      var desc = document.createElement('span');
      desc.className = 'perk-desc';
      desc.textContent = state.lang === 'zh' ? perk.dzh : perk.den;
      var lvl = document.createElement('span');
      lvl.className = 'perk-lv';
      lvl.textContent = already > 0 ? '已有 ×' + already : 'NEW';
      body.appendChild(name);
      body.appendChild(desc);
      body.appendChild(lvl);

      btn.appendChild(mark);
      btn.appendChild(body);
      btn.addEventListener('click', function () {
        pickPerk(perk);
      });
      host.appendChild(btn);
    });
    $('perk-layer').classList.remove('hidden');
    state.paused = true;
  }

  function pickPerk(perk) {
    state.save.perks[perk.id] = (state.save.perks[perk.id] || 0) + 1;
    $('perk-layer').classList.add('hidden');
    state.paused = false;
    showToast(fill(t('perkGet'), { name: perk[state.lang] || perk.zh }));
    render();
    queueSave();
  }

  /* =========================================================
     13. 同频爆发
     ========================================================= */

  function tryBurst() {
    if (state.sync < 100 || isBursting()) return;
    var used = Math.min(state.combo, comboCap());
    state.burstMul = burstMulOf(used);
    state.combo = 0;
    state.comboTimer = 0;
    state.sync = 0;
    state.burst = 6;
    state.shake = 3;
    $('burst-banner').textContent = '同频爆发 ×' + state.burstMul.toFixed(1);
    $('burst-veil').classList.remove('hidden');
    $('burst-banner').classList.remove('hidden');
    addParticles(CAT_X + 10, GROUND - 20, 26, ['#ffd166', '#ff8f6b', '#ffffff']);
    addFloat('吃掉 ' + used + ' 连击', CAT_X - 4, GROUND - 40, '#ff8f6b', true);
    paintCombo();
    paintSync();
  }

  /* =========================================================
     13.5 首领蓄力（可被打断的一击）
     ========================================================= */

  function startBossCharge() {
    state.bossCharging = true;
    state.bossCharge = BOSS_WINDOW;
    paintCharge();
  }

  function resolveBossCharge() {
    state.bossCharging = false;
    state.bossCharge = 0;
    state.bossTimer = 0;
    paintCharge();
    if (state.combo >= 8) {
      var bonus = Math.round(goldOf(state.save.stage, true) * 0.6);
      state.save.gold += bonus;
      state.sync = Math.min(100, state.sync + 25);
      addFloat('打断 +' + num(bonus) + 'G', FOE_X, GROUND - 44, '#3fae7c', true);
      addParticles(FOE_X, GROUND - 20, 16, ['#ffd166', '#ffffff']);
      paintSync();
      render();
    } else {
      var lose = Math.floor(state.save.gold * 0.1);
      state.save.gold = Math.max(0, state.save.gold - lose);
      state.combo = 0;
      state.comboTimer = 0;
      state.foeFlash = 0.2;
      state.shake = 2.5;
      state.sadTimer = 1.6;
      addFloat('节奏被击碎 -' + num(lose) + 'G', FOE_X, GROUND - 44, '#ff6b81', true);
      addParticles(FOE_X, GROUND - 20, 18, ['#ff6b81', '#ffb057']);
      paintCombo();
      render();
    }
  }

  function endBurst() {
    $('burst-veil').classList.add('hidden');
    $('burst-banner').classList.add('hidden');
  }

  /* =========================================================
     14. 主循环
     ========================================================= */

  function loop() {
    state.raf = window.requestAnimationFrame(loop);
    var now = nowMs();
    var dt = state.lastTick ? (now - state.lastTick) / 1000 : 0.05;
    state.lastTick = now;
    dt = clamp(dt, 0, 0.25);
    state.time = now / 1000;

    if (state.catLunge > 0) state.catLunge -= dt;
    if (state.atkAnim > 0) state.atkAnim -= dt;
    if (state.foeKnock > 0) state.foeKnock -= dt;
    if (state.foeFlash > 0) state.foeFlash -= dt;
    if (state.sadTimer > 0) state.sadTimer -= dt;
    if (state.banner) {
      state.banner.t -= dt;
      if (state.banner.t <= 0) state.banner = null;
    }
    if (state.foeDeath) {
      state.foeDeath.t -= dt;
      if (state.foeDeath.t <= 0) state.foeDeath = null;
    }
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 12);

    if (!state.paused && now - state.lastActivityAt > 4000 && state.rate > 0) {
      state.rate = Math.max(0, state.rate - (state.rate * dt) / 2.2);
      paintInput();
    }

    if (!state.paused && !document.hidden) {
      if (state.comboTimer > 0) {
        state.comboTimer -= dt;
        if (state.comboTimer <= 0) {
          state.combo = 0;
          paintCombo();
        }
      }

      if (isBursting()) {
        state.burst -= dt;
        if (state.burst <= 0) {
          state.burst = 0;
          endBurst();
        }
      } else if (state.sync < 100) {
        state.sync = Math.min(100, state.sync + syncGain() * dt);
      }
      paintSync();

      if (asleep() && !isBursting()) {
        state.nap = Math.min(1, state.nap + napGain() * dt);
      }

      if (state.isBoss) {
        if (state.bossCharging) {
          state.bossCharge -= dt;
          paintCharge();
          if (state.bossCharge <= 0) resolveBossCharge();
        } else {
          state.bossTimer += dt;
          if (state.bossTimer >= 8) startBossCharge();
        }
      } else if (state.bossCharging) {
        state.bossCharging = false;
        paintCharge();
      }

      if (state.isBoss && perkN('iron') === 0 && state.combo === 0 && state.hp < state.hpMax) {
        state.hp = Math.min(state.hpMax, state.hp + state.hpMax * 0.018 * dt);
        paintHp();
      }

      state.attackAcc += dt / attackInterval();
      if (state.attackAcc >= 1) {
        state.attackAcc = 0;
        strike();
      }
    }

    var i;
    for (i = state.particles.length - 1; i >= 0; i--) {
      var p = state.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        state.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 130 * dt;
    }
    for (i = state.floats.length - 1; i >= 0; i--) {
      var f = state.floats[i];
      f.life -= dt;
      if (f.life <= 0) {
        state.floats.splice(i, 1);
        continue;
      }
      f.y += f.vy * dt;
      f.vy *= 0.92;
    }
    for (i = state.slashes.length - 1; i >= 0; i--) {
      state.slashes[i].life -= dt;
      if (state.slashes[i].life <= 0) state.slashes.splice(i, 1);
    }

    paintRhythm();
    renderScene();
  }

  /* =========================================================
     15. DOM 渲染
     ========================================================= */

  function paintHp() {
    var pct = clamp((state.hp / state.hpMax) * 100, 0, 100);
    $('hp-fill').style.width = pct + '%';
    $('hp-text').textContent = num(Math.max(0, state.hp)) + ' / ' + num(state.hpMax);
  }

  function paintCombo() {
    var box = $('combo');
    if (state.combo >= 3) {
      box.classList.remove('hidden');
      $('combo-num').textContent = state.combo;
      box.classList.add('hot');
      window.setTimeout(function () {
        box.classList.remove('hot');
      }, 160);
    } else {
      box.classList.add('hidden');
    }
  }

  function paintSync() {
    var pct = isBursting() ? ((6 - state.burst) / 6) * 100 : state.sync;
    var el = $('sync-fill');
    el.style.width = clamp(pct, 0, 100) + '%';
    el.classList.toggle('full', state.sync >= 100 && !isBursting());
    var btn = $('burst-btn');
    btn.disabled = !(state.sync >= 100) || isBursting();
    if (isBursting()) btn.textContent = '×' + state.burstMul.toFixed(1);
    else if (state.sync >= 100) btn.textContent = '爆发 ×' + burstMulOf(state.combo).toFixed(1);
    else btn.textContent = '蓄 ' + Math.floor(state.sync) + '%';
  }

  function paintCharge() {
    var tag = $('charge-tag');
    if (!tag) return;
    if (state.bossCharging) {
      tag.classList.remove('hidden');
      tag.textContent = '蓄力 ' + state.bossCharge.toFixed(1);
    } else {
      tag.classList.add('hidden');
    }
  }

  function buildHours() {
    var host = $('hours');
    if (!host) return;
    host.innerHTML = '';
    state.hourBars = [];
    for (var i = 0; i < 24; i++) {
      var bar = document.createElement('i');
      host.appendChild(bar);
      state.hourBars.push(bar);
    }
    paintHours();
  }

  function paintHours() {
    if (!state.hourBars.length) return;
    var data = state.hourly || [];
    var max = 1;
    for (var i = 0; i < 24; i++) max = Math.max(max, data[i] || 0);
    var peak = 0;
    var peakAt = 0;
    var nowH = new Date().getHours();
    for (i = 0; i < 24; i++) {
      var v = data[i] || 0;
      if (v > peak) {
        peak = v;
        peakAt = i;
      }
      var bar = state.hourBars[i];
      bar.style.height = Math.round((v / max) * 100) + '%';
      bar.classList.toggle('peak', v === peak && peak > 0);
      bar.classList.toggle('now', i === nowH);
    }
    var el = $('hour-peak');
    if (el) el.textContent = num(peak);
    var lbl = $('hour-peak-at');
    if (lbl) lbl.textContent = peak > 0 ? peakAt + ':00' : '--';
  }

  function paintRhythm() {
    var box = $('rhythm');
    if (!box) return;
    var on = state.combo >= 3 && state.comboTimer > 0 && !isBursting();
    box.classList.toggle('hidden', !on);
    if (on) $('rhythm-fill').style.width = clamp((state.comboTimer / 1.6) * 100, 0, 100) + '%';
  }

  function paintInput() {
    $('meter-fill').style.width = clamp((state.rate / 10) * 100, 0, 100) + '%';
    $('rate-value').textContent = state.rate.toFixed(1);
    $('hud-rate').textContent = state.rate.toFixed(1);
    $('mini-keys').textContent = num(state.keys);
    $('mini-clicks').textContent = num(state.clicks);
    $('mini-crit').textContent = Math.round(critChance() * 100) + '%';
    $('stat-dmg').textContent = num(damagePerHit());
    $('stat-speed').textContent = (1 / attackInterval()).toFixed(1);
  }

  function buildUpgrades() {
    var host = $('upgrades');
    host.innerHTML = '';
    state.upgRows = [];
    UPGRADES.forEach(function (item) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'upg';

      var icon = document.createElement('span');
      icon.className = 'upg-icon';
      icon.textContent = item.icon;

      var body = document.createElement('span');
      body.className = 'upg-body';
      var title = document.createElement('span');
      title.className = 'upg-title';
      var name = document.createElement('span');
      var lv = document.createElement('span');
      lv.className = 'upg-lv';
      title.appendChild(name);
      title.appendChild(lv);
      var desc = document.createElement('span');
      desc.className = 'upg-desc';
      body.appendChild(title);
      body.appendChild(desc);

      var tail = document.createElement('span');
      tail.className = 'upg-tail';
      var preview = document.createElement('span');
      preview.className = 'upg-prev';
      var cost = document.createElement('span');
      cost.className = 'upg-cost';
      tail.appendChild(preview);
      tail.appendChild(cost);

      btn.appendChild(icon);
      btn.appendChild(body);
      btn.appendChild(tail);
      btn.addEventListener('click', function () {
        buy(item);
      });
      host.appendChild(btn);
      state.upgRows.push({ item: item, btn: btn, name: name, lv: lv, desc: desc, cost: cost, prev: preview });
    });
  }

  function upgPreviewOf(item) {
    var lv = state.save.up[item.key] || 0;
    var a, b;
    if (item.key === 'claw') {
      a = damagePerHit();
      state.save.up.claw = lv + 1;
      b = damagePerHit();
      state.save.up.claw = lv;
      return num(Math.round(a)) + ' → ' + num(Math.round(b));
    }
    if (item.key === 'speed') {
      a = 1 / attackInterval();
      state.save.up.speed = lv + 1;
      b = 1 / attackInterval();
      state.save.up.speed = lv;
      return a.toFixed(1) + ' → ' + b.toFixed(1);
    }
    return '+' + lv * 20 + '% → +' + (lv + 1) * 20 + '%';
  }

  function buy(item) {
    var price = upgCost(item);
    if (state.save.gold < price) return;
    state.save.gold -= price;
    state.save.up[item.key] = (state.save.up[item.key] || 0) + 1;
    render();
    queueSave();
  }

  /* =========================================================
     15b. 元进度：行囊 / 九条命
     ========================================================= */

  function pickWeighted(list) {
    var r = Math.random();
    var acc = 0;
    for (var i = 0; i < list.length; i++) {
      acc += list[i].w;
      if (r <= acc) return i;
    }
    return 0;
  }

  function rollGear(stage) {
    var ri = pickWeighted(RARITY);
    var slot = GEAR_SLOTS[Math.floor(Math.random() * GEAR_SLOTS.length)];
    var af = AFFIXES[Math.floor(Math.random() * AFFIXES.length)];
    var v = Math.round((2 + stage * 0.32) * RARITY[ri].mul);
    return { slot: slot.id, r: ri, a: af.id, v: clamp(v, 1, 999) };
  }

  function affixText(id, v) {
    var af = AFFIXES[0];
    for (var i = 0; i < AFFIXES.length; i++) if (AFFIXES[i].id === id) af = AFFIXES[i];
    return '+' + v + '% ' + (state.lang === 'zh' ? af.zh : af.en);
  }

  function dropGear(stage) {
    var s = state.save;
    var it = rollGear(stage);
    var prev = s.gear[it.slot];
    var rar = RARITY[it.r];
    if (gearScore(it) > gearScore(prev)) {
      s.gear[it.slot] = { r: it.r, a: it.a, v: it.v };
      showToast((state.lang === 'zh' ? '' : '') + rar.zh + ' ' + slotName(it.slot) + ' ' + affixText(it.a, it.v));
      addFloat(slotName(it.slot) + ' ' + affixText(it.a, it.v), CAT_X, GROUND - 60, rar.c, true);
      return true;
    }
    var gold = Math.round(30 + stage * 5 + it.r * 40);
    s.gold += gold;
    addFloat('+' + num(gold) + 'G', FOE_X, GROUND - 52, '#d9a23a', false);
    return false;
  }

  function slotName(id) {
    for (var i = 0; i < GEAR_SLOTS.length; i++) {
      if (GEAR_SLOTS[i].id === id) return state.lang === 'zh' ? GEAR_SLOTS[i].zh : GEAR_SLOTS[i].en;
    }
    return id;
  }

  function soulsFor(stage) {
    var deep = Math.max(stage, state.save.best || 1);
    return Math.max(1, Math.floor(deep / 10));
  }

  function doRebirth() {
    var s = state.save;
    if (s.stage < 30) return;
    var gain = soulsFor(s.stage);
    s.souls += gain;
    s.rebirths += 1;
    s.best = Math.max(s.best, s.stage);
    s.level = 1;
    s.exp = 0;
    s.gold = 0;
    s.stage = 1;
    s.hp = 0;
    s.kills = s.kills;
    s.up = { claw: 0, speed: 0, coin: 0 };
    s.perks = {};
    s.mile = 0;
    state.combo = 0;
    spawnFoe(false);
    render();
    queueSave();
    showToast('转生 · 得 ' + gain + ' 命');
  }

  function paintGear() {
    var row = $('gear-row');
    if (!row) return;
    var s = state.save;
    var html = '';
    for (var i = 0; i < GEAR_SLOTS.length; i++) {
      var slot = GEAR_SLOTS[i];
      var it = s.gear[slot.id];
      var name = state.lang === 'zh' ? slot.zh : slot.en;
      if (!it) {
        html += '<div class="gear-card empty"><i class="gear-ic">' + name.charAt(0) + '</i><b>' + name + '</b><span>空</span></div>';
      } else {
        html += '<div class="gear-card r' + it.r + '"><i class="gear-ic">' + name.charAt(0) + '</i><b>' + name + '</b><span>' + affixText(it.a, it.v) + '</span></div>';
      }
    }
    row.innerHTML = html;
  }

  function paintSoul() {
    var s = state.save;
    var button = $('btn-rebirth');
    if (!button) return;
    var gain = soulsFor(s.stage);
    $('soul-count').textContent = s.souls;
    $('soul-bonus').textContent = '+' + Math.round(s.souls * SOUL_RATE * 100) + '%';
    $('soul-rebirth').textContent = s.rebirths;
    $('soul-best').textContent = s.best;
    var ok = s.stage >= 30;
    button.disabled = !ok;
    button.textContent = ok ? '转生 · 得 ' + gain + ' 命' : '转生';
    $('soul-note').textContent = ok
      ? '当前第 ' + s.stage + ' 层 · 转生后回到第 1 层'
      : '突破第 30 层后可转生（按最深 ' + s.best + ' 层结算）';
  }

  function render() {
    var s = state.save;
    var need = expNeed(s.level);
    document.body.setAttribute('data-theme', state.theme);

    $('hud-stage').textContent = s.stage;
    $('hud-realm').textContent = realm();
    $('hud-gold').textContent = num(s.gold);
    $('hud-kills').textContent = num(s.kills);
    $('hud-souls').textContent = s.souls;
    $('stat-gold').textContent = num(s.gold);
    $('stat-perks').textContent = Object.keys(s.perks).reduce(function (a, k) {
      return a + s.perks[k];
    }, 0);
    $('exp-lv').textContent = 'LV.' + s.level;
    $('exp-num').textContent = num(s.exp) + '/' + num(need);
    $('exp-fill').style.width = clamp((s.exp / need) * 100, 0, 100) + '%';

    var quotes = t('quotes');
    $('quote').textContent = quotes[s.stage % quotes.length];

    state.upgRows.forEach(function (row) {
      var item = row.item;
      var price = upgCost(item);
      row.name.textContent = item[state.lang] || item.zh;
      row.lv.textContent = 'Lv.' + (s.up[item.key] || 0);
      row.desc.textContent = state.lang === 'zh' ? item.dzh : item.den;
      row.btn.disabled = s.gold < price;
      row.btn.classList.toggle('cheap', s.gold >= price);
      row.cost.textContent = 'G' + num(price);
      if (row.prev) row.prev.textContent = upgPreviewOf(item);
    });

    var dots = document.querySelectorAll('.theme-dot');
    for (var d = 0; d < dots.length; d++) {
      dots[d].classList.toggle('active', dots[d].getAttribute('data-theme-pick') === state.theme);
    }

    paintHp();
    paintInput();
    paintSync();
    paintCombo();
    paintGear();
    paintSoul();
  }

  /* =========================================================
     16. 读取键鼠统计
     ========================================================= */

  function applyDay(day) {
    if (!day) return;
    if (day.date && day.date !== state.today) {
      state.today = day.date;
      state.keys = 0;
      state.clicks = 0;
      state.lastTotal = null;
    }
    var keys = day.totalKeys || 0;
    var clicks = day.totalClicks || 0;
    var total = keys + clicks;
    var now = nowMs();

    if (state.lastTotal === null) {
      state.lastTotal = total;
      state.lastSampleAt = now;
    } else {
      var dt = (now - state.lastSampleAt) / 1000;
      if (dt >= 0.5) {
        var delta = Math.max(0, total - state.lastTotal);
        state.rate = state.rate * 0.65 + (delta / dt) * 0.35;
        state.lastTotal = total;
        state.lastSampleAt = now;
        if (delta > 0) {
          state.lastActivityAt = now;
          var kpm = Math.round(state.rate * 60);
          if (kpm > state.peakKpm) {
            state.peakKpm = kpm;
            if (state.save) state.save.peakKpm = kpm;
          }
        }
      }
    }

    if (day.hourlyKeys && day.hourlyKeys.length) {
      state.hourly = day.hourlyKeys.slice(0, 24);
      paintHours();
    }
    state.keys = keys;
    state.clicks = clicks;
    if (state.save) state.save.dayKeys = keys;
    paintInput();
  }

  function pullActivity() {
    if (!window.KuroSkill || !window.KuroSkill.activity) return;
    window.KuroSkill.activity.getDay(state.today).then(applyDay).catch(function () {});
  }

  /* =========================================================
     17. 存档
     ========================================================= */

  function queueSave() {
    if (!window.KuroSkill || !window.KuroSkill.storage) return;
    if (state.saveTimer) window.clearTimeout(state.saveTimer);
    state.saveTimer = window.setTimeout(function () {
      state.saveTimer = 0;
      persistNow();
    }, 1500);
  }

  function persistNow() {
    if (!window.KuroSkill || !window.KuroSkill.storage || !state.save) return;
    state.save.lastSeen = nowMs();
    state.save.hp = Math.max(0, Math.round(state.hp));
    state.save.theme = state.theme;
    state.save.peakKpm = state.peakKpm;
    window.KuroSkill.storage.set(SAVE_KEY, state.save).catch(function () {});
  }

  function sanitize(raw) {
    var base = newSave();
    if (!raw || typeof raw !== 'object') return base;
    base.level = clamp(parseInt(raw.level, 10) || 1, 1, 9999);
    base.exp = Math.max(0, parseInt(raw.exp, 10) || 0);
    base.gold = Math.max(0, parseInt(raw.gold, 10) || 0);
    base.stage = clamp(parseInt(raw.stage, 10) || 1, 1, 9999);
    base.kills = Math.max(0, parseInt(raw.kills, 10) || 0);
    base.hp = Math.max(0, parseInt(raw.hp, 10) || 0);
    base.theme = PAL[raw.theme] ? raw.theme : 'ink';
    base.peakKpm = Math.max(0, parseInt(raw.peakKpm, 10) || 0);
    base.souls = Math.max(0, parseInt(raw.souls, 10) || 0);
    base.rebirths = Math.max(0, parseInt(raw.rebirths, 10) || 0);
    base.best = clamp(parseInt(raw.best, 10) || base.stage, 1, 9999);
    base.mile = Math.max(0, parseInt(raw.mile, 10) || 0);
    base.dailyBoss = typeof raw.dailyBoss === 'string' ? raw.dailyBoss : '';
    if (raw.gear && typeof raw.gear === 'object') {
      GEAR_SLOTS.forEach(function (slot) {
        var it = raw.gear[slot.id];
        if (!it || typeof it !== 'object') return;
        var r = clamp(parseInt(it.r, 10) || 0, 0, 2);
        var v = clamp(parseInt(it.v, 10) || 0, 0, 999);
        var a = String(it.a || 'gold');
        var ok = false;
        for (var i = 0; i < AFFIXES.length; i++) if (AFFIXES[i].id === a) ok = true;
        if (ok && v > 0) base.gear[slot.id] = { r: r, a: a, v: v };
      });
    }
    base.today = typeof raw.today === 'string' ? raw.today : todayStr();
    base.dayKeys = Math.max(0, parseInt(raw.dayKeys, 10) || 0);
    if (raw.up && typeof raw.up === 'object') {
      base.up.claw = clamp(parseInt(raw.up.claw, 10) || 0, 0, 9999);
      base.up.speed = clamp(parseInt(raw.up.speed, 10) || 0, 0, 9999);
      base.up.coin = clamp(parseInt(raw.up.coin, 10) || 0, 0, 9999);
    }
    if (raw.perks && typeof raw.perks === 'object') {
      base.perks = {};
      PERKS.forEach(function (perk) {
        var v = parseInt(raw.perks[perk.id], 10) || 0;
        if (v > 0) base.perks[perk.id] = clamp(v, 0, 999);
      });
    }
    return base;
  }

  /* =========================================================
     18. 猫咪形象
     ========================================================= */

  function refreshCat() {
    if (!window.KuroSkill || !window.KuroSkill.pet) return Promise.resolve();
    return window.KuroSkill.pet
      .captureSnapshot({ pose: 'current', width: 720, height: 720 })
      .then(function (res) {
        if (res && res.dataUrl) {
          state.catUrl = res.dataUrl;
          prepareCatPixels();
        }
      })
      .catch(function () {});
  }

  /* =========================================================
     19. 导出 1080×1440 像素战绩卡
     ========================================================= */

  function drawCard(catImg) {
    var W = 1080;
    var H = 1440;
    var p = pal();
    var s = state.save;
    var cv = document.createElement('canvas');
    cv.width = W;
    cv.height = H;
    var g = cv.getContext('2d');
    g.imageSmoothingEnabled = false;

    function R(x, y, w, h, c) {
      g.fillStyle = c;
      g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
    }

    function frame(x, y, w, h, c, th) {
      var step = 16;
      for (var i = 0; i < w; i += step * 2) {
        R(x + i, y, Math.min(step, w - i), th);
        R(x, y, th, th);
        R(x + i, y + h - th, Math.min(step, w - i), th);
      }
      for (var j = 0; j < h; j += step * 2) {
        R(x, y + j, th, Math.min(step, h - j));
        R(x + w - th, y + j, th, Math.min(step, h - j));
      }
      g.fillStyle = c;
    }

    // 天空渐变
    var grd = g.createLinearGradient(0, 0, 0, H);
    grd.addColorStop(0, p.sky[0]);
    grd.addColorStop(0.5, p.sky[1]);
    grd.addColorStop(1, p.sky[2]);
    g.fillStyle = grd;
    g.fillRect(0, 0, W, H);
    // 草地
    R(0, Math.round(H * 0.885), W, H, p.ground);
    R(0, Math.round(H * 0.885), W, 6, p.groundLit);
    ell(140, Math.round(H * 0.885) + 8, 240, 24, p.farLit);
    ell(580, Math.round(H * 0.885) + 6, 250, 26, p.far);
    // 樱花点缀
    for (var i = 0; i < 90; i++) {
      R((i * 97 + 31) % W, (i * 53 + 17) % Math.round(H * 0.7), 3, 3, p.blossomLit);
    }

    // 外框：厚色边 + 白色内衬
    var fs = 12;
    var bx0 = 26;
    var by0 = 26;
    var bw = W - 52;
    var bh = H - 52;
    R(bx0, by0, bw, fs, p.accent);
    R(bx0, by0 + bh - fs, bw, fs, p.accent);
    R(bx0, by0, fs, bh, p.accent);
    R(bx0 + bw - fs, by0, fs, bh, p.accent);
    var is = 10;
    R(bx0 + fs, by0 + fs, bw - fs * 2, is, '#ffffff');
    R(bx0 + fs, by0 + bh - fs - is, bw - fs * 2, is, '#ffffff');
    R(bx0 + fs, by0 + fs, is, bh - fs * 2, '#ffffff');
    R(bx0 + bw - fs - is, by0 + fs, is, bh - fs * 2, '#ffffff');

    g.textAlign = 'center';
    g.fillStyle = p.accent;
    g.font = 'bold 42px ui-monospace, monospace';
    g.fillText('KUROCAT', W / 2, 136);
    g.fillStyle = p.dim;
    g.font = 'bold 22px ui-monospace, monospace';
    g.fillText(t('cardTitle'), W / 2, 176);

    g.fillStyle = p.dim;
    g.font = 'bold 22px ui-monospace, monospace';
    g.fillText(t('cardFloor'), W / 2, 270);

    g.fillStyle = p.ink;
    g.font = 'bold 110px ui-monospace, monospace';
    g.fillText(state.lang === 'zh' ? '第 ' + s.stage + ' 层' : 'FLOOR ' + s.stage, W / 2, 372);

    var box = 336;
    var bx = W / 2 - box / 2;
    var by = 424;
    R(bx - 10, by - 10, box + 20, box + 20, p.accent);
    R(bx, by, box, box, '#fffdf8');
    if (catImg) {
      var tmp = document.createElement('canvas');
      tmp.width = 36;
      tmp.height = 36;
      var tc = tmp.getContext('2d');
      var kk = Math.max(36 / catImg.width, 36 / catImg.height);
      tc.drawImage(catImg, (36 - catImg.width * kk) / 2, (36 - catImg.height * kk) / 2, catImg.width * kk, catImg.height * kk);
      g.imageSmoothingEnabled = false;
      g.drawImage(tmp, bx, by, box, box);
    } else {
      drawCardCat(R, bx, by, box, p.accent);
    }

    g.fillStyle = p.ink;
    g.font = 'bold 44px ui-monospace, monospace';
    g.fillText(state.catName || (state.lang === 'zh' ? '小黑' : 'Kuro'), W / 2, 838);

    g.fillStyle = p.accent;
    g.font = 'bold 26px ui-monospace, monospace';
    g.fillText(realm() + ' · LV.' + s.level, W / 2, 882);

    var cw = 438;
    var chh = 128;
    var gap = 24;
    var sx0 = W / 2 - cw - gap / 2;
    var sy0 = 936;
    var cells = [
      { k: t('cardKeys'), v: num(state.keys || s.dayKeys || 0) },
      { k: t('cardPeak'), v: Math.max(state.peakKpm || 0, Math.round((state.rate || 0) * 60)) + ' KPM' },
      { k: t('cardKills'), v: num(s.kills) },
      { k: t('cardCrit'), v: Math.round(critChance() * 100) + '%' }
    ];
    for (var c = 0; c < 4; c++) {
      var cx = sx0 + (c % 2) * (cw + gap);
      var cy = sy0 + Math.floor(c / 2) * (chh + gap);
      R(cx, cy, cw, chh, '#ffffff');
      R(cx, cy, cw, 3, p.line);
      R(cx, cy + chh - 4, cw, 4, p.line);
      R(cx, cy, 4, chh, p.line);
      R(cx + cw - 4, cy, 4, chh, p.line);
      g.textAlign = 'left';
      g.fillStyle = p.dim;
      g.font = 'bold 20px ui-monospace, monospace';
      g.fillText(cells[c].k, cx + 24, cy + 44);
      g.fillStyle = p.ink;
      g.font = 'bold 40px ui-monospace, monospace';
      g.fillText(cells[c].v, cx + 24, cy + 96);
    }

    g.textAlign = 'center';
    g.fillStyle = p.dim;
    g.font = 'bold 26px ui-monospace, monospace';
    g.fillText(fill(t('cardQuote'), { k: num(state.keys || s.dayKeys || 0), n: s.stage }), W / 2, 1306);

    g.fillStyle = p.accent;
    g.font = 'bold 22px ui-monospace, monospace';
    g.fillText(t('cardFoot'), W / 2, 1360);

    return cv.toDataURL('image/png');
  }

  function drawCardCat(R, bx, by, box, accent) {
    var U = box / 24;
    var OL = '#8a6a58';
    var BD = '#ffc98f';
    var LT = '#ffe6c4';
    function Q(x, y, w, h, c) {
      R(bx + x * U, by + y * U, w * U, h * U, c);
    }
    // 耳朵：阶梯三角
    for (var i = 0; i < 4; i++) {
      Q(6 - i, 3 + i, 2 + i * 2, 1, OL);
      Q(18 - i, 3 + i, 2 + i * 2, 1, OL);
    }
    for (var j = 1; j < 4; j++) {
      Q(7 - j, 3 + j, Math.max(1, j * 2), 1, BD);
      Q(18 - j, 3 + j, Math.max(1, j * 2), 1, BD);
    }
    Q(5, 7, 2, 2, '#d79bb0');
    Q(17, 7, 2, 2, '#d79bb0');
    // 头
    Q(5, 6, 14, 14, OL);
    Q(4, 8, 16, 10, OL);
    Q(6, 7, 12, 12, BD);
    Q(5, 9, 14, 8, BD);
    Q(6, 7, 5, 2, LT);
    // 眼睛
    Q(7, 11, 3, 4, accent);
    Q(14, 11, 3, 4, accent);
    Q(7, 11, 1, 1, '#ffffff');
    Q(14, 11, 1, 1, '#ffffff');
    // 鼻与嘴
    Q(11, 15, 2, 1, '#d79bb0');
    Q(12, 16, 1, 1, OL);
    Q(10, 17, 2, 1, OL);
    Q(13, 17, 2, 1, OL);
    // 胡须
    Q(2, 13, 3, 1, '#c9a98f');
    Q(1, 15, 4, 1, '#c9a98f');
    Q(19, 13, 3, 1, '#c9a98f');
    Q(19, 15, 4, 1, '#c9a98f');
    // 肩与地影
    Q(3, 20, 18, 4, OL);
    Q(4, 20, 16, 3, BD);
    Q(9, 20, 6, 2, LT);
    Q(4, 23, 16, 1, 'rgba(140,110,100,0.35)');
  }

  function loadImage(src) {
    return new Promise(function (resolve) {
      if (!src) return resolve(null);
      var img = new Image();
      img.onload = function () {
        resolve(img);
      };
      img.onerror = function () {
        resolve(null);
      };
      img.src = src;
    });
  }

  function exportCard(mode) {
    if (!window.KuroSkill || !window.KuroSkill.image) {
      showToast(t('exportNone'));
      return Promise.resolve();
    }
    return loadImage(state.catUrl)
      .then(function (img) {
        var dataUrl = drawCard(img);
        if (mode === 'copy') {
          return window.KuroSkill.image.copyPng(dataUrl).then(function () {
            showToast(t('copied'));
          });
        }
        var name = 'kurocat-sync-floor-' + state.save.stage + '.png';
        return window.KuroSkill.image.savePng(dataUrl, name).then(function (res) {
          var path = res && (res.path || res.filePath) ? res.path || res.filePath : name;
          showToast(fill(t('saved'), { p: path }));
        });
      })
      .catch(function () {});
  }

  /* =========================================================
     20. 提示
     ========================================================= */

  function showToast(msg) {
    var bar = $('toast');
    if (!bar) return;
    bar.textContent = msg;
    bar.classList.remove('hidden');
    if (state.toastTimer) window.clearTimeout(state.toastTimer);
    state.toastTimer = window.setTimeout(function () {
      bar.classList.add('hidden');
    }, 3600);
  }

  /* =========================================================
     21. 装配
     ========================================================= */

  function bindEvents() {
    $('btn-copy').addEventListener('click', function () {
      exportCard('copy');
    });
    $('btn-save').addEventListener('click', function () {
      exportCard('save');
    });
    $('burst-btn').addEventListener('click', tryBurst);
    var rb = $('btn-rebirth');
    if (rb) rb.addEventListener('click', doRebirth);

    var tabs = document.querySelectorAll('.tab');
    for (var t = 0; t < tabs.length; t++) {
      tabs[t].addEventListener('click', function (ev) {
        var want = ev.currentTarget.getAttribute('data-tab');
        for (var k = 0; k < tabs.length; k++) {
          tabs[k].classList.toggle('active', tabs[k] === ev.currentTarget);
        }
        var pages = document.querySelectorAll('.tabpage');
        for (var q = 0; q < pages.length; q++) {
          pages[q].classList.toggle('hidden', pages[q].getAttribute('data-page') !== want);
        }
      });
    }

    var dots = document.querySelectorAll('.theme-dot');
    for (var i = 0; i < dots.length; i++) {
      dots[i].addEventListener('click', function (ev) {
        var pick = ev.currentTarget.getAttribute('data-theme-pick');
        if (!PAL[pick]) return;
        state.theme = pick;
        render();
        queueSave();
      });
    }

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) persistNow();
      else pullActivity();
    });
    window.addEventListener('beforeunload', function () {
      persistNow();
    });
  }

  function start() {
    window.addEventListener('resize', function () {
      if (state.resizeTimer) window.clearTimeout(state.resizeTimer);
      state.resizeTimer = window.setTimeout(function () {
        fitStage();
        renderScene();
      }, 120);
    });
    state.lastTick = nowMs();
    state.raf = window.requestAnimationFrame(loop);
    state.pollTimer = window.setInterval(pullActivity, POLL_MS);
  }

  function fitStage() {
    var el = $('stage');
    if (!el) return;
    var dpr = Math.max(1, window.devicePixelRatio || 1);
    var box = (el.parentNode ? el.parentNode.clientWidth : 420) || 420;
    var k = Math.round((box * dpr) / CW);
    k = Math.max(1, Math.min(k, 8));
    el.width = CW * k;
    el.height = CH * k;
    var cssW = Math.min(box, (CW * k) / dpr);
    el.style.width = cssW + 'px';
    el.style.height = (cssW * CH) / CW + 'px';
    el.style.margin = '0 auto';
    C = el.getContext('2d');
    C.imageSmoothingEnabled = false;
    C.setTransform(k, 0, 0, k, 0, 0);
    state.k = k;
  }

  function bootstrap() {
    fitStage();

    state.save = newSave();
    state.today = todayStr();
    buildUpgrades();
    buildHours();
    bindEvents();
    spawnFoe(false);
    render();
    renderScene();

    if (!window.KuroSkill) {
      // 预览模式：无宿主时给一组演示数值，方便调试与截图
      state.save.level = 6;
      state.save.exp = 96;
      state.save.gold = 480;
      state.save.kills = 41;
      state.save.up.claw = 2;
      state.save.up.speed = 1;
      state.save.stage = 15;
      state.save.perks = { claw: 1, lucky: 1, combo: 1 };
      state.save.souls = 7;
      state.save.rebirths = 1;
      state.save.best = 22;
      state.save.gear = {
        collar: { r: 0, a: 'dmg', v: 9 },
        bell: { r: 1, a: 'gold', v: 16 },
        cloak: { r: 2, a: 'speed', v: 26 }
      };
      state.keys = 8432;
      state.clicks = 1120;
      state.rate = 5.4;
      state.peakKpm = 412;
      state.combo = 27;
      state.comboTimer = 1.6;
      state.sync = 100;
      state.nap = 0.62;
      state.hourly = [0, 0, 0, 0, 0, 0, 12, 96, 340, 680, 912, 604, 210, 380, 720, 1180, 940, 610, 430, 520, 880, 640, 260, 90];
      paintHours();
      spawnFoe(false);
      state.hp = Math.round(state.hpMax * 0.62);
      render();
      start();
      window.setInterval(function () {
        state.lastActivityAt = nowMs();
        state.rate = 5.4;
        if (state.combo < 30) {
          state.combo += 1;
          state.comboTimer = 1.6;
          paintCombo();
        }
      }, 500);
      return;
    }

    window.KuroSkill.ready()
      .then(function (init) {
        var loc = init && init.locale ? String(init.locale).toLowerCase() : 'zh-cn';
        state.lang = loc.indexOf('zh') === 0 ? 'zh' : 'en';
        if (init && init.petMeta) {
          state.catName = init.petMeta.name || '';
          state.petBreed = init.petMeta.breed || '';
        }
        return window.KuroSkill.storage.get(SAVE_KEY).catch(function () {
          return null;
        });
      })
      .then(function (raw) {
        state.save = sanitize(raw);
        state.theme = state.save.theme;
        state.peakKpm = state.save.peakKpm || 0;
        state.today = todayStr();
        if (state.save.today !== state.today) {
          state.save.today = state.today;
          state.save.dayKeys = 0;
          state.peakKpm = 0;
        }
        spawnFoe(true);
        render();
        refreshCat();
        pullActivity();
        start();
        queueSave();

        if (window.KuroSkill.on) {
          window.KuroSkill.on('activity-tick', function (liveDay) {
            applyDay(liveDay);
          });
          window.KuroSkill.on('pet-changed', function () {
            refreshCat();
          });
        }
      })
      .catch(function () {
        start();
      });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap);
  } else {
    bootstrap();
  }
})();