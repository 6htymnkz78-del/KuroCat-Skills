(function () {
  'use strict';

  var STORE_KEY = 'profile';
  var STORE_VERSION = 2;
  var MAX_HISTORY = 12;
  var MAX_PETS = 12;
  var DAILY_INTERACTION_CAP = 8;
  var MAX_BONUS_PER_AXIS = 15;

  // 五维性格轴：黏人 / 干饭 / 夜行 / 拆家 / 卖萌
  var AXES = ['clingy', 'foodie', 'night', 'chaos', 'cute'];

  var TEXT = {
    zh: {
      title: '喵格鉴定',
      sub: '8 道题，测出这位猫主子的专属人格',
      step: '第 {n} / {total} 题',
      hint: '选择最接近的一项',
      back: '上一题',
      badge: '喵格',
      together: '与 {name} 相伴 {n} 天',
      togetherUnknown: '陪伴记录读取中',
      firstTime: '首次为 {name} 鉴定 · 请回答 8 题',
      returnPet: '欢迎回来，{name}',
      growth: '互动成长 +{n}',
      growthFull: '今天的互动成长已满，明天继续陪它吧',
      petBtn: '摸摸它 +',
      petDone: '摸摸头，黏人与卖萌上升了',
      collection: '喵格图鉴',
      save: '保存档案卡',
      copy: '复制图片',
      again: '再鉴一次',
      note: '100% 本地离线 · 每只猫独立档案 · 不联网',
      saved: '档案卡已保存',
      copied: '已复制到剪贴板',
      failed: '导出失败，请重试',
      needQuiz: '先做完 8 道题吧',
      dockUnit: '喵格',
      dockBadge: '图鉴 {n}/16',
      dockTip: '查看当前猫咪的喵格鉴定',
      dockAction: '摸摸',
      dockActionTip: '摸摸当前猫咪，提升黏人与卖萌',
      bubbleTitle: '喵格鉴定：{name}',
      bubbleAction: '查看档案卡',
      axisNames: { clingy: '黏人', foodie: '干饭', night: '夜行', chaos: '拆家', cute: '卖萌' },
      cardTitle: '喵格鉴定 · 陪伴档案',
      cardFoot: 'KuroCat Skills · KCS-CAT-PROFILE · MIT',
      cardCollected: '图鉴收集 {n} / 16',
      cardDays: '相伴 {n} 天',
      cardGrowth: '互动成长 +{n}'
    },
    en: {
      title: 'Cat Persona',
      sub: '8 questions reveal this cat’s true persona',
      step: 'Question {n} / {total}',
      hint: 'Pick the closest answer',
      back: 'Previous',
      badge: 'PERSONA',
      together: '{n} days with {name}',
      togetherUnknown: 'Reading companionship…',
      firstTime: 'First reading for {name} · 8 questions',
      returnPet: 'Welcome back, {name}',
      growth: 'Bond growth +{n}',
      growthFull: 'Today’s bonding is full, come back tomorrow',
      petBtn: 'Pet it +',
      petDone: 'A good head rub: Clingy and Cute went up',
      collection: 'Persona Collection',
      save: 'Save card',
      copy: 'Copy image',
      again: 'Test again',
      note: '100% local & offline · separate profile per cat · no network',
      saved: 'Card saved',
      copied: 'Copied to clipboard',
      failed: 'Export failed, try again',
      needQuiz: 'Finish the 8 questions first',
      dockUnit: 'persona',
      dockBadge: '{n}/16 found',
      dockTip: 'View the current cat’s persona',
      dockAction: 'Pet',
      dockActionTip: 'Pet the current cat to raise Clingy and Cute',
      bubbleTitle: 'Persona: {name}',
      bubbleAction: 'View card',
      axisNames: { clingy: 'Clingy', foodie: 'Foodie', night: 'Night', chaos: 'Chaos', cute: 'Cute' },
      cardTitle: 'Cat Persona · Keepsake',
      cardFoot: 'KuroCat Skills · KCS-CAT-PROFILE · MIT',
      cardCollected: '{n} / 16 collected',
      cardDays: '{n} days together',
      cardGrowth: 'Bond growth +{n}'
    }
  };

  // 16 种喵格，每种一个目标向量（0..100），用最近向量匹配答题结果。
  var PERSONAS = [
    { id: 'night-scribe',  zh: '深夜码字猫', en: 'Night Scribe',       icon: '🌙', color: '#7a5ea8', v: [30, 30, 96, 28, 40], dz: '你敲键盘，它蹲在屏幕边监工，凌晨越亮越精神。', de: 'It supervises every keystroke and comes alive after midnight.' },
    { id: 'velcro',        zh: '黏人小妖精', en: 'Velcro Sprite',      icon: '💗', color: '#e0688a', v: [96, 40, 30, 30, 70], dz: '你走到哪它跟到哪，连上厕所都要在门口等。', de: 'Follows you everywhere, even waiting outside the bathroom door.' },
    { id: 'food-engine',   zh: '干饭永动机', en: 'Food Engine',        icon: '🍚', color: '#d98a3a', v: [40, 98, 30, 35, 40], dz: '饭碗见底比天塌还严重，开罐头的声音是它的闹钟。', de: 'An empty bowl is a crisis; the can opener is its alarm clock.' },
    { id: 'chaos-imp',     zh: '拆家小恶魔', en: 'Chaos Imp',          icon: '🧨', color: '#c9544f', v: [35, 35, 40, 96, 40], dz: '桌上什么都留不住，纸箱和窗帘是它的主场。', de: 'Nothing stays on the desk; boxes and curtains are its stage.' },
    { id: 'cute-machine',  zh: '无影卖萌怪', en: 'Cute Machine',       icon: '✨', color: '#b06ab3', v: [55, 30, 30, 30, 98], dz: '翻肚皮、踩奶、歪头杀，一套连招让你瞬间投降。', de: 'Belly, kneading, head tilt — a combo you cannot resist.' },
    { id: 'cold-patrol',   zh: '高冷巡视官', en: 'Cold Patrol',        icon: '😐', color: '#6b7280', v: [18, 30, 45, 30, 22], dz: '恩赐般看你一眼，然后继续巡视它的领地。', de: 'Graces you with one glance, then resumes patrolling its realm.' },
    { id: 'key-guard',     zh: '键盘守卫', en: 'Keyboard Guard',      icon: '⌨️', color: '#5a7fa8', v: [70, 35, 78, 35, 40], dz: '熬夜与黏人双满，直接躺在你的键盘上不许下班。', de: 'Night owl and clingy: lies on your keyboard so you cannot clock out.' },
    { id: 'delivery-watch',zh: '外卖监督员', en: 'Delivery Watch',     icon: '📦', color: '#c98a3a', v: [70, 82, 30, 30, 45], dz: '既是吃货又是跟屁虫，你点外卖它全程监工。', de: 'Foodie plus shadow: supervises every takeout order end to end.' },
    { id: 'box-collector', zh: '纸箱收藏家', en: 'Box Collector',      icon: '📫', color: '#9a7048', v: [30, 70, 40, 85, 40], dz: '给你买的猫窝不睡，快递盒才是它的限量收藏。', de: 'Ignores the cat bed; delivery boxes are its limited collection.' },
    { id: 'purr-therapist',zh: '呼噜治疗师', en: 'Purr Therapist',     icon: '🧘', color: '#4aa98a', v: [80, 30, 28, 25, 82], dz: '往你怀里一趴，呼噜声比任何白噪音都好使。', de: 'Curling up on you, its purr beats any white-noise app.' },
    { id: 'dawn-vlogger',  zh: '黎明VLOG猫', en: 'Dawn Vlogger',       icon: '🌅', color: '#c96f8e', v: [45, 35, 82, 30, 85], dz: '天没亮就开始卖萌营业，对着窗户记录每一个清晨。', de: 'Starts its cute show before dawn, filming every sunrise.' },
    { id: 'chaos-engineer',zh: '拆家工程师', en: 'Chaos Engineer',     icon: '🛠️', color: '#8a5a4a', v: [30, 35, 78, 82, 38], dz: '半夜施工精确制图，把你的数据线走线重新规划。', de: 'Night construction crew; re-routes all your cables with precision.' },
    { id: 'food-clerk',    zh: '干饭公务员', en: 'Food Clerk',         icon: '📋', color: '#b58a3a', v: [42, 88, 40, 32, 48], dz: '三餐准时打卡，仪式感比谁都强，绝不迟到。', de: 'Clocks in for every meal, always punctual, full of ceremony.' },
    { id: 'drama-king',    zh: '影帝猫', en: 'Drama King',            icon: '🎭', color: '#9c5aa8', v: [50, 32, 35, 80, 85], dz: '一哭二闹三翻肚，演技拿满全场最佳。', de: 'Cries, sulks, then flips for belly — a flawless performance.' },
    { id: 'zen-elder',     zh: '佛系老干部', en: 'Zen Elder',          icon: '🍵', color: '#6f8a6f', v: [48, 48, 48, 30, 48], dz: '什么都见怪不怪，岁月静好，陪你慢慢变老。', de: 'Unbothered by anything, living slowly and growing old with you.' },
    { id: 'light-chaser',  zh: '闪电追光猫', en: 'Light Chaser',       icon: '⚡', color: '#c06a3a', v: [38, 35, 45, 85, 80], dz: '光点在哪它就在哪，跑酷与卖萌一气呵成。', de: 'Wherever the light dot goes, it follows — parkour then charm.' }
  ];

  // 8 道题，每题 4 选项。b 顺序对应 AXES: [黏人, 干饭, 夜行, 拆家, 卖萌]。
  // 部分选项带负向抑制，避免每个选项都堆正向分导致向量趋同。
  var QUESTIONS = {
    zh: [
      { q: '深夜 23 点，这位主子通常在做什么？', opts: [
        { t: '蜷在键盘旁看你敲字', b: [2, 0, 5, 0, 0] },
        { t: '早就睡成一张猫饼', b: [-1, 0, -2, 0, 2] },
        { t: '满屋子跑酷停不下来', b: [0, 0, 2, 7, 0] },
        { t: '蹲在饭碗边守着', b: [0, 5, 1, 0, 0] }
      ] },
      { q: '你开门回家的那一刻，它？', opts: [
        { t: '冲过来绕着脚喵喵叫', b: [8, 0, 0, 0, 0] },
        { t: '抬头看一眼，继续睡', b: [-2, 0, 2, 0, 1] },
        { t: '先去检查碗里有没有吃的', b: [0, 7, 0, 0, -1] },
        { t: '装作没看见，其实在偷瞄', b: [1, 0, 0, 2, 3] }
      ] },
      { q: '桌面上最吸引它的是？', opts: [
        { t: '你的键盘和鼠标', b: [2, 0, 5, -1, 0] },
        { t: '一个空快递纸箱', b: [0, -1, 0, 6, 0] },
        { t: '你吃剩的那一小块', b: [0, 8, 0, 0, 0] },
        { t: '你的怀里', b: [7, 0, 0, 0, 2] }
      ] },
      { q: '它最常发出的声音是？', opts: [
        { t: '半夜跑酷的咚咚咚', b: [0, 0, 2, 6, 0] },
        { t: '舒服的咕噜咕噜', b: [3, 0, 0, 0, 7] },
        { t: '饭点准时的喵喵叫', b: [0, 7, 0, 0, 0] },
        { t: '几乎不出声，默默盯着', b: [-1, 0, 4, 1, 0] }
      ] },
      { q: '你伸手摸它时，它通常？', opts: [
        { t: '主动蹭你的手，还踩奶', b: [8, 0, 0, 0, 5] },
        { t: '躲开两步，但留在附近', b: [-1, 0, 1, 0, 1] },
        { t: '翻肚皮让你挠下巴', b: [3, 0, 0, 0, 8] },
        { t: '咬一口手指然后跑开', b: [0, 0, 0, 7, 2] }
      ] },
      { q: '家里来了陌生人，它？', opts: [
        { t: '第一时间冲过去社交', b: [7, 0, 0, 0, 4] },
        { t: '瞬间消失，钻到床底', b: [-2, 0, 7, 0, 0] },
        { t: '远远观察，偶尔露个脸', b: [1, 0, 3, 0, 2] },
        { t: '炸毛哈气，虚张声势', b: [0, 0, 0, 6, 1] }
      ] },
      { q: '下面哪样东西能让它玩最久？', opts: [
        { t: '逗猫棒上的小羽毛', b: [2, 0, 0, 4, 6] },
        { t: '一个会滚动的毛线球', b: [0, 0, 0, 8, 2] },
        { t: '你脚上的鞋带', b: [5, 0, 0, 4, 0] },
        { t: '一个空的零食袋', b: [0, 8, 0, 1, 0] }
      ] },
      { q: '它吃饭时的样子更像？', opts: [
        { t: '狼吞虎咽，怕被抢', b: [0, 8, 0, 0, 0] },
        { t: '边吃边回头看你', b: [5, 5, 0, 0, 0] },
        { t: '一定要你陪着才肯吃', b: [8, 4, 0, 0, 2] },
        { t: '慢条斯理，半夜再来一顿', b: [0, 3, 6, 0, 0] }
      ] }
    ],
    en: [
      { q: 'At 11 pm, what is this cat usually doing?', opts: [
        { t: 'Curled beside your keyboard', b: [2, 0, 5, 0, 0] },
        { t: 'Already asleep like a pancake', b: [-1, 0, -2, 0, 2] },
        { t: 'Parkour around the whole flat', b: [0, 0, 2, 7, 0] },
        { t: 'Guarding the food bowl', b: [0, 5, 1, 0, 0] }
      ] },
      { q: 'The moment you open the door, it…', opts: [
        { t: 'Rushes over, meowing at your feet', b: [8, 0, 0, 0, 0] },
        { t: 'Glances up, then goes back to sleep', b: [-2, 0, 2, 0, 1] },
        { t: 'Checks whether the bowl has food', b: [0, 7, 0, 0, -1] },
        { t: 'Pretends not to see, but is watching', b: [1, 0, 0, 2, 3] }
      ] },
      { q: 'What on the desk draws it most?', opts: [
        { t: 'Your keyboard and mouse', b: [2, 0, 5, -1, 0] },
        { t: 'An empty delivery box', b: [0, -1, 0, 6, 0] },
        { t: 'The last bite of your snack', b: [0, 8, 0, 0, 0] },
        { t: 'Your lap', b: [7, 0, 0, 0, 2] }
      ] },
      { q: 'Its most common sound is…', opts: [
        { t: 'Midnight parkour thumps', b: [0, 0, 2, 6, 0] },
        { t: 'A deep, contented purr', b: [3, 0, 0, 0, 7] },
        { t: 'Mealtime meows, right on time', b: [0, 7, 0, 0, 0] },
        { t: 'Almost silent, just staring', b: [-1, 0, 4, 1, 0] }
      ] },
      { q: 'When you reach out to pet it, it…', opts: [
        { t: 'Rubs your hand and kneads', b: [8, 0, 0, 0, 5] },
        { t: 'Dodges two steps but stays near', b: [-1, 0, 1, 0, 1] },
        { t: 'Rolls over for a chin scratch', b: [3, 0, 0, 0, 8] },
        { t: 'Nibbles your finger then bolts', b: [0, 0, 0, 7, 2] }
      ] },
      { q: 'A stranger comes over. It…', opts: [
        { t: 'Rushes over to socialise', b: [7, 0, 0, 0, 4] },
        { t: 'Vanishes under the bed', b: [-2, 0, 7, 0, 0] },
        { t: 'Watches from afar, peeks now and then', b: [1, 0, 3, 0, 2] },
        { t: 'Puffs up and hisses, all show', b: [0, 0, 0, 6, 1] }
      ] },
      { q: 'Which toy keeps it busy the longest?', opts: [
        { t: 'The feather on a wand', b: [2, 0, 0, 4, 6] },
        { t: 'A rolling yarn ball', b: [0, 0, 0, 8, 2] },
        { t: 'Your shoelace', b: [5, 0, 0, 4, 0] },
        { t: 'An empty treat bag', b: [0, 8, 0, 1, 0] }
      ] },
      { q: 'At mealtime it looks most like…', opts: [
        { t: 'Wolfing it down, guarding the bowl', b: [0, 8, 0, 0, 0] },
        { t: 'Eating while checking you', b: [5, 5, 0, 0, 0] },
        { t: 'Refusing to eat unless you stay', b: [8, 4, 0, 0, 2] },
        { t: 'Slow and fancy, plus a midnight snack', b: [0, 3, 6, 0, 0] }
      ] }
    ]
  };

  var state = {
    lang: 'zh',
    step: 0,
    picks: [],
    traits: null,
    persona: null,
    days: 0,
    daysKnown: false,
    catName: '',
    breed: '',
    petKey: '',
    petLabel: '',
    snap: null,
    collection: {},
    history: [],
    pets: {},
    localHour: -1,
    ready: false,
    bubbleBusy: false,
    firstTime: false
  };

  function t() { return TEXT[state.lang] || TEXT.zh; }
  function byId(id) { return document.getElementById(id); }
  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

  function fmt(s, vars) {
    return String(s).replace(/\{(\w+)\}/g, function (m, k) {
      return Object.prototype.hasOwnProperty.call(vars, k) ? String(vars[k]) : m;
    });
  }

  function showToast(msg) {
    var el = byId('toast');
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(showToast._t);
    showToast._t = setTimeout(function () { el.hidden = true; }, 2400);
  }

  function hide(el) { if (el) el.classList.add('hidden'); }
  function show(el) { if (el) el.classList.remove('hidden'); }

  function hashStr(s) {
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = (h * 16777619) >>> 0;
    }
    return h >>> 0;
  }

  function todayKey() {
    var d = new Date();
    return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  }

  // ---------- 宠物档案（按 name|breed 隔离） ----------

  function computePetKey() {
    var name = String(state.catName || '').trim();
    var breed = String(state.breed || '').trim();
    if (!name && !breed) return 'pet-unknown';
    return (name + '|' + breed).slice(0, 120);
  }

  function refreshPetLabel() {
    state.petKey = computePetKey();
    state.petLabel = String(state.catName || '').trim() || (state.lang === 'zh' ? '这位猫主子' : 'this cat');
  }

  function blankPet() {
    return {
      name: state.catName,
      breed: state.breed,
      base: [26, 26, 26, 26, 26],
      bonus: [0, 0, 0, 0, 0],
      picks: [],
      personaId: '',
      answeredAt: 0,
      growthDay: '',
      growthCount: 0,
      history: []
    };
  }

  function currentPet() {
    if (!state.petKey) refreshPetLabel();
    return state.pets[state.petKey] || null;
  }

  function ensurePet() {
    if (!state.petKey) refreshPetLabel();
    var pet = state.pets[state.petKey];
    if (!pet) {
      pet = blankPet();
      state.pets[state.petKey] = pet;
      var keys = Object.keys(state.pets);
      while (keys.length > MAX_PETS) {
        var oldest = null, oldestAt = Infinity;
        for (var i = 0; i < keys.length; i++) {
          var at = state.pets[keys[i]].answeredAt || 0;
          if (at < oldestAt) { oldest = keys[i]; oldestAt = at; }
        }
        if (!oldest || oldest === state.petKey) break;
        delete state.pets[oldest];
        keys = Object.keys(state.pets);
      }
    }
    return pet;
  }

  function effectiveTraits(pet) {
    var out = [];
    for (var i = 0; i < AXES.length; i++) {
      out.push(Math.round(clamp((pet.base[i] || 0) + (pet.bonus[i] || 0), 0, 100)));
    }
    return out;
  }

  function totalGrowth(pet) {
    var n = 0;
    for (var i = 0; i < AXES.length; i++) n += pet.bonus[i] || 0;
    return n;
  }

  function findPersona(id) {
    for (var i = 0; i < PERSONAS.length; i++) if (PERSONAS[i].id === id) return PERSONAS[i];
    return null;
  }

  // ---------- 计分与匹配 ----------

  function scoreTraits(picks) {
    var v = [24, 24, 24, 24, 24];
    var qs = QUESTIONS[state.lang] || QUESTIONS.zh;
    for (var i = 0; i < qs.length; i++) {
      var pick = picks && picks[i] !== undefined ? picks[i] : null;
      var opt = pick === null ? null : qs[i].opts[pick];
      if (!opt) continue;
      for (var a = 0; a < AXES.length; a++) v[a] += opt.b[a] || 0;
    }
    // 深夜答题给夜行轴一点环境加权；清晨给卖萌轴一点加权。
    if (state.localHour >= 22 || state.localHour < 5) v[2] += 6;
    if (state.localHour >= 5 && state.localHour < 9) v[4] += 5;
    // 品种名参与一个稳定的微扰，避免不同猫得到完全相同的向量。
    var seed = hashStr((state.breed || '') + (state.catName || ''));
    for (var k = 0; k < AXES.length; k++) v[k] += ((seed >> (k * 3)) & 7) - 3;
    // 相伴越久，越向温和均衡的「佛系老干部」靠拢一点。
    if (state.daysKnown && state.days >= 100) {
      var pull = clamp((state.days - 100) / 500, 0, 0.30);
      var zen = PERSONAS[14].v;
      for (var j = 0; j < AXES.length; j++) v[j] = v[j] * (1 - pull) + zen[j] * pull;
    }
    for (var n = 0; n < v.length; n++) v[n] = Math.round(clamp(v[n], 5, 100));
    return v;
  }

  function matchPersona(v) {
    var best = null;
    var bestD = Infinity;
    for (var i = 0; i < PERSONAS.length; i++) {
      var p = PERSONAS[i];
      var d = 0;
      for (var a = 0; a < AXES.length; a++) {
        var diff = v[a] - p.v[a];
        d += diff * diff;
      }
      if (d < bestD) { bestD = d; best = p; }
    }
    return best || PERSONAS[0];
  }

  // ---------- 渲染 ----------

  function renderCat() {
    var img = byId('cat-snap');
    var fb = byId('cat-fallback');
    if (state.snap && img) {
      img.src = state.snap;
      img.hidden = false;
      if (fb) fb.hidden = true;
    } else if (fb) {
      fb.hidden = false;
      if (img) img.hidden = true;
    }
  }

  function renderLabels() {
    var tx = t();
    byId('title').textContent = tx.title;
    byId('sub').textContent = tx.sub;
    byId('q-hint').textContent = tx.hint;
    byId('btn-back').textContent = tx.back;
    byId('btn-save').textContent = tx.save;
    byId('btn-copy').textContent = tx.copy;
    byId('btn-again').textContent = tx.again;
    byId('btn-pet').textContent = tx.petBtn;
    byId('note').textContent = tx.note;
    byId('collection-title').textContent = tx.collection;
  }

  function renderQuiz() {
    var tx = t();
    var qs = QUESTIONS[state.lang] || QUESTIONS.zh;
    var total = qs.length;
    var cur = qs[state.step];
    byId('step-label').textContent = fmt(tx.step, { n: state.step + 1, total: total });
    byId('step-fill').style.width = ((state.step + 1) / total * 100) + '%';
    byId('q-title').textContent = cur.q;

    var box = byId('options');
    box.innerHTML = '';
    for (var i = 0; i < cur.opts.length; i++) {
      (function (idx) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'opt';
        var key = document.createElement('span');
        key.className = 'opt-key';
        key.textContent = String.fromCharCode(65 + idx) + '.';
        b.appendChild(key);
        b.appendChild(document.createTextNode(cur.opts[idx].t));
        b.addEventListener('click', function () { onPick(idx); });
        box.appendChild(b);
      })(i);
    }

    var back = byId('btn-back');
    if (state.step === 0) hide(back); else show(back);

    var intro = state.firstTime ? fmt(tx.firstTime, { name: state.petLabel }) : fmt(tx.returnPet, { name: state.petLabel });
    byId('quiz-intro').textContent = intro;
  }

  function renderRadar(v, p) {
    var grid = byId('radar-grid');
    var labels = byId('radar-labels');
    if (!grid || !labels) return;
    grid.innerHTML = '';
    labels.innerHTML = '';

    var cx = 120, cy = 108, r = 76;
    function point(i, radius) {
      var ang = -Math.PI / 2 + i * (2 * Math.PI / AXES.length);
      return [cx + Math.cos(ang) * radius, cy + Math.sin(ang) * radius];
    }
    function poly(radius) {
      var pts = [];
      for (var i = 0; i < AXES.length; i++) {
        var q = point(i, radius);
        pts.push(q[0].toFixed(1) + ',' + q[1].toFixed(1));
      }
      return pts.join(' ');
    }
    for (var g = 1; g <= 4; g++) {
      var pg = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
      pg.setAttribute('points', poly(r * g / 4));
      grid.appendChild(pg);
    }
    for (var a = 0; a < AXES.length; a++) {
      var q = point(a, r);
      var ln = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      ln.setAttribute('x1', cx); ln.setAttribute('y1', cy);
      ln.setAttribute('x2', q[0].toFixed(1)); ln.setAttribute('y2', q[1].toFixed(1));
      grid.appendChild(ln);

      var lp = point(a, r + 18);
      var txel = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      txel.setAttribute('x', lp[0].toFixed(1));
      txel.setAttribute('y', (lp[1] + 3).toFixed(1));
      txel.setAttribute('text-anchor', Math.abs(lp[0] - cx) < 6 ? 'middle' : (lp[0] > cx ? 'start' : 'end'));
      txel.textContent = t().axisNames[AXES[a]];
      labels.appendChild(txel);
    }

    var shape = byId('radar-shape');
    var pts = [];
    for (var k = 0; k < AXES.length; k++) {
      var pq = point(k, r * clamp(v[k], 0, 100) / 100);
      pts.push(pq[0].toFixed(1) + ',' + pq[1].toFixed(1));
    }
    shape.setAttribute('points', pts.join(' '));
    shape.setAttribute('stroke', p.color);
    shape.setAttribute('fill', hexA(p.color, 0.22));
  }

  function hexA(hex, alpha) {
    var h = String(hex).replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16);
    if (isNaN(n)) return 'rgba(122,94,168,' + alpha + ')';
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + alpha + ')';
  }

  function renderTraits(v, pet) {
    var box = byId('trait-list');
    if (!box) return;
    box.innerHTML = '';
    var names = t().axisNames;
    for (var i = 0; i < AXES.length; i++) {
      var row = document.createElement('div');
      row.className = 'trait';
      var head = document.createElement('div');
      head.className = 'trait-row';
      var nm = document.createElement('span');
      nm.textContent = names[AXES[i]];
      var val = document.createElement('b');
      var bonus = pet ? (pet.bonus[i] || 0) : 0;
      val.textContent = v[i] + (bonus > 0 ? ' +' + bonus : '');
      head.appendChild(nm); head.appendChild(val);
      var bar = document.createElement('div');
      bar.className = 'trait-bar';
      var fill = document.createElement('i');
      fill.style.width = clamp(v[i], 0, 100) + '%';
      bar.appendChild(fill);
      row.appendChild(head); row.appendChild(bar);
      box.appendChild(row);
    }
  }

  function renderCollection() {
    var grid = byId('collection-grid');
    if (!grid) return;
    grid.innerHTML = '';
    var got = 0;
    for (var i = 0; i < PERSONAS.length; i++) {
      var p = PERSONAS[i];
      var unlocked = !!state.collection[p.id];
      if (unlocked) got++;
      var cell = document.createElement('div');
      cell.className = 'cell' + (unlocked ? ' got' : '');
      cell.textContent = unlocked ? p.icon : '·';
      cell.title = unlocked ? (state.lang === 'zh' ? p.zh : p.en) : '???';
      grid.appendChild(cell);
    }
    byId('collection-count').textContent = got + ' / ' + PERSONAS.length;
    return got;
  }

  function renderResult() {
    var p = state.persona;
    var v = state.traits;
    if (!p || !v) return;
    var zh = state.lang === 'zh';
    var pet = currentPet();
    byId('verdict-badge').textContent = t().badge;
    byId('verdict-name').textContent = p.icon + ' ' + (zh ? p.zh : p.en);
    byId('verdict-desc').textContent = zh ? p.dz : p.de;
    var meta = state.daysKnown
      ? fmt(t().together, { name: state.petLabel, n: state.days })
      : fmt(t().returnPet, { name: state.petLabel });
    if (pet && totalGrowth(pet) > 0) meta += ' · ' + fmt(t().growth, { n: totalGrowth(pet) });
    byId('verdict-meta').textContent = meta;

    renderRadar(v, p);
    renderTraits(v, pet);
    renderCollection();
    show(byId('result'));
    hide(byId('quiz'));
    show(byId('btn-again'));
    show(byId('btn-pet'));
  }

  function renderAll() {
    renderLabels();
    renderCat();
    if (state.persona) {
      renderResult();
    } else {
      show(byId('quiz'));
      hide(byId('result'));
      hide(byId('btn-again'));
      hide(byId('btn-pet'));
      renderQuiz();
    }
    syncDock();
  }

  // ---------- 交互 ----------

  function onPick(idx) {
    state.picks[state.step] = idx;
    var qs = QUESTIONS[state.lang] || QUESTIONS.zh;
    if (state.step < qs.length - 1) {
      state.step++;
      renderQuiz();
      return;
    }
    finish();
  }

  function finish() {
    var pet = ensurePet();
    pet.base = scoreTraits(state.picks);
    pet.picks = state.picks.slice();
    var persona = matchPersona(pet.base);
    pet.personaId = persona.id;
    pet.answeredAt = Date.now();
    pet.history.unshift({ id: persona.id, ts: Date.now() });
    if (pet.history.length > MAX_HISTORY) pet.history.length = MAX_HISTORY;
    state.traits = effectiveTraits(pet);
    state.persona = persona;
    state.firstTime = false;
    state.collection[persona.id] = (state.collection[persona.id] || 0) + 1;
    state.history = pet.history;
    persist();
    renderResult();
    syncDock();
    celebrate();
  }

  function onAgain() {
    state.step = 0;
    state.picks = [];
    state.traits = null;
    state.persona = null;
    state.firstTime = false;
    show(byId('quiz'));
    hide(byId('result'));
    hide(byId('btn-again'));
    hide(byId('btn-pet'));
    renderQuiz();
    syncDock();
  }

  function onBack() {
    if (state.step > 0) { state.step--; renderQuiz(); }
  }

  // 互动成长：摸摸 / 保存 / 复制都会给当前猫加一点属性分。
  function applyGrowth(kind) {
    var pet = currentPet();
    if (!pet || !pet.answeredAt) return false;
    var today = todayKey();
    if (pet.growthDay !== today) {
      pet.growthDay = today;
      pet.growthCount = 0;
    }
    if (pet.growthCount >= DAILY_INTERACTION_CAP) {
      showToast(t().growthFull);
      return false;
    }
    var inc = [0, 0, 0, 0, 0];
    if (kind === 'pet') { inc[0] = 2; inc[4] = 2; }
    else if (kind === 'save' || kind === 'copy') { inc[0] = 1; inc[1] = 1; inc[3] = 1; inc[4] = 1; }
    else if (kind === 'dock') { inc[0] = 1; inc[4] = 1; }
    else return false;

    var changed = false;
    for (var i = 0; i < AXES.length; i++) {
      var next = clamp((pet.bonus[i] || 0) + inc[i], 0, MAX_BONUS_PER_AXIS);
      if (next !== pet.bonus[i]) changed = true;
      pet.bonus[i] = next;
    }
    pet.growthCount++;
    state.traits = effectiveTraits(pet);
    persist();
    if (state.persona) renderResult();
    syncDock();
    return changed;
  }

  function onPet() {
    var api = window.KuroSkill;
    try {
      if (api && api.pet && typeof api.pet.react === 'function') {
        var acts = ['happy', 'purr', 'chin_scratch', 'knead'];
        api.pet.react(acts[Math.floor(Math.random() * acts.length)], { durationMs: 1400 });
      }
      if (api && api.pet && typeof api.pet.playSfx === 'function') api.pet.playSfx('meow');
    } catch (e) {}
    if (applyGrowth('pet')) showToast(t().petDone);
  }

  function celebrate() {
    var api = window.KuroSkill;
    if (!api || !state.persona) return;
    var zh = state.lang === 'zh';
    try {
      if (api.pet && typeof api.pet.react === 'function') {
        api.pet.react('cheer', { durationMs: 1600 });
      }
    } catch (e) {}
    try {
      if (api.pet && typeof api.pet.playSfx === 'function') api.pet.playSfx('chime');
    } catch (e) {}
    if (state.bubbleBusy) return;
    try {
      if (api.bubble && typeof api.bubble.show === 'function') {
        state.bubbleBusy = true;
        var res = api.bubble.show({
          title: fmt(t().bubbleTitle, { name: zh ? state.persona.zh : state.persona.en }),
          sub: zh ? state.persona.dz : state.persona.de,
          icon: state.persona.icon,
          actionLabel: t().bubbleAction,
          accent: 'violet',
          ttlMs: 9000
        });
        if (res && typeof res.catch === 'function') {
          res.catch(function () {}).then(function () { state.bubbleBusy = false; });
        } else {
          setTimeout(function () { state.bubbleBusy = false; }, 9000);
        }
      }
    } catch (e) { state.bubbleBusy = false; }
  }

  // ---------- 桌面联动 ----------

  function syncDock() {
    var api = window.KuroSkill;
    if (!api || !api.dock || typeof api.dock.set !== 'function') return;
    var got = 0;
    for (var k in state.collection) {
      if (Object.prototype.hasOwnProperty.call(state.collection, k)) got++;
    }
    var p = state.persona;
    var payload = {
      value: p ? (state.lang === 'zh' ? p.zh : p.en) : t().title,
      unit: t().dockUnit,
      badge: fmt(t().dockBadge, { n: got }),
      tooltip: t().dockTip,
      accent: p ? p.color : 'violet',
      progress: clamp(got / PERSONAS.length, 0, 1)
    };
    try {
      if (api.dock.supportsQuickAction) {
        payload.quickAction = {
          id: 'cat-profile-pet',
          label: t().dockAction,
          tooltip: t().dockActionTip,
          reaction: 'happy',
          sfx: 'meow'
        };
      }
      var r = api.dock.set(payload);
      if (r && typeof r.catch === 'function') r.catch(function () {});
    } catch (e) {}
  }

  // ---------- 导出 ----------

  function loadImage(src) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = function () { reject(new Error('image')); };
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

  function buildCard() {
    var W = 1080, H = 1440;
    var cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    var ctx = cv.getContext('2d');
    var p = state.persona;
    if (!p) return Promise.reject(new Error('no persona'));

    ctx.fillStyle = '#fbf7f2';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#f1ebf9';
    ctx.beginPath(); ctx.arc(980, 120, 260, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fdf1f5';
    ctx.beginPath(); ctx.arc(120, 1340, 220, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = '#7a5ea8';
    roundRect(ctx, 80, 78, 250, 44, 22); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = '600 22px sans-serif';
    ctx.fillText('KCS-CAT-PROFILE', 104, 107);

    ctx.fillStyle = '#3a3040';
    ctx.font = '700 52px sans-serif';
    ctx.fillText(t().cardTitle, 80, 186);

    function drawCat() {
      var bx = 80, by = 232, bw = 920, bh = 560;
      ctx.save();
      roundRect(ctx, bx, by, bw, bh, 36);
      ctx.clip();
      ctx.fillStyle = '#f3e8f1';
      ctx.fillRect(bx, by, bw, bh);
      if (state.snap) {
        return loadImage(state.snap).then(function (img) {
          var ir = img.width / img.height, br = bw / bh;
          var sw, sh, sx, sy;
          if (ir > br) { sh = img.height; sw = sh * br; sx = (img.width - sw) / 2; sy = 0; }
          else { sw = img.width; sh = sw / br; sx = 0; sy = (img.height - sh) / 2; }
          ctx.drawImage(img, sx, sy, sw, sh, bx, by, bw, bh);
          return true;
        }).catch(function () { return false; }).then(afterCat);
      }
      afterCat(false);
      return Promise.resolve(false);
    }

    function afterCat() {
      ctx.restore();
      ctx.strokeStyle = '#efe3f4';
      ctx.lineWidth = 2;
      roundRect(ctx, 80, 232, 920, 560, 36); ctx.stroke();

      var zh = state.lang === 'zh';
      ctx.fillStyle = p.color;
      roundRect(ctx, 80, 838, 150, 44, 22); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = '600 22px sans-serif';
      ctx.fillText(zh ? '喵格' : 'PERSONA', 116, 867);

      ctx.fillStyle = '#4a3566';
      ctx.font = '700 76px sans-serif';
      ctx.fillText(p.icon + ' ' + (zh ? p.zh : p.en), 78, 964);

      ctx.fillStyle = '#685a72';
      ctx.font = '400 30px sans-serif';
      wrapText(ctx, zh ? p.dz : p.de, 82, 1024, 900, 44, 4);

      var v = state.traits || [0, 0, 0, 0, 0];
      var pet = currentPet();
      var names = t().axisNames;
      for (var i = 0; i < AXES.length; i++) {
        var y = 1190 + i * 46;
        ctx.fillStyle = '#7d7185';
        ctx.font = '400 24px sans-serif';
        ctx.fillText(names[AXES[i]], 82, y);
        ctx.fillStyle = '#efe7ee';
        roundRect(ctx, 220, y - 18, 660, 18, 9); ctx.fill();
        ctx.fillStyle = p.color;
        roundRect(ctx, 220, y - 18, 660 * clamp(v[i], 0, 100) / 100, 18, 9); ctx.fill();
        ctx.fillStyle = '#9a8ea3';
        ctx.font = '600 22px sans-serif';
        var bonus = pet ? (pet.bonus[i] || 0) : 0;
        ctx.fillText(String(v[i]) + (bonus > 0 ? ' +' + bonus : ''), 900, y);
      }

      var got = 0;
      for (var k in state.collection) {
        if (Object.prototype.hasOwnProperty.call(state.collection, k)) got++;
      }
      ctx.fillStyle = '#7a5ea8';
      ctx.font = '600 24px sans-serif';
      var foot = fmt(t().cardCollected, { n: got }) + '   ·   ' +
        (state.daysKnown ? fmt(t().cardDays, { n: state.days }) : state.petLabel);
      if (pet && totalGrowth(pet) > 0) foot += '   ·   ' + fmt(t().cardGrowth, { n: totalGrowth(pet) });
      ctx.fillText(foot, 80, 1410);
      ctx.fillStyle = '#b7adbd';
      ctx.font = '400 18px sans-serif';
      ctx.fillText(t().cardFoot, 80, 1436);
    }

    function wrapText(c, text, x, y, maxW, lh, maxLines) {
      var line = '', lines = [];
      for (var i = 0; i < text.length; i++) {
        var test = line + text[i];
        if (c.measureText(test).width > maxW && line) { lines.push(line); line = text[i]; }
        else line = test;
      }
      if (line) lines.push(line);
      for (var j = 0; j < Math.min(lines.length, maxLines); j++) c.fillText(lines[j], x, y + j * lh);
    }

    return drawCat().then(function () { return cv.toDataURL('image/png'); });
  }

  function onSave() {
    if (!state.persona) { showToast(t().needQuiz); return; }
    buildCard().then(function (url) {
      var api = window.KuroSkill;
      if (!api || !api.image || typeof api.image.savePng !== 'function') throw new Error('api');
      return api.image.savePng(url, 'kurocat-persona-' + state.persona.id + '.png');
    }).then(function () {
      applyGrowth('save');
      showToast(t().saved);
    }).catch(function () { showToast(t().failed); });
  }

  function onCopy() {
    if (!state.persona) { showToast(t().needQuiz); return; }
    buildCard().then(function (url) {
      var api = window.KuroSkill;
      if (!api || !api.image || typeof api.image.copyPng !== 'function') throw new Error('api');
      return api.image.copyPng(url);
    }).then(function () {
      applyGrowth('copy');
      showToast(t().copied);
    }).catch(function () { showToast(t().failed); });
  }

  // ---------- 数据读取 ----------

  function parseDays(mem) {
    if (!mem) return 0;
    var keys = ['days', 'companionDays', 'togetherDays', 'totalDays', 'dayCount', 'daysTogether'];
    for (var i = 0; i < keys.length; i++) {
      var n = Number(mem[keys[i]]);
      if (isFinite(n) && n > 0) return Math.floor(n);
    }
    if (mem.milestones) {
      var m = Number(mem.milestones.days);
      if (isFinite(m) && m > 0) return Math.floor(m);
    }
    var since = mem.since || mem.sinceDate || mem.adoptedAt || mem.firstMetAt || mem.createdAt;
    if (since) {
      var ts = Date.parse(since);
      if (!isNaN(ts)) {
        var d = Math.floor((Date.now() - ts) / 86400000);
        if (d >= 0) return d;
      }
    }
    return 0;
  }

  function persist() {
    var api = window.KuroSkill;
    if (!api || !api.storage || typeof api.storage.set !== 'function') return;
    var payload = {
      v: STORE_VERSION,
      collection: state.collection,
      history: state.history,
      pets: state.pets,
      lang: state.lang
    };
    try {
      var r = api.storage.set(STORE_KEY, payload);
      if (r && typeof r.catch === 'function') r.catch(function () {});
    } catch (e) {}
  }

  function sanitizePet(p) {
    if (!p || typeof p !== 'object') return null;
    var pet = blankPet();
    pet.name = String(p.name || '');
    pet.breed = String(p.breed || '');
    if (Array.isArray(p.base) && p.base.length === AXES.length) {
      for (var i = 0; i < AXES.length; i++) pet.base[i] = Math.round(clamp(Number(p.base[i]) || 0, 5, 100));
    }
    if (Array.isArray(p.bonus) && p.bonus.length === AXES.length) {
      for (var j = 0; j < AXES.length; j++) pet.bonus[j] = Math.round(clamp(Number(p.bonus[j]) || 0, 0, MAX_BONUS_PER_AXIS));
    }
    pet.picks = Array.isArray(p.picks) ? p.picks.slice(0, QUESTIONS.zh.length).map(function (n) {
      var k = Number(n);
      return isFinite(k) && k >= 0 && k <= 3 ? Math.floor(k) : 0;
    }) : [];
    pet.personaId = findPersona(p.personaId) ? p.personaId : '';
    pet.answeredAt = Number(p.answeredAt) || 0;
    pet.growthDay = typeof p.growthDay === 'string' ? p.growthDay : '';
    pet.growthCount = Math.max(0, Math.floor(Number(p.growthCount) || 0));
    pet.history = Array.isArray(p.history) ? p.history.slice(0, MAX_HISTORY) : [];
    return pet;
  }

  function applyStored(raw) {
    if (!raw || typeof raw !== 'object') return;
    if (raw.collection && typeof raw.collection === 'object') {
      state.collection = raw.collection;
      for (var k in state.collection) {
        if (!Object.prototype.hasOwnProperty.call(state.collection, k)) continue;
        if (!findPersona(k)) delete state.collection[k];
      }
    }
    if (raw.lang === 'zh' || raw.lang === 'en') state.lang = raw.lang;

    if (raw.v >= 2 && raw.pets && typeof raw.pets === 'object') {
      state.pets = {};
      var keys = Object.keys(raw.pets);
      for (var i = 0; i < keys.length && i < MAX_PETS; i++) {
        var pet = sanitizePet(raw.pets[keys[i]]);
        if (pet && pet.answeredAt) state.pets[keys[i]] = pet;
      }
    } else if (Array.isArray(raw.history) && raw.history.length) {
      // 迁移旧版单宠物存档：保留图鉴，性格需为这只猫重新鉴定。
      state.history = raw.history.slice(0, MAX_HISTORY);
    }
  }

  function restorePet(pet) {
    state.traits = effectiveTraits(pet);
    state.persona = findPersona(pet.personaId) || matchPersona(state.traits);
    state.firstTime = false;
    state.history = pet.history || [];
  }

  function bind() {
    byId('btn-back').addEventListener('click', onBack);
    byId('btn-again').addEventListener('click', onAgain);
    byId('btn-save').addEventListener('click', onSave);
    byId('btn-copy').addEventListener('click', onCopy);
    byId('btn-pet').addEventListener('click', onPet);
  }

  function init() {
    bind();
    var api = window.KuroSkill;

    if (api && typeof api.ready === 'function') {
      Promise.resolve(api.ready()).then(function (info) {
        if (info && typeof info.locale === 'string') {
          state.lang = info.locale.toLowerCase().indexOf('zh') === 0 ? 'zh' : 'en';
        }
        if (info && info.petMeta) applyMeta(info.petMeta);
        return readAll(api);
      }).catch(function () { readAll(api); });
    } else {
      readAll(api);
    }
  }

  function applyMeta(meta) {
    if (!meta) return;
    state.catName = String(meta.catName || meta.name || '');
    state.breed = String(meta.breed || '');
    if (typeof meta.locale === 'string') state.lang = meta.locale.toLowerCase().indexOf('zh') === 0 ? 'zh' : 'en';
    refreshPetLabel();
  }

  function readAll(api) {
    var jobs = [];

    if (api && api.storage && typeof api.storage.get === 'function') {
      jobs.push(Promise.resolve(api.storage.get(STORE_KEY)).then(applyStored).catch(function () {}));
    }
    if (api && api.pet && typeof api.pet.getMeta === 'function') {
      jobs.push(Promise.resolve(api.pet.getMeta()).then(applyMeta).catch(function () {}));
    }
    if (api && api.pet && typeof api.pet.captureSnapshot === 'function') {
      jobs.push(Promise.resolve(api.pet.captureSnapshot({ pose: 'current', width: 960, height: 640 }))
        .then(function (res) { if (res && res.dataUrl) state.snap = res.dataUrl; })
        .catch(function () {}));
    }
    if (api && api.pet && typeof api.pet.getMemory === 'function') {
      jobs.push(Promise.resolve(api.pet.getMemory()).then(function (mem) {
        var d = parseDays(mem);
        if (d > 0) { state.days = d; state.daysKnown = true; }
      }).catch(function () {}));
    }
    if (api && api.system && typeof api.system.getStatus === 'function') {
      jobs.push(Promise.resolve(api.system.getStatus()).then(function (s) {
        if (!s) return;
        var h = Number(s.localHour !== undefined ? s.localHour : s.hour);
        if (isFinite(h) && h >= 0 && h <= 23) state.localHour = Math.floor(h);
      }).catch(function () {}));
    }
    if (state.localHour < 0) state.localHour = new Date().getHours();

    Promise.all(jobs).then(function () {
      refreshPetLabel();
      var pet = currentPet();
      if (pet && pet.answeredAt) {
        restorePet(pet);
      } else {
        state.firstTime = true;
        state.traits = null;
        state.persona = null;
        state.picks = [];
        state.step = 0;
      }
      state.ready = true;
      renderAll();
    }).catch(function () {
      state.ready = true;
      renderAll();
    });

    if (api && typeof api.on === 'function') {
      try {
        api.on('pet-changed', function () {
          if (!api.pet || typeof api.pet.captureSnapshot !== 'function') return;
          Promise.resolve(api.pet.captureSnapshot({ pose: 'current', width: 960, height: 640 }))
            .then(function (res) { if (res && res.dataUrl) { state.snap = res.dataUrl; renderCat(); } })
            .catch(function () {});
        });
        api.on('dock-action', function (payload) {
          if (payload && payload.id === 'cat-profile-pet') onPet();
        });
        api.on('pet-meta-changed', function (meta) {
          var prev = state.petKey;
          applyMeta(meta);
          if (state.petKey !== prev && state.ready) {
            var p = currentPet();
            if (p && p.answeredAt) { restorePet(p); } else { state.firstTime = true; state.persona = null; state.traits = null; }
            renderAll();
          }
        });
      } catch (e) {}
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
