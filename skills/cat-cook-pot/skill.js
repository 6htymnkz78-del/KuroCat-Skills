/*!
 * KuroCat 猫猫小厨神 (cat-cook-pot) v1.1.0
 * MIT License · 作者：鸽鸽
 * 100% 纯本地离线运行：无任何网络请求，数据只写入技能自带的隔离存储。
 */
(function () {
  'use strict';

  /* ============================================================
   * 1. 静态数据
   * ============================================================ */

  var INGREDIENTS = {
    fish:    { id: 'fish',    emoji: '🐟', power: 6,  rare: false, zh: '鲜鱼',  en: 'Fish' },
    chicken: { id: 'chicken', emoji: '🍗', power: 7,  rare: false, zh: '鸡腿',  en: 'Drumstick' },
    egg:     { id: 'egg',     emoji: '🥚', power: 5,  rare: false, zh: '猫蛋',  en: 'Egg' },
    veggie:  { id: 'veggie',  emoji: '🥬', power: 4,  rare: false, zh: '青菜',  en: 'Greens' },
    lobster: { id: 'lobster', emoji: '🦞', power: 14, rare: true,  zh: '龙虾',  en: 'Lobster' }
  };

  var ING_ORDER = ['fish', 'chicken', 'egg', 'veggie', 'lobster'];

  var COMMON_POOL = [
    { id: 'fish', w: 35 },
    { id: 'chicken', w: 30 },
    { id: 'egg', w: 20 },
    { id: 'veggie', w: 15 }
  ];

  // 9 道菜谱：2-3 种食材 + 正确火候
  var RECIPES = [
    { id: 'fish-chicken', items: ['chicken', 'fish'], heat: 'low', emoji: '🍲', zh: '猫爪鲜鱼鸡腿煲', en: 'Cat-Paw Fish & Drumstick Stew', noteZh: '奶白汤底，鸡腿一抿就脱骨', noteEn: 'Milky broth, fall-off-the-bone drumstick' },
    { id: 'fish-lobster', items: ['fish', 'lobster'], heat: 'high', emoji: '🥘', zh: '海陆双拼锅', en: 'Surf & Turf Pot', noteZh: '龙虾油爆香，鲜鱼收尾', noteEn: 'Lobster oil base with fresh fish' },
    { id: 'chicken-lobster', items: ['chicken', 'lobster'], heat: 'mid', emoji: '🍜', zh: '龙虾鸡腿浓汤', en: 'Lobster Drumstick Chowder', noteZh: '奶香浓汤，猫猫舔盘', noteEn: 'Creamy chowder, plate-licking good' },
    { id: 'fish-egg', items: ['egg', 'fish'], heat: 'mid', emoji: '🍥', zh: '玉子鱼饼', en: 'Fish & Egg Patty', noteZh: '外脆里嫩，一口一个', noteEn: 'Crisp outside, fluffy inside' },
    { id: 'chicken-egg', items: ['chicken', 'egg'], heat: 'high', emoji: '🍛', zh: '滑蛋鸡腿盖饭', en: 'Silky Egg Drumstick Rice', noteZh: '半熟滑蛋铺满整碗', noteEn: 'Half-set egg over rice' },
    { id: 'veggie-egg', items: ['egg', 'veggie'], heat: 'low', emoji: '🥣', zh: '青菜蛋花汤', en: 'Veggie Egg Drop Soup', noteZh: '清淡解腻，适合打工人', noteEn: 'Light and easy on the stomach' },
    { id: 'fish-veggie', items: ['fish', 'veggie'], heat: 'low', emoji: '🐟', zh: '清蒸鱼配时蔬', en: 'Steamed Fish & Greens', noteZh: '原汁原味，猫也养生', noteEn: 'Clean steam, zero oil' },
    { id: 'chicken-veggie', items: ['chicken', 'veggie'], heat: 'mid', emoji: '🍱', zh: '时蔬鸡腿卷', en: 'Drumstick Veggie Roll', noteZh: '卷起来吃更香', noteEn: 'Rolled up for extra flavor' },
    { id: 'fish-chicken-lobster', items: ['chicken', 'fish', 'lobster'], heat: 'high', emoji: '👑', zh: '三鲜猫皇宴', en: 'Triple-Treasure Feast', noteZh: '隐藏菜谱：一整锅端上桌', noteEn: 'Hidden recipe: the whole pot' }
  ];

  var MOOD_FACE = {
    idle: '😺',
    happy: '😸',
    angry: '😾',
    cooking: '😼'
  };

  var COOK_MS = 2400;
  var BURNT_MS = 1800;
  var OK_MS = 1700;

  /* ============================================================
   * 2. 文案（中英双语）
   * ============================================================ */

  var I18N = {
    zh: {
      brand: '猫猫小厨神',
      pantry: '食材筐',
      goFish: '去钓一竿',
      stove: '灶台',
      pickHint: '挑 2-3 样下锅',
      low: '小火',
      mid: '中火',
      high: '大火',
      successRate: '成功率',
      cook: '下锅！',
      streak: '连击',
      cooked: '出锅',
      burnt: '糊锅',
      shareThis: '导出这张图',
      again: '再来一锅',
      exportPng: '导出分享图',
      dex: '图鉴',
      privacy: '🔒 纯本地离线',
      fishTitle: '抛竿 · 看准绿区起钩',
      fishDesc: '浮标荡到金区能钓到龙虾，绿区是鸡腿和鲜鱼，出手太早太晚就只能空手回家。',
      hook: '起钩！',
      dexTitle: '菜谱图鉴',
      dexLegend: '未解锁的菜谱只给食材数与一条线索，换换火候多试几次就能补齐。',
      catDefault: 'KuroCat',
      breedDefault: '小黑猫',
      capIdle: '把食材放进锅里',
      capPick: '再放 1 样就能开火',
      capBoil: '咕嘟咕嘟…锅盖在跳',
      capAroma: '香味飘出来了…',
      capOk: '出锅！趁热吃',
      capBurn: '糊了…锅底在冒烟',
      capOkOut: '刚端上桌，趁热',
      cookingLine: '滋啦——锅热了！',
      clueCount: '食材',
      clueItem: '样',
      clueHeat: '火候 ?',
      clueUnknown: '有未知食材',
      newRecipe: '新菜谱',
      missHint: '空钩……手滑了',
      fishPerfect: '完美！正中金区',
      fishGood: '不错，踩在绿区',
      fishLucky: '偏了，居然还钓到',
      lines: {
        hello: ['先抓点食材，我等着开饭呢。', '今天想吃三鲜锅，快去钓鱼！', '锅已经烧热了，你倒是下菜呀。'],
        pending: ['嗯……还在挑菜？', '快点，我肚子在叫了。'],
        ok: ['呼噜呼噜，这一锅可以！', '好吃！明天还要这个。', '喵——你居然会做饭？'],
        great: ['太好吃了！我要把锅也舔干净。', '这手艺……我封你为御用厨子！'],
        bad: ['焦了！你是不是没看火候？', '这锅……糊得像地板。', '喵！我不吃碳。'],
        fishGold: ['哇，龙虾！今天运气不错。', '龙虾到手，猫皇宴有戏了。'],
        fishOk: ['钓到一条，还行。', '有收获，继续。'],
        fishMiss: ['空钩？你在喂鱼吗。', '鱼跑了，再试一次吧。']
      }
    },
    en: {
      brand: 'Kitty Little Chef',
      pantry: 'Pantry',
      goFish: 'Cast a line',
      stove: 'Stove',
      pickHint: 'Pick 2-3 items',
      low: 'Low',
      mid: 'Medium',
      high: 'High',
      successRate: 'Success',
      cook: 'Cook it!',
      streak: 'Streak',
      cooked: 'Served',
      burnt: 'Burnt',
      shareThis: 'Export this card',
      again: 'One more pot',
      exportPng: 'Export PNG',
      dex: 'Recipes',
      privacy: '🔒 100% offline',
      fishTitle: 'Cast · hook in the green zone',
      fishDesc: 'A float drifting into the gold zone lands a lobster, the green zone gives fish or drumstick, anything else goes home empty.',
      hook: 'Hook it!',
      dexTitle: 'Recipe Book',
      dexLegend: 'Locked recipes only show the ingredient count and one clue — switch the heat and try again.',
      catDefault: 'KuroCat',
      breedDefault: 'Tuxedo cat',
      capIdle: 'Drop something into the pot',
      capPick: 'One more ingredient to go',
      capBoil: 'Bubble bubble… the lid is dancing',
      capAroma: 'Something smells amazing…',
      capOk: 'Served! Eat it hot',
      capBurn: 'Burnt… smoke from the pot',
      capOkOut: 'Fresh off the stove',
      cookingLine: 'Sizzle — the pot is hot!',
      clueCount: 'Ingredients',
      clueItem: '',
      clueHeat: 'heat ?',
      clueUnknown: 'unknown item',
      newRecipe: 'New recipe',
      missHint: 'Empty hook… slipped',
      fishPerfect: 'Perfect! Right in the gold',
      fishGood: 'Nice, inside the green',
      fishLucky: 'Off target, still landed one',
      lines: {
        hello: ['Catch something first, I am starving.', 'Triple-treasure pot today? Go fish!', 'The pot is hot. Drop something in.'],
        pending: ['Still picking? Hurry up.', 'My stomach is growling here.'],
        ok: ['Purr-fect. This one works.', 'Tasty! Same tomorrow.', 'Meow — you can actually cook.'],
        great: ['Amazing! I will lick the pot clean.', 'You are officially my royal chef!'],
        bad: ['Burnt! Did you even watch the heat?', 'This tastes like the floor.', 'Meow! I do not eat charcoal.'],
        fishGold: ['A lobster! Lucky day.', 'Lobster secured. Feast incoming.'],
        fishOk: ['Got one. Not bad.', 'Something on the hook. Keep going.'],
        fishMiss: ['Empty hook? Were you feeding them?', 'It got away. Try again.']
      }
    }
  };

  /* ============================================================
   * 3. 状态
   * ============================================================ */

  var STORAGE_KEY = 'cat-cook-state-v1';

  var state = {
    lang: 'zh',
    inventory: { fish: 0, chicken: 0, egg: 0, veggie: 0, lobster: 0 },
    slots: [null, null, null],
    heat: 'low',
    streak: 0,
    dex: [],
    cooked: 0,
    failed: 0,
    giftDate: '',
    catName: '',
    catBreed: '',
    catUrl: '',
    lastRecipe: null,
    lastOk: false,
    isHost: false,
    busy: false
  };

  var el = {};
  var fishRaf = 0;
  var fishPos = 0;
  var fishPhase = 0;
  var fishSpeed = 1.95;
  var fishLocked = false;
  var cookRaf = 0;
  var cookDoneTimer = 0;
  var stageTimer = 0;

  /* ============================================================
   * 4. 工具函数
   * ============================================================ */

  function $(id) {
    return document.getElementById(id);
  }

  function t(key) {
    return I18N[state.lang][key];
  }

  function line(key) {
    var arr = I18N[state.lang].lines[key] || [''];
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function ingName(id) {
    return INGREDIENTS[id][state.lang];
  }

  function recipeName(r) {
    return state.lang === 'en' ? r.en : r.zh;
  }

  function recipeNote(r) {
    return state.lang === 'en' ? r.noteEn : r.noteZh;
  }

  function heatName(heat) {
    return I18N[state.lang][heat];
  }

  function todayKey() {
    var d = new Date();
    var m = d.getMonth() + 1;
    var day = d.getDate();
    return d.getFullYear() + '-' + (m < 10 ? '0' + m : m) + '-' + (day < 10 ? '0' + day : day);
  }

  function clamp(v, min, max) {
    return v < min ? min : (v > max ? max : v);
  }

  function pickWeighted(pool) {
    var total = 0;
    var i;
    for (i = 0; i < pool.length; i++) total += pool[i].w;
    var roll = Math.random() * total;
    for (i = 0; i < pool.length; i++) {
      roll -= pool[i].w;
      if (roll <= 0) return pool[i].id;
    }
    return pool[pool.length - 1].id;
  }

  function toast(msg) {
    if (!el.toast) return;
    el.toast.textContent = msg;
    el.toast.classList.remove('hidden');
    clearTimeout(toast.timer);
    toast.timer = setTimeout(function () {
      el.toast.classList.add('hidden');
    }, 1900);
  }

  function replay(node, cls) {
    if (!node) return;
    node.classList.remove(cls);
    void node.offsetWidth;
    node.classList.add(cls);
  }

  /* ============================================================
   * 5. 菜谱与成功率
   * ============================================================ */

  function normalizeSlots() {
    return state.slots.filter(function (v) { return !!v; }).slice().sort();
  }

  function findRecipe(items) {
    var key = items.join('+');
    for (var i = 0; i < RECIPES.length; i++) {
      if (RECIPES[i].items.slice().sort().join('+') === key) return RECIPES[i];
    }
    return null;
  }

  function computeRate() {
    var items = normalizeSlots();
    if (items.length < 2) return 0;

    var recipe = findRecipe(items);
    var rate = 0.55;

    if (recipe) {
      rate += 0.2;
      rate += (recipe.heat === state.heat) ? 0.15 : -0.12;
    } else {
      rate -= 0.15;
      if (state.heat === 'mid') rate += 0.05;
    }

    var power = 0;
    for (var i = 0; i < items.length; i++) power += INGREDIENTS[items[i]].power;
    rate += Math.min(0.1, power / 260);

    rate += Math.min(0.12, state.streak * 0.03);
    if (items.indexOf('lobster') >= 0) rate += 0.03;

    return clamp(rate, 0.15, 0.95);
  }

  /* ============================================================
   * 6. 渲染
   * ============================================================ */

  function applyLang() {
    var nodes = document.querySelectorAll('[data-i18n]');
    for (var i = 0; i < nodes.length; i++) {
      var key = nodes[i].getAttribute('data-i18n');
      if (I18N[state.lang][key]) nodes[i].textContent = I18N[state.lang][key];
    }
    document.documentElement.lang = state.lang === 'en' ? 'en' : 'zh-CN';
    el.brandText.textContent = t('brand');
    el.catName.textContent = state.catName || t('catDefault');
    el.catBreed.textContent = state.catBreed || t('breedDefault');
    el.fishTitle.textContent = t('fishTitle');
    el.dexTitle.textContent = t('dexTitle');
    if (!el.stoveStage.classList.contains('is-cooking') &&
        !el.stoveStage.classList.contains('is-ok') &&
        !el.stoveStage.classList.contains('is-burn')) {
      updateStageCaption();
    }
  }

  function renderPantry(gainId) {
    el.pantryGrid.innerHTML = '';
    for (var i = 0; i < ING_ORDER.length; i++) {
      (function (id) {
        var ing = INGREDIENTS[id];
        var count = state.inventory[id] || 0;
        var card = document.createElement('button');
        card.type = 'button';
        card.className = 'ing-card' + (count <= 0 ? ' empty' : '') + (ing.rare ? ' rare' : '');
        card.title = ingName(id);

        var emoji = document.createElement('span');
        emoji.className = 'ing-emoji';
        emoji.textContent = ing.emoji;

        var name = document.createElement('span');
        name.className = 'ing-name';
        name.textContent = ingName(id);

        var badge = document.createElement('span');
        badge.className = 'ing-count';
        badge.textContent = String(count);

        card.appendChild(emoji);
        card.appendChild(name);
        card.appendChild(badge);
        if (gainId === id) card.classList.add('gain');
        card.addEventListener('click', function () { addToSlot(id); });
        el.pantryGrid.appendChild(card);
      })(ING_ORDER[i]);
    }
  }

  function renderSlots() {
    for (var i = 0; i < 3; i++) {
      var slot = el.slots[i];
      var id = state.slots[i];
      slot.innerHTML = '';
      if (id) {
        slot.classList.add('filled');
        var span = document.createElement('span');
        span.textContent = INGREDIENTS[id].emoji;
        slot.appendChild(span);
      } else {
        slot.classList.remove('filled');
        var ph = document.createElement('span');
        ph.className = 'slot-ph';
        ph.textContent = '+';
        slot.appendChild(ph);
      }
    }
  }

  function renderHeat() {
    var chips = document.querySelectorAll('.heat-chip');
    for (var i = 0; i < chips.length; i++) {
      chips[i].classList.toggle('active', chips[i].getAttribute('data-heat') === state.heat);
    }
    el.stoveStage.setAttribute('data-heat', state.heat);
  }

  function updateStageCaption() {
    var filled = normalizeSlots().length;
    el.stageCaption.textContent = filled >= 2 ? t('capIdle') : (filled === 1 ? t('capPick') : t('capIdle'));
  }

  function setStageCaption(text) {
    el.stageCaption.textContent = text;
  }

  function renderRate() {
    var filled = normalizeSlots().length;
    if (filled < 2) {
      el.rateVal.textContent = '--';
      el.rateVal.className = 'rate-value';
    } else {
      var pct = Math.round(computeRate() * 100);
      el.rateVal.textContent = pct + '%';
      el.rateVal.className = 'rate-value' + (pct < 45 ? ' low' : (pct < 70 ? ' mid' : ''));
    }
    el.btnCook.disabled = filled < 2 || state.busy;

    var recipe = filled >= 2 ? findRecipe(normalizeSlots()) : null;
    if (filled < 2) {
      el.comboHint.textContent = t('pickHint');
    } else if (recipe) {
      el.comboHint.textContent = recipeName(recipe) + (recipe.heat === state.heat ? ' ✓ ' + heatName(recipe.heat) : ' · ?');
    } else {
      el.comboHint.textContent = state.lang === 'en' ? 'Unknown combo…' : '没见过的搭配…';
    }

    if (!state.busy &&
        !el.stoveStage.classList.contains('is-ok') &&
        !el.stoveStage.classList.contains('is-burn')) {
      updateStageCaption();
    }
  }

  function renderStats(bump) {
    el.topBadge.textContent = '🍲 ' + t('cooked') + ' ' + state.cooked;
    el.topStreak.textContent = '🔥 ' + t('streak') + ' ' + state.streak;
    el.streakPill.innerHTML = '🔥 ' + t('streak') + ' ' + state.streak;
    el.failPill.innerHTML = '🫠 ' + t('burnt') + ' ' + state.failed;
    el.dexCount.textContent = state.dex.length + '/' + RECIPES.length;
    el.streakPill.classList.toggle('hot', state.streak >= 2);
    if (bump) replay(el.topStreak, 'bump');
  }

  function setMood(mood, text, tone) {
    el.catMood.textContent = MOOD_FACE[mood] || MOOD_FACE.idle;
    el.catMood.classList.remove('pop');
    void el.catMood.offsetWidth;
    el.catMood.classList.add('pop');
    if (typeof text === 'string') el.bubble.textContent = text;
    el.bubble.classList.remove('happy', 'angry');
    if (tone) el.bubble.classList.add(tone);
  }

  function renderAll(bump) {
    renderPantry();
    renderSlots();
    renderHeat();
    renderRate();
    renderStats(bump);
  }

  /* ============================================================
   * 7. 交互：食材进锅
   * ============================================================ */

  function addToSlot(id) {
    if (state.busy) return;
    if ((state.inventory[id] || 0) <= 0) {
      toast(state.lang === 'en' ? 'Out of ' + ingName(id) : ingName(id) + '用完了，去钓鱼吧');
      return;
    }
    for (var i = 0; i < 3; i++) {
      if (!state.slots[i]) {
        state.slots[i] = id;
        state.inventory[id] -= 1;
        renderAll();
        return;
      }
    }
    toast(state.lang === 'en' ? 'Pot is full (3 max)' : '锅满了，最多放 3 样');
  }

  function removeFromSlot(index) {
    if (state.busy) return;
    var id = state.slots[index];
    if (!id) return;
    state.slots[index] = null;
    state.inventory[id] = (state.inventory[id] || 0) + 1;
    renderAll();
  }

  /* ============================================================
   * 8. 做饭（带炖煮动画与进度）
   * ============================================================ */

  function runProgress(duration, done) {
    var start = 0;
    var fired = false;

    function finish() {
      if (fired) return;
      fired = true;
      if (cookRaf) {
        cancelAnimationFrame(cookRaf);
        cookRaf = 0;
      }
      clearTimeout(cookDoneTimer);
      el.cookProgressFill.style.width = '100%';
      done();
    }

    el.cookProgress.classList.remove('hidden');
    el.cookProgressFill.style.width = '0%';
    el.cookProgressFill.style.animationDuration = duration + 'ms';

    function tick(ts) {
      if (!start) start = ts;
      var p = Math.min(1, (ts - start) / duration);
      el.cookProgressFill.style.width = (p * 100).toFixed(1) + '%';
      if (p < 1) {
        cookRaf = requestAnimationFrame(tick);
      } else {
        finish();
      }
    }

    cookRaf = requestAnimationFrame(tick);
    // 兜底：即使动画帧被抑制，也在超时后走完流程
    cookDoneTimer = setTimeout(finish, duration + 260);
  }

  function cook() {
    var items = normalizeSlots();
    if (items.length < 2 || state.busy) return;

    state.busy = true;
    el.btnCook.disabled = true;
    el.resultCard.classList.add('hidden');

    var rate = computeRate();
    var recipe = findRecipe(items);
    var success = Math.random() < rate;

    clearTimeout(stageTimer);
    el.stoveStage.classList.remove('is-ok', 'is-burn');
    el.stoveStage.classList.add('is-cooking');
    el.stoveStage.setAttribute('data-heat', state.heat);
    el.catFrame.classList.add('cooking');
    setMood('cooking', t('cookingLine'), null);
    setStageCaption(t('capBoil'));

    setTimeout(function () {
      if (!state.busy) return;
      setStageCaption(t('capAroma'));
      replay(el.catGlint, 'on');
    }, Math.round(COOK_MS * 0.55));

    runProgress(COOK_MS, function () {
      el.stoveStage.classList.remove('is-cooking');
      el.catFrame.classList.remove('cooking');
      state.busy = false;

      for (var i = 0; i < 3; i++) state.slots[i] = null;

      if (success) {
        onCookSuccess(recipe, items, rate);
      } else {
        onCookFail(recipe, items, rate);
      }

      renderAll(success);

      setTimeout(function () {
        el.cookProgress.classList.add('hidden');
        el.cookProgressFill.style.width = '0%';
      }, 140);
    });
  }

  function onCookSuccess(recipe, items, rate) {
    var dishName = recipe ? recipeName(recipe) : (state.lang === 'en' ? 'Happy Accident Stew' : '意外美味的杂烩');
    var dishEmoji = recipe ? recipe.emoji : '🍲';
    var great = rate >= 0.8 || items.indexOf('lobster') >= 0;
    var isNew = false;

    state.cooked += 1;
    state.streak += 1;
    state.lastRecipe = { name: dishName, emoji: dishEmoji };
    state.lastOk = true;

    if (recipe && state.dex.indexOf(recipe.id) < 0) {
      state.dex.push(recipe.id);
      isNew = true;
      toast(state.lang === 'en' ? 'New recipe unlocked: ' + recipe.en : '解锁新菜谱：' + recipe.zh);
    }

    el.stoveStage.classList.remove('is-burn');
    el.stoveStage.classList.add('is-ok');
    el.sparkBurst.textContent = dishEmoji;
    setStageCaption(t('capOk'));
    replay(el.catGlint, 'on');

    showResult(true, dishEmoji, dishName, recipe ? recipeNote(recipe) : (state.lang === 'en' ? 'Nobody knows what this is, but the cat approves.' : '谁也不知道这是什么，但猫吃得很香。'), rate, isNew);
    setMood('happy', line(great ? 'great' : 'ok'), 'happy');
    captureCat('happy');
    saveState();

    clearTimeout(stageTimer);
    stageTimer = setTimeout(function () {
      el.stoveStage.classList.remove('is-ok');
      setStageCaption(t('capOkOut'));
    }, OK_MS);
  }

  function onCookFail(recipe, items, rate) {
    var burntName = state.lang === 'en' ? 'Charcoal Surprise' : '糊锅碳烤惊喜';
    state.failed += 1;
    state.streak = 0;
    state.lastRecipe = { name: burntName, emoji: '🫠' };
    state.lastOk = false;

    var tip = recipe
      ? (recipe.heat === state.heat
        ? (state.lang === 'en' ? 'Heat was right, timing was not.' : '火候没错，就是手抖了。')
        : (state.lang === 'en' ? 'Wrong heat — this dish wants ' + heatName(recipe.heat) + '.' : '火候错了，这道菜该用' + heatName(recipe.heat) + '。'))
      : (state.lang === 'en' ? 'Unknown combo burns easily.' : '没见过这么配的，当然容易糊。');

    el.stoveStage.classList.remove('is-ok');
    el.stoveStage.classList.add('is-burn');
    setStageCaption(t('capBurn'));

    showResult(false, '🫠', burntName, tip, rate, false);
    setMood('angry', line('bad'), 'angry');
    captureCat('');
    saveState();

    clearTimeout(stageTimer);
    stageTimer = setTimeout(function () {
      el.stoveStage.classList.remove('is-burn');
      setStageCaption(t('capIdle'));
    }, BURNT_MS);
  }

  function showResult(ok, emoji, title, sub, rate, isNew) {
    el.resultCard.classList.remove('hidden', 'ok', 'bad');
    el.resultCard.classList.add(ok ? 'ok' : 'bad');
    el.resultEmoji.textContent = emoji;
    el.resultTitle.textContent = title;
    el.resultSub.textContent = sub;

    el.resultChips.innerHTML = '';
    var chips = [];
    chips.push('🎯 ' + Math.round(rate * 100) + '%');
    if (ok) {
      chips.push('🔥 ' + t('streak') + ' ' + state.streak);
      chips.push('🍲 ' + t('cooked') + ' ' + state.cooked);
    } else {
      chips.push('🫠 ' + t('burnt') + ' ' + state.failed);
    }
    if (isNew) chips.push('✨ ' + t('newRecipe'));

    for (var i = 0; i < chips.length; i++) {
      var chip = document.createElement('span');
      chip.className = 'result-chip' + (chips[i].indexOf('✨') === 0 ? ' new' : '');
      chip.textContent = chips[i];
      el.resultChips.appendChild(chip);
    }
  }

  /* ============================================================
   * 9. 钓鱼小游戏（正弦缓动 + 反馈）
   * ============================================================ */

  function openFish() {
    el.fishOverlay.classList.remove('hidden');
    el.fishTip.textContent = state.lang === 'en' ? 'Luck today: —' : '今天手气：—';
    fishLocked = false;
    startFishLoop();
  }

  function startFishLoop() {
    stopFishLoop();
    var track = el.fishTrack;
    var mark = el.fishMarker;
    var width = track.clientWidth || 320;
    var last = 0;

    fishPhase = Math.PI * 0.35;
    fishSpeed = 1.95 + Math.min(0.45, state.dex.length * 0.05);

    function step(ts) {
      if (!last) last = ts;
      var dt = Math.min(64, ts - last);
      last = ts;
      if (!fishLocked) {
        fishPhase += (dt / 1000) * fishSpeed;
        var p = 0.5 - 0.5 * Math.cos(fishPhase);
        fishPos = p * width;
        mark.style.transform = 'translateX(' + fishPos.toFixed(2) + 'px)';
      }
      fishRaf = requestAnimationFrame(step);
    }
    fishRaf = requestAnimationFrame(step);
  }

  function stopFishLoop() {
    if (fishRaf) {
      cancelAnimationFrame(fishRaf);
      fishRaf = 0;
    }
  }

  function hookFish() {
    if (fishLocked) return;
    var width = el.fishTrack.clientWidth || 320;
    var pct = (fishPos / width) * 100;

    fishLocked = true;
    el.fishRipple.style.left = fishPos.toFixed(1) + 'px';
    replay(el.fishStage, 'struck');

    var caught = null;
    var gold = false;

    if (pct >= 47.5 && pct <= 52.5) {
      gold = true;
      caught = Math.random() < 0.6 ? 'lobster' : pickWeighted(COMMON_POOL);
    } else if (pct >= 39 && pct <= 61) {
      caught = pickWeighted(COMMON_POOL);
    } else if (Math.random() < 0.4) {
      caught = pickWeighted(COMMON_POOL);
    }

    if (caught) {
      state.inventory[caught] = (state.inventory[caught] || 0) + 1;
      el.fishTip.textContent = (gold ? '✨ ' : '') + (state.lang === 'en' ? 'Caught: ' : '钓到：') + INGREDIENTS[caught].emoji + ' ' + ingName(caught)
        + ' · ' + (gold ? t('fishPerfect') : (pct >= 39 && pct <= 61 ? t('fishGood') : t('fishLucky')));
      el.catchPop.textContent = INGREDIENTS[caught].emoji;
      replay(el.catchPop, 'show');
      setMood('happy', line(gold ? 'fishGold' : 'fishOk'), 'happy');
      renderPantry(caught);
    } else {
      el.fishTip.textContent = t('missHint');
      el.bubble.classList.remove('happy', 'angry');
      el.bubble.textContent = line('fishMiss');
      renderPantry();
    }

    saveState();

    setTimeout(function () {
      fishLocked = false;
      startFishLoop();
    }, 620);
  }

  /* ============================================================
   * 10. 图鉴（带线索）
   * ============================================================ */

  function buildClues(r, unlocked) {
    var wrap = document.createElement('div');
    wrap.className = 'dex-clue';

    var count = document.createElement('span');
    count.textContent = state.lang === 'en'
      ? r.items.length + ' ' + t('clueCount').toLowerCase()
      : t('clueCount') + ' ' + r.items.length + ' ' + t('clueItem');
    wrap.appendChild(count);

    // 固定揭示一样食材（按 id 计算，每次打开都一样），其余留问号
    var revealIdx = 0;
    for (var k = 0; k < r.id.length; k++) revealIdx += r.id.charCodeAt(k);
    revealIdx = revealIdx % r.items.length;

    for (var i = 0; i < r.items.length; i++) {
      var chip = document.createElement('span');
      if (unlocked || i === revealIdx) {
        chip.className = 'known';
        chip.textContent = INGREDIENTS[r.items[i]].emoji + ' ' + ingName(r.items[i]);
      } else {
        chip.textContent = '❔';
      }
      wrap.appendChild(chip);
    }

    var heat = document.createElement('span');
    heat.className = unlocked ? 'known' : '';
    heat.textContent = unlocked ? '🔥 ' + heatName(r.heat) : '🔥 ' + t('clueHeat');
    wrap.appendChild(heat);

    return wrap;
  }

  function renderDex() {
    el.dexList.innerHTML = '';
    for (var i = 0; i < RECIPES.length; i++) {
      (function (r) {
        var unlocked = state.dex.indexOf(r.id) >= 0;
        var row = document.createElement('div');
        row.className = 'dex-row' + (unlocked ? '' : ' locked');

        var emoji = document.createElement('span');
        emoji.className = 'dex-row-emoji';
        emoji.textContent = unlocked ? r.emoji : '❔';

        var main = document.createElement('div');
        main.className = 'dex-row-main';

        var name = document.createElement('div');
        name.className = 'dex-row-name';
        name.textContent = unlocked ? recipeName(r) : (state.lang === 'en' ? 'Undiscovered recipe' : '尚未解锁的菜谱');

        var sub = document.createElement('div');
        sub.className = 'dex-row-sub';
        sub.textContent = unlocked
          ? recipeNote(r)
          : (state.lang === 'en' ? 'Try another combination of heat' : '换个火候再试一次');

        main.appendChild(name);
        main.appendChild(sub);
        main.appendChild(buildClues(r, unlocked));

        var tag = document.createElement('span');
        tag.className = 'dex-row-tag';
        tag.textContent = unlocked ? (state.lang === 'en' ? 'Got it' : '已解锁') : (state.lang === 'en' ? 'Locked' : '未解锁');

        row.appendChild(emoji);
        row.appendChild(main);
        row.appendChild(tag);
        el.dexList.appendChild(row);
      })(RECIPES[i]);
    }
  }

  /* ============================================================
   * 11. 导出分享图（Canvas → image.export）
   * ============================================================ */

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
      var img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = function () { resolve(null); };
      img.src = src;
    });
  }

  function buildShareCard() {
    var W = 1080;
    var H = 1440;
    var canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    var ctx = canvas.getContext('2d');

    var bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#FFF7EE');
    bg.addColorStop(1, '#FBE9D6');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = '#FFFFFF';
    roundRect(ctx, 60, 60, W - 120, H - 120, 56);
    ctx.fill();

    ctx.fillStyle = '#F0864A';
    ctx.font = '700 34px -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(state.lang === 'en' ? 'Kitty Little Chef' : '猫猫小厨神', 120, 168);

    ctx.fillStyle = '#B8A493';
    ctx.font = '500 26px -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(todayKey(), W - 120 - ctx.measureText(todayKey()).width, 168);

    // 猫咪图片区
    ctx.fillStyle = '#FFF9F2';
    roundRect(ctx, 120, 210, W - 240, 520, 40);
    ctx.fill();

    return loadImage(state.catUrl || '').then(function (img) {
      if (img) {
        var maxW = W - 320;
        var maxH = 460;
        var ratio = Math.min(maxW / img.width, maxH / img.height);
        var dw = img.width * ratio;
        var dh = img.height * ratio;
        ctx.drawImage(img, (W - dw) / 2, 230 + (460 - dh) / 2, dw, dh);
      } else {
        ctx.fillStyle = '#DCC9B6';
        ctx.font = '220px -apple-system, "Segoe UI Emoji", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('🐱', W / 2, 560);
      }

      // 菜名
      ctx.textAlign = 'center';
      ctx.fillStyle = '#4A3A2E';
      ctx.font = '800 54px -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif';
      var dish = state.lastRecipe ? state.lastRecipe.name : (state.lang === 'en' ? 'Nothing cooked yet' : '还没开锅');
      ctx.fillText(dish, W / 2, 830);

      // 状态胶囊
      var ok = state.lastOk;
      var hasResult = !!state.lastRecipe;
      var pillText = !hasResult
        ? (state.lang === 'en' ? 'Waiting for dinner · meow' : '等着开饭 · 喵')
        : ok
          ? (state.lang === 'en' ? 'Happy cat · purring' : '小猫很开心 · 呼噜呼噜')
          : (state.lang === 'en' ? 'Burnt pot · cat is sulking' : '糊锅了 · 小猫在生气');
      ctx.font = '600 28px -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif';
      var pw = ctx.measureText(pillText).width + 56;
      ctx.fillStyle = !hasResult ? '#FFF6EA' : ok ? '#EDF9F3' : '#FFF1EF';
      roundRect(ctx, (W - pw) / 2, 866, pw, 58, 29);
      ctx.fill();
      ctx.fillStyle = !hasResult ? '#8A7462' : ok ? '#3F7F65' : '#B2564F';
      ctx.fillText(pillText, W / 2, 903);

      // 数据块
      var stats = [
        { label: state.lang === 'en' ? 'Streak' : '连击', value: String(state.streak) },
        { label: state.lang === 'en' ? 'Served' : '出锅', value: String(state.cooked) },
        { label: state.lang === 'en' ? 'Burnt' : '糊锅', value: String(state.failed) },
        { label: state.lang === 'en' ? 'Recipes' : '图鉴', value: state.dex.length + '/' + RECIPES.length }
      ];
      var boxW = (W - 240 - 3 * 20) / 4;
      for (var i = 0; i < stats.length; i++) {
        var bx = 120 + i * (boxW + 20);
        ctx.fillStyle = '#FFFAF4';
        roundRect(ctx, bx, 980, boxW, 150, 28);
        ctx.fill();
        ctx.fillStyle = '#F0864A';
        ctx.font = '800 46px -apple-system, "PingFang SC", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(stats[i].value, bx + boxW / 2, 1052);
        ctx.fillStyle = '#8A7462';
        ctx.font = '500 24px -apple-system, "PingFang SC", sans-serif';
        ctx.fillText(stats[i].label, bx + boxW / 2, 1098);
      }

      // 底部
      ctx.textAlign = 'center';
      ctx.fillStyle = '#8A7462';
      ctx.font = '500 26px -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif';
      var catLabel = (state.catName || t('catDefault')) + (state.catBreed ? ' · ' + state.catBreed : '');
      ctx.fillText(catLabel, W / 2, 1230);

      ctx.fillStyle = '#B8A493';
      ctx.font = '500 22px -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText('KuroCat · KCS-CAT-COOK · ' + (state.lang === 'en' ? '100% offline' : '纯本地离线'), W / 2, 1300);

      return canvas.toDataURL('image/png');
    });
  }

  function exportCard(mode) {
    return buildShareCard().then(function (dataUrl) {
      var api = window.KuroSkill;
      if (api && api.image) {
        if (mode === 'copy' && api.image.copyPng) {
          return api.image.copyPng(dataUrl).then(function () {
            toast(state.lang === 'en' ? 'Copied to clipboard' : '分享图已复制到剪贴板');
          });
        }
        if (api.image.savePng) {
          return api.image.savePng(dataUrl, 'kurocat-cook-' + todayKey() + '.png').then(function () {
            toast(state.lang === 'en' ? 'Saved as PNG' : 'PNG 已保存');
          });
        }
      }
      var a = document.createElement('a');
      a.href = dataUrl;
      a.download = 'kurocat-cook-' + todayKey() + '.png';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      toast(state.lang === 'en' ? 'Saved as PNG' : 'PNG 已保存');
    }).catch(function () {
      toast(state.lang === 'en' ? 'Export failed' : '导出失败了，再试一次');
    });
  }

  /* ============================================================
   * 12. 宿主能力：猫咪实拍 / 元信息 / 存储
   * ============================================================ */

  function captureCat(pose) {
    var api = window.KuroSkill;
    if (!api || !api.pet || !api.pet.captureSnapshot) return;
    var opts = { width: 640, height: 480 };
    if (pose) opts.pose = pose;
    api.pet.captureSnapshot(opts).then(function (res) {
      if (res && res.dataUrl) {
        state.catUrl = res.dataUrl;
        el.catImg.src = res.dataUrl;
        el.catImg.hidden = false;
        el.catFallback.classList.add('hidden');
      }
    }).catch(function () {});
  }

  function saveState() {
    var api = window.KuroSkill;
    if (!api || !api.storage) return;
    api.storage.set(STORAGE_KEY, {
      inventory: state.inventory,
      streak: state.streak,
      dex: state.dex,
      cooked: state.cooked,
      failed: state.failed,
      giftDate: state.giftDate
    }).catch(function () {});
  }

  function mergeState(saved) {
    if (!saved || typeof saved !== 'object') return;
    if (saved.inventory && typeof saved.inventory === 'object') {
      for (var i = 0; i < ING_ORDER.length; i++) {
        var id = ING_ORDER[i];
        state.inventory[id] = Math.max(0, Math.min(99, Number(saved.inventory[id]) || 0));
      }
    }
    state.streak = Math.max(0, Number(saved.streak) || 0);
    state.cooked = Math.max(0, Number(saved.cooked) || 0);
    state.failed = Math.max(0, Number(saved.failed) || 0);
    if (Array.isArray(saved.dex)) {
      state.dex = saved.dex.filter(function (rid) {
        return RECIPES.some(function (r) { return r.id === rid; });
      });
    }
    state.giftDate = saved.giftDate || '';
  }

  function dailyGift() {
    var today = todayKey();
    if (state.giftDate === today) return;
    state.giftDate = today;
    var gift = [];
    for (var i = 0; i < 2; i++) {
      var id = pickWeighted(COMMON_POOL);
      state.inventory[id] = (state.inventory[id] || 0) + 1;
      gift.push(INGREDIENTS[id].emoji + ingName(id));
    }
    toast((state.lang === 'en' ? 'Daily gift: ' : '今日补给：') + gift.join(' · '));
  }

  /* ============================================================
   * 13. 事件绑定与启动
   * ============================================================ */

  function cacheDom() {
    el.brandText = $('brand-text');
    el.topBadge = $('top-badge');
    el.topStreak = $('top-streak');
    el.catFrame = $('cat-frame');
    el.catImg = $('cat-img');
    el.catFallback = $('cat-fallback');
    el.catMood = $('cat-mood');
    el.catGlint = $('cat-glint');
    el.bubble = $('bubble');
    el.catName = $('cat-name');
    el.catBreed = $('cat-breed');
    el.pantryGrid = $('pantry-grid');
    el.stoveStage = $('stove-stage');
    el.slots = document.querySelectorAll('.slot');
    el.comboHint = $('combo-hint');
    el.rateVal = $('rate-val');
    el.btnCook = $('btn-cook');
    el.stageCaption = $('stage-caption');
    el.cookProgress = $('cook-progress');
    el.cookProgressFill = $('cook-progress-fill');
    el.sparkBurst = $('spark-burst');
    el.streakPill = $('streak-pill');
    el.failPill = $('fail-pill');
    el.dexCount = $('dex-count');
    el.resultCard = $('result-card');
    el.resultEmoji = $('result-emoji');
    el.resultTitle = $('result-title');
    el.resultSub = $('result-sub');
    el.resultChips = $('result-chips');
    el.fishOverlay = $('fish-overlay');
    el.fishStage = $('fish-stage');
    el.fishTrack = $('fish-track');
    el.fishMarker = $('fish-marker');
    el.fishRipple = $('fish-ripple');
    el.catchPop = $('catch-pop');
    el.fishTip = $('fish-tip');
    el.fishTitle = el.fishOverlay.querySelector('.sheet-head h3');
    el.dexOverlay = $('dex-overlay');
    el.dexTitle = el.dexOverlay.querySelector('.sheet-head h3');
    el.dexList = $('dex-list');
    el.toast = $('toast');
  }

  function bindEvents() {
    for (var i = 0; i < el.slots.length; i++) {
      (function (idx) {
        el.slots[idx].addEventListener('click', function () { removeFromSlot(idx); });
      })(i);
    }

    var chips = document.querySelectorAll('.heat-chip');
    for (var k = 0; k < chips.length; k++) {
      (function (chip) {
        chip.addEventListener('click', function () {
          if (state.busy) return;
          state.heat = chip.getAttribute('data-heat');
          renderHeat();
          renderRate();
        });
      })(chips[k]);
    }

    el.btnCook.addEventListener('click', cook);
    $('btn-fish').addEventListener('click', openFish);
    $('btn-hook').addEventListener('click', hookFish);
    el.fishTrack.addEventListener('click', hookFish);
    $('btn-fish-close').addEventListener('click', function () {
      stopFishLoop();
      el.fishOverlay.classList.add('hidden');
    });
    $('btn-export').addEventListener('click', function () { exportCard('save'); });
    $('btn-share-result').addEventListener('click', function () { exportCard('save'); });
    $('btn-again').addEventListener('click', function () {
      el.resultCard.classList.add('hidden');
      setMood('idle', line('pending'), null);
    });
    $('btn-dex').addEventListener('click', function () {
      renderDex();
      el.dexOverlay.classList.remove('hidden');
    });
    $('btn-dex-close').addEventListener('click', function () {
      el.dexOverlay.classList.add('hidden');
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        stopFishLoop();
        el.fishOverlay.classList.add('hidden');
        el.dexOverlay.classList.add('hidden');
        return;
      }
      if ((e.key === ' ' || e.key === 'Enter') && !el.fishOverlay.classList.contains('hidden')) {
        e.preventDefault();
        hookFish();
      }
    });
  }

  function setLang(locale) {
    var loc = String(locale || 'zh-cn').toLowerCase();
    state.lang = loc.indexOf('zh') === 0 || loc.indexOf('ja') === 0 || loc.indexOf('ko') === 0 ? 'zh' : 'en';
  }

  function demoSeed() {
    state.inventory = { fish: 3, chicken: 2, egg: 1, veggie: 2, lobster: 1 };
    state.cooked = 4;
    state.failed = 1;
    state.streak = 2;
    state.dex = ['fish-chicken', 'chicken-egg'];
  }

  function boot() {
    cacheDom();
    bindEvents();
    applyLang();
    renderAll();
    setMood('idle', line('hello'), null);

    var api = window.KuroSkill;
    if (!api) {
      // 非宿主环境（本地预览）：走演示数据，保证界面可看可点
      demoSeed();
      applyLang();
      renderAll();
      return;
    }

    state.isHost = true;

    Promise.resolve(api.ready ? api.ready() : null).then(function (init) {
      if (init && init.locale) setLang(init.locale);
      if (init && init.petMeta) {
        state.catName = init.petMeta.catName || init.petMeta.name || '';
        state.catBreed = init.petMeta.breed || '';
      }
      var metaTask = (api.pet && api.pet.getMeta)
        ? api.pet.getMeta().catch(function () { return null; })
        : Promise.resolve(null);
      var storeTask = (api.storage && api.storage.get)
        ? api.storage.get(STORAGE_KEY).catch(function () { return null; })
        : Promise.resolve(null);

      return Promise.all([metaTask, storeTask]).then(function (res) {
        var meta = res[0];
        if (meta) {
          state.catName = meta.catName || meta.name || state.catName;
          state.catBreed = meta.breed || state.catBreed;
          if (meta.locale) setLang(meta.locale);
        }
        mergeState(res[1]);
        dailyGift();
        applyLang();
        renderAll();
        captureCat('');
        saveState();
        setMood('idle', line('hello'), null);

        if (api.on) {
          api.on('pet-changed', function () { captureCat(''); });
        }
      });
    }).catch(function () {
      renderAll();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();