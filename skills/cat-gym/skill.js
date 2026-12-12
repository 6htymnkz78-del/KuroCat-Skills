/* Cat Gym (KCS-CAT-GYM)
 * KuroCat desktop skill — 100% local & offline.
 * All data stays in the sandboxed skill storage; nothing leaves this machine.
 */
(function () {
  'use strict';

  var api = window.KuroSkill || null;

  var EXERCISES = [
    { id: 'dumbbell', zh: '举哑铃', en: 'Dumbbell', jp: 'ダンベル', icon: '🏋️', reps: 8, ms: 620, anim: 'act-lift' },
    { id: 'rope', zh: '跳绳', en: 'Jump Rope', jp: '縄跳び', icon: '🪢', reps: 16, ms: 300, anim: 'act-rope' },
    { id: 'treadmill', zh: '跑步机', en: 'Treadmill', jp: 'トレッドミル', icon: '🏃', reps: 12, ms: 420, anim: 'act-run' },
    { id: 'yoga', zh: '瑜伽拉伸', en: 'Cat Yoga', jp: 'ねこヨガ', icon: '🧘', reps: 6, ms: 780, anim: 'act-yoga' },
    { id: 'pounce', zh: '扑毛球', en: 'Pounce', jp: '毛糸キャッチ', icon: '🧶', reps: 10, ms: 420, anim: 'act-pounce' },
    { id: 'climb', zh: '爬猫架', en: 'Cat Tower', jp: 'キャットタワー', icon: '🧗', reps: 8, ms: 600, anim: 'act-climb' }
  ];

  var COPY = {
    zh: {
      title: '猫猫健身房',
      sub: '今天也一起流点汗吧',
      subNamed: '和 {name} 一起练',
      streak: '天连练',
      sets: '组',
      idle: '休息中 · 等你点名',
      working: '{name} · 训练中',
      tired: '练完了 · 呼噜呼噜',
      count: '今日 {n} 组',
      total: '今日 {n} 次',
      report: '生成训练战报',
      autoOn: '自主加练 开',
      autoOff: '自主加练 关',
      privacy: '🔒 纯本地运行 · 零网络 · 不记录按键',
      gap: '自主加练间隔',
      remind: '练完让猫提醒我一声',
      exportMode: '战报导出方式',
      saveMode: '保存 PNG',
      copyMode: '复制图片',
      tip: '只用到：猫咪截图、名称、本地存储、图片导出、轻提醒。数据不出本机。',
      done: '完成 {name} ×{reps} 次！',
      selfStart: '它自己跑去{name}了',
      tiredToast: '猫猫已累瘫，今日共 {n} 次',
      saved: '战报已保存到图片',
      copied: '战报已复制到剪贴板',
      exportFail: '导出失败，请稍后再试',
      minute: '分钟',
      reportTitle: '猫猫健身房',
      reportSub: '{date} · {name}的今日训练',
      statSets: '今日组数',
      statReps: '总次数',
      statStreak: '连续打卡',
      day: '天',
      quote: [
        '键盘敲得再响，也不如猫跳得高。',
        '今天的它，是练过的那一只。',
        '肌肉是假的，可爱是真的。',
        '练完这组，就该去吃小鱼干了。',
        '它在练，你在看，这也算陪伴。'
      ],
      cardSet: '组'
    },
    en: {
      title: 'Cat Gym',
      sub: 'A little sweat together, every day',
      subNamed: 'Training with {name}',
      streak: 'day streak',
      sets: 'sets',
      idle: 'Resting · pick a workout',
      working: '{name} · training',
      tired: 'Workout done · purring',
      count: '{n} sets today',
      total: '{n} reps today',
      report: 'Workout report',
      autoOn: 'Self-training on',
      autoOff: 'Self-training off',
      privacy: '🔒 Local only · no network · no keystrokes',
      gap: 'Self-training gap',
      remind: 'Let the cat ping me after a set',
      exportMode: 'Report output',
      saveMode: 'Save PNG',
      copyMode: 'Copy image',
      tip: 'Uses only: cat snapshot, name, local storage, image export, light reminder. Nothing leaves this device.',
      done: '{name} ×{reps} done!',
      selfStart: 'Off to {name} on its own',
      tiredToast: 'Cat is worn out — {n} reps today',
      saved: 'Report saved to your pictures',
      copied: 'Report copied to clipboard',
      exportFail: 'Export failed, try again',
      minute: 'min',
      reportTitle: 'Cat Gym',
      reportSub: '{date} · {name} today',
      statSets: 'Sets',
      statReps: 'Reps',
      statStreak: 'Streak',
      day: 'd',
      quote: [
        'Your keyboard is loud, but the cat jumps higher.',
        'Today it is the cat that worked out.',
        'The muscles are fake. The cuteness is real.',
        'One more set, then snacks.',
        'It trains, you watch — that still counts.'
      ],
      cardSet: 'sets'
    }
  };

  var TIRED_REPS = 60;

  var state = {
    lang: 'zh',
    catMeta: null,
    catImage: '',
    today: '',
    date: '',
    sets: {},
    totalReps: 0,
    streak: 0,
    lastDate: '',
    tiredDate: '',
    prefs: { auto: true, gap: 5, remind: false, exportMode: 'save' },
    busy: false,
    session: null,
    timer: 0,
    lastActionAt: 0,
    lastExId: '',
    demo: false,
    exporting: false
  };

  function $(id) {
    return document.getElementById(id);
  }

  function t(key, vars) {
    var pack = COPY[state.lang] || COPY.zh;
    var raw = pack[key];
    if (raw === undefined) raw = COPY.zh[key];
    if (typeof raw !== 'string') return raw;
    if (!vars) return raw;
    return raw.replace(/\{(\w+)\}/g, function (m, k) {
      return vars[k] === undefined ? m : String(vars[k]);
    });
  }

  function pad2(n) {
    return (n < 10 ? '0' : '') + n;
  }

  function isoOf(d) {
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  function todayIso() {
    return isoOf(new Date());
  }

  function yesterdayIso() {
    var d = new Date();
    d.setDate(d.getDate() - 1);
    return isoOf(d);
  }

  function byId(id) {
    for (var i = 0; i < EXERCISES.length; i++) {
      if (EXERCISES[i].id === id) return EXERCISES[i];
    }
    return null;
  }

  function exName(ex) {
    if (state.lang === 'ja') return ex.jp || ex.zh;
    if (state.lang === 'en') return ex.en;
    return ex.zh;
  }

  function toast(text, ms) {
    var el = $('toast');
    if (!el) return;
    el.textContent = text;
    el.classList.remove('hidden');
    clearTimeout(toast.timer);
    toast.timer = setTimeout(function () {
      el.classList.add('hidden');
    }, ms || 2200);
  }

  /* ---------------- persistence ---------------- */

  function rollDate() {
    var today = todayIso();
    if (state.date === today) return false;
    state.date = today;
    state.sets = {};
    state.totalReps = 0;
    state.tiredDate = '';
    return true;
  }

  function loadState() {
    if (!api || !api.storage) {
      state.demo = true;
      state.date = todayIso();
      return Promise.resolve();
    }
    return api.storage
      .get('gym')
      .then(function (saved) {
        if (saved && typeof saved === 'object') {
          state.date = typeof saved.date === 'string' ? saved.date : '';
          state.sets = saved.sets && typeof saved.sets === 'object' ? saved.sets : {};
          state.totalReps = typeof saved.reps === 'number' ? saved.reps : 0;
          state.streak = typeof saved.streak === 'number' ? saved.streak : 0;
          state.lastDate = typeof saved.lastDate === 'string' ? saved.lastDate : '';
          state.tiredDate = typeof saved.tiredDate === 'string' ? saved.tiredDate : '';
          if (saved.prefs && typeof saved.prefs === 'object') {
            state.prefs.auto = saved.prefs.auto !== false;
            state.prefs.gap = [3, 5, 10].indexOf(saved.prefs.gap) >= 0 ? saved.prefs.gap : 5;
            state.prefs.remind = saved.prefs.remind === true;
            state.prefs.exportMode = saved.prefs.exportMode === 'copy' ? 'copy' : 'save';
          }
        }
        rollDate();
      })
      .catch(function () {
        state.demo = true;
        state.date = todayIso();
      });
  }

  function saveState() {
    if (!api || !api.storage) return;
    var payload = {
      v: 1,
      date: state.date,
      sets: state.sets,
      reps: state.totalReps,
      streak: state.streak,
      lastDate: state.lastDate,
      tiredDate: state.tiredDate,
      prefs: state.prefs
    };
    var body = JSON.stringify(payload);
    if (body.length > 60000) return;
    api.storage.set('gym', payload).catch(function () {});
  }

  /* ---------------- rendering ---------------- */

  function buildCards() {
    var grid = $('grid');
    if (!grid) return;
    grid.innerHTML = '';
    EXERCISES.forEach(function (ex) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ex-card';
      btn.setAttribute('data-id', ex.id);

      var icon = document.createElement('span');
      icon.className = 'ex-icon';
      icon.setAttribute('aria-hidden', 'true');
      icon.textContent = ex.icon;

      var name = document.createElement('span');
      name.className = 'ex-name';
      name.textContent = exName(ex);

      var count = document.createElement('span');
      count.className = 'ex-count';
      count.setAttribute('data-count', ex.id);
      count.textContent = t('count', { n: state.sets[ex.id] || 0 });

      btn.appendChild(icon);
      btn.appendChild(name);
      btn.appendChild(count);
      btn.addEventListener('click', function () {
        state.lastActionAt = Date.now();
        if (state.busy) return;
        startSession(ex.id, false);
      });
      grid.appendChild(btn);
    });
  }

  function refreshCards() {
    EXERCISES.forEach(function (ex) {
      var card = document.querySelector('.ex-card[data-id="' + ex.id + '"]');
      if (!card) return;
      var count = card.querySelector('[data-count]');
      if (count) count.textContent = t('count', { n: state.sets[ex.id] || 0 });
      var flag = card.querySelector('.ex-flag');
      if (flag) flag.parentNode.removeChild(flag);
    });
  }

  function renderText() {
    document.documentElement.lang = state.lang === 'en' ? 'en' : 'zh-CN';
    var name = state.catMeta && state.catMeta.catName ? String(state.catMeta.catName) : '';
    $('gym-title').textContent = t('title');
    $('gym-sub').textContent = name ? t('subNamed', { name: name }) : t('sub');
    $('lbl-streak').textContent = t('streak');
    $('lbl-sets').textContent = t('sets');
    $('lbl-report').textContent = t('report');
    $('lbl-auto').textContent = state.prefs.auto ? t('autoOn') : t('autoOff');
    $('privacy-note').textContent = t('privacy');
    $('lbl-gap').textContent = t('gap');
    $('lbl-remind').textContent = t('remind');
    $('sheet-tip').textContent = t('tip');
    $('chk-remind').checked = state.prefs.remind;
    $('btn-auto').setAttribute('aria-pressed', state.prefs.auto ? 'true' : 'false');

    var chips = document.querySelectorAll('#gap-chips .chip');
    for (var i = 0; i < chips.length; i++) {
      var g = Number(chips[i].getAttribute('data-gap'));
      chips[i].textContent = g + ' ' + t('minute');
      chips[i].classList.toggle('active', g === state.prefs.gap);
    }
    var modes = document.querySelectorAll('#mode-chips .chip');
    for (var j = 0; j < modes.length; j++) {
      modes[j].classList.toggle('active', modes[j].getAttribute('data-mode') === state.prefs.exportMode);
    }
  }

  function renderStats() {
    var totalSets = 0;
    EXERCISES.forEach(function (ex) {
      totalSets += state.sets[ex.id] || 0;
    });
    $('stat-streak').textContent = state.streak;
    $('stat-sets').textContent = totalSets;
  }

  function setHudIdle() {
    $('hud-now').textContent = state.totalReps >= TIRED_REPS ? t('tired') : t('idle');
    $('hud-count').textContent = state.totalReps ? t('total', { n: state.totalReps }) : '';
    $('bar-fill').style.width = '0%';
  }

  function renderAll() {
    renderText();
    refreshCards();
    renderStats();
    if (!state.busy) setHudIdle();
  }

  /* ---------------- animation ---------------- */

  function setAnim(cls) {
    var actor = $('actor');
    if (!actor) return;
    var names = ['rest', 'act-lift', 'act-rope', 'act-run', 'act-yoga', 'act-pounce', 'act-climb', 'act-cheer', 'act-tired'];
    names.forEach(function (n) {
      actor.classList.remove(n);
    });
    if (cls) actor.classList.add(cls);
  }

  function dropsOn() {
    $('drop-a').classList.remove('hidden');
    $('drop-b').classList.remove('hidden');
    $('drop-a').classList.add('on');
    $('drop-b').classList.add('on');
  }

  function dropsOff() {
    $('drop-a').classList.remove('on');
    $('drop-b').classList.remove('on');
    setTimeout(function () {
      $('drop-a').classList.add('hidden');
      $('drop-b').classList.add('hidden');
    }, 400);
  }

  function spark() {
    var el = $('spark');
    el.classList.remove('on');
    void el.offsetWidth;
    el.classList.add('on');
    setTimeout(function () {
      el.classList.remove('on');
    }, 700);
  }

  function setGear(id) {
    var all = document.querySelectorAll('.gear');
    for (var i = 0; i < all.length; i++) {
      var match = !!id && all[i].getAttribute('data-gear') === id;
      all[i].classList.toggle('on', match);
    }
    if (id) {
      document.body.setAttribute('data-act', id);
      setProp(byId(id));
    } else {
      document.body.removeAttribute('data-act');
      setProp(null);
    }
  }

  function setProp(ex) {
    var el = $('neon');
    if (!el) return;
    el.textContent = ex ? ex.en.toUpperCase() + ' TIME' : 'KURO GYM';
  }

  /* ---------------- training ---------------- */

  function startSession(id, auto) {
    if (state.busy) return;
    var ex = byId(id);
    if (!ex) return;
    rollDate();
    state.busy = true;
    state.lastActionAt = Date.now();
    state.lastExId = ex.id;
    state.session = { ex: ex, rep: 0, reps: ex.reps, auto: !!auto };

    setAnim(ex.anim);
    setGear(ex.id);
    dropsOn();
    $('hud-now').textContent = t('working', { name: exName(ex) });
    $('hud-count').textContent = '0 / ' + ex.reps;

    var card = document.querySelector('.ex-card[data-id="' + ex.id + '"]');
    var all = document.querySelectorAll('.ex-card');
    for (var i = 0; i < all.length; i++) all[i].classList.remove('active');
    if (card) {
      card.classList.add('active');
      var flag = document.createElement('span');
      flag.className = 'ex-flag';
      flag.textContent = '0/' + ex.reps;
      card.appendChild(flag);
    }

    state.timer = setTimeout(step, ex.ms);
  }

  function step() {
    var s = state.session;
    if (!s) return;
    s.rep += 1;
    var ratio = s.rep / s.reps;
    $('bar-fill').style.width = Math.round(ratio * 100) + '%';
    $('hud-count').textContent = s.rep + ' / ' + s.reps;
    $('hud-now').textContent = t('working', { name: exName(s.ex) });
    var flag = document.querySelector('.ex-card[data-id="' + s.ex.id + '"] .ex-flag');
    if (flag) flag.textContent = s.rep + '/' + s.reps;

    if (s.rep >= s.reps) {
      state.timer = setTimeout(finishSession, 260);
    } else {
      state.timer = setTimeout(step, s.ex.ms);
    }
  }

  function finishSession() {
    var s = state.session;
    if (!s) return;
    clearTimeout(state.timer);
    var ex = s.ex;
    state.session = null;
    state.busy = false;

    state.sets[ex.id] = (state.sets[ex.id] || 0) + 1;
    state.totalReps += ex.reps;

    var today = todayIso();
    if (state.lastDate !== today) {
      state.streak = state.lastDate === yesterdayIso() ? state.streak + 1 : 1;
      state.lastDate = today;
    }
    saveState();

    setAnim('act-cheer');
    spark();
    dropsOff();
    renderAll();
    $('bar-fill').style.width = '100%';
    $('hud-now').textContent = t('done', { name: exName(ex), reps: ex.reps });
    toast(t('done', { name: exName(ex), reps: ex.reps }));

    if (state.prefs.remind && api && api.pet && typeof api.pet.remind === 'function') {
      api.pet.remind(t('done', { name: exName(ex), reps: ex.reps })).catch(function () {});
    }

    if (state.totalReps >= TIRED_REPS && state.tiredDate !== today) {
      state.tiredDate = today;
      saveState();
      capturePose('exhausted').then(function () {
        toast(t('tiredToast', { n: state.totalReps }), 2600);
      });
    }

    setTimeout(function () {
      if (state.busy) return;
      setAnim(state.tiredDate === todayIso() ? 'act-tired' : 'rest');
      setGear('');
      var bar = $('bar-fill');
      if (bar) bar.style.width = '0%';
      setHudIdle();
    }, 1500);
  }

  /* ---------------- pet snapshot ---------------- */

  function capturePose(pose) {
    if (!api || !api.pet || typeof api.pet.captureSnapshot !== 'function') {
      return Promise.resolve();
    }
    var opts = { pose: pose || 'current', width: 720, height: 720 };
    return api.pet
      .captureSnapshot(opts)
      .then(function (res) {
        if (res && res.dataUrl) applyCatImage(res.dataUrl);
      })
      .catch(function () {});
  }

  function applyCatImage(dataUrl) {
    state.catImage = dataUrl;
    var img = $('cat-img');
    var fb = $('cat-fallback');
    if (!img) return;
    img.onload = function () {
      img.classList.remove('hidden');
      if (fb) fb.classList.add('hidden');
    };
    img.onerror = function () {
      img.classList.add('hidden');
      if (fb) fb.classList.remove('hidden');
    };
    img.src = dataUrl;
  }

  /* ---------------- self-training ---------------- */

  function leastTrained() {
    var lowest = Infinity;
    EXERCISES.forEach(function (ex) {
      var n = state.sets[ex.id] || 0;
      if (n < lowest) lowest = n;
    });
    var pool = EXERCISES.filter(function (ex) {
      return (state.sets[ex.id] || 0) === lowest && ex.id !== state.lastExId;
    });
    if (!pool.length) {
      pool = EXERCISES.filter(function (ex) {
        return (state.sets[ex.id] || 0) === lowest;
      });
    }
    if (!pool.length) pool = EXERCISES;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function autoTick() {
    if (!state.prefs.auto || state.busy || state.exporting) return;
    if (document.hidden) return;
    if (!state.lastActionAt) {
      state.lastActionAt = Date.now();
      return;
    }
    if (Date.now() - state.lastActionAt < state.prefs.gap * 60000) return;
    var ex = leastTrained();
    state.lastActionAt = Date.now();
    setProp(ex);
    toast(t('selfStart', { name: exName(ex) }), 1800);
    setTimeout(function () {
      if (state.prefs.auto && !state.busy) startSession(ex.id, true);
    }, 800);
  }

  /* ---------------- report image ---------------- */

  function rr(ctx, x, y, w, h, r) {
    var radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + w - radius, y);
    ctx.arcTo(x + w, y, x + w, y + radius, radius);
    ctx.lineTo(x + w, y + h - radius);
    ctx.arcTo(x + w, y + h, x + w - radius, y + h, radius);
    ctx.lineTo(x + radius, y + h);
    ctx.arcTo(x, y + h, x, y + h - radius, radius);
    ctx.lineTo(x, y + radius);
    ctx.arcTo(x, y, x + radius, y, radius);
    ctx.closePath();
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

  function fontOf(size, weight) {
    return (weight || 600) + ' ' + size + 'px -apple-system, "PingFang SC", "Microsoft YaHei", "Segoe UI", sans-serif';
  }

  function drawReport() {
    var W = 1080;
    var H = 1440;
    var canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    var ctx = canvas.getContext('2d');
    var name = state.catMeta && state.catMeta.catName ? String(state.catMeta.catName) : (state.lang === 'en' ? 'KuroCat' : '猫猫');

    var bg = ctx.createLinearGradient(0, 0, W * 0.4, H);
    bg.addColorStop(0, '#FFF9F3');
    bg.addColorStop(0.55, '#FFF1F3');
    bg.addColorStop(1, '#FFE6EC');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = 'rgba(255, 194, 75, 0.18)';
    ctx.beginPath();
    ctx.arc(930, 118, 128, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 143, 163, 0.16)';
    ctx.beginPath();
    ctx.arc(96, 1322, 168, 0, Math.PI * 2);
    ctx.fill();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#4A3A33';
    ctx.font = fontOf(66, 800);
    ctx.fillText(t('reportTitle'), 84, 156);

    ctx.fillStyle = '#8D7C72';
    ctx.font = fontOf(26, 500);
    ctx.fillText(t('reportSub', { date: state.date || todayIso(), name: name }), 86, 204);

    ctx.fillStyle = 'rgba(249, 112, 140, 0.14)';
    rr(ctx, 780, 96, 216, 52, 26);
    ctx.fill();
    ctx.fillStyle = '#F9708C';
    ctx.font = fontOf(20, 700);
    ctx.textAlign = 'center';
    ctx.fillText('KCS-CAT-GYM', 888, 129);

    // cat panel
    ctx.save();
    ctx.shadowColor = 'rgba(122, 92, 76, 0.16)';
    ctx.shadowBlur = 36;
    ctx.shadowOffsetY = 14;
    ctx.fillStyle = '#FFFFFF';
    rr(ctx, 84, 252, 912, 560, 46);
    ctx.fill();
    ctx.restore();

    ctx.save();
    rr(ctx, 84, 252, 912, 560, 46);
    ctx.clip();
    var floor = ctx.createLinearGradient(0, 660, 0, 812);
    floor.addColorStop(0, '#F9E6D2');
    floor.addColorStop(1, '#EDD0B6');
    ctx.fillStyle = floor;
    ctx.fillRect(84, 660, 912, 152);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.fillRect(84, 660, 912, 4);
    ctx.restore();

    var statsSets = 0;
    EXERCISES.forEach(function (ex) {
      statsSets += state.sets[ex.id] || 0;
    });

    return loadImage(state.catImage).then(function (img) {
      // warm spotlight behind the cat
      var spot = ctx.createRadialGradient(540, 540, 40, 540, 540, 440);
      spot.addColorStop(0, 'rgba(255, 238, 219, 0.95)');
      spot.addColorStop(1, 'rgba(255, 238, 219, 0)');
      ctx.fillStyle = spot;
      ctx.beginPath();
      ctx.ellipse(540, 560, 440, 320, 0, 0, Math.PI * 2);
      ctx.fill();

      // platform disc
      ctx.fillStyle = 'rgba(255, 221, 190, 0.75)';
      ctx.beginPath();
      ctx.ellipse(540, 772, 232, 32, 0, 0, Math.PI * 2);
      ctx.fill();

      if (img) {
        var boxW = 660;
        var boxH = 430;
        var scale = Math.min(boxW / img.width, boxH / img.height, 1);
        var dw = img.width * scale;
        var dh = img.height * scale;
        ctx.fillStyle = 'rgba(120, 92, 76, 0.12)';
        ctx.beginPath();
        ctx.ellipse(540, 772, 132, 17, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.drawImage(img, 540 - dw / 2, 770 - dh, dw, dh);
      } else {
        ctx.fillStyle = '#3B302C';
        ctx.beginPath();
        ctx.arc(540, 520, 150, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFF6EC';
        ctx.font = fontOf(150, 600);
        ctx.textAlign = 'center';
        ctx.fillText('🐾', 540, 578);
      }

      // stat boxes
      var boxes = [
        { label: t('statSets'), value: String(statsSets) },
        { label: t('statReps'), value: String(state.totalReps) },
        { label: t('statStreak'), value: state.streak + ' ' + t('day') }
      ];
      boxes.forEach(function (b, i) {
        var x = 84 + i * 312;
        ctx.fillStyle = '#FFFFFF';
        rr(ctx, x, 848, 288, 128, 30);
        ctx.fill();
        ctx.strokeStyle = '#F3E4DA';
        ctx.lineWidth = 3;
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.fillStyle = '#F9708C';
        ctx.font = fontOf(46, 800);
        ctx.fillText(b.value, x + 144, 918);
        ctx.fillStyle = '#9A8A80';
        ctx.font = fontOf(21, 600);
        ctx.fillText(b.label, x + 144, 952);
      });

      // exercise rows
      EXERCISES.forEach(function (ex, i) {
        var col = i % 2;
        var row = Math.floor(i / 2);
        var x = 92 + col * 452;
        var y = 1032 + row * 82;
        ctx.fillStyle = '#FFFFFF';
        rr(ctx, x, y, 424, 66, 22);
        ctx.fill();

        ctx.textAlign = 'left';
        ctx.fillStyle = '#4A3A33';
        ctx.font = fontOf(30, 600);
        ctx.fillText(ex.icon, x + 16, y + 45);

        ctx.font = fontOf(24, 600);
        ctx.fillStyle = '#5B4B44';
        ctx.fillText(exName(ex), x + 62, y + 43);

        ctx.textAlign = 'right';
        ctx.fillStyle = '#F9708C';
        ctx.font = fontOf(24, 700);
        ctx.fillText((state.sets[ex.id] || 0) + ' ' + t('cardSet'), x + 404, y + 43);
      });

      var quotes = t('quote');
      var qi = quotes.length ? state.totalReps % quotes.length : 0;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#8D7C72';
      ctx.font = fontOf(25, 500);
      ctx.fillText(quotes[qi] || '', 540, 1362);

      ctx.fillStyle = '#B7A49A';
      ctx.font = fontOf(19, 500);
      ctx.fillText('KuroCat · ' + t('title') + ' · MIT', 540, 1400);

      return canvas.toDataURL('image/png');
    });
  }

  function exportReport() {
    if (state.exporting) return;
    state.exporting = true;
    toast(t('report') + '…', 1200);
    drawReport()
      .then(function (dataUrl) {
        if (!api || !api.image) throw new Error('no-image-api');
        if (state.prefs.exportMode === 'copy' && typeof api.image.copyPng === 'function') {
          return api.image.copyPng(dataUrl).then(function () {
            toast(t('copied'), 2400);
          });
        }
        return api.image.savePng(dataUrl, 'kurocat-gym-' + (state.date || todayIso()) + '.png').then(function () {
          toast(t('saved'), 2400);
        });
      })
      .catch(function () {
        toast(t('exportFail'), 2200);
      })
      .then(function () {
        state.exporting = false;
      });
  }

  /* ---------------- settings ---------------- */

  function toggleSheet(force) {
    var sheet = $('sheet');
    var open = typeof force === 'boolean' ? force : sheet.classList.contains('hidden');
    sheet.classList.toggle('hidden', !open);
    $('btn-settings').setAttribute('aria-expanded', open ? 'true' : 'false');
  }

  function bind() {
    $('btn-settings').addEventListener('click', function () {
      state.lastActionAt = Date.now();
      toggleSheet();
    });

    $('btn-auto').addEventListener('click', function () {
      state.prefs.auto = !state.prefs.auto;
      state.lastActionAt = Date.now();
      if (state.prefs.auto) state.lastActionAt = Date.now() - state.prefs.gap * 60000;
      saveState();
      renderText();
      toast(t(state.prefs.auto ? 'autoOn' : 'autoOff'), 1400);
    });

    $('btn-report').addEventListener('click', function () {
      state.lastActionAt = Date.now();
      exportReport();
    });

    var chips = document.querySelectorAll('#gap-chips .chip');
    for (var i = 0; i < chips.length; i++) {
      chips[i].addEventListener('click', function (ev) {
        var g = Number(ev.currentTarget.getAttribute('data-gap'));
        if (!g) return;
        state.prefs.gap = g;
        saveState();
        renderText();
      });
    }

    var modes = document.querySelectorAll('#mode-chips .chip');
    for (var j = 0; j < modes.length; j++) {
      modes[j].addEventListener('click', function (ev) {
        var m = ev.currentTarget.getAttribute('data-mode');
        state.prefs.exportMode = m === 'copy' ? 'copy' : 'save';
        saveState();
        renderText();
      });
    }

    $('chk-remind').addEventListener('change', function (ev) {
      state.prefs.remind = !!ev.currentTarget.checked;
      saveState();
    });

    document.addEventListener('click', function (ev) {
      var sheet = $('sheet');
      if (sheet.classList.contains('hidden')) return;
      var target = ev.target;
      if (sheet.contains(target)) return;
      if ($('btn-settings').contains(target)) return;
      toggleSheet(false);
    });
  }

  /* ---------------- boot ---------------- */

  function boot() {
    state.today = todayIso();
    state.date = state.today;
    buildCards();
    bind();
    setAnim('rest');
    setGear('');
    renderAll();

    if (!api) {
      state.demo = true;
      renderAll();
      return;
    }

    api
      .ready()
      .then(function (init) {
        var loc = init && init.locale ? String(init.locale).toLowerCase() : 'zh-cn';
        state.lang = loc.indexOf('en') === 0 ? 'en' : loc.indexOf('ja') === 0 ? 'ja' : 'zh';
        if (init && init.petMeta) state.catMeta = init.petMeta;
        return loadState();
      })
      .then(function () {
        renderAll();
        return capturePose('current');
      })
      .then(function () {
        if (api.pet && typeof api.pet.getMeta === 'function') {
          return api.pet.getMeta().then(function (meta) {
            if (meta && typeof meta === 'object') {
              state.catMeta = meta;
              renderText();
            }
          });
        }
      })
      .catch(function () {
        renderAll();
      });

    if (typeof api.on === 'function') {
      api.on('pet-changed', function () {
        capturePose(state.tiredDate === todayIso() ? 'exhausted' : 'current');
      });
      api.on('activity-tick', function () {
        if (rollDate()) {
          saveState();
          renderAll();
        }
      });
    }

    window.setInterval(autoTick, 15000);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();