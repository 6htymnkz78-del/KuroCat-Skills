/*
 * 猫咪调酒 · Cat Tail Bartender (KCS-CAT-TAILBAR)
 * MIT License · Author: 倒带
 *
 * 100% local & offline. No network access, no key logging, no ads.
 * Runs inside a sandboxed iframe (allow-scripts only, connect-src 'none').
 * Only the six whitelisted host APIs below are used:
 *   pet.snapshot / pet.meta / storage.local / image.export / pet.reminder
 */
(function () {
  'use strict';

  /* ---------------- data ---------------- */

  var MATERIALS = [
    { key: 'mint',   name: '月光薄荷', short: '薄荷', color: '#7fe3d0' },
    { key: 'fish',   name: '焦糖鱼干', short: '鱼干', color: '#e8a45c' },
    { key: 'nip',    name: '猫薄荷',   short: '猫薄', color: '#a8e85c' },
    { key: 'cherry', name: '黑樱桃',   short: '樱桃', color: '#c2334f' },
    { key: 'cream',  name: '鲜奶油',   short: '奶油', color: '#f3e7d3' },
    { key: 'soda',   name: '海盐苏打', short: '苏打', color: '#9bd7f5' },
    { key: 'orange', name: '苦橙皮',   short: '橙皮', color: '#f08a3c' },
    { key: 'cocoa',  name: '热可可',   short: '可可', color: '#8c5a3c' }
  ];

  var RANKS = [
    { name: '爪爪学徒', need: 0 },
    { name: '摇壶见习', need: 60 },
    { name: '吧台熟手', need: 160 },
    { name: '猫尾调酒师', need: 320 },
    { name: '猫尾酒大师', need: 560 }
  ];

  /* 18 regular recipes + 6 hidden ones, all defined by 3 materials */
  var RECIPES = [
    { name: '薄荷月光',     combo: [0, 0, 4], color: '#7fe3d0', flavor: '凉得像凌晨三点的窗台。' },
    { name: '鱼干玛奇朵',   combo: [1, 1, 7], color: '#e8a45c', flavor: '咸甜打架，猫在旁边劝架。' },
    { name: '猫薄莫吉托',   combo: [0, 2, 5], color: '#a8e85c', flavor: '喝一口，尾巴自己打起拍子。' },
    { name: '黑樱桃夜曲',   combo: [3, 3, 6], color: '#c2334f', flavor: '酸得清醒，苦得刚好。' },
    { name: '奶油云顶',     combo: [4, 4, 2], color: '#f3e7d3', flavor: '软到像把脸埋进肚子。' },
    { name: '海盐冷光',     combo: [5, 5, 0], color: '#9bd7f5', flavor: '气泡在杯壁上撞碎。' },
    { name: '苦橙黄昏',     combo: [6, 6, 3], color: '#f08a3c', flavor: '太阳落进杯底那一层。' },
    { name: '热可可抱枕',   combo: [7, 7, 4], color: '#a8703f', flavor: '冬天的第一条毯子。' },
    { name: '猫尾特调',     combo: [2, 3, 5], color: '#b36be0', flavor: '招牌第一杯，尾巴卷成问号。' },
    { name: '鱼骨汤力',     combo: [1, 5, 6], color: '#c8d96f', flavor: '有点腥，有点高级。' },
    { name: '深夜薄荷可可', combo: [0, 7, 7], color: '#6fbf9a', flavor: '冷和热在杯里对峙。' },
    { name: '樱桃奶油塔',   combo: [3, 4, 4], color: '#f2a0b5', flavor: '甜到猫都眯眼。' },
    { name: '咸柠七猫版',   combo: [5, 6, 6], color: '#b8e04a', flavor: '咸、苦、气泡，成年猫的口味。' },
    { name: '猫抓板酸',     combo: [3, 3, 0], color: '#d14e6e', flavor: '酸得猫去挠沙发。' },
    { name: '午睡奶盖',     combo: [4, 2, 2], color: '#d9c7f0', flavor: '喝完就想趴下。' },
    { name: '焦糖猫爪',     combo: [1, 5, 5], color: '#e0a96d', flavor: '爪子沾了糖，别舔。' },
    { name: '三更可可橙',   combo: [7, 7, 6], color: '#a85c3e', flavor: '熬夜专用，苦中带橙。' },
    { name: '猫尾大满贯',   combo: [1, 4, 7], color: '#d9a05b', flavor: '什么都想要的一杯。' },

    { name: '猫尾金砂',     combo: [2, 2, 7], color: '#e9c46a', secret: true, rank: 3, flavor: '金粉沉底，只有老手捞得到。' },
    { name: '满月猫眼',     combo: [0, 0, 2], color: '#f0d264', secret: true, rank: 3, flavor: '薄荷和猫薄荷，喝出月亮的反光。' },
    { name: '黑樱桃王冠',   combo: [3, 3, 3], color: '#d4af37', secret: true, rank: 3, flavor: '三颗樱桃，一颗王冠。' },
    { name: '盐渍星尘',     combo: [5, 5, 5], color: '#e8d9a0', secret: true, rank: 4, flavor: '气泡里全是星星。' },
    { name: '奶油金箔',     combo: [4, 4, 7], color: '#f5e6b8', secret: true, rank: 4, flavor: '奶盖上贴了一片金。' },
    { name: '猫尾终章',     combo: [1, 6, 7], color: '#ebc66b', secret: true, rank: 4, flavor: '苦橙、鱼干与可可，一个时代的收尾。' }
  ];

  var DARK_LINES = [
    '猫喝了一口，把杯子推回来三厘米。',
    '这颜色，像吧台底下积了三年的灰。',
    '气泡没了，勇气也没了。',
    '猫扭头，尾巴扫倒了酒瓶。',
    '你说这是特调，猫说这是事故。',
    '味道很有想法，可惜是坏想法。',
    '猫用爪子把杯子推到你面前：你喝。',
    '配方本里没有它，垃圾桶里可能有。'
  ];

  var SECRET_MISS_LINE = '手一抖，金边没挂上——再来一次。';
  var SECRET_LOCK_LINE = '这组材料有点意思，可我还压不住它。';

  var RANK_UP_LINE = '熟手上线：';

  /* ---------------- state ---------------- */

  var save = { v: 1, cups: 0, xp: 0, u: [], s: [], last: null, miss: {} };
  var slots = [null, null, null];
  var current = null;
  var busy = false;
  var catName = '猫';
  var catMeta = null;
  var snapshotUrl = '';
  var posterCatUrl = '';
  var liveHost = false;
  var toastTimer = 0;

  var $ = function (id) { return document.getElementById(id); };

  /* ---------------- helpers ---------------- */

  function comboKey(list) {
    return list.slice().sort(function (a, b) { return a - b; }).join('-');
  }

  function rankIndexFor(xp) {
    var idx = 0;
    for (var i = 0; i < RANKS.length; i++) {
      if (xp >= RANKS[i].need) idx = i;
    }
    return idx;
  }

  function nextNeed(idx) {
    return idx < RANKS.length - 1 ? RANKS[idx + 1].need : RANKS[idx].need;
  }

  function material(i) { return MATERIALS[i]; }

  function darkName(list) {
    return list.map(function (i) { return MATERIALS[i].short; }).join('·') + '糊';
  }

  function randomOf(list) { return list[Math.floor(Math.random() * list.length)]; }

  function has(arr, v) { return arr.indexOf(v) !== -1; }

  function showToast(text) {
    var el = $('toast');
    if (!el) return;
    el.textContent = text;
    el.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('is-on'); }, 2200);
  }

  /* ---------------- fallback cat art ---------------- */

  function buildCatArt() {
    return [
      '<svg viewBox="0 0 320 380" preserveAspectRatio="xMidYMax meet" xmlns="http://www.w3.org/2000/svg">',
      '<defs>',
      '<radialGradient id="kcEye" cx="42%" cy="34%" r="70%">',
      '<stop offset="0%" stop-color="#FFF3D2"/>',
      '<stop offset="42%" stop-color="#FFC46B"/>',
      '<stop offset="100%" stop-color="#B96A2C"/>',
      '</radialGradient>',
      '<linearGradient id="kcBody" x1="0" y1="0" x2="0" y2="1">',
      '<stop offset="0%" stop-color="#151220"/>',
      '<stop offset="100%" stop-color="#0A0812"/>',
      '</linearGradient>',
      '</defs>',
      '<path d="M250 344 C 292 330 306 286 292 250" fill="none" stroke="#211C2C" stroke-width="13" stroke-linecap="round"/>',
      '<path d="M78 380 L78 262 Q78 236 104 236 L216 236 Q242 236 242 262 L242 380 Z" fill="url(#kcBody)" stroke="#2E293B" stroke-width="1.4"/>',
      '<path d="M118 240 L202 240 L212 372 L108 372 Z" fill="#221B2E" opacity=".92"/>',
      '<circle cx="160" cy="300" r="11" fill="none" stroke="#4A3C5E" stroke-width="2"/>',
      '<circle cx="156" cy="296" r="2.4" fill="#4A3C5E"/><circle cx="160" cy="296" r="2.4" fill="#4A3C5E"/><circle cx="164" cy="296" r="2.4" fill="#4A3C5E"/>',
      '<path d="M84 118 L94 60 L136 102" fill="#0D0B16" stroke="#332D42" stroke-width="2"/>',
      '<path d="M236 118 L226 60 L184 102" fill="#0D0B16" stroke="#332D42" stroke-width="2"/>',
      '<path d="M98 108 L104 78 L126 103" fill="#2A2133" stroke="none"/>',
      '<path d="M222 108 L216 78 L194 103" fill="#2A2133" stroke="none"/>',
      '<ellipse cx="160" cy="164" rx="78" ry="63" fill="#100D1B" stroke="#332D42" stroke-width="1.8"/>',
      '<ellipse cx="126" cy="166" rx="18" ry="14" fill="url(#kcEye)"/>',
      '<ellipse cx="194" cy="166" rx="18" ry="14" fill="url(#kcEye)"/>',
      '<ellipse cx="126" cy="166" rx="7" ry="12" fill="#241A22"/>',
      '<ellipse cx="194" cy="166" rx="7" ry="12" fill="#241A22"/>',
      '<circle cx="121" cy="160" r="4.2" fill="#FFF6E2" opacity=".95"/>',
      '<circle cx="189" cy="160" r="4.2" fill="#FFF6E2" opacity=".95"/>',
      '<circle cx="131" cy="172" r="2" fill="#FFE9BE" opacity=".6"/>',
      '<circle cx="199" cy="172" r="2" fill="#FFE9BE" opacity=".6"/>',
      '<path d="M156 190 L164 190 L160 195 Z" fill="#C98A8A"/>',
      '<path d="M160 196 L160 202" stroke="#3A3247" stroke-width="1.4"/>',
      '<path d="M160 202 Q152 208 146 204" stroke="#3A3247" stroke-width="1.4" fill="none" stroke-linecap="round"/>',
      '<path d="M160 202 Q168 208 174 204" stroke="#3A3247" stroke-width="1.4" fill="none" stroke-linecap="round"/>',
      '<g stroke="rgba(255,255,255,.16)" stroke-width="1.2" stroke-linecap="round">',
      '<path d="M104 178 L72 172"/><path d="M104 186 L70 190"/><path d="M104 194 L78 206"/>',
      '<path d="M216 178 L248 172"/><path d="M216 186 L250 190"/><path d="M216 194 L242 206"/>',
      '</g>',
      '<ellipse cx="122" cy="360" rx="24" ry="13" fill="#141020" stroke="#2E293B" stroke-width="1.2"/>',
      '<ellipse cx="198" cy="360" rx="24" ry="13" fill="#141020" stroke="#2E293B" stroke-width="1.2"/>',
      '<path d="M74 250 Q160 232 246 250" stroke="rgba(255,214,164,.28)" stroke-width="2" fill="none"/>',
      '</svg>'
    ].join('');
  }

  /* ---------------- render ---------------- */

  function renderRail() {
    var rail = $('rail');
    rail.innerHTML = '';
    MATERIALS.forEach(function (m, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip';
      b.setAttribute('data-mat', String(i));
      b.innerHTML = '<span class="dot" style="background:' + m.color + ';color:' + m.color + '"></span><span>' + m.name + '</span>';
      b.addEventListener('click', function () { addMaterial(i); });
      rail.appendChild(b);
    });
  }

  function renderSlots() {
    var list = document.querySelectorAll('.slot');
    for (var i = 0; i < list.length; i++) {
      var el = list[i];
      var idx = Number(el.getAttribute('data-slot'));
      var m = slots[idx] === null ? null : MATERIALS[slots[idx]];
      el.innerHTML = '';
      if (m) {
        el.classList.add('is-filled');
        el.classList.add('is-hot');
        var dot = document.createElement('span');
        dot.className = 'dot';
        dot.style.background = m.color;
        dot.style.color = m.color;
        var nm = document.createElement('span');
        nm.className = 'nm';
        nm.textContent = m.short;
        el.appendChild(dot);
        el.appendChild(nm);
      } else {
        el.classList.remove('is-filled', 'is-hot');
        var plus = document.createElement('span');
        plus.className = 'plus';
        plus.textContent = '+';
        el.appendChild(plus);
      }
    }
    var filled = slots.filter(function (s) { return s !== null; }).length;
    $('btn-mix').disabled = filled < 3 || busy;
  }

  function renderRank() {
    var idx = rankIndexFor(save.xp);
    var need = nextNeed(idx);
    $('rank-kicker').textContent = RANKS[idx].name;
    $('rank-cat').textContent = '· ' + catName;
    $('cup-total').textContent = String(save.cups);
    var pct = 100;
    if (idx < RANKS.length - 1) {
      var from = RANKS[idx].need;
      pct = Math.max(0, Math.min(100, ((save.xp - from) / (need - from)) * 100));
    }
    $('meter-fill').style.width = pct.toFixed(1) + '%';
  }

  function renderTicket() {
    var nameEl = $('drink-name');
    var flavorEl = $('drink-flavor');
    var badge = $('badge');
    nameEl.classList.remove('is-gold', 'is-dark');
    badge.classList.remove('is-on');

    if (!current) {
      $('ticket-eyebrow').textContent = '今晚喝什么';
      nameEl.textContent = '还没点单';
      flavorEl.textContent = '三份材料，一次机会，猫说了算。';
      $('sign').textContent = save.cups > 0 ? ('第 ' + save.cups + ' 杯 · 倒带') : '今夜第一杯 · 倒带';
      return;
    }

    $('ticket-eyebrow').textContent = current.dark ? '黑暗料理' : (current.secret ? '隐藏款 · 金边' : '猫尾酒 · 出杯');
    nameEl.textContent = current.name;
    flavorEl.textContent = current.flavor;
    if (current.secret) {
      nameEl.classList.add('is-gold');
      badge.textContent = '隐藏款';
      badge.classList.add('is-on');
    } else if (current.dark) {
      nameEl.classList.add('is-dark');
    }
    $('sign').textContent = '第 ' + save.cups + ' 杯 · 倒带';
  }

  function setLiquid(color, fill) {
    var liquid = $('liquid');
    var fillPct = typeof fill === 'number' ? fill : 66;
    document.documentElement.style.setProperty('--drink-color', color);
    liquid.style.setProperty('--fill', fillPct + '%');
    liquid.style.height = fillPct + '%';
  }

  function renderAll() {
    renderRail();
    renderSlots();
    renderRank();
    renderTicket();
    if (current && !current.dark) setLiquid(current.color, 68);
    else if (current && current.dark) setLiquid(current.color, 58);
  }

  /* ---------------- gameplay ---------------- */

  function addMaterial(i) {
    if (busy) return;
    var empty = slots.indexOf(null);
    if (empty === -1) {
      showToast('三个槽都满了，点槽位倒掉一份。');
      return;
    }
    slots[empty] = i;
    renderSlots();
  }

  function clearSlot(idx) {
    if (busy || slots[idx] === null) return;
    slots[idx] = null;
    renderSlots();
  }

  function resolveCombo() {
    var key = comboKey(slots);
    var idx = rankIndexFor(save.xp);
    var secret = null;
    var regular = null;
    for (var i = 0; i < RECIPES.length; i++) {
      var r = RECIPES[i];
      if (comboKey(r.combo) !== key) continue;
      if (r.secret) secret = r; else regular = r;
    }

    if (secret) {
      if (idx < secret.rank) {
        return {
          dark: true,
          name: '差一点的金边',
          flavor: SECRET_LOCK_LINE,
          color: '#8d7440',
          near: true,
          xp: 4
        };
      }
      var miss = save.miss[secret.name] || 0;
      var chance = Math.min(0.96, 0.62 + miss * 0.12);
      if (Math.random() < chance) {
        delete save.miss[secret.name];
        return { hidden: true, secret: true, recipe: secret };
      }
      save.miss[secret.name] = miss + 1;
      return { dark: true, name: '差一点的金边', flavor: SECRET_MISS_LINE, color: '#8d7440', near: true, xp: 5 };
    }

    if (regular) return { recipe: regular };
    return { dark: true, name: darkName(slots), flavor: randomOf(DARK_LINES), color: '#6d5c50', xp: 3 };
  }

  function mix() {
    if (busy) return;
    if (slots.indexOf(null) !== -1) {
      var missing = slots.filter(function (s) { return s === null; }).length;
      showToast('还差 ' + missing + ' 份材料。');
      return;
    }

    busy = true;
    $('btn-mix').disabled = true;
    var stage = $('stage');
    stage.classList.remove('is-serving', 'is-fail');
    stage.classList.add('is-shaking');
    $('cat-line').textContent = '摇壶中，别催。';
    setLiquid('#c9a06a', 34);

    setTimeout(function () {
      stage.classList.remove('is-shaking');
      var outcome = resolveCombo();
      var wasLocked = false;
      var gained = 0;
      var firstTime = false;

      if (outcome.recipe) {
        var rec = outcome.recipe;
        var id = rec.name;
        firstTime = !has(save.u, id);
        if (firstTime) save.u.push(id);
        if (rec.secret) {
          gained = 60;
          if (!has(save.s, id)) save.s.push(id);
        } else {
          gained = firstTime ? 25 : 10;
        }
        current = {
          name: rec.name,
          flavor: rec.flavor,
          color: rec.color,
          secret: !!rec.secret,
          dark: false
        };
        $('cat-line').textContent = rec.secret
          ? '……这杯，别外传。'
          : (firstTime ? '第一次调这个，记住了。' : '这杯我闭着眼都会。');
        setLiquid(rec.color, rec.secret ? 72 : 68);
      } else {
        current = {
          name: outcome.name,
          flavor: outcome.flavor,
          color: outcome.color,
          secret: false,
          dark: true
        };
        gained = outcome.xp || 3;
        $('cat-line').textContent = outcome.near ? '刚才那下不算，再来。' : '……你确定这是给我喝的？';
        setLiquid(outcome.color, 52);
        stage.classList.add('is-fail');
      }

      save.cups += 1;
      var beforeRank = rankIndexFor(save.xp);
      save.xp += gained;
      var afterRank = rankIndexFor(save.xp);
      save.last = {
        n: current.name,
        f: current.flavor,
        c: current.color,
        s: current.secret ? 1 : 0,
        d: current.dark ? 1 : 0
      };

      if (afterRank > beforeRank) {
        showToast('升级：' + RANKS[afterRank].name);
        $('cat-line').textContent = '从现在起，叫我' + RANKS[afterRank].name + '。';
        if (window.KuroSkill && window.KuroSkill.pet && typeof window.KuroSkill.pet.remind === 'function') {
          try {
            window.KuroSkill.pet.remind(RANK_UP_LINE + RANKS[afterRank].name).catch(function () {});
          } catch (e) { /* host optional */ }
        }
      } else if (firstTime && !current.dark) {
        showToast('新配方解锁：' + current.name);
      } else if (current.dark) {
        showToast('这杯不算数，但熟练度 +' + gained);
      }

      save.v = 1;
      persist();
      renderAll();
      if (current.secret) $('badge').classList.add('is-on');

      stage.classList.add('is-serving');
      busy = false;
      renderSlots();
      setTimeout(function () {
        stage.classList.remove('is-serving', 'is-fail');
        var g = $('glass');
        g.classList.remove('is-hidden');
      }, 700);
    }, 920);
  }

  /* ---------------- storage ---------------- */

  function persist() {
    if (!window.KuroSkill || !window.KuroSkill.storage) return;
    try {
      window.KuroSkill.storage.set('save', save).catch(function () {});
    } catch (e) { /* storage optional */ }
  }

  function restore(payload) {
    if (!payload || typeof payload !== 'object') return;
    if (typeof payload.cups === 'number') save.cups = payload.cups;
    if (typeof payload.xp === 'number') save.xp = payload.xp;
    if (Array.isArray(payload.u)) save.u = payload.u.slice(0, 40);
    if (Array.isArray(payload.s)) save.s = payload.s.slice(0, 10);
    if (payload.miss && typeof payload.miss === 'object') {
      var keep = {};
      Object.keys(payload.miss).slice(0, 8).forEach(function (k) { keep[k] = Math.min(6, Number(payload.miss[k]) || 0); });
      save.miss = keep;
    }
    if (payload.last && typeof payload.last === 'object') {
      save.last = payload.last;
      current = {
        name: String(payload.last.n || ''),
        flavor: String(payload.last.f || ''),
        color: String(payload.last.c || '#c9a06a'),
        secret: !!payload.last.s,
        dark: !!payload.last.d
      };
    }
  }

  /* ---------------- book ---------------- */

  function renderBook() {
    var grid = $('book-grid');
    grid.innerHTML = '';
    var count = 0;
    RECIPES.forEach(function (r) {
      var unlocked = has(save.u, r.name);
      if (unlocked) count += 1;
      var row = document.createElement('div');
      row.className = 'entry' + (r.secret ? ' is-secret' : '') + (unlocked ? '' : ' is-locked');
      var dots = '<div class="en-dots">' + r.combo.map(function (i) {
        var m = MATERIALS[i];
        return '<i style="background:' + (unlocked ? m.color : '#322d3d') + ';box-shadow:' + (unlocked ? '0 0 6px ' + m.color : 'none') + '"></i>';
      }).join('') + '</div>';
      var title = unlocked ? r.name : (r.secret ? '金边 · ？？？' : '？？？');
      var sub = '';
      if (r.secret) {
        sub = '<div class="en-req">' + RANKS[r.rank].name + (unlocked ? ' · 已解锁' : '') + '</div>';
      } else if (unlocked) {
        sub = '<div class="en-flavor">' + r.flavor + '</div>';
      } else {
        sub = '<div class="en-flavor">未解锁</div>';
      }
      row.innerHTML = dots + '<div class="en-name">' + title + '</div>' + sub;
      grid.appendChild(row);
    });
    $('book-sub').textContent = '已解锁 ' + count + ' / ' + RECIPES.length;
  }

  /* ---------------- poster (1080 x 1440) ---------------- */

  function drawDarkCat(ctx, cx, base, h) {
    var s = h / 620;
    ctx.save();
    ctx.translate(cx, base);
    ctx.scale(s, s);
    ctx.lineWidth = 3 / s;

    ctx.fillStyle = '#0c0a14';
    ctx.strokeStyle = 'rgba(255,200,140,.20)';
    ctx.beginPath();
    ctx.moveTo(-140, 0);
    ctx.lineTo(-140, -190);
    ctx.quadraticCurveTo(-140, -230, -90, -230);
    ctx.lineTo(90, -230);
    ctx.quadraticCurveTo(140, -230, 140, -190);
    ctx.lineTo(140, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    var hy = -330;
    ctx.beginPath();
    ctx.moveTo(-86, hy - 46);
    ctx.lineTo(-76, hy - 128);
    ctx.lineTo(-34, hy - 66);
    ctx.closePath();
    ctx.fillStyle = '#0c0a14';
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(86, hy - 46);
    ctx.lineTo(76, hy - 128);
    ctx.lineTo(34, hy - 66);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(0, hy, 108, 88, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    var eye = ctx.createRadialGradient(-34, hy - 6, 2, -34, hy, 26);
    eye.addColorStop(0, '#fff3d2');
    eye.addColorStop(0.45, '#ffc46b');
    eye.addColorStop(1, '#b96a2c');
    ctx.fillStyle = eye;
    ctx.beginPath(); ctx.ellipse(-34, hy, 24, 18, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(34, hy, 24, 18, 0, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = '#241a22';
    ctx.beginPath(); ctx.ellipse(-34, hy, 9, 15, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(34, hy, 9, 15, 0, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = 'rgba(255,246,226,.95)';
    ctx.beginPath(); ctx.arc(-41, hy - 8, 6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(27, hy - 8, 6, 0, Math.PI * 2); ctx.fill();

    ctx.strokeStyle = 'rgba(255,255,255,.16)';
    ctx.lineWidth = 2;
    for (var k = 0; k < 3; k++) {
      ctx.beginPath();
      ctx.moveTo(-104, hy + 14 + k * 12);
      ctx.lineTo(-176, hy + 6 + k * 16);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(104, hy + 14 + k * 12);
      ctx.lineTo(176, hy + 6 + k * 16);
      ctx.stroke();
    }

    ctx.strokeStyle = 'rgba(255,214,164,.30)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-124, -208);
    ctx.quadraticCurveTo(0, -246, 124, -208);
    ctx.stroke();

    ctx.restore();
  }

  function glassPath(ctx, cx, base, w, h) {
    ctx.beginPath();
    ctx.moveTo(cx - w / 2, base - h);
    ctx.lineTo(cx + w / 2, base - h);
    ctx.lineTo(cx + w / 2, base - h * 0.34);
    ctx.quadraticCurveTo(cx + w / 2, base, cx, base);
    ctx.quadraticCurveTo(cx - w / 2, base, cx - w / 2, base - h * 0.34);
    ctx.closePath();
  }

  function drawPoster(ctx, img) {
    var W = 1080;
    var H = 1440;
    var secret = !!(current && current.secret);
    var color = current ? current.color : '#c9a06a';

    ctx.clearRect(0, 0, W, H);

    if (secret) {
      ctx.fillStyle = '#030304';
      ctx.fillRect(0, 0, W, H);
    } else {
      var bg = ctx.createLinearGradient(0, 0, 120, H);
      bg.addColorStop(0, '#241F30');
      bg.addColorStop(0.42, '#16141F');
      bg.addColorStop(1, '#0C0B13');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);
    }

    var glow = ctx.createRadialGradient(540, 250, 20, 540, 250, secret ? 420 : 620);
    glow.addColorStop(0, secret ? 'rgba(231,193,105,.10)' : 'rgba(255,201,138,.30)');
    glow.addColorStop(0.5, secret ? 'rgba(231,193,105,.03)' : 'rgba(255,201,138,.10)');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, 1100);

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(540, 60);
    ctx.lineTo(112, 1010);
    ctx.lineTo(968, 1010);
    ctx.closePath();
    var cone = ctx.createLinearGradient(540, 60, 540, 1010);
    cone.addColorStop(0, secret ? 'rgba(231,193,105,.07)' : 'rgba(255,214,164,.20)');
    cone.addColorStop(0.55, secret ? 'rgba(231,193,105,.025)' : 'rgba(255,201,138,.06)');
    cone.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = cone;
    ctx.fill();
    ctx.restore();

    if (img) {
      var maxW = 720;
      var maxH = 760;
      var ratio = Math.min(maxW / img.width, maxH / img.height);
      var dw = img.width * ratio;
      var dh = img.height * ratio;
      ctx.drawImage(img, 540 - dw / 2, 1010 - dh, dw, dh);
    } else {
      drawDarkCat(ctx, 540, 1012, 640);
    }

    ctx.fillStyle = secret ? '#040406' : '#07070b';
    ctx.fillRect(0, 1010, W, H - 1010);

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 1010, W, 300);
    ctx.clip();
    if (img) {
      ctx.save();
      ctx.globalAlpha = 0.10;
      ctx.translate(540, 1010);
      ctx.scale(1, -1);
      var rw = Math.min(720, img.width * Math.min(720 / img.width, 760 / img.height));
      var rh = rw * (img.height / img.width);
      ctx.drawImage(img, -rw / 2, 0, rw, rh);
      ctx.restore();
    }
    var refl = ctx.createLinearGradient(0, 1010, 0, 1320);
    refl.addColorStop(0, secret ? 'rgba(231,193,105,.045)' : 'rgba(255,206,150,.13)');
    refl.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = refl;
    ctx.fillRect(0, 1010, W, 310);
    ctx.restore();

    var edge = ctx.createLinearGradient(0, 0, W, 0);
    edge.addColorStop(0, 'rgba(255,214,160,0)');
    edge.addColorStop(0.2, secret ? 'rgba(231,193,105,.45)' : 'rgba(255,214,160,.34)');
    edge.addColorStop(0.5, secret ? 'rgba(245,225,170,.9)' : 'rgba(255,238,205,.8)');
    edge.addColorStop(0.8, secret ? 'rgba(231,193,105,.4)' : 'rgba(255,214,160,.3)');
    edge.addColorStop(1, 'rgba(255,214,160,0)');
    ctx.fillStyle = edge;
    ctx.fillRect(0, 1008, W, 3);

    var sheen = ctx.createRadialGradient(600, 1010, 10, 600, 1010, 300);
    sheen.addColorStop(0, secret ? 'rgba(231,193,105,.05)' : 'rgba(255,212,162,.18)');
    sheen.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 1010, W, 120);

    var gx = 540;
    var gy = 1012;
    var gw = 196;
    var gh = 268;

    ctx.save();
    glassPath(ctx, gx, gy, gw, gh);
    var glassFill = ctx.createLinearGradient(0, gy - gh, 0, gy);
    glassFill.addColorStop(0, 'rgba(255,255,255,.16)');
    glassFill.addColorStop(0.5, 'rgba(255,255,255,.05)');
    glassFill.addColorStop(1, 'rgba(255,255,255,.12)');
    ctx.fillStyle = glassFill;
    ctx.fill();

    glassPath(ctx, gx, gy - 4, gw, gh);
    ctx.clip();
    var lh = gh * (secret ? 0.74 : 0.68);
    var liq = ctx.createLinearGradient(0, gy - lh, 0, gy);
    liq.addColorStop(0, color);
    liq.addColorStop(1, 'rgba(0,0,0,.55)');
    ctx.fillStyle = liq;
    ctx.fillRect(gx - gw / 2, gy - lh, gw, lh);
    ctx.restore();

    ctx.save();
    glassPath(ctx, gx, gy, gw, gh);
    ctx.strokeStyle = 'rgba(255,255,255,.30)';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();

    ctx.beginPath();
    ctx.ellipse(gx, gy - gh, gw / 2, 9, 0, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,255,255,.34)';
    ctx.lineWidth = 3;
    ctx.stroke();

    var shine = ctx.createLinearGradient(0, gy - gh, 0, gy);
    shine.addColorStop(0, 'rgba(255,255,255,.55)');
    shine.addColorStop(1, 'rgba(255,255,255,.02)');
    ctx.fillStyle = shine;
    ctx.fillRect(gx - gw / 2 + 22, gy - gh + 26, 14, gh * 0.5);

    if (secret) {
      ctx.strokeStyle = '#e7c169';
      ctx.lineWidth = 7;
      ctx.strokeRect(38, 38, W - 76, H - 76);
      ctx.strokeStyle = 'rgba(231,193,105,.35)';
      ctx.lineWidth = 2;
      ctx.strokeRect(52, 52, W - 104, H - 104);
    }

    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';
    ctx.fillStyle = secret ? 'rgba(231,193,105,.55)' : 'rgba(242,231,211,.34)';
    ctx.font = '500 22px "Helvetica Neue", Arial, sans-serif';
    drawTracked(ctx, 'K U R O C A T   ·   C A T   T A I L   B A R', 60, 92, 1, 'left');

    var name = current ? current.name : '还没点单';
    var color2 = secret ? '#E9C46A' : '#F8ECD8';
    var size = 92;
    var family = '"Songti SC", "STSong", "Noto Serif CJK SC", "SimSun", Georgia, serif';
    ctx.font = '600 ' + size + 'px ' + family;
    while (ctx.measureText(name).width > 880 && size > 52) {
      size -= 4;
      ctx.font = '600 ' + size + 'px ' + family;
    }
    ctx.fillStyle = color2;
    if (secret) {
      ctx.shadowColor = 'rgba(231,193,105,.55)';
      ctx.shadowBlur = 26;
    }
    drawTracked(ctx, name, W / 2, 1196, 6);
    ctx.shadowBlur = 0;
    ctx.shadowColor = 'transparent';

    if (secret) {
      ctx.fillStyle = 'rgba(231,193,105,.85)';
      ctx.font = '500 26px "Helvetica Neue", Arial, sans-serif';
      drawTracked(ctx, 'H I D D E N   ·   隐 藏 款', W / 2, 1104, 4);
    } else {
      ctx.fillStyle = 'rgba(242,231,211,.38)';
      ctx.font = '500 24px "Helvetica Neue", Arial, sans-serif';
      drawTracked(ctx, 'C A T - T A I L   N O . ' + save.cups, W / 2, 1104, 3);
    }

    var flavor = current ? current.flavor : '三份材料，一次机会，猫说了算。';
    ctx.fillStyle = secret ? 'rgba(201,178,122,.94)' : 'rgba(179,168,146,.95)';
    ctx.font = '400 32px "PingFang SC", "Microsoft YaHei", sans-serif';
    while (ctx.measureText(flavor).width > 880) {
      ctx.font = '400 28px "PingFang SC", "Microsoft YaHei", sans-serif';
    }
    drawTracked(ctx, flavor, W / 2, 1268, 2);

    ctx.fillStyle = secret ? 'rgba(231,193,105,.55)' : 'rgba(140,132,154,.75)';
    ctx.font = '400 26px "PingFang SC", "Microsoft YaHei", sans-serif';
    drawTracked(ctx, '第 ' + save.cups + ' 杯 · 倒带', W / 2, 1352, 3);

    ctx.textAlign = 'left';
  }

  function drawTracked(ctx, text, x, y, tracking, align) {
    var chars = Array.from(String(text));
    ctx.textAlign = 'left';
    var widths = chars.map(function (c) { return ctx.measureText(c).width; });
    var total = widths.reduce(function (a, b) { return a + b; }, 0) + tracking * (chars.length - 1);
    var cur = align === 'left' ? x : x - total / 2;
    for (var i = 0; i < chars.length; i++) {
      ctx.fillText(chars[i], cur, y);
      cur += widths[i] + tracking;
    }
  }

  function loadImage(url) {
    return new Promise(function (resolve) {
      if (!url) { resolve(null); return; }
      var img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = function () { resolve(null); };
      img.src = url;
    });
  }

  function openPoster() {
    if (!current) {
      showToast('先让猫调一杯，再分享。');
      return;
    }
    $('poster').hidden = false;
    $('poster-note').textContent = '图片只在本机生成，不会上传。';
    var canvas = $('poster-canvas');
    var ctx = canvas.getContext('2d');

    var prep = Promise.resolve(posterCatUrl);
    if (liveHost && window.KuroSkill && window.KuroSkill.pet && typeof window.KuroSkill.pet.captureSnapshot === 'function') {
      prep = window.KuroSkill.pet.captureSnapshot({ width: 900, height: 1100 })
        .then(function (res) {
          if (res && res.dataUrl) posterCatUrl = res.dataUrl;
          return posterCatUrl;
        })
        .catch(function () { return posterCatUrl; });
    }

    prep.then(function (url) {
      return loadImage(url);
    }).then(function (img) {
      drawPoster(ctx, img);
      $('poster-note').textContent = img
        ? '已抓拍你当前的猫咪 · 1080 × 1440 · 本地生成'
        : '未检测到猫咪实拍，已用内置线条猫 · 1080 × 1440';
    });
  }

  function posterDataUrl() {
    return $('poster-canvas').toDataURL('image/png');
  }

  function savePng() {
    var dataUrl = posterDataUrl();
    var fname = 'KuroCat-CatTail-No' + save.cups + '.png';
    if (liveHost && window.KuroSkill && window.KuroSkill.image) {
      window.KuroSkill.image.savePng(dataUrl, fname).then(function (res) {
        showToast(res && res.path ? '已保存：' + res.path : '已保存 PNG');
      }).catch(function () {
        showToast('保存失败，试试复制图。');
      });
    } else {
      var a = document.createElement('a');
      a.href = dataUrl;
      a.download = fname;
      a.click();
      showToast('预览模式：已下载 PNG');
    }
  }

  function copyPng() {
    var dataUrl = posterDataUrl();
    if (liveHost && window.KuroSkill && window.KuroSkill.image) {
      window.KuroSkill.image.copyPng(dataUrl).then(function () {
        showToast('已复制到剪贴板');
      }).catch(function () {
        showToast('复制失败，试试保存 PNG。');
      });
    } else {
      showToast('预览模式暂不支持剪贴板，请用保存。');
    }
  }

  /* ---------------- snapshot ---------------- */

  function refreshCat() {
    if (!liveHost || !window.KuroSkill || !window.KuroSkill.pet) return;
    if (typeof window.KuroSkill.pet.captureSnapshot !== 'function') return;
    try {
      window.KuroSkill.pet.captureSnapshot({ width: 640, height: 780 })
        .then(function (res) {
          if (res && res.dataUrl) {
            snapshotUrl = res.dataUrl;
            var img = $('cat-img');
            img.src = snapshotUrl;
            img.classList.remove('is-hidden');
            $('cat-art').classList.add('is-hidden');
          }
        })
        .catch(function () {});
    } catch (e) { /* host optional */ }
  }

  /* ---------------- wiring ---------------- */

  function bind() {
    $('btn-mix').addEventListener('click', mix);
    $('btn-book').addEventListener('click', function () {
      renderBook();
      $('book').hidden = false;
    });
    $('btn-book-close').addEventListener('click', function () { $('book').hidden = true; });
    $('btn-share').addEventListener('click', openPoster);
    $('btn-poster-close').addEventListener('click', function () { $('poster').hidden = true; });
    $('btn-save').addEventListener('click', savePng);
    $('btn-copy').addEventListener('click', copyPng);

    var slotEls = document.querySelectorAll('.slot');
    for (var i = 0; i < slotEls.length; i++) {
      (function (el) {
        el.addEventListener('click', function () {
          clearSlot(Number(el.getAttribute('data-slot')));
        });
      })(slotEls[i]);
    }

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        $('book').hidden = true;
        $('poster').hidden = true;
      }
    });
  }

  function bootstrap() {
    $('cat-art').innerHTML = buildCatArt();
    bind();
    renderAll();

    if (!window.KuroSkill) {
      liveHost = false;
      return;
    }

    liveHost = true;
    try {
      window.KuroSkill.ready().then(function (init) {
        if (init && init.petMeta) {
          catMeta = init.petMeta;
          if (catMeta.name) catName = String(catMeta.name);
        }
        return window.KuroSkill.storage ? window.KuroSkill.storage.get('save').catch(function () { return null; }) : null;
      }).then(function (payload) {
        restore(payload);
        renderAll();
        refreshCat();
        if (window.KuroSkill.on) {
          window.KuroSkill.on('pet-changed', function () {
            refreshCat();
            posterCatUrl = '';
          });
        }
      }).catch(function () {
        renderAll();
      });
    } catch (e) {
      renderAll();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap);
  } else {
    bootstrap();
  }
})();
