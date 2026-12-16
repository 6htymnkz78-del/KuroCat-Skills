(function () {
  'use strict';

  var STEPS = 16;
  var DRUM_ROWS = [
    { id: 'kick', label: '底鼓' },
    { id: 'snare', label: '军鼓' },
    { id: 'hat', label: '踩镲' },
    { id: 'clap', label: '拍手' }
  ];
  var KEY_MAP = { a: 'kick', s: 'snare', d: 'hat', f: 'clap', g: 'tom', h: 'cymbal' };
  var PROGRESSION = ['C', 'G', 'Am', 'F'];
  var CHORDS = {
    C: [261.63, 329.63, 392.0, 523.25],
    Dm: [293.66, 349.23, 440.0, 587.33],
    Em: [329.63, 392.0, 493.88, 659.25],
    F: [174.61, 349.23, 440.0, 523.25],
    G: [196.0, 246.94, 293.66, 392.0],
    Am: [220.0, 261.63, 329.63, 440.0]
  };
  var DEFAULT_PATTERN = {
    kick: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
    snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
    hat: [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0],
    clap: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0]
  };

  var state = {
    bpm: 100,
    volume: 0.7,
    autoChord: true,
    chord: 'C',
    chordIndex: 0,
    pattern: clonePattern(DEFAULT_PATTERN),
    noteCount: 0,
    loopCount: 0,
    playing: false,
    currentStep: 0,
    nextTime: 0,
    timer: null,
    lastMilestone: 0,
    bridgeBubble: true,
    bridgeDock: true,
    bridgeReact: true,
    catName: '',
    catSnap: null,
    lastDockKey: '',
    ready: false
  };

  var ctx = null;
  var master = null;
  var noiseBuf = null;
  var cellEls = {};
  var stepNumEls = [];

  function clonePattern(p) {
    var out = {};
    for (var k in p) {
      if (Object.prototype.hasOwnProperty.call(p, k)) out[k] = p[k].slice();
    }
    return out;
  }

  function $(id) { return document.getElementById(id); }

  function showToast(msg) {
    var el = $('toast');
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    if (showToast._t) clearTimeout(showToast._t);
    showToast._t = setTimeout(function () { el.hidden = true; }, 2200);
  }

  function ensureAudio() {
    if (!ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = state.volume;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(function () {});
    }
    return ctx;
  }

  function getNoise() {
    if (noiseBuf) return noiseBuf;
    var len = Math.floor(ctx.sampleRate * 0.5);
    noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    var data = noiseBuf.getChannelData(0);
    for (var i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    return noiseBuf;
  }

  function envGain(t, peak, decay) {
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
    return g;
  }

  function playDrum(name, when, vel) {
    if (!ensureAudio()) return;
    var t = when || ctx.currentTime;
    var v = vel == null ? 1 : vel;

    if (name === 'kick') {
      var o = ctx.createOscillator();
      var g = envGain(t, 0.95 * v, 0.28);
      o.type = 'sine';
      o.frequency.setValueAtTime(150, t);
      o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
      o.connect(g); g.connect(master);
      o.start(t); o.stop(t + 0.3);
      return;
    }

    if (name === 'snare' || name === 'clap') {
      var src = ctx.createBufferSource();
      src.buffer = getNoise();
      var bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = name === 'clap' ? 1250 : 1800;
      bp.Q.value = name === 'clap' ? 1.4 : 0.8;
      var ng = envGain(t, (name === 'clap' ? 0.5 : 0.55) * v, name === 'clap' ? 0.16 : 0.2);
      src.connect(bp); bp.connect(ng); ng.connect(master);
      src.start(t); src.stop(t + 0.24);
      if (name === 'snare') {
        var to = ctx.createOscillator();
        var tg = envGain(t, 0.28 * v, 0.1);
        to.type = 'triangle';
        to.frequency.setValueAtTime(190, t);
        to.frequency.exponentialRampToValueAtTime(120, t + 0.08);
        to.connect(tg); tg.connect(master);
        to.start(t); to.stop(t + 0.12);
      }
      return;
    }

    if (name === 'hat' || name === 'cymbal') {
      var hs = ctx.createBufferSource();
      hs.buffer = getNoise();
      var hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = name === 'cymbal' ? 5200 : 7600;
      var hg = envGain(t, (name === 'cymbal' ? 0.24 : 0.22) * v, name === 'cymbal' ? 0.5 : 0.06);
      hs.connect(hp); hp.connect(hg); hg.connect(master);
      hs.start(t); hs.stop(t + (name === 'cymbal' ? 0.55 : 0.09));
      return;
    }

    if (name === 'tom') {
      var to2 = ctx.createOscillator();
      var tg2 = envGain(t, 0.6 * v, 0.26);
      to2.type = 'sine';
      to2.frequency.setValueAtTime(220, t);
      to2.frequency.exponentialRampToValueAtTime(90, t + 0.18);
      to2.connect(tg2); tg2.connect(master);
      to2.start(t); to2.stop(t + 0.3);
    }
  }

  function pluck(freq, t, vel) {
    var o1 = ctx.createOscillator();
    var o2 = ctx.createOscillator();
    var lp = ctx.createBiquadFilter();
    var g = ctx.createGain();
    o1.type = 'triangle';
    o2.type = 'sawtooth';
    o1.frequency.value = freq;
    o2.frequency.value = freq;
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(2800, t);
    lp.frequency.exponentialRampToValueAtTime(520, t + 0.55);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.2 * vel, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.95);
    o1.connect(lp); o2.connect(lp); lp.connect(g); g.connect(master);
    o1.start(t); o2.start(t);
    o1.stop(t + 1); o2.stop(t + 1);
  }

  function strum(chord, vel) {
    if (!ensureAudio()) return;
    var notes = CHORDS[chord] || CHORDS.C;
    var t = ctx.currentTime;
    for (var i = 0; i < notes.length; i++) {
      pluck(notes[i], t + i * 0.014, vel || 1);
    }
    addNotes(notes.length);
  }

  function addNotes(n) {
    state.noteCount += n;
    var el = $('note-count');
    if (el) el.textContent = String(state.noteCount);
    var milestone = Math.floor(state.noteCount / 100);
    if (milestone > state.lastMilestone && state.noteCount >= 100) {
      state.lastMilestone = milestone;
      bridge.say({
        title: '已经弹了 ' + (milestone * 100) + ' 个音',
        sub: '小猫听得尾巴都摇起来了',
        icon: '🎶',
        accent: 'violet',
        ttlMs: 6000
      });
      bridge.react('cheer', 2600);
    }
    saveSoon();
  }

  // ---------- 鼓机 ----------
  function buildSequencer() {
    var seq = $('seq');
    var nums = $('step-nums');
    if (!seq || !nums) return;
    seq.innerHTML = '';
    nums.innerHTML = '<span></span>';
    cellEls = {};
    stepNumEls = [];

    for (var s = 0; s < STEPS; s++) {
      var num = document.createElement('span');
      num.textContent = String(s + 1);
      nums.appendChild(num);
      stepNumEls.push(num);
    }

    DRUM_ROWS.forEach(function (row) {
      var rowEl = document.createElement('div');
      rowEl.className = 'seq-row';
      var label = document.createElement('span');
      label.className = 'seq-label';
      label.textContent = row.label;
      rowEl.appendChild(label);
      cellEls[row.id] = [];

      for (var i = 0; i < STEPS; i++) {
        (function (rid, idx) {
          var cell = document.createElement('button');
          cell.type = 'button';
          cell.className = 'cell' + (idx % 4 === 0 ? ' beat' : '') + (state.pattern[rid][idx] ? ' on' : '');
          cell.setAttribute('aria-label', row.label + ' 第' + (idx + 1) + '步');
          cell.addEventListener('click', function () {
            toggleCell(rid, idx, cell);
          });
          rowEl.appendChild(cell);
          cellEls[rid].push(cell);
        })(row.id, i);
      }
      seq.appendChild(rowEl);
    });
  }

  function toggleCell(rid, idx, cell) {
    state.pattern[rid][idx] = state.pattern[rid][idx] ? 0 : 1;
    if (cell) cell.classList.toggle('on', !!state.pattern[rid][idx]);
    if (state.pattern[rid][idx]) {
      playDrum(rid);
      addNotes(1);
    }
    saveSoon();
  }

  function clearHighlight() {
    DRUM_ROWS.forEach(function (r) {
      for (var i = 0; i < STEPS; i++) {
        if (cellEls[r.id] && cellEls[r.id][i]) cellEls[r.id][i].classList.remove('playing');
      }
    });
  }

  function highlightStep(step) {
    clearHighlight();
    DRUM_ROWS.forEach(function (r) {
      if (cellEls[r.id] && cellEls[r.id][step]) cellEls[r.id][step].classList.add('playing');
    });
  }

  function stepDuration() {
    return 60 / state.bpm / 4;
  }

  function scheduleStep(step, time) {
    var hitCount = 0;
    DRUM_ROWS.forEach(function (r) {
      if (state.pattern[r.id][step]) {
        playDrum(r.id, time, 0.9);
        hitCount++;
      }
    });
    if (step === 0) {
      state.loopCount += 1;
      var loopEl = $('loop-count');
      if (loopEl) loopEl.textContent = String(state.loopCount);
      if (state.autoChord) {
        var chord = PROGRESSION[state.chordIndex % PROGRESSION.length];
        state.chord = chord;
        state.chordIndex += 1;
        var notes = CHORDS[chord];
        for (var i = 0; i < notes.length; i++) pluck(notes[i], time + i * 0.014, 0.8);
        hitCount += notes.length;
        updateChordUI(chord);
      }
    }
    if (hitCount > 0) addNotes(hitCount);

    var delay = Math.max(0, (time - ctx.currentTime) * 1000);
    setTimeout(function () { highlightStep(step); }, delay);
  }

  function scheduler() {
    if (!ctx) return;
    while (state.nextTime < ctx.currentTime + 0.12) {
      scheduleStep(state.currentStep, state.nextTime);
      state.nextTime += stepDuration();
      state.currentStep = (state.currentStep + 1) % STEPS;
    }
  }

  function startPlay() {
    if (!ensureAudio()) { showToast('当前环境不支持音频'); return; }
    state.playing = true;
    state.currentStep = 0;
    state.nextTime = ctx.currentTime + 0.08;
    if (state.timer) clearInterval(state.timer);
    state.timer = setInterval(scheduler, 25);
    updatePlayUI();
    updateDock(true);
    bridge.react('happy', 1800);
    bridge.say({
      title: '猫咪乐队开演啦',
      sub: state.autoChord ? '自动和弦：' + state.chord : '点鼓垫和和弦一起玩',
      icon: '🎸',
      accent: 'amber',
      ttlMs: 5000
    });
  }

  function stopPlay() {
    state.playing = false;
    if (state.timer) { clearInterval(state.timer); state.timer = null; }
    clearHighlight();
    updatePlayUI();
    bridge.clearDock();
    bridge.react('wave', 1800);
    bridge.say({ title: '先歇一下', sub: '随时再开演', icon: '🎵', accent: 'violet', ttlMs: 3500 });
    saveSoon();
  }

  function togglePlay() {
    if (state.playing) stopPlay(); else startPlay();
  }

  function updatePlayUI() {
    var btn = $('btn-play');
    var badge = $('play-state');
    if (btn) {
      btn.textContent = state.playing ? '⏸ 暂停演奏' : '▶ 开始演奏';
      btn.classList.toggle('is-on', state.playing);
    }
    if (badge) {
      badge.textContent = state.playing ? '演奏中' : '待开始';
      badge.classList.toggle('playing', state.playing);
    }
  }

  function updateChordUI(chord) {
    var label = $('current-chord');
    if (label) label.textContent = chord;
    var btns = document.querySelectorAll('.chord');
    for (var i = 0; i < btns.length; i++) {
      btns[i].classList.toggle('active', btns[i].getAttribute('data-chord') === chord);
    }
  }

  // ---------- 桌面桥接 ----------
  var bridge = {
    api: null,
    bubble: null,
    dock: null,
    pet: null,
    supportsCountdown: false,
    supportsProgress: false,
    supportsQuickAction: false,
    init: function (api) {
      this.api = api;
      if (!api) return;
      if (api.bubble && typeof api.bubble.show === 'function') this.bubble = api.bubble;
      if (api.dock && typeof api.dock.set === 'function') {
        this.dock = api.dock;
        this.supportsCountdown = !!api.dock.supportsCountdown;
        this.supportsProgress = !!api.dock.supportsProgress;
        this.supportsQuickAction = !!api.dock.supportsQuickAction;
      }
      if (api.pet) this.pet = api.pet;
    },
    clip: function (s, n) {
      s = String(s == null ? '' : s);
      return s.length <= n ? s : s.slice(0, n - 1) + '…';
    },
    say: function (opt) {
      if (!this.bubble || !state.bridgeBubble || !opt) return;
      var ttl = Math.round(Number(opt.ttlMs) || 6000);
      if (!isFinite(ttl) || ttl < 2500) ttl = 2500;
      if (ttl > 60000) ttl = 60000;
      var payload = { title: this.clip(opt.title, 72), ttlMs: ttl };
      if (opt.sub) payload.sub = this.clip(opt.sub, 84);
      if (opt.icon) payload.icon = opt.icon;
      if (opt.accent) payload.accent = opt.accent;
      try {
        var r = this.bubble.show(payload);
        if (r && typeof r.catch === 'function') r.catch(function () {});
      } catch (e) {}
    },
    dismissBubble: function () {
      if (!this.bubble) return;
      try { this.bubble.dismiss(); } catch (e) {}
    },
    react: function (action, ms) {
      if (!state.bridgeReact || !this.pet || typeof this.pet.react !== 'function') return;
      try {
        var r = this.pet.react(action, ms ? { durationMs: ms } : {});
        if (r && typeof r.catch === 'function') r.catch(function () {});
      } catch (e) {}
    },
    setDock: function (opt) {
      if (!this.dock || !state.bridgeDock || !opt) return;
      var key = [opt.value, opt.unit, opt.badge, opt.progress, opt.quickAction ? opt.quickAction.id : ''].join('|');
      if (key === state.lastDockKey) return;
      state.lastDockKey = key;
      var payload = { value: this.clip(opt.value, 16) };
      if (opt.unit) payload.unit = this.clip(opt.unit, 10);
      if (opt.badge) payload.badge = this.clip(opt.badge, 12);
      if (opt.tooltip) payload.tooltip = this.clip(opt.tooltip, 60);
      if (opt.accent) payload.accent = opt.accent;
      if (this.supportsProgress && typeof opt.progress === 'number') {
        payload.progress = Math.max(0, Math.min(1, opt.progress));
      }
      if (this.supportsQuickAction && opt.quickAction) payload.quickAction = opt.quickAction;
      try {
        var r = this.dock.set(payload);
        if (r && typeof r.catch === 'function') r.catch(function () {});
      } catch (e) {}
    },
    clearDock: function () {
      state.lastDockKey = '';
      if (!this.dock) return;
      try { this.dock.clear(); } catch (e) {}
    }
  };

  function updateDock(force) {
    if (!state.playing) { bridge.clearDock(); return; }
    var progress = state.currentStep / STEPS;
    bridge.setDock({
      value: String(state.bpm),
      unit: 'BPM',
      badge: '演奏中',
      accent: 'amber',
      progress: progress,
      tooltip: '猫咪乐队演奏中 · 点击暂停',
      quickAction: { id: 'toggle', label: '⏸', tooltip: '暂停演奏' }
    });
  }

  // ---------- 存储 ----------
  var saveTimer = null;
  function saveSoon() {
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(persist, 400);
  }
  function persist() {
    if (!window.KuroSkill || !window.KuroSkill.storage) return;
    var data = {
      bpm: state.bpm,
      volume: state.volume,
      autoChord: state.autoChord,
      chord: state.chord,
      pattern: state.pattern,
      noteCount: state.noteCount,
      loopCount: state.loopCount,
      bridgeBubble: state.bridgeBubble,
      bridgeDock: state.bridgeDock,
      bridgeReact: state.bridgeReact
    };
    try {
      var p = window.KuroSkill.storage.set('catband-v1', data);
      if (p && typeof p.catch === 'function') p.catch(function () {});
    } catch (e) {}
  }

  function applyStored(d) {
    if (!d || typeof d !== 'object') return;
    if (typeof d.bpm === 'number' && d.bpm >= 60 && d.bpm <= 180) state.bpm = d.bpm;
    if (typeof d.volume === 'number' && d.volume >= 0 && d.volume <= 1) state.volume = d.volume;
    if (typeof d.autoChord === 'boolean') state.autoChord = d.autoChord;
    if (typeof d.chord === 'string' && CHORDS[d.chord]) state.chord = d.chord;
    if (d.pattern && typeof d.pattern === 'object') {
      DRUM_ROWS.forEach(function (r) {
        if (Array.isArray(d.pattern[r.id]) && d.pattern[r.id].length === STEPS) {
          state.pattern[r.id] = d.pattern[r.id].map(function (x) { return x ? 1 : 0; });
        }
      });
    }
    if (typeof d.noteCount === 'number') state.noteCount = d.noteCount;
    if (typeof d.loopCount === 'number') state.loopCount = d.loopCount;
    if (typeof d.bridgeBubble === 'boolean') state.bridgeBubble = d.bridgeBubble;
    if (typeof d.bridgeDock === 'boolean') state.bridgeDock = d.bridgeDock;
    if (typeof d.bridgeReact === 'boolean') state.bridgeReact = d.bridgeReact;
  }

  // ---------- 演奏卡导出 ----------
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function loadCatImage() {
    return new Promise(function (resolve) {
      if (!state.catSnap) { resolve(null); return; }
      var img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = function () { resolve(null); };
      img.src = state.catSnap;
    });
  }

  function todayStr() {
    var d = new Date();
    var p = function (n) { return n < 10 ? '0' + n : '' + n; };
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  }

  async function buildCard() {
    var canvas = document.createElement('canvas');
    canvas.width = 720; canvas.height = 900;
    var ctx = canvas.getContext('2d');

    var bg = ctx.createLinearGradient(0, 0, 720, 900);
    bg.addColorStop(0, '#ffe1b8');
    bg.addColorStop(0.55, '#fff4e8');
    bg.addColorStop(1, '#ffd9e2');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 720, 900);

    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    roundRect(ctx, 40, 40, 640, 820, 34);
    ctx.fill();

    ctx.fillStyle = '#b06a2c';
    ctx.font = '600 20px sans-serif';
    ctx.fillText('KCS-CAT-BAND', 76, 96);

    ctx.fillStyle = '#43281c';
    ctx.font = '800 44px sans-serif';
    ctx.fillText('猫咪乐队演奏卡', 76, 152);

    ctx.fillStyle = '#9a7a68';
    ctx.font = '400 20px sans-serif';
    ctx.fillText((state.catName ? state.catName + ' · ' : '') + todayStr(), 76, 190);

    var catBox = 300;
    var catX = 380, catY = 224;
    ctx.save();
    roundRect(ctx, catX, catY, catBox, catBox, 28);
    ctx.clip();
    var img = await loadCatImage();
    if (img) {
      var scale = Math.min(catBox / img.width, catBox / img.height) * 0.94;
      var w = img.width * scale, h = img.height * scale;
      ctx.drawImage(img, catX + (catBox - w) / 2, catY + (catBox - h) / 2, w, h);
    } else {
      ctx.fillStyle = '#ffe9d2';
      ctx.fillRect(catX, catY, catBox, catBox);
      ctx.font = '120px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('🎸', catX + catBox / 2, catY + catBox / 2 + 42);
      ctx.textAlign = 'left';
    }
    ctx.restore();

    var metrics = [
      ['累计音符', String(state.noteCount), '#ef6f6c'],
      ['完成小节', String(state.loopCount), '#8a5fb8'],
      ['速度', state.bpm + ' BPM', '#f5a623']
    ];
    metrics.forEach(function (m, i) {
      var y = 280 + i * 120;
      ctx.fillStyle = m[2];
      ctx.font = '800 60px sans-serif';
      ctx.fillText(m[1], 76, y);
      ctx.fillStyle = '#9a7a68';
      ctx.font = '400 20px sans-serif';
      ctx.fillText(m[0], 76, y + 34);
    });

    ctx.strokeStyle = 'rgba(196,122,74,0.2)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(76, 660); ctx.lineTo(644, 660); ctx.stroke();

    ctx.fillStyle = '#7a4a2b';
    ctx.font = '700 24px sans-serif';
    ctx.fillText('当前和弦：' + state.chord + '   进行：C–G–Am–F', 76, 712);

    ctx.fillStyle = '#b08a72';
    ctx.font = '400 16px sans-serif';
    ctx.fillText('纯本地合成 · 不联网 · 不记录按键内容', 76, 786);
    ctx.fillText('KuroCat Skills · MIT', 76, 814);

    return canvas.toDataURL('image/png');
  }

  async function onExport() {
    try {
      var url = await buildCard();
      if (window.KuroSkill && window.KuroSkill.image && typeof window.KuroSkill.image.savePng === 'function') {
        await window.KuroSkill.image.savePng(url, 'kurocat-cat-band-' + todayStr() + '.png');
      }
      showToast('演奏卡已保存');
    } catch (e) {
      showToast('保存失败，请重试');
    }
  }

  // ---------- 事件 ----------
  function bind() {
    var bpm = $('bpm'), vol = $('vol'), auto = $('auto-chord');
    if (bpm) bpm.addEventListener('input', function () {
      state.bpm = parseInt(bpm.value, 10) || 100;
      $('bpm-val').textContent = String(state.bpm);
      updateDock(true);
      saveSoon();
    });
    if (vol) vol.addEventListener('input', function () {
      state.volume = parseInt(vol.value, 10) / 100;
      $('vol-val').textContent = Math.round(state.volume * 100) + '%';
      if (master) master.gain.value = state.volume;
      saveSoon();
    });
    if (auto) auto.addEventListener('change', function () {
      state.autoChord = auto.checked;
      saveSoon();
    });

    var playBtn = $('btn-play');
    if (playBtn) playBtn.addEventListener('click', togglePlay);

    var preset = $('btn-preset');
    if (preset) preset.addEventListener('click', function () {
      state.pattern = clonePattern(DEFAULT_PATTERN);
      buildSequencer();
      showToast('已载入经典节奏');
      saveSoon();
    });

    var clearBtn = $('btn-clear');
    if (clearBtn) clearBtn.addEventListener('click', function () {
      DRUM_ROWS.forEach(function (r) {
        state.pattern[r.id] = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
      });
      buildSequencer();
      showToast('鼓机已清空');
      saveSoon();
    });

    var drums = document.querySelectorAll('.drum');
    for (var i = 0; i < drums.length; i++) {
      (function (btn) {
        btn.addEventListener('click', function () {
          var name = btn.getAttribute('data-drum');
          ensureAudio();
          playDrum(name);
          addNotes(1);
          btn.classList.add('hit');
          setTimeout(function () { btn.classList.remove('hit'); }, 120);
        });
      })(drums[i]);
    }

    var chords = document.querySelectorAll('.chord');
    for (var c = 0; c < chords.length; c++) {
      (function (btn) {
        btn.addEventListener('click', function () {
          var chord = btn.getAttribute('data-chord');
          state.chord = chord;
          updateChordUI(chord);
          strum(chord);
          btn.classList.add('hit');
          setTimeout(function () { btn.classList.remove('hit'); }, 140);
          saveSoon();
        });
      })(chords[c]);
    }

    var exportBtn = $('btn-export');
    if (exportBtn) exportBtn.addEventListener('click', onExport);

    bindToggles();

    window.addEventListener('keydown', function (e) {
      if (e.repeat) return;
      var tag = e.target && e.target.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      var key = (e.key || '').toLowerCase();
      var drum = KEY_MAP[key];
      if (drum) {
        e.preventDefault();
        var btn = document.querySelector('.drum[data-drum="' + drum + '"]');
        if (btn) btn.click();
      }
    });

    window.addEventListener('pagehide', function () {
      if (state.playing) stopPlay();
      persist();
    });
  }

  function bindToggles() {
    var map = [
      ['tg-bubble', 'bridgeBubble', function () { bridge.dismissBubble(); }],
      ['tg-dock', 'bridgeDock', function () { bridge.clearDock(); }],
      ['tg-react', 'bridgeReact', function () { bridge.react('happy', 1400); }]
    ];
    map.forEach(function (item) {
      var el = $(item[0]);
      if (!el) return;
      el.addEventListener('click', function () {
        state[item[1]] = !state[item[1]];
        el.classList.toggle('is-on', state[item[1]]);
        if (!state[item[1]]) item[2]();
        if (item[1] === 'bridgeDock' && state.bridgeDock && state.playing) updateDock(true);
        saveSoon();
      });
    });
  }

  function syncToggleUI() {
    var pairs = [['tg-bubble', state.bridgeBubble], ['tg-dock', state.bridgeDock], ['tg-react', state.bridgeReact]];
    pairs.forEach(function (p) {
      var el = $(p[0]);
      if (el) el.classList.toggle('is-on', !!p[1]);
    });
  }

  async function init() {
    buildSequencer();
    bind();
    updateChordUI(state.chord);
    $('bpm-val').textContent = String(state.bpm);
    $('vol-val').textContent = Math.round(state.volume * 100) + '%';
    $('bpm').value = String(state.bpm);
    $('vol').value = String(Math.round(state.volume * 100));
    $('auto-chord').checked = state.autoChord;
    $('note-count').textContent = String(state.noteCount);
    $('loop-count').textContent = String(state.loopCount);
    syncToggleUI();

    var api = window.KuroSkill;
    if (!api) { state.ready = true; return; }
    bridge.init(api);
    if (typeof api.on === 'function') {
      api.on('dock-action', function (payload) {
        if (payload && payload.actionId === 'toggle') togglePlay();
      });
    }

    try {
      if (api.storage) {
        var saved = await api.storage.get('catband-v1');
        applyStored(saved);
        buildSequencer();
        updateChordUI(state.chord);
        $('bpm-val').textContent = String(state.bpm);
        $('vol-val').textContent = Math.round(state.volume * 100) + '%';
        $('bpm').value = String(state.bpm);
        $('vol').value = String(Math.round(state.volume * 100));
        $('auto-chord').checked = state.autoChord;
        $('note-count').textContent = String(state.noteCount);
        $('loop-count').textContent = String(state.loopCount);
        syncToggleUI();
      }
    } catch (e) {}

    try {
      if (api.pet && typeof api.pet.getMeta === 'function') {
        var meta = await api.pet.getMeta();
        if (meta) {
          var name = meta.catName || meta.name || '';
          if (name && name !== 'KuroCat') {
            state.catName = name;
            var sub = $('cat-name');
            if (sub) sub.textContent = name + ' 的乐队 · 点鼓垫和和弦一起玩';
          }
        }
      }
    } catch (e) {}

    try {
      if (api.pet && typeof api.pet.captureSnapshot === 'function') {
        var snap = await api.pet.captureSnapshot();
        if (snap && snap.dataUrl) state.catSnap = snap.dataUrl;
      }
    } catch (e) {}

    state.ready = true;
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
