(function () {
  const RING_R = 96;
  const RING_C = 2 * Math.PI * RING_R;
  const BREAK_MIN = 5;

  const state = {
    duration: 25,
    remain: 25 * 60,
    mode: 'idle',
    rounds: 0,
    minutes: 0,
    streak: 0,
    today: '',
    lastDate: '',
    timer: null,
    tickAt: 0,
    lang: 'zh',
    ready: false,
    catSnap: null,
    catMeta: null,
    bridgeBubble: true,
    bridgeDock: true,
  };

  const TEXT = {
    zh: {
      title: '猫咪番茄钟',
      sub: '专注一轮，它就陪你一轮',
      start: '开始专注',
      pause: '暂停',
      resume: '继续',
      reset: '重置',
      idle: '待开始',
      focus: '专注中',
      paused: '已暂停',
      rest: '休息中',
      restIdle: '休息',
      rounds: '今日完成轮',
      minutes: '今日专注分钟',
      streak: '连续专注天',
      done: '这一轮结束啦，歇 5 分钟',
      restDone: '休息结束，回来继续吧',
      saved: '战绩图已保存',
      copied: '已复制到剪贴板',
      fail: '保存失败，请重试',
      note: '100% 本地离线 · 不联网 · 不记录你打了什么字',
      cardTitle: '番茄专注战绩',
      cardWho: '和这只猫一起',
    },
    en: {
      title: 'Cat Pomodoro',
      sub: 'One round of focus, one round of company',
      start: 'Start focus',
      pause: 'Pause',
      resume: 'Resume',
      reset: 'Reset',
      idle: 'Ready',
      focus: 'Focusing',
      paused: 'Paused',
      rest: 'On break',
      restIdle: 'Break',
      rounds: 'Rounds today',
      minutes: 'Focus minutes',
      streak: 'Streak days',
      done: 'Round complete, take a 5-minute break',
      restDone: 'Break over, ready for another round',
      saved: 'Card saved',
      copied: 'Copied to clipboard',
      fail: 'Save failed, try again',
      note: '100% local and offline · no network · never records what you type',
      cardTitle: 'Pomodoro Report',
      cardWho: 'Together with this cat',
    },
  };

  function d() {
    return TEXT[state.lang] || TEXT.zh;
  }

  function $(id) {
    return document.getElementById(id);
  }

  function todayIso() {
    const now = new Date();
    const p = (n) => (n < 10 ? '0' + n : '' + n);
    return now.getFullYear() + '-' + p(now.getMonth() + 1) + '-' + p(now.getDate());
  }

  function fmt(sec) {
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return (m < 10 ? '0' + m : '' + m) + ':' + (r < 10 ? '0' + r : '' + r);
  }

  function showToast(msg) {
    const el = $('toast');
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    if (state.toastTimer) clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(function () {
      el.hidden = true;
    }, 2600);
  }

  function applyLocale() {
    const t = d();
    const titleEl = $('title');
    const subEl = $('sub');
    const noteEl = document.querySelector('.note');
    if (titleEl) titleEl.textContent = state.catMeta && state.catMeta.catName ? state.catMeta.catName + (state.lang === 'zh' ? ' 的番茄钟' : "'s Pomodoro") : t.title;
    if (subEl) subEl.textContent = t.sub;
    if (noteEl) noteEl.textContent = t.note;
    renderLabels();
  }

  function renderLabels() {
    const t = d();
    const btnStart = $('btn-start');
    if (btnStart) {
      if (state.mode === 'focus') btnStart.textContent = t.pause;
      else if (state.mode === 'paused') btnStart.textContent = t.resume;
      else btnStart.textContent = t.start;
    }
    const btnReset = $('btn-reset');
    if (btnReset) btnReset.textContent = t.reset;
    const btnPng = $('btn-png');
    if (btnPng) btnPng.textContent = state.lang === 'zh' ? '保存战绩图' : 'Save card';
    const btnCopy = $('btn-copy');
    if (btnCopy) btnCopy.textContent = state.lang === 'zh' ? '复制到剪贴板' : 'Copy image';
    const roundsLabel = document.querySelectorAll('.stat span');
    if (roundsLabel.length >= 3) {
      roundsLabel[0].textContent = t.rounds;
      roundsLabel[1].textContent = t.minutes;
      roundsLabel[2].textContent = t.streak;
    }
  }

  function phaseText() {
    const t = d();
    if (state.mode === 'focus') return t.focus;
    if (state.mode === 'paused') return t.paused;
    if (state.mode === 'break') return t.rest;
    return t.idle;
  }

  function render() {
    const timeEl = $('time');
    const phaseEl = $('phase');
    if (timeEl) timeEl.textContent = fmt(state.remain);
    if (phaseEl) phaseEl.textContent = phaseText();

    const total = state.mode === 'break' ? BREAK_MIN * 60 : state.duration * 60;
    const ratio = Math.max(0, Math.min(1, state.remain / total));
    const fill = $('ring-fill');
    if (fill) {
      fill.style.strokeDasharray = RING_C.toFixed(2);
      fill.style.strokeDashoffset = (RING_C * (1 - ratio)).toFixed(2);
    }

    document.body.classList.toggle('is-break', state.mode === 'break');

    const roundsEl = $('rounds');
    if (roundsEl) roundsEl.textContent = '' + state.rounds;
    const minutesEl = $('minutes');
    if (minutesEl) minutesEl.textContent = '' + Math.round(state.minutes);
    const streakEl = $('streak');
    if (streakEl) streakEl.textContent = '' + state.streak;

    const chips = document.querySelectorAll('.chip');
    for (let i = 0; i < chips.length; i++) {
      const m = parseInt(chips[i].getAttribute('data-min'), 10);
      chips[i].className = 'chip' + (m === state.duration ? ' is-on' : '');
    }

    renderLabels();
  }

  function persist() {
    if (!window.KuroSkill || !window.KuroSkill.storage) return;
    const payload = {
      today: state.today,
      lastDate: state.lastDate,
      rounds: state.rounds,
      minutes: state.minutes,
      streak: state.streak,
      duration: state.duration,
    };
    window.KuroSkill.storage.set('pomodoro', payload).then(function () {}).catch(function () {});
  }

  function rollDate() {
    const today = todayIso();
    if (today === state.today) return false;
    if (state.today) {
      const prev = new Date(state.today + 'T00:00:00');
      const cur = new Date(today + 'T00:00:00');
      const diff = Math.round((cur - prev) / 86400000);
      if (diff === 1 && state.rounds > 0) {
        state.streak = Math.max(1, state.streak) + 1;
      } else if (diff > 1 || state.rounds === 0) {
        state.streak = 0;
      }
      state.lastDate = state.today;
    }
    state.today = today;
    state.rounds = 0;
    state.minutes = 0;
    return true;
  }

  // ---- v5.2.4+ 桌面桥接：猫头顶气泡 / 猫旁小条。老客户端没有这两个对象时全部静默跳过 ----
  var bridge = {
    bubble: null,
    dock: null,
    lastDockAt: 0,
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
      var ttl = Math.round(Number(opt.ttlMs) || 10000);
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

  function updateDock(force) {
    var now = Date.now();
    if (!force && now - bridge.lastDockAt < 1000) return;
    if (state.mode === 'idle') {
      bridge.clear();
      return;
    }
    bridge.lastDockAt = now;
    var t = d();
    var label = state.mode === 'break' ? t.restIdle : state.mode === 'paused' ? t.paused : t.focus;
    bridge.slot({
      value: fmt(state.remain),
      unit: state.lang === 'zh' ? '剩' : 'left',
      badge: label,
      accent: state.mode === 'break' ? 'lime' : 'violet',
      tooltip: state.lang === 'zh' ? '点击回到番茄钟' : 'Click to reopen the timer',
    });
  }

  function stopTimer() {
    if (state.timer) {
      clearInterval(state.timer);
      state.timer = null;
    }
  }

  function startTimer() {
    stopTimer();
    state.tickAt = Date.now();
    state.timer = setInterval(tick, 1000);
  }

  function tick() {
    const now = Date.now();
    const diff = Math.floor((now - state.tickAt) / 1000);
    if (diff <= 0) return;
    state.tickAt += diff * 1000;
    state.remain = Math.max(0, state.remain - diff);
    if (state.remain <= 0) {
      finishSegment();
      return;
    }
    render();
    updateDock(false);
  }

  function finishSegment() {
    stopTimer();
    const t = d();
    const zh = state.lang === 'zh';
    if (state.mode === 'focus') {
      state.rounds += 1;
      state.minutes += state.duration;
      state.mode = 'break';
      state.remain = BREAK_MIN * 60;
      persist();
      render();
      notify(t.done, {
        title: zh ? '这一轮结束啦' : 'Round complete',
        sub: (zh ? '今天第 ' + state.rounds + ' 轮 · 已专注 ' : 'Round ' + state.rounds + ' today · ') + Math.round(state.minutes) + (zh ? ' 分钟' : ' min'),
        icon: '🍅',
        actionLabel: zh ? '开始休息' : 'Take a break',
        accent: 'rose',
        ttlMs: 12000,
      });
      startTimer();
      updateDock(true);
    } else if (state.mode === 'break') {
      state.mode = 'idle';
      state.remain = state.duration * 60;
      render();
      notify(t.restDone, {
        title: zh ? '休息结束，回来继续吧' : 'Break over',
        sub: zh ? '连续专注 ' + state.streak + ' 天' : 'Streak ' + state.streak + ' days',
        icon: '☕',
        accent: 'lime',
        ttlMs: 10000,
      });
      updateDock(true);
    } else {
      state.remain = state.duration * 60;
      render();
      updateDock(true);
    }
  }

  function onStartClick() {
    rollDate();
    if (state.mode === 'focus') {
      stopTimer();
      state.mode = 'paused';
      render();
      updateDock(true);
      return;
    }
    if (state.mode === 'paused') {
      state.mode = 'focus';
      render();
      startTimer();
      updateDock(true);
      return;
    }
    state.mode = 'focus';
    state.remain = state.duration * 60;
    render();
    startTimer();
    updateDock(true);
  }

  function onResetClick() {
    stopTimer();
    state.mode = 'idle';
    state.remain = state.duration * 60;
    render();
    updateDock(true);
  }

  function onDurationClick(ev) {
    const btn = ev.currentTarget;
    const m = parseInt(btn.getAttribute('data-min'), 10);
    if (!m || m === state.duration) return;
    stopTimer();
    state.duration = m;
    state.mode = 'idle';
    state.remain = m * 60;
    persist();
    render();
  }

  function loadCatImage() {
    return new Promise(function (resolve) {
      if (!state.catSnap) {
        resolve(null);
        return;
      }
      const img = new Image();
      img.onload = function () {
        resolve(img);
      };
      img.onerror = function () {
        resolve(null);
      };
      img.src = state.catSnap;
    });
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

  async function buildCard() {
    const t = d();
    const canvas = document.createElement('canvas');
    canvas.width = 720;
    canvas.height = 900;
    const ctx = canvas.getContext('2d');

    const bg = ctx.createLinearGradient(0, 0, 720, 900);
    bg.addColorStop(0, '#fff8fc');
    bg.addColorStop(0.55, '#fbeeff');
    bg.addColorStop(1, '#f1e6fb');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 720, 900);

    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    roundRect(ctx, 40, 40, 640, 820, 34);
    ctx.fill();
    ctx.strokeStyle = 'rgba(126,92,168,0.16)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#8a5fb8';
    ctx.font = '600 20px sans-serif';
    ctx.fillText('KCS-TOMATO-CLOCK', 76, 96);

    ctx.fillStyle = '#33254a';
    ctx.font = '700 40px sans-serif';
    ctx.fillText(t.cardTitle, 76, 152);

    ctx.fillStyle = '#8b7fa2';
    ctx.font = '400 20px sans-serif';
    const who = state.catMeta && state.catMeta.catName ? t.cardWho + ' ' + state.catMeta.catName : t.sub;
    ctx.fillText(who, 76, 190);

    const catY = 226;
    const catBox = 320;
    ctx.save();
    roundRect(ctx, 356, catY, catBox, catBox, 28);
    ctx.clip();
    const img = await loadCatImage();
    if (img) {
      const scale = Math.min(catBox / img.width, catBox / img.height) * 0.94;
      const w = img.width * scale;
      const h = img.height * scale;
      ctx.drawImage(img, 356 + (catBox - w) / 2, catY + (catBox - h) / 2, w, h);
    } else {
      ctx.fillStyle = '#f1e6fb';
      ctx.fillRect(356, catY, catBox, catBox);
      ctx.font = '900 120px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#c9a6e6';
      ctx.fillText('🍅', 356 + catBox / 2, catY + catBox / 2 + 40);
      ctx.textAlign = 'left';
    }
    ctx.restore();
    ctx.strokeStyle = 'rgba(126,92,168,0.12)';
    roundRect(ctx, 356, catY, catBox, catBox, 28);
    ctx.stroke();

    const dax = state.today || todayIso();
    ctx.fillStyle = '#8b7fa2';
    ctx.font = '400 18px sans-serif';
    ctx.fillText(dax, 76, 300);

    ctx.fillStyle = '#4aa98a';
    ctx.font = '700 76px sans-serif';
    ctx.fillText('' + state.rounds, 76, 400);
    ctx.fillStyle = '#8b7fa2';
    ctx.font = '400 20px sans-serif';
    ctx.fillText(t.rounds, 76, 432);

    ctx.fillStyle = '#e0688a';
    ctx.font = '700 76px sans-serif';
    ctx.fillText('' + Math.round(state.minutes), 76, 540);
    ctx.fillStyle = '#8b7fa2';
    ctx.font = '400 20px sans-serif';
    ctx.fillText(t.minutes, 76, 572);

    ctx.fillStyle = '#5a3f7d';
    ctx.font = '700 76px sans-serif';
    ctx.fillText('' + state.streak, 76, 680);
    ctx.fillStyle = '#8b7fa2';
    ctx.font = '400 20px sans-serif';
    ctx.fillText(t.streak, 76, 712);

    ctx.strokeStyle = 'rgba(126,92,168,0.18)';
    ctx.beginPath();
    ctx.moveTo(76, 748);
    ctx.lineTo(644, 748);
    ctx.stroke();

    ctx.fillStyle = '#a397b8';
    ctx.font = '400 16px sans-serif';
    ctx.fillText(t.note, 76, 786);
    ctx.fillText('KuroCat Skills · MIT', 76, 814);

    return canvas.toDataURL('image/png');
  }

  function fileName() {
    return 'kurocat-tomato-' + (state.today || todayIso()) + '.png';
  }

  async function onSave() {
    const t = d();
    try {
      const dataUrl = await buildCard();
      if (window.KuroSkill && window.KuroSkill.image && typeof window.KuroSkill.image.savePng === 'function') {
        await window.KuroSkill.image.savePng(dataUrl, fileName());
      }
      showToast(t.saved);
    } catch (e) {
      showToast(t.fail);
    }
  }

  async function onCopy() {
    const t = d();
    try {
      const dataUrl = await buildCard();
      if (window.KuroSkill && window.KuroSkill.image && typeof window.KuroSkill.image.copyPng === 'function') {
        await window.KuroSkill.image.copyPng(dataUrl);
      }
      showToast(t.copied);
    } catch (e) {
      showToast(t.fail);
    }
  }

  function bind() {
    const btnStart = $('btn-start');
    if (btnStart) btnStart.addEventListener('click', onStartClick);
    const btnReset = $('btn-reset');
    if (btnReset) btnReset.addEventListener('click', onResetClick);
    const btnPng = $('btn-png');
    if (btnPng) btnPng.addEventListener('click', onSave);
    const btnCopy = $('btn-copy');
    if (btnCopy) btnCopy.addEventListener('click', onCopy);
    const chips = document.querySelectorAll('.chip');
    for (let i = 0; i < chips.length; i++) {
      chips[i].addEventListener('click', onDurationClick);
    }
  }

  function applyStored(saved) {
    if (!saved || typeof saved !== 'object') {
      state.today = todayIso();
      return;
    }
    state.today = saved.today || todayIso();
    state.lastDate = saved.lastDate || '';
    state.rounds = typeof saved.rounds === 'number' ? saved.rounds : 0;
    state.minutes = typeof saved.minutes === 'number' ? saved.minutes : 0;
    state.streak = typeof saved.streak === 'number' ? saved.streak : 0;
    state.duration = typeof saved.duration === 'number' && saved.duration > 0 ? saved.duration : 25;
    state.remain = state.duration * 60;
    rollDate();
  }

  function syncBridgeUI() {
    const b = $('toggle-bubble');
    const k = $('toggle-dock');
    if (b) b.className = 'mini' + (state.bridgeBubble ? ' is-on' : '');
    if (k) k.className = 'mini' + (state.bridgeDock ? ' is-on' : '');
  }

  function saveBridge() {
    const api = window.KuroSkill;
    if (!api || !api.storage || typeof api.storage.set !== 'function') return;
    try {
      api.storage.set('bridge', { bubble: !!state.bridgeBubble, dock: !!state.bridgeDock }).then(function () {}).catch(function () {});
    } catch (e) {}
  }

  function bindBridge() {
    const b = $('toggle-bubble');
    if (b) {
      b.addEventListener('click', function () {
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
    const k = $('toggle-dock');
    if (k) {
      k.addEventListener('click', function () {
        state.bridgeDock = !state.bridgeDock;
        if (!state.bridgeDock) bridge.clear();
        syncBridgeUI();
        saveBridge();
        if (state.bridgeDock) updateDock(true);
      });
    }
    syncBridgeUI();
  }

  async function init() {
    state.today = todayIso();
    bind();
    bindBridge();
    render();

    const api = window.KuroSkill;
    if (!api) {
      state.ready = true;
      render();
      return;
    }

    bridge.init(api);

    try {
      if (typeof api.ready === 'function') {
        const info = await api.ready();
        if (info && typeof info.locale === 'string') {
          state.lang = info.locale.toLowerCase().indexOf('zh') === 0 ? 'zh' : 'en';
        }
        if (info && info.petMeta) state.catMeta = info.petMeta;
      }
    } catch (e) {}

    try {
      if (api.storage) {
        const saved = await api.storage.get('pomodoro');
        applyStored(saved);
      }
    } catch (e) {
      state.today = todayIso();
    }

    try {
      if (api.storage) {
        const ui = await api.storage.get('bridge');
        if (ui && typeof ui === 'object') {
          if (ui.bubble === false) state.bridgeBubble = false;
          if (ui.dock === false) state.bridgeDock = false;
          syncBridgeUI();
        }
      }
    } catch (e) {}

    try {
      if (api.pet && typeof api.pet.getMeta === 'function') {
        const meta = await api.pet.getMeta();
        if (meta) {
          state.catMeta = meta;
          if (typeof meta.locale === 'string') {
            state.lang = meta.locale.toLowerCase().indexOf('zh') === 0 ? 'zh' : 'en';
          }
        }
      }
    } catch (e) {}

    try {
      if (api.pet && typeof api.pet.captureSnapshot === 'function') {
        const snap = await api.pet.captureSnapshot();
        if (snap && snap.dataUrl) {
          state.catSnap = snap.dataUrl;
          const img = $('cat-snap');
          const fb = $('cat-fallback');
          if (img) {
            img.src = snap.dataUrl;
            img.hidden = false;
          }
          if (fb) fb.hidden = true;
        }
      }
    } catch (e) {}

    state.ready = true;
    applyLocale();
    render();
    updateDock(true);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
