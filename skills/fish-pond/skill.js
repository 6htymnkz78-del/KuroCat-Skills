/* 猫鱼池塘 KCS-FISH-POND — 100% 纯本地离线，零外网请求，不读取任何按键内容。 */
(function () {
  'use strict';

  var STORAGE_KEY = 'fish-pond-save-v1';
  var DRAW_COST = 2;
  var CATCH_REWARD = 2;
  var GOLD_REWARD = 5;
  var ESCAPE_REFUND = 1;
  var GOLD_CHANCE = 0.15;
  var CATCH_RATE = 0.65;
  var MAX_FISH = 3;
  var PASSIVE_CAP = 10;
  var PASSIVE_INTERVAL = 20000;

  var state = {
    coins: 6,
    stats: { drawn: 0, caught: 0, escaped: 0, streak: 0, bestStreak: 0 },
    petMeta: null,
    catUrl: '',
    fish: [],
    raf: 0,
    demo: false,
    store: {}
  };

  function rr(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }

  function $(id) { return document.getElementById(id); }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function rand(lo, hi) { return lo + Math.random() * (hi - lo); }

  /* ---------- storage wrapper（宿主隔离存储；演示模式用内存对象） ---------- */
  function storeGet() {
    if (state.demo) return Promise.resolve(state.store[STORAGE_KEY] || null);
    if (window.KuroSkill && window.KuroSkill.storage) {
      return window.KuroSkill.storage.get(STORAGE_KEY).catch(function () { return null; });
    }
    return Promise.resolve(null);
  }
  function storeSet(value) {
    if (state.demo) { state.store[STORAGE_KEY] = value; return Promise.resolve(); }
    if (window.KuroSkill && window.KuroSkill.storage) {
      return window.KuroSkill.storage.set(STORAGE_KEY, value).catch(function () {});
    }
    return Promise.resolve();
  }

  /* ---------- toast ---------- */
  var toastTimer = null;
  function showToast(text) {
    var el = $('toast');
    el.textContent = text;
    el.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.add('hidden'); }, 1800);
  }

  /* ---------- bubble ---------- */
  var BUBBLE_DRAW = ['水面冒泡了，鱼要来了…', '我盯着水面呢，别出声。', '画一条？我已经蹲好了。'];
  var BUBBLE_CATCH = ['啪！一口咬住，鱼归我啦！', '扑！抓到一条，真香。', '稳稳一口，这鱼跑不掉。', '哇，抓到啦！再画一条？'];
  var BUBBLE_GOLD = ['金灿灿的！这条值大钱啦！', '金鱼！今天手气爆棚！'];
  var BUBBLE_ESCAPE = ['唉……尾巴一甩游走了，退回 1 金币。', '扑空了，鱼溜得真快，退回 1 金币。', '就差一点点，再来一条？'];
  var BUBBLE_PASSIVE = ['小猫自己叼来一枚金币！', '喵~ 闲着也攒到一枚金币。', '岸边捡到一枚金币。'];
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function setBubble(text, pop) {
    var el = $('cat-bubble');
    el.textContent = text;
    if (pop) {
      el.classList.remove('pop');
      void el.offsetWidth;
      el.classList.add('pop');
    }
  }

  /* ---------- pond canvas ---------- */
  var pond = null, ctx = null, W = 0, H = 0, dpr = 1;

  function sizePond() {
    var wrap = document.querySelector('.pond-wrap');
    if (!wrap || !pond) return;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = wrap.clientWidth;
    H = wrap.clientHeight;
    pond.width = Math.round(W * dpr);
    pond.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function drawWater(t) {
    ctx.clearRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 1.4;
    for (var row = 0; row < 4; row++) {
      var y = H * 0.28 + row * (H * 0.16);
      ctx.beginPath();
      for (var x = 0; x <= W; x += 8) {
        var yy = y + Math.sin((x / W) * Math.PI * 2 + t * 0.0016 + row) * 5;
        if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
      }
      ctx.stroke();
    }
  }

  function drawFish(f, t) {
    var gold = f.gold;
    var body = gold ? '#f0b73f' : f.color;
    var dark = gold ? '#c98a22' : f.dark;
    var w = f.w, h = w * 0.42;
    var wig = Math.sin(t * 0.012 + f.phase) * 0.25;
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.scale(f.dir, 1);
    /* tail */
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.moveTo(-w * 0.42, 0);
    ctx.lineTo(-w * 0.72, -h * 0.55 + wig * h);
    ctx.lineTo(-w * 0.72, h * 0.55 + wig * h);
    ctx.closePath();
    ctx.fill();
    /* body */
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.ellipse(0, 0, w * 0.46, h * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
    /* fin */
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.ellipse(0, -h * 0.42, w * 0.16, h * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();
    /* eye */
    ctx.fillStyle = '#20303a';
    ctx.beginPath();
    ctx.arc(w * 0.22, -h * 0.08, w * 0.055, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function loop(t) {
    drawWater(t);
    for (var i = 0; i < state.fish.length; i++) {
      var f = state.fish[i];
      f.x += f.vx;
      f.y += f.vy + Math.sin(t * 0.002 + f.phase) * 0.3;
      if (f.x < f.w * 0.6 || f.x > W - f.w * 0.6) { f.vx *= -1; f.dir = f.vx > 0 ? 1 : -1; }
      if (f.y < H * 0.18 || f.y > H * 0.82) f.vy *= -1;
      drawFish(f, t);
    }
    state.raf = requestAnimationFrame(loop);
  }

  function renderCat() {
    var img = $('cat-img');
    var fb = $('cat-fallback');
    if (state.catUrl) {
      img.src = state.catUrl;
      img.hidden = false;
      fb.hidden = true;
    } else {
      img.hidden = true;
      fb.hidden = false;
    }
  }

  /* ---------- game flow ---------- */
  var FISH_COLORS = [
    { color: '#5aa9d6', dark: '#3d83ad' },
    { color: '#7fc6a4', dark: '#4f9b7d' },
    { color: '#e89ab0', dark: '#c27089' },
    { color: '#b5a6e6', dark: '#8d7cc4' },
    { color: '#f2c078', dark: '#cf9a4a' }
  ];

  function spawnFish() {
    var gold = Math.random() < GOLD_CHANCE;
    var palette = gold ? { color: '#f0b73f', dark: '#c98a22' } : FISH_COLORS[Math.floor(Math.random() * FISH_COLORS.length)];
    var w = rand(46, 64);
    var dir = Math.random() < 0.5 ? 1 : -1;
    var fish = {
      x: rand(w * 1.5, Math.max(w * 1.6, W - w * 1.5)),
      y: rand(H * 0.32, H * 0.7),
      vx: dir * rand(0.6, 1.4),
      vy: rand(-0.4, 0.4),
      w: w,
      gold: gold,
      color: palette.color,
      dark: palette.dark,
      phase: rand(0, Math.PI * 2),
      timer: 0
    };
    state.fish.push(fish);
    fish.timer = setTimeout(function () { resolveFish(fish); }, rand(3500, 8000));
  }

  function removeFish(fish) {
    var idx = state.fish.indexOf(fish);
    if (idx >= 0) state.fish.splice(idx, 1);
    clearTimeout(fish.timer);
  }

  function coinFloat(x, y, text) {
    var wrap = $('.pond-wrap');
    if (!wrap) return;
    var el = document.createElement('span');
    el.className = 'coin-float';
    el.textContent = text;
    el.style.left = x + 'px';
    el.style.top = y + 'px';
    wrap.appendChild(el);
    setTimeout(function () { el.remove(); }, 1100);
  }

  function resolveFish(fish) {
    removeFish(fish);
    var caught = Math.random() < CATCH_RATE;
    if (caught) {
      var reward = fish.gold ? GOLD_REWARD : CATCH_REWARD;
      state.coins += reward;
      state.stats.caught += 1;
      state.stats.streak += 1;
      state.stats.bestStreak = Math.max(state.stats.bestStreak, state.stats.streak);
      coinFloat(fish.x, fish.y, '+' + reward);
      setBubble(fish.gold ? pick(BUBBLE_GOLD) : pick(BUBBLE_CATCH), true);
    } else {
      state.stats.escaped += 1;
      state.stats.streak = 0;
      state.coins += ESCAPE_REFUND;
      coinFloat(fish.x, fish.y, '+' + ESCAPE_REFUND);
      setBubble(pick(BUBBLE_ESCAPE), true);
    }
    persist();
    render();
  }

  function onDraw() {
    if (state.fish.length >= MAX_FISH) { showToast('池塘里已经有鱼在游啦'); return; }
    if (state.coins < DRAW_COST) { showToast('金币不够啦，小猫挂机也会自己摸鱼攒金币'); return; }
    state.coins -= DRAW_COST;
    state.stats.drawn += 1;
    setBubble(pick(BUBBLE_DRAW), true);
    spawnFish();
    persist();
    render();
  }

  /* ---------- persist / render ---------- */
  function persist() {
    storeSet({ coins: state.coins, stats: state.stats, petName: state.petMeta && state.petMeta.name || '' });
  }

  function render() {
    $('coin-balance').textContent = state.coins;
    $('stat-caught').textContent = state.stats.caught;
    $('stat-escaped').textContent = state.stats.escaped;
    $('stat-drawn').textContent = state.stats.drawn;
    $('stat-streak').textContent = state.stats.streak;
    var btn = $('btn-draw');
    btn.disabled = state.coins < DRAW_COST || state.fish.length >= MAX_FISH;
    $('pond-empty').classList.toggle('hidden', state.fish.length > 0);
    renderCat();
  }

  /* ---------- cat snapshot ---------- */
  function refreshCat() {
    if (!window.KuroSkill || !window.KuroSkill.pet || typeof window.KuroSkill.pet.captureSnapshot !== 'function') return;
    window.KuroSkill.pet.captureSnapshot({ pose: 'current', width: 480, height: 360 })
      .then(function (res) {
        if (res && res.dataUrl) {
          state.catUrl = res.dataUrl;
          renderCat();
        }
      })
      .catch(function () {});
  }

  function loadImage(dataUrl) {
    return new Promise(function (resolve, reject) {
      var im = new Image();
      im.onload = function () { resolve(im); };
      im.onerror = function () { reject(new Error('image load failed')); };
      im.src = dataUrl;
    });
  }

  /* ---------- export poster ---------- */
  function buildPoster() {
    var c = document.createElement('canvas');
    c.width = 1080;
    c.height = 1350;
    var g = c.getContext('2d');
    /* ocean bg */
    var grad = g.createLinearGradient(0, 0, 0, 1350);
    grad.addColorStop(0, '#d9eefb');
    grad.addColorStop(0.55, '#a9d6ee');
    grad.addColorStop(1, '#8fcbe6');
    g.fillStyle = grad;
    g.fillRect(0, 0, 1080, 1350);
    /* waves */
    g.strokeStyle = 'rgba(255,255,255,0.6)';
    g.lineWidth = 3;
    for (var row = 0; row < 5; row++) {
      g.beginPath();
      var y = 900 + row * 70;
      for (var x = 0; x <= 1080; x += 12) {
        var yy = y + Math.sin(x / 1080 * Math.PI * 2 + row) * 12;
        if (x === 0) g.moveTo(x, yy); else g.lineTo(x, yy);
      }
      g.stroke();
    }
    /* title */
    g.textAlign = 'center';
    g.fillStyle = '#16323f';
    g.font = 'bold 64px "PingFang SC","Microsoft YaHei",sans-serif';
    g.fillText('猫鱼池塘 · 战绩卡', 540, 130);
    g.font = '28px "PingFang SC","Microsoft YaHei",sans-serif';
    g.fillStyle = '#38566a';
    g.fillText('我家小猫的扑鱼日记', 540, 185);

    /* cat */
    var catPromise = state.catUrl ? loadImage(state.catUrl).catch(function () { return null; }) : Promise.resolve(null);
    return catPromise.then(function (catImg) {
      if (catImg) {
        var cw = 460, ch = 360;
        g.save();
        g.beginPath();
        g.arc(540, 430, 230, 0, Math.PI * 2);
        g.fillStyle = '#e6f3fc';
        g.fill();
        g.clip();
        var scale = Math.min(cw / catImg.width, ch / catImg.height);
        var dw = catImg.width * scale, dh = catImg.height * scale;
        g.drawImage(catImg, 540 - dw / 2, 430 - dh / 2, dw, dh);
        g.restore();
      } else {
        g.font = '160px sans-serif';
        g.fillText('🐱', 540, 480);
      }
      /* coin */
      g.fillStyle = '#fdf3dd';
      rr(g, 240, 700, 600, 120, 28);
      g.fill();
      g.fillStyle = '#8a5f1c';
      g.font = 'bold 56px "PingFang SC","Microsoft YaHei",sans-serif';
      g.fillText('🪙 ' + state.coins + ' 金币', 540, 778);

      /* stats */
      var rows = [
        ['抓到', state.stats.caught],
        ['游走', state.stats.escaped],
        ['已画', state.stats.drawn],
        ['连抓', state.stats.streak]
      ];
      g.textAlign = 'left';
      g.font = '34px "PingFang SC","Microsoft YaHei",sans-serif';
      rows.forEach(function (r, i) {
        var y = 900 + i * 78;
        g.fillStyle = '#ffffff';
        rr(g, 240, y - 44, 600, 64, 18);
        g.fill();
        g.fillStyle = '#16323f';
        g.fillText(r[0], 280, y);
        g.textAlign = 'right';
        g.fillText(String(r[1]), 800, y);
        g.textAlign = 'left';
      });

      g.textAlign = 'center';
      g.font = '26px "PingFang SC","Microsoft YaHei",sans-serif';
      g.fillStyle = '#38566a';
      g.fillText('纯本地 · 零联网 · 不读按键 · KuroCat 猫鱼池塘', 540, 1290);
      return c.toDataURL('image/png');
    });
  }

  function exportImage(mode) {
    buildPoster().then(function (dataUrl) {
      if (mode === 'copy') {
        if (window.KuroSkill && window.KuroSkill.image && typeof window.KuroSkill.image.copyPng === 'function') {
          window.KuroSkill.image.copyPng(dataUrl).then(function () { showToast('分享图已复制'); }).catch(function () { showToast('复制失败'); });
        } else { showToast('当前环境不支持复制'); }
      } else {
        if (window.KuroSkill && window.KuroSkill.image && typeof window.KuroSkill.image.savePng === 'function') {
          var stamp = new Date().toISOString().slice(0, 10);
          window.KuroSkill.image.savePng(dataUrl, 'kurocat-fish-pond-' + stamp + '.png')
            .then(function () { showToast('PNG 已保存'); })
            .catch(function () { showToast('保存失败'); });
        } else { showToast('当前环境不支持保存'); }
      }
    }).catch(function () { showToast('生成分享图失败'); });
  }

  /* ---------- idle passive gold: 小猫挂机自己摸鱼，避免金币归零卡死 ---------- */
  function startPassive() {
    setInterval(function () {
      if (state.coins >= PASSIVE_CAP) return;
      state.coins += 1;
      setBubble(pick(BUBBLE_PASSIVE), true);
      persist();
      render();
    }, PASSIVE_INTERVAL);
  }

  /* ---------- boot ---------- */
  function boot() {
    pond = $('pond');
    ctx = pond.getContext('2d');
    sizePond();
    window.addEventListener('resize', function () { sizePond(); });

    $('btn-draw').addEventListener('click', onDraw);
    $('btn-copy-img').addEventListener('click', function () { exportImage('copy'); });
    $('btn-save-img').addEventListener('click', function () { exportImage('save'); });

    startPassive();

    if (!window.KuroSkill) {
      state.demo = true;
      state.coins = 6;
      render();
      loop(0);
      return;
    }

    window.KuroSkill.ready().then(function (init) {
      if (init && init.petMeta) state.petMeta = init.petMeta;
      return storeGet();
    }).then(function (saved) {
      if (saved && typeof saved === 'object') {
        if (typeof saved.coins === 'number') state.coins = saved.coins;
        if (saved.stats) state.stats = Object.assign(state.stats, saved.stats);
      }
      render();
      refreshCat();
      if (window.KuroSkill.on) {
        window.KuroSkill.on('pet-changed', function () { refreshCat(); });
      }
    }).catch(function () { render(); });

    loop(0);
  }

  boot();
})();
