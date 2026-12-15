/* KuroCat Cat Memo List — 100% local, zero-network skill. */
(function () {
  'use strict';

  var STORE_KEY = 'cat-memo-state-v1';
  var MAX_ITEMS = 200;
  var MAX_REMINDERS = 8;
  var LANG = 'zh';

  var DICT = {
    zh: {
      title: '今日备忘',
      datePrefix: '',
      empty: '清单空空的，写一条让猫猫帮你记着吧',
      clearDone: '清除已完成',
      listTitle: '待办清单',
      tagToday: '今天',
      tagDaily: '每天',
      tagWeekly: '每周',
      tagDone: '已完成',
      tagNext: '下次',
      streakStart: '还没开始，先从一件小事记起 🌱',
      streakSome: '已完成 {d} 件，剩下的慢慢来 🐾',
      streakAll: '今日全部搞定，猫猫给你鼓掌 👏',
      added: '记下啦：{t}',
      needsText: '先写点内容吧',
      copied: '分享图已复制，去粘贴吧',
      saved: '分享图已保存',
      exportFail: '导出失败，请重试',
      demoNote: '本地预览模式：当前不在桌宠客户端内',
      digestTitle: '今日备忘汇总',
      digestSub: '还有 {n} 件待办 · {t}',
      digestAction: '查看清单',
      dueTitle: '该做啦：{t}',
      dueSub: '备忘时间到，猫猫来提醒你',
      dueAction: '知道了',
      doneTitle: '完成打卡：{t}',
      doneSub: '一件小事搞定，继续保持～',
      dockMet: '全完成',
      dockDue: '到点啦',
      dockUnit: '条',
      dockTip: '完成 {d}/{t} · 下一件 {n}',
      dockNoNext: '完成 {d}/{t} · 今日无事啦',
      finishTitle: '备忘时间到！',
      finishSub: '去看看猫猫替你记着的那件事',
      nextLabel: '完成下一件',
      nextTip: '无需开窗，直接勾掉最早的一件待办',
      quiet: '免打扰时段内不冒泡',
      settings: '提醒设置',
      privacy: '🔒 零外网 · 不碰按键内容 · 数据只在本机'
    },
    en: {
      title: "Today's Memo",
      datePrefix: '',
      empty: 'Nothing here — add one and let the cat remember it for you',
      clearDone: 'Clear done',
      listTitle: 'TO-DO LIST',
      tagToday: 'Today',
      tagDaily: 'Daily',
      tagWeekly: 'Weekly',
      tagDone: 'Done',
      tagNext: 'Next',
      streakStart: 'Not started yet — begin with one small thing 🌱',
      streakSome: '{d} done — take the rest at your own pace 🐾',
      streakAll: 'All done for today — the cat applauds 👏',
      added: 'Noted: {t}',
      needsText: 'Write something first',
      copied: 'Share card copied — paste it anywhere',
      saved: 'Share card saved',
      exportFail: 'Export failed, please retry',
      demoNote: 'Local preview: not running inside the pet client',
      digestTitle: 'Daily memo digest',
      digestSub: '{n} items left · {t}',
      digestAction: 'Open list',
      dueTitle: 'Time to: {t}',
      dueSub: 'Your memo reminder is due',
      dueAction: 'Got it',
      doneTitle: 'Done: {t}',
      doneSub: 'One small thing checked off — keep going',
      dockMet: 'All done',
      dockDue: 'Due now',
      dockUnit: 'items',
      dockTip: '{d}/{t} done · next {n}',
      dockNoNext: '{d}/{t} done · nothing else today',
      finishTitle: 'Memo time!',
      finishSub: 'Check the thing your cat kept for you',
      nextLabel: 'Done next',
      nextTip: 'Tick the earliest to-do without opening the window',
      quiet: 'Quiet hours — no bubble',
      settings: 'Reminder settings',
      privacy: '🔒 zero network · no key content · local only'
    }
  };

  function dict() { return DICT[LANG] || DICT.zh; }
  function $(id) { return document.getElementById(id); }
  function text(id, value) { var el = $(id); if (el) el.textContent = value; }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, Number(v) || 0)); }
  function fmt(tpl, vars) {
    return String(tpl || '').replace(/\{(\w+)\}/g, function (m, k) {
      return vars && vars[k] !== undefined ? String(vars[k]) : m;
    });
  }
  function clip(s, n) { var v = String(s == null ? '' : s); return v.length > n ? v.slice(0, n - 1) + '…' : v; }

  function todayKey(d) {
    d = d || new Date();
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }
  function shiftDay(key, delta) {
    var p = String(key).split('-');
    var d = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
    d.setDate(d.getDate() + delta);
    return todayKey(d);
  }
  function hhmmNow() { var d = new Date(); return pad2(d.getHours()) + ':' + pad2(d.getMinutes()); }
  function parseHHMM(s) {
    var m = /^(\d{1,2}):(\d{2})$/.exec(String(s || ''));
    if (!m) return null;
    var h = Number(m[1]), mi = Number(m[2]);
    if (h > 23 || mi > 59) return null;
    return h * 60 + mi;
  }
  function hhmmTs(key, hhmm) {
    var mins = parseHHMM(hhmm);
    if (mins === null) return 0;
    var p = String(key).split('-');
    return new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]), Math.floor(mins / 60), mins % 60, 0, 0).getTime();
  }
  function isoDow(d) { var n = (d || new Date()).getDay(); return n === 0 ? 7 : n; }
  function scheduledOn(item, key) {
    if (!item || item.repeat === 'none') return true;
    if (item.repeat === 'daily') return true;
    if (item.repeat === 'weekly') {
      var arr = Array.isArray(item.weekdays) ? item.weekdays : [];
      if (!arr.length) return true;
      var p = String(key).split('-');
      var wd = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2])).getDay();
      return arr.indexOf(wd) >= 0;
    }
    return true;
  }
  function isDone(item, key) {
    if (!item) return false;
    if (item.repeat === 'none') return !!item.done;
    return Array.isArray(item.doneDates) && item.doneDates.indexOf(key) >= 0;
  }
  function markDone(item, key, value) {
    if (!item) return;
    key = key || todayKey();
    if (item.repeat === 'none') {
      item.done = !!value;
    } else {
      var arr = Array.isArray(item.doneDates) ? item.doneDates : [];
      var i = arr.indexOf(key);
      if (value && i < 0) arr.push(key);
      if (!value && i >= 0) arr.splice(i, 1);
      item.doneDates = arr.slice(-90);
    }
    item.lastActionAt = Date.now();
  }

  var state = {
    host: false,
    langPref: null,
    catUrl: '',
    items: [],
    prefs: {
      digest: true,
      digestTime: '09:00',
      quietStart: '22:00',
      quietEnd: '08:00',
      react: true
    },
    weekdays: [1, 2, 3, 4, 5],
    fired: {},
    toastTimer: null,
    tickTimer: null,
    dockSig: '',
    msgSig: ''
  };

  /* ---------------- storage ---------------- */

  function loadStore() {
    var ks = window.KuroSkill;
    if (!ks || !ks.storage || typeof ks.storage.get !== 'function') return Promise.resolve(null);
    return ks.storage.get(STORE_KEY).catch(function () { return null; });
  }

  function saveStore() {
    var ks = window.KuroSkill;
    if (!ks || !ks.storage || typeof ks.storage.set !== 'function') return Promise.resolve();
    return ks.storage.set(STORE_KEY, {
      items: state.items.slice(0, MAX_ITEMS),
      prefs: state.prefs,
      weekdays: state.weekdays,
      langPref: state.langPref
    }).catch(function () {});
  }

  function applyStore(raw) {
    if (!raw || typeof raw !== 'object') return;
    if (Array.isArray(raw.items)) {
      state.items = raw.items.slice(0, MAX_ITEMS).filter(function (x) {
        return x && typeof x === 'object' && typeof x.text === 'string';
      }).map(function (x) {
        var rep = x.repeat === 'daily' || x.repeat === 'weekly' ? x.repeat : 'none';
        return {
          id: String(x.id || ('m' + Date.now())),
          text: clip(x.text, 80),
          due: /^\d{1,2}:\d{2}$/.test(x.due || '') ? x.due : '09:00',
          repeat: rep,
          weekdays: Array.isArray(x.weekdays) ? x.weekdays.filter(function (w) {
            return w >= 0 && w <= 6;
          }) : [],
          done: !!x.done,
          doneDates: Array.isArray(x.doneDates) ? x.doneDates.slice(-90) : [],
          createdAt: Number(x.createdAt) || Date.now(),
          lastActionAt: Number(x.lastActionAt) || 0
        };
      });
    }
    if (raw.prefs && typeof raw.prefs === 'object') {
      var p = raw.prefs;
      state.prefs.digest = p.digest !== false;
      state.prefs.digestTime = /^\d{1,2}:\d{2}$/.test(p.digestTime || '') ? p.digestTime : '09:00';
      state.prefs.quietStart = /^\d{1,2}:\d{2}$/.test(p.quietStart || '') ? p.quietStart : '22:00';
      state.prefs.quietEnd = /^\d{1,2}:\d{2}$/.test(p.quietEnd || '') ? p.quietEnd : '08:00';
      state.prefs.react = p.react !== false;
    }
    if (Array.isArray(raw.weekdays) && raw.weekdays.length) {
      state.weekdays = raw.weekdays.filter(function (w) { return w >= 0 && w <= 6; });
    }
    state.langPref = raw.langPref || null;
  }

  /* ---------------- bridge helpers ---------------- */

  function bridge() { return window.KuroSkill || null; }
  function hasPetReact() {
    var ks = bridge();
    return !!(ks && ks.pet && typeof ks.pet.react === 'function');
  }
  function react(action, ms) {
    if (!state.prefs.react || !hasPetReact()) return;
    try {
      var r = bridge().pet.react(action, ms ? { durationMs: ms } : {});
      if (r && typeof r.catch === 'function') r.catch(function () {});
    } catch (e) {}
  }
  function sfx(name) {
    if (!state.prefs.react) return;
    var ks = bridge();
    if (!ks || !ks.pet || typeof ks.pet.playSfx !== 'function') return;
    try {
      var r = ks.pet.playSfx(name);
      if (r && typeof r.catch === 'function') r.catch(function () {});
    } catch (e) {}
  }
  function showBubble(payload) {
    var ks = bridge();
    if (!ks || !ks.bubble || typeof ks.bubble.show !== 'function') return;
    try {
      var r = ks.bubble.show(payload);
      if (r && typeof r.catch === 'function') r.catch(function () {});
    } catch (e) {}
  }
  function dismissBubble() {
    var ks = bridge();
    if (!ks || !ks.bubble || typeof ks.bubble.dismiss !== 'function') return;
    try {
      var r = ks.bubble.dismiss();
      if (r && typeof r.catch === 'function') r.catch(function () {});
    } catch (e) {}
  }

  function nextItem(key) {
    key = key || todayKey();
    var found = null;
    for (var i = 0; i < state.items.length; i++) {
      var it = state.items[i];
      if (isDone(it, key) || !scheduledOn(it, key)) continue;
      if (!found) { found = it; continue; }
      var a = parseHHMM(it.due), b = parseHHMM(found.due);
      if (a !== null && (b === null || a < b)) found = it;
    }
    return found;
  }
  function stats(key) {
    key = key || todayKey();
    var dueCount = 0, doneCount = 0;
    for (var i = 0; i < state.items.length; i++) {
      var it = state.items[i];
      if (!scheduledOn(it, key)) continue;
      dueCount++;
      if (isDone(it, key)) doneCount++;
    }
    return { due: dueCount, done: doneCount };
  }

  function isQuiet() {
    var now = parseHHMM(hhmmNow());
    var a = parseHHMM(state.prefs.quietStart), b = parseHHMM(state.prefs.quietEnd);
    if (now === null || a === null || b === null) return false;
    if (a === b) return false;
    if (a < b) return now >= a && now < b;
    return now >= a || now < b;
  }

  /* ---------------- Dock ---------------- */

  function buildQuickAction() {
    var d = dict();
    return {
      id: 'cat-memo-next',
      label: d.nextLabel,
      tooltip: d.nextTip,
      reaction: 'happy',
      sfx: 'chime'
    };
  }

  function dockPayload(key) {
    key = key || todayKey();
    var d = dict();
    var s = stats(key);
    var due = s.due ? Math.max(0, s.due - s.done) : 0;
    var ni = nextItem(key);
    var met = s.due > 0 && s.done >= s.due;
    var overdue = false;
    if (ni) {
      var dueMin = parseHHMM(ni.due);
      var nowDate = new Date();
      var nowMin = nowDate.getHours() * 60 + nowDate.getMinutes();
      overdue = dueMin !== null && nowMin >= dueMin;
    }
    var accent = met ? 'lime' : (overdue ? 'amber' : 'violet');
    var payload = {
      value: s.done + '/' + s.due,
      unit: d.dockUnit,
      badge: met ? d.dockMet : (overdue ? d.dockDue : String(due)),
      accent: accent,
      tooltip: ni ? fmt(d.dockTip, { d: s.done, t: s.due, n: ni.due }) : fmt(d.dockNoNext, { d: s.done, t: s.due }),
      quickAction: buildQuickAction()
    };
    if (s.due > 0) payload.progress = clamp(s.done / s.due, 0, 1);
    if (ni && scheduledOn(ni, key) && !isDone(ni, key)) {
      var ts = hhmmTs(key, ni.due);
      if (ts > 0) {
        payload.countdownTo = ts;
        payload.onFinishBubble = {
          title: d.finishTitle,
          sub: clip(ni.text, 50),
          icon: '📝',
          accent: 'amber',
          ttlMs: 20000
        };
      }
    }
    return payload;
  }

  function syncDock(force) {
    var ks = bridge();
    if (!ks || !ks.dock || typeof ks.dock.set !== 'function') return;
    var payload = dockPayload();
    var sig = JSON.stringify(payload);
    if (!force && sig === state.dockSig) return;
    state.dockSig = sig;
    try {
      var r = ks.dock.set(payload);
      if (r && typeof r.catch === 'function') r.catch(function () {});
    } catch (e) {}
  }

  function clearDock() {
    var ks = bridge();
    if (!ks || !ks.dock || typeof ks.dock.clear !== 'function') return;
    try {
      var r = ks.dock.clear();
      if (r && typeof r.catch === 'function') r.catch(function () {});
    } catch (e) {}
  }

  /* ---------------- host-managed reminders ---------------- */

  function syncReminders() {
    var ks = bridge();
    if (!ks || !ks.reminder || typeof ks.reminder.set !== 'function') return;
    var d = dict();
    var key = todayKey();
    var tasks = [];

    if (state.prefs.digest) {
      tasks.push({
        id: 'memo-digest',
        kind: 'daily',
        enabled: true,
        time: state.prefs.digestTime,
        title: d.digestTitle,
        sub: fmt(d.digestSub, { n: Math.max(0, stats(key).due - stats(key).done), t: hhmmNow() }),
        icon: '📝',
        accent: 'violet',
        actionLabel: d.digestAction,
        ttlMs: 16000,
        reaction: 'curious',
        sfx: 'notice'
      });
    } else {
      removeReminder('memo-digest');
    }

    var candidates = [];
    for (var i = 0; i < state.items.length; i++) {
      var it = state.items[i];
      if (!it || isDone(it, key) || !scheduledOn(it, key) || !parseHHMM(it.due)) continue;
      candidates.push(it);
    }
    candidates.sort(function (a, b) {
      var av = parseHHMM(a.due), bv = parseHHMM(b.due);
      return av - bv;
    });
    var slots = MAX_REMINDERS - (state.prefs.digest ? 1 : 0);
    var keep = {};
    for (var j = 0; j < Math.min(slots, candidates.length); j++) {
      var item = candidates[j];
      var rid = 'memo-item-' + item.id;
      keep[rid] = true;
      var spec = {
        id: rid,
        kind: 'daily',
        enabled: true,
        time: item.due,
        title: fmt(d.dueTitle, { t: clip(item.text, 34) }),
        sub: d.dueSub,
        icon: '🐾',
        accent: 'amber',
        actionLabel: d.dueAction,
        ttlMs: 16000,
        reaction: 'curious',
        sfx: 'notice'
      };
      if (item.repeat === 'weekly' && item.weekdays.length) {
        spec.weekdays = item.weekdays.map(function (w) { return w === 0 ? 7 : w; });
      }
      tasks.push(spec);
    }

    try {
      var list = ks.reminder.list && ks.reminder.list();
      if (list && typeof list.then === 'function') {
        list.then(function (rows) {
          clearStale(rows, keep);
        }).catch(function () {});
      } else if (Array.isArray(list)) {
        clearStale(list, keep);
      }
    } catch (e) {}

    for (var k = 0; k < tasks.length; k++) {
      try {
        var p = ks.reminder.set(tasks[k]);
        if (p && typeof p.catch === 'function') p.catch(function () {});
      } catch (e) {}
    }
  }

  function clearStale(rows, keep) {
    if (!Array.isArray(rows)) return;
    for (var i = 0; i < rows.length; i++) {
      var row = rows[i];
      var id = row && row.id;
      if (!id || keep[id]) continue;
      if (id === 'memo-digest' || id.indexOf('memo-item-') === 0) removeReminder(id);
    }
  }

  function removeReminder(id) {
    var ks = bridge();
    if (!ks || !ks.reminder || typeof ks.reminder.remove !== 'function') return;
    try {
      var p = ks.reminder.remove(id);
      if (p && typeof p.catch === 'function') p.catch(function () {});
    } catch (e) {}
  }

  /* ---------------- in-window tick ---------------- */

  function miniMessage(msg) {
    var sig = msg || '';
    if (!sig || sig === state.msgSig) return;
    state.msgSig = sig;
    var el = $('mini-bubble');
    if (!el) return;
    el.textContent = msg;
    el.classList.remove('hidden');
    el.classList.remove('pop');
    void el.offsetWidth;
    el.classList.add('pop');
  }

  function tick() {
    var key = todayKey();
    var now = new Date();
    var nowMin = now.getHours() * 60 + now.getMinutes();
    var d = dict();

    for (var i = 0; i < state.items.length; i++) {
      var it = state.items[i];
      if (isDone(it, key) || !scheduledOn(it, key)) continue;
      var dueMin = parseHHMM(it.due);
      if (dueMin === null) continue;
      var fireKey = key + '|' + it.id;
      if (state.fired[fireKey]) continue;
      if (nowMin < dueMin) continue;
      if (nowMin > dueMin + 90) { state.fired[fireKey] = 1; continue; }
      state.fired[fireKey] = 1;
      if (isQuiet()) { miniMessage(d.quiet); continue; }
      var title = fmt(d.dueTitle, { t: clip(it.text, 30) });
      miniMessage(title);
      showBubble({
        title: title,
        sub: d.dueSub,
        icon: '📝',
        accent: 'amber',
        actionLabel: d.dueAction,
        ttlMs: 15000
      });
      react('curious', 2000);
      sfx('notice');
    }

    syncDock();
  }

  /* ---------------- render ---------------- */

  function renderCat() {
    var img = $('cat-shot');
    var fb = $('cat-fallback');
    if (!img || !fb) return;
    if (state.catUrl) {
      img.src = state.catUrl;
      img.classList.remove('hidden');
      fb.classList.add('hidden');
    } else {
      img.classList.add('hidden');
      fb.classList.remove('hidden');
    }
  }

  function captureCat() {
    var ks = bridge();
    if (!ks || !ks.pet || typeof ks.pet.captureSnapshot !== 'function') return Promise.resolve();
    return ks.pet.captureSnapshot({ pose: 'current', width: 480, height: 420 }).then(function (res) {
      if (res && res.dataUrl) { state.catUrl = res.dataUrl; renderCat(); }
    }).catch(function () {});
  }

  function renderProgress() {
    var key = todayKey();
    var s = stats(key);
    var fill = $('progress-fill');
    if (fill) fill.style.width = (s.due ? Math.round(s.done / s.due * 100) : 0) + '%';
    text('progress-text', s.done + ' / ' + s.due);
    var d = dict();
    var line = s.due === 0 ? d.streakStart : (s.done >= s.due ? d.streakAll : fmt(d.streakSome, { d: s.done }));
    text('streak-line', line);
  }

  function tag(label, cls) {
    return '<span class="tag' + (cls ? ' ' + cls : '') + '">' + label + '</span>';
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function renderList() {
    var key = todayKey();
    var d = dict();
    var list = $('memo-list');
    if (!list) return;
    var shown = state.items.filter(function (it) { return scheduledOn(it, key); });
    shown.sort(function (a, b) {
      var da = isDone(a, key) ? 1 : 0, db = isDone(b, key) ? 1 : 0;
      if (da !== db) return da - db;
      var av = parseHHMM(a.due), bv = parseHHMM(b.due);
      return (av === null ? 9999 : av) - (bv === null ? 9999 : bv);
    });

    var html = '';
    for (var i = 0; i < shown.length; i++) {
      var it = shown[i];
      var done = isDone(it, key);
      var dueMin = parseHHMM(it.due);
      var nowDate = new Date();
      var urgent = !done && dueMin !== null && (nowDate.getHours() * 60 + nowDate.getMinutes()) >= dueMin;
      var tags = '';
      tags += tag('⏰ ' + esc(it.due), urgent ? 'warn' : '');
      if (it.repeat === 'daily') tags += tag(d.tagDaily);
      if (it.repeat === 'weekly') {
        var names = ['日', '一', '二', '三', '四', '五', '六'];
        var arr = (it.weekdays || []).slice().sort(function (a, b) { return a - b; });
        tags += tag(d.tagWeekly + (arr.length ? ' ' + arr.map(function (w) { return names[w]; }).join('') : ''));
      }
      if (done) tags += tag('✓ ' + d.tagDone, 'done');
      html += '<li class="memo-item' + (done ? ' done' : '') + (urgent ? ' urgent' : '') + '" data-id="' + esc(it.id) + '">' +
        '<input type="checkbox" class="memo-check" data-act="toggle" ' + (done ? 'checked' : '') + ' aria-label="toggle" />' +
        '<div class="memo-main"><div class="memo-text">' + esc(it.text) + '</div><div class="memo-tags">' + tags + '</div></div>' +
        '<button type="button" class="del-btn" data-act="del" aria-label="delete">×</button></li>';
    }
    list.innerHTML = html;
    $('empty-state').classList.toggle('hidden', shown.length > 0);
    $('btn-clear-done').classList.toggle('hidden', !state.items.some(function (x) { return isDone(x, key); }));
    renderProgress();
  }

  function renderAll() {
    var d = dict();
    var now = new Date();
    var weeks = ['日', '一', '二', '三', '四', '五', '六'];
    text('card-date', now.getFullYear() + '年' + (now.getMonth() + 1) + '月' + now.getDate() + '日 · 星期' + weeks[now.getDay()]);
    text('card-title', d.title);
    text('label-due', LANG === 'zh' ? '提醒时间' : 'Remind at');
    text('label-repeat', LANG === 'zh' ? '重复' : 'Repeat');
    text('label-digest', LANG === 'zh' ? '每日汇总播报' : 'Daily digest');
    text('label-digest-time', LANG === 'zh' ? '播报时间' : 'Digest time');
    text('label-quiet', LANG === 'zh' ? '免打扰' : 'Quiet hours');
    text('label-react', LANG === 'zh' ? '完成时逗猫 + 提示音' : 'Pet reaction + sound');
    text('settings-label', d.settings);
    text('list-title', d.listTitle);
    text('empty-text', d.empty);
    text('btn-clear-done', d.clearDone);
    text('lbl-save-png', LANG === 'zh' ? '保存分享图' : 'Save share card');
    text('lbl-copy-png', LANG === 'zh' ? '复制图片' : 'Copy image');
    text('privacy-line', d.privacy);
    text('settings-note', LANG === 'zh'
      ? '后台提醒规则上限 8 条（含每日汇总）。超出的备忘仅在窗口打开时到点提醒。免打扰时段内不冒泡。'
      : 'Up to 8 background rules (digest included). Extra memos only alert while the window is open. No bubbles during quiet hours.');
    $('memo-input').placeholder = LANG === 'zh' ? '要记得做点什么？' : 'What should the cat remind you of?';
    $('host-chip').classList.toggle('hidden', !state.host);
    $('digest-time').value = state.prefs.digestTime;
    $('quiet-start').value = state.prefs.quietStart;
    $('quiet-end').value = state.prefs.quietEnd;
    $('chk-digest').checked = !!state.prefs.digest;
    $('chk-react').checked = !!state.prefs.react;
    renderWeekdayButtons();
    renderCat();
    renderList();
    syncDock(true);
  }

  function renderWeekdayButtons() {
    var row = $('weekday-row');
    var rep = $('memo-repeat').value;
    row.classList.toggle('hidden', rep !== 'weekly');
    var btns = document.querySelectorAll('.wd-btn');
    for (var i = 0; i < btns.length; i++) {
      var w = Number(btns[i].getAttribute('data-wd'));
      btns[i].classList.toggle('active', state.weekdays.indexOf(w) >= 0);
    }
  }

  function showToast(msg) {
    var el = $('toast-bar');
    if (!el) return;
    el.textContent = msg;
    el.classList.remove('hidden');
    if (state.toastTimer) window.clearTimeout(state.toastTimer);
    state.toastTimer = window.setTimeout(function () { el.classList.add('hidden'); }, 2200);
  }

  /* ---------------- actions ---------------- */

  function addItem() {
    var input = $('memo-input');
    var raw = (input.value || '').trim();
    if (!raw) { showToast(dict().needsText); input.focus(); return; }
    var rep = $('memo-repeat').value;
    state.items.unshift({
      id: 'm' + Date.now().toString(36) + Math.floor(Math.random() * 1000).toString(36),
      text: clip(raw, 80),
      due: $('memo-due').value || '09:00',
      repeat: rep,
      weekdays: rep === 'weekly' ? state.weekdays.slice() : [],
      done: false,
      doneDates: [],
      createdAt: Date.now(),
      lastActionAt: 0
    });
    if (state.items.length > MAX_ITEMS) state.items.length = MAX_ITEMS;
    input.value = '';
    state.msgSig = '';
    saveStore();
    renderList();
    syncDock(true);
    syncReminders();
    showToast(fmt(dict().added, { t: clip(raw, 18) }));
  }

  function toggleItem(id, value) {
    var key = todayKey();
    var found = null;
    for (var i = 0; i < state.items.length; i++) {
      if (state.items[i].id === id) { found = state.items[i]; break; }
    }
    if (!found) return;
    var before = isDone(found, key);
    markDone(found, key, typeof value === 'boolean' ? value : !before);
    var after = isDone(found, key);
    if (after && !before) {
      react('happy', 1600);
      sfx('chime');
      showBubble({
        title: fmt(dict().doneTitle, { t: clip(found.text, 26) }),
        sub: dict().doneSub,
        icon: '✅',
        accent: 'lime',
        ttlMs: 7000
      });
    }
    saveStore();
    renderList();
    syncDock(true);
    syncReminders();
  }

  function deleteItem(id) {
    state.items = state.items.filter(function (x) { return x.id !== id; });
    delete state.fired[todayKey() + '|' + id];
    saveStore();
    renderList();
    syncDock(true);
    syncReminders();
  }

  function clearDone() {
    var key = todayKey();
    state.items = state.items.filter(function (x) { return !isDone(x, key); });
    saveStore();
    renderList();
    syncDock(true);
    syncReminders();
  }

  function quickDoneNext() {
    var ni = nextItem();
    if (!ni) return;
    toggleItem(ni.id, true);
  }

  /* ---------------- poster export ---------------- */

  function roundRect(ctx, x, y, w, h, r) {
    var rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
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

  function drawPoster() {
    var W = 1080, H = 1440;
    var cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    var ctx = cv.getContext('2d');
    var d = dict();
    var key = todayKey();
    var s = stats(key);

    var bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#f7f8fd');
    bg.addColorStop(1, '#eceffb');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = '#ffffff';
    roundRect(ctx, 48, 48, W - 96, H - 96, 36); ctx.fill();

    ctx.fillStyle = '#5b64a8';
    ctx.font = '600 26px -apple-system, "PingFang SC", sans-serif';
    ctx.fillText('KUROCAT · MEMO', 96, 112);

    ctx.fillStyle = '#262a3a';
    ctx.font = '700 60px -apple-system, "PingFang SC", sans-serif';
    ctx.fillText(d.title, 96, 196);

    var now = new Date();
    var weeks = ['日', '一', '二', '三', '四', '五', '六'];
    ctx.fillStyle = '#6b7185';
    ctx.font = '28px -apple-system, "PingFang SC", sans-serif';
    ctx.fillText(now.getFullYear() + '年' + (now.getMonth() + 1) + '月' + now.getDate() + '日 · 星期' + weeks[now.getDay()], 96, 244);

    ctx.fillStyle = '#eef0ff';
    roundRect(ctx, 96, 288, W - 192, 14, 7); ctx.fill();
    ctx.fillStyle = '#7d8ff0';
    var pw = (W - 192) * (s.due ? s.done / s.due : 0);
    if (pw > 0) { roundRect(ctx, 96, 288, pw, 14, 7); ctx.fill(); }

    ctx.fillStyle = '#4a5590';
    ctx.font = '600 30px -apple-system, "PingFang SC", sans-serif';
    ctx.fillText(s.done + ' / ' + s.due + (LANG === 'zh' ? ' 件已完成' : ' done'), 96, 352);

    var catBox = { x: W - 400, y: 120, w: 300, h: 260 };
    return loadImage(state.catUrl || 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciLz4=').then(function (img) {
      if (img && state.catUrl) {
        var iw = img.width || 300, ih = img.height || 260;
        var sc = Math.min(catBox.w / iw, catBox.h / ih);
        var dw = iw * sc, dh = ih * sc;
        ctx.drawImage(img, catBox.x + (catBox.w - dw) / 2, catBox.y + (catBox.h - dh) / 2, dw, dh);
      } else {
        ctx.font = '150px serif';
        ctx.fillText('🐈‍⬛', catBox.x + 60, catBox.y + 190);
      }

      var list = state.items.filter(function (it) { return scheduledOn(it, key); });
      list.sort(function (a, b) {
        var da = isDone(a, key) ? 1 : 0, db = isDone(b, key) ? 1 : 0;
        if (da !== db) return da - db;
        return (parseHHMM(a.due) || 9999) - (parseHHMM(b.due) || 9999);
      });

      var y = 430;
      var maxRows = 18;
      var rows = list.slice(0, maxRows);
      for (var i = 0; i < rows.length; i++) {
        var it = rows[i];
        var done = isDone(it, key);
        ctx.fillStyle = done ? '#f4f7f5' : '#f8f9fd';
        roundRect(ctx, 96, y, W - 192, 50, 14); ctx.fill();

        ctx.fillStyle = done ? '#7ec9a4' : '#7d8ff0';
        roundRect(ctx, 112, y + 13, 24, 24, 7); ctx.fill();
        if (done) {
          ctx.strokeStyle = '#fff'; ctx.lineWidth = 4;
          ctx.beginPath(); ctx.moveTo(118, y + 25); ctx.lineTo(122, y + 29); ctx.lineTo(130, y + 19); ctx.stroke();
        }

        ctx.fillStyle = done ? '#8b93a3' : '#2b3042';
        ctx.font = '28px -apple-system, "PingFang SC", sans-serif';
        ctx.fillText(clip(it.text, 30), 152, y + 34);

        ctx.fillStyle = done ? '#a8afbd' : '#8890a5';
        ctx.font = '22px -apple-system, "PingFang SC", sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText(it.due, W - 122, y + 34);
        ctx.textAlign = 'left';
        y += 58;
      }

      if (list.length > maxRows) {
        ctx.fillStyle = '#9aa0b2';
        ctx.font = '24px -apple-system, "PingFang SC", sans-serif';
        ctx.fillText('… +' + (list.length - maxRows) + (LANG === 'zh' ? ' 件' : ' more'), 112, y + 18);
      }

      ctx.fillStyle = '#b0b5c6';
      ctx.font = '22px -apple-system, "PingFang SC", sans-serif';
      ctx.fillText('🔒 100% local · KuroCat Skills · KCS-CAT-MEMO', 96, H - 88);

      return cv.toDataURL('image/png');
    });
  }

  function exportPng(mode) {
    var ks = bridge();
    if (!ks || !ks.image) {
      showToast(dict().demoNote);
      return;
    }
    drawPoster().then(function (dataUrl) {
      if (mode === 'copy' && typeof ks.image.copyPng === 'function') {
        return ks.image.copyPng(dataUrl).then(function () { showToast(dict().copied); });
      }
      if (typeof ks.image.savePng !== 'function') return;
      var now = new Date();
      var fname = 'cat-memo-' + todayKey(now) + '.png';
      return ks.image.savePng(dataUrl, fname).then(function (res) {
        showToast(res && res.savedPath ? dict().saved + ' · ' + clip(res.savedPath, 28) : dict().saved);
      });
    }).catch(function () { showToast(dict().exportFail); });
  }

  /* ---------------- events ---------------- */

  function bindEvents() {
    $('btn-add').addEventListener('click', addItem);
    $('memo-input').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); addItem(); }
    });
    $('memo-repeat').addEventListener('change', renderWeekdayButtons);

    var wds = document.querySelectorAll('.wd-btn');
    for (var i = 0; i < wds.length; i++) {
      wds[i].addEventListener('click', function () {
        var w = Number(this.getAttribute('data-wd'));
        var idx = state.weekdays.indexOf(w);
        if (idx >= 0) state.weekdays.splice(idx, 1);
        else state.weekdays.push(w);
        renderWeekdayButtons();
        saveStore();
      });
    }

    $('memo-list').addEventListener('change', function (e) {
      var t = e.target;
      if (!t || t.getAttribute('data-act') !== 'toggle') return;
      var li = t.closest('.memo-item');
      if (li) toggleItem(li.getAttribute('data-id'), t.checked);
    });
    $('memo-list').addEventListener('click', function (e) {
      var t = e.target;
      if (!t || t.getAttribute('data-act') !== 'del') return;
      var li = t.closest('.memo-item');
      if (li) deleteItem(li.getAttribute('data-id'));
    });
    $('btn-clear-done').addEventListener('click', clearDone);

    $('btn-settings').addEventListener('click', function () {
      var panel = $('settings-panel');
      var open = panel.classList.toggle('hidden') === false;
      this.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    $('chk-digest').addEventListener('change', function () {
      state.prefs.digest = !!this.checked;
      saveStore(); syncReminders(); syncDock(true);
    });
    $('digest-time').addEventListener('change', function () {
      state.prefs.digestTime = this.value || '09:00';
      saveStore(); syncReminders();
    });
    $('quiet-start').addEventListener('change', function () {
      state.prefs.quietStart = this.value || '22:00'; saveStore(); syncReminders();
    });
    $('quiet-end').addEventListener('change', function () {
      state.prefs.quietEnd = this.value || '08:00'; saveStore(); syncReminders();
    });
    $('chk-react').addEventListener('change', function () {
      state.prefs.react = !!this.checked; saveStore();
    });

    $('btn-save-png').addEventListener('click', function () { exportPng('save'); });
    $('btn-copy-png').addEventListener('click', function () { exportPng('copy'); });
    $('btn-source').addEventListener('click', function () {
      showToast('KCS-CAT-MEMO · MIT · github.com/qianyiai/KuroCat-Skills');
    });

    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) { tick(); syncDock(true); }
    });
  }

  /* ---------------- bootstrap ---------------- */

  function detectLang(init) {
    var loc = (init && (init.locale || init.lang)) || '';
    return /^zh/i.test(loc) || !loc ? 'zh' : 'en';
  }

  function bootstrap() {
    bindEvents();
    var ks = bridge();
    if (!ks) {
      LANG = 'zh';
      renderAll();
      window.setTimeout(function () { showToast(dict().demoNote); }, 600);
      return;
    }

    state.host = true;
    var ready = typeof ks.ready === 'function' ? ks.ready() : Promise.resolve(null);
    ready.then(function (init) {
      LANG = state.langPref || detectLang(init);
      return loadStore();
    }).then(function (raw) {
      applyStore(raw);
      renderAll();
      return captureCat();
    }).then(function () {
      tick();
      syncReminders();
      if (ks.on && typeof ks.on === 'function') {
        ks.on('pet-changed', function () { captureCat(); });
        ks.on('dock-action', function (payload) {
          if (payload && payload.id === 'cat-memo-next') quickDoneNext();
        });
      }
      if (state.tickTimer) window.clearInterval(state.tickTimer);
      state.tickTimer = window.setInterval(tick, 20000);
    }).catch(function () {
      renderAll();
      tick();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap);
  } else {
    bootstrap();
  }
})();
