/* KuroCat · 抓鸭子抓几只（KCS-DUCK-ASK）
 * 100% 纯本地离线：零网络请求，仅通过 window.KuroSkill 受控接口读取
 * 猫咪快照 / 名称、读写 64 KB 隔离存储、导出 PNG。源码未压缩未混淆。
 */
(function () {
  'use strict';

  var DUCK_TOTAL = 5;
  var CHASE_MS = 2000;
  var CIRCLE_MS = 1050;
  var ASK_MS = 950;
  var ANSWER_MS = 850;
  var SCATTER_MS = 140;
  var STORAGE_KEY = 'kcs:duck-count-catch';

  var STR = {
    zh: {
      title: '抓鸭子抓几只',
      catLine: '正在叫醒你的猫…',
      catLineName: '{name} 已经就位，鸭子开始排队了',
      catLineSolo: '你的猫已经就位，鸭子开始排队了',
      bestLabel: '最高连胜',
      startTitle: '鸭子要问你一个问题',
      startText: '鸭子围着猫转一圈，问“抓鸭子抓几只”，猫随口报 1–5。你只有 2 秒，抓全才算赢。',
      startBtn: '开始抓鸭子',
      ask: '抓鸭子抓几只？',
      catSays: '抓 {n} 只！',
      bannerCircle: '鸭子绕圈中…',
      bannerStart: '抓 {n} 只！2 秒',
      winTitle: '抓全了！',
      winText: '{n} 只全到手，猫举起爪子庆祝',
      loseTitle: '差一点…',
      loseText: '下次一定抓到你',
      loseSay: '下次一定抓到你',
      needLabel: '猫说',
      caughtLabel: '抓到',
      streakLabel: '连胜',
      again: '再来一局',
      peek: '看看猫',
      copy: '复制分享图',
      save: '保存 PNG',
      privacy: '🔒 纯本地离线 · 零网络请求 · 不记录任何输入',
      toastCopied: '分享图已复制',
      toastNoHost: '当前环境不支持导出，可在客户端内使用',
      toastSaved: '已保存到 {path}',
      toastSaveOk: '分享图已保存',
      toastFail: '导出失败了，再试一次',
      posterTitle: '抓鸭子抓几只',
      posterKicker: 'KuroCat · 猫咪小游戏',
      posterCaught: '抓到',
      posterNeed: '猫说抓',
      posterStreak: '连胜',
      posterBest: '最高连胜',
      posterWin: '抓全了，猫很满意',
      posterLose: '一字不差：下次一定抓到你',
      posterFoot: '纯本地离线运行 · 不收集任何数据',
      demoCat: '小黑猫'
    },
    en: {
      title: 'Duck, How Many?',
      catLine: 'Waking up your cat…',
      catLineName: '{name} is ready, the ducks are lining up',
      catLineSolo: 'Your cat is ready, the ducks are lining up',
      bestLabel: 'Best streak',
      startTitle: 'The ducks have a question',
      startText: 'Ducks circle your cat, ask how many to catch, and the cat calls 1–5. You get two seconds — catch them all to win.',
      startBtn: 'Start catching',
      ask: 'How many ducks?',
      catSays: '{n} of them!',
      bannerCircle: 'Ducks are circling…',
      bannerStart: 'Catch {n}! 2s',
      winTitle: 'All caught!',
      winText: 'All {n} in the bag, the cat cheers',
      loseTitle: 'Almost…',
      loseText: 'Next time I will get you',
      loseSay: 'Next time I will get you',
      needLabel: 'Cat said',
      caughtLabel: 'Caught',
      streakLabel: 'Streak',
      again: 'Play again',
      peek: 'See the cat',
      copy: 'Copy card',
      save: 'Save PNG',
      privacy: '🔒 Offline only · zero network · no input logging',
      toastCopied: 'Share card copied',
      toastNoHost: 'Export is available inside the client',
      toastSaved: 'Saved to {path}',
      toastSaveOk: 'Share card saved',
      toastFail: 'Export failed, try again',
      posterTitle: 'Duck, How Many?',
      posterKicker: 'KuroCat · cat mini game',
      posterCaught: 'Caught',
      posterNeed: 'Cat said',
      posterStreak: 'Streak',
      posterBest: 'Best streak',
      posterWin: 'All caught — the cat approves',
      posterLose: 'Word for word: next time I will get you',
      posterFoot: 'Runs fully offline · collects nothing',
      demoCat: 'Little Black Cat'
    }
  };

  var SKY = {
    day: { top: '#d8f0ff', mid: '#eef9ff', low: '#fff6e3', grassTop: '#b6e79a', grassBottom: '#78c96f' },
    dusk: { top: '#f9d6e6', mid: '#ffe9d6', low: '#fff3dc', grassTop: '#c6e39a', grassBottom: '#86bb6f' },
    rain: { top: '#d5e7f7', mid: '#e8f2fb', low: '#f6fbf2', grassTop: '#b3e0a6', grassBottom: '#6fbe74' }
  };

  var RAINBOW = ['#ff9aa2', '#ffcf8b', '#ffe98b', '#a6e3a1', '#8ecae6', '#a9a7e8', '#e3a9dd'];
  var DUCK_COLORS = ['#ffd76e', '#ffe39a', '#f7c873', '#ffe8b3', '#f5c15c'];

  var api = window.KuroSkill || null;
  var el = {};
  var state = {
    lang: 'zh',
    sky: 'day',
    best: 0,
    streak: 0,
    plays: 0,
    totalCaught: 0,
    phase: 'idle',
    need: 0,
    caught: 0,
    catUrl: '',
    catName: '',
    catBreed: '',
    ducks: [],
    timers: [],
    rafId: 0,
    scatterId: 0,
    chaseStart: 0
  };

  function t(key, vars) {
    var table = STR[state.lang] || STR.zh;
    var text = table[key];
    if (typeof text !== 'string') return '';
    if (!vars) return text;
    return text.replace(/\{(\w+)\}/g, function (m, name) {
      return Object.prototype.hasOwnProperty.call(vars, name) ? String(vars[name]) : m;
    });
  }

  function later(fn, ms) {
    var id = window.setTimeout(fn, ms);
    state.timers.push(id);
    return id;
  }

  function clearTimers() {
    for (var i = 0; i < state.timers.length; i++) window.clearTimeout(state.timers[i]);
    state.timers = [];
    if (state.rafId) window.cancelAnimationFrame(state.rafId);
    state.rafId = 0;
    if (state.scatterId) window.clearInterval(state.scatterId);
    state.scatterId = 0;
  }

  /* ---------------- DOM ---------------- */

  function cacheEls() {
    el.body = document.body;
    el.scene = document.getElementById('scene');
    el.layer = document.getElementById('duck-layer');
    el.fx = document.getElementById('fx-layer');
    el.catSeat = document.getElementById('cat-seat');
    el.catImg = document.getElementById('cat-img');
    el.catFallback = document.getElementById('cat-fallback');
    el.catTongue = document.getElementById('cat-tongue');
    el.catBubble = document.getElementById('cat-bubble');
    el.askBubble = document.getElementById('ask-bubble');
    el.banner = document.getElementById('stage-banner');
    el.chaseBar = document.getElementById('chase-bar');
    el.chaseFill = document.getElementById('chase-fill');
    el.chaseCount = document.getElementById('chase-count');
    el.title = document.getElementById('title-text');
    el.catLine = document.getElementById('cat-line');
    el.best = document.getElementById('best-streak');
    el.bestLabel = document.getElementById('best-label');
    el.ovStart = document.getElementById('ov-start');
    el.ovResult = document.getElementById('ov-result');
    el.startTitle = document.getElementById('start-title');
    el.startText = document.getElementById('start-text');
    el.startBtn = document.getElementById('btn-start');
    el.rankBadge = document.getElementById('rank-badge');
    el.resultTitle = document.getElementById('result-title');
    el.resultText = document.getElementById('result-text');
    el.rsNeed = document.getElementById('rs-need');
    el.rsCaught = document.getElementById('rs-caught');
    el.rsStreak = document.getElementById('rs-streak');
    el.rsNeedLabel = document.getElementById('rs-need-label');
    el.rsCaughtLabel = document.getElementById('rs-caught-label');
    el.rsStreakLabel = document.getElementById('rs-streak-label');
    el.again = document.getElementById('btn-again');
    el.peek = document.getElementById('btn-close-result');
    el.copy = document.getElementById('btn-copy');
    el.save = document.getElementById('btn-save');
    el.privacy = document.getElementById('privacy-line');
    el.toast = document.getElementById('toast');
  }

  function applyText() {
    document.documentElement.setAttribute('lang', state.lang === 'zh' ? 'zh-CN' : 'en');
    el.title.textContent = t('title');
    el.bestLabel.textContent = t('bestLabel');
    el.startTitle.textContent = t('startTitle');
    el.startText.textContent = t('startText');
    el.startBtn.textContent = t('startBtn');
    el.rsNeedLabel.textContent = t('needLabel');
    el.rsCaughtLabel.textContent = t('caughtLabel');
    el.rsStreakLabel.textContent = t('streakLabel');
    el.again.textContent = t('again');
    el.peek.textContent = t('peek');
    el.copy.textContent = t('copy');
    el.save.textContent = t('save');
    el.privacy.textContent = t('privacy');
    renderCatLine();
  }

  function renderCatLine() {
    if (state.catName) {
      el.catLine.textContent = t('catLineName', { name: state.catName });
    } else {
      el.catLine.textContent = t('catLineSolo');
    }
  }

  function toast(text) {
    if (!text) return;
    el.toast.textContent = text;
    el.toast.classList.remove('hidden');
    window.clearTimeout(toast._id);
    toast._id = window.setTimeout(function () {
      el.toast.classList.add('hidden');
    }, 2200);
  }

  /* ---------------- 场景几何 ---------------- */

  function sceneBox() {
    var r = el.scene.getBoundingClientRect();
    return { w: r.width || 360, h: r.height || 420 };
  }

  function ring() {
    var box = sceneBox();
    var cx = box.w / 2;
    var cy = box.h * 0.70;
    var radius = Math.min(box.w * 0.30, box.h * 0.115);
    return { cx: cx, cy: cy, r: radius, box: box };
  }

  function duckSvg(color, idx) {
    var eyeX = 17;
    var flip = idx % 2 === 0 ? 1 : -1;
    return '' +
      '<svg viewBox="0 0 60 60" aria-hidden="true">' +
      '<g transform="translate(30 30) scale(' + flip + ' 1) translate(-30 -30)">' +
      '<ellipse cx="30" cy="42" rx="18" ry="5.5" fill="rgba(70,110,80,.16)"/>' +
      '<ellipse cx="29" cy="33" rx="17" ry="11" fill="' + color + '"/>' +
      '<path d="M40 30c6-1 9 2 8 6-4 1-7-1-8-6z" fill="#f4a95f"/>' +
      '<circle cx="19" cy="22" r="10" fill="' + color + '"/>' +
      '<circle cx="19" cy="22" r="10" fill="#fff" opacity=".18"/>' +
      '<path d="M9.5 22H2l7.5 3.4z" fill="#f2a04d"/>' +
      '<circle cx="' + eyeX + '" cy="20" r="1.9" fill="#4a4436"/>' +
      '<circle cx="' + (eyeX - 0.7) + '" cy="19.3" r="0.6" fill="#fff"/>' +
      '<path d="M24 30c4-2.4 9-2.4 12 0" stroke="#e6b554" stroke-width="1.8" fill="none" stroke-linecap="round"/>' +
      '</g></svg>';
  }

  function buildDucks() {
    el.layer.innerHTML = '';
    state.ducks = [];
    for (var i = 0; i < DUCK_TOTAL; i++) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'duck';
      btn.setAttribute('aria-label', 'duck');
      btn.innerHTML = duckSvg(DUCK_COLORS[i % DUCK_COLORS.length], i);
      (function (node, index) {
        node.addEventListener('click', function (ev) {
          ev.preventDefault();
          catchDuck(index);
        });
      })(btn, i);
      el.layer.appendChild(btn);
      state.ducks.push({ el: btn, offset: (i / DUCK_TOTAL) * Math.PI * 2, caught: false, x: 0, y: 0 });
    }
    layoutRing(0);
  }

  function placeDuck(duck, x, y) {
    duck.x = x;
    duck.y = y;
    duck.el.style.left = x + 'px';
    duck.el.style.top = y + 'px';
  }

  function layoutRing(t) {
    var g = ring();
    for (var i = 0; i < state.ducks.length; i++) {
      var d = state.ducks[i];
      var angle = d.offset + t * Math.PI * 2;
      placeDuck(d, g.cx + Math.cos(angle) * g.r, g.cy + Math.sin(angle) * g.r * 0.78);
    }
  }

  function randomSpot() {
    var box = sceneBox();
    var x = box.w * (0.14 + Math.random() * 0.72);
    var y = box.h * (0.56 + Math.random() * 0.30);
    return { x: x, y: y };
  }

  /* ---------------- 回合流程 ---------------- */

  function startRound() {
    clearTimers();
    state.phase = 'circle';
    state.need = 0;
    state.caught = 0;
    el.ovStart.classList.add('hidden');
    el.ovResult.classList.add('hidden');
    el.catSeat.classList.remove('is-cheer', 'is-sulk');
    el.catBubble.classList.add('hidden');
    el.askBubble.classList.add('hidden');
    el.catTongue.classList.add('hidden');
    el.chaseBar.classList.add('hidden');
    el.chaseBar.classList.remove('is-urgent');
    showBanner(t('bannerCircle'));

    buildDucks();
    runCircle();
  }

  function showBanner(text) {
    el.banner.textContent = text;
    el.banner.classList.remove('hidden');
  }

  function hideBanner() {
    el.banner.classList.add('hidden');
  }

  function runCircle() {
    var start = 0;
    function step(ts) {
      if (!start) start = ts;
      var p = Math.min(1, (ts - start) / CIRCLE_MS);
      layoutRing(p);
      if (p < 1) {
        state.rafId = window.requestAnimationFrame(step);
      } else {
        state.rafId = 0;
        askDuck();
      }
    }
    state.rafId = window.requestAnimationFrame(step);
  }

  function askDuck() {
    state.phase = 'ask';
    hideBanner();
    var pick = Math.floor(Math.random() * state.ducks.length);
    var g = ring();
    for (var i = 0; i < state.ducks.length; i++) {
      var d = state.ducks[i];
      if (i === pick) {
        d.el.classList.add('is-asker');
        d.el.style.transition = 'left .28s ease-out, top .28s ease-out, transform .2s ease-out';
        placeDuck(d, g.cx + g.r * 0.72, g.cy - g.r * 0.72);
      }
    }
    el.askBubble.textContent = t('ask');
    el.askBubble.classList.remove('hidden');
    later(catAnswer, ASK_MS);
  }

  function catAnswer() {
    state.phase = 'answer';
    state.need = 1 + Math.floor(Math.random() * DUCK_TOTAL);
    el.catBubble.textContent = t('catSays', { n: state.need });
    el.catBubble.classList.remove('hidden');
    el.catSeat.classList.add('is-sulk');
    later(function () {
      el.catSeat.classList.remove('is-sulk');
    }, 420);
    later(startChase, ANSWER_MS);
  }

  function startChase() {
    state.phase = 'chase';
    el.askBubble.classList.add('hidden');
    el.catBubble.classList.add('hidden');
    for (var i = 0; i < state.ducks.length; i++) {
      state.ducks[i].el.classList.remove('is-asker');
      state.ducks[i].el.classList.add('is-scared');
    }
    showBanner(t('bannerStart', { n: state.need }));
    later(hideBanner, 520);

    el.chaseBar.classList.remove('hidden');
    el.chaseBar.classList.remove('is-urgent');
    el.chaseFill.style.transform = 'scaleX(1)';
    updateChaseCount();

    state.chaseStart = window.performance && window.performance.now
      ? window.performance.now()
      : Date.now();

    scatterOnce();
    state.scatterId = window.setInterval(scatterOnce, SCATTER_MS);
    state.rafId = window.requestAnimationFrame(tickChase);
  }

  function scatterOnce() {
    if (state.phase !== 'chase') return;
    for (var i = 0; i < state.ducks.length; i++) {
      var d = state.ducks[i];
      if (d.caught) continue;
      var spot = randomSpot();
      d.el.style.transition = 'left ' + (0.16 + Math.random() * 0.1).toFixed(2) + 's ease-out, top ' +
        (0.16 + Math.random() * 0.1).toFixed(2) + 's ease-out, transform .18s ease-out';
      placeDuck(d, spot.x, spot.y);
    }
  }

  function tickChase() {
    if (state.phase !== 'chase') return;
    var now = window.performance && window.performance.now ? window.performance.now() : Date.now();
    var left = Math.max(0, CHASE_MS - (now - state.chaseStart));
    var ratio = left / CHASE_MS;
    el.chaseFill.style.transform = 'scaleX(' + ratio.toFixed(3) + ')';
    if (ratio < 0.38) el.chaseBar.classList.add('is-urgent');
    if (left <= 0) {
      finish(false);
      return;
    }
    state.rafId = window.requestAnimationFrame(tickChase);
  }

  function updateChaseCount() {
    el.chaseCount.textContent = state.caught + ' / ' + state.need;
  }

  function spark(x, y) {
    var s = document.createElement('span');
    s.className = 'spark';
    s.style.left = x + 'px';
    s.style.top = y + 'px';
    el.fx.appendChild(s);
    window.setTimeout(function () {
      if (s.parentNode) s.parentNode.removeChild(s);
    }, 560);
  }

  function catchDuck(index) {
    if (state.phase !== 'chase') return;
    var d = state.ducks[index];
    if (!d || d.caught) return;
    d.caught = true;
    state.caught += 1;
    d.el.classList.add('is-caught');
    spark(d.x, d.y);
    updateChaseCount();
    if (state.caught >= state.need) finish(true);
  }

  function finish(win) {
    if (state.phase === 'result') return;
    state.phase = 'result';
    clearTimers();
    el.chaseBar.classList.add('hidden');
    hideBanner();

    for (var i = 0; i < state.ducks.length; i++) {
      state.ducks[i].el.classList.remove('is-scared');
      if (state.ducks[i].caught) continue;
      state.ducks[i].el.classList.add('is-caught');
      state.ducks[i].caught = true;
    }

    if (win) {
      state.streak += 1;
      if (state.streak > state.best) state.best = state.streak;
      el.catSeat.classList.add('is-cheer');
      window.setTimeout(function () {
        el.catSeat.classList.remove('is-cheer');
      }, 1300);
    } else {
      state.streak = 0;
      el.catSeat.classList.add('is-sulk');
      el.catTongue.classList.remove('hidden');
      el.catBubble.classList.add('hidden');
      window.setTimeout(function () {
        if (state.phase === 'result') el.catSeat.classList.remove('is-sulk');
      }, 1400);
    }

    state.plays += 1;
    state.totalCaught += state.caught;
    savePrefs();
    el.best.textContent = String(state.best);

    el.rankBadge.textContent = win ? '🎉' : '😝';
    el.rankBadge.classList.toggle('is-lose', !win);
    el.resultTitle.textContent = win ? t('winTitle') : t('loseTitle');
    el.resultText.textContent = win ? t('winText', { n: state.need }) : t('loseText');
    el.rsNeed.textContent = String(state.need);
    el.rsCaught.textContent = String(state.caught);
    el.rsStreak.textContent = String(state.streak);
    el.ovResult.classList.remove('hidden');
  }

  /* ---------------- 存储 ---------------- */

  function savePrefs() {
    if (!api || !api.storage) return Promise.resolve();
    return api.storage
      .set(STORAGE_KEY, {
        best: state.best,
        sky: state.sky,
        plays: state.plays,
        caught: state.totalCaught
      })
      .catch(function () {});
  }

  function loadPrefs() {
    if (!api || !api.storage || typeof api.storage.get !== 'function') return Promise.resolve();
    return api.storage
      .get(STORAGE_KEY)
      .then(function (saved) {
        if (!saved || typeof saved !== 'object') return;
        if (typeof saved.best === 'number') state.best = saved.best;
        if (typeof saved.plays === 'number') state.plays = saved.plays;
        if (typeof saved.caught === 'number') state.totalCaught = saved.caught;
        if (saved.sky && SKY[saved.sky]) state.sky = saved.sky;
      })
      .catch(function () {});
  }

  /* ---------------- 猫咪 ---------------- */

  function requestSnapshot(pose) {
    if (!api || !api.pet || typeof api.pet.captureSnapshot !== 'function') return;
    api.pet
      .captureSnapshot({ pose: pose || 'current', width: 640, height: 640 })
      .then(function (res) {
        if (!res || typeof res.dataUrl !== 'string' || !res.dataUrl) return;
        state.catUrl = res.dataUrl;
        el.catImg.src = state.catUrl;
        el.catImg.classList.remove('hidden');
        el.catFallback.classList.add('hidden');
      })
      .catch(function () {});
  }

  function loadMeta() {
    if (!api || !api.pet || typeof api.pet.getMeta !== 'function') return Promise.resolve();
    return api.pet
      .getMeta()
      .then(function (meta) {
        if (!meta || typeof meta !== 'object') return;
        state.catName = meta.name || meta.catName || meta.nickname || '';
        state.catBreed = meta.breed || '';
        renderCatLine();
      })
      .catch(function () {});
  }

  /* ---------------- 分享图 ---------------- */

  function loadImage(src) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      img.onload = function () {
        resolve(img);
      };
      img.onerror = function () {
        reject(new Error('image'));
      };
      img.src = src;
    });
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function pad2(n) {
    return n < 10 ? '0' + n : String(n);
  }

  function todayStamp() {
    var d = new Date();
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  function drawFallbackCat(ctx, cx, cy, size) {
    ctx.save();
    ctx.translate(cx, cy);
    var s = size / 180;
    ctx.scale(s, s);
    ctx.fillStyle = '#3d3a44';
    ctx.beginPath();
    ctx.ellipse(0, 26, 52, 44, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, -30, 52, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-42, -60);
    ctx.lineTo(-52, -104);
    ctx.lineTo(-14, -80);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(42, -60);
    ctx.lineTo(52, -104);
    ctx.lineTo(14, -80);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#8ef0d6';
    ctx.beginPath();
    ctx.ellipse(-20, -32, 12, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(20, -32, 12, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#23302d';
    ctx.beginPath();
    ctx.ellipse(-18, -30, 5, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(22, -30, 5, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f2a9a0';
    ctx.beginPath();
    ctx.moveTo(-6, -10);
    ctx.lineTo(6, -10);
    ctx.lineTo(0, -3);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawPoster() {
    var W = 1080;
    var H = 1440;
    var canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    var ctx = canvas.getContext('2d');
    var sky = SKY[state.sky] || SKY.day;
    var win = state.caught >= state.need && state.need > 0;

    var grad = ctx.createLinearGradient(0, 0, 0, H * 0.8);
    grad.addColorStop(0, sky.top);
    grad.addColorStop(0.52, sky.mid);
    grad.addColorStop(1, sky.low);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    /* 太阳 */
    var sunGrad = ctx.createRadialGradient(880, 190, 10, 880, 190, 150);
    sunGrad.addColorStop(0, 'rgba(255,236,166,.95)');
    sunGrad.addColorStop(0.45, 'rgba(255,236,166,.35)');
    sunGrad.addColorStop(1, 'rgba(255,236,166,0)');
    ctx.fillStyle = sunGrad;
    ctx.beginPath();
    ctx.arc(880, 190, 150, 0, Math.PI * 2);
    ctx.fill();

    /* 云 */
    ctx.fillStyle = 'rgba(255,255,255,.85)';
    [[128, 214, 54], [182, 238, 36], [940, 178, 48], [986, 200, 32]].forEach(function (c) {
      ctx.beginPath();
      ctx.arc(c[0], c[1], c[2], 0, Math.PI * 2);
      ctx.fill();
    });

    /* 彩虹 */
    var rcx = W / 2;
    var rcy = H * 0.78;
    ctx.lineCap = 'round';
    for (var i = 0; i < RAINBOW.length; i++) {
      ctx.beginPath();
      ctx.strokeStyle = RAINBOW[i];
      ctx.globalAlpha = 0.72;
      ctx.lineWidth = 26;
      ctx.arc(rcx, rcy, 520 - i * 26, Math.PI, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    /* 草地 */
    var gTop = H * 0.70;
    var gGrad = ctx.createLinearGradient(0, gTop, 0, H);
    gGrad.addColorStop(0, sky.grassTop);
    gGrad.addColorStop(1, sky.grassBottom);
    ctx.fillStyle = gGrad;
    ctx.beginPath();
    ctx.moveTo(0, gTop + 70);
    ctx.quadraticCurveTo(W / 2, gTop - 40, W, gTop + 70);
    ctx.lineTo(W, H);
    ctx.lineTo(0, H);
    ctx.closePath();
    ctx.fill();

    /* 草叶 */
    ctx.strokeStyle = 'rgba(64,128,72,.28)';
    ctx.lineWidth = 6;
    for (var b = 0; b < 26; b++) {
      var bx = 30 + b * 40;
      var by = H - 96 - (b % 3) * 12;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.quadraticCurveTo(bx + 8, by - 46, bx + 22, by - 62);
      ctx.stroke();
    }

    /* 标题 */
    ctx.textAlign = 'center';
    ctx.fillStyle = '#2f3a44';
    ctx.font = '700 76px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.fillText(t('posterTitle'), W / 2, 178);
    ctx.fillStyle = 'rgba(47,58,68,.55)';
    ctx.font = '500 32px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.fillText(t('posterKicker'), W / 2, 232);

    /* 猫卡片 */
    var cardW = 580;
    var cardH = 580;
    var cardX = (W - cardW) / 2;
    var cardY = 312;
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,.93)';
    ctx.shadowColor = 'rgba(60,96,72,.18)';
    ctx.shadowBlur = 40;
    ctx.shadowOffsetY = 18;
    roundRect(ctx, cardX, cardY, cardW, cardH, 56);
    ctx.fill();
    ctx.restore();

    return new Promise(function (resolve) {
      var drawCat = function (img) {
        ctx.save();
        var maxW = cardW - 110;
        var maxH = cardH - 130;
        var iw = img.width || 1;
        var ih = img.height || 1;
        var scale = Math.min(maxW / iw, maxH / ih);
        var dw = iw * scale;
        var dh = ih * scale;
        ctx.drawImage(img, cardX + (cardW - dw) / 2, cardY + (cardH - dh) / 2 - 10, dw, dh);
        ctx.restore();
        finishPoster();
      };
      var finishPoster = function () {
        /* 台词卡 */
        var quoteY = 1010;
        ctx.save();
        ctx.fillStyle = 'rgba(255,255,255,.86)';
        ctx.shadowColor = 'rgba(60,96,72,.16)';
        ctx.shadowBlur = 26;
        ctx.shadowOffsetY = 10;
        roundRect(ctx, 96, quoteY, W - 192, 132, 46);
        ctx.fill();
        ctx.restore();

        ctx.fillStyle = win ? '#2b7a74' : '#c4566b';
        ctx.font = '600 44px "PingFang SC","Microsoft YaHei",sans-serif';
        ctx.fillText(win ? t('posterWin') : t('posterLose'), W / 2, quoteY + 84);

        /* 三栏数据 */
        var stats = [
          { label: t('posterNeed'), value: String(state.need) },
          { label: t('posterCaught'), value: state.caught + ' / ' + state.need },
          { label: t('posterStreak'), value: String(state.streak) }
        ];
        var boxW = 268;
        var gap = 26;
        var totalW = boxW * 3 + gap * 2;
        var startX = (W - totalW) / 2;
        var boxY = 1180;
        for (var s = 0; s < stats.length; s++) {
          var bx2 = startX + s * (boxW + gap);
          ctx.save();
          ctx.fillStyle = 'rgba(255,255,255,.92)';
          ctx.shadowColor = 'rgba(60,96,72,.12)';
          ctx.shadowBlur = 18;
          ctx.shadowOffsetY = 8;
          roundRect(ctx, bx2, boxY, boxW, 148, 34);
          ctx.fill();
          ctx.restore();
          ctx.fillStyle = 'rgba(47,58,68,.5)';
          ctx.font = '500 28px "PingFang SC","Microsoft YaHei",sans-serif';
          ctx.fillText(stats[s].label, bx2 + boxW / 2, boxY + 52);
          ctx.fillStyle = '#2f3a44';
          ctx.font = '700 46px "PingFang SC","Microsoft YaHei",sans-serif';
          ctx.fillText(stats[s].value, bx2 + boxW / 2, boxY + 112);
        }

        /* 页脚 */
        ctx.fillStyle = 'rgba(47,58,68,.55)';
        ctx.font = '500 26px "PingFang SC","Microsoft YaHei",sans-serif';
        var catLabel = state.catName || t('demoCat');
        ctx.fillText(catLabel + ' · ' + todayStamp(), W / 2, 1382);
        ctx.fillStyle = 'rgba(47,58,68,.35)';
        ctx.font = '400 22px "PingFang SC","Microsoft YaHei",sans-serif';
        ctx.fillText(t('posterFoot'), W / 2, 1416);

        resolve(canvas.toDataURL('image/png'));
      };

      if (state.catUrl) {
        loadImage(state.catUrl).then(drawCat).catch(function () {
          drawFallbackCat(ctx, W / 2, cardY + cardH / 2, 380);
          finishPoster();
        });
      } else {
        drawFallbackCat(ctx, W / 2, cardY + cardH / 2, 380);
        finishPoster();
      }
    });
  }

  function copyPoster() {
    return drawPoster()
      .then(function (dataUrl) {
        if (!api || !api.image || typeof api.image.copyPng !== 'function') {
          toast(t('toastNoHost'));
          return null;
        }
        return api.image.copyPng(dataUrl).then(function () {
          toast(t('toastCopied'));
        });
      })
      .catch(function () {
        toast(t('toastFail'));
      });
  }

  function savePoster() {
    var fname = 'KuroCat-DuckCount-' + todayStamp() + '.png';
    return drawPoster()
      .then(function (dataUrl) {
        if (!api || !api.image || typeof api.image.savePng !== 'function') {
          toast(t('toastNoHost'));
          return null;
        }
        return api.image.savePng(dataUrl, fname).then(function (res) {
          toast(res && res.path ? t('toastSaved', { path: res.path }) : t('toastSaveOk'));
        });
      })
      .catch(function () {
        toast(t('toastFail'));
      });
  }

  function showPosterPreview() {
    if (!state.need) {
      state.need = 3;
      state.caught = 3;
      state.streak = 4;
    }
    drawPoster().then(function (url) {
      var wrap = document.createElement('div');
      wrap.className = 'poster-preview';
      document.body.classList.add('poster-only');
      var img = document.createElement('img');
      img.src = url;
      img.alt = 'share card preview';
      wrap.appendChild(img);
      wrap.addEventListener('click', function () {
        if (wrap.parentNode) wrap.parentNode.removeChild(wrap);
        document.body.classList.remove('poster-only');
      });
      document.body.appendChild(wrap);
    });
  }

  /* ---------------- 演示态 ---------------- */

  function showDemoChase() {
    state.phase = 'chase';
    state.need = 3;
    state.caught = 1;
    buildDucks();
    var g = ring();
    var spots = [
      { x: g.box.w * 0.20, y: g.box.h * 0.60 },
      { x: g.box.w * 0.78, y: g.box.h * 0.56 },
      { x: g.box.w * 0.30, y: g.box.h * 0.80 },
      { x: g.box.w * 0.74, y: g.box.h * 0.82 },
      { x: g.box.w * 0.52, y: g.box.h * 0.66 }
    ];
    for (var i = 0; i < state.ducks.length; i++) {
      state.ducks[i].el.style.transition = 'none';
      placeDuck(state.ducks[i], spots[i].x, spots[i].y);
      state.ducks[i].el.classList.add('is-scared');
    }
    state.ducks[1].caught = true;
    state.ducks[1].el.classList.add('is-caught');
    el.catBubble.textContent = t('catSays', { n: 3 });
    el.catBubble.classList.remove('hidden');
    el.chaseBar.classList.remove('hidden');
    el.chaseFill.style.transform = 'scaleX(0.56)';
    updateChaseCount();
    el.ovStart.classList.add('hidden');
  }

  function showDemoResult(win) {
    state.need = 3;
    state.caught = win ? 3 : 2;
    state.streak = win ? 4 : 0;
    state.best = Math.max(state.best, state.streak);
    buildDucks();
    el.catBubble.classList.add('hidden');
    for (var i = 0; i < state.ducks.length; i++) {
      state.ducks[i].el.classList.add('is-caught');
      state.ducks[i].caught = true;
    }
    if (!win) {
      el.catTongue.classList.remove('hidden');
      el.catBubble.classList.add('hidden');
    } else {
      el.catSeat.classList.add('is-cheer');
    }
    el.ovStart.classList.add('hidden');
    el.rankBadge.textContent = win ? '🎉' : '😝';
    el.rankBadge.classList.toggle('is-lose', !win);
    el.resultTitle.textContent = win ? t('winTitle') : t('loseTitle');
    el.resultText.textContent = win ? t('winText', { n: 3 }) : t('loseText');
    el.rsNeed.textContent = '3';
    el.rsCaught.textContent = String(state.caught);
    el.rsStreak.textContent = String(state.streak);
    el.ovResult.classList.remove('hidden');
    state.phase = 'result';
  }

  /* ---------------- 事件 ---------------- */

  function bindEvents() {
    el.startBtn.addEventListener('click', startRound);
    el.again.addEventListener('click', startRound);
    el.peek.addEventListener('click', function () {
      el.ovResult.classList.add('hidden');
      el.catTongue.classList.add('hidden');
    });
    el.copy.addEventListener('click', copyPoster);
    el.save.addEventListener('click', savePoster);

    var dots = document.querySelectorAll('.sky-dot');
    for (var i = 0; i < dots.length; i++) {
      dots[i].addEventListener('click', function (ev) {
        var pick = ev.currentTarget.getAttribute('data-sky-pick');
        if (!pick || !SKY[pick]) return;
        state.sky = pick;
        el.body.setAttribute('data-sky', pick);
        for (var j = 0; j < dots.length; j++) {
          dots[j].classList.toggle('active', dots[j] === ev.currentTarget);
        }
        savePrefs();
      });
    }

    window.addEventListener('resize', function () {
      if (state.phase === 'circle') return;
      var g = ring();
      for (var k = 0; k < state.ducks.length; k++) {
        var d = state.ducks[k];
        if (!d.caught) placeDuck(d, Math.min(d.x || g.cx, g.box.w - 26), Math.min(d.y || g.cy, g.box.h - 26));
      }
    });
  }

  /* ---------------- 启动 ---------------- */

  function boot() {
    cacheEls();
    bindEvents();
    applyText();
    el.best.textContent = String(state.best);

    var hash = String(window.location.hash || '');

    function afterReady(init) {
      if (init && init.petMeta && typeof init.petMeta === 'object') {
        state.catName = init.petMeta.name || init.petMeta.catName || '';
        state.catBreed = init.petMeta.breed || '';
        renderCatLine();
      }
      return Promise.all([loadMeta(), loadPrefs()]).then(function () {
        el.best.textContent = String(state.best);
        el.body.setAttribute('data-sky', state.sky);
        var dots = document.querySelectorAll('.sky-dot');
        for (var i = 0; i < dots.length; i++) {
          dots[i].classList.toggle('active', dots[i].getAttribute('data-sky-pick') === state.sky);
        }
        requestSnapshot('current');

        if (hash.indexOf('demo-poster') >= 0) {
          setTimeout(showPosterPreview, 120);
          return;
        }
        if (hash.indexOf('demo-win') >= 0) {
          setTimeout(function () {
            showDemoResult(true);
          }, 80);
          return;
        }
        if (hash.indexOf('demo-lose') >= 0) {
          setTimeout(function () {
            showDemoResult(false);
          }, 80);
          return;
        }
        if (hash.indexOf('demo') >= 0) {
          setTimeout(showDemoChase, 80);
        }
      });
    }

    if (!api || typeof api.ready !== 'function') {
      if (hash.indexOf('demo-poster') >= 0) {
        setTimeout(showPosterPreview, 120);
        return;
      }
      if (hash.indexOf('demo-win') >= 0) {
        showDemoResult(true);
        return;
      }
      if (hash.indexOf('demo-lose') >= 0) {
        showDemoResult(false);
        return;
      }
      if (hash.indexOf('demo') >= 0) {
        setTimeout(showDemoChase, 80);
      }
      return;
    }

    api.ready()
      .then(function (init) {
        if (init && init.locale) {
          var loc = String(init.locale).toLowerCase();
          state.lang = loc.indexOf('zh') === 0 ? 'zh' : 'en';
          applyText();
        }
        return afterReady(init);
      })
      .catch(function () {
        applyText();
      });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();