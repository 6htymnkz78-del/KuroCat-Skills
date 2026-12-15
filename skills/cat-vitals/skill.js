(function () {
  'use strict';

  const KEY = 'vitals';
  const TICK_MS = 5000;
  const SAMPLE_MS = 3600000;
  const HOUR = 3600000;

  const HUNGER_PER_MIN = 1 / 25;
  const MOOD_PER_MIN = 1 / 22;
  const ENERGY_PER_MIN = 1 / 18;
  const REST_ENERGY_PER_MIN = 0.55;
  const NIGHT_ENERGY_PER_MIN = 1.3;
  const KEY_HUNGER = -0.006;
  const KEY_MOOD = 0.02;
  const KEY_ENERGY = 0.005;
  const IDLE_REST_MIN = 3;
  const SESSION_MOOD_LIMIT_MIN = 45;

  const FOODS = {
    fish: { name: '小鱼干', nameEn: 'dried fish', hunger: 18, mood: 6 },
    can: { name: '罐头', nameEn: 'canned food', hunger: 25, mood: 5 },
    pudding: { name: '布丁', nameEn: 'pudding', hunger: 12, mood: 12 },
  };

  const state = {
    hunger: 100,
    mood: 100,
    energy: 100,
    lastAt: 0,
    lastKeys: 0,
    lastKeyAt: 0,
    sessionStart: 0,
    fed: 0,
    patted: 0,
    dayKey: '',
    history: [],
    lastSample: 0,
    food: 'fish',
    lang: 'zh',
    catMeta: null,
    catSnap: null,
    api: null,
    timer: null,
    pollAt: 0,
    ready: false,
    sfx: true,
    lowHunger: false,
    lowEnergy: false,
    moodDip: false,
  };

  const TEXT = {
    zh: {
      title: '猫猫数值面板',
      sub: '它今天过得怎么样，三条命说了算',
      hunger: '饱食',
      mood: '心情',
      energy: '精力',
      fed: '今日投喂',
      patted: '今日抚摸',
      keys: '今日击键',
      petBtn: '摸摸头',
      save: '保存状态卡',
      copy: '复制到剪贴板',
      note: '100% 本地离线 · 不联网 · 只读今日键鼠次数',
      curve: '最近 24 小时',
      curveHint: '每小时记一次',
      saved: '状态卡已保存',
      copied: '已复制到剪贴板',
      fail: '保存失败，请重试',
      ate: '吃得真香',
      petted: '呼噜呼噜～',
      moodHi: '今天它挺满足的',
      moodMid: '还行，就是有点想你',
      moodLow: '有点蔫，来摸摸吧',
      moodBad: '又饿又累，快管管它',
      cardTitle: '今日数值卡',
      cardWho: '这一天它这样过',
    },
    en: {
      title: 'Cat Vitals',
      sub: 'Three bars tell how its day went',
      hunger: 'Satiety',
      mood: 'Mood',
      energy: 'Energy',
      fed: 'Fed today',
      patted: 'Pets today',
      keys: 'Keys today',
      petBtn: 'Pet the cat',
      save: 'Save card',
      copy: 'Copy image',
      note: '100% local and offline · no network · only today totals',
      curve: 'Last 24 hours',
      curveHint: 'sampled hourly',
      saved: 'Card saved',
      copied: 'Copied to clipboard',
      fail: 'Save failed, try again',
      ate: 'Eating happily',
      petted: 'Purrrr~',
      moodHi: 'Pretty content today',
      moodMid: 'Okay, but missing you a bit',
      moodLow: 'A little flat, come pet it',
      moodBad: 'Hungry and tired, take care of it',
      cardTitle: 'Vitals Card',
      cardWho: 'How this day went',
    },
  };

  function t() {
    return TEXT[state.lang] || TEXT.zh;
  }

  function $(id) {
    return document.getElementById(id);
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function dayIso(d) {
    const now = d || new Date();
    const p = function (n) {
      return n < 10 ? '0' + n : '' + n;
    };
    return now.getFullYear() + '-' + p(now.getMonth() + 1) + '-' + p(now.getDate());
  }

  function hhmm(ts) {
    const d = new Date(ts);
    const p = function (n) {
      return n < 10 ? '0' + n : '' + n;
    };
    return p(d.getHours()) + ':' + p(d.getMinutes());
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

  function keysOf(day) {
    if (!day) return 0;
    if (typeof day.totalKeys === 'number') return day.totalKeys;
    if (typeof day.keys === 'number') return day.keys;
    return 0;
  }

  // ---- 1.1.0：宿主联动，让猫真做动作 / 真叫（需要 pet.react 权限，apiVersion 2）----
  const fxGate = { last: {}, count: 0, windowAt: 0 };

  function react(action, ms) {
    try {
      const api = window.KuroSkill;
      if (!api || !api.pet || typeof api.pet.react !== 'function') return;
      const now = Date.now();
      if (now - fxGate.windowAt > 60000) {
        fxGate.windowAt = now;
        fxGate.count = 0;
      }
      if (fxGate.count >= 4) return;
      if (fxGate.last[action] && now - fxGate.last[action] < 2000) return;
      fxGate.last[action] = now;
      fxGate.count += 1;
      Promise.resolve(api.pet.react(action, { durationMs: ms || 2000 })).catch(function () {});
    } catch (e) {}
  }

  function sfx(name) {
    if (!state.sfx) return;
    try {
      const api = window.KuroSkill;
      if (!api || !api.pet || typeof api.pet.playSfx !== 'function') return;
      Promise.resolve(api.pet.playSfx(name)).catch(function () {});
    } catch (e) {}
  }

  function renderSfx() {
    const btn = $('btn-sfx');
    if (btn) btn.textContent = state.sfx ? (state.lang === 'zh' ? '🔊 音效' : '🔊 Sound') : state.lang === 'zh' ? '🔇 静音' : '🔇 Muted';
  }

  function isNight(ts) {
    const h = new Date(ts).getHours();
    return h >= 0 && h < 7;
  }

  function advance(now) {
    if (!state.lastAt) {
      state.lastAt = now;
      return;
    }
    let dtMin = (now - state.lastAt) / 60000;
    if (dtMin <= 0) return;
    if (dtMin > 60) dtMin = 60;

    state.hunger -= HUNGER_PER_MIN * dtMin;
    state.energy -= ENERGY_PER_MIN * dtMin;

    const weak = state.hunger < 35 || state.energy < 25;
    state.mood -= MOOD_PER_MIN * dtMin * (weak ? 1.5 : 1);

    const idleMin = state.lastKeyAt ? (now - state.lastKeyAt) / 60000 : 999;
    if (idleMin >= IDLE_REST_MIN) {
      const rate = isNight(now) ? NIGHT_ENERGY_PER_MIN : REST_ENERGY_PER_MIN;
      state.energy += rate * dtMin;
    }

    state.hunger = clamp(state.hunger, 0, 100);
    state.mood = clamp(state.mood, 0, 100);
    state.energy = clamp(state.energy, 0, 100);
    state.lastAt = now;
  }

  function applyKeys(delta, now) {
    if (delta <= 0) return;
    const cap = delta > 4000 ? 4000 : delta;
    state.hunger += KEY_HUNGER * cap;
    const sessionMin = state.sessionStart ? (now - state.sessionStart) / 60000 : 0;
    const moodGain = sessionMin > SESSION_MOOD_LIMIT_MIN ? KEY_MOOD * 0.5 : KEY_MOOD;
    state.mood += moodGain * cap;
    state.energy += KEY_ENERGY * cap;
    state.hunger = clamp(state.hunger, 0, 100);
    state.mood = clamp(state.mood, 0, 100);
    state.energy = clamp(state.energy, 0, 100);
    state.lastKeyAt = now;
    if (!state.sessionStart || (now - state.sessionStart) / 60000 > SESSION_MOOD_LIMIT_MIN) {
      state.sessionStart = now;
    }
  }

  function pushSample(now) {
    state.history.push({
      at: now,
      label: hhmm(now),
      h: Math.round(state.hunger * 10) / 10,
      m: Math.round(state.mood * 10) / 10,
      e: Math.round(state.energy * 10) / 10,
    });
    if (state.history.length > 24) state.history.shift();
    state.lastSample = now;
  }

  function moodLine() {
    const tx = t();
    const h = state.hunger;
    const m = state.mood;
    const e = state.energy;
    if (h < 25 || e < 20) return tx.moodBad;
    if (m < 45) return tx.moodLow;
    if (m < 75) return tx.moodMid;
    return tx.moodHi;
  }

  function setBar(name, value) {
    const bar = $('bar-' + name);
    const val = $('val-' + name);
    if (bar) bar.style.width = clamp(value, 0, 100).toFixed(1) + '%';
    if (val) val.textContent = Math.round(value);
  }

  function render() {
    setBar('hunger', state.hunger);
    setBar('mood', state.mood);
    setBar('energy', state.energy);
    const line = $('mood-line');
    if (line) line.textContent = moodLine();
    const fed = $('fed');
    if (fed) fed.textContent = state.fed;
    const patted = $('patted');
    if (patted) patted.textContent = state.patted;
    const keys = $('keys');
    if (keys) keys.textContent = state.lastKeys;
    renderSfx();
    renderCurve();
  }

  function renderCurve() {
    const W = 420;
    const H = 150;
    const pad = 8;
    const items = state.history;
    const map = [
      ['line-hunger', 'h'],
      ['line-mood', 'm'],
      ['line-energy', 'e'],
    ];
    for (let k = 0; k < map.length; k++) {
      const el = $(map[k][0]);
      if (!el) continue;
      const field = map[k][1];
      let pts = '';
      if (items.length === 0) {
        pts = '0,' + (H - pad) + ' ' + W + ',' + (H - pad);
      } else if (items.length === 1) {
        const y = H - pad - (items[0][field] / 100) * (H - pad * 2);
        pts = '0,' + y + ' ' + W + ',' + y;
      } else {
        for (let i = 0; i < items.length; i++) {
          const x = (i / (items.length - 1)) * W;
          const y = H - pad - (items[i][field] / 100) * (H - pad * 2);
          pts += (i === 0 ? '' : ' ') + x.toFixed(1) + ',' + y.toFixed(1);
        }
      }
      el.setAttribute('points', pts);
    }
  }

  function renderLabels() {
    const tx = t();
    const title = $('title');
    if (title) {
      title.textContent =
        state.catMeta && state.catMeta.catName
          ? state.catMeta.catName + (state.lang === 'zh' ? ' 的数值面板' : ' Vitals')
          : tx.title;
    }
    const sub = $('sub');
    if (sub) sub.textContent = tx.sub;
    const lh = $('label-hunger');
    if (lh) lh.textContent = tx.hunger;
    const lm = $('label-mood');
    if (lm) lm.textContent = tx.mood;
    const le = $('label-energy');
    if (le) le.textContent = tx.energy;
    const petBtn = $('btn-pet');
    if (petBtn) petBtn.textContent = tx.petBtn;
    const save = $('btn-png');
    if (save) save.textContent = tx.save;
    const copy = $('btn-copy');
    if (copy) copy.textContent = tx.copy;
    const note = document.querySelector('.note');
    if (note) note.textContent = tx.note;
    const curveLabel = $('curve-label');
    if (curveLabel) curveLabel.textContent = tx.curve;
    const curveHint = $('curve-hint');
    if (curveHint) curveHint.textContent = tx.curveHint;
    const empties = document.querySelectorAll('.stat span');
    if (empties.length >= 3) {
      empties[0].textContent = tx.fed;
      empties[1].textContent = tx.patted;
      empties[2].textContent = tx.keys;
    }
    const chips = document.querySelectorAll('.chip');
    for (let i = 0; i < chips.length; i++) {
      const key = chips[i].getAttribute('data-food');
      if (key && FOODS[key]) {
        chips[i].textContent = state.lang === 'zh' ? FOODS[key].name : FOODS[key].nameEn;
        if (key === state.food) chips[i].classList.add('is-on');
        else chips[i].classList.remove('is-on');
      }
    }
  }

  function persist() {
    if (!state.api || !state.api.storage) return;
    const payload = {
      hunger: state.hunger,
      mood: state.mood,
      energy: state.energy,
      lastAt: state.lastAt,
      lastKeys: state.lastKeys,
      lastKeyAt: state.lastKeyAt,
      sessionStart: state.sessionStart,
      fed: state.fed,
      patted: state.patted,
      dayKey: state.dayKey,
      history: state.history.slice(-24),
      lastSample: state.lastSample,
      food: state.food,
      sfx: state.sfx,
    };
    try {
      state.api.storage.set(KEY, payload);
    } catch (e) {}
  }

  function applyStored(saved) {
    if (!saved || typeof saved !== 'object') {
      state.dayKey = dayIso();
      state.lastAt = Date.now();
      state.lastKeyAt = Date.now();
      pushSample(state.lastAt);
      return;
    }
    state.hunger = typeof saved.hunger === 'number' ? clamp(saved.hunger, 0, 100) : 100;
    state.mood = typeof saved.mood === 'number' ? clamp(saved.mood, 0, 100) : 100;
    state.energy = typeof saved.energy === 'number' ? clamp(saved.energy, 0, 100) : 100;
    state.lastAt = typeof saved.lastAt === 'number' ? saved.lastAt : Date.now();
    state.lastKeys = typeof saved.lastKeys === 'number' ? saved.lastKeys : 0;
    state.lastKeyAt = typeof saved.lastKeyAt === 'number' ? saved.lastKeyAt : Date.now();
    state.sessionStart = typeof saved.sessionStart === 'number' ? saved.sessionStart : 0;
    state.fed = typeof saved.fed === 'number' ? saved.fed : 0;
    state.patted = typeof saved.patted === 'number' ? saved.patted : 0;
    state.dayKey = typeof saved.dayKey === 'string' && saved.dayKey ? saved.dayKey : dayIso();
    state.history = Array.isArray(saved.history) ? saved.history.slice(-24) : [];
    state.lastSample = typeof saved.lastSample === 'number' ? saved.lastSample : 0;
    state.food = typeof saved.food === 'string' && FOODS[saved.food] ? saved.food : 'fish';
    if (saved.sfx === false) state.sfx = false;
    rollDay();
  }

  function rollDay() {
    const today = dayIso();
    if (state.dayKey !== today) {
      state.dayKey = today;
      state.fed = 0;
      state.patted = 0;
      state.lastSample = 0;
    }
  }

  const FOOD_FX = {
    fish: { action: 'groom', sound: 'meow', ms: 2500 },
    can: { action: 'knead', sound: 'click', ms: 2500 },
    pudding: { action: 'happy', sound: 'chime', ms: 2000 },
  };

  function feed(foodKey) {
    const food = FOODS[foodKey] || FOODS.fish;
    state.hunger = clamp(state.hunger + food.hunger, 0, 100);
    state.mood = clamp(state.mood + food.mood, 0, 100);
    state.fed += 1;
    const fx = FOOD_FX[foodKey] || FOOD_FX.fish;
    react(fx.action, fx.ms);
    sfx(fx.sound);
    showToast((state.lang === 'zh' ? '吃到' : 'Had ') + (state.lang === 'zh' ? food.name : food.nameEn) + (state.lang === 'zh' ? '了，真香' : ''));
    render();
    persist();
  }

  function pet() {
    state.mood = clamp(state.mood + 6, 0, 100);
    state.energy = clamp(state.energy + 1, 0, 100);
    state.patted += 1;
    react('purr', 3000);
    sfx('purr');
    showToast(t().petted);
    render();
    persist();
  }

  function tick() {
    const now = Date.now();
    rollDay();
    advance(now);
    if (!state.lastSample || now - state.lastSample >= SAMPLE_MS) {
      pushSample(now);
    }
    if (now - state.pollAt > 60000) {
      state.pollAt = now;
      pullActivity(now);
    }
    checkVitals();
    render();
  }

  // 状态首破阈值 / 从低谷回暖时，让猫做一个对应的小动作
  function checkVitals() {
    if (state.hunger < 25) {
      if (!state.lowHunger) {
        state.lowHunger = true;
        react('doze', 3000);
        sfx('meow');
      }
    } else if (state.hunger >= 40) {
      state.lowHunger = false;
    }

    if (state.energy < 20) {
      if (!state.lowEnergy) {
        state.lowEnergy = true;
        react('yawn', 2500);
        sfx('click');
      }
    } else if (state.energy >= 35) {
      state.lowEnergy = false;
    }

    if (state.mood < 30) {
      state.moodDip = true;
    } else if (state.mood >= 90 && state.moodDip) {
      state.moodDip = false;
      react('slow_blink', 2000);
      sfx('purr');
    }
  }

  function pullActivity(now) {
    const api = state.api;
    if (!api || !api.activity || typeof api.activity.getDay !== 'function') return;
    api.activity
      .getDay(dayIso())
      .then(function (day) {
        const total = keysOf(day);
        const delta = total - state.lastKeys;
        if (delta > 0) applyKeys(delta, now);
        if (total > state.lastKeys) state.lastKeys = total;
        render();
        persist();
      })
      .catch(function () {});
  }

  function bind() {
    const foods = document.querySelectorAll('.chip');
    for (let i = 0; i < foods.length; i++) {
      foods[i].addEventListener('click', function (ev) {
        const key = ev.currentTarget.getAttribute('data-food');
        if (!key) return;
        state.food = key;
        renderLabels();
        feed(key);
      });
    }
    const petBtn = $('btn-pet');
    if (petBtn) petBtn.addEventListener('click', pet);
    const saveBtn = $('btn-png');
    if (saveBtn) saveBtn.addEventListener('click', onSave);
    const copyBtn = $('btn-copy');
    if (copyBtn) copyBtn.addEventListener('click', onCopy);
    const sfxBtn = $('btn-sfx');
    if (sfxBtn)
      sfxBtn.addEventListener('click', function () {
        state.sfx = !state.sfx;
        renderSfx();
        persist();
        if (state.sfx) sfx('click');
      });
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + r, r);
    ctx.lineTo(x + w, y + h - r);
    ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
    ctx.lineTo(x + r, y + h);
    ctx.arcTo(x, y + h, x, y + h - r, r);
    ctx.lineTo(x, y + r);
    ctx.arcTo(x, y, x + r, y, r);
    ctx.closePath();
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

  function bar(ctx, x, y, w, h, pct, color) {
    ctx.fillStyle = 'rgba(122,94,168,0.1)';
    roundRect(ctx, x, y, w, h, h / 2);
    ctx.fill();
    const fw = Math.max(h, w * (clamp(pct, 0, 100) / 100));
    ctx.fillStyle = color;
    roundRect(ctx, x, y, fw, h, h / 2);
    ctx.fill();
  }

  async function buildCard() {
    const tx = t();
    const canvas = document.createElement('canvas');
    canvas.width = 720;
    canvas.height = 900;
    const ctx = canvas.getContext('2d');

    const bg = ctx.createLinearGradient(0, 0, 720, 900);
    bg.addColorStop(0, '#fff8f0');
    bg.addColorStop(0.55, '#f7f1fc');
    bg.addColorStop(1, '#eef1fb');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 720, 900);

    ctx.fillStyle = 'rgba(255,255,255,0.94)';
    roundRect(ctx, 40, 40, 640, 820, 34);
    ctx.fill();
    ctx.strokeStyle = 'rgba(122,94,168,0.16)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#7a5ea8';
    ctx.font = '600 20px sans-serif';
    ctx.fillText('KCS-CAT-VITALS', 76, 96);

    ctx.fillStyle = '#2f2540';
    ctx.font = '700 40px sans-serif';
    ctx.fillText(tx.cardTitle, 76, 152);

    ctx.fillStyle = '#9a90a6';
    ctx.font = '400 19px sans-serif';
    const who = state.catMeta && state.catMeta.catName ? tx.cardWho + ' · ' + state.catMeta.catName : tx.cardWho;
    ctx.fillText(who, 76, 188);

    const catBox = 300;
    const catX = 356;
    const catY = 214;
    ctx.save();
    roundRect(ctx, catX, catY, catBox, catBox, 26);
    ctx.clip();
    const img = await loadCatImage();
    if (img) {
      const sc = Math.min(catBox / img.width, catBox / img.height) * 0.94;
      const w = img.width * sc;
      const h = img.height * sc;
      ctx.drawImage(img, catX + (catBox - w) / 2, catY + (catBox - h) / 2, w, h);
    } else {
      ctx.fillStyle = '#f4eefc';
      ctx.fillRect(catX, catY, catBox, catBox);
      ctx.font = '900 110px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#c9a6e6';
      ctx.fillText('🐾', catX + catBox / 2, catY + catBox / 2 + 36);
      ctx.textAlign = 'left';
    }
    ctx.restore();

    const rows = [
      [tx.hunger, state.hunger, 'rgba(240,160,90,0.95)'],
      [tx.mood, state.mood, 'rgba(224,104,138,0.95)'],
      [tx.energy, state.energy, 'rgba(90,168,220,0.95)'],
    ];
    let y = 300;
    for (let i = 0; i < rows.length; i++) {
      ctx.fillStyle = '#4a3d5c';
      ctx.font = '600 20px sans-serif';
      ctx.fillText(rows[i][0], 76, y + 18);
      bar(ctx, 76, y + 30, 380, 14, rows[i][1], rows[i][2]);
      ctx.fillStyle = '#2f2540';
      ctx.font = '700 26px sans-serif';
      ctx.fillText('' + Math.round(rows[i][1]), 486, y + 44);
      y += 74;
    }

    ctx.strokeStyle = 'rgba(122,94,168,0.18)';
    ctx.beginPath();
    ctx.moveTo(76, 566);
    ctx.lineTo(644, 566);
    ctx.stroke();

    const stats = [
      ['' + state.fed, tx.fed],
      ['' + state.patted, tx.patted],
      ['' + state.lastKeys, tx.keys],
    ];
    for (let i = 0; i < stats.length; i++) {
      const sx = 76 + i * 190;
      ctx.fillStyle = '#2f2540';
      ctx.font = '700 40px sans-serif';
      ctx.fillText(stats[i][0], sx, 616);
      ctx.fillStyle = '#9a90a6';
      ctx.font = '400 17px sans-serif';
      ctx.fillText(stats[i][1], sx, 644);
    }

    ctx.fillStyle = '#7a5ea8';
    ctx.font = '400 18px sans-serif';
    ctx.fillText(moodLine(), 76, 700);

    ctx.fillStyle = '#a397b8';
    ctx.font = '400 16px sans-serif';
    ctx.fillText(tx.note, 76, 790);
    ctx.fillText('KuroCat Skills · MIT', 76, 818);

    return canvas.toDataURL('image/png');
  }

  async function onSave() {
    try {
      const dataUrl = await buildCard();
      if (window.KuroSkill && window.KuroSkill.image && typeof window.KuroSkill.image.savePng === 'function') {
        await window.KuroSkill.image.savePng(dataUrl, 'kurocat-vitals-' + dayIso() + '.png');
      }
      showToast(t().saved);
    } catch (e) {
      showToast(t().fail);
    }
  }

  async function onCopy() {
    try {
      const dataUrl = await buildCard();
      if (window.KuroSkill && window.KuroSkill.image && typeof window.KuroSkill.image.copyPng === 'function') {
        await window.KuroSkill.image.copyPng(dataUrl);
      }
      showToast(t().copied);
    } catch (e) {
      showToast(t().fail);
    }
  }

  async function init() {
    state.lastAt = Date.now();
    state.lastKeyAt = Date.now();
    state.dayKey = dayIso();
    bind();
    render();

    const api = window.KuroSkill;
    state.api = api || null;
    if (!api) {
      state.ready = true;
      pushSample(state.lastAt);
      render();
      return;
    }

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
      if (api.storage && typeof api.storage.get === 'function') {
        const saved = await api.storage.get(KEY);
        applyStored(saved);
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

    try {
      if (typeof api.on === 'function') {
        api.on('activity-tick', function (payload) {
          const now = Date.now();
          const total = keysOf(payload);
          if (total > 0) {
            const delta = total - state.lastKeys;
            if (delta > 0) applyKeys(delta, now);
            if (total > state.lastKeys) state.lastKeys = total;
          }
          render();
          persist();
        });
      }
    } catch (e) {}

    pullActivity(Date.now());

    state.ready = true;
    renderLabels();
    render();
    state.timer = setInterval(tick, TICK_MS);
    persist();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
