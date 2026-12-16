(function () {
  'use strict';

  /* KuroCat · 抽烟记录（KCS-SMOKE-LOG）
     纯本地运行：所有数据只经 KuroSkill.storage.local 读写，
     不联网、不读取按键内容、不申请与输入链路相关的任何权限。 */

  var STORE_KEY = 'smoke.v1';
  var MAX_DAYS = 95;
  var ASHTRAY_MAX = 14;
  var RING_LEN = 263.9;
  var ARM_MS = 2600;
  var SAVE_DELAY = 350;
  var DAY_WATCH_MS = 30000;
  var SVGNS = 'http://www.w3.org/2000/svg';
  var FONT = '"PingFang SC","Hiragino Sans GB","Microsoft YaHei","Noto Sans SC",sans-serif';

  var TAGS = [
    { id: 'meal', zh: '饭后', en: 'Meal' },
    { id: 'stress', zh: '压力', en: 'Stress' },
    { id: 'sleepy', zh: '犯困', en: 'Sleepy' },
    { id: 'habit', zh: '习惯', en: 'Habit' },
    { id: 'social', zh: '社交', en: 'Social' }
  ];

  var I18N = {
    zh: {
      appName: '抽烟记录',
      unit: '根',
      subFmt: '今天 · 上限 {m} 根',
      streakFmt: '连续 {n} 天没超',
      avgFmt: '日均 {n} 根',
      ashtrayTitle: '今天的烟灰缸',
      ashtrayEmpty: '空着',
      ashtrayCount: '{n} 根',
      logTitle: '今天记下的',
      logNote: '{n} 根 · {b} 个牌子',
      brandPlaceholder: '抽的什么烟？',
      add: '记一根',
      undo: '撤销',
      undoArm: '再点一下撤销',
      holdBtn: '先忍 {m} 分钟',
      holdRunning: '忍着 · {t}',
      copy: '复制分享图',
      save: '保存 PNG',
      privacyMini: '100% 本地',
      footNote: '只记在本机 · 不联网 · 不读你键盘',
      trend7: '最近 7 天',
      trend30: '最近 30 天',
      trendAvg: '日均 {n} 根',
      trendHint: '虚线 = 上限',
      timelineEmpty: '今天还没记，烟灰缸是干净的。',
      settings: '设置',
      limitLabel: '每日上限',
      limitValue: '{n} 根',
      brandLabel: '常抽的烟',
      brandPh: '留空则每次手填',
      holdLabel: '「先忍一会儿」时长',
      dataLabel: '数据',
      clearToday: '清空今天',
      clearAll: '清空全部',
      confirmArm: '再点一下确认',
      drawerNote: '所有记录只存在本机隔离存储，不联网、不上传，也不读取按键内容。',
      toastCopied: '已复制，去粘贴吧',
      toastCopyFail: '复制失败，可以改用「保存 PNG」',
      toastSaved: '已保存：{p}',
      toastSaveFail: '保存失败，请确认已授予导出权限',
      toastUndone: '已撤销上一根',
      toastNoUndo: '今天还没记，没得撤',
      toastHoldDone: '忍过去了，这一根躲掉了',
      toastClearedToday: '今天的记录清空了',
      toastClearedAll: '全部记录清空了',
      toastNewDay: '新的一天，账本已翻页',
      dockUnit: '根',
      dockLeft: '剩 {n}',
      dockOver: '超 {n}',
      dockHold: '忍住中',
      dockTip: '今天 {c} / {m} 根',
      bubbleLog: '第 {n} 根，记下了',
      bubbleLogSub: '上限 {m} 根，还剩 {r} 根',
      bubbleOver: '今天第 {n} 根',
      bubbleOverSub: '已经超上限 {o} 根，喝口水缓缓',
      bubbleHoldTitle: '忍过来了',
      bubbleHoldSub: '这一根躲掉了，猫猫替你觉得值',
      shareSub: '上限 {m} 根 · 还剩 {r} 根',
      shareStats: '连续 {s} 天没超上限 · 近 7 天日均 {a} 根',
      shareBrands: '最近常抽：{b}',
      shareNoBrands: '这几天还没记过牌子',
      shareFoot: 'KuroCat 抽烟记录 · 只记在本机 · 不联网',
      quote0: '今天还没点，烟灰缸是干净的。',
      quote1: '缸里还很空，猫猫挺满意。',
      quote2: '离上限还剩 {r} 根，稳住。',
      quote3: '今天超了 {o} 根，明天往回找一点。'
    },
    en: {
      appName: 'Smoke Log',
      unit: 'pcs',
      subFmt: 'Today · limit {m}',
      streakFmt: '{n} days under limit',
      avgFmt: 'avg {n}/day',
      ashtrayTitle: 'Today’s ashtray',
      ashtrayEmpty: 'empty',
      ashtrayCount: '{n} pcs',
      logTitle: 'Logged today',
      logNote: '{n} pcs · {b} brands',
      brandPlaceholder: 'Which brand?',
      add: 'Log one',
      undo: 'Undo',
      undoArm: 'Tap again to undo',
      holdBtn: 'Hold {m} min',
      holdRunning: 'Holding · {t}',
      copy: 'Copy card',
      save: 'Save PNG',
      privacyMini: '100% local',
      footNote: 'Local only · no network · no keystrokes',
      trend7: 'Last 7 days',
      trend30: 'Last 30 days',
      trendAvg: 'avg {n}/day',
      trendHint: 'dashed = limit',
      timelineEmpty: 'Nothing logged yet — the ashtray is clean.',
      settings: 'Settings',
      limitLabel: 'Daily limit',
      limitValue: '{n}',
      brandLabel: 'Usual brand',
      brandPh: 'Leave blank to type each time',
      holdLabel: '“Hold a while” length',
      dataLabel: 'Data',
      clearToday: 'Clear today',
      clearAll: 'Clear all',
      confirmArm: 'Tap again to confirm',
      drawerNote: 'Everything is stored only in the isolated local store. No network, no upload, no keystroke access.',
      toastCopied: 'Copied — paste it anywhere',
      toastCopyFail: 'Copy failed — try “Save PNG”',
      toastSaved: 'Saved: {p}',
      toastSaveFail: 'Save failed — check the export permission',
      toastUndone: 'Last one removed',
      toastNoUndo: 'Nothing to undo today',
      toastHoldDone: 'You held it off — one less',
      toastClearedToday: 'Today cleared',
      toastClearedAll: 'All records cleared',
      toastNewDay: 'New day, fresh page',
      dockUnit: 'pcs',
      dockLeft: '{n} left',
      dockOver: '+{n}',
      dockHold: 'Holding',
      dockTip: 'Today {c} / {m}',
      bubbleLog: 'No. {n} logged',
      bubbleLogSub: 'Limit {m}, {r} left',
      bubbleOver: 'No. {n} today',
      bubbleOverSub: '{o} over the limit — sip some water',
      bubbleHoldTitle: 'You held it off',
      bubbleHoldSub: 'One cigarette dodged — the cat approves',
      shareSub: 'Limit {m} · {r} left',
      shareStats: '{s} days under limit · {a} per day (7d)',
      shareBrands: 'Recent brands: {b}',
      shareNoBrands: 'No brands logged these days',
      shareFoot: 'KuroCat Smoke Log · local only · no network',
      quote0: 'Nothing lit today — the ashtray is clean.',
      quote1: 'The ashtray is still mostly empty. The cat approves.',
      quote2: '{r} left before the limit. Steady.',
      quote3: '{o} over today — ease back tomorrow.'
    }
  };

  var state = {
    lang: 'zh',
    today: '',
    data: null,
    catUrl: '',
    catName: 'KuroCat',
    tag: '',
    range: 7,
    holdUntil: 0,
    holdTimer: null,
    dayTimer: null,
    saveTimer: null,
    armUndoUntil: 0,
    lastDockKey: '',
    toastTimer: null
  };

  /* ---------------- 基础工具 ---------------- */

  function $(id) {
    return document.getElementById(id);
  }

  function clearNode(node) {
    while (node && node.firstChild) node.removeChild(node.firstChild);
  }

  function pad2(n) {
    return (n < 10 ? '0' : '') + n;
  }

  function clampInt(v, min, max, dft) {
    var n = parseInt(v, 10);
    if (!isFinite(n)) return dft;
    if (n < min) return min;
    if (n > max) return max;
    return n;
  }

  function clamp01(v) {
    if (!isFinite(v)) return 0;
    if (v < 0) return 0;
    if (v > 1) return 1;
    return v;
  }

  function T(key) {
    var dict = I18N[state.lang] || I18N.zh;
    if (Object.prototype.hasOwnProperty.call(dict, key)) return dict[key];
    return I18N.zh[key] || key;
  }

  function fmt(tpl, map) {
    return String(tpl).replace(/\{(\w+)\}/g, function (m, k) {
      return map && map[k] != null ? String(map[k]) : m;
    });
  }

  function clip(s, n) {
    s = String(s == null ? '' : s);
    if (s.length <= n) return s;
    return s.slice(0, n - 1) + '…';
  }

  /* ---------------- 日期 ---------------- */

  function dayKeyOf(d) {
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  function todayKey() {
    return dayKeyOf(new Date());
  }

  function hhmmNow() {
    var d = new Date();
    return pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }

  function parseKey(key) {
    var p = String(key).split('-');
    return new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
  }

  function addDays(key, delta) {
    var d = parseKey(key);
    d.setDate(d.getDate() + delta);
    return dayKeyOf(d);
  }

  function weekdayOf(key) {
    var d = parseKey(key);
    if (state.lang === 'en') {
      return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d.getDay()];
    }
    return ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][d.getDay()];
  }

  function dateLabel(key) {
    var p = String(key).split('-');
    if (state.lang === 'en') {
      return Number(p[1]) + '/' + Number(p[2]) + ' ' + weekdayOf(key);
    }
    return Number(p[1]) + '月' + Number(p[2]) + '日 ' + weekdayOf(key);
  }

  function isDateKey(k) {
    if (typeof k !== 'string' || k.length !== 10) return false;
    if (k.charAt(4) !== '-' || k.charAt(7) !== '-') return false;
    var body = k.slice(0, 4) + k.slice(5, 7) + k.slice(8, 10);
    for (var i = 0; i < body.length; i++) {
      var ch = body.charAt(i);
      if (ch < '0' || ch > '9') return false;
    }
    return true;
  }

  /* ---------------- 宿主桥接 ---------------- */

  function ks() {
    return window.KuroSkill || null;
  }

  function storageApi() {
    var api = ks();
    if (api && api.storage && typeof api.storage.set === 'function' && typeof api.storage.get === 'function') {
      return api.storage;
    }
    return null;
  }

  function bubbleApi() {
    var api = ks();
    if (api && api.bubble && typeof api.bubble.show === 'function') return api.bubble;
    return null;
  }

  function dockApi() {
    var api = ks();
    if (api && api.dock && typeof api.dock.set === 'function') return api.dock;
    return null;
  }

  function imageApi() {
    var api = ks();
    if (api && api.image) return api.image;
    return null;
  }

  function dockFlag(name) {
    var dock = dockApi();
    return !!(dock && dock[name]);
  }

  function say(title, sub, accent, ttlMs) {
    var b = bubbleApi();
    if (!b) return;
    var payload = { title: clip(title, 72), ttlMs: ttlMs || 7000 };
    if (sub) payload.sub = clip(sub, 84);
    if (accent) payload.accent = accent;
    try {
      var r = b.show(payload);
      if (r && typeof r.catch === 'function') r.catch(function () {});
    } catch (e) {}
  }

  /* ---------------- 数据 ---------------- */

  function defaultData() {
    return {
      v: 1,
      createdAt: Date.now(),
      holdUntil: 0,
      prefs: { limit: 10, brand: '', brands: [], holdMin: 5 },
      days: {}
    };
  }

  function normalizeDay(raw) {
    var out = { logs: [] };
    if (!raw || typeof raw !== 'object') return out;
    if (Array.isArray(raw.logs)) {
      for (var i = 0; i < raw.logs.length; i++) {
        var l = raw.logs[i];
        if (!l || typeof l !== 'object') continue;
        out.logs.push({
          t: typeof l.t === 'string' ? l.t.slice(0, 5) : '--:--',
          b: typeof l.b === 'string' ? l.b.slice(0, 16) : '',
          g: typeof l.g === 'string' ? l.g.slice(0, 12) : ''
        });
      }
    } else if (typeof raw.n === 'number' && raw.n > 0) {
      out.n = Math.floor(raw.n);
    }
    return out;
  }

  function normalize(raw) {
    var d = defaultData();
    if (!raw || typeof raw !== 'object') return d;
    if (raw.createdAt) d.createdAt = Number(raw.createdAt) || Date.now();
    if (typeof raw.holdUntil === 'number' && raw.holdUntil > 0) d.holdUntil = raw.holdUntil;
    if (raw.prefs && typeof raw.prefs === 'object') {
      var p = raw.prefs;
      d.prefs.limit = clampInt(p.limit, 1, 40, 10);
      d.prefs.holdMin = clampInt(p.holdMin, 1, 60, 5);
      d.prefs.brand = typeof p.brand === 'string' ? p.brand.slice(0, 16) : '';
      if (Array.isArray(p.brands)) {
        var seen = {};
        for (var i = 0; i < p.brands.length; i++) {
          var b = p.brands[i];
          if (typeof b !== 'string') continue;
          b = b.slice(0, 16).trim();
          if (!b || seen[b]) continue;
          seen[b] = 1;
          d.prefs.brands.push(b);
          if (d.prefs.brands.length >= 10) break;
        }
      }
    }
    if (raw.days && typeof raw.days === 'object') {
      var keys = Object.keys(raw.days);
      for (var k = 0; k < keys.length; k++) {
        if (!isDateKey(keys[k])) continue;
        d.days[keys[k]] = normalizeDay(raw.days[keys[k]]);
      }
    }
    return d;
  }

  function ensureDay(key) {
    var k = key || state.today;
    var day = state.data.days[k];
    if (!day) {
      day = { logs: [] };
      state.data.days[k] = day;
    }
    if (!Array.isArray(day.logs)) day.logs = [];
    return day;
  }

  function dayCount(key) {
    var d = state.data && state.data.days[key];
    if (!d) return 0;
    if (Array.isArray(d.logs)) return d.logs.length;
    return Math.max(0, Math.floor(Number(d.n) || 0));
  }

  function limit() {
    return clampInt(state.data && state.data.prefs.limit, 1, 40, 10);
  }

  function todayCount() {
    return dayCount(state.today);
  }

  function rememberBrand(brand) {
    var b = String(brand || '').trim().slice(0, 16);
    if (!b) return;
    var list = state.data.prefs.brands.filter(function (x) { return x !== b; });
    list.unshift(b);
    state.data.prefs.brands = list.slice(0, 10);
  }

  function prune() {
    var keys = Object.keys(state.data.days).sort();
    while (keys.length > MAX_DAYS) {
      delete state.data.days[keys.shift()];
    }
    var remain = Object.keys(state.data.days);
    var keepFrom = addDays(state.today, -29);
    for (var i = 0; i < remain.length; i++) {
      var k = remain[i];
      if (k >= keepFrom) continue;
      var d = state.data.days[k];
      if (d && Array.isArray(d.logs) && d.logs.length > 0) {
        state.data.days[k] = { n: d.logs.length };
      }
    }
  }

  function flushSave() {
    var api = storageApi();
    if (!api || !state.data) return;
    try {
      var r = api.set(STORE_KEY, state.data);
      if (r && typeof r.catch === 'function') r.catch(function () {});
    } catch (e) {}
  }

  function scheduleSave() {
    if (state.saveTimer) return;
    state.saveTimer = window.setTimeout(function () {
      state.saveTimer = null;
      flushSave();
    }, SAVE_DELAY);
  }

  /* ---------------- 计算 ---------------- */

  function streakDays() {
    var lim = limit();
    var count = 0;
    var todayN = todayCount();
    var start = todayN > 0 ? 0 : -1;
    for (var i = start; i > -120; i--) {
      var k = i === 0 ? state.today : addDays(state.today, i);
      var n = dayCount(k);
      if (n === 0) {
        if (i === 0) continue;
        break;
      }
      if (n > lim) break;
      count++;
    }
    return count;
  }

  function avg7() {
    var total = 0;
    var used = 0;
    for (var i = 0; i < 7; i++) {
      var n = dayCount(addDays(state.today, -i));
      if (n > 0) {
        total += n;
        used++;
      }
    }
    if (!used) return 0;
    return Math.round((total / used) * 10) / 10;
  }

  function topBrands(days) {
    var map = {};
    for (var i = 0; i < days; i++) {
      var d = state.data.days[addDays(state.today, -i)];
      if (!d || !Array.isArray(d.logs)) continue;
      for (var j = 0; j < d.logs.length; j++) {
        var b = d.logs[j].b;
        if (!b) continue;
        map[b] = (map[b] || 0) + 1;
      }
    }
    var arr = Object.keys(map).map(function (b) { return { b: b, n: map[b] }; });
    arr.sort(function (x, y) { return y.n - x.n; });
    return arr.slice(0, 3);
  }

  function currentBrand() {
    var inp = $('brand-input');
    var typed = inp && inp.value ? inp.value.trim().slice(0, 16) : '';
    if (typed) return typed;
    return state.data && state.data.prefs.brand ? state.data.prefs.brand : '';
  }

  /* ---------------- 渲染：头部与数额 ---------------- */

  function renderHeader() {
    $('brand-name').textContent = T('appName');
    $('date-label').textContent = dateLabel(state.today);
    var inp = $('brand-input');
    if (inp) inp.setAttribute('placeholder', T('brandPlaceholder'));
    $('foot-note').textContent = T('footNote');
    $('privacy-mini').textContent = T('privacyMini');
    $('copy-label') && ($('copy-label').textContent = T('copy'));
    $('btn-copy').textContent = T('copy');
    $('btn-save').textContent = T('save');
    $('trend-hint').textContent = T('trendHint');
    $('timeline-empty').textContent = T('timelineEmpty');
    $('ashtray-title').textContent = T('ashtrayTitle');
    $('log-title').textContent = T('logTitle');
    $('drawer-title').textContent = T('settings');
  }

  function renderMeter() {
    var c = todayCount();
    var lim = limit();
    var pct = lim > 0 ? Math.min(100, Math.round((c / lim) * 100)) : 0;

    var num = $('count-num');
    num.textContent = String(c);
    $('unit-label').textContent = T('unit');
    $('count-sub').textContent = fmt(T('subFmt'), { m: lim });
    $('ring-fill').style.strokeDashoffset = String(RING_LEN * (1 - clamp01(c / lim)));
    $('ring-pct').textContent = pct + '%';

    var wrap = document.querySelector('.ring-wrap');
    if (wrap) {
      wrap.classList.toggle('is-over', c > lim);
      wrap.classList.toggle('is-safe', c <= lim * 0.6);
    }

    var streak = streakDays();
    var chip = $('chip-streak');
    chip.textContent = fmt(T('streakFmt'), { n: streak });
    chip.classList.toggle('streak-on', streak >= 3);
    $('chip-avg').textContent = fmt(T('avgFmt'), { n: avg7() });
  }

  /* ---------------- 渲染：烟灰缸 ---------------- */

  function svgEl(tag, attrs) {
    var node = document.createElementNS(SVGNS, tag);
    if (attrs) {
      for (var k in attrs) {
        if (Object.prototype.hasOwnProperty.call(attrs, k)) node.setAttribute(k, attrs[k]);
      }
    }
    return node;
  }

  function renderAshtray() {
    var svg = $('ashtray-svg');
    if (!svg) return;
    clearNode(svg);

    var count = todayCount();
    var shown = Math.min(count, ASHTRAY_MAX);

    svg.appendChild(svgEl('ellipse', { cx: 180, cy: 116, rx: 136, ry: 14, fill: '#f1e3d2' }));
    svg.appendChild(svgEl('ellipse', {
      cx: 180, cy: 108, rx: 136, ry: 17, fill: '#fbf2e6', stroke: '#e8d8c4', 'stroke-width': 1.2
    }));
    svg.appendChild(svgEl('ellipse', { cx: 180, cy: 106, rx: 112, ry: 12, fill: '#f4e8d7' }));

    $('ashtray-note').textContent = count === 0 ? T('ashtrayEmpty') : fmt(T('ashtrayCount'), { n: count });

    if (count === 0) {
      svg.appendChild(svgEl('ellipse', { cx: 180, cy: 106, rx: 98, ry: 9, fill: '#f8efe2' }));
      svg.appendChild(svgEl('path', {
        d: 'M132 106 Q180 98 228 106',
        fill: 'none',
        stroke: '#ecdfcd',
        'stroke-width': 1.4,
        'stroke-linecap': 'round'
      }));
      return;
    }

    var lastX = 0;
    var lastY = 0;
    for (var i = 0; i < shown; i++) {
      var col = i % 7;
      var row = Math.floor(i / 7);
      var x = 82 + col * 30 + ((i * 13) % 7) - 3;
      var y = 98 - row * 13 - ((i * 7) % 5);
      var rot = ((i * 37) % 15) - 7;
      var g = svgEl('g', { transform: 'translate(' + x + ',' + y + ') rotate(' + rot + ')' });

      g.appendChild(svgEl('rect', {
        x: 0, y: 0, width: 26, height: 6, rx: 3,
        fill: '#fffdf8', stroke: '#e6d6c2', 'stroke-width': 1
      }));
      g.appendChild(svgEl('rect', { x: 0, y: 0, width: 9, height: 6, rx: 2.6, fill: '#e0b98c' }));
      g.appendChild(svgEl('rect', {
        x: 21, y: 0.6, width: 5, height: 4.8, rx: 2,
        fill: i === shown - 1 ? '#d9773f' : '#c9b6a1'
      }));
      if (i === shown - 1) {
        g.appendChild(svgEl('circle', { cx: 23.5, cy: 3, r: 2.1, fill: '#e8894b', class: 'butt-ember' }));
      }
      svg.appendChild(g);
      lastX = x;
      lastY = y;
    }

    if (count > ASHTRAY_MAX) {
      var more = svgEl('text', {
        x: 330, y: 100, fill: '#a3907c', 'font-size': 12, 'text-anchor': 'end'
      });
      more.textContent = '+' + (count - ASHTRAY_MAX);
      svg.appendChild(more);
    }

    var smokeBase = 'M0 0 C -6 -8, 6 -14, 0 -22';
    for (var s = 0; s < 3; s++) {
      var p = svgEl('path', {
        d: smokeBase,
        fill: 'none',
        stroke: '#d9c9b6',
        'stroke-width': 1.5,
        'stroke-linecap': 'round',
        class: s === 0 ? 'smoke' : 'smoke d' + (s + 1)
      });
      p.setAttribute('transform', 'translate(' + (lastX + 23) + ',' + (lastY - 2 - s * 3) + ')');
      svg.appendChild(p);
    }
  }

  /* ---------------- 渲染：品牌 / 标签 / 时间轴 ---------------- */

  function renderBrands() {
    var box = $('brand-chips');
    if (!box) return;
    clearNode(box);
    var brands = state.data.prefs.brands.slice(0, 5);
    for (var i = 0; i < brands.length; i++) {
      (function (brand) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'brand-chip';
        btn.textContent = brand;
        btn.title = brand;
        if (brand === currentBrand()) btn.classList.add('active');
        btn.addEventListener('click', function () {
          var inp = $('brand-input');
          if (inp) inp.value = brand;
          renderBrands();
          updateAddLabel();
        });
        box.appendChild(btn);
      })(brands[i]);
    }
  }

  function tagLabel(id) {
    for (var i = 0; i < TAGS.length; i++) {
      if (TAGS[i].id === id) return state.lang === 'en' ? TAGS[i].en : TAGS[i].zh;
    }
    return '';
  }

  function initTags() {
    var btns = $('tag-bar').querySelectorAll('.tag');
    for (var i = 0; i < btns.length && i < TAGS.length; i++) {
      btns[i].setAttribute('data-tag', TAGS[i].id);
      btns[i].textContent = tagLabel(TAGS[i].id);
    }
  }

  function renderTags() {
    var btns = $('tag-bar').querySelectorAll('.tag');
    for (var i = 0; i < btns.length; i++) {
      var id = btns[i].getAttribute('data-tag');
      btns[i].textContent = tagLabel(id);
      btns[i].classList.toggle('active', !!id && id === state.tag);
    }
  }

  function renderTimeline() {
    var list = $('timeline');
    var empty = $('timeline-empty');
    if (!list) return;
    clearNode(list);

    var day = state.data.days[state.today];
    var logs = day && Array.isArray(day.logs) ? day.logs : [];
    var brands = {};

    for (var i = logs.length - 1; i >= 0; i--) {
      var log = logs[i];
      var li = document.createElement('li');

      var t = document.createElement('span');
      t.className = 't-time';
      t.textContent = log.t || '--:--';

      var dot = document.createElement('span');
      dot.className = 't-dot';

      var b = document.createElement('span');
      b.className = 't-brand';
      b.textContent = log.b || '—';

      li.appendChild(t);
      li.appendChild(dot);
      li.appendChild(b);

      if (log.g) {
        var tag = document.createElement('span');
        tag.className = 't-tag';
        tag.textContent = tagLabel(log.g);
        li.appendChild(tag);
      }
      list.appendChild(li);
      if (log.b) brands[log.b] = 1;
    }

    var hasLogs = logs.length > 0;
    list.classList.toggle('hidden', !hasLogs);
    empty.classList.toggle('hidden', hasLogs);

    $('log-note').textContent = hasLogs
      ? fmt(T('logNote'), { n: logs.length, b: Object.keys(brands).length })
      : '';
  }

  /* ---------------- 渲染：趋势 ---------------- */

  function roundRect(g, x, y, w, h, r) {
    var rr = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
    g.beginPath();
    g.moveTo(x + rr, y);
    g.arcTo(x + w, y, x + w, y + h, rr);
    g.arcTo(x + w, y + h, x, y + h, rr);
    g.arcTo(x, y + h, x, y, rr);
    g.arcTo(x, y, x + w, y, rr);
    g.closePath();
  }

  function renderTrend() {
    var cv = $('trend-canvas');
    if (!cv) return;
    var g = cv.getContext('2d');
    var W = cv.width;
    var H = cv.height;
    g.clearRect(0, 0, W, H);

    var n = state.range;
    var keys = [];
    var vals = [];
    for (var i = n - 1; i >= 0; i--) {
      var k = addDays(state.today, -i);
      keys.push(k);
      vals.push(dayCount(k));
    }

    var lim = limit();
    var maxV = Math.max(lim, 1);
    for (var j = 0; j < vals.length; j++) {
      if (vals[j] > maxV) maxV = vals[j];
    }

    var padT = 34;
    var padB = 52;
    var base = H - padB;
    var plotH = base - padT;
    var slot = W / n;
    var bw = Math.min(slot * 0.56, 46);

    g.strokeStyle = '#f0e6d9';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(0, base);
    g.lineTo(W, base);
    g.stroke();

    g.save();
    g.setLineDash([9, 8]);
    g.strokeStyle = '#cdbba6';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(0, base - (lim / maxV) * plotH);
    g.lineTo(W, base - (lim / maxV) * plotH);
    g.stroke();
    g.restore();

    g.textAlign = 'center';
    for (var b = 0; b < n; b++) {
      var bx = slot * b + slot / 2;
      var vh = (vals[b] / maxV) * plotH;
      if (vh > 0 && vh < 5) vh = 5;
      if (vh > 0) {
        g.fillStyle = vals[b] > lim ? '#c9705f' : (b === n - 1 ? '#b8703c' : '#e0b98c');
        roundRect(g, bx - bw / 2, base - vh, bw, vh, Math.min(7, vh / 2));
        g.fill();
      }
      if (n <= 7) {
        g.fillStyle = b === n - 1 ? '#6b6058' : '#b3a79b';
        g.font = '500 26px ' + FONT;
        g.fillText(weekdayOf(keys[b]), bx, base + 38);
        if (vals[b] > 0) {
          g.fillStyle = '#8c8076';
          g.font = '600 24px ' + FONT;
          g.fillText(String(vals[b]), bx, base - vh - 12);
        }
      } else if (b % 5 === 0) {
        var p = keys[b].split('-');
        g.fillStyle = '#b3a79b';
        g.font = '400 22px ' + FONT;
        g.fillText(String(Number(p[2])), bx, base + 34);
      }
    }
    g.textAlign = 'left';

    $('trend-title').textContent = T(n === 30 ? 'trend30' : 'trend7');
    $('trend-avg').textContent = fmt(T('trendAvg'), { n: avg7() });
  }

  /* ---------------- 渲染：控件 ---------------- */

  function updateAddLabel() {
    var b = currentBrand();
    $('add-label').textContent = T('add');
    $('add-brand').textContent = b;
  }

  function renderControls() {
    var holdBtn = $('btn-hold');
    var remainMs = state.holdUntil - Date.now();
    if (remainMs > 0) {
      var sec = Math.max(0, Math.round(remainMs / 1000));
      holdBtn.textContent = fmt(T('holdRunning'), { t: pad2(Math.floor(sec / 60)) + ':' + pad2(sec % 60) });
      holdBtn.classList.add('running');
    } else {
      holdBtn.textContent = fmt(T('holdBtn'), { m: clampInt(state.data.prefs.holdMin, 1, 60, 5) });
      holdBtn.classList.remove('running');
    }

    var undoBtn = $('btn-undo');
    if (Date.now() < state.armUndoUntil) {
      undoBtn.textContent = T('undoArm');
      undoBtn.classList.add('armed');
    } else {
      undoBtn.textContent = T('undo');
      undoBtn.classList.remove('armed');
    }

    updateAddLabel();
    $('btn-copy').textContent = T('copy');
    $('btn-save').textContent = T('save');
  }

  function renderAll() {
    renderHeader();
    renderMeter();
    renderAshtray();
    renderBrands();
    renderTags();
    renderTimeline();
    renderTrend();
    renderControls();
    syncDock(true);
  }

  /* ---------------- Dock 小条 ---------------- */

  function syncDock(force) {
    var dock = dockApi();
    if (!dock) return;

    var c = todayCount();
    var lim = limit();
    var remain = lim - c;
    var holding = state.holdUntil > Date.now();
    var value, unit, badge, accent, tip;

    if (holding) {
      value = '忍';
      unit = '';
      badge = T('dockHold');
      accent = 'amber';
      tip = fmt(T('dockTip'), { c: c, m: lim });
    } else {
      value = String(c);
      unit = T('dockUnit');
      badge = remain >= 0 ? fmt(T('dockLeft'), { n: remain }) : fmt(T('dockOver'), { n: -remain });
      accent = c <= lim * 0.6 ? 'lime' : 'amber';
      tip = fmt(T('dockTip'), { c: c, m: lim });
    }

    var progress = clamp01(lim > 0 ? c / lim : 0);
    var key = [value, unit, badge, accent, tip, progress.toFixed(3), holding ? String(state.holdUntil) : ''].join('|');
    if (!force && key === state.lastDockKey) return;
    state.lastDockKey = key;

    var payload = { value: value, unit: unit, badge: badge, accent: accent, tooltip: tip };
    if (dockFlag('supportsProgress')) payload.progress = progress;
    if (holding && dockFlag('supportsCountdown')) {
      payload.countdownTo = state.holdUntil;
      payload.onFinishBubble = {
        title: T('bubbleHoldTitle'),
        sub: T('bubbleHoldSub'),
        accent: 'lime',
        ttlMs: 12000
      };
    }

    try {
      var r = dock.set(payload);
      if (r && typeof r.catch === 'function') r.catch(function () {});
    } catch (e) {}
  }

  /* ---------------- 忍一会儿 ---------------- */

  function startHold() {
    var minutes = clampInt(state.data.prefs.holdMin, 1, 60, 5);
    state.holdUntil = Date.now() + minutes * 60000;
    state.data.holdUntil = state.holdUntil;
    scheduleSave();
    renderControls();
    syncDock(true);
    startHoldTicker();
  }

  function clearHold() {
    if (!state.holdUntil) return;
    state.holdUntil = 0;
    state.data.holdUntil = 0;
    if (state.holdTimer) {
      window.clearInterval(state.holdTimer);
      state.holdTimer = null;
    }
    scheduleSave();
    renderControls();
    syncDock(true);
  }

  function startHoldTicker() {
    if (state.holdTimer) window.clearInterval(state.holdTimer);
    state.holdTimer = window.setInterval(function () {
      if (!state.holdUntil) {
        window.clearInterval(state.holdTimer);
        state.holdTimer = null;
        return;
      }
      if (Date.now() >= state.holdUntil) {
        state.holdUntil = 0;
        state.data.holdUntil = 0;
        window.clearInterval(state.holdTimer);
        state.holdTimer = null;
        scheduleSave();
        renderControls();
        syncDock(true);
        showToast(T('toastHoldDone'));
        say(T('bubbleHoldTitle'), T('bubbleHoldSub'), 'lime', 12000);
        return;
      }
      renderControls();
    }, 1000);
  }

  /* ---------------- 记录动作 ---------------- */

  function addLog(brand, tag) {
    var day = ensureDay(state.today);
    var b = String(brand || '').trim().slice(0, 16);
    day.logs.push({ t: hhmmNow(), b: b, g: tag || '' });
    if (b) {
      state.data.prefs.brand = b;
      rememberBrand(b);
    }
    if (state.holdUntil) clearHold();

    prune();
    scheduleSave();
    renderAll();

    var count = todayCount();
    var lim = limit();
    var numEl = $('count-num');
    numEl.classList.remove('pop');
    void numEl.offsetWidth;
    numEl.classList.add('pop');

    if (count > lim) {
      say(fmt(T('bubbleOver'), { n: count }), fmt(T('bubbleOverSub'), { o: count - lim }), 'amber', 9000);
    } else {
      say(
        fmt(T('bubbleLog'), { n: count }),
        fmt(T('bubbleLogSub'), { m: lim, r: lim - count }),
        'lime',
        7000
      );
    }

    var inp = $('brand-input');
    if (inp) inp.value = '';
    renderBrands();
    updateAddLabel();
  }

  function undoLast() {
    var day = state.data.days[state.today];
    if (!day || !Array.isArray(day.logs) || day.logs.length === 0) {
      showToast(T('toastNoUndo'));
      return;
    }
    if (Date.now() < state.armUndoUntil) {
      day.logs.pop();
      state.armUndoUntil = 0;
      prune();
      scheduleSave();
      renderAll();
      showToast(T('toastUndone'));
    } else {
      state.armUndoUntil = Date.now() + ARM_MS;
      renderControls();
      window.setTimeout(function () {
        if (Date.now() >= state.armUndoUntil) renderControls();
      }, ARM_MS + 60);
    }
  }

  function updateLimit(next) {
    state.data.prefs.limit = clampInt(next, 1, 40, 10);
    scheduleSave();
    renderAll();
    syncDrawer();
  }

  function updateHoldMin(next) {
    state.data.prefs.holdMin = clampInt(next, 1, 60, 5);
    scheduleSave();
    renderControls();
    syncDrawer();
  }

  /* ---------------- 导出 ---------------- */

  function loadImage(src) {
    return new Promise(function (resolve) {
      if (!src) {
        resolve(null);
        return;
      }
      var img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = function () { resolve(null); };
      img.src = src;
    });
  }

  function drawFallbackCat(g, cx, baseY, k) {
    g.save();
    g.translate(cx, baseY);
    g.scale(k, k);
    g.fillStyle = '#3a322c';
    g.beginPath();
    g.ellipse(0, -68, 118, 74, 0, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.arc(0, -166, 76, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.moveTo(-68, -208);
    g.lineTo(-38, -280);
    g.lineTo(-4, -226);
    g.closePath();
    g.fill();
    g.beginPath();
    g.moveTo(68, -208);
    g.lineTo(38, -280);
    g.lineTo(4, -226);
    g.closePath();
    g.fill();
    g.fillStyle = '#fdf6ea';
    g.beginPath();
    g.arc(-26, -176, 10, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.arc(26, -176, 10, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#2d2621';
    g.beginPath();
    g.arc(-26, -176, 4.6, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.arc(26, -176, 4.6, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#d08a80';
    g.beginPath();
    g.moveTo(0, -156);
    g.lineTo(-7, -148);
    g.lineTo(7, -148);
    g.closePath();
    g.fill();
    g.fillStyle = '#3a322c';
    g.beginPath();
    g.ellipse(-56, -10, 26, 14, 0, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.ellipse(56, -10, 26, 14, 0, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#3a322c';
    g.lineWidth = 17;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(104, -46);
    g.quadraticCurveTo(192, -70, 166, -152);
    g.stroke();
    g.restore();
  }

  function drawShareAshtray(g, cx, cy, count) {
    g.save();
    g.fillStyle = '#f1e3d2';
    g.beginPath();
    g.ellipse(cx, cy + 8, 212, 22, 0, 0, Math.PI * 2);
    g.fill();

    g.fillStyle = '#fbf2e6';
    g.strokeStyle = '#e8d8c4';
    g.lineWidth = 2;
    g.beginPath();
    g.ellipse(cx, cy, 208, 28, 0, 0, Math.PI * 2);
    g.fill();
    g.stroke();

    g.fillStyle = '#f4e8d7';
    g.beginPath();
    g.ellipse(cx, cy - 3, 174, 19, 0, 0, Math.PI * 2);
    g.fill();

    if (count === 0) {
      g.restore();
      return;
    }

    var shown = Math.min(count, 12);
    for (var i = 0; i < shown; i++) {
      var col = i % 6;
      var row = Math.floor(i / 6);
      var x = cx - 132 + col * 47 + ((i * 9) % 7) - 3;
      var y = cy - 8 - row * 15;
      var rot = (((i * 29) % 13) - 6) * Math.PI / 180;
      g.save();
      g.translate(x, y);
      g.rotate(rot);
      g.fillStyle = '#fffdf8';
      g.strokeStyle = '#e6d6c2';
      g.lineWidth = 1.4;
      roundRect(g, 0, 0, 44, 10, 5);
      g.fill();
      g.stroke();
      g.fillStyle = '#e0b98c';
      roundRect(g, 0, 0, 15, 10, 5);
      g.fill();
      g.fillStyle = i === shown - 1 ? '#d9773f' : '#c9b6a1';
      roundRect(g, 34, 1, 10, 8, 4);
      g.fill();
      g.restore();
    }
    g.restore();
  }

  function drawShareBars(g, x, y, w, h) {
    var keys = [];
    var vals = [];
    for (var i = 6; i >= 0; i--) {
      var k = addDays(state.today, -i);
      keys.push(k);
      vals.push(dayCount(k));
    }

    var lim = limit();
    var maxV = Math.max(lim, 1);
    for (var j = 0; j < vals.length; j++) {
      if (vals[j] > maxV) maxV = vals[j];
    }

    var base = y + h;
    var slot = w / 7;
    var bw = Math.min(52, slot * 0.52);

    g.strokeStyle = '#eee2d4';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(x, base);
    g.lineTo(x + w, base);
    g.stroke();

    g.save();
    g.setLineDash([10, 8]);
    g.strokeStyle = '#cdbba6';
    g.beginPath();
    g.moveTo(x, base - (lim / maxV) * h);
    g.lineTo(x + w, base - (lim / maxV) * h);
    g.stroke();
    g.restore();

    g.textAlign = 'center';
    for (var b = 0; b < 7; b++) {
      var bx = x + slot * b + slot / 2;
      var vh = (vals[b] / maxV) * h;
      if (vh > 0 && vh < 4) vh = 4;
      if (vh > 0) {
        g.fillStyle = vals[b] > lim ? '#c9705f' : (b === 6 ? '#b8703c' : '#e0b98c');
        roundRect(g, bx - bw / 2, base - vh, bw, vh, Math.min(8, vh / 2));
        g.fill();
      }
      if (vals[b] > 0) {
        g.fillStyle = '#8c8076';
        g.font = '500 22px ' + FONT;
        g.fillText(String(vals[b]), bx, base - vh - 10);
      }
      g.fillStyle = '#a99c90';
      g.font = '400 22px ' + FONT;
      g.fillText(weekdayOf(keys[b]), bx, base + 30);
    }
    g.textAlign = 'left';
  }

  function shareQuote() {
    var c = todayCount();
    var lim = limit();
    if (c === 0) return T('quote0');
    if (c > lim) return fmt(T('quote3'), { o: c - lim });
    if (c <= Math.floor(lim * 0.6)) return T('quote1');
    return fmt(T('quote2'), { r: lim - c });
  }

  function buildShare() {
    return new Promise(function (resolve) {
      var W = 1080;
      var H = 1440;
      var cv = document.createElement('canvas');
      cv.width = W;
      cv.height = H;
      var g = cv.getContext('2d');
      var c = todayCount();
      var lim = limit();

      loadImage(state.catUrl).then(function (img) {
        var bg = g.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, '#fffdf9');
        bg.addColorStop(0.55, '#fdf5ec');
        bg.addColorStop(1, '#f6e9db');
        g.fillStyle = bg;
        g.fillRect(0, 0, W, H);

        var glow = g.createRadialGradient(W * 0.3, H * 0.34, 40, W * 0.3, H * 0.34, 640);
        glow.addColorStop(0, 'rgba(216,154,99,0.22)');
        glow.addColorStop(1, 'rgba(216,154,99,0)');
        g.fillStyle = glow;
        g.fillRect(0, 0, W, H);

        g.save();
        g.shadowColor = 'rgba(120,90,60,0.14)';
        g.shadowBlur = 40;
        g.shadowOffsetY = 14;
        g.fillStyle = 'rgba(255,253,250,0.96)';
        roundRect(g, 58, 58, W - 116, H - 116, 44);
        g.fill();
        g.restore();
        g.strokeStyle = 'rgba(236,226,214,0.95)';
        g.lineWidth = 2;
        roundRect(g, 58, 58, W - 116, H - 116, 44);
        g.stroke();

        g.textAlign = 'left';
        g.fillStyle = '#b8703c';
        g.font = '600 30px ' + FONT;
        g.fillText('KuroCat · ' + T('appName'), 120, 152);

        g.fillStyle = '#9a8f85';
        g.font = '400 28px ' + FONT;
        g.textAlign = 'right';
        g.fillText(dateLabel(state.today), W - 120, 152);
        g.textAlign = 'left';

        g.fillStyle = '#2d2621';
        g.font = '800 232px ' + FONT;
        var numStr = String(c);
        g.fillText(numStr, 116, 408);
        var nw = g.measureText(numStr).width;
        g.fillStyle = '#9a8f85';
        g.font = '600 44px ' + FONT;
        g.fillText(T('unit'), 116 + nw + 16, 396);

        g.fillStyle = '#6b6058';
        g.font = '500 32px ' + FONT;
        g.fillText(fmt(T('shareSub'), { m: lim, r: Math.max(0, lim - c) }), 120, 468);

        var baseY = 828;
        if (img) {
          var iw = img.width || 1;
          var ih = img.height || 1;
          var k = Math.min(560 / iw, 356 / ih);
          var dw = iw * k;
          var dh = ih * k;
          g.drawImage(img, W / 2 - dw / 2, baseY - dh, dw, dh);
        } else {
          drawFallbackCat(g, W / 2, baseY - 8, 0.92);
        }

        drawShareAshtray(g, W / 2, baseY + 74, c);

        g.textAlign = 'center';
        g.fillStyle = '#6b6058';
        g.font = '500 30px ' + FONT;
        g.fillText(fmt(T('shareStats'), { s: streakDays(), a: avg7() }), W / 2, 1000);

        drawShareBars(g, 120, 1032, W - 240, 168);

        g.textAlign = 'center';
        g.fillStyle = '#4a423b';
        g.font = '600 28px ' + FONT;
        var tops = topBrands(7);
        var brandsText = tops.length
          ? tops.map(function (t) { return t.b + ' ' + t.n; }).join(' · ')
          : '';
        g.fillText(tops.length ? fmt(T('shareBrands'), { b: brandsText }) : T('shareNoBrands'), W / 2, 1272);

        g.fillStyle = '#b8703c';
        g.font = '600 34px ' + FONT;
        g.fillText(shareQuote(), W / 2, 1326);

        g.fillStyle = '#a99c90';
        g.font = '400 24px ' + FONT;
        g.fillText(T('shareFoot'), W / 2, 1378);
        g.textAlign = 'left';

        resolve(cv.toDataURL('image/png'));
      });
    });
  }

  function toastImageResult(ok, path) {
    if (!ok) {
      showToast(T('toastSaveFail'));
      return;
    }
    showToast(path ? fmt(T('toastSaved'), { p: path }) : T('toastSaved').replace('{p}', 'PNG'));
  }

  function copyShare() {
    buildShare()
      .then(function (url) {
        var api = imageApi();
        if (!api || typeof api.copyPng !== 'function') {
          showToast(T('toastCopyFail'));
          return null;
        }
        return Promise.resolve(api.copyPng(url)).then(function () {
          showToast(T('toastCopied'));
        });
      })
      .catch(function () {
        showToast(T('toastCopyFail'));
      });
  }

  function saveShare() {
    buildShare()
      .then(function (url) {
        var api = imageApi();
        if (!api || typeof api.savePng !== 'function') {
          showToast(T('toastSaveFail'));
          return null;
        }
        var name = 'KuroCat-Smoke-' + state.today + '.png';
        return Promise.resolve(api.savePng(url, name)).then(function (res) {
          toastImageResult(true, res && res.path ? res.path : '');
        });
      })
      .catch(function () {
        showToast(T('toastSaveFail'));
      });
  }

  /* ---------------- 猫 ---------------- */

  function fallbackCatSvg() {
    var s = svgEl('svg', { viewBox: '0 0 200 200' });
    s.appendChild(svgEl('ellipse', { cx: 100, cy: 180, rx: 58, ry: 8, fill: '#efe2d2' }));
    s.appendChild(svgEl('path', { d: 'M100 168 C 62 168, 52 140, 54 118 C 56 96, 76 88, 100 88 C 124 88, 144 96, 146 118 C 148 140, 138 168, 100 168 Z', fill: '#3a322c' }));
    s.appendChild(svgEl('path', { d: 'M56 96 C 50 70, 52 60, 60 62 C 68 64, 76 74, 80 84 Z', fill: '#3a322c' }));
    s.appendChild(svgEl('path', { d: 'M144 96 C 150 70, 148 60, 140 62 C 132 64, 124 74, 120 84 Z', fill: '#3a322c' }));
    s.appendChild(svgEl('circle', { cx: 100, cy: 106, r: 40, fill: '#3a322c' }));
    s.appendChild(svgEl('circle', { cx: 86, cy: 100, r: 7.5, fill: '#fdf6ea' }));
    s.appendChild(svgEl('circle', { cx: 114, cy: 100, r: 7.5, fill: '#fdf6ea' }));
    s.appendChild(svgEl('circle', { cx: 86, cy: 100, r: 3.4, fill: '#2d2621' }));
    s.appendChild(svgEl('circle', { cx: 114, cy: 100, r: 3.4, fill: '#2d2621' }));
    s.appendChild(svgEl('path', { d: 'M96 116 L104 116 L100 121 Z', fill: '#d08a80' }));
    s.appendChild(svgEl('path', { d: 'M100 121 C 100 126, 94 128, 91 126', fill: 'none', stroke: '#2d2621', 'stroke-width': 1.6, 'stroke-linecap': 'round' }));
    s.appendChild(svgEl('path', { d: 'M100 121 C 100 126, 106 128, 109 126', fill: 'none', stroke: '#2d2621', 'stroke-width': 1.6, 'stroke-linecap': 'round' }));
    s.appendChild(svgEl('path', { d: 'M132 150 C 158 152, 166 134, 156 118', fill: 'none', stroke: '#3a322c', 'stroke-width': 9, 'stroke-linecap': 'round' }));
    return s;
  }

  function renderCat() {
    var img = $('cat-img');
    var fb = $('cat-fallback');
    if (!img || !fb) return;
    if (state.catUrl) {
      img.src = state.catUrl;
      img.classList.remove('hidden');
      fb.classList.add('hidden');
    } else {
      img.classList.add('hidden');
      fb.classList.remove('hidden');
      if (!fb.firstChild) fb.appendChild(fallbackCatSvg());
    }
  }

  function refreshCat() {
    var api = ks();
    var pet = api && api.pet;
    if (!pet || typeof pet.captureSnapshot !== 'function') {
      renderCat();
      return;
    }
    try {
      Promise.resolve(pet.captureSnapshot({ pose: 'current', width: 640, height: 480 }))
        .then(function (res) {
          if (res && res.dataUrl) state.catUrl = String(res.dataUrl);
          renderCat();
        })
        .catch(function () {
          renderCat();
        });
    } catch (e) {
      renderCat();
    }
  }

  /* ---------------- Toast ---------------- */

  function showToast(msg) {
    var t = $('toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.remove('hidden');
    if (state.toastTimer) window.clearTimeout(state.toastTimer);
    state.toastTimer = window.setTimeout(function () {
      t.classList.add('hidden');
    }, 2400);
  }

  /* ---------------- 设置抽屉 ---------------- */

  function buildPresets() {
    var limitBox = $('limit-presets');
    if (limitBox && !limitBox.firstChild) {
      [5, 10, 15, 20].forEach(function (v) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'preset';
        b.textContent = String(v);
        b.setAttribute('data-limit', String(v));
        b.addEventListener('click', function () { updateLimit(v); });
        limitBox.appendChild(b);
      });
    }

    var holdBox = $('hold-presets');
    if (holdBox && !holdBox.firstChild) {
      [5, 10, 15].forEach(function (v) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'preset';
        b.textContent = String(v) + (state.lang === 'en' ? ' min' : ' 分钟');
        b.setAttribute('data-hold', String(v));
        b.addEventListener('click', function () { updateHoldMin(v); });
        holdBox.appendChild(b);
      });
    }
  }

  function syncDrawer() {
    if (!state.data) return;
    var lim = limit();
    var inp = $('inp-limit');
    if (inp) inp.value = String(lim);
    $('limit-val').textContent = fmt(T('limitValue'), { n: lim });
    $('lbl-limit').textContent = T('limitLabel');
    $('lbl-brand').textContent = T('brandLabel');
    $('lbl-hold').textContent = T('holdLabel');
    $('lbl-data').textContent = T('dataLabel');
    $('drawer-note').textContent = T('drawerNote');
    $('btn-clear-today').textContent = T('clearToday');
    $('btn-clear-all').textContent = T('clearAll');

    var brandInp = $('inp-brand');
    if (brandInp && document.activeElement !== brandInp) brandInp.value = state.data.prefs.brand || '';
    if (brandInp) brandInp.setAttribute('placeholder', T('brandPh'));

    var lp = $('limit-presets').querySelectorAll('.preset');
    for (var i = 0; i < lp.length; i++) {
      lp[i].classList.toggle('active', Number(lp[i].getAttribute('data-limit')) === lim);
    }
    var hp = $('hold-presets').querySelectorAll('.preset');
    for (var j = 0; j < hp.length; j++) {
      hp[j].classList.toggle('active', Number(hp[j].getAttribute('data-hold')) === clampInt(state.data.prefs.holdMin, 1, 60, 5));
    }
  }

  function openDrawer() {
    syncDrawer();
    $('drawer').classList.remove('hidden');
    $('drawer-mask').classList.remove('hidden');
    $('drawer').setAttribute('aria-hidden', 'false');
  }

  function closeDrawer() {
    $('drawer').classList.add('hidden');
    $('drawer-mask').classList.add('hidden');
    $('drawer').setAttribute('aria-hidden', 'true');
    resetArm($('btn-clear-today'));
    resetArm($('btn-clear-all'));
  }

  /* ---------------- 两步确认 ---------------- */

  function resetArm(btn) {
    if (!btn) return;
    btn.setAttribute('data-armed', '0');
    btn.classList.remove('armed');
    if (btn.getAttribute('data-label')) btn.textContent = btn.getAttribute('data-label');
  }

  function armAction(btn, fn) {
    if (!btn) return;
    if (btn.getAttribute('data-armed') === '1') {
      resetArm(btn);
      fn();
      return;
    }
    btn.setAttribute('data-label', btn.textContent);
    btn.setAttribute('data-armed', '1');
    btn.classList.add('armed');
    btn.textContent = T('confirmArm');
    window.setTimeout(function () {
      if (btn.getAttribute('data-armed') === '1') resetArm(btn);
    }, ARM_MS);
  }

  function clearToday() {
    state.data.days[state.today] = { logs: [] };
    state.armUndoUntil = 0;
    scheduleSave();
    renderAll();
    showToast(T('toastClearedToday'));
  }

  function clearAll() {
    state.data.days = {};
    state.data.prefs.brands = [];
    state.data.prefs.brand = '';
    state.armUndoUntil = 0;
    ensureDay(state.today);
    scheduleSave();
    renderAll();
    syncDrawer();
    showToast(T('toastClearedAll'));
  }

  /* ---------------- 事件 ---------------- */

  function bindEvents() {
    $('btn-add').addEventListener('click', function () {
      addLog(currentBrand(), state.tag);
    });

    $('btn-undo').addEventListener('click', undoLast);

    $('btn-hold').addEventListener('click', function () {
      if (state.holdUntil > Date.now()) {
        clearHold();
        return;
      }
      startHold();
    });

    $('btn-copy').addEventListener('click', copyShare);
    $('btn-save').addEventListener('click', saveShare);

    var inp = $('brand-input');
    inp.addEventListener('input', function () {
      updateAddLabel();
      var chips = $('brand-chips').querySelectorAll('.brand-chip');
      for (var i = 0; i < chips.length; i++) {
        chips[i].classList.toggle('active', chips[i].textContent === currentBrand());
      }
    });
    inp.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') {
        e.preventDefault();
        addLog(currentBrand(), state.tag);
      }
    });

    var tagBtns = $('tag-bar').querySelectorAll('.tag');
    for (var i = 0; i < tagBtns.length; i++) {
      tagBtns[i].addEventListener('click', function () {
        var id = this.getAttribute('data-tag');
        state.tag = state.tag === id ? '' : id;
        renderTags();
      });
    }

    var tabs = document.querySelectorAll('.range-tab');
    for (var j = 0; j < tabs.length; j++) {
      tabs[j].addEventListener('click', function () {
        state.range = Number(this.getAttribute('data-range')) === 30 ? 30 : 7;
        var all = document.querySelectorAll('.range-tab');
        for (var k = 0; k < all.length; k++) {
          all[k].classList.toggle('active', Number(all[k].getAttribute('data-range')) === state.range);
        }
        renderTrend();
      });
    }

    $('btn-settings').addEventListener('click', openDrawer);
    $('btn-drawer-close').addEventListener('click', closeDrawer);
    $('drawer-mask').addEventListener('click', closeDrawer);

    $('inp-limit').addEventListener('input', function () {
      updateLimit(this.value);
    });

    $('inp-brand').addEventListener('input', function () {
      state.data.prefs.brand = this.value.trim().slice(0, 16);
      scheduleSave();
      updateAddLabel();
      renderBrands();
    });

    $('btn-clear-today').addEventListener('click', function () {
      armAction(this, clearToday);
    });

    $('btn-clear-all').addEventListener('click', function () {
      armAction(this, clearAll);
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !$('drawer').classList.contains('hidden')) closeDrawer();
    });
  }

  /* ---------------- 启动 ---------------- */

  function detectLang(init) {
    var loc = init && typeof init.locale === 'string' ? init.locale.toLowerCase() : 'zh-cn';
    return loc.indexOf('zh') === 0 ? 'zh' : 'en';
  }

  function startDayWatch() {
    if (state.dayTimer) window.clearInterval(state.dayTimer);
    state.dayTimer = window.setInterval(function () {
      var k = todayKey();
      if (k !== state.today) {
        state.today = k;
        ensureDay(k);
        state.armUndoUntil = 0;
        renderAll();
        showToast(T('toastNewDay'));
      }
    }, DAY_WATCH_MS);
  }

  function afterLoad() {
    state.today = todayKey();
    ensureDay(state.today);
    if (state.data.holdUntil && state.data.holdUntil > Date.now()) {
      state.holdUntil = state.data.holdUntil;
      startHoldTicker();
    } else {
      state.data.holdUntil = 0;
    }
    buildPresets();
    renderAll();
    refreshCat();
    startDayWatch();
    var api = ks();
    if (api && typeof api.on === 'function') {
      try {
        api.on('pet-changed', function () { refreshCat(); });
      } catch (e) {}
    }
  }

  function boot() {
    bindEvents();
    initTags();

    var api = ks();
    if (!api || typeof api.ready !== 'function') {
      state.data = defaultData();
      afterLoad();
      return;
    }

    Promise.resolve(api.ready())
      .then(function (init) {
        state.lang = detectLang(init);
        if (init && init.petMeta && init.petMeta.name) {
          state.catName = String(init.petMeta.name).slice(0, 16);
        }
        var store = storageApi();
        if (!store) return null;
        try {
          return Promise.resolve(store.get(STORE_KEY));
        } catch (e) {
          return null;
        }
      })
      .then(function (raw) {
        state.data = normalize(raw);
        afterLoad();
      })
      .catch(function () {
        state.data = defaultData();
        afterLoad();
      });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
