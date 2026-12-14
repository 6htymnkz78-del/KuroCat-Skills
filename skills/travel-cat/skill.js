(function () {
  'use strict';

  // 目的地：我国 31 个省会城市 + 直辖市（4 直辖市 / 22 省省会 / 5 自治区首府）
  var DEST = [
    { id: 'beijing', zh: '北京', en: 'Beijing', sky: ['#f6d3ae', '#b5544a'], shape: 'palace', gift: '糖葫芦', pal: '小麻雀', sights: ['故宫角楼', '长城', '胡同口'] },
    { id: 'tianjin', zh: '天津', en: 'Tianjin', sky: ['#cfe0ef', '#7fa8c9'], shape: 'block', gift: '麻花', pal: '海鸥', sights: ['五大道', '海河夜景'] },
    { id: 'shijiazhuang', zh: '石家庄', en: 'Shijiazhuang', sky: ['#efe2c6', '#b8a274'], shape: 'wall', gift: '缸炉烧饼', pal: '燕子', sights: ['赵州桥', '正定古城'] },
    { id: 'taiyuan', zh: '太原', en: 'Taiyuan', sky: ['#f3dcc4', '#b98b5f'], shape: 'tower', gift: '陈醋', pal: '麻雀', sights: ['晋祠', '双塔寺'] },
    { id: 'hohhot', zh: '呼和浩特', en: 'Hohhot', sky: ['#dfe9cf', '#87a878'], shape: 'plateau', gift: '奶茶', pal: '小羊', sights: ['大召寺', '郊外草原'] },
    { id: 'shenyang', zh: '沈阳', en: 'Shenyang', sky: ['#e8d9c8', '#9a7f66'], shape: 'palace', gift: '不老林糖', pal: '松鼠', sights: ['沈阳故宫', '中街'] },
    { id: 'changchun', zh: '长春', en: 'Changchun', sky: ['#e6eef5', '#9db6cc'], shape: 'snow', gift: '冻梨', pal: '小鹿', sights: ['净月潭', '伪满皇宫'] },
    { id: 'harbin', zh: '哈尔滨', en: 'Harbin', sky: ['#dce8f6', '#8aa7c7'], shape: 'snow', gift: '红肠', pal: '雪鸮', sights: ['中央大街', '索菲亚教堂'] },
    { id: 'shanghai', zh: '上海', en: 'Shanghai', sky: ['#e7dfe9', '#8e7fa0'], shape: 'block', gift: '梨膏糖', pal: '白鸽', sights: ['外滩', '老弄堂'] },
    { id: 'nanjing', zh: '南京', en: 'Nanjing', sky: ['#f0e6d2', '#a08a6a'], shape: 'wall', gift: '盐水鸭', pal: '喜鹊', sights: ['秦淮河', '中山陵'] },
    { id: 'hangzhou', zh: '杭州', en: 'Hangzhou', sky: ['#dfeadf', '#7fa98a'], shape: 'bridge', gift: '龙井', pal: '白鹭', sights: ['西湖', '龙井村'] },
    { id: 'hefei', zh: '合肥', en: 'Hefei', sky: ['#e9e4ef', '#8f88a8'], shape: 'block', gift: '烘糕', pal: '麻雀', sights: ['包公园', '天鹅湖'] },
    { id: 'fuzhou', zh: '福州', en: 'Fuzhou', sky: ['#e7e2d0', '#9c8f6a'], shape: 'tower', gift: '茉莉花茶', pal: '白鹳', sights: ['三坊七巷', '鼓山'] },
    { id: 'nanchang', zh: '南昌', en: 'Nanchang', sky: ['#f0e3cf', '#ad8f63'], shape: 'tower', gift: '南昌米粉', pal: '江鸥', sights: ['滕王阁', '秋水广场'] },
    { id: 'jinan', zh: '济南', en: 'Jinan', sky: ['#e3eef0', '#89a9b2'], shape: 'bridge', gift: '甜沫', pal: '小鸭', sights: ['趵突泉', '大明湖'] },
    { id: 'zhengzhou', zh: '郑州', en: 'Zhengzhou', sky: ['#eee6d6', '#a3937a'], shape: 'block', gift: '烩面', pal: '麻雀', sights: ['二七塔', '少林寺'] },
    { id: 'wuhan', zh: '武汉', en: 'Wuhan', sky: ['#e6e9f2', '#8494b8'], shape: 'bridge', gift: '热干面', pal: '江豚', sights: ['黄鹤楼', '东湖'] },
    { id: 'changsha', zh: '长沙', en: 'Changsha', sky: ['#f2e3dc', '#b5786a'], shape: 'block', gift: '臭豆腐', pal: '小山雀', sights: ['橘子洲', '岳麓山'] },
    { id: 'guangzhou', zh: '广州', en: 'Guangzhou', sky: ['#eee6d2', '#a39572'], shape: 'block', gift: '早茶点心', pal: '白鹭', sights: ['珠江边', '骑楼'] },
    { id: 'nanning', zh: '南宁', en: 'Nanning', sky: ['#e2edd8', '#86a871'], shape: 'tower', gift: '老友粉', pal: '白头鹎', sights: ['青秀山', '民歌湖'] },
    { id: 'haikou', zh: '海口', en: 'Haikou', sky: ['#e2f0f1', '#7fb0b8'], shape: 'sea', gift: '清补凉', pal: '海鸥', sights: ['骑楼老街', '假日海滩'] },
    { id: 'chongqing', zh: '重庆', en: 'Chongqing', sky: ['#f1dfd8', '#b06a5e'], shape: 'block', gift: '火锅底料', pal: '山雀', sights: ['洪崖洞', '轻轨穿楼'] },
    { id: 'chengdu', zh: '成都', en: 'Chengdu', sky: ['#e9e4d4', '#9d916f'], shape: 'wall', gift: '盖碗茶', pal: '小熊猫', sights: ['宽窄巷子', '人民公园'] },
    { id: 'guiyang', zh: '贵阳', en: 'Guiyang', sky: ['#e4ecdc', '#87a174'], shape: 'plateau', gift: '丝娃娃', pal: '白鹭', sights: ['甲秀楼', '黔灵山'] },
    { id: 'kunming', zh: '昆明', en: 'Kunming', sky: ['#e8f0e2', '#8fb489'], shape: 'water', gift: '鲜花饼', pal: '红嘴鸥', sights: ['翠湖', '滇池'] },
    { id: 'lhasa', zh: '拉萨', en: 'Lhasa', sky: ['#e8edf3', '#8f9dbb'], shape: 'palace', gift: '甜茶', pal: '岩羊', sights: ['布达拉宫', '八廓街'] },
    { id: 'xian', zh: '西安', en: "Xi'an", sky: ['#f0e3cd', '#a8834f'], shape: 'wall', gift: '肉夹馍', pal: '麻雀', sights: ['古城墙', '大雁塔'] },
    { id: 'lanzhou', zh: '兰州', en: 'Lanzhou', sky: ['#efe3d4', '#a98a67'], shape: 'bridge', gift: '牛肉面', pal: '河鸥', sights: ['中山桥', '黄河边'] },
    { id: 'xining', zh: '西宁', en: 'Xining', sky: ['#e6ece0', '#8ea483'], shape: 'plateau', gift: '牦牛酸奶', pal: '小牦牛', sights: ['塔尔寺', '青海湖畔'] },
    { id: 'yinchuan', zh: '银川', en: 'Yinchuan', sky: ['#eae7d8', '#a29b74'], shape: 'plateau', gift: '枸杞', pal: '沙狐', sights: ['西夏王陵', '沙湖'] },
    { id: 'urumqi', zh: '乌鲁木齐', en: 'Urumqi', sky: ['#e7eaf0', '#93a1b7'], shape: 'snow', gift: '葡萄干', pal: '旱獭', sights: ['天山', '大巴扎'] },
  ];

  var RARITY = {
    common: { zh: '普通', en: 'Common', cls: 'r-common', color: '#b7ae9b' },
    rare: { zh: '少见', en: 'Rare', cls: 'r-rare', color: '#5b86b3' },
    epic: { zh: '稀有', en: 'Epic', cls: 'r-epic', color: '#d2a136' },
    legend: { zh: '传说', en: 'Legend', cls: 'r-legend', color: '#a97cd6' },
  };

  var W_NO_BENTO = { common: 75, rare: 20, epic: 5, legend: 0 };
  var W_BENTO = { common: 45, rare: 33, epic: 17, legend: 5 };

  var MIN_TRIP_MIN = 45;
  var MAX_TRIP_MIN = 240;
  var MAX_CARDS = 120;
  var BENTO_CAP = 3;

  var TEXT = {
    zh: {
      title: '猫猫旅行记',
      sub: '放它出去走一趟，它会把明信片寄回来',
      home: '在家',
      away: '旅途中',
      go: '送它出门',
      goBento: '带便当出门',
      back: '它回来了',
      noBento: '今天还没有便当',
      tabInbox: '信箱',
      tabAlbum: '相册',
      tabBag: '背包',
      bagGift: '特产',
      bagPal: '路上认识的朋友',
      bagBento: '便当',
      statTrips: '出门次数',
      statCards: '明信片',
      statPlaces: '走过的城市',
      emptyMail: '还没有明信片，先送它出门走一趟吧',
      emptyBag: '背包还是空的',
      saved: '明信片已保存',
      copied: '已复制到剪贴板',
      fail: '保存失败，请重试',
      exportNewest: '导出最新一张',
      saveThis: '保存这张明信片',
      copyThis: '复制到剪贴板',
      dateLbl: '寄出于',
      giftLbl: '特产',
      palLbl: '同伴',
      none: '—',
      locked: '还没去过',
      bentoSent: '带上了便当，路上会不会遇上好风景',
      goSent: '它背上小包出门了',
      gotCard: '寄回一张明信片',
      note: '100% 本地离线 · 只读汇总次数 · 不记录你打了什么字',
      legs: '当天步行',
      bentoLeft: '便当',
      countdown: '还要',
    },
    en: {
      title: 'Cat Travel Notes',
      sub: 'Send it out, and a postcard will come back',
      home: 'At home',
      away: 'Traveling',
      go: 'Send it out',
      goBento: 'Send with a bento',
      back: 'It is back',
      noBento: 'No bento today',
      tabInbox: 'Mailbox',
      tabAlbum: 'Album',
      tabBag: 'Bag',
      bagGift: 'Souvenirs',
      bagPal: 'Friends met',
      bagBento: 'Bento',
      statTrips: 'Trips',
      statCards: 'Postcards',
      statPlaces: 'Cities',
      emptyMail: 'No postcards yet, send the cat out first',
      emptyBag: 'The bag is still empty',
      saved: 'Postcard saved',
      copied: 'Copied to clipboard',
      fail: 'Save failed, try again',
      exportNewest: 'Export newest',
      saveThis: 'Save this postcard',
      copyThis: 'Copy image',
      dateLbl: 'Sent on',
      giftLbl: 'Souvenir',
      palLbl: 'Companion',
      none: '—',
      locked: 'Not visited',
      bentoSent: 'Bento packed, maybe better scenery today',
      goSent: 'Off it goes with a small bag',
      gotCard: 'mailed a postcard back',
      note: '100% local and offline · aggregate counts only · never records what you type',
      legs: 'today',
      bentoLeft: 'Bento',
      countdown: 'Left',
    },
  };

  var state = {
    lang: 'zh',
    ready: false,
    catSnap: null,
    catImg: null,
    tab: 'inbox',
    detail: null,
    bridgeBubble: true,
    bridgeDock: true,
    todayKeys: 0,
    timer: null,
    toastTimer: null,
  };

  var store = {
    v: 1,
    cards: [],
    trip: null,
    bento: 0,
    lastDay: '',
    bag: {},
    pals: [],
    stats: { trips: 0 },
  };

  function t() {
    return TEXT[state.lang] || TEXT.zh;
  }

  function $(id) {
    return document.getElementById(id);
  }

  function pad(n) {
    return n < 10 ? '0' + n : '' + n;
  }

  function todayIso() {
    var d = new Date();
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }

  function fmtDate(ts) {
    var d = new Date(ts);
    return d.getFullYear() + '.' + pad(d.getMonth() + 1) + '.' + pad(d.getDate());
  }

  function fmtClock(sec) {
    var s = Math.max(0, Math.floor(sec));
    var h = Math.floor(s / 3600);
    var m = Math.floor((s % 3600) / 60);
    var r = s % 60;
    if (h > 0) return h + ':' + pad(m) + ':' + pad(r);
    return pad(m) + ':' + pad(r);
  }

  function destById(id) {
    for (var i = 0; i < DEST.length; i++) {
      if (DEST[i].id === id) return DEST[i];
    }
    return DEST[0];
  }

  function rarityOf(key) {
    return RARITY[key] || RARITY.common;
  }

  function rarityLabel(key) {
    var r = rarityOf(key);
    return state.lang === 'zh' ? r.zh : r.en;
  }

  function hashOf(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function pseudo(seed, i) {
    var x = Math.sin(seed * 0.0001 + i * 12.9898) * 43758.5453;
    return x - Math.floor(x);
  }

  function pickRare(useBento) {
    var w = useBento ? W_BENTO : W_NO_BENTO;
    var keys = ['common', 'rare', 'epic', 'legend'];
    var total = 0;
    for (var i = 0; i < keys.length; i++) total += w[keys[i]];
    var roll = Math.random() * total;
    for (var j = 0; j < keys.length; j++) {
      roll -= w[keys[j]];
      if (roll <= 0) return keys[j];
    }
    return 'common';
  }

  function showToast(msg) {
    var el = $('toast');
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    if (state.toastTimer) clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(function () {
      el.hidden = true;
    }, 2800);
  }

  // ---- v5.2.4+ 桌面桥接 ----
  var bridge = {
    bubble: null,
    dock: null,
    lastDockKey: '',
    init: function (api) {
      if (!api) return;
      if (api.bubble && typeof api.bubble.show === 'function') bridge.bubble = api.bubble;
      if (api.dock && typeof api.dock.set === 'function') bridge.dock = api.dock;
    },
    clip: function (s, n) {
      s = String(s == null ? '' : s);
      if (s.length <= n) return s;
      return s.slice(0, n - 1) + '…';
    },
    say: function (opt) {
      if (!bridge.bubble || !state.bridgeBubble || !opt) return false;
      var ttl = Math.round(Number(opt.ttlMs) || 12000);
      if (!isFinite(ttl) || ttl < 2500) ttl = 2500;
      if (ttl > 60000) ttl = 60000;
      var payload = { title: bridge.clip(opt.title, 72), ttlMs: ttl };
      if (opt.sub) payload.sub = bridge.clip(opt.sub, 84);
      if (opt.icon) payload.icon = opt.icon;
      if (opt.actionLabel) payload.actionLabel = bridge.clip(opt.actionLabel, 16);
      if (opt.accent) payload.accent = opt.accent;
      try {
        bridge.bubble.show(payload);
        return true;
      } catch (e) {
        return false;
      }
    },
    slot: function (opt) {
      if (!bridge.dock || !state.bridgeDock || !opt) return false;
      var key = [opt.value, opt.unit || '', opt.badge || ''].join('|');
      if (key === bridge.lastDockKey) return true;
      var payload = { value: bridge.clip(opt.value, 16) };
      if (opt.unit) payload.unit = bridge.clip(opt.unit, 10);
      if (opt.badge) payload.badge = bridge.clip(opt.badge, 12);
      if (opt.tooltip) payload.tooltip = bridge.clip(opt.tooltip, 60);
      if (opt.accent) payload.accent = opt.accent;
      try {
        bridge.dock.set(payload);
        bridge.lastDockKey = key;
        return true;
      } catch (e) {
        return false;
      }
    },
    clear: function () {
      bridge.lastDockKey = '';
      if (!bridge.dock) return;
      try {
        bridge.dock.clear();
      } catch (e) {}
    },
  };

  function petRemind(text) {
    if (window.KuroSkill && window.KuroSkill.pet && typeof window.KuroSkill.pet.remind === 'function') {
      try {
        window.KuroSkill.pet.remind(text).then(function () {}).catch(function () {});
      } catch (e) {}
    }
  }

  function notify(text, bubbleOpt) {
    showToast(text);
    var said = bubbleOpt ? bridge.say(bubbleOpt) : false;
    if (!said) petRemind(text);
  }

  // ---------- 时间与行程 ----------

  function tripRemainMs() {
    if (!store.trip) return 0;
    return Math.max(0, store.trip.returnAt - Date.now());
  }

  function isAway() {
    return !!store.trip && tripRemainMs() > 0;
  }

  function obtainedDestIds() {
    var map = {};
    for (var i = 0; i < store.cards.length; i++) map[store.cards[i].d] = true;
    return map;
  }

  function latestCardOf(destId) {
    for (var i = store.cards.length - 1; i >= 0; i--) {
      if (store.cards[i].d === destId) return store.cards[i];
    }
    return null;
  }

  function goOut(useBento) {
    if (isAway()) return;
    if (state.todayKeys >= 4000) {
      // 今天你在电脑前待得久，它就敢走远一点
      MAX_TRIP_MIN = 300;
    } else {
      MAX_TRIP_MIN = 240;
    }
    var pool = DEST.slice();
    var dest = pool[Math.floor(Math.random() * pool.length)];
    var minutes = MIN_TRIP_MIN + Math.floor(Math.random() * (MAX_TRIP_MIN - MIN_TRIP_MIN + 1));
    if (useBento && store.bento > 0) store.bento -= 1;
    store.trip = {
      dest: dest.id,
      departAt: Date.now(),
      returnAt: Date.now() + minutes * 60000,
      bento: !!useBento,
    };
    store.stats.trips = (Number(store.stats.trips) || 0) + 1;
    persist();
    render();
    updateDock(true);
    showToast(useBento ? t().bentoSent : t().goSent);
  }

  function settleTrip(silent) {
    if (!store.trip) return null;
    var dest = destById(store.trip.dest);
    var rare = pickRare(!!store.trip.bento);
    var pal = Math.random() < (store.trip.bento ? 0.14 : 0.07) ? dest.pal : '';
    var card = {
      id: 'c' + Date.now() + Math.floor(Math.random() * 1000),
      d: dest.id,
      r: rare,
      t: Date.now(),
      g: dest.gift,
      p: pal,
    };
    store.cards.push(card);
    if (store.cards.length > MAX_CARDS) store.cards = store.cards.slice(store.cards.length - MAX_CARDS);
    store.bag[dest.gift] = (Number(store.bag[dest.gift]) || 0) + 1;
    if (pal && store.pals.indexOf(pal) < 0) store.pals.push(pal);
    store.trip = null;
    persist();
    render();
    updateDock(true);
    if (!silent) {
      var said = bridge.say({
        title: state.lang === 'zh' ? '猫猫回来了' : 'Your cat is back',
        sub: (state.lang === 'zh' ? '从' + dest.zh + '寄来一张明信片 · ' : 'A postcard from ' + dest.en + ' · ') + rarityLabel(rare),
        icon: '✉️',
        actionLabel: state.lang === 'zh' ? '去拆信' : 'Open',
        accent: rare === 'legend' ? 'violet' : rare === 'epic' ? 'amber' : 'lime',
        ttlMs: 14000,
      });
      if (!said) petRemind(dest.zh + ' ' + t().gotCard);
    }
    return card;
  }

  // ---------- 明信片绘制 ----------

  var CW = 600;
  var CH = 800;

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function drawSkyline(ctx, dest, seed) {
    var sky = dest.sky;
    var g = ctx.createLinearGradient(0, 0, 0, 560);
    g.addColorStop(0, sky[0]);
    g.addColorStop(1, sky[1]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, CW, 560);

    // 太阳 / 月亮
    ctx.save();
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = 'rgba(255, 250, 235, 0.9)';
    ctx.beginPath();
    ctx.arc(455, 120, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 远山
    ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
    ctx.beginPath();
    ctx.moveTo(0, 430);
    for (var x = 0; x <= CW; x += 40) {
      var y = 380 + Math.sin((x + seed % 100) / 120) * 38;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(CW, 560);
    ctx.lineTo(0, 560);
    ctx.closePath();
    ctx.fill();

    // 近处建筑剪影
    ctx.fillStyle = 'rgba(52, 44, 36, 0.34)';
    var baseY = 500;
    var step = 54;
    for (var i = 0; i < 11; i++) {
      var hh = 40 + pseudo(seed, i) * 110;
      var w = step - 8;
      var bx = i * step + 12;
      ctx.fillRect(bx, baseY - hh, w, hh);
    }
    ctx.fillStyle = 'rgba(38, 32, 26, 0.5)';
    ctx.fillRect(0, baseY, CW, 60);

    drawLandmark(ctx, dest.shape, seed);
  }

  function drawLandmark(ctx, shape, seed) {
    ctx.save();
    ctx.fillStyle = 'rgba(38, 32, 26, 0.82)';
    var cx = 300;
    var by = 500;
    if (shape === 'palace') {
      for (var i = 0; i < 3; i++) {
        var w = 220 - i * 60;
        var y = by - 40 - i * 46;
        ctx.beginPath();
        ctx.moveTo(cx - w / 2, y);
        ctx.lineTo(cx + w / 2, y);
        ctx.lineTo(cx + w / 2 - 18, y - 34);
        ctx.lineTo(cx - w / 2 + 18, y - 34);
        ctx.closePath();
        ctx.fill();
        ctx.fillRect(cx - w / 2 + 24, y, w - 48, 34);
      }
      ctx.fillRect(cx - 130, by - 34, 260, 34);
    } else if (shape === 'tower') {
      for (var j = 0; j < 4; j++) {
        var tw = 130 - j * 26;
        var ty = by - 30 - j * 58;
        ctx.fillRect(cx - tw / 2, ty - 48, tw, 48);
        ctx.beginPath();
        ctx.moveTo(cx - tw / 2 - 12, ty - 48);
        ctx.lineTo(cx + tw / 2 + 12, ty - 48);
        ctx.lineTo(cx, ty - 78);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillRect(cx - 90, by - 30, 180, 30);
    } else if (shape === 'wall') {
      ctx.fillRect(cx - 190, by - 90, 380, 90);
      for (var k = 0; k < 7; k++) {
        ctx.fillRect(cx - 190 + k * 56, by - 116, 30, 26);
      }
      ctx.fillRect(cx - 40, by - 180, 80, 90);
      ctx.beginPath();
      ctx.moveTo(cx - 60, by - 180);
      ctx.lineTo(cx + 60, by - 180);
      ctx.lineTo(cx, by - 216);
      ctx.closePath();
      ctx.fill();
    } else if (shape === 'bridge') {
      // 悬索桥：桥面 + 双塔 + 下垂缆索
      ctx.fillRect(cx - 230, by - 32, 460, 16);
      ctx.fillRect(cx - 126, by - 132, 15, 100);
      ctx.fillRect(cx + 111, by - 132, 15, 100);
      ctx.lineWidth = 7;
      ctx.strokeStyle = ctx.fillStyle;
      ctx.beginPath();
      ctx.moveTo(cx - 230, by - 34);
      ctx.quadraticCurveTo(cx - 118, by - 8, cx - 118, by - 132);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx - 118, by - 132);
      ctx.quadraticCurveTo(cx, by - 4, cx + 118, by - 132);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx + 118, by - 132);
      ctx.quadraticCurveTo(cx + 224, by - 8, cx + 230, by - 34);
      ctx.stroke();
    } else if (shape === 'snow') {
      ctx.beginPath();
      ctx.moveTo(cx - 240, by);
      ctx.lineTo(cx - 90, by - 210);
      ctx.lineTo(cx + 40, by);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(cx - 40, by);
      ctx.lineTo(cx + 120, by - 250);
      ctx.lineTo(cx + 260, by);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.beginPath();
      ctx.moveTo(cx + 66, by - 160);
      ctx.lineTo(cx + 120, by - 250);
      ctx.lineTo(cx + 174, by - 160);
      ctx.closePath();
      ctx.fill();
    } else if (shape === 'sea') {
      ctx.fillRect(0, by - 10, CW, 10);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      for (var s = 0; s < 6; s++) {
        var wy = by + 14 + s * 16;
        var ww = 160 + s * 40;
        ctx.fillRect(cx - ww / 2 + (s % 2 === 0 ? 30 : -30), wy, ww, 4);
      }
      ctx.fillStyle = 'rgba(38, 32, 26, 0.82)';
      ctx.fillRect(cx - 100, by - 74, 14, 64);
      ctx.fillRect(cx + 86, by - 74, 14, 64);
    } else if (shape === 'plateau') {
      for (var p = 0; p < 3; p++) {
        var pw = 240 - p * 66;
        ctx.fillRect(cx - pw / 2, by - 44 - p * 40, pw, 44);
      }
      ctx.beginPath();
      ctx.moveTo(cx - 70, by - 164);
      ctx.lineTo(cx, by - 200);
      ctx.lineTo(cx + 70, by - 164);
      ctx.closePath();
      ctx.fill();
    } else if (shape === 'water') {
      ctx.fillRect(0, by - 6, CW, 6);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      for (var w2 = 0; w2 < 5; w2++) {
        ctx.fillRect(120 + w2 * 30, by + 18 + w2 * 14, 220 - w2 * 20, 4);
      }
      ctx.fillStyle = 'rgba(38, 32, 26, 0.82)';
      ctx.beginPath();
      ctx.moveTo(cx - 120, by - 40);
      ctx.lineTo(cx + 40, by - 40);
      ctx.lineTo(cx + 40, by - 96);
      ctx.closePath();
      ctx.fill();
    } else {
      // block：现代天际线
      var hs = [180, 120, 240, 150, 200];
      for (var b = 0; b < hs.length; b++) {
        var bw = 76;
        var bx2 = cx - 190 + b * 80;
        ctx.fillRect(bx2, by - hs[b], bw, hs[b]);
      }
      ctx.fillRect(cx - 8, by - 300, 16, 60);
    }
    ctx.restore();
  }

  function drawBorder(ctx, rarity) {
    var r = rarityOf(rarity);
    ctx.save();
    roundRect(ctx, 12, 12, CW - 24, CH - 24, 26);
    if (rarity === 'legend') {
      var g = ctx.createLinearGradient(12, 12, CW - 12, CH - 12);
      g.addColorStop(0, '#e8798b');
      g.addColorStop(0.35, '#a97cd6');
      g.addColorStop(0.7, '#62c6c0');
      g.addColorStop(1, '#e0b64a');
      ctx.strokeStyle = g;
      ctx.lineWidth = 18;
      ctx.stroke();
      roundRect(ctx, 26, 26, CW - 52, CH - 52, 20);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
      ctx.lineWidth = 3;
      ctx.stroke();
    } else if (rarity === 'epic') {
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 16;
      ctx.stroke();
      roundRect(ctx, 28, 28, CW - 56, CH - 56, 20);
      ctx.strokeStyle = 'rgba(255, 240, 205, 0.9)';
      ctx.lineWidth = 3;
      ctx.stroke();
    } else if (rarity === 'rare') {
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 12;
      ctx.stroke();
    } else {
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 10;
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawCatFallback(ctx, cx, feetY, size) {
    var s = size / 100;
    ctx.save();
    ctx.translate(cx, feetY);
    ctx.scale(s, s);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // 尾巴
    ctx.strokeStyle = '#d8ac7d';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(29, -12);
    ctx.quadraticCurveTo(58, -16, 47, -50);
    ctx.stroke();

    // 身体
    ctx.fillStyle = '#e9c39a';
    ctx.beginPath();
    ctx.moveTo(-30, 0);
    ctx.bezierCurveTo(-36, -44, -24, -64, 0, -64);
    ctx.bezierCurveTo(24, -64, 36, -44, 30, 0);
    ctx.closePath();
    ctx.fill();

    // 耳朵
    ctx.beginPath();
    ctx.moveTo(-26, -88);
    ctx.lineTo(-15, -112);
    ctx.lineTo(-3, -92);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(26, -88);
    ctx.lineTo(15, -112);
    ctx.lineTo(3, -92);
    ctx.closePath();
    ctx.fill();

    // 头
    ctx.beginPath();
    ctx.arc(0, -74, 28, 0, Math.PI * 2);
    ctx.fill();

    // 内耳
    ctx.fillStyle = '#f3b9aa';
    ctx.beginPath();
    ctx.moveTo(-22, -91);
    ctx.lineTo(-15, -104);
    ctx.lineTo(-8, -92);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(22, -91);
    ctx.lineTo(15, -104);
    ctx.lineTo(8, -92);
    ctx.closePath();
    ctx.fill();

    // 眼睛
    ctx.fillStyle = '#3a2f26';
    ctx.beginPath();
    ctx.arc(-10, -78, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(10, -78, 3.6, 0, Math.PI * 2);
    ctx.fill();

    // 鼻子与嘴
    ctx.fillStyle = '#d98b7d';
    ctx.beginPath();
    ctx.moveTo(-2.6, -68);
    ctx.lineTo(2.6, -68);
    ctx.lineTo(0, -65);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#c9a077';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, -65);
    ctx.lineTo(0, -62);
    ctx.moveTo(0, -62);
    ctx.quadraticCurveTo(-5, -59, -8, -62);
    ctx.moveTo(0, -62);
    ctx.quadraticCurveTo(5, -59, 8, -62);
    ctx.stroke();

    // 胡须
    ctx.strokeStyle = 'rgba(120, 96, 60, 0.55)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-13, -69);
    ctx.lineTo(-27, -72);
    ctx.moveTo(-13, -65);
    ctx.lineTo(-26, -64);
    ctx.moveTo(13, -69);
    ctx.lineTo(27, -72);
    ctx.moveTo(13, -65);
    ctx.lineTo(26, -64);
    ctx.stroke();

    ctx.restore();
  }

  function drawCard(canvas, card, w, h) {
    if (!canvas) return;
    var dest = destById(card.d);
    var scale = w / CW;
    canvas.width = Math.round(CW * scale);
    canvas.height = Math.round(CH * scale);
    var ctx = canvas.getContext('2d');
    ctx.save();
    ctx.scale(scale, scale);
    ctx.clearRect(0, 0, CW, CH);

    // 纸张底
    ctx.fillStyle = '#fdfaf3';
    ctx.fillRect(0, 0, CW, CH);

    var seed = hashOf(card.id + card.d);
    drawSkyline(ctx, dest, seed);

    // 猫：抓客户端的 2D 形象，等比贴到地平线上
    var catFeetY = 584;
    if (state.catImg) {
      var iw = state.catImg.naturalWidth || state.catImg.width || 0;
      var ih = state.catImg.naturalHeight || state.catImg.height || 0;
      if (iw > 0 && ih > 0) {
        var boxW = 250;
        var boxH = 286;
        var fit = Math.min(boxW / iw, boxH / ih);
        var dw = iw * fit;
        var dh = ih * fit;
        ctx.save();
        ctx.globalAlpha = 0.16;
        ctx.fillStyle = '#3a2f26';
        ctx.beginPath();
        ctx.ellipse(CW / 2, catFeetY - 4, Math.min(110, dw * 0.42), 14, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        try {
          ctx.drawImage(state.catImg, CW / 2 - dw / 2, catFeetY - dh, dw, dh);
        } catch (e) {}
      }
    } else {
      drawCatFallback(ctx, CW / 2, catFeetY, 236);
    }

    // 底部留白
    ctx.fillStyle = '#fdfaf3';
    ctx.fillRect(0, 590, CW, CH - 590);
    ctx.strokeStyle = 'rgba(120, 96, 60, 0.28)';
    ctx.lineWidth = 2;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.moveTo(46, 590);
    ctx.lineTo(CW - 46, 590);
    ctx.stroke();
    ctx.setLineDash([]);

    // 城市名
    ctx.fillStyle = '#3d3226';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.font = '600 54px "PingFang SC", "Microsoft YaHei", serif';
    ctx.fillText(dest.zh, 46, 676);
    ctx.font = '400 22px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillStyle = 'rgba(120, 96, 60, 0.75)';
    ctx.fillText(dest.en + ' · ' + dest.sights[0], 48, 710);

    // 见闻
    ctx.font = '400 20px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillStyle = 'rgba(80, 68, 52, 0.9)';
    var lines = cardLines(card, dest);
    for (var i = 0; i < lines.length; i++) {
      ctx.fillText(lines[i], 48, 748 + i * 26);
    }

    // 日期
    ctx.textAlign = 'right';
    ctx.font = '400 18px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillStyle = 'rgba(120, 96, 60, 0.7)';
    ctx.fillText(fmtDate(card.t), CW - 48, 676);

    // 稀有度邮戳
    var rc = rarityOf(card.r);
    ctx.beginPath();
    ctx.arc(CW - 86, 736, 44, 0, Math.PI * 2);
    ctx.strokeStyle = rc.color;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = rc.color;
    ctx.font = '600 22px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(rarityLabel(card.r), CW - 86, 744);
    ctx.font = '400 11px "PingFang SC", sans-serif';
    ctx.fillText('KCS', CW - 86, 762);

    drawBorder(ctx, card.r);
    ctx.restore();
  }

  function cardLines(card, dest) {
    var zh = state.lang === 'zh';
    var sight = dest.sights[hashOf(card.id) % dest.sights.length] || dest.sights[0];
    var head = zh ? '在' + sight + '坐了很久' : 'Sat a while at ' + sight;
    var tail = '';
    if (card.r === 'legend') tail = zh ? '遇见了只有今天才有的光' : 'Only-today light';
    else if (card.r === 'epic') tail = zh ? '天色刚好，被它赶上了' : 'Caught the perfect light';
    else if (card.r === 'rare') tail = zh ? '比想象中安静一些' : 'Quieter than expected';
    else tail = zh ? '带回了' + dest.gift : 'Brought back ' + dest.gift;
    if (card.p) tail = (zh ? '路上认识了' + card.p + '，' : 'Met a ' + card.p + ', ') + tail;
    return [head, tail];
  }

  // ---------- 渲染 ----------

  function renderStatus() {
    var tl = $('state-label');
    var cd = $('countdown');
    var dl = $('dest-label');
    var goBtn = $('btn-go');
    var bentoBtn = $('btn-go-bento');
    var away = isAway();
    if (tl) tl.textContent = away ? t().away : t().home;
    if (away) {
      var dest = destById(store.trip.dest);
      if (cd) cd.textContent = fmtClock(tripRemainMs() / 1000);
      if (dl) dl.textContent = dest.zh + ' · ' + (store.trip.bento ? '🍱' : dest.gift);
      if (goBtn) {
        goBtn.textContent = state.lang === 'zh' ? '路上呢' : 'On the way';
        goBtn.disabled = true;
      }
      if (bentoBtn) bentoBtn.hidden = true;
    } else {
      if (cd) cd.textContent = '—';
      if (dl) dl.textContent = obtainedCount() + '/' + DEST.length + ' 张明信片 · 🍱 ' + store.bento;
      if (goBtn) {
        goBtn.textContent = t().go;
        goBtn.disabled = false;
      }
      if (bentoBtn) {
        bentoBtn.hidden = store.bento <= 0;
        bentoBtn.textContent = t().goBento + '（' + store.bento + '）';
      }
    }
  }

  function obtainedCount() {
    return Object.keys(obtainedDestIds()).length;
  }

  function renderTabs() {
    var tabs = document.querySelectorAll('.tab');
    for (var i = 0; i < tabs.length; i++) {
      tabs[i].className = 'tab' + (tabs[i].getAttribute('data-tab') === state.tab ? ' on' : '');
    }
    var inbox = $('panel-inbox');
    var album = $('panel-album');
    var bag = $('panel-bag');
    if (inbox) inbox.hidden = state.tab !== 'inbox';
    if (album) album.hidden = state.tab !== 'album';
    if (bag) bag.hidden = state.tab !== 'bag';
    var lblInbox = $('tab-inbox');
    if (lblInbox) lblInbox.textContent = t().tabInbox;
    var lblAlbum = $('tab-album');
    if (lblAlbum) lblAlbum.textContent = t().tabAlbum;
    var lblBag = $('tab-bag');
    if (lblBag) lblBag.textContent = t().tabBag;
    var cInbox = $('inbox-count');
    if (cInbox) cInbox.textContent = String(store.cards.length);
    var cAlbum = $('album-count');
    if (cAlbum) cAlbum.textContent = obtainedCount() + '/' + DEST.length;
    var cBag = $('bag-count');
    if (cBag) cBag.textContent = String(Object.keys(store.bag).length);
  }

  function renderInbox() {
    var wrap = $('panel-inbox');
    if (!wrap) return;
    wrap.textContent = '';
    if (!store.cards.length) {
      var em = document.createElement('div');
      em.className = 'empty';
      em.textContent = t().emptyMail;
      wrap.appendChild(em);
      return;
    }
    var list = document.createElement('div');
    list.className = 'mail';
    var items = store.cards.slice(-8).reverse();
    for (var i = 0; i < items.length; i++) {
      (function (card) {
        var dest = destById(card.d);
        var row = document.createElement('div');
        row.className = 'mail-item ' + rarityOf(card.r).cls;
        var cv = document.createElement('canvas');
        cv.width = 156;
        cv.height = 208;
        row.appendChild(cv);
        var meta = document.createElement('div');
        meta.className = 'mail-meta';
        var city = document.createElement('div');
        city.className = 'mail-city';
        city.textContent = dest.zh + ' · ' + rarityLabel(card.r);
        var line = document.createElement('div');
        line.className = 'mail-line';
        line.textContent = cardLines(card, dest).join(' · ');
        var date = document.createElement('div');
        date.className = 'mail-date';
        date.textContent = fmtDate(card.t) + ' · ' + card.g;
        meta.appendChild(city);
        meta.appendChild(line);
        meta.appendChild(date);
        row.appendChild(meta);
        if (i === 0 && Date.now() - card.t < 1000 * 60 * 60 * 6) {
          var tag = document.createElement('span');
          tag.className = 'mail-new';
          tag.textContent = 'NEW';
          row.appendChild(tag);
        }
        row.addEventListener('click', function () {
          openDetail(card);
        });
        list.appendChild(row);
        drawCard(cv, card, 156, 208);
      })(items[i]);
    }
    wrap.appendChild(list);
  }

  function renderAlbum() {
    var wrap = $('panel-album');
    if (!wrap) return;
    wrap.textContent = '';
    var grid = document.createElement('div');
    grid.className = 'album';
    var map = obtainedDestIds();
    for (var i = 0; i < DEST.length; i++) {
      (function (dest) {
        var cell = document.createElement('div');
        cell.className = 'album-cell';
        var card = latestCardOf(dest.id);
        if (card) {
          cell.className += ' ' + rarityOf(card.r).cls;
          var cv = document.createElement('canvas');
          cv.width = 156;
          cv.height = 208;
          cell.appendChild(cv);
          drawCard(cv, card, 156, 208);
          cell.addEventListener('click', function () {
            openDetail(card);
          });
        } else {
          var ph = document.createElement('div');
          ph.className = 'locked';
          ph.textContent = '?';
          cell.appendChild(ph);
          cell.title = t().locked;
        }
        var name = document.createElement('div');
        name.className = 'album-name' + (map[dest.id] ? '' : ' is-locked');
        name.textContent = dest.zh;
        cell.appendChild(name);
        grid.appendChild(cell);
      })(DEST[i]);
    }
    wrap.appendChild(grid);
  }

  function renderBag() {
    var wrap = $('panel-bag');
    if (!wrap) return;
    wrap.textContent = '';

    var stats = document.createElement('div');
    stats.className = 'bag-block';
    var sg = document.createElement('div');
    sg.className = 'stat-grid';
    var data = [
      [String(store.stats.trips || 0), t().statTrips],
      [String(store.cards.length), t().statCards],
      [obtainedCount() + '/' + DEST.length, t().statPlaces],
    ];
    for (var i = 0; i < data.length; i++) {
      var cell = document.createElement('div');
      cell.className = 'stat-cell';
      var b = document.createElement('b');
      b.textContent = data[i][0];
      var sp = document.createElement('span');
      sp.textContent = data[i][1];
      cell.appendChild(b);
      cell.appendChild(sp);
      sg.appendChild(cell);
    }
    stats.appendChild(sg);
    wrap.appendChild(stats);

    var gifts = Object.keys(store.bag);
    var gblock = document.createElement('div');
    gblock.className = 'bag-block';
    var gt = document.createElement('div');
    gt.className = 'bag-title';
    gt.textContent = t().bagGift + '（' + gifts.length + '）';
    gblock.appendChild(gt);
    if (!gifts.length) {
      var ge = document.createElement('div');
      ge.className = 'empty';
      ge.textContent = t().emptyBag;
      gblock.appendChild(ge);
    } else {
      var gg = document.createElement('div');
      gg.className = 'bag-grid';
      gifts.sort(function (a, b2) {
        return store.bag[b2] - store.bag[a];
      });
      for (var j = 0; j < gifts.length; j++) {
        var item = document.createElement('span');
        item.className = 'bag-item';
        item.textContent = gifts[j];
        var bb = document.createElement('b');
        bb.textContent = '×' + store.bag[gifts[j]];
        item.appendChild(bb);
        gg.appendChild(item);
      }
      gblock.appendChild(gg);
    }
    wrap.appendChild(gblock);

    var pb = document.createElement('div');
    pb.className = 'bag-block';
    var pt = document.createElement('div');
    pt.className = 'bag-title';
    pt.textContent = t().bagPal + '（' + store.pals.length + '）';
    pb.appendChild(pt);
    var pg = document.createElement('div');
    pg.className = 'bag-grid';
    if (!store.pals.length) {
      var pe = document.createElement('div');
      pe.className = 'empty';
      pe.textContent = t().emptyBag;
      pg.appendChild(pe);
    } else {
      for (var k = 0; k < store.pals.length; k++) {
        var pi = document.createElement('span');
        pi.className = 'bag-item';
        pi.textContent = store.pals[k];
        pg.appendChild(pi);
      }
    }
    pb.appendChild(pg);
    wrap.appendChild(pb);
  }

  function render() {
    renderStatus();
    renderTabs();
    renderInbox();
    renderAlbum();
    renderBag();
    var noteEl = document.querySelector('.note');
    if (noteEl) noteEl.textContent = t().note;
    var titleEl = $('title');
    if (titleEl) {
      titleEl.textContent = state.catName
        ? state.lang === 'zh'
          ? state.catName + ' 的旅行记'
          : state.catName + "'s Travel Notes"
        : t().title;
    }
    var subEl = $('sub');
    if (subEl) subEl.textContent = t().sub;
    var btnPng = $('btn-png');
    if (btnPng) btnPng.textContent = t().exportNewest;
  }

  function openDetail(card) {
    if (!card) return;
    state.detail = card;
    var dest = destById(card.d);
    var box = $('detail');
    if (!box) return;
    box.hidden = false;
    var name = $('detail-name');
    if (name) name.textContent = dest.zh + ' · ' + dest.en;
    var tier = $('detail-tier');
    if (tier) {
      tier.textContent = rarityLabel(card.r);
      tier.style.color = rarityOf(card.r).color;
    }
    var note = $('detail-note');
    if (note) note.textContent = cardLines(card, dest).join('，');
    var d1 = $('detail-date');
    if (d1) d1.textContent = fmtDate(card.t);
    var d2 = $('detail-gift');
    if (d2) d2.textContent = card.g || t().none;
    var d3 = $('detail-pal');
    if (d3) d3.textContent = card.p || t().none;
    var lblDate = $('lbl-detail-date');
    if (lblDate) lblDate.textContent = t().dateLbl;
    var lblGift = $('lbl-detail-gift');
    if (lblGift) lblGift.textContent = t().giftLbl;
    var lblPal = $('lbl-detail-pal');
    if (lblPal) lblPal.textContent = t().palLbl;
    var btnSave = $('btn-detail-png');
    if (btnSave) btnSave.textContent = t().saveThis;
    var btnCopy = $('btn-detail-copy');
    if (btnCopy) btnCopy.textContent = t().copyThis;
    var cv = $('detail-canvas');
    drawCard(cv, card, 600, 800);
  }

  function closeDetail() {
    var box = $('detail');
    if (box) box.hidden = true;
    state.detail = null;
  }

  function exportCard(card) {
    if (!card) return;
    var api = window.KuroSkill;
    if (!api || !api.image) {
      showToast(t().fail);
      return;
    }
    var cv = document.createElement('canvas');
    drawCard(cv, card, 1200, 1600);
    var dest = destById(card.d);
    var name = 'kurocat-' + dest.id + '-' + fmtDate(card.t).replace(/\./g, '') + '.png';
    var url = '';
    try {
      url = cv.toDataURL('image/png');
    } catch (e) {
      showToast(t().fail);
      return;
    }
    try {
      api.image
        .savePng(url, name)
        .then(function () {
          showToast(t().saved);
        })
        .catch(function () {
          showToast(t().fail);
        });
    } catch (e) {
      showToast(t().fail);
    }
  }

  function copyCard(card) {
    var api = window.KuroSkill;
    if (!card || !api || !api.image || typeof api.image.copyPng !== 'function') return;
    var cv = document.createElement('canvas');
    drawCard(cv, card, 1200, 1600);
    try {
      api.image
        .copyPng(cv.toDataURL('image/png'))
        .then(function () {
          showToast(t().copied);
        })
        .catch(function () {});
    } catch (e) {}
  }

  // ---------- 持久化 ----------

  function persist() {
    var api = window.KuroSkill;
    if (!api || !api.storage || typeof api.storage.set !== 'function') return;
    try {
      api.storage
        .set('travel', {
          v: 1,
          cards: store.cards,
          trip: store.trip,
          bento: store.bento,
          lastDay: store.lastDay,
          bag: store.bag,
          pals: store.pals,
          stats: store.stats,
          ui: { bubble: !!state.bridgeBubble, dock: !!state.bridgeDock, tab: state.tab },
        })
        .then(function () {})
        .catch(function () {});
    } catch (e) {}
  }

  function applyStored(raw) {
    if (!raw || typeof raw !== 'object') return;
    if (Array.isArray(raw.cards)) {
      store.cards = raw.cards.filter(function (c) {
        return c && typeof c.d === 'string';
      });
    }
    if (raw.trip && typeof raw.trip === 'object' && typeof raw.trip.dest === 'string') {
      store.trip = {
        dest: raw.trip.dest,
        departAt: Number(raw.trip.departAt) || Date.now(),
        returnAt: Number(raw.trip.returnAt) || Date.now(),
        bento: !!raw.trip.bento,
      };
    }
    if (typeof raw.bento === 'number' && raw.bento >= 0) store.bento = Math.min(BENTO_CAP, Math.floor(raw.bento));
    if (typeof raw.lastDay === 'string') store.lastDay = raw.lastDay;
    if (raw.bag && typeof raw.bag === 'object') store.bag = raw.bag;
    if (Array.isArray(raw.pals)) store.pals = raw.pals.filter(function (p) {
      return typeof p === 'string';
    });
    if (raw.stats && typeof raw.stats === 'object') store.stats.trips = Number(raw.stats.trips) || 0;
    if (raw.ui && typeof raw.ui === 'object') {
      if (raw.ui.bubble === false) state.bridgeBubble = false;
      if (raw.ui.dock === false) state.bridgeDock = false;
      if (raw.ui.tab === 'inbox' || raw.ui.tab === 'album' || raw.ui.tab === 'bag') state.tab = raw.ui.tab;
    }
  }

  function rollDaily() {
    var today = todayIso();
    if (store.lastDay !== today) {
      store.lastDay = today;
      store.bento = Math.min(BENTO_CAP, (Number(store.bento) || 0) + 1);
      persist();
    }
  }

  function updateDock(force) {
    var away = isAway();
    if (away) {
      var dest = destById(store.trip.dest);
      bridge.slot({
        value: fmtClock(tripRemainMs() / 1000),
        unit: state.lang === 'zh' ? '剩' : 'left',
        badge: dest.zh,
        accent: 'lime',
        tooltip: state.lang === 'zh' ? '点击回到旅行记' : 'Click to reopen the travel notes',
      });
    } else {
      bridge.slot({
        value: String(obtainedCount()) + '/' + DEST.length,
        unit: state.lang === 'zh' ? '册' : 'cards',
        badge: state.lang === 'zh' ? '🎒 ' + store.bento : '🎒 ' + store.bento,
        accent: 'violet',
        tooltip: state.lang === 'zh' ? '去送它出门' : 'Send the cat out',
      });
    }
  }

  // ---------- 事件 ----------

  function syncBridgeUI() {
    var b = $('toggle-bubble');
    var k = $('toggle-dock');
    if (b) {
      b.className = 'mini' + (state.bridgeBubble ? ' is-on' : '');
      b.textContent = state.lang === 'zh' ? '猫头顶气泡' : 'Pet bubble';
    }
    if (k) {
      k.className = 'mini' + (state.bridgeDock ? ' is-on' : '');
      k.textContent = state.lang === 'zh' ? '猫旁小条' : 'Side dock';
    }
  }

  function saveBridge() {
    persist();
  }

  function bind() {
    var goBtn = $('btn-go');
    if (goBtn) {
      goBtn.addEventListener('click', function () {
        goOut(false);
      });
    }
    var bentoBtn = $('btn-go-bento');
    if (bentoBtn) {
      bentoBtn.addEventListener('click', function () {
        goOut(true);
      });
    }
    var tabs = document.querySelectorAll('.tab');
    for (var i = 0; i < tabs.length; i++) {
      tabs[i].addEventListener('click', function (ev) {
        var el = ev.currentTarget;
        state.tab = el.getAttribute('data-tab') || 'inbox';
        render();
        persist();
      });
    }
    var btnPng = $('btn-png');
    if (btnPng) {
      btnPng.addEventListener('click', function () {
        var newest = store.cards[store.cards.length - 1];
        if (!newest) {
          showToast(t().emptyMail);
          return;
        }
        exportCard(newest);
      });
    }
    var dClose = $('detail-close');
    if (dClose) dClose.addEventListener('click', closeDetail);
    var dBox = $('detail');
    if (dBox) {
      dBox.addEventListener('click', function (ev) {
        if (ev.target === dBox) closeDetail();
      });
    }
    var dSave = $('btn-detail-png');
    if (dSave) {
      dSave.addEventListener('click', function () {
        exportCard(state.detail);
      });
    }
    var dCopy = $('btn-detail-copy');
    if (dCopy) {
      dCopy.addEventListener('click', function () {
        copyCard(state.detail);
      });
    }
    var tb = $('toggle-bubble');
    if (tb) {
      tb.addEventListener('click', function () {
        state.bridgeBubble = !state.bridgeBubble;
        if (!state.bridgeBubble && bridge.bubble) {
          try {
            bridge.bubble.dismiss();
          } catch (e) {}
        }
        syncBridgeUI();
        saveBridge();
      });
    }
    var td = $('toggle-dock');
    if (td) {
      td.addEventListener('click', function () {
        state.bridgeDock = !state.bridgeDock;
        if (!state.bridgeDock) bridge.clear();
        syncBridgeUI();
        saveBridge();
        if (state.bridgeDock) updateDock(true);
      });
    }
    syncBridgeUI();
  }

  function tick() {
    if (store.trip && tripRemainMs() <= 0) {
      settleTrip(false);
      return;
    }
    if (isAway()) {
      var cd = $('countdown');
      if (cd) cd.textContent = fmtClock(tripRemainMs() / 1000);
      updateDock(false);
    }
  }

  function loadCatImage(dataUrl) {
    return new Promise(function (resolve) {
      if (!dataUrl) {
        resolve(null);
        return;
      }
      var img = new Image();
      img.onload = function () {
        resolve(img);
      };
      img.onerror = function () {
        resolve(null);
      };
      img.src = dataUrl;
    });
  }

  function applyLocale() {
    var noteEl = document.querySelector('.note');
    if (noteEl) noteEl.textContent = t().note;
  }

  function init() {
    bind();
    render();

    var api = window.KuroSkill;
    if (!api) {
      // 演示数据：无宿主时也能看到相册与信箱长什么样
      store.cards = [
        { id: 'demo1', d: 'hangzhou', r: 'epic', t: Date.now() - 3600000, g: '龙井', p: '白鹭' },
        { id: 'demo2', d: 'chengdu', r: 'common', t: Date.now() - 7200000, g: '盖碗茶', p: '' },
        { id: 'demo3', d: 'lhasa', r: 'legend', t: Date.now() - 86400000, g: '甜茶', p: '岩羊' },
      ];
      store.bag = { 龙井: 2, 盖碗茶: 1, 甜茶: 1 };
      store.pals = ['白鹭', '岩羊'];
      store.bento = 2;
      store.stats.trips = 3;
      state.ready = true;
      render();
      return;
    }

    bridge.init(api);

    var chain = Promise.resolve();

    chain = chain
      .then(function () {
        if (typeof api.ready !== 'function') return null;
        return api.ready().catch(function () {
          return null;
        });
      })
      .then(function (info) {
        if (info && typeof info.locale === 'string') {
          state.lang = info.locale.toLowerCase().indexOf('zh') === 0 ? 'zh' : 'en';
        }
        if (info && info.petMeta) state.catName = info.petMeta.catName;
        if (api.pet && typeof api.pet.getMeta === 'function') {
          return api.pet.getMeta().catch(function () {
            return null;
          });
        }
        return null;
      })
      .then(function (meta) {
        if (meta) {
          if (typeof meta.catName === 'string') state.catName = meta.catName;
          if (typeof meta.locale === 'string') {
            state.lang = meta.locale.toLowerCase().indexOf('zh') === 0 ? 'zh' : 'en';
          }
        }
      })
      .then(function () {
        if (api.storage && typeof api.storage.get === 'function') {
          return api.storage
            .get('travel')
            .then(function (raw) {
              applyStored(raw);
              syncBridgeUI();
            })
            .catch(function () {});
        }
      })
      .then(function () {
        if (api.activity && typeof api.activity.getDay === 'function') {
          return api.activity
            .getDay(todayIso())
            .then(function (day) {
              if (day) {
                state.todayKeys = Number(day.totalKeys) || 0;
                var cd = $('dest-label');
                if (cd && !isAway()) renderStatus();
              }
            })
            .catch(function () {});
        }
      })
      .then(function () {
        if (api.pet && typeof api.pet.captureSnapshot === 'function') {
          // 抓客户端当前的 2D 猫形象，要一张正方形的大图，明信片导出到 1200 宽也够清晰
          var shot;
          try {
            shot = api.pet.captureSnapshot({ pose: 'current', width: 512, height: 512 });
          } catch (e) {
            shot = api.pet.captureSnapshot();
          }
          return Promise.resolve(shot)
            .then(function (snap) {
              if (snap && snap.dataUrl) {
                state.catSnap = snap.dataUrl;
                var img = $('cat-snap');
                var fb = $('cat-fallback');
                if (img) {
                  img.src = snap.dataUrl;
                  img.hidden = false;
                }
                if (fb) fb.hidden = true;
                return loadCatImage(snap.dataUrl);
              }
              return null;
            })
            .catch(function () {
              return null;
            });
        }
        return null;
      })
      .then(function (img) {
        if (img) state.catImg = img;
        rollDaily();
        if (store.trip && tripRemainMs() <= 0) settleTrip(false);
        if (api.on) {
          try {
            api.on('activity-tick', function (live) {
              if (live && (!live.date || live.date === todayIso())) {
                state.todayKeys = Number(live.totalKeys) || 0;
              }
            });
            api.on('pet-changed', function () {
              if (!api.pet || typeof api.pet.captureSnapshot !== 'function') return;
              var shot;
              try {
                shot = api.pet.captureSnapshot({ pose: 'current', width: 512, height: 512 });
              } catch (e) {
                shot = api.pet.captureSnapshot();
              }
              Promise.resolve(shot)
                .then(function (snap) {
                  if (snap && snap.dataUrl) {
                    return loadCatImage(snap.dataUrl).then(function (im) {
                      if (im) {
                        state.catImg = im;
                        render();
                      }
                    });
                  }
                  return null;
                })
                .catch(function () {});
            });
          } catch (e) {}
        }
        state.ready = true;
        applyLocale();
        render();
        updateDock(true);
        if (state.timer) clearInterval(state.timer);
        state.timer = setInterval(tick, 1000);
      });

    chain.catch(function () {
      state.ready = true;
      render();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();