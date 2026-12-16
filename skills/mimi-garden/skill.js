/*
 * 咪咪菜园 · Mimi's Veggie Garden
 * KuroCat desktop skill (KCS-MIMI-GARDEN) · MIT License
 * 作者：长弓玄
 *
 * 100% 纯本地离线：无网络请求、无外部脚本样式、不读取任何按键内容。
 * 仅通过 window.KuroSkill 白名单接口读取：每小时键鼠次数（数字）、猫咪快照、猫咪名称、
 * 64 KB 隔离存储、PNG 导出。
 */
(function () {
  'use strict';

  var STORE_KEY = 'mimi-garden';
  var COOLDOWN = 0.85;
  var COST = { loosen: 8, water: 8, bugs: 10 };
  var BASE = { loosen: 11, water: 12, bugs: 13 };
  var REGEN_IDLE = 2.6;
  var REGEN_WORK = 1.0;
  var KEY_TO_STAMINA = 0.35;
  var WORK_BONUS = 1.12;
  var DECAY = { soil: 1.1, water: 1.4, bugs: 0.9 };
  var GROW_GOOD = 0.42;
  var GROW_POOR = 0.13;

  var VEGS = [
    { key: 'catgrass', zh: '猫草', en: 'Cat Grass', emoji: '🌿', goal: 90,
      zhLine: '自家种的猫草，猫咪可以放心啃两口。', enLine: 'Home-grown cat grass your cat may nibble freely.' },
    { key: 'cabbage', zh: '大白菜', en: 'Napa Cabbage', emoji: '🥬', goal: 115,
      zhLine: '叶片一层层抱心，抱得比猫还紧。', enLine: 'Layers hugging tight, tighter than your cat does.' },
    { key: 'carrot', zh: '胡萝卜', en: 'Carrot', emoji: '🥕', goal: 110,
      zhLine: '拔出来那一刻，土里还带着一点甜味。', enLine: 'Fresh out of the soil, still sweet and crunchy.' },
    { key: 'cucumber', zh: '黄瓜', en: 'Cucumber', emoji: '🥒', goal: 105,
      zhLine: '脆生生一根，猫尾巴扫一下就想咬。', enLine: 'Crisp and cool, one tail swish away from a bite.' },
    { key: 'broccoli', zh: '西兰花', en: 'Broccoli', emoji: '🥦', goal: 120,
      zhLine: '像一小棵绿色的树，猫咪绕着闻了三圈。', enLine: 'A tiny green tree your cat circled three times.' },
    { key: 'pumpkin', zh: '南瓜', en: 'Pumpkin', emoji: '🎃', goal: 140,
      zhLine: '沉甸甸一整个，够炖两锅汤。', enLine: 'Hefty and round, enough for two pots of soup.' },
    { key: 'tomato', zh: '番茄', en: 'Tomato', emoji: '🍅', goal: 108,
      zhLine: '皮薄汁多，摘下来就能直接吃。', enLine: 'Thin skin, juicy flesh, ready to eat on the spot.' },
    { key: 'strawberry', zh: '草莓', en: 'Strawberry', emoji: '🍓', goal: 125,
      zhLine: '红得发亮，猫咪盯了很久也没下口。', enLine: 'Glossy red; your cat stared long and finally resisted.' },
    { key: 'corn', zh: '玉米', en: 'Corn', emoji: '🌽', goal: 130,
      zhLine: '掰开叶子，一排排小牙整齐站好。', enLine: 'Peel the husk and rows of neat little teeth appear.' },
    { key: 'eggplant', zh: '茄子', en: 'Eggplant', emoji: '🍆', goal: 118,
      zhLine: '紫得发亮，像刚上过蜡。', enLine: 'Purple and glossy, as if freshly waxed.' },
    { key: 'watermelon', zh: '西瓜', en: 'Watermelon', emoji: '🍉', goal: 145,
      zhLine: '瓜藤下藏了一整个夏天。', enLine: 'A whole summer tucked under the vine.' },
    { key: 'chili', zh: '朝天椒', en: 'Chili', emoji: '🌶️', goal: 100,
      zhLine: '小小一颗，别让猫咪偷尝。', enLine: 'Tiny but fierce — keep it from your cat.' }
  ];

  var RARITY = {
    normal: { key: 'normal', rate: '81%', cls: '', zh: '普通', en: 'Normal' },
    giant: { key: 'giant', rate: '16%', cls: 'is-giant', zh: '超大', en: 'Giant' },
    glowing: { key: 'glowing', rate: '3%', cls: 'is-glowing', zh: '发光', en: 'Glowing' }
  };

  var STAGES = [
    { at: 0, zh: '播种', en: 'Sown' },
    { at: 0.12, zh: '发芽', en: 'Sprouting' },
    { at: 0.35, zh: '幼苗', en: 'Seedling' },
    { at: 0.6, zh: '成株', en: 'Growing' },
    { at: 0.85, zh: '结果', en: 'Fruiting' },
    { at: 1, zh: '成熟', en: 'Ripe' }
  ];

  var TXT = {
    zh: {
      title: '咪咪菜园',
      sub: '猫咪掏出一个花盆，替你种一盆菜 · 一轮 1~3 分钟',
      modeIdle: '🐟 摸鱼模式',
      modeWork: '⌨️ 工作模式',
      hintIdle: '摸鱼模式：体力靠自己慢慢回，纯粹陪猫晒太阳',
      hintWork: '工作模式：你真实的键鼠活跃度换成体力，生长额外 +12%',
      empty: '还没播种',
      emptyStage: '选一颗种子开始',
      growth: '生长',
      soil: '土壤', water: '水分', bugs: '虫害', stamina: '体力',
      loosen: '松土', waterAct: '浇水', bugsAct: '抓虫',
      pickSeed: '选种子', allOpen: '12 种蔬菜全部开放',
      codex: '菜园图鉴',
      copy: '复制分享图', save: '保存 PNG', reset: '重置', resetAgain: '再点一次',
      privacy: '🔒 纯本地 · 零联网 · 不记录按键',
      source: '开源代码 ↗',
      harvestBtn: '🧺 收菜 · 猫咪等你摘',
      noSeed: '先挑一颗种子播下去吧～',
      noStamina: '体力不够了，切到工作模式敲几个字就回血',
      matureTip: '熟啦！可以收菜了',
      harvested: '收获完成',
      harvestTitle: '收获成功',
      odds: '公示概率：普通 81% · 超大 16% · 发光 3%',
      again: '再种一盆', saveCard: '存成分享图',
      totalLine: '累计收获 {h} 盆 · 超大 {g} · 发光 {l}',
      codexLine: '{f} / {t}',
      posterHarvest: '累计收获',
      posterCodex: '图鉴进度',
      posterRare: '稀有记录',
      posterFoot: '100% 本地离线 · 零网络请求',
      copied: '已复制到剪贴板', saved: '已保存：{p}',
      needSeed: '先种一盆再导出吧',
      noHost: '请在 KuroCat 客户端内使用导出功能',
      resetDone: '图鉴已清空',
      tipsOn: ['今天种点什么好呢～', '土有点松啦', '咕噜…再浇一点', '有虫子！看我爪'],
      tipsRipe: ['熟啦！可以收菜了～', '快来摘，我守着'],
      tipsHarvest: ['这一盆归你，喵', '又收一盆，记上了']
    },
    en: {
      title: 'Mimi\'s Veggie Garden',
      sub: 'Your cat digs out a pot and tends a crop · 1–3 min a round',
      modeIdle: '🐟 Idle mode',
      modeWork: '⌨️ Work mode',
      hintIdle: 'Idle: stamina regenerates with time, pure sunbathing with your cat',
      hintWork: 'Work: real key & click activity becomes stamina, +12% growth',
      empty: 'Nothing planted',
      emptyStage: 'Pick a seed to begin',
      growth: 'Growth',
      soil: 'Soil', water: 'Water', bugs: 'Bugs', stamina: 'Stamina',
      loosen: 'Loosen', waterAct: 'Water', bugsAct: 'De-bug',
      pickSeed: 'Seeds', allOpen: 'All 12 crops unlocked',
      codex: 'Garden codex',
      copy: 'Copy card', save: 'Save PNG', reset: 'Reset', resetAgain: 'Tap again',
      privacy: '🔒 Local only · no network · no key content',
      source: 'Source ↗',
      harvestBtn: '🧺 Harvest · your cat is waiting',
      noSeed: 'Pick a seed and plant it first~',
      noStamina: 'Out of stamina — switch to Work mode and type a few words',
      matureTip: 'Ripe! Time to harvest',
      harvested: 'Harvested',
      harvestTitle: 'Harvest!',
      odds: 'Published odds: Normal 81% · Giant 16% · Glowing 3%',
      again: 'Plant another', saveCard: 'Save as card',
      totalLine: '{h} harvests · {g} giant · {l} glowing',
      codexLine: '{f} / {t}',
      posterHarvest: 'Total harvest',
      posterCodex: 'Codex',
      posterRare: 'Rare finds',
      posterFoot: '100% local & offline · zero network requests',
      copied: 'Copied to clipboard', saved: 'Saved: {p}',
      needSeed: 'Harvest one crop before exporting',
      noHost: 'Please export inside the KuroCat client',
      resetDone: 'Codex cleared',
      tipsOn: ['What shall we plant today~', 'Soil is a bit loose', 'Purr… a little more water', 'Bugs! Watch my paws'],
      tipsRipe: ['Ripe! Ready to harvest~', 'Come pick it, I\'ll guard'],
      tipsHarvest: ['This one is yours, meow', 'Another one, logged it']
    }
  };

  var state = {
    lang: 'zh',
    catName: '',
    catUrl: '',
    mode: 'idle',
    game: null,
    stamina: 60,
    cooldown: 0,
    codex: {},
    totals: { h: 0, g: 0, l: 0 },
    last: null,
    plantHidden: false,
    ready: false,
    demo: false,
    todayTotal: 0,
    lastTick: 0,
    bubbleTimer: 0,
    resetArmed: false,
    resetTimer: 0
  };

  var host = null;

  function $(id) {
    return document.getElementById(id);
  }

  function clamp(v, min, max) {
    return v < min ? min : (v > max ? max : v);
  }

  function t(key) {
    var pack = TXT[state.lang] || TXT.zh;
    return pack[key] !== undefined ? pack[key] : TXT.zh[key];
  }

  function fill(tpl, map) {
    var out = tpl;
    for (var k in map) {
      if (Object.prototype.hasOwnProperty.call(map, k)) {
        out = out.split('{' + k + '}').join(map[k]);
      }
    }
    return out;
  }

  function vegOf(key) {
    for (var i = 0; i < VEGS.length; i++) {
      if (VEGS[i].key === key) return VEGS[i];
    }
    return null;
  }

  function goalOf(key) {
    var v = vegOf(key);
    return v ? v.goal : 110;
  }

  function pad2(n) {
    return n < 10 ? '0' + n : '' + n;
  }

  function todayIso() {
    var d = new Date();
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  function toast(msg) {
    var el = $('toast');
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toast._tm);
    toast._tm = setTimeout(function () {
      el.hidden = true;
    }, 2200);
  }

  function say(msg) {
    var el = $('cat-bubble');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(state.bubbleTimer);
    state.bubbleTimer = setTimeout(function () {
      el.classList.remove('show');
    }, 2600);
  }

  function pick(list) {
    return list[Math.floor(Math.random() * list.length)];
  }

  /* ---------------- 图鉴与存档 ---------------- */

  function loadSaved(data) {
    if (!data || typeof data !== 'object') return;
    if (data.mode === 'work' || data.mode === 'idle') state.mode = data.mode;
    if (data.codex && typeof data.codex === 'object') {
      var clean = {};
      for (var i = 0; i < VEGS.length; i++) {
        var c = data.codex[VEGS[i].key];
        if (c && typeof c === 'object') {
          clean[VEGS[i].key] = {
            n: Math.max(0, Number(c.n) || 0),
            g: Math.max(0, Number(c.g) || 0),
            l: Math.max(0, Number(c.l) || 0)
          };
        }
      }
      state.codex = clean;
    }
    if (data.totals && typeof data.totals === 'object') {
      state.totals = {
        h: Math.max(0, Number(data.totals.h) || 0),
        g: Math.max(0, Number(data.totals.g) || 0),
        l: Math.max(0, Number(data.totals.l) || 0)
      };
    }
  }

  function persist() {
    if (!host || !host.storage || typeof host.storage.set !== 'function') return;
    host.storage.set(STORE_KEY, {
      v: 1,
      mode: state.mode,
      codex: state.codex,
      totals: state.totals
    }).catch(function () {});
  }

  function codexFound() {
    var n = 0;
    for (var i = 0; i < VEGS.length; i++) {
      if (state.codex[VEGS[i].key] && state.codex[VEGS[i].key].n > 0) n += 1;
    }
    return n;
  }

  /* ---------------- 界面渲染 ---------------- */

  function renderSeeds() {
    var grid = $('seed-grid');
    if (!grid) return;
    grid.innerHTML = '';
    for (var i = 0; i < VEGS.length; i++) {
      var v = VEGS[i];
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'seed-chip';
      btn.setAttribute('data-veg', v.key);
      if (state.game && state.game.vegKey === v.key) btn.className += ' active';

      var em = document.createElement('span');
      em.className = 'seed-emoji';
      em.textContent = v.emoji;

      var nm = document.createElement('span');
      nm.className = 'seed-name';
      nm.textContent = state.lang === 'en' ? v.en : v.zh;

      btn.appendChild(em);
      btn.appendChild(nm);
      btn.addEventListener('click', function (ev) {
        var key = ev.currentTarget.getAttribute('data-veg');
        if (key) plantSeed(key);
      });
      grid.appendChild(btn);
    }
  }

  function renderCodex() {
    var grid = $('codex-grid');
    if (!grid) return;
    grid.innerHTML = '';
    for (var i = 0; i < VEGS.length; i++) {
      var v = VEGS[i];
      var rec = state.codex[v.key] || { n: 0, g: 0, l: 0 };
      var cell = document.createElement('div');
      cell.className = 'codex-cell' + (rec.n > 0 ? ' is-found' : ' is-locked');

      var em = document.createElement('span');
      em.className = 'codex-emoji';
      em.textContent = v.emoji;

      var cnt = document.createElement('span');
      cnt.className = 'codex-count';
      cnt.textContent = rec.n > 0 ? '×' + rec.n : '—';

      cell.appendChild(em);
      cell.appendChild(cnt);

      if (rec.l > 0 || rec.g > 0) {
        var mark = document.createElement('span');
        mark.className = 'codex-mark';
        mark.textContent = rec.l > 0 ? '✨' : '⭐';
        cell.appendChild(mark);
      }
      cell.title = (state.lang === 'en' ? v.en : v.zh) + ' · ' + rec.n;
      grid.appendChild(cell);
    }

    var tag = $('codex-tag');
    if (tag) tag.textContent = fill(t('codexLine'), { f: codexFound(), t: VEGS.length });
    var line = $('stat-line');
    if (line) {
      line.textContent = fill(t('totalLine'), {
        h: state.totals.h, g: state.totals.g, l: state.totals.l
      });
    }
  }

  function stageIndex(ratio) {
    var idx = 0;
    for (var i = 0; i < STAGES.length; i++) {
      if (ratio >= STAGES[i].at) idx = i;
    }
    return idx;
  }

  function plantGlyph(g) {
    var ratio = g.progress / goalOf(g.vegKey);
    var veg = vegOf(g.vegKey);
    if (g.mature) return { glyph: veg ? veg.emoji : '🌱', size: 62 };
    if (ratio < 0.12) return { glyph: '🌰', size: 24 };
    if (ratio < 0.35) return { glyph: '🌱', size: 30 };
    if (ratio < 0.6) return { glyph: '🌱', size: 40 };
    if (ratio < 0.85) return { glyph: '🌿', size: 48 };
    return { glyph: veg ? veg.emoji : '🌿', size: 52 };
  }

  function paint() {
    var g = state.game;
    var plantEl = $('plant');
    var barGrowth = $('bar-growth');
    var barSoil = $('bar-soil');
    var barWater = $('bar-water');
    var barBugs = $('bar-bugs');
    var barStamina = $('bar-stamina');
    var soilFill = $('soil-fill');
    var vegName = $('veg-name');
    var vegStage = $('veg-stage');
    var caption = $('growth-caption');
    var staminaNum = $('stamina-num');

    var potWrap = document.querySelector('.pot-wrap');
    if (potWrap) potWrap.classList.toggle('is-empty', !g);

    if (g) {
      var veg = vegOf(g.vegKey);
      var goal = goalOf(g.vegKey);
      var ratio = clamp(g.progress / goal, 0, 1);
      var glyph = plantGlyph(g);
      if (plantEl) {
        plantEl.textContent = glyph.glyph;
        plantEl.style.fontSize = glyph.size + 'px';
        var cls = 'plant';
        if (state.plantHidden) cls += ' is-hidden';
        if (g.mature && g.rarity === 'giant') cls += ' is-giant';
        if (g.mature && g.rarity === 'glowing') cls += ' is-glowing';
        plantEl.className = cls;
      }
      if (vegName) vegName.textContent = state.lang === 'en' ? veg.en : veg.zh;
      if (vegStage) {
        var si = g.mature ? STAGES.length - 1 : stageIndex(ratio);
        vegStage.textContent = state.lang === 'en' ? STAGES[si].en : STAGES[si].zh;
      }
      if (barGrowth) barGrowth.style.width = (ratio * 100).toFixed(1) + '%';
      if (caption) caption.textContent = t('growth') + ' ' + Math.round(ratio * 100) + '%';
      if (barSoil) barSoil.style.width = g.soil.toFixed(0) + '%';
      if (barWater) barWater.style.width = g.water.toFixed(0) + '%';
      if (barBugs) barBugs.style.width = g.bugs.toFixed(0) + '%';
      if (soilFill) soilFill.style.opacity = (0.55 + (g.water / 100) * 0.45).toFixed(2);
    } else {
      if (plantEl) {
        plantEl.textContent = '🌱';
        plantEl.style.fontSize = '30px';
        plantEl.className = 'plant';
      }
      if (vegName) vegName.textContent = t('empty');
      if (vegStage) vegStage.textContent = t('emptyStage');
      if (barGrowth) barGrowth.style.width = '0%';
      if (caption) caption.textContent = t('growth') + ' 0%';
      if (barSoil) barSoil.style.width = '0%';
      if (barWater) barWater.style.width = '0%';
      if (barBugs) barBugs.style.width = '0%';
      if (soilFill) soilFill.style.opacity = '0.7';
    }

    if (barStamina) barStamina.style.width = state.stamina.toFixed(0) + '%';
    if (staminaNum) staminaNum.textContent = Math.round(state.stamina);

    var blocked = !g || g.mature || state.cooldown > 0;
    setActState('act-loosen', 'loosen', blocked, g && g.soil < 35);
    setActState('act-water', 'water', blocked, g && g.water < 35);
    setActState('act-bugs', 'bugs', blocked, g && g.bugs > 60);

    var harvestBtn = $('btn-harvest');
    if (harvestBtn) harvestBtn.hidden = !(g && g.mature && !g.harvested);

    var canExport = !!state.last;
    var c1 = $('btn-copy');
    var c2 = $('btn-save');
    if (c1) c1.disabled = !canExport;
    if (c2) c2.disabled = !canExport;
  }

  function setActState(id, kind, blocked, urgent) {
    var btn = $(id);
    if (!btn) return;
    btn.disabled = !!(blocked || state.stamina < COST[kind]);
    if (urgent) btn.classList.add('is-urgent');
    else btn.classList.remove('is-urgent');
  }

  function renderModes() {
    var idle = $('mode-idle');
    var work = $('mode-work');
    if (idle) idle.className = 'mode-btn' + (state.mode === 'idle' ? ' active' : '');
    if (work) work.className = 'mode-btn' + (state.mode === 'work' ? ' active' : '');
    var hint = $('mode-hint');
    if (hint) hint.textContent = state.mode === 'work' ? t('hintWork') : t('hintIdle');
  }

  function applyLang() {
    var map = {
      'garden-title': t('title'),
      'garden-sub': t('sub'),
      'mode-idle': t('modeIdle'),
      'mode-work': t('modeWork'),
      'need-label-soil': t('soil'),
      'need-label-water': t('water'),
      'need-label-bugs': t('bugs'),
      'stamina-label': t('stamina'),
      'act-loosen-text': t('loosen'),
      'act-water-text': t('waterAct'),
      'act-bugs-text': t('bugsAct'),
      'seed-title': t('pickSeed'),
      'seed-tag': t('allOpen'),
      'codex-title': t('codex'),
      'btn-copy': t('copy'),
      'btn-save': t('save'),
      'privacy-pill': t('privacy'),
      'btn-source': t('source'),
      'btn-harvest': t('harvestBtn'),
      'btn-again': t('again'),
      'btn-harvest-png': t('saveCard'),
      'harvest-odds': t('odds')
    };
    for (var id in map) {
      if (Object.prototype.hasOwnProperty.call(map, id)) {
        var el = $(id);
        if (el) el.textContent = map[id];
      }
    }
    document.documentElement.lang = state.lang === 'en' ? 'en' : 'zh-CN';
    renderModes();
    renderSeeds();
    renderCodex();
  }

  /* ---------------- 种植与照料 ---------------- */

  function plantSeed(key) {
    var veg = vegOf(key);
    if (!veg) return;
    state.game = {
      vegKey: key,
      progress: 0,
      soil: 70,
      water: 65,
      bugs: 12,
      care: 0,
      mature: false,
      harvested: false,
      rarity: null
    };
    state.plantHidden = true;
    closeHarvest();
    renderSeeds();
    paint();
    playPotIntro();
    say(pick(t('tipsOn')));
    toast((state.lang === 'en' ? veg.en : veg.zh) + (state.lang === 'en' ? ' planted 🌱' : ' 已播种 🌱'));
    setTimeout(function () {
      state.plantHidden = false;
      paint();
    }, 760);
  }

  function dropAfter(parent, node, ms) {
    parent.appendChild(node);
    setTimeout(function () {
      if (node.parentNode) node.parentNode.removeChild(node);
    }, ms);
  }

  function reactCat(cls) {
    var wrap = document.querySelector('.cat-wrap');
    if (!wrap) return;
    wrap.classList.remove(cls);
    void wrap.offsetWidth;
    wrap.classList.add(cls);
    clearTimeout(reactCat.tm);
    reactCat.tm = setTimeout(function () {
      wrap.classList.remove(cls);
    }, 980);
  }

  function playPotIntro() {
    var wrap = document.querySelector('.pot-wrap');
    if (!wrap) return;
    wrap.classList.remove('is-empty');
    wrap.classList.remove('is-entering');
    void wrap.offsetWidth;
    wrap.classList.add('is-entering');
    setTimeout(function () {
      wrap.classList.remove('is-entering');
    }, 1060);
    reactCat('is-hoist');
  }

  /* 三种照料各有一套小道具动作：小铲子刨土、洒水壶浇水、捕虫网一兜 */
  function playCareFx(kind) {
    var layer = $('fx-layer');
    if (!layer) return;

    var src = $('prop-' + (kind === 'loosen' ? 'trowel' : (kind === 'water' ? 'can' : 'net')));
    if (src) {
      var prop = src.cloneNode(true);
      prop.removeAttribute('id');
      prop.setAttribute('class', 'fx-prop fx-prop--' + kind);
      dropAfter(layer, prop, 1000);
    }

    if (kind === 'loosen') {
      for (var i = 0; i < 6; i += 1) {
        var c = document.createElement('span');
        c.className = 'fx-crumb';
        c.style.right = (66 + Math.random() * 46).toFixed(0) + 'px';
        c.style.bottom = (100 + Math.random() * 8).toFixed(0) + 'px';
        c.style.setProperty('--dx', ((Math.random() - 0.5) * 46).toFixed(0) + 'px');
        c.style.setProperty('--dy', (-18 - Math.random() * 26).toFixed(0) + 'px');
        c.style.animationDelay = (i * 40) + 'ms';
        dropAfter(layer, c, 950);
      }
      var soil = $('soil-fill');
      if (soil) {
        soil.classList.remove('is-tilled');
        void soil.offsetWidth;
        soil.classList.add('is-tilled');
        setTimeout(function () {
          soil.classList.remove('is-tilled');
        }, 500);
      }
    }

    if (kind === 'water') {
      for (var j = 0; j < 7; j += 1) {
        var d = document.createElement('span');
        d.className = 'fx-drop';
        d.style.right = (74 + Math.random() * 26).toFixed(0) + 'px';
        d.style.bottom = (112 + Math.random() * 10).toFixed(0) + 'px';
        d.style.setProperty('--dx', ((Math.random() - 0.5) * 16).toFixed(0) + 'px');
        d.style.animationDelay = (60 + j * 55) + 'ms';
        dropAfter(layer, d, 1050);
      }
    }

    if (kind === 'bugs') {
      var bug = document.createElement('span');
      bug.className = 'fx-bug';
      bug.textContent = '🐛';
      dropAfter(layer, bug, 820);
      for (var k = 0; k < 3; k += 1) {
        var s = document.createElement('span');
        s.className = 'fx-spark';
        s.textContent = '✨';
        s.style.setProperty('--dx', ((Math.random() - 0.5) * 34).toFixed(0) + 'px');
        s.style.setProperty('--dy', (-14 - Math.random() * 16).toFixed(0) + 'px');
        s.style.animationDelay = (320 + k * 70) + 'ms';
        dropAfter(layer, s, 1150);
      }
    }

    reactCat('is-cheer');
  }

  function onMature() {
    say(pick(t('tipsRipe')));
    paint();
  }

  function care(kind) {
    var g = state.game;
    if (!g) {
      toast(t('noSeed'));
      return;
    }
    if (g.mature) {
      toast(t('matureTip'));
      return;
    }
    if (state.cooldown > 0) return;
    var cost = COST[kind];
    if (state.stamina < cost) {
      toast(t('noStamina'));
      return;
    }

    state.stamina -= cost;
    state.cooldown = COOLDOWN;

    var urgent = false;
    var satisfied = false;
    if (kind === 'loosen') {
      urgent = g.soil < 35;
      satisfied = g.soil > 85;
      g.soil = clamp(g.soil + 34, 0, 100);
    } else if (kind === 'water') {
      urgent = g.water < 35;
      satisfied = g.water > 85;
      g.water = clamp(g.water + 40, 0, 100);
    } else {
      urgent = g.bugs > 60;
      satisfied = g.bugs < 18;
      g.bugs = clamp(g.bugs - 45, 0, 100);
    }

    var mul = urgent ? 1.6 : (satisfied ? 0.5 : 1);
    if (state.mode === 'work') mul *= WORK_BONUS;

    var goal = goalOf(g.vegKey);
    g.progress = Math.min(goal, g.progress + BASE[kind] * mul);
    g.care += 1;
    playCareFx(kind);

    if (g.progress >= goal) {
      g.mature = true;
      state.cooldown = 0.2;
      onMature();
    } else {
      paint();
    }
  }

  /* ---------------- 收获 ---------------- */

  function rollRarity() {
    var r = Math.random();
    if (r < 0.03) return 'glowing';
    if (r < 0.19) return 'giant';
    return 'normal';
  }

  function harvest() {
    var g = state.game;
    if (!g || !g.mature || g.harvested) return;
    var veg = vegOf(g.vegKey);
    var rk = rollRarity();
    g.harvested = true;

    var rec = state.codex[veg.key] || { n: 0, g: 0, l: 0 };
    rec.n += 1;
    if (rk === 'giant') rec.g += 1;
    if (rk === 'glowing') rec.l += 1;
    state.codex[veg.key] = rec;

    state.totals.h += 1;
    if (rk === 'giant') state.totals.g += 1;
    if (rk === 'glowing') state.totals.l += 1;

    state.last = { key: veg.key, rarity: rk, care: g.care, at: Date.now() };
    state.game = { vegKey: veg.key, progress: veg.goal, soil: g.soil, water: g.water, bugs: g.bugs, care: g.care, mature: true, harvested: true, rarity: rk };

    persist();
    renderCodex();
    paint();
    reactCat('is-cheer');
    say(pick(t('tipsHarvest')));
    openHarvest(veg, RARITY[rk]);
  }

  function openHarvest(veg, rarity) {
    var mask = $('harvest-mask');
    var badge = $('harvest-rarity');
    var emo = $('harvest-emoji');
    var title = $('harvest-title');
    var desc = $('harvest-desc');
    if (!mask) return;

    if (badge) {
      badge.className = 'rarity-badge' + (rarity.cls ? ' ' + rarity.cls : '');
      badge.textContent = rarity.key === 'normal'
        ? (state.lang === 'en' ? 'Normal' : '普通')
        : (state.lang === 'en' ? 'Rare · ' + rarity.en : '稀有 · ' + rarity.zh);
    }
    if (emo) {
      emo.className = 'harvest-emoji' + (rarity.cls ? ' ' + rarity.cls : '');
      emo.textContent = veg.emoji;
    }
    if (title) {
      title.textContent = rarity.key === 'glowing'
        ? (state.lang === 'en' ? 'A glowing harvest!' : '发光蔬菜！')
        : (rarity.key === 'giant'
          ? (state.lang === 'en' ? 'A giant harvest!' : '超大蔬菜！')
          : t('harvestTitle'));
    }
    if (desc) desc.textContent = state.lang === 'en' ? veg.enLine : veg.zhLine;
    mask.hidden = false;
  }

  function closeHarvest() {
    var mask = $('harvest-mask');
    if (mask) mask.hidden = true;
  }

  /* ---------------- 分享卡 ---------------- */

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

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

  function drawCatPlaceholder(ctx, cx, cy) {
    ctx.fillStyle = '#33333c';
    ctx.beginPath();
    ctx.moveTo(cx - 86, cy - 46);
    ctx.lineTo(cx - 66, cy - 118);
    ctx.lineTo(cx - 16, cy - 76);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx + 86, cy - 46);
    ctx.lineTo(cx + 66, cy - 118);
    ctx.lineTo(cx + 16, cy - 76);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(cx, cy + 86, 98, 58, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, cy, 92, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffe27a';
    ctx.beginPath();
    ctx.arc(cx - 34, cy - 8, 15, 0, Math.PI * 2);
    ctx.arc(cx + 34, cy - 8, 15, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#ffe27a';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 17, cy + 32);
    ctx.quadraticCurveTo(cx, cy + 48, cx + 17, cy + 32);
    ctx.stroke();
  }

  var EMOJI_FONT = '"Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", "EmojiOne Color", sans-serif';
  var TEXT_FONT = '-apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif';

  function drawPoster() {
    var cv = $('poster');
    if (!cv) return Promise.resolve('');
    var W = 1080;
    var H = 1440;
    var ctx = cv.getContext('2d');
    var last = state.last;
    var veg = last ? vegOf(last.key) : null;
    var rarity = last ? RARITY[last.rarity] : null;

    ctx.clearRect(0, 0, W, H);

    var bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#fffdf7');
    bg.addColorStop(0.55, '#f8fbf3');
    bg.addColorStop(1, '#eef6ea');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    roundRect(ctx, 34, 34, W - 68, H - 68, 42);
    ctx.clip();
    ctx.fillStyle = 'rgba(255, 214, 132, 0.18)';
    ctx.beginPath();
    ctx.arc(930, 150, 210, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(111, 182, 216, 0.12)';
    ctx.beginPath();
    ctx.arc(120, 1240, 260, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = '#e9dfcd';
    ctx.lineWidth = 2;
    roundRect(ctx, 34, 34, W - 68, H - 68, 42);
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#9c9186';
    ctx.font = '600 24px ' + TEXT_FONT;
    ctx.fillText('KCS-MIMI-GARDEN · KuroCat', W / 2, 104);

    ctx.fillStyle = '#2f2b28';
    ctx.font = '800 58px ' + TEXT_FONT;
    var titleText = state.lang === 'en'
      ? (state.catName ? state.catName + '\'s Garden' : 'Mimi\'s Veggie Garden')
      : (state.catName ? state.catName + ' 的咪咪菜园' : '咪咪菜园');
    ctx.fillText(titleText, W / 2, 186);

    return loadImage(state.catUrl || '').then(function (img) {
      var boxX = 300;
      var boxY = 226;
      var boxW = 480;
      var boxH = 350;

      ctx.save();
      roundRect(ctx, boxX, boxY, boxW, boxH, 34);
      ctx.clip();
      ctx.fillStyle = '#f7f3e9';
      ctx.fillRect(boxX, boxY, boxW, boxH);
      if (img) {
        var sc = Math.min(boxW / img.width, boxH / img.height);
        var dw = img.width * sc;
        var dh = img.height * sc;
        ctx.drawImage(img, boxX + (boxW - dw) / 2, boxY + (boxH - dh) / 2, dw, dh);
      } else {
        drawCatPlaceholder(ctx, boxX + boxW / 2, boxY + 176);
      }
      ctx.restore();
      ctx.strokeStyle = '#e6dbc7';
      ctx.lineWidth = 2;
      roundRect(ctx, boxX, boxY, boxW, boxH, 34);
      ctx.stroke();

      // 稀有度徽章
      if (rarity) {
        var label = rarity.key === 'normal'
          ? (state.lang === 'en' ? 'NORMAL' : '普通')
          : (state.lang === 'en' ? 'RARE · ' + rarity.en.toUpperCase() : '稀有 · ' + rarity.zh);
        ctx.font = '700 24px ' + TEXT_FONT;
        var tw = ctx.measureText(label).width + 56;
        var bx = W / 2 - tw / 2;
        ctx.fillStyle = rarity.key === 'glowing' ? '#fff4d6' : (rarity.key === 'giant' ? '#fdf0d8' : '#f6f1e6');
        roundRect(ctx, bx, 620, tw, 46, 23);
        ctx.fill();
        ctx.fillStyle = rarity.key === 'glowing' ? '#b3790a' : (rarity.key === 'giant' ? '#a5731a' : '#8a7f72');
        ctx.fillText(label, W / 2, 651);
      }

      ctx.textAlign = 'center';
      if (veg) {
        ctx.font = '150px ' + EMOJI_FONT;
        if (last.rarity === 'glowing') {
          ctx.shadowColor = 'rgba(255, 208, 96, 0.95)';
          ctx.shadowBlur = 46;
        }
        ctx.fillText(veg.emoji, W / 2, 840);
        ctx.shadowBlur = 0;

        ctx.fillStyle = '#2f2b28';
        ctx.font = '800 46px ' + TEXT_FONT;
        ctx.fillText(state.lang === 'en' ? veg.en : veg.zh, W / 2, 918);

        ctx.fillStyle = '#7d746a';
        ctx.font = '400 24px ' + TEXT_FONT;
        var line = state.lang === 'en' ? veg.enLine : veg.zhLine;
        wrapText(ctx, line, W / 2, 966, 760, 36);
      }

      // 数据区
      ctx.fillStyle = '#efe8da';
      ctx.fillRect(180, 1070, W - 360, 2);

      var rows = [
        [t('posterHarvest'), String(state.totals.h)],
        [t('posterCodex'), codexFound() + ' / ' + VEGS.length],
        [t('posterRare'), (state.lang === 'en' ? 'Giant ' : '超大 ') + state.totals.g + ' · ' + (state.lang === 'en' ? 'Glow ' : '发光 ') + state.totals.l]
      ];
      ctx.textAlign = 'left';
      for (var i = 0; i < rows.length; i++) {
        var y = 1130 + i * 58;
        ctx.fillStyle = '#7d746a';
        ctx.font = '500 26px ' + TEXT_FONT;
        ctx.fillText(rows[i][0], 200, y);
        ctx.textAlign = 'right';
        ctx.fillStyle = '#2f2b28';
        ctx.font = '700 28px ' + TEXT_FONT;
        ctx.fillText(rows[i][1], W - 200, y);
        ctx.textAlign = 'left';
      }

      ctx.textAlign = 'center';
      ctx.fillStyle = '#a39889';
      ctx.font = '400 22px ' + TEXT_FONT;
      ctx.fillText(t('posterFoot'), W / 2, 1330);
      ctx.fillStyle = '#bdb2a2';
      ctx.font = '600 20px ' + TEXT_FONT;
      ctx.fillText(todayIso() + ' · 咪咪菜园 / Mimi\'s Veggie Garden', W / 2, 1366);

      return cv.toDataURL('image/png');
    });
  }

  function wrapText(ctx, text, cx, cy, maxWidth, lineHeight) {
    var chars = String(text).split('');
    var line = '';
    var y = cy;
    for (var i = 0; i < chars.length; i++) {
      var test = line + chars[i];
      if (ctx.measureText(test).width > maxWidth && line) {
        ctx.fillText(line, cx, y);
        line = chars[i];
        y += lineHeight;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, cx, y);
  }

  function exportPng(kind) {
    if (!state.last) {
      toast(t('needSeed'));
      return;
    }
    drawPoster().then(function (dataUrl) {
      if (!dataUrl) return;
      if (host && host.image && typeof host.image.copyPng === 'function' && kind === 'copy') {
        return host.image.copyPng(dataUrl).then(function () {
          toast(t('copied'));
        });
      }
      if (host && host.image && typeof host.image.savePng === 'function' && kind === 'save') {
        var name = 'KuroCat-MimiGarden-' + todayIso() + '.png';
        return host.image.savePng(dataUrl, name).then(function (res) {
          toast(fill(t('saved'), { p: (res && res.path) ? res.path : name }));
        });
      }
      toast(t('noHost'));
      return null;
    }).catch(function () {
      toast(t('noHost'));
    });
  }

  /* ---------------- 猫咪与数据接口 ---------------- */

  function setCatImage(url) {
    if (!url) return;
    state.catUrl = url;
    var badge = $('cat-badge-img');
    var stage = $('stage-cat-img');
    var badgeFb = $('cat-badge-fallback');
    var stageFb = $('stage-cat-fallback');
    if (badge) {
      badge.src = url;
      badge.hidden = false;
    }
    if (stage) {
      stage.src = url;
      stage.hidden = false;
    }
    if (badgeFb) badgeFb.hidden = true;
    if (stageFb) stageFb.hidden = true;
  }

  function refreshCat() {
    if (!host || !host.pet || typeof host.pet.captureSnapshot !== 'function') return Promise.resolve();
    return host.pet.captureSnapshot({ width: 520, height: 440 }).then(function (res) {
      if (res && res.dataUrl) setCatImage(res.dataUrl);
    }).catch(function () {});
  }

  function pollActivity() {
    if (!host || !host.activity || typeof host.activity.getDay !== 'function') return;
    host.activity.getDay(todayIso()).then(function (day) {
      if (!day || !day.hourlyKeys || !day.hourlyClicks) return;
      var total = 0;
      for (var i = 0; i < day.hourlyKeys.length; i++) total += Number(day.hourlyKeys[i]) || 0;
      for (var j = 0; j < day.hourlyClicks.length; j++) total += Number(day.hourlyClicks[j]) || 0;
      if (state.todayTotal > 0 && total > state.todayTotal && state.mode === 'work') {
        var delta = total - state.todayTotal;
        state.stamina = clamp(state.stamina + delta * KEY_TO_STAMINA, 0, 100);
      }
      state.todayTotal = total;
    }).catch(function () {});
  }

  /* ---------------- 主循环 ---------------- */

  function tick() {
    var now = Date.now();
    var dt = Math.min(0.8, (now - state.lastTick) / 1000);
    state.lastTick = now;

    if (state.cooldown > 0) state.cooldown = Math.max(0, state.cooldown - dt);

    var regen = state.mode === 'work' ? REGEN_WORK : REGEN_IDLE;
    state.stamina = clamp(state.stamina + regen * dt, 0, 100);

    var g = state.game;
    if (g && !g.mature) {
      g.soil = clamp(g.soil - DECAY.soil * dt, 0, 100);
      g.water = clamp(g.water - DECAY.water * dt, 0, 100);
      g.bugs = clamp(g.bugs + DECAY.bugs * dt, 0, 100);
      var good = g.soil > 50 && g.water > 50 && g.bugs < 50;
      g.progress += (good ? GROW_GOOD : GROW_POOR) * dt;
      var goal = goalOf(g.vegKey);
      if (g.progress >= goal) {
        g.progress = goal;
        g.mature = true;
        onMature();
      }
    }
    paint();
  }

  /* ---------------- 交互绑定 ---------------- */

  function bind() {
    var modeIdle = $('mode-idle');
    var modeWork = $('mode-work');
    if (modeIdle) {
      modeIdle.addEventListener('click', function () {
        state.mode = 'idle';
        renderModes();
        persist();
        pollActivity();
      });
    }
    if (modeWork) {
      modeWork.addEventListener('click', function () {
        state.mode = 'work';
        renderModes();
        persist();
        pollActivity();
        say(state.lang === 'en' ? 'Let\'s work for the veggies!' : '好好干活，菜才长得快！');
      });
    }

    var acts = [['act-loosen', 'loosen'], ['act-water', 'water'], ['act-bugs', 'bugs']];
    for (var i = 0; i < acts.length; i++) {
      (function (pair) {
        var el = $(pair[0]);
        if (el) {
          el.addEventListener('click', function () {
            care(pair[1]);
          });
        }
      })(acts[i]);
    }

    var harvestBtn = $('btn-harvest');
    if (harvestBtn) harvestBtn.addEventListener('click', harvest);

    var again = $('btn-again');
    if (again) {
      again.addEventListener('click', function () {
        var key = state.last ? state.last.key : VEGS[0].key;
        closeHarvest();
        plantSeed(key);
      });
    }

    var copyBtn = $('btn-copy');
    if (copyBtn) copyBtn.addEventListener('click', function () { exportPng('copy'); });

    var saveBtn = $('btn-save');
    if (saveBtn) saveBtn.addEventListener('click', function () { exportPng('save'); });

    var hp = $('btn-harvest-png');
    if (hp) {
      hp.addEventListener('click', function () {
        closeHarvest();
        exportPng('save');
      });
    }

    var reset = $('btn-reset');
    if (reset) {
      reset.addEventListener('click', function () {
        if (!state.resetArmed) {
          state.resetArmed = true;
          reset.textContent = t('resetAgain');
          clearTimeout(state.resetTimer);
          state.resetTimer = setTimeout(function () {
            state.resetArmed = false;
            reset.textContent = t('reset');
          }, 3200);
          return;
        }
        state.resetArmed = false;
        reset.textContent = t('reset');
        state.codex = {};
        state.totals = { h: 0, g: 0, l: 0 };
        state.last = null;
        state.game = null;
        persist();
        renderCodex();
        paint();
        toast(t('resetDone'));
      });
    }

    var src = $('btn-source');
    if (src) {
      src.addEventListener('click', function () {
        if (host && host.window && typeof host.window.openSource === 'function') {
          host.window.openSource().catch(function () {});
        }
      });
    }
  }

  function boot() {
    host = window.KuroSkill || null;
    state.demo = !host;
    state.lastTick = Date.now();

    bind();

    if (!host) {
      state.lang = 'zh';
      applyLang();
      paint();
      setInterval(tick, 250);
      return;
    }

    var readyPromise;
    if (typeof host.ready === 'function') {
      readyPromise = host.ready().catch(function () { return null; });
    } else {
      readyPromise = Promise.resolve(null);
    }

    Promise.all([
      readyPromise,
      (host.storage && typeof host.storage.get === 'function')
        ? host.storage.get(STORE_KEY).catch(function () { return null; })
        : Promise.resolve(null)
    ]).then(function (results) {
      var init = results[0];
      var saved = results[1];

      var loc = init && init.locale ? String(init.locale).toLowerCase() : '';
      state.lang = loc && loc.indexOf('zh') !== 0 ? 'en' : 'zh';

      var meta = (init && init.petMeta) || null;
      if (meta && meta.catName) state.catName = String(meta.catName);

      loadSaved(saved);
      applyLang();
      paint();
      refreshCat();

      if (host.pet && typeof host.pet.getMeta === 'function') {
        host.pet.getMeta().then(function (m) {
          if (m && m.catName) {
            state.catName = String(m.catName);
            var title = $('garden-title');
            if (title && state.lang === 'zh') title.textContent = t('title');
          }
        }).catch(function () {});
      }

      pollActivity();
      if (typeof host.on === 'function') {
        host.on('pet-changed', function () { refreshCat(); });
      }
    }).catch(function () {
      applyLang();
      paint();
    });

    setInterval(pollActivity, 2600);
    setInterval(tick, 250);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
