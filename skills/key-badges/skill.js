(function () {
  'use strict';

  var TEXT = {
    zh: {
      title: '敲键成就徽章墙',
      sub: '铁铜银金传说，三十二枚徽章等你挂满整面墙',
      keys: '今日击键',
      clicks: '今日点击',
      streak: '连续天数',
      lifetime: '累计击键',
      next: '下一枚',
      noneNext: '本组已满，换一组看看',
      saved: '徽章墙已保存',
      copied: '已复制到剪贴板',
      fail: '保存失败，请重试',
      note: '100% 本地离线 · 只读汇总次数 · 不记录你打了什么字',
      cardTitle: '键鼠成就徽章墙',
      tabKeyboard: '键盘',
      tabMouse: '鼠标',
      tabStreak: '坚持',
      tabLifetime: '累计',
      tabHidden: '隐藏',
      calendarTitle: '最近 90 天打卡',
      calendarEmpty: '没有记录',
      calendarFull: '有输入',
      calendarBest: '最长连续',
      detailValue: '当前数值',
      detailTarget: '目标',
      detailDate: '解锁于',
      detailClue: '线索',
      detailLocked: '尚未解锁',
      days: '天',
      announceOne: '解锁「{name}」{tier}！',
      announceMulti: '连开 {n} 枚：{list}',
      tierIron: '铁',
      tierBronze: '铜',
      tierSilver: '银',
      tierGold: '金',
      tierLegend: '传说',
      unknown: '？？？',
      unitKey: '今日击键',
      unitClick: '今日点击',
      unitDay: '连续天数',
      unitTotal: '累计击键',
    },
    en: {
      title: 'Typing Badge Wall',
      sub: 'Iron to Legend, thirty-two badges to fill a whole wall',
      keys: 'Keys today',
      clicks: 'Clicks today',
      streak: 'Day streak',
      lifetime: 'Lifetime keys',
      next: 'Next up',
      noneNext: 'This shelf is full — try another',
      saved: 'Badge wall saved',
      copied: 'Copied to clipboard',
      fail: 'Save failed, try again',
      note: '100% local and offline · aggregate counts only · never records what you type',
      cardTitle: 'Keyboard Badge Wall',
      tabKeyboard: 'Keyboard',
      tabMouse: 'Mouse',
      tabStreak: 'Streak',
      tabLifetime: 'Lifetime',
      tabHidden: 'Hidden',
      calendarTitle: 'Last 90 days',
      calendarEmpty: 'No input',
      calendarFull: 'Active',
      calendarBest: 'Best run',
      detailValue: 'Current',
      detailTarget: 'Target',
      detailDate: 'Unlocked',
      detailClue: 'Clue',
      detailLocked: 'Still locked',
      days: 'days',
      announceOne: 'Unlocked {tier} “{name}”!',
      announceMulti: '{n} unlocked: {list}',
      tierIron: 'Iron',
      tierBronze: 'Bronze',
      tierSilver: 'Silver',
      tierGold: 'Gold',
      tierLegend: 'Legend',
      unknown: '???',
      unitKey: 'keys today',
      unitClick: 'clicks today',
      unitDay: 'days in a row',
      unitTotal: 'lifetime keys',
    },
  };

  var GROUPS = [
    { id: 'keyboard', ico: '⌨️' },
    { id: 'mouse', ico: '🖱️' },
    { id: 'streak', ico: '🔥' },
    { id: 'lifetime', ico: '🏆' },
    { id: 'hidden', ico: '🕵️' },
  ];

  var BADGES = [
    { id: 'kb-iron', g: 'keyboard', tier: 'iron', ico: '🐾', target: 500, pick: 'todayKeys', zh: '指尖初动', en: 'First Touch' },
    { id: 'kb-bronze', g: 'keyboard', tier: 'bronze', ico: '⌨️', target: 2000, pick: 'todayKeys', zh: '键盘热身', en: 'Warming Up' },
    { id: 'kb-silver', g: 'keyboard', tier: 'silver', ico: '⚡', target: 6000, pick: 'todayKeys', zh: '六千耐力', en: 'Six-K Grind' },
    { id: 'kb-gold', g: 'keyboard', tier: 'gold', ico: '👑', target: 12000, pick: 'todayKeys', zh: '万二之手', en: 'Twelve-K Hand' },
    { id: 'kb-legend', g: 'keyboard', tier: 'legend', ico: '🌌', target: 25000, pick: 'todayKeys', zh: '无我之境', en: 'No-Self Zone' },

    { id: 'ms-iron', g: 'mouse', tier: 'iron', ico: '🖱️', target: 100, pick: 'todayClicks', zh: '轻点一下', en: 'First Click' },
    { id: 'ms-bronze', g: 'mouse', tier: 'bronze', ico: '👆', target: 800, pick: 'todayClicks', zh: '点击上手', en: 'Click Ready' },
    { id: 'ms-silver', g: 'mouse', tier: 'silver', ico: '🎯', target: 3000, pick: 'todayClicks', zh: '三千点阵', en: 'Three-K Clicks' },
    { id: 'ms-gold', g: 'mouse', tier: 'gold', ico: '🧿', target: 6000, pick: 'todayClicks', zh: '点阵大师', en: 'Click Master' },
    { id: 'ms-legend', g: 'mouse', tier: 'legend', ico: '🪄', target: 12000, pick: 'todayClicks', zh: '鼠标幻术', en: 'Mouse Sorcery' },

    { id: 'st-iron', g: 'streak', tier: 'iron', ico: '🌱', target: 3, pick: 'streakDays', zh: '三天不辍', en: 'Three Days' },
    { id: 'st-bronze', g: 'streak', tier: 'bronze', ico: '🔥', target: 7, pick: 'streakDays', zh: '七日连击', en: 'Seven-Day Streak' },
    { id: 'st-silver', g: 'streak', tier: 'silver', ico: '🌟', target: 30, pick: 'streakDays', zh: '满月不歇', en: 'Full Month' },
    { id: 'st-gold', g: 'streak', tier: 'gold', ico: '🏅', target: 100, pick: 'streakDays', zh: '百日光阴', en: 'Hundred Days' },
    { id: 'st-legend', g: 'streak', tier: 'legend', ico: '🗓️', target: 365, pick: 'streakDays', zh: '一年之约', en: 'A Whole Year' },

    { id: 'lt-iron', g: 'lifetime', tier: 'iron', ico: '🌰', target: 50000, pick: 'lifetimeKeys', zh: '五万起步', en: 'Fifty-K Start' },
    { id: 'lt-bronze', g: 'lifetime', tier: 'bronze', ico: '🥉', target: 500000, pick: 'lifetimeKeys', zh: '半百万程', en: 'Half a Million' },
    { id: 'lt-silver', g: 'lifetime', tier: 'silver', ico: '🥈', target: 2000000, pick: 'lifetimeKeys', zh: '两百万迹', en: 'Two Million' },
    { id: 'lt-gold', g: 'lifetime', tier: 'gold', ico: '🥇', target: 8000000, pick: 'lifetimeKeys', zh: '八百万行', en: 'Eight Million' },
    { id: 'lt-legend', g: 'lifetime', tier: 'legend', ico: '🏆', target: 20000000, pick: 'lifetimeKeys', zh: '两千万碑', en: 'Twenty Million' },
  ];

  var HIDDEN = [
    { id: 'hd-night', tier: 'silver', ico: '🌙', zh: '夜猫子', en: 'Night Cat', clueZh: '在别人都睡着的时刻……', clueEn: 'While everyone else sleeps…' },
    { id: 'hd-early', tier: 'silver', ico: '🌅', zh: '早鸟', en: 'Early Bird', clueZh: '太阳还没醒，你已经开始了', clueEn: 'The sun is still asleep and you already started' },
    { id: 'hd-dual', tier: 'silver', ico: '🤝', zh: '左右双修', en: 'Both Hands', clueZh: '两只手都不肯闲着', clueEn: 'Neither hand takes a break' },
    { id: 'hd-weekend', tier: 'silver', ico: '🎉', zh: '周末双杀', en: 'Weekend Double', clueZh: '周六周日，一天都没歇', clueEn: 'Saturday and Sunday, both busy' },
    { id: 'hd-perpetual', tier: 'gold', ico: '⚙️', zh: '永动机', en: 'Perpetual Motion', clueZh: '一天里几乎每个小时都在动', clueEn: 'Almost every hour of the day moved' },
    { id: 'hd-smoke', tier: 'gold', ico: '🔥', zh: '键盘冒烟', en: 'Keyboard Smoking', clueZh: '键盘快要冒烟了', clueEn: 'The keyboard is about to smoke' },
    { id: 'hd-clicker', tier: 'gold', ico: '🖱️', zh: '鼠标杀手', en: 'Click Killer', clueZh: '鼠标也撑不住了', clueEn: 'Even the mouse gave up' },
    { id: 'hd-silence', tier: 'gold', ico: '🌫️', zh: '沉默', en: 'Silence', clueZh: '什么都没做，也是一种成就', clueEn: 'Doing nothing is also an achievement' },
    { id: 'hd-apart', tier: 'legend', ico: '🕯️', zh: '放下', en: 'Letting Go', clueZh: '你把桌面让给别的猫了？', clueEn: 'Did you hand the desk to another cat?' },
    { id: 'hd-comeback', tier: 'legend', ico: '🔁', zh: '屡败屡战', en: 'Try Again', clueZh: '断过几次，还在坚持', clueEn: 'Broke the chain a few times, still here' },
    { id: 'hd-firework', tier: 'legend', ico: '✨', zh: '烟火', en: 'Firework', clueZh: '一分钟里的烟花', clueEn: 'Fireworks within a minute' },
    { id: 'hd-debut', tier: 'legend', ico: '🎊', zh: '开门红', en: 'Grand Debut', clueZh: '第一天就闪亮登场', clueEn: 'Shining on day one' },
  ];

  var state = {
    lang: 'zh',
    group: 'keyboard',
    todayKeys: 0,
    todayClicks: 0,
    streakDays: 0,
    lifetimeKeys: 0,
    history: [],
    hourly: [],
    catSnap: null,
    catMeta: null,
    recentUnlock: [],
    silent: true,
    current: null,
    toastTimer: null,
    bridgeBubble: true,
    bridgeDock: true,
    sfx: true,
  };

  var store = {
    v: 2,
    days: {},
    months: {},
    best: { streak: 0, day: 0, dayDate: '' },
    first: '',
    flags: {},
    unlocked: {},
    seen: {},
    notifyDay: '',
    notifyCount: 0,
    dayGain: { d: '', n: 0 },
  };

  function t() {
    return TEXT[state.lang] || TEXT.zh;
  }

  // ---- v5.2.4+ 桌面桥接：猫头顶气泡 / 猫旁小条。老客户端没有这两个对象时全部静默跳过 ----
  var bridge = {
    bubble: null,
    dock: null,
    pet: null,
    supportsProgress: false,
    lastDockAt: 0,
    lastDockKey: '',
    actLast: {},
    actCount: 0,
    actWindowAt: 0,
    init: function (api) {
      if (!api) return;
      if (api.bubble && typeof api.bubble.show === 'function') bridge.bubble = api.bubble;
      if (api.dock && typeof api.dock.set === 'function') {
        bridge.dock = api.dock;
        bridge.supportsProgress = !!api.dock.supportsProgress;
      }
      if (api.pet) bridge.pet = api.pet;
    },
    // v5.2.5 起可让猫真做动作 / 真叫；老客户端没有 pet.react 时静默跳过
    act: function (action, ms, sound) {
      var pet = bridge.pet;
      if (!pet) return;
      try {
        if (action && typeof pet.react === 'function') {
          var now = Date.now();
          if (now - bridge.actWindowAt > 60000) {
            bridge.actWindowAt = now;
            bridge.actCount = 0;
          }
          if (bridge.actCount < 4 && !(bridge.actLast[action] && now - bridge.actLast[action] < 2000)) {
            bridge.actLast[action] = now;
            bridge.actCount += 1;
            var r = pet.react(action, { durationMs: ms || 2000 });
            if (r && typeof r.catch === 'function') r.catch(function () {});
          }
        }
        if (sound && state.sfx && typeof pet.playSfx === 'function') {
          var s = pet.playSfx(sound);
          if (s && typeof s.catch === 'function') s.catch(function () {});
        }
      } catch (e) {}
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
        var r = bridge.bubble.show(payload);
        if (r && typeof r.catch === 'function') r.catch(function () {});
        return true;
      } catch (e) {
        return false;
      }
    },
    slot: function (opt) {
      if (!bridge.dock || !state.bridgeDock || !opt) return false;
      var progKey = typeof opt.progress === 'number' && isFinite(opt.progress) ? opt.progress.toFixed(2) : '';
      var key = [opt.value, opt.unit || '', opt.badge || '', progKey].join('|');
      if (key === bridge.lastDockKey) return true;
      var payload = { value: bridge.clip(opt.value, 16) };
      if (opt.unit) payload.unit = bridge.clip(opt.unit, 10);
      if (opt.badge) payload.badge = bridge.clip(opt.badge, 12);
      if (opt.tooltip) payload.tooltip = bridge.clip(opt.tooltip, 60);
      if (opt.accent) payload.accent = opt.accent;
      if (bridge.supportsProgress && typeof opt.progress === 'number' && isFinite(opt.progress)) {
        payload.progress = Math.max(0, Math.min(1, opt.progress));
      }
      try {
        var r = bridge.dock.set(payload);
        if (r && typeof r.catch === 'function') r.catch(function () {});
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
        var r = bridge.dock.clear();
        if (r && typeof r.catch === 'function') r.catch(function () {});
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

  function accentOfTier(tier) {
    if (tier === 'legend') return 'violet';
    if (tier === 'gold') return 'amber';
    if (tier === 'silver') return 'sky';
    if (tier === 'copper') return 'amber';
    return 'rose';
  }

  function nextKeyboardBadge() {
    for (var i = 0; i < BADGES.length; i++) {
      if (BADGES[i].g !== 'keyboard') continue;
      if (!store.unlocked[BADGES[i].id]) return BADGES[i];
    }
    return null;
  }

  function updateDock(force) {
    var now = Date.now();
    if (!force && now - bridge.lastDockAt < 60000) return;
    bridge.lastDockAt = now;
    var nb = nextKeyboardBadge();
    var badge;
    var accent = 'sky';
    var progress = 1;
    if (nb) {
      var gap = Math.max(0, nb.target - state.todayKeys);
      badge = (state.lang === 'zh' ? '距' : 'to ') + tierLabel(nb.tier) + ' ' + num(gap);
      accent = accentOfTier(nb.tier);
      progress = nb.target > 0 ? Math.max(0, Math.min(1, state.todayKeys / nb.target)) : 1;
    } else {
      badge = state.lang === 'zh' ? '键盘全解锁' : 'All unlocked';
      accent = 'violet';
    }
    bridge.slot({
      value: num(state.todayKeys),
      unit: state.lang === 'zh' ? '键' : 'keys',
      badge: badge,
      accent: accent,
      progress: progress,
      tooltip: state.lang === 'zh' ? '点击回到徽章墙' : 'Click to reopen the wall',
    });
  }

  function $(id) {
    return document.getElementById(id);
  }

  function pad(n) {
    return n < 10 ? '0' + n : '' + n;
  }

  function isoOf(dt) {
    return dt.getFullYear() + '-' + pad(dt.getMonth() + 1) + '-' + pad(dt.getDate());
  }

  function todayIso() {
    return isoOf(new Date());
  }

  function addDays(dt, n) {
    var d = new Date(dt.getTime());
    d.setDate(d.getDate() + n);
    return d;
  }

  function num(n) {
    var v = Math.max(0, Math.round(n || 0));
    return v.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  function shortNum(n) {
    var v = Math.max(0, Math.round(n || 0));
    if (v >= 100000000) return (v / 100000000).toFixed(1).replace(/\.0$/, '') + '亿';
    if (v >= 10000) return (v / 10000).toFixed(1).replace(/\.0$/, '') + '万';
    return num(v);
  }

  function dayKeys(item) {
    if (!item) return 0;
    if (typeof item.totalKeys === 'number') return item.totalKeys;
    if (typeof item.keys === 'number') return item.keys;
    return 0;
  }

  function dayClicks(item) {
    if (!item) return 0;
    if (typeof item.totalClicks === 'number') return item.totalClicks;
    if (typeof item.clicks === 'number') return item.clicks;
    return 0;
  }

  function tierLabel(tier) {
    var d = t();
    var map = {
      iron: d.tierIron,
      bronze: d.tierBronze,
      silver: d.tierSilver,
      gold: d.tierGold,
      legend: d.tierLegend,
    };
    return map[tier] || tier;
  }

  function groupLabel(id) {
    var d = t();
    var map = {
      keyboard: d.tabKeyboard,
      mouse: d.tabMouse,
      streak: d.tabStreak,
      lifetime: d.tabLifetime,
      hidden: d.tabHidden,
    };
    return map[id] || id;
  }

  function unitOf(badge) {
    var d = t();
    if (badge.pick === 'todayClicks') return d.unitClick;
    if (badge.pick === 'streakDays') return d.unitDay;
    if (badge.pick === 'lifetimeKeys') return d.unitTotal;
    return d.unitKey;
  }

  function badgeValue(badge) {
    var v = state[badge.pick];
    return typeof v === 'number' ? v : 0;
  }

  function saveStore() {
    if (!window.KuroSkill || !window.KuroSkill.storage) return;
    try {
      window.KuroSkill.storage.set('board', store).then(function () {}).catch(function () {});
    } catch (e) {}
  }

  function scheduleSave() {
    if (state.saveTimer) clearTimeout(state.saveTimer);
    state.saveTimer = setTimeout(saveStore, 1200);
  }

  function normalizeStore(raw) {
    if (!raw || typeof raw !== 'object') return;
    if (raw.days && typeof raw.days === 'object') store.days = raw.days;
    if (raw.months && typeof raw.months === 'object') store.months = raw.months;
    if (raw.best && typeof raw.best === 'object') {
      store.best.streak = Number(raw.best.streak) || 0;
      store.best.day = Number(raw.best.day) || 0;
      store.best.dayDate = typeof raw.best.dayDate === 'string' ? raw.best.dayDate : '';
    }
    if (typeof raw.first === 'string') store.first = raw.first;
    if (raw.flags && typeof raw.flags === 'object') store.flags = raw.flags;
    if (raw.unlocked && typeof raw.unlocked === 'object') store.unlocked = raw.unlocked;
    if (raw.seen && typeof raw.seen === 'object') store.seen = raw.seen;
    if (typeof raw.notifyDay === 'string') store.notifyDay = raw.notifyDay;
    store.notifyCount = Number(raw.notifyCount) || 0;
    if (raw.dayGain && typeof raw.dayGain === 'object') {
      store.dayGain = { d: String(raw.dayGain.d || ''), n: Number(raw.dayGain.n) || 0 };
    }
  }

  function ingestHistory(hist) {
    var today = todayIso();
    for (var i = 0; i < hist.length; i++) {
      var h = hist[i];
      if (!h || !h.date) continue;
      var k = dayKeys(h);
      var c = dayClicks(h);
      var prev = store.days[h.date];
      if (!prev) {
        store.days[h.date] = [k, c];
      } else {
        if (k > prev[0]) prev[0] = k;
        if (c > prev[1]) prev[1] = c;
      }
    }
    var cur = store.days[today];
    if (!cur) store.days[today] = [state.todayKeys, state.todayClicks];
    else {
      cur[0] = Math.max(cur[0], state.todayKeys);
      cur[1] = Math.max(cur[1], state.todayClicks);
    }
  }

  function rollForward() {
    var cutoff = isoOf(addDays(new Date(todayIso() + 'T00:00:00'), -89));
    var dates = Object.keys(store.days);
    for (var i = 0; i < dates.length; i++) {
      var iso = dates[i];
      if (iso >= cutoff) continue;
      var pair = store.days[iso] || [0, 0];
      var key = iso.slice(0, 7);
      var mo = store.months[key];
      if (!mo || typeof mo !== 'object') mo = { k: 0, c: 0, n: 0, m: 0 };
      mo.k = (Number(mo.k) || 0) + (Number(pair[0]) || 0);
      mo.c = (Number(mo.c) || 0) + (Number(pair[1]) || 0);
      mo.n = (Number(mo.n) || 0) + 1;
      mo.m = Math.max(Number(mo.m) || 0, Number(pair[0]) || 0);
      store.months[key] = mo;
      delete store.days[iso];
    }
  }

  function seriesKeys(iso) {
    var pair = store.days[iso];
    if (pair) return Number(pair[0]) || 0;
    return 0;
  }

  function computeStreak() {
    var streak = 0;
    var cursor = new Date(todayIso() + 'T00:00:00');
    for (var i = 0; i < 400; i++) {
      var iso = isoOf(cursor);
      var v = seriesKeys(iso);
      if (v > 0) {
        streak += 1;
        cursor = addDays(cursor, -1);
      } else {
        break;
      }
    }
    return streak;
  }

  function computeLifetime() {
    var total = 0;
    var keys = Object.keys(store.days);
    for (var i = 0; i < keys.length; i++) total += Number(store.days[keys[i]][0]) || 0;
    var mkeys = Object.keys(store.months);
    for (var j = 0; j < mkeys.length; j++) total += Number(store.months[mkeys[j]].k) || 0;
    return total;
  }

  function windowSeries(n) {
    var base = new Date(todayIso() + 'T00:00:00');
    if (store.first) {
      var firstDt = new Date(store.first + 'T00:00:00');
      var span = Math.round((base.getTime() - firstDt.getTime()) / 86400000);
      if (span >= 0 && span + 1 < n) n = span + 1;
    }
    var out = [];
    for (var i = n - 1; i >= 0; i--) {
      var iso = isoOf(addDays(base, -i));
      out.push({ iso: iso, v: seriesKeys(iso) });
    }
    return out;
  }

  function longestRun(series) {
    var best = 0;
    var run = 0;
    var bestEnd = -1;
    for (var i = 0; i < series.length; i++) {
      if (series[i].v > 0) {
        run += 1;
        if (run > best) {
          best = run;
          bestEnd = i;
        }
      } else {
        run = 0;
      }
    }
    return { len: best, end: bestEnd };
  }

  var HIDDEN_TEST = {
    'hd-night': function (ctx) {
      for (var i = 0; i <= 4; i++) if ((ctx.hourly[i] || 0) > 0) return true;
      return false;
    },
    'hd-early': function (ctx) {
      for (var i = 5; i <= 7; i++) if ((ctx.hourly[i] || 0) > 0) return true;
      return false;
    },
    'hd-dual': function (ctx) {
      return ctx.todayKeys >= 6000 && ctx.todayClicks >= 3000;
    },
    'hd-weekend': function (ctx) {
      var sat = false;
      var sun = false;
      for (var i = 0; i < ctx.series.length; i++) {
        var iso = ctx.series[i].iso;
        var wd = new Date(iso + 'T00:00:00').getDay();
        if (ctx.series[i].v >= 3000) {
          if (wd === 6) sat = true;
          if (wd === 0) sun = true;
        }
      }
      return sat && sun;
    },
    'hd-perpetual': function (ctx) {
      var active = 0;
      for (var i = 0; i < 24; i++) if ((ctx.hourly[i] || 0) > 0) active += 1;
      return active >= 20;
    },
    'hd-smoke': function (ctx) {
      return ctx.todayKeys >= 20000;
    },
    'hd-clicker': function (ctx) {
      return ctx.todayClicks >= 10000;
    },
    'hd-silence': function (ctx) {
      var series = ctx.series;
      for (var i = 3; i < series.length; i++) {
        if (series[i].v > 0 && series[i - 1].v === 0 && series[i - 2].v === 0 && series[i - 3].v === 0) return true;
      }
      return false;
    },
    'hd-apart': function (ctx) {
      var series = ctx.series;
      var run = 0;
      for (var i = series.length - 1; i >= 0; i--) {
        if (series[i].v === 0) run += 1;
        else break;
      }
      if (run >= 30) return true;
      var longest = 0;
      var cur = 0;
      for (var j = 0; j < series.length; j++) {
        if (series[j].v === 0) {
          cur += 1;
          if (cur > longest) longest = cur;
        } else {
          cur = 0;
        }
      }
      return longest >= 30;
    },
    'hd-comeback': function (ctx) {
      var gaps = 0;
      for (var i = 1; i < ctx.series.length; i++) {
        if (ctx.series[i].v > 0 && ctx.series[i - 1].v === 0) gaps += 1;
      }
      return gaps >= 5;
    },
    'hd-firework': function () {
      return false;
    },
    'hd-debut': function () {
      return false;
    },
  };

  function badgeById(id) {
    for (var i = 0; i < BADGES.length; i++) if (BADGES[i].id === id) return BADGES[i];
    for (var j = 0; j < HIDDEN.length; j++) if (HIDDEN[j].id === id) return HIDDEN[j];
    return null;
  }

  function unlockedToday(id) {
    var v = store.unlocked[id];
    return typeof v === 'string' ? v : '';
  }

  function isLocked(id) {
    return !store.unlocked[id];
  }

  function refresh(silent) {
    state.todayKeys = state.todayKeys || 0;
    ingestHistory(state.history || []);
    rollForward();
    state.streakDays = computeStreak();
    state.lifetimeKeys = computeLifetime();
    if (state.streakDays > (Number(store.best.streak) || 0)) store.best.streak = state.streakDays;
    if (state.todayKeys > (Number(store.best.day) || 0)) {
      store.best.day = state.todayKeys;
      store.best.dayDate = todayIso();
    }
    if (!store.first) store.first = todayIso();

    var ctx = {
      todayKeys: state.todayKeys,
      todayClicks: state.todayClicks,
      hourly: state.hourly || [],
      series: windowSeries(90),
      today: todayIso(),
    };

    var fresh = [];
    for (var i = 0; i < BADGES.length; i++) {
      var b = BADGES[i];
      if (!store.unlocked[b.id] && badgeValue(b) >= b.target) {
        store.unlocked[b.id] = todayIso();
        fresh.push(b.id);
      }
    }
    for (var j = 0; j < HIDDEN.length; j++) {
      var hb = HIDDEN[j];
      if (store.unlocked[hb.id]) continue;
      var test = HIDDEN_TEST[hb.id];
      if (!test) continue;
      var ok = false;
      try {
        ok = test(ctx);
      } catch (e) {
        ok = false;
      }
      if (ok) {
        store.unlocked[hb.id] = todayIso();
        fresh.push(hb.id);
      }
    }

    if (fresh.length && !silent) {
      var today = todayIso();
      var now = Date.now();
      var extra = [];
      if (store.first === today) {
        if (!store.dayGain || store.dayGain.d !== today) store.dayGain = { d: today, n: 0 };
        store.dayGain.n += fresh.length;
        if (store.dayGain.n >= 3 && !store.unlocked['hd-debut']) {
          store.unlocked['hd-debut'] = today;
          extra.push('hd-debut');
        }
      }
      state.recentUnlock = state.recentUnlock.filter(function (item) {
        return now - item < 60000;
      });
      for (var m = 0; m < fresh.length; m++) state.recentUnlock.push(now);
      if (state.recentUnlock.length >= 3 && !store.unlocked['hd-firework']) {
        store.unlocked['hd-firework'] = today;
        extra.push('hd-firework');
      }
      for (var e = 0; e < extra.length; e++) fresh.push(extra[e]);
    }

    renderAll();
    scheduleSave();
    updateDock(fresh.length > 0);

    if (fresh.length && !silent) announce(fresh);
    state.silent = false;
  }

  function announce(ids) {
    if (!ids.length) return;
    var today = todayIso();
    if (store.notifyDay !== today) {
      store.notifyDay = today;
      store.notifyCount = 0;
    }
    if (store.notifyCount >= 6) return;

    var loud = [];
    var quiet = [];
    for (var i = 0; i < ids.length; i++) {
      var id = ids[i];
      var b = badgeById(id);
      if (!b) continue;
      if (store.seen[id]) continue;
      store.seen[id] = 1;
      if (b.tier === 'silver' || b.tier === 'gold' || b.tier === 'legend') loud.push(b);
      else quiet.push(b);
    }

    var d = t();
    // v5.2.5：解锁时让猫做动作 + 叫（每档不同）
    var TIER_FX = {
      iron: { a: 'happy', s: 'click', ms: 1500 },
      bronze: { a: 'happy', s: 'click', ms: 1500 },
      silver: { a: 'cheer', s: 'chime', ms: 2000 },
      gold: { a: 'cheer', s: 'notice', ms: 2500 },
      legend: { a: 'cheer', s: 'chime', ms: 3000 },
    };
    var tierRank = { iron: 0, bronze: 1, silver: 2, gold: 3, legend: 4 };
    var topTier = null;
    var hasHidden = false;
    for (var hi = 0; hi < ids.length; hi++) if (String(ids[hi]).indexOf('hd-') === 0) hasHidden = true;
    for (var li = 0; li < loud.length; li++) {
      if (!topTier || (tierRank[loud[li].tier] || 0) > (tierRank[topTier] || 0)) topTier = loud[li].tier;
    }
    if (hasHidden) bridge.act('slow_blink', 2200, 'chime');
    else if (topTier && TIER_FX[topTier]) bridge.act(TIER_FX[topTier].a, TIER_FX[topTier].ms, TIER_FX[topTier].s);

    var wallTotal = BADGES.length + HIDDEN.length;
    var wallGot = 0;
    for (var wi = 0; wi < BADGES.length; wi++) if (store.unlocked[BADGES[wi].id]) wallGot += 1;
    for (var wj = 0; wj < HIDDEN.length; wj++) if (store.unlocked[HIDDEN[wj].id]) wallGot += 1;
    if (wallGot >= wallTotal && !store.flags.wallDone) {
      store.flags.wallDone = 1;
      scheduleSave();
      bridge.act('purr', 3500, 'purr');
    } else if (store.best && store.best.streak >= 90 && !store.flags.streak90) {
      store.flags.streak90 = 1;
      scheduleSave();
      bridge.act('purr', 3500, 'purr');
    }

    if (!loud.length) {
      if (quiet.length) showToast(badgeName(quiet[0]) + ' · ' + tierLabel(quiet[0].tier));
      return;
    }
    store.notifyCount += 1;
    var text;
    if (loud.length === 1) {
      text = d.announceOne
        .replace('{name}', badgeName(loud[0]))
        .replace('{tier}', tierLabel(loud[0].tier));
    } else {
      var list = [];
      var tally = {};
      for (var k = 0; k < loud.length; k++) {
        var key = tierLabel(loud[k].tier);
        tally[key] = (tally[key] || 0) + 1;
      }
      var keys = Object.keys(tally);
      for (var q = 0; q < keys.length; q++) list.push(keys[q] + '×' + tally[keys[q]]);
      text = d.announceMulti.replace('{n}', String(loud.length)).replace('{list}', list.join(' · '));
    }
    var who = state.catMeta && state.catMeta.catName ? state.catMeta.catName + ' ' : '';
    showToast(who + text);

    var said = false;
    if (loud.length === 1) {
      var one = loud[0];
      said = bridge.say({
        title: (state.lang === 'zh' ? '解锁 ' : 'Unlocked ') + badgeName(one),
        sub: tierLabel(one.tier) + ' · ' + (store.unlocked[one.id] || ''),
        icon: one.ico,
        actionLabel: state.lang === 'zh' ? '看徽章墙' : 'Open wall',
        accent: accentOfTier(one.tier),
        ttlMs: one.tier === 'legend' ? 20000 : 14000,
      });
    } else {
      var names = [];
      for (var n = 0; n < loud.length && names.length < 3; n++) names.push(badgeName(loud[n]));
      said = bridge.say({
        title: state.lang === 'zh' ? '一次解锁 ' + loud.length + ' 枚徽章' : loud.length + ' badges unlocked',
        sub: names.join(' · '),
        icon: '✨',
        actionLabel: state.lang === 'zh' ? '看徽章墙' : 'Open wall',
        accent: 'violet',
        ttlMs: 16000,
      });
    }
    if (!said) petRemind(text);
  }

  function badgeName(b) {
    if (!b) return '';
    if (b.g === 'hidden' || !b.g) {
      if (isLocked(b.id)) return t().unknown;
    }
    return state.lang === 'zh' ? b.zh : b.en;
  }

  function badgeNote(b) {
    if (!b) return '';
    if (b.g === 'hidden') {
      if (!store.unlocked[b.id]) return state.lang === 'zh' ? b.clueZh : b.clueEn;
      return (state.lang === 'zh' ? '已解锁 · ' : 'Unlocked · ') + store.unlocked[b.id];
    }
    return num(b.target) + ' · ' + unitOf(b);
  }

  function groupBadges(group) {
    var out = [];
    if (group === 'hidden') {
      return HIDDEN.map(function (h) {
        return {
          id: h.id,
          g: 'hidden',
          tier: h.tier,
          ico: h.ico,
          zh: h.zh,
          en: h.en,
          clueZh: h.clueZh,
          clueEn: h.clueEn,
          target: 1,
        };
      });
    }
    for (var i = 0; i < BADGES.length; i++) if (BADGES[i].g === group) out.push(BADGES[i]);
    return out;
  }

  function groupUnlocked(group) {
    var list = groupBadges(group);
    var n = 0;
    for (var i = 0; i < list.length; i++) if (store.unlocked[list[i].id]) n += 1;
    return n;
  }

  function renderStats() {
    var d = t();
    var kEl = $('today-keys');
    var cEl = $('today-clicks');
    var sEl = $('streak-value');
    var lEl = $('lifetime-value');
    if (kEl) kEl.textContent = num(state.todayKeys);
    if (cEl) cEl.textContent = num(state.todayClicks);
    if (sEl) sEl.textContent = String(state.streakDays);
    if (lEl) lEl.textContent = shortNum(state.lifetimeKeys);
    var lb = document.querySelectorAll('.today .cell span');
    if (lb.length >= 4) {
      lb[0].textContent = d.keys;
      lb[1].textContent = d.clicks;
      lb[2].textContent = d.streak;
      lb[3].textContent = d.lifetime;
    }
  }

  function renderTabs() {
    var d = t();
    var nameMap = {
      keyboard: d.tabKeyboard,
      mouse: d.tabMouse,
      streak: d.tabStreak,
      lifetime: d.tabLifetime,
      hidden: d.tabHidden,
    };
    var tabs = document.querySelectorAll('.tab');
    for (var i = 0; i < tabs.length; i++) {
      var g = tabs[i].getAttribute('data-group');
      tabs[i].className = 'tab' + (g === state.group ? ' on' : '');
      var nm = tabs[i].querySelector('.tab-name');
      if (nm) nm.textContent = nameMap[g] || g;
      var ct = tabs[i].querySelector('.tab-count');
      if (ct) {
        var total = groupBadges(g).length;
        ct.textContent = groupUnlocked(g) + '/' + total;
      }
    }
  }

  function renderWall() {
    var wall = $('wall');
    if (!wall) return;
    wall.innerHTML = '';
    var list = groupBadges(state.group);
    wall.className = 'wall' + (state.group === 'hidden' ? '' : '');
    for (var i = 0; i < list.length; i++) {
      var b = list[i];
      var on = !!store.unlocked[b.id];
      var card = document.createElement('button');
      card.type = 'button';
      card.className = 'badge ' + (on ? 'on' : 'off');
      card.setAttribute('data-tier', b.tier);
      card.setAttribute('data-id', b.id);

      var top = document.createElement('div');
      top.className = 'badge-top';
      var ico = document.createElement('span');
      ico.className = 'badge-ico';
      ico.textContent = on || !b.g ? b.ico : '🔒';
      var name = document.createElement('span');
      name.className = 'badge-name';
      name.textContent = badgeName(b);
      var tag = document.createElement('span');
      tag.className = 'tier-tag';
      tag.setAttribute('data-tier', b.tier);
      tag.textContent = tierLabel(b.tier);
      top.append(ico, name, tag);

      var note = document.createElement('p');
      note.className = 'badge-note';
      note.textContent = badgeNote(b);

      var bar = document.createElement('div');
      bar.className = 'badge-bar';
      var fill = document.createElement('i');
      var pct = 100;
      if (b.g !== 'hidden') {
        pct = Math.max(0, Math.min(1, badgeValue(b) / b.target)) * 100;
      } else {
        pct = on ? 100 : 0;
      }
      fill.style.width = pct.toFixed(1) + '%';
      bar.appendChild(fill);

      card.append(top, note, bar);
      card.addEventListener('click', makeDetailHandler(b));
      wall.appendChild(card);
    }
  }

  function renderCalendar() {
    var box = $('calendar');
    var grid = $('calendar-grid');
    if (!box || !grid) return;
    if (state.group !== 'streak') {
      box.hidden = true;
      return;
    }
    box.hidden = false;
    var d = t();
    var head = $('lbl-calendar');
    if (head) head.textContent = d.calendarTitle;
    var emptyLb = $('lbl-empty');
    var fullLb = $('lbl-full');
    var bestLb = $('lbl-best');
    if (emptyLb) emptyLb.textContent = d.calendarEmpty;
    if (fullLb) fullLb.textContent = d.calendarFull;
    if (bestLb) bestLb.textContent = d.calendarBest;

    var series = windowSeries(90);
    var run = longestRun(series);
    var bestIso = {};
    if (run.len > 0 && run.end >= 0) {
      for (var i = run.end - run.len + 1; i <= run.end; i++) bestIso[series[i].iso] = 1;
    }
    var active = 0;
    for (var j = 0; j < series.length; j++) if (series[j].v > 0) active += 1;
    var sumEl = $('calendar-sum');
    if (sumEl) sumEl.textContent = active + '/' + series.length + ' · ' + d.days;

    grid.innerHTML = '';
    var today = todayIso();
    for (var k = 0; k < series.length; k++) {
      var cell = document.createElement('div');
      var cls = 'day';
      if (series[k].v > 0) cls += ' on';
      if (bestIso[series[k].iso]) cls += ' best';
      if (series[k].iso === today) cls += ' today';
      cell.className = cls;
      cell.title = series[k].iso;
      grid.appendChild(cell);
    }
  }

  function renderProgress() {
    var d = t();
    var list = groupBadges(state.group);
    var best = null;
    for (var i = 0; i < list.length; i++) {
      var b = list[i];
      if (store.unlocked[b.id]) continue;
      if (b.g === 'hidden') continue;
      var val = badgeValue(b);
      var ratio = val / b.target;
      if (!best || ratio > best.ratio) best = { b: b, val: val, ratio: ratio };
    }
    var nextEl = $('next-text');
    var fillEl = $('bar-fill');
    var lbl = $('lbl-next');
    if (lbl) lbl.textContent = state.group === 'hidden' ? (state.lang === 'zh' ? '收集进度' : 'Collected') : d.next;
    if (state.group === 'hidden') {
      var hn = groupUnlocked('hidden');
      if (nextEl) nextEl.textContent = d.tabHidden + ' ' + hn + '/' + HIDDEN.length;
      if (fillEl) fillEl.style.width = ((hn / HIDDEN.length) * 100).toFixed(1) + '%';
      return;
    }
    if (!best) {
      if (nextEl) nextEl.textContent = d.noneNext;
      if (fillEl) fillEl.style.width = '100%';
      return;
    }
    if (nextEl) {
      var name = state.lang === 'zh' ? best.b.zh : best.b.en;
      nextEl.textContent = name + ' · ' + num(best.val) + ' / ' + num(best.b.target);
    }
    if (fillEl) fillEl.style.width = (best.ratio * 100).toFixed(1) + '%';
  }

  function renderAll() {
    var d = t();
    var titleEl = $('title');
    if (titleEl) {
      titleEl.textContent = state.catMeta && state.catMeta.catName
        ? (state.lang === 'zh' ? state.catMeta.catName + ' 的徽章墙' : state.catMeta.catName + "'s Badge Wall")
        : d.title;
    }
    var subEl = $('sub');
    if (subEl) subEl.textContent = d.sub;
    var noteEl = document.querySelector('.note');
    if (noteEl) noteEl.textContent = d.note;
    var pngBtn = $('btn-png');
    if (pngBtn) pngBtn.textContent = state.lang === 'zh' ? '保存徽章墙' : 'Save wall';
    var copyBtn = $('btn-copy');
    if (copyBtn) copyBtn.textContent = state.lang === 'zh' ? '复制到剪贴板' : 'Copy image';

    renderStats();
    renderTabs();
    renderWall();
    renderCalendar();
    renderProgress();
  }

  function showToast(msg) {
    var el = $('toast');
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    if (state.toastTimer) clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(function () {
      el.hidden = true;
    }, 2600);
  }

  function makeDetailHandler(b) {
    return function () {
      openDetail(b);
    };
  }

  function openDetail(b) {
    var d = t();
    state.current = b.id;
    var box = $('detail');
    if (!box) return;
    box.hidden = false;
    var ico = $('detail-ico');
    if (ico) ico.textContent = b.ico || '🏅';
    var nm = $('detail-name');
    if (nm) nm.textContent = badgeName(b);
    var tag = $('detail-tier');
    if (tag) {
      tag.textContent = tierLabel(b.tier);
      tag.setAttribute('data-tier', b.tier);
    }
    var on = !!store.unlocked[b.id];
    var note = $('detail-note');
    if (note) {
      if (b.g === 'hidden') note.textContent = (state.lang === 'zh' ? b.clueZh : b.clueEn) + ' · ' + (on ? tierLabel(b.tier) : d.detailLocked);
      else note.textContent = num(b.target) + ' · ' + unitOf(b);
    }
    var val = b.g === 'hidden' ? (on ? 1 : 0) : badgeValue(b);
    var target = b.g === 'hidden' ? 1 : b.target;
    var fill = $('detail-fill');
    if (fill) fill.style.width = (Math.max(0, Math.min(1, val / target)) * 100).toFixed(1) + '%';
    var vEl = $('detail-value');
    if (vEl) vEl.textContent = b.g === 'hidden' ? (on ? '1' : '0') : num(val);
    var tEl = $('detail-target');
    if (tEl) tEl.textContent = b.g === 'hidden' ? '1' : num(target);
    var dateEl = $('detail-date');
    if (dateEl) dateEl.textContent = on ? store.unlocked[b.id] : d.detailLocked;
    var lbV = $('lbl-detail-value');
    if (lbV) lbV.textContent = d.detailValue;
    var lbT = $('lbl-detail-target');
    if (lbT) lbT.textContent = d.detailTarget;
    var lbD = $('lbl-detail-date');
    if (lbD) lbD.textContent = d.detailDate;
  }

  function closeDetail() {
    var box = $('detail');
    if (box) box.hidden = true;
    state.current = null;
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.arcTo(x + w, y, x + w, y + r, r);
    ctx.lineTo(x + w, y + h - r);
    ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
    ctx.lineTo(x + r, y + h);
    ctx.arcTo(x, y + h, x, y + h - r, r);
    ctx.lineTo(x, y + r);
    ctx.arcTo(x, y, x + r, y, r);
    ctx.closePath();
  }

  function tierStroke(tier) {
    if (tier === 'iron') return '#7f8a96';
    if (tier === 'bronze') return '#b4773c';
    if (tier === 'silver') return '#a9b7c4';
    if (tier === 'gold') return '#c8952f';
    return '#b07be0';
  }

  function buildCard() {
    var d = t();
    var W = 1080;
    var H = 1620;
    var canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    var ctx = canvas.getContext('2d');

    var bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#fffdf6');
    bg.addColorStop(0.5, '#fdf5e4');
    bg.addColorStop(1, '#f3e6d0');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = 'rgba(255,255,255,0.94)';
    roundRect(ctx, 44, 44, W - 88, H - 88, 40);
    ctx.fill();
    ctx.strokeStyle = 'rgba(150,116,72,0.16)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#96752f';
    ctx.font = '600 22px sans-serif';
    ctx.fillText('KCS-KEY-BADGES', 84, 108);

    ctx.fillStyle = '#3a2c22';
    ctx.font = '700 46px sans-serif';
    ctx.fillText(d.cardTitle, 84, 168);

    var who = state.catMeta && state.catMeta.catName ? state.catMeta.catName : '';
    ctx.fillStyle = '#8b7a66';
    ctx.font = '400 20px sans-serif';
    ctx.fillText(who ? who + ' · ' + todayIso() : todayIso(), 84, 206);

    var img = null;
    if (state.catSnap) {
      var cache = new Image();
      cache.src = state.catSnap;
      if (cache.complete && cache.naturalWidth) img = cache;
    }
    if (img) {
      var box = 168;
      ctx.save();
      roundRect(ctx, W - 84 - box, 78, box, box, 24);
      ctx.clip();
      var sc = Math.min(box / img.width, box / img.height) * 0.92;
      ctx.drawImage(img, W - 84 - box + (box - img.width * sc) / 2, 78 + (box - img.height * sc) / 2, img.width * sc, img.height * sc);
      ctx.restore();
    }

    var stats = [
      { label: d.keys, value: num(state.todayKeys) },
      { label: d.clicks, value: num(state.todayClicks) },
      { label: d.streak, value: state.streakDays + ' ' + d.days },
      { label: d.lifetime, value: shortNum(state.lifetimeKeys) },
    ];
    for (var i = 0; i < stats.length; i++) {
      var x = 84 + i * 232;
      ctx.fillStyle = '#6b4a1e';
      ctx.font = '700 36px sans-serif';
      ctx.fillText(stats[i].value, x, 280);
      ctx.fillStyle = '#8b7a66';
      ctx.font = '400 17px sans-serif';
      ctx.fillText(stats[i].label, x, 310);
    }

    var groups = ['keyboard', 'mouse', 'streak', 'lifetime'];
    var gx = 84;
    var gw = W - 168;
    var cellW = (gw - 4 * 14) / 5;
    var cellH = 104;
    var gy = 348;
    for (var g = 0; g < groups.length; g++) {
      var gid = groups[g];
      ctx.fillStyle = '#8b7a66';
      ctx.font = '600 18px sans-serif';
      ctx.fillText(groupLabel(gid).toUpperCase(), gx, gy - 12);
      var list = groupBadges(gid);
      for (var c = 0; c < list.length; c++) {
        var b = list[c];
        var on = !!store.unlocked[b.id];
        var bx = gx + c * (cellW + 14);
        ctx.fillStyle = on ? '#fffaf0' : '#f4efe6';
        roundRect(ctx, bx, gy, cellW, cellH, 16);
        ctx.fill();
        ctx.strokeStyle = on ? tierStroke(b.tier) : 'rgba(150,116,72,0.2)';
        ctx.lineWidth = on ? 3 : 1.5;
        ctx.stroke();
        ctx.globalAlpha = on ? 1 : 0.55;
        ctx.fillStyle = '#3a2c22';
        ctx.font = '700 24px sans-serif';
        ctx.fillText(b.ico, bx + 14, gy + 34);
        ctx.font = '700 17px sans-serif';
        ctx.fillText(badgeName(b), bx + 14, gy + 64);
        ctx.fillStyle = '#8b7a66';
        ctx.font = '400 14px sans-serif';
        ctx.fillText(num(b.target), bx + 14, gy + 88);
        ctx.globalAlpha = 1;
      }
      gy += cellH + 42;
    }

    ctx.fillStyle = '#8b7a66';
    ctx.font = '600 18px sans-serif';
    ctx.fillText(groupLabel('hidden').toUpperCase() + ' · ' + groupUnlocked('hidden') + '/' + HIDDEN.length, gx, gy - 12);
    var hw = (gw - 2 * 14) / 3;
    var hh = 62;
    var hlist = groupBadges('hidden');
    for (var h = 0; h < hlist.length; h++) {
      var hb = hlist[h];
      var hx = gx + (h % 3) * (hw + 14);
      var hy = gy + Math.floor(h / 3) * (hh + 12);
      var hon = !!store.unlocked[hb.id];
      ctx.fillStyle = hon ? '#fffaf0' : '#f4efe6';
      roundRect(ctx, hx, hy, hw, hh, 14);
      ctx.fill();
      ctx.strokeStyle = hon ? tierStroke(hb.tier) : 'rgba(150,116,72,0.18)';
      ctx.lineWidth = hon ? 2.5 : 1.5;
      ctx.stroke();
      ctx.globalAlpha = hon ? 1 : 0.5;
      ctx.fillStyle = '#3a2c22';
      ctx.font = '700 20px sans-serif';
      ctx.fillText(hon ? hb.ico : '🔒', hx + 14, hy + 30);
      ctx.font = '400 15px sans-serif';
      ctx.fillText(badgeName(hb), hx + 44, hy + 32);
      ctx.globalAlpha = 1;
    }

    var calY = gy + 4 * (hh + 12) + 46;
    ctx.fillStyle = '#8b7a66';
    ctx.font = '600 18px sans-serif';
    var series = windowSeries(90);
    var run = longestRun(series);
    var bestIso = {};
    if (run.len > 0) for (var q = run.end - run.len + 1; q <= run.end; q++) bestIso[series[q].iso] = 1;
    ctx.fillText(d.calendarTitle, gx, calY - 10);
    var cs = 40;
    var gap = 8;
    for (var s = 0; s < series.length; s++) {
      var col = s % 15;
      var row = Math.floor(s / 15);
      var cx = gx + col * (cs + gap);
      var cy = calY + row * (cs + gap);
      ctx.fillStyle = series[s].v > 0 ? '#d8a53c' : 'rgba(150,116,72,0.12)';
      roundRect(ctx, cx, cy, cs, cs, 7);
      ctx.fill();
      if (bestIso[series[s].iso]) {
        ctx.strokeStyle = 'rgba(200,149,47,0.9)';
        ctx.lineWidth = 3;
        roundRect(ctx, cx, cy, cs, cs, 7);
        ctx.stroke();
      }
    }

    ctx.fillStyle = '#a2917a';
    ctx.font = '400 16px sans-serif';
    ctx.fillText(d.note, 84, H - 74);
    ctx.textAlign = 'right';
    ctx.fillText('KuroCat Skills · MIT', W - 84, H - 74);
    ctx.textAlign = 'left';

    return canvas.toDataURL('image/png');
  }

  function fileName() {
    return 'kurocat-badges-' + todayIso() + '.png';
  }

  function onSave() {
    var d = t();
    try {
      var dataUrl = buildCard();
      if (window.KuroSkill && window.KuroSkill.image && typeof window.KuroSkill.image.savePng === 'function') {
        window.KuroSkill.image.savePng(dataUrl, fileName()).then(function () {
          showToast(d.saved);
        }).catch(function () {
          showToast(d.fail);
        });
      } else {
        showToast(d.fail);
      }
    } catch (e) {
      showToast(d.fail);
    }
  }

  function onCopy() {
    var d = t();
    try {
      var dataUrl = buildCard();
      if (window.KuroSkill && window.KuroSkill.image && typeof window.KuroSkill.image.copyPng === 'function') {
        window.KuroSkill.image.copyPng(dataUrl).then(function () {
          showToast(d.copied);
        }).catch(function () {
          showToast(d.fail);
        });
      } else {
        showToast(d.fail);
      }
    } catch (e) {
      showToast(d.fail);
    }
  }

  function demoHistory() {
    var out = [];
    var base = new Date(todayIso() + 'T00:00:00');
    for (var i = 1; i <= 40; i++) {
      if (i % 7 === 0) continue;
      var iso = isoOf(addDays(base, -i));
      out.push({ date: iso, totalKeys: 1200 + ((i * 371) % 4800), totalClicks: 180 + ((i * 97) % 900) });
    }
    return out;
  }

  function demoDay() {
    var hourly = [];
    for (var i = 0; i < 24; i++) hourly.push(i >= 9 && i <= 18 ? 200 + ((i * 53) % 380) : 0);
    return { date: todayIso(), totalKeys: 6420, totalClicks: 3150, hourlyKeys: hourly };
  }

  function bindTabs() {
    var tabs = document.querySelectorAll('.tab');
    for (var i = 0; i < tabs.length; i++) {
      tabs[i].addEventListener('click', function (ev) {
        var g = ev.currentTarget.getAttribute('data-group');
        if (!g || g === state.group) return;
        state.group = g;
        renderTabs();
        renderWall();
        renderCalendar();
        renderProgress();
      });
    }
    var close = $('detail-close');
    if (close) close.addEventListener('click', closeDetail);
    var mask = $('detail');
    if (mask) {
      mask.addEventListener('click', function (ev) {
        if (ev.target === mask) closeDetail();
      });
    }
  }

  function syncSnapshot() {
    var api = window.KuroSkill;
    if (!api || !api.pet || typeof api.pet.captureSnapshot !== 'function') return;
    try {
      api.pet.captureSnapshot().then(function (snap) {
        if (snap && snap.dataUrl) {
          state.catSnap = snap.dataUrl;
          var img = $('cat-snap');
          var fb = $('cat-fallback');
          if (img) {
            img.src = snap.dataUrl;
            img.hidden = false;
          }
          if (fb) fb.hidden = true;
        }
      }).catch(function () {});
    } catch (e) {}
  }

  function syncBridgeUI() {
    var b = $('toggle-bubble');
    var k = $('toggle-dock');
    if (b) b.className = 'mini' + (state.bridgeBubble ? ' is-on' : '');
    if (k) k.className = 'mini' + (state.bridgeDock ? ' is-on' : '');
    if (b) b.textContent = state.lang === 'zh' ? '猫头顶气泡' : 'Pet bubble';
    if (k) k.textContent = state.lang === 'zh' ? '猫旁小条' : 'Side dock';
    var s = $('toggle-sfx');
    if (s) {
      s.className = 'mini' + (state.sfx ? ' is-on' : '');
      s.textContent = state.sfx ? (state.lang === 'zh' ? '技能音效' : 'Sound') : state.lang === 'zh' ? '已静音' : 'Muted';
    }
  }

  function saveBridge() {
    var api = window.KuroSkill;
    if (!api || !api.storage || typeof api.storage.set !== 'function') return;
    try {
      api.storage.set('bridge', { bubble: !!state.bridgeBubble, dock: !!state.bridgeDock, sfx: !!state.sfx }).then(function () {}).catch(function () {});
    } catch (e) {}
  }

  function bindBridge() {
    var b = $('toggle-bubble');
    if (b) {
      b.addEventListener('click', function () {
        state.bridgeBubble = !state.bridgeBubble;
        if (!state.bridgeBubble && bridge.bubble) {
          try {
            var r = bridge.bubble.dismiss();
            if (r && typeof r.catch === 'function') r.catch(function () {});
          } catch (e) {}
        }
        syncBridgeUI();
        saveBridge();
      });
    }
    var k = $('toggle-dock');
    if (k) {
      k.addEventListener('click', function () {
        state.bridgeDock = !state.bridgeDock;
        if (!state.bridgeDock) bridge.clear();
        syncBridgeUI();
        saveBridge();
        if (state.bridgeDock) updateDock(true);
      });
    }
    var s = $('toggle-sfx');
    if (s) {
      s.addEventListener('click', function () {
        state.sfx = !state.sfx;
        syncBridgeUI();
        saveBridge();
        if (state.sfx) bridge.act('slow_blink', 1200, 'click');
      });
    }
    syncBridgeUI();
  }

  function init() {
    var api = window.KuroSkill;
    var pngBtn = $('btn-png');
    if (pngBtn) pngBtn.addEventListener('click', onSave);
    var copyBtn = $('btn-copy');
    if (copyBtn) copyBtn.addEventListener('click', onCopy);
    bindTabs();
    bindBridge();
    bridge.init(api);

    if (!api) {
      state.lang = 'zh';
      state.history = demoHistory();
      var dd = demoDay();
      state.todayKeys = dd.totalKeys;
      state.todayClicks = dd.totalClicks;
      state.hourly = dd.hourlyKeys;
      store.first = isoOf(addDays(new Date(todayIso() + 'T00:00:00'), -40));
      state.silent = true;
      refresh(true);
      return;
    }

    var ready = function () {
      refresh(true);
    };

    var chain = Promise.resolve();

    chain = chain.then(function () {
      if (typeof api.ready !== 'function') return null;
      return api.ready().catch(function () { return null; });
    }).then(function (info) {
      if (info && typeof info.locale === 'string') {
        state.lang = info.locale.toLowerCase().indexOf('zh') === 0 ? 'zh' : 'en';
      }
      if (info && info.petMeta) state.catMeta = info.petMeta;
      if (api.pet && typeof api.pet.getMeta === 'function') {
        return api.pet.getMeta().catch(function () { return null; });
      }
      return null;
    }).then(function (meta) {
      if (meta) {
        state.catMeta = meta;
        if (typeof meta.locale === 'string') {
          state.lang = meta.locale.toLowerCase().indexOf('zh') === 0 ? 'zh' : 'en';
        }
      }
    }).then(function () {
      if (api.storage && typeof api.storage.get === 'function') {
        return api.storage.get('board').then(function (raw) {
          normalizeStore(raw);
        }).catch(function () {});
      }
    }).then(function () {
      if (api.storage && typeof api.storage.get === 'function') {
        return api.storage.get('bridge').then(function (ui) {
          if (ui && typeof ui === 'object') {
            if (ui.bubble === false) state.bridgeBubble = false;
            if (ui.dock === false) state.bridgeDock = false;
            if (ui.sfx === false) state.sfx = false;
          }
          syncBridgeUI();
        }).catch(function () {});
      }
    }).then(function () {
      if (api.activity) {
        var dayP = typeof api.activity.getDay === 'function' ? api.activity.getDay(todayIso()).catch(function () { return null; }) : Promise.resolve(null);
        var histP = typeof api.activity.getHistory === 'function' ? api.activity.getHistory(90).catch(function () { return null; }) : Promise.resolve(null);
        return Promise.all([dayP, histP]).then(function (res) {
          var day = res[0];
          var hist = res[1];
          if (Array.isArray(hist)) state.history = hist;
          if (day) {
            state.todayKeys = dayKeys(day);
            state.todayClicks = dayClicks(day);
            state.hourly = Array.isArray(day.hourlyKeys) ? day.hourlyKeys : [];
          }
        });
      }
    }).then(function () {
      syncSnapshot();
      if (api.on) {
        try {
          api.on('activity-tick', function (live) {
            if (live && (!live.date || live.date === todayIso())) {
              state.todayKeys = dayKeys(live);
              state.todayClicks = dayClicks(live);
              if (Array.isArray(live.hourlyKeys)) state.hourly = live.hourlyKeys;
              refresh(false);
            }
          });
          api.on('pet-changed', function () {
            syncSnapshot();
          });
        } catch (e) {}
      }
      ready();
    });

    chain.catch(function () {
      refresh(true);
    });

    setInterval(function () {
      updateDock(false);
    }, 60000);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
