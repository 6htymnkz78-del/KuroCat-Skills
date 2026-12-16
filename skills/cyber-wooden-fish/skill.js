(function () {
  'use strict';

  var FINAL_TARGET = 10000000;
  var TAP_MAX_PER_TICK = 10;
  var TAP_GAP_MS = 72;
  var HISTORY_LIMIT = 120;
  var STORE_KEY = 'cyber-wooden-fish-v1';
  var api = window.KuroSkill || null;

  var REALMS = [
    { zh: '炼气', en: 'Qi Refining', shortEn: 'Qi', start: 0 },
    { zh: '筑基', en: 'Foundation', shortEn: 'Foundation', start: 10000 },
    { zh: '结丹', en: 'Core Formation', shortEn: 'Core', start: 50000 },
    { zh: '元婴', en: 'Nascent Soul', shortEn: 'Nascent', start: 150000 },
    { zh: '化神', en: 'Deity Transformation', shortEn: 'Deity', start: 400000 },
    { zh: '炼虚', en: 'Void Refinement', shortEn: 'Void', start: 800000 },
    { zh: '合体', en: 'Body Integration', shortEn: 'Body', start: 1400000 },
    { zh: '大乘', en: 'Mahayana', shortEn: 'Mahayana', start: 2200000 },
    { zh: '渡劫', en: 'Tribulation', shortEn: 'Tribulation', start: 3200000 },
    { zh: '真仙', en: 'True Immortal', shortEn: 'Immortal', start: 4500000 },
    { zh: '金仙', en: 'Golden Immortal', shortEn: 'Golden', start: 6000000 },
    { zh: '太乙', en: 'Taiyi', shortEn: 'Taiyi', start: 7300000 },
    { zh: '大罗', en: 'Daluo', shortEn: 'Daluo', start: 8600000 },
    { zh: '道祖', en: 'Dao Ancestor', shortEn: 'Dao', start: 10000000 }
  ];

  var LAYERS = [
    { zh: '一层', en: 'Layer 1' },
    { zh: '二层', en: 'Layer 2' },
    { zh: '三层', en: 'Layer 3' },
    { zh: '四层', en: 'Layer 4' },
    { zh: '五层', en: 'Layer 5' },
    { zh: '六层', en: 'Layer 6' },
    { zh: '七层', en: 'Layer 7' },
    { zh: '八层', en: 'Layer 8' },
    { zh: '九层', en: 'Layer 9' },
    { zh: '圆满', en: 'Perfection' }
  ];

  var I18N = {
    zh: {
      appTitle: '赛博木鱼·键鼠版',
      appSub: 'KuroCat · 本地离线',
      local: '本地',
      soundOn: '木鱼声：开',
      soundOff: '木鱼声：关',
      stageTag: '键盘 + 鼠标',
      resetNote: '今日数据 00:00 重置',
      summaryTitle: '今日总结',
      keysLabel: '按键',
      clicksLabel: '鼠标',
      todayMeritLabel: '今日功德',
      times: '次',
      cultivationTitle: '当前修为',
      unitTaps: '响',
      nextLayer: '下一层 {n}',
      nextRealm: '下一境 {name} · {n}',
      finalLayer: '已至道祖',
      breakthrough: '突破 · {name}',
      clockLabel: '下班倒计时',
      clockDone: '已下班',
      clockSub: '{time} 下班',
      salaryLabel: '今日工资',
      salarySub: '时薪 ¥{wage}',
      diaryTitle: '功德日记',
      bestBadge: '最高',
      settingsTitle: '设置',
      startLabel: '上班时间',
      endLabel: '下班时间',
      lunchStartLabel: '午休开始',
      lunchEndLabel: '午休结束',
      wageLabel: '时薪（元）',
      recentTab: '最近',
      rankTab: '排行',
      diaryDetail: '{date} · 按键 {keys} · 鼠标 {clicks} · 功德 {merit}',
      cancel: '取消',
      save: '保存',
      footer: '仅统计按键/点击次数 · 不读取内容 · 本地离线',
      plusOne: '功德 +1'
    },
    en: {
      appTitle: 'Cyber Wooden Fish · Keys & Clicks',
      appSub: 'KuroCat · Local & offline',
      local: 'Local',
      soundOn: 'Sound: on',
      soundOff: 'Sound: off',
      stageTag: 'Keys + Mouse',
      resetNote: 'Today resets at 00:00',
      summaryTitle: 'Today',
      keysLabel: 'Keys',
      clicksLabel: 'Clicks',
      todayMeritLabel: 'Today’s merit',
      times: '',
      cultivationTitle: 'Cultivation',
      unitTaps: 'taps',
      nextLayer: 'Next layer {n}',
      nextRealm: 'Next realm {name} · {n}',
      finalLayer: 'Dao Ancestor',
      breakthrough: 'Breakthrough · {name}',
      clockLabel: 'Off-work in',
      clockDone: 'Off work',
      clockSub: 'Off at {time}',
      salaryLabel: 'Today’s pay',
      salarySub: '¥{wage}/hr',
      diaryTitle: 'Merit diary',
      bestBadge: 'Best',
      settingsTitle: 'Settings',
      startLabel: 'Work start',
      endLabel: 'Work end',
      lunchStartLabel: 'Lunch start',
      lunchEndLabel: 'Lunch end',
      wageLabel: 'Hourly wage',
      recentTab: 'Recent',
      rankTab: 'Ranking',
      diaryDetail: '{date} · Keys {keys} · Clicks {clicks} · Merit {merit}',
      cancel: 'Cancel',
      save: 'Save',
      footer: 'Counts keys & clicks only · never reads content · local & offline',
      plusOne: 'Merit +1'
    }
  };

  var state = {
    live: false,
    lang: 'zh',
    date: '',
    keys: 0,
    clicks: 0,
    lastKeys: 0,
    lastClicks: 0,
    lastLevel: null,
    cumulative: 0,
    historyTotal: null,
    history: [],
    settings: { start: '09:00', end: '18:00', lunchStart: '12:00', lunchEnd: '13:00', wage: 32.97 },
    diaryMode: 'recent',
    selectedDate: '',
    finalSeen: false,
    muted: false,
    saveAt: 0,
    dirty: false,
    strikeToken: 0,
    toastTimer: null,
    tapTimers: [],
    liveTimers: [],
    audio: null,
    noise: null
  };

  function $(id) {
    return document.getElementById(id);
  }

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function dict() {
    return I18N[state.lang] || I18N.zh;
  }

  function t(key, vars) {
    var table = dict();
    var text = table[key] != null ? table[key] : (I18N.zh[key] != null ? I18N.zh[key] : key);
    if (vars) {
      Object.keys(vars).forEach(function (name) {
        text = text.split('{' + name + '}').join(String(vars[name]));
      });
    }
    return text;
  }

  var numberFormatter = new Intl.NumberFormat('en-US');

  function fmt(value) {
    var n = Number(value);
    if (!Number.isFinite(n)) n = 0;
    return numberFormatter.format(Math.max(0, Math.round(n)));
  }

  function pad2(value) {
    return String(value).padStart(2, '0');
  }

  function localISO(date) {
    var d = date || new Date();
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  function dateLabel(iso) {
    var value = iso || localISO();
    return value.split('-').join('/');
  }

  function detectLang() {
    var query = '';
    try {
      query = new URLSearchParams(window.location.search).get('lang') || '';
    } catch (err) {
      query = '';
    }
    var raw = query || navigator.language || 'zh-CN';
    return String(raw).toLowerCase().indexOf('zh') === 0 ? 'zh' : 'en';
  }

  function applyI18n() {
    document.documentElement.lang = state.lang === 'zh' ? 'zh-CN' : 'en-US';
    var table = dict();
    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      var key = el.getAttribute('data-i18n');
      if (table[key] != null) el.textContent = table[key];
    });
    document.querySelectorAll('[data-i18n-title]').forEach(function (el) {
      var key = el.getAttribute('data-i18n-title');
      if (table[key] != null) {
        el.title = table[key];
        el.setAttribute('aria-label', table[key]);
      }
    });
    var fish = $('fish-hit');
    if (fish) fish.setAttribute('aria-label', state.lang === 'zh' ? '试敲木鱼（不记功德）' : 'Try a tap (does not count merit)');
  }

  function setLang(lang) {
    var next = String(lang || '').toLowerCase().indexOf('zh') === 0 ? 'zh' : 'en';
    if (next === state.lang) return;
    state.lang = next;
    applyI18n();
    buildRealmNodes();
    render();
  }

  function realmName(realm) {
    return state.lang === 'zh' ? realm.zh : realm.en;
  }

  function nodeName(realm) {
    return state.lang === 'zh' ? realm.zh : realm.shortEn;
  }

  function levelAt(total) {
    var value = Math.max(0, Number(total) || 0);
    var realmIndex = 0;
    for (var i = 0; i < REALMS.length; i++) {
      if (value >= REALMS[i].start) realmIndex = i;
      else break;
    }
    if (realmIndex >= REALMS.length - 1) {
      return {
        realmIndex: realmIndex,
        layerIndex: 9,
        realm: REALMS[realmIndex],
        layer: LAYERS[9],
        name: realmName(REALMS[realmIndex]) + ' · ' + LAYERS[9][state.lang],
        realmFraction: 1,
        layerFraction: 1,
        layerStart: FINAL_TARGET,
        layerEnd: null,
        nextThreshold: null,
        final: true
      };
    }

    var start = REALMS[realmIndex].start;
    var end = REALMS[realmIndex + 1].start;
    var span = Math.max(1, end - start);
    var realmFraction = clamp((value - start) / span, 0, 1);
    var layerIndex = clamp(Math.floor(realmFraction * 10), 0, 9);
    var layerStart = start + span * layerIndex / 10;
    var layerEnd = start + span * (layerIndex + 1) / 10;
    var layerFraction = clamp((value - layerStart) / (layerEnd - layerStart), 0, 1);
    var layer = LAYERS[layerIndex];

    return {
      realmIndex: realmIndex,
      layerIndex: layerIndex,
      realm: REALMS[realmIndex],
      layer: layer,
      name: realmName(REALMS[realmIndex]) + ' · ' + layer[state.lang],
      realmFraction: realmFraction,
      layerFraction: layerFraction,
      layerStart: layerStart,
      layerEnd: layerEnd,
      nextThreshold: layerEnd,
      final: false
    };
  }

  function levelKey(level) {
    return level.realmIndex * 10 + level.layerIndex;
  }

  function nextLevelText(level) {
    if (level.final) return t('finalLayer');
    if (level.layerIndex >= 9) {
      var next = REALMS[level.realmIndex + 1];
      return t('nextRealm', { name: realmName(next), n: fmt(next.start) });
    }
    return t('nextLayer', { n: fmt(level.layerEnd) });
  }

  function buildRealmNodes() {
    var wrap = $('realm-nodes');
    if (!wrap) return;
    wrap.replaceChildren();
    REALMS.forEach(function (realm, index) {
      var node = document.createElement('span');
      node.className = 'realm-node' + (index === 0 ? ' is-first' : '') + (index === REALMS.length - 1 ? ' is-last' : '');
      node.style.left = (index / (REALMS.length - 1) * 100) + '%';
      node.title = realmName(realm) + ' · ' + fmt(realm.start);
      var dot = document.createElement('i');
      var label = document.createElement('em');
      label.textContent = nodeName(realm);
      node.appendChild(dot);
      node.appendChild(label);
      wrap.appendChild(node);
    });
  }

  function updateRealmNodes(level) {
    document.querySelectorAll('.realm-node').forEach(function (node, index) {
      node.classList.toggle('is-passed', index < level.realmIndex);
      node.classList.toggle('is-current', index === level.realmIndex);
      node.classList.toggle('is-future', index > level.realmIndex);
    });
  }

  function merit() {
    return Math.max(0, state.keys) + Math.max(0, state.clicks);
  }

  function render() {
    var level = levelAt(state.cumulative);
    var keysEl = $('keys-value');
    var clicksEl = $('clicks-value');
    var todayMeritEl = $('today-merit');
    var dateEl = $('today-date');
    var lifeValueEl = $('life-value');
    var lifeFillEl = $('life-fill');
    var cultivationNameEl = $('cultivation-name');
    var cultivationNextEl = $('cultivation-next');
    var lifeCard = document.querySelector('.life-card');

    if (keysEl) keysEl.textContent = fmt(state.keys);
    if (clicksEl) clicksEl.textContent = fmt(state.clicks);
    if (todayMeritEl) todayMeritEl.textContent = fmt(merit());
    if (dateEl) dateEl.textContent = dateLabel(state.date);

    if (lifeValueEl) lifeValueEl.textContent = fmt(state.cumulative);
    if (cultivationNameEl) cultivationNameEl.textContent = level.name;
    if (cultivationNextEl) cultivationNextEl.textContent = nextLevelText(level);

    var fill = level.final ? 100 : ((level.realmIndex + level.realmFraction) / (REALMS.length - 1)) * 100;
    if (lifeFillEl) lifeFillEl.style.width = clamp(fill, 0, 100) + '%';
    if (lifeCard) lifeCard.classList.toggle('is-done', state.cumulative >= FINAL_TARGET);
    updateRealmNodes(level);

    renderSound();
    renderClock();
    renderDiary();
  }

  function renderSound() {
    var button = $('btn-sound');
    if (!button) return;
    var onIcon = button.querySelector('.ico-sound-on');
    var offIcon = button.querySelector('.ico-sound-off');
    if (onIcon) onIcon.hidden = state.muted;
    if (offIcon) offIcon.hidden = !state.muted;
    button.setAttribute('aria-pressed', state.muted ? 'false' : 'true');
    button.title = t(state.muted ? 'soundOff' : 'soundOn');
    button.setAttribute('aria-label', button.title);
  }

  function shiftISO(days) {
    var d = new Date();
    d.setDate(d.getDate() + days);
    return localISO(d);
  }

  function parseTime(value) {
    var match = /^(\d{1,2}):(\d{2})$/.exec(String(value || ''));
    if (!match) return null;
    return clamp(Number(match[1]), 0, 23) * 60 + clamp(Number(match[2]), 0, 59);
  }

  function formatDuration(seconds) {
    var total = Math.max(0, Math.floor(seconds));
    var hours = Math.floor(total / 3600);
    var minutes = Math.floor((total % 3600) / 60);
    var secs = total % 60;
    return pad2(hours) + ':' + pad2(minutes) + ':' + pad2(secs);
  }

  function renderClock() {
    var clockEl = $('clock-value');
    var clockSub = $('clock-sub');
    var salaryEl = $('salary-value');
    var salarySub = $('salary-sub');
    if (!clockEl && !salaryEl) return;

    var start = parseTime(state.settings.start);
    var end = parseTime(state.settings.end);
    if (start == null) start = 9 * 60;
    if (end == null) end = 18 * 60;
    var lunchStart = parseTime(state.settings.lunchStart);
    var lunchEnd = parseTime(state.settings.lunchEnd);
    if (lunchStart == null) lunchStart = 12 * 60;
    if (lunchEnd == null) lunchEnd = 13 * 60;
    var wage = Number(state.settings.wage);
    if (!Number.isFinite(wage) || wage < 0) wage = 0;

    var now = new Date();
    var nowMinutes = now.getHours() * 60 + now.getMinutes() + now.getSeconds() / 60;
    var endDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), Math.floor(end / 60), end % 60, 0, 0);
    var remaining = Math.max(0, (endDate.getTime() - now.getTime()) / 1000);

    if (clockEl) clockEl.textContent = nowMinutes >= end ? t('clockDone') : formatDuration(remaining);
    if (clockSub) clockSub.textContent = t('clockSub', { time: state.settings.end });

    function effectiveMinutes(from, to) {
      var value = Math.max(0, to - from);
      if (lunchEnd > lunchStart) {
        value -= Math.max(0, Math.min(to, lunchEnd) - Math.max(from, lunchStart));
      }
      return Math.max(0, value);
    }

    var worked = effectiveMinutes(start, Math.min(nowMinutes, end));
    var pay = wage * worked / 60;
    if (salaryEl) salaryEl.textContent = '¥' + pay.toFixed(2);
    if (salarySub) salarySub.textContent = t('salarySub', { wage: wage.toFixed(2) });
  }

  function diaryData() {
    var map = {};
    (state.history || []).forEach(function (item) {
      if (!item || !item.date) return;
      var keys = Number(item.keys);
      var clicks = Number(item.clicks);
      if (!Number.isFinite(keys)) keys = 0;
      if (!Number.isFinite(clicks)) clicks = 0;
      map[item.date] = {
        date: item.date,
        keys: Math.max(0, Math.round(keys)),
        clicks: Math.max(0, Math.round(clicks)),
        merit: Math.max(0, Math.round(keys + clicks))
      };
    });
    var today = state.date || localISO();
    map[today] = { date: today, keys: state.keys, clicks: state.clicks, merit: merit() };
    var days = Object.keys(map)
      .map(function (date) { return map[date]; })
      .sort(function (a, b) { return b.date.localeCompare(a.date); });
    if (!days.length) days = [{ date: today, keys: 0, clicks: 0, merit: 0 }];
    return { days: days, today: today };
  }

  function renderDiary() {
    var list = $('diary-list');
    var detail = $('diary-detail');
    if (!list) return;
    var data = diaryData();
    var mode = state.diaryMode === 'rank' ? 'rank' : 'recent';
    var dateSet = {};
    data.days.forEach(function (item) { dateSet[item.date] = true; });
    if (!state.selectedDate || !dateSet[state.selectedDate]) state.selectedDate = data.today;

    document.querySelectorAll('.diary-tab').forEach(function (button) {
      button.classList.toggle('is-active', button.dataset.mode === mode);
    });

    var rows = mode === 'rank'
      ? data.days.slice().sort(function (a, b) {
          if (b.merit !== a.merit) return b.merit - a.merit;
          return b.date.localeCompare(a.date);
        }).slice(0, 3)
      : data.days;

    var scrollTop = list.scrollTop;
    list.replaceChildren();
    rows.forEach(function (item, index) {
      var row = document.createElement('button');
      row.type = 'button';
      row.className = 'diary-row' + (item.date === state.selectedDate ? ' is-selected' : '');
      row.dataset.date = item.date;
      var date = document.createElement('span');
      date.textContent = dateLabel(item.date);
      var right = document.createElement('span');
      right.className = 'diary-right';
      var value = document.createElement('strong');
      value.textContent = fmt(item.merit);
      right.appendChild(value);
      if (mode === 'rank') {
        var badge = document.createElement('span');
        badge.className = 'diary-badge';
        badge.textContent = index === 0 ? t('bestBadge') : String(index + 1);
        right.appendChild(badge);
      }
      row.appendChild(date);
      row.appendChild(right);
      row.addEventListener('click', function () {
        state.selectedDate = item.date;
        renderDiary();
      });
      list.appendChild(row);
    });
    list.scrollTop = scrollTop;

    var selected = data.days.find(function (item) { return item.date === state.selectedDate; }) || data.days[0];
    if (detail) {
      detail.textContent = t('diaryDetail', {
        date: dateLabel(selected.date),
        keys: fmt(selected.keys),
        clicks: fmt(selected.clicks),
        merit: fmt(selected.merit)
      });
    }
  }

  function openSettings(focusId) {
    var sheet = $('settings');
    if (!sheet) return;
    var start = $('set-start');
    var end = $('set-end');
    var lunchStart = $('set-lunch-start');
    var lunchEnd = $('set-lunch-end');
    var wage = $('set-wage');
    if (start) start.value = state.settings.start;
    if (end) end.value = state.settings.end;
    if (lunchStart) lunchStart.value = state.settings.lunchStart;
    if (lunchEnd) lunchEnd.value = state.settings.lunchEnd;
    if (wage) wage.value = String(state.settings.wage);
    sheet.hidden = false;
    if (focusId) {
      window.requestAnimationFrame(function () {
        var el = $(focusId);
        if (el) el.focus();
      });
    }
  }

  function closeSettings() {
    var sheet = $('settings');
    if (sheet) sheet.hidden = true;
  }

  function saveSettings() {
    var start = $('set-start');
    var end = $('set-end');
    var lunchStart = $('set-lunch-start');
    var lunchEnd = $('set-lunch-end');
    var wage = $('set-wage');
    var nextStart = start ? start.value : state.settings.start;
    var nextEnd = end ? end.value : state.settings.end;
    var nextLunchStart = lunchStart ? lunchStart.value : state.settings.lunchStart;
    var nextLunchEnd = lunchEnd ? lunchEnd.value : state.settings.lunchEnd;
    var nextWage = wage ? Number(wage.value) : state.settings.wage;
    if (parseTime(nextStart) == null || parseTime(nextEnd) == null) return;
    if (parseTime(nextLunchStart) == null || parseTime(nextLunchEnd) == null) return;
    if (!Number.isFinite(nextWage) || nextWage < 0) nextWage = 0;
    state.settings = {
      start: nextStart,
      end: nextEnd,
      lunchStart: nextLunchStart,
      lunchEnd: nextLunchEnd,
      wage: Math.round(nextWage * 100) / 100
    };
    closeSettings();
    render();
    persist(true);
  }

  function applyDay(day, options) {
    if (!day) return;
    var opts = options || {};
    var totalKeys = Number(day.totalKeys);
    var totalClicks = Number(day.totalClicks);
    if (!Number.isFinite(totalKeys)) totalKeys = 0;
    if (!Number.isFinite(totalClicks)) totalClicks = 0;
    totalKeys = Math.max(0, Math.floor(totalKeys));
    totalClicks = Math.max(0, Math.floor(totalClicks));

    var date = typeof day.date === 'string' && day.date ? day.date : (state.date || localISO());
    var sameDay = date === state.date;
    var delta = 0;

    if (!sameDay) {
      state.date = date;
      state.keys = totalKeys;
      state.clicks = totalClicks;
      state.lastKeys = totalKeys;
      state.lastClicks = totalClicks;
    } else {
      delta = Math.max(0, totalKeys - state.lastKeys) + Math.max(0, totalClicks - state.lastClicks);
      state.keys = totalKeys;
      state.clicks = totalClicks;
      state.lastKeys = totalKeys;
      state.lastClicks = totalClicks;
    }

    if (!opts.silent && delta > 0) {
      scheduleTaps(delta);
    }

    render();
    persist(false);
  }

  function scheduleTaps(delta) {
    state.tapTimers.forEach(function (timer) {
      window.clearTimeout(timer);
    });
    state.tapTimers = [];
    var count = clamp(delta, 1, TAP_MAX_PER_TICK);
    for (var i = 0; i < count; i++) {
      (function (index) {
        state.tapTimers.push(window.setTimeout(function () {
          strike({ index: index, combo: delta, manual: false });
        }, index * TAP_GAP_MS));
      })(i);
    }
  }

  function strike(options) {
    var opts = options || {};
    var stage = $('stage');
    var mallet = $('mallet-group');
    var fish = document.querySelector('.fish');
    if (!stage || !mallet || !fish) return;

    state.strikeToken += 1;
    var token = state.strikeToken;
    mallet.classList.remove('is-striking');
    fish.classList.remove('is-hit');
    void mallet.getBoundingClientRect();
    mallet.classList.add('is-striking');
    fish.classList.add('is-hit');

    var point = impactPoint(stage);
    spawnImpact(point.x, point.y, opts.combo > 10);
    spawnFloat(t('plusOne'), 43 + Math.random() * 15, 40 + Math.random() * 12, false);

    playTok(opts.index || 0, opts.combo || 1);

    window.setTimeout(function () {
      if (state.strikeToken !== token) return;
      mallet.classList.remove('is-striking');
      fish.classList.remove('is-hit');
    }, 320);
  }

  function impactPoint(stage) {
    var rect = stage.getBoundingClientRect();
    if (!rect.width || !rect.height) return { x: rect.width * 0.7, y: rect.height * 0.5 };
    var scale = Math.min(rect.width / 520, rect.height / 340);
    var offsetX = (rect.width - 520 * scale) / 2;
    var offsetY = rect.height - 340 * scale;
    return { x: offsetX + 312 * scale, y: offsetY + 176 * scale };
  }

  function spawnFloat(text, xPercent, yPercent, combo) {
    var layer = $('float-layer');
    if (!layer) return;
    while (layer.childElementCount > 16) layer.firstElementChild.remove();
    var el = document.createElement('span');
    el.className = 'float-text' + (combo ? ' is-combo' : '');
    el.textContent = text;
    el.style.left = xPercent + '%';
    el.style.top = yPercent + '%';
    layer.appendChild(el);
    window.setTimeout(function () {
      el.remove();
    }, 1450);
  }

  function spawnImpact(x, y, strong) {
    var layer = $('impact-layer');
    if (!layer) return;
    while (layer.childElementCount > 6) layer.firstElementChild.remove();
    var el = document.createElement('span');
    el.className = 'impact-ring' + (strong ? ' is-strong' : '');
    el.style.left = x + 'px';
    el.style.top = y + 'px';
    layer.appendChild(el);
    window.setTimeout(function () {
      el.remove();
    }, 520);
  }

  function showToast(text) {
    var toast = $('ach-toast');
    var name = $('ach-toast-name');
    if (!toast || !name) return;
    name.textContent = text;
    var live = $('live');
    if (live) live.textContent = text;
    toast.hidden = false;
    window.requestAnimationFrame(function () {
      toast.classList.add('is-visible');
    });
    if (state.toastTimer) window.clearTimeout(state.toastTimer);
    state.toastTimer = window.setTimeout(function () {
      toast.classList.remove('is-visible');
      window.setTimeout(function () {
        toast.hidden = true;
      }, 240);
      state.toastTimer = null;
    }, 2200);
  }

  function manualStrike() {
    ensureAudio();
    strike({ index: 0, combo: 1, manual: true });
  }

  function ensureAudio() {
    if (state.muted) return null;
    if (!state.audio) {
      var Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      try {
        state.audio = new Ctor();
      } catch (err) {
        return null;
      }
    }
    if (state.audio.state === 'suspended') {
      state.audio.resume().catch(function () {});
    }
    return state.audio;
  }

  function noiseBuffer(ctx) {
    if (state.noise) return state.noise;
    var length = Math.max(1, Math.floor(ctx.sampleRate * 0.05));
    var buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    var data = buffer.getChannelData(0);
    for (var i = 0; i < length; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    }
    state.noise = buffer;
    return buffer;
  }

  function playTok(index, combo) {
    if (state.muted) return;
    var ctx = ensureAudio();
    if (!ctx || ctx.state !== 'running') return;
    var start = ctx.currentTime;
    var pitch = 400 + Math.min(combo || 1, 12) * 14 + (index || 0) * 5;
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(pitch, start);
    osc.frequency.exponentialRampToValueAtTime(170, start + 0.08);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.14, start + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.14);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.15);

    var noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer(ctx);
    var filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 900;
    filter.Q.value = 0.8;
    var ng = ctx.createGain();
    ng.gain.setValueAtTime(0.0001, start);
    ng.gain.exponentialRampToValueAtTime(0.04, start + 0.003);
    ng.gain.exponentialRampToValueAtTime(0.0001, start + 0.05);
    noise.connect(filter);
    filter.connect(ng);
    ng.connect(ctx.destination);
    noise.start(start);
    noise.stop(start + 0.06);
  }

  function playChime() {
    if (state.muted) return;
    var ctx = ensureAudio();
    if (!ctx || ctx.state !== 'running') return;
    var start = ctx.currentTime + 0.02;
    [659.25, 880].forEach(function (frequency, index) {
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = frequency;
      var noteStart = start + index * 0.09;
      gain.gain.setValueAtTime(0.0001, noteStart);
      gain.gain.exponentialRampToValueAtTime(0.04, noteStart + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, noteStart + 0.65);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(noteStart);
      osc.stop(noteStart + 0.7);
    });
  }

  function toggleSound() {
    state.muted = !state.muted;
    renderSound();
    if (!state.muted) {
      ensureAudio();
      playTok(0, 1);
    }
    persist(true);
  }

  function persist(force) {
    if (!state.live || !api || !api.storage) return;
    var now = Date.now();
    if (!force && now - state.saveAt < 8000) {
      state.dirty = true;
      return;
    }
    state.saveAt = now;
    state.dirty = false;
    api.storage.set(STORE_KEY, {
      v: 1,
      cumulative: Math.max(0, Math.floor(state.cumulative)),
      historyTotal: state.historyTotal == null ? null : Math.max(0, Math.floor(state.historyTotal)),
      muted: !!state.muted,
      finalSeen: !!state.finalSeen,
      settings: {
        start: state.settings.start,
        end: state.settings.end,
        lunchStart: state.settings.lunchStart,
        lunchEnd: state.settings.lunchEnd,
        wage: state.settings.wage
      }
    }).catch(function () {});
  }

  function loadSavedState(saved) {
    if (!saved || typeof saved !== 'object') return;
    if (saved.cumulative != null && Number.isFinite(Number(saved.cumulative))) {
      state.cumulative = Math.max(0, Number(saved.cumulative));
    }
    if (saved.historyTotal != null && Number.isFinite(Number(saved.historyTotal))) {
      state.historyTotal = Math.max(0, Number(saved.historyTotal));
    }
    if (saved.settings && typeof saved.settings === 'object') {
      if (typeof saved.settings.start === 'string') state.settings.start = saved.settings.start;
      if (typeof saved.settings.end === 'string') state.settings.end = saved.settings.end;
      if (typeof saved.settings.lunchStart === 'string') state.settings.lunchStart = saved.settings.lunchStart;
      if (typeof saved.settings.lunchEnd === 'string') state.settings.lunchEnd = saved.settings.lunchEnd;
      var wage = Number(saved.settings.wage);
      if (Number.isFinite(wage) && wage >= 0) state.settings.wage = wage;
    }
    state.muted = !!saved.muted;
    state.finalSeen = !!saved.finalSeen;
  }

  function checkFinal() {
    if (state.cumulative < FINAL_TARGET) return;
    if (state.finalSeen) return;
    state.finalSeen = true;
    state.dirty = true;
    persist(true);
  }

  function checkLevelUp() {
    var level = levelAt(state.cumulative);
    var key = levelKey(level);
    if (state.lastLevel == null) {
      state.lastLevel = key;
      return;
    }
    if (key > state.lastLevel) {
      state.lastLevel = key;
      showToast(t('breakthrough', { name: level.name }));
      playChime();
    } else if (key < state.lastLevel) {
      state.lastLevel = key;
    }
  }

  function reconcileCumulative(initial) {
    if (!state.live || !api || !api.activity) return;
    api.activity.getHistory(HISTORY_LIMIT).then(function (history) {
      if (!Array.isArray(history)) return;
      var sum = 0;
      var today = localISO();
      var todaySum = 0;
      var diary = [];
      history.forEach(function (item) {
        var keys = Number(item && item.totalKeys);
        var clicks = Number(item && item.totalClicks);
        if (!Number.isFinite(keys)) keys = 0;
        if (!Number.isFinite(clicks)) clicks = 0;
        var total = Math.max(0, keys) + Math.max(0, clicks);
        sum += total;
        if (item && item.date === today) todaySum += total;
        if (item && typeof item.date === 'string') {
          diary.push({ date: item.date, keys: Math.max(0, Math.round(keys)), clicks: Math.max(0, Math.round(clicks)) });
        }
      });
      state.history = diary;
      if (state.historyTotal == null) {
        state.cumulative += todaySum;
        state.historyTotal = sum;
        state.dirty = true;
      } else if (sum > state.historyTotal) {
        state.cumulative += sum - state.historyTotal;
        state.historyTotal = sum;
        state.dirty = true;
      } else if (sum < state.historyTotal) {
        state.historyTotal = sum;
      }
      if (initial) {
        state.lastLevel = levelKey(levelAt(state.cumulative));
      } else {
        checkLevelUp();
      }
      checkFinal();
      render();
      persist(false);
      if (initial) persist(true);
    }).catch(function () {});
  }

  function startLiveTimers() {
    state.liveTimers.forEach(function (timer) {
      window.clearInterval(timer);
    });
    state.liveTimers = [];
    state.liveTimers.push(window.setInterval(function () {
      if (document.visibilityState === 'visible') reconcileCumulative(false);
    }, 3000));
    state.liveTimers.push(window.setInterval(function () {
      if (state.dirty) persist(true);
    }, 8000));
  }

  function refreshDay() {
    if (!state.live || !api || !api.activity) return;
    api.activity.getDay(null).then(function (day) {
      applyDay(day, { silent: false });
    }).catch(function () {});
  }

  function onNewDay() {
    var today = localISO();
    if (today === state.date) return;
    state.date = today;
    state.keys = 0;
    state.clicks = 0;
    state.lastKeys = 0;
    state.lastClicks = 0;
    state.selectedDate = today;
    render();
    if (state.live) refreshDay();
  }

  function updateDate() {
    var dateEl = $('today-date');
    if (dateEl) dateEl.textContent = dateLabel(state.date);
    if (localISO() !== state.date) onNewDay();
  }

  function bootstrapDemo(fallback) {
    state.live = false;
    state.lang = detectLang();
    applyI18n();
    var params;
    try {
      params = new URLSearchParams(window.location.search);
    } catch (err) {
      params = null;
    }
    var demoFlag = !!(params && params.get('demo') === '1');
    var keys = 0;
    var clicks = 0;
    var cumulative = 0;
    if (params) {
      if (params.has('daily')) keys = Number(params.get('daily'));
      else if (demoFlag) keys = 23680;
      if (params.has('clicks')) clicks = Number(params.get('clicks'));
      else if (demoFlag) clicks = 2030;
      if (params.has('cum')) cumulative = Number(params.get('cum'));
      else if (demoFlag) cumulative = 1234567;
    }
    if (!Number.isFinite(keys) || keys < 0) keys = 0;
    if (!Number.isFinite(clicks) || clicks < 0) clicks = 0;
    if (!Number.isFinite(cumulative) || cumulative < 0) cumulative = 0;
    state.date = localISO();
    state.keys = Math.floor(keys);
    state.clicks = Math.floor(clicks);
    state.lastKeys = state.keys;
    state.lastClicks = state.clicks;
    state.cumulative = Math.floor(cumulative);
    state.historyTotal = null;
    state.history = demoFlag
      ? [
          { date: shiftISO(-1), keys: 26000, clicks: 2400 },
          { date: shiftISO(-2), keys: 18000, clicks: 1320 },
          { date: shiftISO(-3), keys: 30000, clicks: 1050 }
        ]
      : [];
    state.lastLevel = levelKey(levelAt(state.cumulative));
    state.finalSeen = state.cumulative >= FINAL_TARGET;
    if (fallback) {
      state.keys = 0;
      state.clicks = 0;
      state.lastKeys = 0;
      state.lastClicks = 0;
      state.cumulative = 0;
      state.finalSeen = false;
      state.history = [];
    }
    state.lastLevel = levelKey(levelAt(state.cumulative));
    render();
  }

  function bootstrapLive() {
    if (!api || typeof api.ready !== 'function') {
      bootstrapDemo(true);
      return;
    }
    api.ready().then(function (ready) {
      if (ready && ready.locale) setLang(ready.locale);
      return api.storage.get(STORE_KEY).catch(function () { return null; }).then(function (saved) {
        loadSavedState(saved);
        state.live = true;
        return api.activity.getDay(null);
      });
    }).then(function (day) {
      applyDay(day, { silent: true });
      reconcileCumulative(true);
      render();
      if (api.on) {
        api.on('activity-tick', function (nextDay) {
          if (nextDay) applyDay(nextDay, { silent: false });
        });
      }
      startLiveTimers();
      persist(true);
    }).catch(function () {
      state.live = false;
      bootstrapDemo(true);
    });
  }

  function bindEvents() {
    var fish = $('fish-hit');
    if (fish) fish.addEventListener('click', manualStrike);

    var sound = $('btn-sound');
    if (sound) sound.addEventListener('click', toggleSound);

    var settingsButton = $('btn-settings');
    if (settingsButton) settingsButton.addEventListener('click', function () { openSettings('set-end'); });

    var clockCard = $('clock-card');
    if (clockCard) clockCard.addEventListener('click', function () { openSettings('set-end'); });
    var salaryCard = $('salary-card');
    if (salaryCard) salaryCard.addEventListener('click', function () { openSettings('set-wage'); });

    document.querySelectorAll('.diary-tab').forEach(function (button) {
      button.addEventListener('click', function () {
        state.diaryMode = button.dataset.mode === 'rank' ? 'rank' : 'recent';
        var list = $('diary-list');
        if (list) list.scrollTop = 0;
        renderDiary();
      });
    });

    var settings = $('settings');
    var settingsClose = $('settings-close');
    var settingsCancel = $('settings-cancel');
    var settingsSave = $('settings-save');
    if (settingsClose) settingsClose.addEventListener('click', closeSettings);
    if (settingsCancel) settingsCancel.addEventListener('click', closeSettings);
    if (settingsSave) settingsSave.addEventListener('click', saveSettings);
    if (settings) {
      settings.addEventListener('click', function (event) {
        if (event.target === settings) closeSettings();
      });
    }

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && settings && !settings.hidden) closeSettings();
    });

    document.addEventListener('pointerdown', function () {
      if (!state.muted) ensureAudio();
    }, { passive: true });

    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'hidden') {
        persist(true);
      } else if (state.live) {
        refreshDay();
        reconcileCumulative(false);
      }
    });

    window.addEventListener('pagehide', function () {
      persist(true);
    });
  }

  function startClock() {
    window.setInterval(function () {
      updateDate();
      renderClock();
    }, 1000);
  }

  function init() {
    state.lang = detectLang();
    state.date = localISO();
    applyI18n();
    buildRealmNodes();
    bindEvents();
    render();
    startClock();
    if (api && typeof api.ready === 'function') {
      bootstrapLive();
    } else {
      bootstrapDemo(false);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
