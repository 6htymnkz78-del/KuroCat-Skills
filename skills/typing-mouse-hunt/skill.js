(function () {
  'use strict';

  var COST_OPTIONS = [200, 300, 500];
  var STORE_KEY = 'typing-mouse-hunt';
  var HISTORY_DAYS = 7;

  var TEXT = {
    zh: {
      title: '码字抓鼠',
      tagline: '你敲下的每个字，都是小猫的爪力。',
      demo: '示例预览',
      catAlt: '你此刻正在养的猫',
      catFallbackName: '小猫',
      stageIdle: '小猫在洞口埋伏',
      stagePeek: '老鼠探头了，继续敲',
      stageClose: '就差一点点！',
      stagePounce: '小猫弓起了背',
      stagePaused: '统计开关已暂停',
      todayCatch: '今日捕获 {n} 只',
      meterLabel: '爪力',
      meterValue: '{p} / {c} 字',
      nextHint: '再敲 {n} 字，小猫就能抓到下一只。',
      nextHintFirst: '敲下第一个字，帮小猫热热身。',
      paused: '统计开关已暂停，请在右键菜单「互动」里重新开启。',
      caughtLabel: '今日捕获',
      keysLabel: '今日按键',
      rankLabel: '捕鼠职称',
      weekTitle: '近 7 天捕鼠战绩',
      weekTotal: '共 {n} 只',
      diffTitle: '每只老鼠需要',
      diffSub: '字数越多，抓得越慢',
      easy: '轻松',
      standard: '标准',
      hard: '挑战',
      copy: '复制分享图',
      save: '保存 PNG',
      copied: '分享图已复制，去粘贴给朋友吧！',
      saved: '分享图已保存：{path}',
      saveFallback: '分享图已生成。',
      fail: '出了点小问题，请再试一次。',
      privacy: '纯本地离线 · 只数次数，不记内容',
      catchOne: '抓到一只小老鼠！',
      catchMany: '一口气抓到 {n} 只！',
      diffChanged: '难度已切换，今日战果重新计算',
      rankNames: ['见习捕鼠官', '捕鼠小能手', '捕鼠大师', '鼠患终结者'],
      rankShorts: ['见习', '能手', '大师', '终结者'],
      weekdays: ['日', '一', '二', '三', '四', '五', '六'],
      weekFull: ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'],
      posterTitle: '今日捕鼠战绩',
      posterSub: '{name} 的捕鼠小院',
      posterCatch: '只小老鼠',
      posterCaughtBy: '被「{name}」抓获',
      posterKeys: '今日按键',
      posterPower: '当前爪力',
      posterCost: '每只所需',
      posterWeek: '近 7 天捕获',
      posterTotal: '共 {n} 只',
      posterQuote: '键盘敲得越响，老鼠跑得越慌。',
      posterPrivacy: '纯本地 · 只数次数，不记内容',
      posterBy: 'KuroCat 技能 · 作者 佳佳',
      posterDate: '{date} · {week}',
      posterDemo: '示例猫咪'
    },
    en: {
      title: 'Typing Mouse Hunt',
      tagline: 'Every key you type becomes paw power for your cat.',
      demo: 'Demo preview',
      catAlt: 'The cat you are raising right now',
      catFallbackName: 'your cat',
      stageIdle: 'Your cat is waiting by the hole',
      stagePeek: 'A mouse is peeking — keep typing',
      stageClose: 'Almost there!',
      stagePounce: 'Your cat is ready to pounce',
      stagePaused: 'Typing stats are paused',
      todayCatch: '{n} caught today',
      meterLabel: 'Paw power',
      meterValue: '{p} / {c} keys',
      nextHint: '{n} more keys until the next mouse.',
      nextHintFirst: 'Type the first key to warm up those paws.',
      paused: 'Typing stats are paused. Turn the skill back on in the cat menu under “Interact”.',
      caughtLabel: 'Caught today',
      keysLabel: 'Keys today',
      rankLabel: 'Hunter title',
      weekTitle: 'Catch record · last 7 days',
      weekTotal: '{n} in total',
      diffTitle: 'Keys per mouse',
      diffSub: 'More keys, slower hunt',
      easy: 'Easy',
      standard: 'Standard',
      hard: 'Challenge',
      copy: 'Copy share card',
      save: 'Save PNG',
      copied: 'Share card copied — paste it to a friend!',
      saved: 'Share card saved: {path}',
      saveFallback: 'Share card generated.',
      fail: 'Something went wrong. Please try again.',
      privacy: 'Fully local · counts only, never key contents',
      catchOne: 'Got one little mouse!',
      catchMany: 'Caught {n} mice at once!',
      diffChanged: 'Difficulty changed. Today’s catch has been recalculated.',
      rankNames: ['Rookie Hunter', 'Mouse Catcher', 'Master Hunter', 'Mousebane'],
      rankShorts: ['Rookie', 'Catcher', 'Master', 'Bane'],
      weekdays: ['S', 'M', 'T', 'W', 'T', 'F', 'S'],
      weekFull: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
      posterTitle: "Today's Mouse Hunt",
      posterSub: '{name}’s little courtyard',
      posterCatch: 'little mice',
      posterCaughtBy: 'caught by {name}',
      posterKeys: 'Keys today',
      posterPower: 'Paw power',
      posterCost: 'Keys per mouse',
      posterWeek: 'Last 7 days',
      posterTotal: '{n} in total',
      posterQuote: 'The louder the keyboard, the faster the mice run.',
      posterPrivacy: 'Fully local · counts only, no key contents',
      posterBy: 'KuroCat skill · by Jiajia',
      posterDate: '{date} · {week}',
      posterDemo: 'Demo cat'
    }
  };

  var state = {
    lang: 'zh',
    cost: 300,
    today: '',
    totalKeys: 0,
    totalClicks: 0,
    tracking: true,
    history: [],
    catUrl: '',
    catMeta: null,
    demo: false,
    host: false,
    initialized: false,
    celebrating: false,
    toastTimer: null
  };

  function $(id) {
    return document.getElementById(id);
  }

  function dict() {
    return TEXT[state.lang] || TEXT.zh;
  }

  function fmt(template, values) {
    var out = String(template);
    if (!values) return out;
    Object.keys(values).forEach(function (key) {
      out = out.split('{' + key + '}').join(String(values[key]));
    });
    return out;
  }

  function pad2(n) {
    return n < 10 ? '0' + n : '' + n;
  }

  function todayIso() {
    var now = new Date();
    return now.getFullYear() + '-' + pad2(now.getMonth() + 1) + '-' + pad2(now.getDate());
  }

  function dateAdd(iso, delta) {
    var parts = String(iso).split('-');
    var d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    d.setDate(d.getDate() + delta);
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  function dateParts(iso) {
    var parts = String(iso).split('-');
    return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  }

  function fmtNum(n) {
    var value = Math.max(0, Math.round(Number(n) || 0));
    return String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  function clampInt(value, min, max, fallback) {
    var n = parseInt(value, 10);
    if (!isFinite(n)) return fallback;
    return Math.max(min, Math.min(max, n));
  }

  function showToast(message) {
    var el = $('toast');
    if (!el) return;
    el.textContent = message;
    el.hidden = false;
    if (state.toastTimer) window.clearTimeout(state.toastTimer);
    state.toastTimer = window.setTimeout(function () {
      el.hidden = true;
    }, 2800);
  }

  function rankIndex(caught) {
    if (caught >= 16) return 3;
    if (caught >= 8) return 2;
    if (caught >= 3) return 1;
    return 0;
  }

  function derived() {
    var keys = Math.max(0, Number(state.totalKeys) || 0);
    var cost = COST_OPTIONS.indexOf(state.cost) >= 0 ? state.cost : 300;
    var caught = Math.floor(keys / cost);
    var progress = keys % cost;
    return {
      keys: keys,
      cost: cost,
      caught: caught,
      progress: progress,
      ratio: progress / cost,
      rank: rankIndex(caught)
    };
  }

  function stageTitle(info) {
    var t = dict();
    if (!state.tracking) return t.stagePaused;
    if (info.ratio >= 0.92) return t.stagePounce;
    if (info.ratio >= 0.64) return t.stageClose;
    if (info.ratio >= 0.28) return t.stagePeek;
    return t.stageIdle;
  }

  function updateMouse(ratio) {
    var mouse = $('mouse');
    if (!mouse) return;
    var y = 27 - ratio * 25;
    var scale = 0.7 + ratio * 0.34;
    var opacity = 0.18 + ratio * 0.82;
    mouse.style.setProperty('--my', y.toFixed(1) + 'px');
    mouse.style.setProperty('--ms', scale.toFixed(3));
    mouse.style.setProperty('--mo', opacity.toFixed(3));
  }

  function renderCat() {
    var stageImg = $('cat-img');
    var stageFallback = $('cat-fallback');
    var badgeImg = $('cat-badge-img');
    if (!stageImg || !stageFallback || !badgeImg) return;

    if (state.catUrl) {
      if (stageImg.getAttribute('src') !== state.catUrl) stageImg.src = state.catUrl;
      if (badgeImg.getAttribute('src') !== state.catUrl) badgeImg.src = state.catUrl;
      stageImg.hidden = false;
      stageFallback.hidden = true;
      badgeImg.hidden = false;
    } else {
      stageImg.hidden = true;
      stageFallback.hidden = false;
      badgeImg.hidden = true;
    }

    stageImg.setAttribute('alt', dict().catAlt);
  }

  function renderStage(info) {
    var title = $('stage-title');
    var count = $('stage-count');
    if (title) title.textContent = stageTitle(info);
    if (count) count.textContent = fmt(dict().todayCatch, { n: fmtNum(info.caught) });
    updateMouse(info.ratio);
  }

  function renderMeter(info) {
    var fill = $('meter-fill');
    var value = $('meter-value');
    var hint = $('meter-hint');
    var label = $('meter-label');

    if (label) label.textContent = dict().meterLabel;
    if (fill) fill.style.width = (info.ratio * 100).toFixed(2) + '%';
    if (value) value.textContent = fmt(dict().meterValue, { p: fmtNum(info.progress), c: fmtNum(info.cost) });

    if (hint) {
      if (!state.tracking) {
        hint.textContent = dict().paused;
      } else if (info.keys === 0) {
        hint.textContent = dict().nextHintFirst;
      } else {
        hint.textContent = fmt(dict().nextHint, { n: fmtNum(info.cost - info.progress) });
      }
    }
  }

  function renderStats(info) {
    var t = dict();
    var caught = $('stat-caught');
    var keys = $('stat-keys');
    var rank = $('stat-rank');
    if (caught) caught.textContent = fmtNum(info.caught);
    if (keys) keys.textContent = fmtNum(info.keys);
    if (rank) rank.textContent = t.rankShorts[info.rank];
    var labels = [
      ['lbl-caught', t.caughtLabel],
      ['lbl-keys', t.keysLabel],
      ['lbl-rank', t.rankLabel]
    ];
    labels.forEach(function (item) {
      var el = $(item[0]);
      if (el) el.textContent = item[1];
    });
  }

  function weekSeries(info) {
    var map = {};
    (state.history || []).forEach(function (item) {
      if (item && item.date) map[item.date] = item;
    });
    map[state.today] = { date: state.today, totalKeys: info.keys, totalClicks: state.totalClicks };

    var series = [];
    for (var i = HISTORY_DAYS - 1; i >= 0; i--) {
      var date = dateAdd(state.today, -i);
      var day = map[date] || null;
      var keys = day ? Math.max(0, Number(day.totalKeys) || 0) : 0;
      series.push({
        date: date,
        keys: keys,
        caught: Math.floor(keys / info.cost),
        isToday: date === state.today
      });
    }
    return series;
  }

  function renderWeek(info) {
    var chart = $('week-chart');
    var totalEl = $('week-total');
    var titleEl = $('week-title');
    if (!chart) return;

    var t = dict();
    if (titleEl) titleEl.textContent = t.weekTitle;

    var series = weekSeries(info);
    var total = 0;
    var max = 1;
    series.forEach(function (day) {
      total += day.caught;
      if (day.caught > max) max = day.caught;
    });
    if (totalEl) totalEl.textContent = fmt(t.weekTotal, { n: fmtNum(total) });

    chart.innerHTML = '';
    series.forEach(function (day) {
      var wrap = document.createElement('div');
      wrap.className = 'day' + (day.isToday ? ' today' : '');

      var num = document.createElement('span');
      num.className = 'day-num';
      num.textContent = day.caught > 0 ? String(day.caught) : '';

      var barWrap = document.createElement('div');
      barWrap.className = 'bar-wrap';

      var bar = document.createElement('i');
      bar.className = 'bar';
      var height = day.caught > 0 ? Math.max(7, Math.round((day.caught / max) * 46)) : 4;
      bar.style.height = height + 'px';
      barWrap.appendChild(bar);

      var label = document.createElement('span');
      label.className = 'day-label';
      label.textContent = t.weekdays[dateParts(day.date).getDay()];

      wrap.appendChild(num);
      wrap.appendChild(barWrap);
      wrap.appendChild(label);
      chart.appendChild(wrap);
    });
  }

  function renderDifficulty() {
    var buttons = document.querySelectorAll('#seg button');
    for (var i = 0; i < buttons.length; i++) {
      var cost = parseInt(buttons[i].getAttribute('data-cost'), 10);
      var isOn = cost === state.cost;
      buttons[i].className = isOn ? 'on' : '';
      buttons[i].setAttribute('aria-pressed', isOn ? 'true' : 'false');
    }
  }

  function applyStaticText() {
    var t = dict();
    document.documentElement.lang = state.lang === 'zh' ? 'zh-CN' : 'en';
    var map = [
      ['title', t.title],
      ['tagline', t.tagline],
      ['demo-pill', t.demo],
      ['diff-title', t.diffTitle],
      ['diff-sub', t.diffSub],
      ['diff-easy', t.easy],
      ['diff-standard', t.standard],
      ['diff-hard', t.hard],
      ['lbl-copy', t.copy],
      ['lbl-save', t.save],
      ['privacy', t.privacy]
    ];
    map.forEach(function (item) {
      var el = $(item[0]);
      if (el) el.textContent = item[1];
    });
  }

  function renderAll() {
    var info = derived();
    applyStaticText();
    renderStage(info);
    renderMeter(info);
    renderStats(info);
    renderWeek(info);
    renderDifficulty();
    renderCat();
  }

  function celebrate(times) {
    if (!state.host && !state.demo) return;
    if (state.celebrating || times <= 0) return;
    state.celebrating = true;

    var t = dict();
    var cat = $('cat-wrap');
    var mouse = $('mouse');
    var pop = $('catch-pop');

    if (cat) cat.classList.add('is-pouncing');
    if (mouse) mouse.classList.add('is-caught');
    if (pop) {
      pop.textContent = times > 1 ? fmt(t.catchMany, { n: times }) : t.catchOne;
      pop.classList.add('show');
    }

    window.setTimeout(function () {
      if (pop) pop.classList.remove('show');
    }, 1550);

    window.setTimeout(function () {
      if (cat) cat.classList.remove('is-pouncing');
      if (mouse) mouse.classList.remove('is-caught');
      state.celebrating = false;
    }, 900);
  }

  function applyDay(day) {
    if (!day || typeof day !== 'object') return;

    var previousCaught = Math.floor((Number(state.totalKeys) || 0) / state.cost);
    var nextKeys = Math.max(0, Math.round(Number(day.totalKeys) || 0));
    var wasReady = state.initialized;

    state.totalKeys = nextKeys;
    state.totalClicks = Math.max(0, Math.round(Number(day.totalClicks) || 0));
    state.tracking = day.trackingEnabled !== false;
    if (typeof day.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(day.date)) {
      state.today = day.date;
    }

    var nextCaught = Math.floor(nextKeys / state.cost);
    state.initialized = true;

    if (wasReady && nextCaught > previousCaught) {
      celebrate(nextCaught - previousCaught);
    }

    renderAll();
  }

  function seedDemo() {
    var t = dict();
    state.today = todayIso();
    state.totalKeys = 2680;
    state.totalClicks = 412;
    state.tracking = true;
    state.initialized = true;
    state.history = [];
    var demoKeys = [860, 1240, 640, 2980, 1760, 2210, 2680];
    for (var i = 6; i >= 0; i--) {
      var d = dateAdd(state.today, -i);
      state.history.push({
        date: d,
        totalKeys: demoKeys[6 - i],
        totalClicks: Math.round(demoKeys[6 - i] / 7)
      });
    }
    var demoPill = $('demo-pill');
    if (demoPill) {
      demoPill.textContent = t.demo;
      demoPill.hidden = false;
    }
  }

  function loadStore() {
    var api = window.KuroSkill;
    if (!api || !api.storage || typeof api.storage.get !== 'function') return Promise.resolve();
    return api.storage
      .get(STORE_KEY)
      .then(function (saved) {
        if (saved && typeof saved === 'object') {
          state.cost = clampInt(saved.cost, 200, 500, 300);
          if (COST_OPTIONS.indexOf(state.cost) < 0) state.cost = 300;
        }
      })
      .catch(function () {});
  }

  function persist() {
    var api = window.KuroSkill;
    if (!api || !api.storage || typeof api.storage.set !== 'function') return;
    api.storage
      .set(STORE_KEY, { cost: state.cost })
      .then(function () {})
      .catch(function () {});
  }

  function loadMeta() {
    var api = window.KuroSkill;
    if (!api || !api.pet || typeof api.pet.getMeta !== 'function') return Promise.resolve();
    return api.pet
      .getMeta()
      .then(function (meta) {
        if (meta && typeof meta === 'object') {
          state.catMeta = meta;
          if (typeof meta.locale === 'string' && meta.locale) {
            state.lang = String(meta.locale).toLowerCase().indexOf('zh') === 0 ? 'zh' : 'en';
            applyStaticText();
          }
        }
      })
      .catch(function () {});
  }

  function loadDay() {
    var api = window.KuroSkill;
    if (!api || !api.activity || typeof api.activity.getDay !== 'function') {
      state.tracking = false;
      renderAll();
      return Promise.resolve();
    }
    return api.activity
      .getDay(state.today)
      .then(function (day) {
        if (day) applyDay(day);
      })
      .catch(function () {
        state.tracking = false;
        renderAll();
      });
  }

  function loadHistory() {
    var api = window.KuroSkill;
    if (!api || !api.activity || typeof api.activity.getHistory !== 'function') return Promise.resolve();
    return api.activity
      .getHistory(HISTORY_DAYS)
      .then(function (list) {
        if (Array.isArray(list)) {
          state.history = list;
          renderAll();
        }
      })
      .catch(function () {});
  }

  function loadImage(src) {
    return new Promise(function (resolve) {
      if (!src) {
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
      img.src = src;
    });
  }

  function trimTransparent(dataUrl) {
    return loadImage(dataUrl).then(function (img) {
      if (!img) return dataUrl;
      var w = img.naturalWidth || img.width;
      var h = img.naturalHeight || img.height;
      if (!w || !h) return dataUrl;

      var canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      var ctx = canvas.getContext('2d');
      if (!ctx) return dataUrl;
      ctx.drawImage(img, 0, 0);

      var pixels;
      try {
        pixels = ctx.getImageData(0, 0, w, h).data;
      } catch (err) {
        return dataUrl;
      }

      var minX = w;
      var minY = h;
      var maxX = -1;
      var maxY = -1;
      for (var y = 0; y < h; y += 2) {
        for (var x = 0; x < w; x += 2) {
          if (pixels[(y * w + x) * 4 + 3] > 12) {
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }
      if (maxX < 0 || maxY < 0) return dataUrl;

      var pad = Math.max(2, Math.round(Math.min(w, h) * 0.02));
      minX = Math.max(0, minX - pad);
      minY = Math.max(0, minY - pad);
      maxX = Math.min(w - 1, maxX + pad);
      maxY = Math.min(h - 1, maxY + pad);

      if (minX === 0 && minY === 0 && maxX === w - 1 && maxY === h - 1) return dataUrl;

      var out = document.createElement('canvas');
      out.width = maxX - minX + 1;
      out.height = maxY - minY + 1;
      var outCtx = out.getContext('2d');
      if (!outCtx) return dataUrl;
      outCtx.drawImage(img, minX, minY, out.width, out.height, 0, 0, out.width, out.height);
      return out.toDataURL('image/png');
    });
  }

  function captureCat() {
    var api = window.KuroSkill;
    if (!api || !api.pet || typeof api.pet.captureSnapshot !== 'function') return Promise.resolve();
    return api.pet
      .captureSnapshot({ pose: 'current', width: 760, height: 560 })
      .then(function (result) {
        if (!result || !result.dataUrl) return null;
        return trimTransparent(result.dataUrl).then(function (url) {
          state.catUrl = url || result.dataUrl;
          renderCat();
        });
      })
      .catch(function () {});
  }

  function roundRect(ctx, x, y, w, h, r) {
    var radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
  }

  function fontOf(weight, size) {
    return weight + ' ' + size + 'px "Microsoft YaHei", "PingFang SC", "Segoe UI", sans-serif';
  }

  function drawPaw(ctx, x, y, size, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#b4834f';
    ctx.beginPath();
    ctx.ellipse(x, y + size * 0.24, size * 0.34, size * 0.27, 0, 0, Math.PI * 2);
    ctx.fill();
    var toes = [
      [-0.34, -0.18],
      [-0.12, -0.34],
      [0.12, -0.34],
      [0.34, -0.18]
    ];
    toes.forEach(function (toe) {
      ctx.beginPath();
      ctx.ellipse(x + toe[0] * size, y + toe[1] * size, size * 0.12, size * 0.15, 0, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }

  function drawCatFace(ctx, cx, cy, scale) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    ctx.shadowColor = 'rgba(62, 45, 27, 0.18)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 12;

    ctx.fillStyle = '#2e2924';
    ctx.beginPath();
    ctx.ellipse(0, 58, 78, 56, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(-64, -8);
    ctx.lineTo(-58, -74);
    ctx.lineTo(-20, -34);
    ctx.quadraticCurveTo(0, -46, 20, -34);
    ctx.lineTo(58, -74);
    ctx.lineTo(64, -8);
    ctx.quadraticCurveTo(70, 50, 0, 50);
    ctx.quadraticCurveTo(-70, 50, -64, -8);
    ctx.closePath();
    ctx.fill();

    ctx.shadowColor = 'transparent';
    ctx.fillStyle = '#e6a08b';
    ctx.beginPath();
    ctx.moveTo(-56, -58);
    ctx.lineTo(-52, -68);
    ctx.lineTo(-42, -55);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(56, -58);
    ctx.lineTo(52, -68);
    ctx.lineTo(42, -55);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#f0b544';
    ctx.beginPath();
    ctx.ellipse(-24, -4, 9, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(24, -4, 9, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#241f1a';
    ctx.beginPath();
    ctx.ellipse(-24, -2, 3.4, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(24, -2, 3.4, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fff';
    ctx.globalAlpha = 0.8;
    ctx.beginPath();
    ctx.arc(-26.5, -7, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(21.5, -7, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    ctx.fillStyle = '#e58e7a';
    ctx.beginPath();
    ctx.moveTo(-5, 18);
    ctx.lineTo(5, 18);
    ctx.lineTo(0, 23);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#f8f0e3';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 23);
    ctx.lineTo(0, 29);
    ctx.moveTo(0, 29);
    ctx.quadraticCurveTo(-5, 34, -10, 31);
    ctx.moveTo(0, 29);
    ctx.quadraticCurveTo(5, 34, 10, 31);
    ctx.stroke();

    ctx.globalAlpha = 0.6;
    ctx.beginPath();
    ctx.moveTo(-36, 17);
    ctx.lineTo(-58, 13);
    ctx.moveTo(-36, 23);
    ctx.lineTo(-59, 25);
    ctx.moveTo(36, 17);
    ctx.lineTo(58, 13);
    ctx.moveTo(36, 23);
    ctx.lineTo(59, 25);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  function drawMouse(ctx, x, y, size) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size / 64, size / 64);
    ctx.strokeStyle = '#9b8d7f';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(28, 30);
    ctx.quadraticCurveTo(52, 31, 47, 12);
    ctx.stroke();

    ctx.fillStyle = '#b7aa9b';
    ctx.beginPath();
    ctx.ellipse(0, 32, 24, 15, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#c4b7a7';
    ctx.beginPath();
    ctx.arc(-14, 18, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e6b3a6';
    ctx.beginPath();
    ctx.arc(-14, 18, 4.6, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#332d27';
    ctx.beginPath();
    ctx.arc(10, 25, 2.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#e68f7d';
    ctx.beginPath();
    ctx.moveTo(21, 31);
    ctx.lineTo(27, 33);
    ctx.lineTo(21, 35);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawPill(ctx, text, x, yTop, bg, fg, fontSize) {
    ctx.font = fontOf('700', fontSize);
    var width = ctx.measureText(text).width + fontSize * 1.4;
    var height = fontSize + fontSize * 0.65;
    roundRect(ctx, x, yTop, width, height, height / 2);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.fillStyle = fg;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x + fontSize * 0.7, yTop + height / 2 + 1);
    ctx.textBaseline = 'alphabetic';
    return width;
  }

  function buildPoster() {
    var t = dict();
    var info = derived();
    var W = 1080;
    var H = 1440;
    var canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    var ctx = canvas.getContext('2d');
    if (!ctx) return Promise.reject(new Error('canvas unavailable'));

    var bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#fffaf2');
    bg.addColorStop(0.55, '#fdf3e4');
    bg.addColorStop(1, '#f7e7d0');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    drawPaw(ctx, 78, 1320, 92, 0.05);
    drawPaw(ctx, 986, 176, 76, 0.055);
    drawPaw(ctx, 930, 1290, 64, 0.045);
    drawPaw(ctx, 146, 214, 58, 0.04);

    ctx.shadowColor = 'rgba(92, 66, 37, 0.14)';
    ctx.shadowBlur = 38;
    ctx.shadowOffsetY = 20;
    roundRect(ctx, 54, 54, 972, 1332, 52);
    ctx.fillStyle = 'rgba(255, 253, 248, 0.94)';
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = 'rgba(133, 105, 72, 0.16)';
    ctx.lineWidth = 2;
    ctx.stroke();

    var left = 106;
    var right = 974;

    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#332b23';
    ctx.font = fontOf('800', 31);
    ctx.fillText('KuroCat', left, 126);

    ctx.fillStyle = '#df8a39';
    ctx.beginPath();
    ctx.arc(left + 132, 118, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.font = fontOf('700', 19);
    var codeText = 'KCS-TYPING-MOUSE';
    var codeWidth = ctx.measureText(codeText).width + 34;
    roundRect(ctx, right - codeWidth, 100, codeWidth, 40, 20);
    ctx.fillStyle = '#fff2df';
    ctx.fill();
    ctx.strokeStyle = 'rgba(201, 111, 34, 0.2)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#b06b2c';
    ctx.textAlign = 'center';
    ctx.fillText(codeText, right - codeWidth / 2, 127);

    ctx.strokeStyle = 'rgba(133, 105, 72, 0.16)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(left, 160);
    ctx.lineTo(right, 160);
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#332b23';
    ctx.font = fontOf('800', 62);
    ctx.fillText(t.posterTitle, left, 242);

    var dateObj = dateParts(state.today);
    var dateText = state.today.replace(/-/g, '.');
    ctx.fillStyle = '#91857a';
    ctx.font = fontOf('400', 24);
    ctx.fillText(fmt(t.posterDate, { date: dateText, week: t.weekFull[dateObj.getDay()] }), left, 288);

    var catName = state.catMeta && (state.catMeta.name || state.catMeta.catName) ? state.catMeta.name || state.catMeta.catName : t.catFallbackName;

    ctx.fillStyle = '#df8a39';
    ctx.font = fontOf('800', 148);
    var caughtText = fmtNum(info.caught);
    ctx.fillText(caughtText, left, 462);
    var caughtWidth = ctx.measureText(caughtText).width;

    ctx.fillStyle = '#5f5347';
    ctx.font = fontOf('700', 32);
    ctx.fillText(t.posterCatch, left + caughtWidth + 22, 458);

    ctx.fillStyle = '#91857a';
    ctx.font = fontOf('400', 25);
    ctx.fillText(fmt(t.posterCaughtBy, { name: catName }), left, 510);

    var rankText = t.rankNames[info.rank];
    drawPill(ctx, rankText, left, 536, '#fff1dc', '#b36725', 24);

    var catX = 590;
    var catY = 318;
    var catW = 384;
    var catH = 330;
    roundRect(ctx, catX, catY, catW, catH, 34);
    var catBg = ctx.createLinearGradient(catX, catY, catX, catY + catH);
    catBg.addColorStop(0, '#fffaf1');
    catBg.addColorStop(1, '#f7ead7');
    ctx.fillStyle = catBg;
    ctx.fill();
    ctx.strokeStyle = 'rgba(133, 105, 72, 0.14)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    return loadImage(state.catUrl).then(function (catImg) {
      ctx.save();
      roundRect(ctx, catX + 2, catY + 2, catW - 4, catH - 4, 32);
      ctx.clip();
      if (catImg) {
        var pad = 20;
        var scale = Math.min((catW - pad * 2) / catImg.width, (catH - pad * 2) / catImg.height);
        var dw = catImg.width * scale;
        var dh = catImg.height * scale;
        ctx.drawImage(catImg, catX + (catW - dw) / 2, catY + (catH - dh) / 2, dw, dh);
      } else {
        drawCatFace(ctx, catX + catW / 2, catY + catH / 2 + 18, 1.08);
      }
      ctx.restore();

      drawMouse(ctx, catX + 34, catY + catH - 76, 44);

      var stats = [
        { label: t.posterKeys, value: fmtNum(info.keys) },
        { label: t.posterPower, value: fmtNum(info.progress) + ' / ' + fmtNum(info.cost) },
        { label: t.posterCost, value: fmtNum(info.cost) }
      ];
      var statY = 700;
      var statW = 268;
      var statGap = 20;
      stats.forEach(function (item, index) {
        var x = left + index * (statW + statGap);
        roundRect(ctx, x, statY, statW, 128, 24);
        ctx.fillStyle = '#fdf7ec';
        ctx.fill();
        ctx.strokeStyle = 'rgba(133, 105, 72, 0.12)';
        ctx.lineWidth = 1.2;
        ctx.stroke();

        ctx.fillStyle = '#91857a';
        ctx.font = fontOf('400', 20);
        ctx.fillText(item.label, x + 24, statY + 40);

        ctx.fillStyle = '#332b23';
        ctx.font = fontOf('800', 38);
        ctx.fillText(item.value, x + 24, statY + 96);
      });

      ctx.fillStyle = '#5f5347';
      ctx.font = fontOf('700', 20);
      ctx.fillText(t.meterLabel, left, 876);

      ctx.fillStyle = '#b36725';
      ctx.font = fontOf('700', 20);
      ctx.textAlign = 'right';
      ctx.fillText(Math.round(info.ratio * 100) + '%', right, 876);
      ctx.textAlign = 'left';

      roundRect(ctx, left, 892, right - left, 16, 8);
      ctx.fillStyle = '#f2e5d3';
      ctx.fill();
      if (info.ratio > 0) {
        var fillW = Math.max(16, (right - left) * info.ratio);
        roundRect(ctx, left, 892, fillW, 16, 8);
        var fillGrad = ctx.createLinearGradient(left, 0, right, 0);
        fillGrad.addColorStop(0, '#f2bd72');
        fillGrad.addColorStop(1, '#d97a2c');
        ctx.fillStyle = fillGrad;
        ctx.fill();
      }

      ctx.fillStyle = '#5f5347';
      ctx.font = fontOf('700', 27);
      ctx.fillText(t.posterWeek, left, 972);

      var series = weekSeries(info);
      var weekTotal = 0;
      var max = 1;
      series.forEach(function (day) {
        weekTotal += day.caught;
        if (day.caught > max) max = day.caught;
      });

      ctx.fillStyle = '#91857a';
      ctx.font = fontOf('400', 21);
      ctx.textAlign = 'right';
      ctx.fillText(fmt(t.posterTotal, { n: fmtNum(weekTotal) }), right, 972);
      ctx.textAlign = 'center';

      var baseline = 1158;
      var maxBar = 126;
      var step = (right - left) / HISTORY_DAYS;
      var barW = 46;
      series.forEach(function (day, index) {
        var cx = left + step * index + step / 2;
        var h = day.caught > 0 ? Math.max(10, Math.round((day.caught / max) * maxBar)) : 8;
        var x = cx - barW / 2;
        roundRect(ctx, x, baseline - h, barW, h, 12);
        var barGrad = ctx.createLinearGradient(0, baseline - h, 0, baseline);
        if (day.isToday) {
          barGrad.addColorStop(0, '#eeab55');
          barGrad.addColorStop(1, '#c96f22');
        } else {
          barGrad.addColorStop(0, '#f3c783');
          barGrad.addColorStop(1, '#e29a48');
        }
        ctx.fillStyle = barGrad;
        ctx.fill();

        if (day.caught > 0) {
          ctx.fillStyle = '#6f6255';
          ctx.font = fontOf('700', 18);
          ctx.fillText(String(day.caught), cx, baseline - h - 14);
        }

        ctx.fillStyle = day.isToday ? '#b36725' : '#91857a';
        ctx.font = fontOf(day.isToday ? '700' : '400', 18);
        ctx.fillText(t.weekdays[dateParts(day.date).getDay()], cx, baseline + 34);
      });

      ctx.textAlign = 'left';
      ctx.strokeStyle = 'rgba(133, 105, 72, 0.16)';
      ctx.beginPath();
      ctx.moveTo(left, 1232);
      ctx.lineTo(right, 1232);
      ctx.stroke();

      ctx.fillStyle = '#5f5347';
      ctx.font = fontOf('600', 24);
      ctx.fillText(t.posterQuote, left, 1286);

      ctx.fillStyle = '#a09487';
      ctx.font = fontOf('400', 17);
      ctx.fillText(t.posterPrivacy, left, 1332);

      ctx.textAlign = 'right';
      ctx.fillText(t.posterBy + ' · MIT', right, 1332);
      ctx.textAlign = 'left';

      return canvas.toDataURL('image/png');
    });
  }

  function posterFileName() {
    return 'KuroCat-MouseHunt-' + state.today + '.png';
  }

  function fallbackSave(dataUrl, name) {
    var link = document.createElement('a');
    link.href = dataUrl;
    link.download = name;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  function onCopy() {
    var t = dict();
    buildPoster()
      .then(function (dataUrl) {
        var api = window.KuroSkill;
        if (api && api.image && typeof api.image.copyPng === 'function') {
          return api.image.copyPng(dataUrl).then(function () {
            showToast(t.copied);
          });
        }
        throw new Error('copy unavailable');
      })
      .catch(function () {
        showToast(t.fail);
      });
  }

  function onSave() {
    var t = dict();
    var name = posterFileName();
    buildPoster()
      .then(function (dataUrl) {
        var api = window.KuroSkill;
        if (api && api.image && typeof api.image.savePng === 'function') {
          return api.image.savePng(dataUrl, name).then(function (res) {
            if (res && res.path) {
              showToast(fmt(t.saved, { path: res.path }));
            } else {
              showToast(t.saveFallback);
            }
          });
        }
        fallbackSave(dataUrl, name);
        showToast(t.saveFallback);
      })
      .catch(function () {
        showToast(t.fail);
      });
  }

  function onCostClick(event) {
    var button = event.currentTarget;
    var cost = clampInt(button.getAttribute('data-cost'), 200, 500, 300);
    if (COST_OPTIONS.indexOf(cost) < 0 || cost === state.cost) return;
    state.cost = cost;
    persist();
    renderAll();
    showToast(dict().diffChanged);
  }

  function bind() {
    var copyBtn = $('btn-copy');
    var saveBtn = $('btn-save');
    if (copyBtn) copyBtn.addEventListener('click', onCopy);
    if (saveBtn) saveBtn.addEventListener('click', onSave);

    var buttons = document.querySelectorAll('#seg button');
    for (var i = 0; i < buttons.length; i++) {
      buttons[i].addEventListener('click', onCostClick);
    }
  }

  function bindHostEvents() {
    var api = window.KuroSkill;
    if (!api || typeof api.on !== 'function') return;
    try {
      api.on('activity-tick', function (day) {
        if (day) applyDay(day);
      });
      api.on('pet-changed', function () {
        captureCat();
      });
    } catch (err) {}
  }

  function refreshOnVisible() {
    if (document.hidden || !state.host) return;
    state.today = todayIso();
    loadStore()
      .then(function () {
        return Promise.all([loadDay(), loadHistory()]);
      })
      .then(function () {
        renderAll();
      })
      .catch(function () {});
  }

  function init() {
    state.today = todayIso();
    bind();
    renderAll();

    var api = window.KuroSkill;
    if (!api) {
      state.demo = true;
      seedDemo();
      renderAll();
      return;
    }

    state.host = true;
    Promise.resolve()
      .then(function () {
        if (typeof api.ready === 'function') return api.ready();
        return null;
      })
      .then(function (info) {
        if (info && typeof info.locale === 'string' && info.locale) {
          state.lang = String(info.locale).toLowerCase().indexOf('zh') === 0 ? 'zh' : 'en';
        }
        if (info && info.petMeta && typeof info.petMeta === 'object') {
          state.catMeta = info.petMeta;
        }
        return Promise.all([loadStore(), loadMeta()]);
      })
      .then(function () {
        return Promise.all([loadDay(), loadHistory()]);
      })
      .then(function () {
        renderAll();
        captureCat();
        bindHostEvents();
        document.addEventListener('visibilitychange', refreshOnVisible);
      })
      .catch(function () {
        state.tracking = false;
        renderAll();
      });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
