/* KuroCat · 猫咪抓鸭子（KCS-CATCH-DUCK）
 * 100% 纯本地离线：无任何网络请求，仅通过 window.KuroSkill 受控接口读取
 * 猫咪快照 / 名称、读写 64 KB 隔离存储、导出 PNG。源码未压缩未混淆。
 */
(function () {
  'use strict';

  var ROUND_SECONDS = 30;
  var MAX_DUCKS = 5;
  var SPAWN_INTERVAL = 520;
  var GOLD_RATE = 0.18;
  var DUCK_SIZE = 58;
  var STORAGE_KEY = 'save';
  var POSTER_W = 1080;
  var POSTER_H = 1440;

  var DICT = {
    zh: {
      title: '猫咪抓鸭子',
      best: '最高分',
      score: '得分',
      combo: '连击',
      time: '剩余',
      startTitle: '帮小猫抓鸭子',
      startText: '30 秒内点中池塘里的鸭子，金色鸭子 3 分，连击越多分越高。',
      startBtn: '开始抓鸭子',
      caughtN: '抓到 {n} 只！',
      meta: '最高连击 {c} · 评级 {r}',
      caught: '抓到',
      bestCombo: '最高连击',
      rate: '命中率',
      again: '再来一局',
      closeResult: '看看猫',
      copy: '复制分享图',
      save: '保存 PNG',
      privacy: '🔒 纯本地离线 · 零网络请求 · 不记录任何输入',
      catLine: '在木栈桥上陪你的是「{name}」',
      catLinePlain: '你的猫已经在木栈桥上就位',
      toastCopied: '分享图已复制，去粘贴给朋友吧',
      toastSaved: '已保存：{path}',
      toastSaveOk: '分享图已保存',
      toastNoImage: '暂时生成不了分享图，请稍后再试',
      toastNoHost: '当前为浏览器预览，猫咪快照与导出需在 KuroCat 客户端内使用',
      demoCat: '小黑猫',
      posterFoot: 'KuroCat · 纯本地离线沙箱',
      rankLabel: '评级'
    },
    en: {
      title: 'Cat Catches Ducks',
      best: 'Best',
      score: 'Score',
      combo: 'Combo',
      time: 'Time',
      startTitle: 'Help your cat catch ducks',
      startText: 'Tap the ducks in 30 seconds. Golden ducks are worth 3 points, longer combos score higher.',
      startBtn: 'Start catching',
      caughtN: 'Caught {n} ducks!',
      meta: 'Best combo {c} · Rank {r}',
      caught: 'Caught',
      bestCombo: 'Best combo',
      rate: 'Hit rate',
      again: 'Play again',
      closeResult: 'See my cat',
      copy: 'Copy card',
      save: 'Save PNG',
      privacy: '🔒 Fully offline · zero network · no input logging',
      catLine: 'Guarding the dock: {name}',
      catLinePlain: 'Your cat is ready on the dock',
      toastCopied: 'Card copied — paste it anywhere',
      toastSaved: 'Saved to {path}',
      toastSaveOk: 'Card saved',
      toastNoImage: 'Could not build the card, please retry',
      toastNoHost: 'Browser preview: pet snapshot and export need the KuroCat client',
      demoCat: 'Little Black Cat',
      posterFoot: 'KuroCat · offline sandbox',
      rankLabel: 'Rank'
    }
  };

  var api = window.KuroSkill || null;
  var el = {};
  var state = {
    lang: 'zh',
    running: false,
    score: 0,
    combo: 0,
    bestCombo: 0,
    caught: 0,
    escaped: 0,
    best: 0,
    accent: 'mint',
    timeLeft: ROUND_SECONDS,
    ducks: [],
    lastSpawn: 0,
    lastFrame: 0,
    rafId: 0,
    catName: '',
    catBreed: '',
    catUrl: '',
    hasHost: !!api
  };

  function $(id) {
    return document.getElementById(id);
  }

  function t(key) {
    var pack = DICT[state.lang] || DICT.zh;
    return pack[key] || DICT.zh[key] || key;
  }

  function fmt(tpl, map) {
    return String(tpl).replace(/\{(\w+)\}/g, function (m, k) {
      return map && map[k] !== undefined ? String(map[k]) : m;
    });
  }

  function cacheEls() {
    el.body = document.body;
    el.title = $('title-text');
    el.catLine = $('cat-line');
    el.bestLabel = $('best-label');
    el.best = $('best-score');
    el.scoreLabel = $('hud-score-label');
    el.comboLabel = $('hud-combo-label');
    el.timeLabel = $('hud-time-label');
    el.score = $('score');
    el.combo = $('combo');
    el.time = $('time');
    el.timebar = $('timebar-fill');
    el.pond = $('pond');
    el.duckLayer = $('duck-layer');
    el.fxLayer = $('fx-layer');
    el.catDock = $('cat-dock');
    el.catImg = $('cat-img');
    el.catFallback = $('cat-fallback');
    el.overlayStart = $('overlay-start');
    el.overlayResult = $('overlay-result');
    el.startTitle = $('start-title');
    el.startText = $('start-text');
    el.btnStart = $('btn-start');
    el.resultTitle = $('result-title');
    el.resultText = $('result-text');
    el.rankBadge = $('rank-badge');
    el.rsCaughtLabel = $('rs-caught-label');
    el.rsComboLabel = $('rs-combo-label');
    el.rsRateLabel = $('rs-rate-label');
    el.rsCaught = $('rs-caught');
    el.rsCombo = $('rs-combo');
    el.rsRate = $('rs-rate');
    el.btnAgain = $('btn-again');
    el.btnCloseResult = $('btn-close-result');
    el.btnCopy = $('btn-copy');
    el.btnSave = $('btn-save');
    el.privacy = $('privacy-line');
    el.toast = $('toast');
  }

  /* ---------------- 文案 ---------------- */

  function applyText() {
    el.title.textContent = t('title');
    el.bestLabel.textContent = t('best');
    el.scoreLabel.textContent = t('score');
    el.comboLabel.textContent = t('combo');
    el.timeLabel.textContent = t('time');
    el.startTitle.textContent = t('startTitle');
    el.startText.textContent = t('startText');
    el.btnStart.textContent = t('startBtn');
    el.btnAgain.textContent = t('again');
    el.btnCloseResult.textContent = t('closeResult');
    el.btnCopy.textContent = t('copy');
    el.btnSave.textContent = t('save');
    el.privacy.textContent = t('privacy');
    el.rsCaughtLabel.textContent = t('caught');
    el.rsComboLabel.textContent = t('bestCombo');
    el.rsRateLabel.textContent = t('rate');
    renderCatLine();
  }

  function renderCatLine() {
    if (state.catName) {
      el.catLine.textContent = fmt(t('catLine'), { name: state.catName });
      return;
    }
    el.catLine.textContent = t('catLinePlain');
  }

  /* ---------------- 小工具 ---------------- */

  var toastTimer = 0;

  function toast(msg) {
    if (!el.toast) return;
    el.toast.textContent = msg;
    el.toast.classList.remove('hidden');
    el.toast.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.toast.classList.remove('show');
    }, 2200);
  }

  function pad2(n) {
    return n < 10 ? '0' + n : '' + n;
  }

  function todayStamp() {
    var d = new Date();
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  function rankOf(score) {
    if (score >= 28) return 'S';
    if (score >= 18) return 'A';
    if (score >= 10) return 'B';
    return 'C';
  }

  function savePrefs() {
    if (!api || !api.storage) return Promise.resolve();
    return api.storage
      .set(STORAGE_KEY, { best: state.best, accent: state.accent, plays: state.caught })
      .catch(function () {});
  }

  /* ---------------- 鸭子 ---------------- */

  function duckMarkup(gold) {
    var body = gold ? '#ffd76a' : '#fffdf6';
    var wing = gold ? '#f0b93c' : '#eadfc8';
    var beak = gold ? '#d98c22' : '#f0a03c';
    var stroke = gold ? 'rgba(150,110,20,.35)' : 'rgba(120,105,80,.28)';
    return (
      '<svg viewBox="0 0 64 64" aria-hidden="true">' +
      '<path d="M12 42c-4 1-7 4-8 7 4 0 8-1 11-3z" fill="' + body + '" opacity="0.85"/>' +
      '<ellipse cx="30" cy="42" rx="19" ry="12.5" fill="' + body + '" stroke="' + stroke + '" stroke-width="1.2"/>' +
      '<path d="M22 40c4-4 12-4 16 0-4 4-12 4-16 0z" fill="' + wing + '"/>' +
      '<circle cx="45" cy="30" r="9.5" fill="' + body + '" stroke="' + stroke + '" stroke-width="1.2"/>' +
      '<path d="M53 28.5l8 3-8 3z" fill="' + beak + '"/>' +
      '<circle cx="47.6" cy="27.6" r="1.7" fill="#3b3a33"/>' +
      '</svg>'
    );
  }

  function mountDuck(x, top, vx, gold) {
    var duck = {
      el: document.createElement('button'),
      x: x,
      y: top,
      vx: vx,
      bobPhase: Math.random() * Math.PI * 2,
      gold: !!gold,
      dead: false,
      born: performance.now()
    };
    duck.el.type = 'button';
    duck.el.className = 'duck' + (gold ? ' gold' : '');
    duck.el.setAttribute('aria-label', gold ? 'golden duck' : 'duck');
    duck.el.innerHTML = duckMarkup(gold);
    positionDuck(duck, 0);
    el.duckLayer.appendChild(duck.el);
    state.ducks.push(duck);
    return duck;
  }

  function spawnDuck() {
    var w = el.pond.clientWidth;
    var h = el.pond.clientHeight;
    if (!w || !h) return;
    var gold = Math.random() < GOLD_RATE;
    var dir = Math.random() < 0.5 ? 1 : -1;
    var top = 104 + Math.random() * Math.max(40, h - 104 - 150 - DUCK_SIZE);
    mountDuck(dir === 1 ? -DUCK_SIZE : w + DUCK_SIZE, top, (52 + Math.random() * 46) * dir, gold);
  }

  function positionDuck(duck, time) {
    var bob = Math.sin(time / 340 + duck.bobPhase) * 3;
    duck.el.style.transform = 'translate3d(' + duck.x.toFixed(1) + 'px,' + (duck.y + bob).toFixed(1) + 'px,0)';
  }

  function removeDuck(duck) {
    if (duck.el && duck.el.parentNode) duck.el.parentNode.removeChild(duck.el);
    var i = state.ducks.indexOf(duck);
    if (i >= 0) state.ducks.splice(i, 1);
  }

  function clearDucks() {
    for (var i = state.ducks.length - 1; i >= 0; i--) {
      removeDuck(state.ducks[i]);
    }
    state.ducks = [];
    el.fxLayer.innerHTML = '';
  }

  function popScore(x, y, text, gold) {
    var node = document.createElement('span');
    node.className = 'float-score' + (gold ? ' gold' : '');
    node.textContent = text;
    node.style.left = x + 'px';
    node.style.top = y + 'px';
    el.fxLayer.appendChild(node);
    setTimeout(function () {
      if (node.parentNode) node.parentNode.removeChild(node);
    }, 760);
  }

  function pounce() {
    el.catDock.classList.remove('pounce');
    void el.catDock.offsetWidth;
    el.catDock.classList.add('pounce');
    setTimeout(function () {
      el.catDock.classList.remove('pounce');
    }, 380);
  }

  function onDuckTap(ev) {
    if (!state.running) return;
    var node = ev.target && ev.target.closest ? ev.target.closest('.duck') : null;
    if (!node) return;
    var duck = null;
    for (var i = 0; i < state.ducks.length; i++) {
      if (state.ducks[i].el === node) {
        duck = state.ducks[i];
        break;
      }
    }
    if (!duck || duck.dead) return;
    duck.dead = true;
    ev.preventDefault();

    state.caught += 1;
    state.combo += 1;
    if (state.combo > state.bestCombo) state.bestCombo = state.combo;

    var points = (duck.gold ? 3 : 1) + (state.combo >= 8 ? 1 : 0);
    state.score += points;

    popScore(duck.x + DUCK_SIZE / 2, duck.y + 12, '+' + points, duck.gold);

    duck.el.classList.add('catch');
    var deadDuck = duck;
    setTimeout(function () {
      removeDuck(deadDuck);
    }, 280);

    pounce();
    renderHud();
  }

  /* ---------------- 回合 ---------------- */

  function renderHud() {
    el.score.textContent = String(state.score);
    el.combo.textContent = String(state.combo);
    var left = Math.max(0, Math.ceil(state.timeLeft));
    el.time.textContent = left + 's';
    var ratio = Math.max(0, Math.min(1, state.timeLeft / ROUND_SECONDS));
    el.timebar.style.transform = 'scaleX(' + ratio + ')';
    el.timebar.classList.toggle('low', state.timeLeft <= 8);
  }

  function frame(now) {
    if (!state.running) return;
    if (!state.lastFrame) state.lastFrame = now;
    var dt = Math.min(80, now - state.lastFrame) / 1000;
    state.lastFrame = now;

    state.timeLeft -= dt;
    if (state.timeLeft <= 0) {
      state.timeLeft = 0;
      renderHud();
      endRound();
      return;
    }

    if (now - state.lastSpawn >= SPAWN_INTERVAL && state.ducks.length < MAX_DUCKS) {
      state.lastSpawn = now;
      spawnDuck();
    }

    var w = el.pond.clientWidth;
    for (var i = state.ducks.length - 1; i >= 0; i--) {
      var duck = state.ducks[i];
      if (duck.dead) continue;
      duck.x += duck.vx * dt;
      positionDuck(duck, now);
      if (duck.x < -DUCK_SIZE - 20 || duck.x > w + 20) {
        duck.dead = true;
        state.escaped += 1;
        state.combo = 0;
        duck.el.classList.add('escape');
        var lost = duck;
        setTimeout(function () {
          removeDuck(lost);
        }, 380);
        renderHud();
      }
    }

    state.rafId = requestAnimationFrame(frame);
  }

  function startRound() {
    clearDucks();
    state.running = true;
    state.score = 0;
    state.combo = 0;
    state.bestCombo = 0;
    state.caught = 0;
    state.escaped = 0;
    state.timeLeft = ROUND_SECONDS;
    state.lastFrame = 0;
    state.lastSpawn = performance.now();
    el.overlayStart.classList.add('hidden');
    el.overlayResult.classList.add('hidden');
    el.pond.classList.add('playing');
    renderHud();
    spawnDuck();
    if (state.rafId) cancelAnimationFrame(state.rafId);
    state.rafId = requestAnimationFrame(frame);
    requestSnapshot('current');
  }

  function endRound() {
    state.running = false;
    if (state.rafId) cancelAnimationFrame(state.rafId);
    state.rafId = 0;
    el.pond.classList.remove('playing');

    var isRecord = state.score > state.best;
    if (isRecord) state.best = state.score;
    el.best.textContent = String(state.best);
    savePrefs();

    var attempts = state.caught + state.escaped;
    var rate = attempts > 0 ? Math.round((state.caught / attempts) * 100) : 0;
    var rank = rankOf(state.score);

    el.rankBadge.textContent = rank;
    el.resultTitle.textContent = fmt(t('caughtN'), { n: state.caught });
    el.resultText.textContent = fmt(t('meta'), { c: state.bestCombo, r: rank });
    el.rsCaught.textContent = String(state.caught);
    el.rsCombo.textContent = String(state.bestCombo);
    el.rsRate.textContent = rate + '%';
    el.overlayResult.classList.remove('hidden');

    clearDucks();
    requestSnapshot(rank === 'C' ? 'exhausted' : 'happy');
    if (isRecord && state.score > 0) {
      toast(state.lang === 'zh' ? '新纪录！' + state.score + ' 分' : 'New record: ' + state.score);
    }
  }

  /* ---------------- 静态预览（仅用于本地截图 / 社区展示） ---------------- */

  function showDemoBoard() {
    var w = el.pond.clientWidth;
    var h = el.pond.clientHeight;
    clearDucks();
    state.running = false;
    state.score = 14;
    state.combo = 4;
    state.bestCombo = 5;
    state.caught = 9;
    state.escaped = 2;
    state.timeLeft = 18;
    if (state.best < 24) state.best = 24;
    el.best.textContent = String(state.best);
    el.overlayStart.classList.add('hidden');
    el.overlayResult.classList.add('hidden');
    renderHud();
    if (!w || !h) return;
    var bandTop = 108;
    var bandH = Math.max(40, h - 104 - 150 - DUCK_SIZE);
    mountDuck(w * 0.1, bandTop + bandH * 0.16, 60, false);
    mountDuck(w * 0.42, bandTop + bandH * 0.55, -60, true);
    mountDuck(w * 0.64, bandTop + bandH * 0.08, 60, false);
  }

  /* ---------------- 猫咪 ---------------- */

  function requestSnapshot(pose) {
    if (!api || !api.pet || typeof api.pet.captureSnapshot !== 'function') return;
    api.pet
      .captureSnapshot({ pose: pose || 'current', width: 720, height: 520 })
      .then(function (res) {
        if (res && typeof res.dataUrl === 'string' && res.dataUrl) {
          state.catUrl = res.dataUrl;
          el.catImg.src = res.dataUrl;
          el.catImg.classList.remove('hidden');
          el.catFallback.classList.add('hidden');
        }
      })
      .catch(function () {});
  }

  function loadMeta() {
    if (api && api.pet && typeof api.pet.getMeta === 'function') {
      return api.pet
        .getMeta()
        .then(function (meta) {
          if (!meta || typeof meta !== 'object') return;
          state.catName = meta.name || meta.catName || meta.nickname || '';
          state.catBreed = meta.breed || meta.species || '';
          renderCatLine();
        })
        .catch(function () {});
    }
    return Promise.resolve();
  }

  /* ---------------- 分享图 ---------------- */

  function roundRect(ctx, x, y, w, h, r) {
    var radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + w - radius, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
    ctx.lineTo(x + w, y + h - radius);
    ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
    ctx.lineTo(x + radius, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
  }

  function accentColors() {
    if (state.accent === 'peach') return { main: '#e08a63', soft: '#fbe6da', deep: '#b96342' };
    if (state.accent === 'lilac') return { main: '#8a7bd0', soft: '#eae5fb', deep: '#6a59b6' };
    return { main: '#2f9e86', soft: '#d9f2eb', deep: '#1f7f6b' };
  }

  function loadImage(src) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      img.onload = function () {
        resolve(img);
      };
      img.onerror = function () {
        reject(new Error('image load failed'));
      };
      img.src = src;
    });
  }

  function drawVectorCat(ctx, cx, cy, scale, color) {
    var fur = color || '#3d3a44';
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    ctx.translate(-90, -80);

    ctx.fillStyle = 'rgba(52,64,60,0.10)';
    ctx.beginPath();
    ctx.ellipse(90, 150, 50, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = fur;
    ctx.lineWidth = 11;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(124, 120);
    ctx.quadraticCurveTo(152, 118, 150, 96);
    ctx.stroke();

    ctx.fillStyle = fur;
    ctx.beginPath();
    ctx.ellipse(90, 112, 31, 27, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(90, 66, 34, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(60, 46);
    ctx.lineTo(54, 22);
    ctx.lineTo(78, 34);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(120, 46);
    ctx.lineTo(126, 22);
    ctx.lineTo(102, 34);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#c98d8a';
    ctx.beginPath();
    ctx.moveTo(64, 44);
    ctx.lineTo(61, 31);
    ctx.lineTo(73, 37);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(116, 44);
    ctx.lineTo(119, 31);
    ctx.lineTo(107, 37);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#8ef0d6';
    ctx.beginPath();
    ctx.ellipse(76, 64, 8, 9, 0, 0, Math.PI * 2);
    ctx.ellipse(104, 64, 8, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#23302d';
    ctx.beginPath();
    ctx.ellipse(77, 65, 3.4, 4.6, 0, 0, Math.PI * 2);
    ctx.ellipse(105, 65, 3.4, 4.6, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#f2a9a0';
    ctx.beginPath();
    ctx.moveTo(86, 78);
    ctx.lineTo(94, 78);
    ctx.lineTo(90, 83);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#5f5a66';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(90, 84);
    ctx.quadraticCurveTo(90, 90, 84, 90);
    ctx.moveTo(90, 84);
    ctx.quadraticCurveTo(90, 90, 96, 90);
    ctx.stroke();

    ctx.fillStyle = '#4a4652';
    ctx.beginPath();
    ctx.ellipse(76, 127, 11, 8, 0, 0, Math.PI * 2);
    ctx.ellipse(104, 127, 11, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawPoster() {
    var colors = accentColors();
    var canvas = document.createElement('canvas');
    canvas.width = POSTER_W;
    canvas.height = POSTER_H;
    var ctx = canvas.getContext('2d');

    var bg = ctx.createLinearGradient(0, 0, POSTER_W, POSTER_H);
    bg.addColorStop(0, '#f6fbf9');
    bg.addColorStop(0.55, '#eaf5f2');
    bg.addColorStop(1, '#e2efec');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, POSTER_W, POSTER_H);

    ctx.fillStyle = 'rgba(47,158,134,0.10)';
    ctx.beginPath();
    ctx.arc(140, 160, 190, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(47,158,134,0.08)';
    ctx.beginPath();
    ctx.arc(960, 1300, 230, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.shadowColor = 'rgba(36,70,62,0.14)';
    ctx.shadowBlur = 40;
    ctx.shadowOffsetY = 18;
    ctx.fillStyle = '#ffffff';
    roundRect(ctx, 64, 84, 952, 1272, 56);
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = colors.main;
    roundRect(ctx, 112, 132, 96, 12, 6);
    ctx.fill();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#24312e';
    ctx.font = '700 56px "PingFang SC", "Microsoft YaHei", -apple-system, sans-serif';
    ctx.fillText('猫咪抓鸭子', 112, 236);

    ctx.fillStyle = '#7c8b87';
    ctx.font = '400 28px "PingFang SC", "Microsoft YaHei", -apple-system, sans-serif';
    var catName = state.catName || t('demoCat');
    ctx.fillText(catName + ' · ' + todayStamp(), 112, 286);

    /* 分数区 */
    ctx.fillStyle = colors.soft;
    roundRect(ctx, 112, 330, 380, 190, 32);
    ctx.fill();

    ctx.fillStyle = '#7c8b87';
    ctx.font = '500 26px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(t('score'), 148, 386);

    ctx.fillStyle = colors.deep;
    ctx.font = '800 96px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(String(state.score), 146, 486);

    /* 评级 */
    var rank = rankOf(state.score);
    var badge = ctx.createLinearGradient(560, 340, 760, 520);
    badge.addColorStop(0, colors.main);
    badge.addColorStop(1, '#7fd3bd');
    ctx.fillStyle = badge;
    roundRect(ctx, 560, 344, 176, 162, 40);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.font = '800 84px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(rank, 648, 460);
    ctx.font = '500 24px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(t('rankLabel'), 648, 494);

    /* 三项数据 */
    var stats = [
      { label: t('caught'), value: String(state.caught) },
      { label: t('bestCombo'), value: String(state.bestCombo) },
      {
        label: t('rate'),
        value: (state.caught + state.escaped > 0
          ? Math.round((state.caught / (state.caught + state.escaped)) * 100)
          : 0) + '%'
      }
    ];
    var sx = 112;
    var sw = 268;
    for (var i = 0; i < stats.length; i++) {
      var x = sx + i * (sw + 22);
      ctx.fillStyle = '#f6faf9';
      roundRect(ctx, x, 560, sw, 132, 28);
      ctx.fill();
      ctx.fillStyle = '#7c8b87';
      ctx.textAlign = 'left';
      ctx.font = '500 24px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText(stats[i].label, x + 28, 608);
      ctx.fillStyle = '#24312e';
      ctx.font = '700 46px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText(stats[i].value, x + 28, 664);
    }

    /* 猫咪舞台 */
    var stageX = 112;
    var stageY = 730;
    var stageW = 856;
    var stageH = 420;
    var stage = ctx.createLinearGradient(stageX, stageY, stageX, stageY + stageH);
    stage.addColorStop(0, '#eef8f6');
    stage.addColorStop(1, '#dcefec');
    ctx.fillStyle = stage;
    roundRect(ctx, stageX, stageY, stageW, stageH, 40);
    ctx.fill();

    ctx.save();
    roundRect(ctx, stageX, stageY, stageW, stageH, 40);
    ctx.clip();
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath();
    ctx.arc(stageX + 700, stageY + 90, 120, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.arc(stageX + 190, stageY + 330, 160, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    var catPromise = state.catUrl
      ? loadImage(state.catUrl).catch(function () {
          return null;
        })
      : Promise.resolve(null);

    return catPromise.then(function (img) {
      if (img && img.width) {
        var maxW = stageW - 120;
        var maxH = stageH - 80;
        var ratio = Math.min(maxW / img.width, maxH / img.height);
        var dw = img.width * ratio;
        var dh = img.height * ratio;
        ctx.drawImage(img, stageX + (stageW - dw) / 2, stageY + (stageH - dh) / 2, dw, dh);
      } else {
        drawVectorCat(ctx, stageX + stageW / 2, stageY + stageH / 2 + 6, 2.15, '#3d3a44');
      }

      /* 小鸭子装饰 */
      ctx.save();
      ctx.globalAlpha = 0.9;
      var duckY = stageY + stageH - 54;
      for (var j = 0; j < 3; j++) {
        var dx = stageX + 110 + j * 76;
        ctx.fillStyle = j === 1 ? '#ffd76a' : '#fffdf6';
        ctx.beginPath();
        ctx.ellipse(dx, duckY, 26, 17, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(dx + 20, duckY - 16, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f0a03c';
        ctx.beginPath();
        ctx.moveTo(dx + 32, duckY - 20);
        ctx.lineTo(dx + 46, duckY - 14);
        ctx.lineTo(dx + 32, duckY - 8);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#3b3a33';
        ctx.beginPath();
        ctx.arc(dx + 24, duckY - 20, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      /* 页脚 */
      ctx.textAlign = 'center';
      ctx.fillStyle = '#9aa8a4';
      ctx.font = '500 26px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText(t('posterFoot'), POSTER_W / 2, 1246);

      ctx.fillStyle = colors.main;
      roundRect(ctx, POSTER_W / 2 - 60, 1276, 120, 8, 4);
      ctx.fill();

      return canvas.toDataURL('image/png');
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
        toast(t('toastNoImage'));
      });
  }

  function savePoster() {
    var fname = 'KuroCat-CatchDuck-' + todayStamp() + '.png';
    return drawPoster()
      .then(function (dataUrl) {
        if (!api || !api.image || typeof api.image.savePng !== 'function') {
          toast(t('toastNoHost'));
          return null;
        }
        return api.image.savePng(dataUrl, fname).then(function (res) {
          toast(res && res.path ? fmt(t('toastSaved'), { path: res.path }) : t('toastSaveOk'));
        });
      })
      .catch(function () {
        toast(t('toastNoImage'));
      });
  }

  /* ---------------- 事件 ---------------- */

  function bindEvents() {
    el.btnStart.addEventListener('click', startRound);
    el.btnAgain.addEventListener('click', startRound);
    el.btnCloseResult.addEventListener('click', function () {
      el.overlayResult.classList.add('hidden');
      el.overlayStart.classList.remove('hidden');
      el.overlayStart.querySelector('.ov-title').textContent = t('startTitle');
    });

    el.duckLayer.addEventListener('pointerdown', onDuckTap);

    el.btnCopy.addEventListener('click', copyPoster);
    el.btnSave.addEventListener('click', savePoster);

    var dots = document.querySelectorAll('.accent-dot');
    for (var i = 0; i < dots.length; i++) {
      dots[i].addEventListener('click', function (ev) {
        var pick = ev.currentTarget.getAttribute('data-accent-pick');
        if (!pick) return;
        state.accent = pick;
        el.body.setAttribute('data-accent', pick);
        for (var k = 0; k < dots.length; k++) dots[k].classList.remove('active');
        ev.currentTarget.classList.add('active');
        savePrefs();
      });
    }

    window.addEventListener('resize', function () {
      if (!state.running) return;
      var w = el.pond.clientWidth;
      for (var i = 0; i < state.ducks.length; i++) {
        var d = state.ducks[i];
        if (d.x > w) d.x = w;
      }
    });

    document.addEventListener('visibilitychange', function () {
      if (document.hidden && state.running) {
        state.timeLeft = Math.max(0, state.timeLeft);
      }
      state.lastFrame = 0;
    });
  }

  function showDemoResult() {
    state.score = 17;
    state.caught = 12;
    state.escaped = 5;
    state.bestCombo = 7;
    state.timeLeft = 0;
    if (state.best < 24) state.best = 24;
    el.best.textContent = String(state.best);
    renderHud();
    endRound();
  }

  /* ---------------- 分享图预览（仅本地预览用，不参与导出流程） ---------------- */

  function showPosterPreview() {
    state.score = 17;
    state.caught = 12;
    state.escaped = 5;
    state.bestCombo = 7;
    if (!state.catName) state.catName = t('demoCat');
    var shell = document.querySelector('.app');
    if (shell) shell.classList.add('hidden');
    drawPoster()
      .then(function (url) {
        var wrap = document.createElement('div');
        wrap.className = 'poster-preview';
        var img = document.createElement('img');
        img.src = url;
        img.alt = 'share card preview';
        wrap.appendChild(img);
        document.body.appendChild(wrap);
      })
      .catch(function () {});
  }

  /* ---------------- 启动 ---------------- */

  function boot() {
    cacheEls();
    bindEvents();
    el.best.textContent = String(state.best);
    renderHud();
    applyText();

    var hash = String(window.location.hash || '');

    function afterReady(init) {
      if (init && init.petMeta && typeof init.petMeta === 'object') {
        state.catName = init.petMeta.name || init.petMeta.catName || '';
        state.catBreed = init.petMeta.breed || '';
        renderCatLine();
      }
      var jobs = [loadMeta()];
      if (api && api.storage && typeof api.storage.get === 'function') {
        jobs.push(
          api.storage
            .get(STORAGE_KEY)
            .then(function (saved) {
              if (!saved || typeof saved !== 'object') return;
              if (typeof saved.best === 'number') state.best = saved.best;
              if (saved.accent) state.accent = String(saved.accent);
            })
            .catch(function () {})
        );
      }
      return Promise.all(jobs).then(function () {
        el.best.textContent = String(state.best);
        el.body.setAttribute('data-accent', state.accent);
        var dots = document.querySelectorAll('.accent-dot');
        for (var i = 0; i < dots.length; i++) {
          dots[i].classList.toggle('active', dots[i].getAttribute('data-accent-pick') === state.accent);
        }
        requestSnapshot('current');

        if (hash.indexOf('demo-poster') >= 0) {
          showPosterPreview();
          return;
        }
        if (hash.indexOf('demo-result') >= 0) {
          showDemoResult();
          return;
        }
        if (hash.indexOf('demo') >= 0) {
          setTimeout(showDemoBoard, 80);
        }
      });
    }

    if (!api || typeof api.ready !== 'function') {
      if (hash.indexOf('demo-poster') >= 0) {
        showPosterPreview();
        return;
      }
      if (hash.indexOf('demo-result') >= 0) {
        showDemoResult();
        return;
      }
      if (hash.indexOf('demo') >= 0) {
        setTimeout(showDemoBoard, 80);
      }
      return;
    }

    api.ready()
      .then(function (init) {
        if (init && init.locale) {
          var loc = String(init.locale).toLowerCase();
          state.lang = loc.indexOf('zh') === 0 ? 'zh' : 'en';
          document.documentElement.setAttribute('lang', loc.indexOf('zh') === 0 ? 'zh-CN' : 'en');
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