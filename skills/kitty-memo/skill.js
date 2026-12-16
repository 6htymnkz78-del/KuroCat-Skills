(function () {
  'use strict';

  var STORE_KEY = 'items';
  var DAY_MS = 86400000;
  var TICK_MS = 1000;
  var LIST_REFRESH_MS = 30000;

  var state = {
    locale: 'zh-CN',
    petName: 'KuroCat',
    items: [],
    view: 'list',
    activeId: null,
    editingId: null,
    draftKind: 'once',
    archiveOpen: false,
    lastDockKey: '',
    lastListAt: 0,
    uiCollapsed: false,
    panelOpen: false,
    pickerOpen: false
  };

  var KIND_LIST = ['once', 'weekly', 'monthly'];

  var DICT = {
    zh: {
      sub: '遥遥有期 · 把未来的事排成一条进度条',
      kicker: '最近的一件',
      emptyTitle: '还没有记下任何事',
      emptySub: '点右上角的「＋ 记一件」，把要记的事写下来',
      allPlans: '全部安排',
      addBtn: '＋ 记一件',
      countUnit: ' 件',
      emptyText: '这里还是空的。约会、电话、大清扫，先记一件试试。',
      archive: '已完成',
      restore: '撤回',
      foot: '纯本地计算 · 不联网 · 不弹提醒 · 数据只在这台机器上',
      back: '‹ 返回总览',
      cancel: '‹ 取消',
      edit: '编辑',
      done: '标记完成',
      remove: '删除',
      formNew: '记一件',
      formEdit: '改一下',
      lblTitle: '要做什么',
      phTitle: '例如：体检预约、交房租、朋友生日',
      lblRepeat: '重复方式',
      kOnce: '单次',
      kWeekly: '每周',
      kMonthly: '每月',
      lblDate: '哪一天',
      lblWeekday: '每个星期几',
      lblDay: '每个月的几号',
      lblTime: '几点',
      lblNote: '备注（可选）',
      phNote: '要带什么、找谁、怎么联系',
      hintOnce: '这条的进度从你记下的这一刻开始算',
      hintWeekly: '每周一个周期，走完就归零重来',
      hintMonthly: '每月一个周期，走完就归零重来',
      factDate: '日期',
      factCycle: '周期',
      factCreated: '记下于',
      weeklyAt: '每',
      monthlyAt: '每月 ',
      monthEndNote: '这个月没有这一天，按月末算',
      toastSave: '记下了',
      toastUpdate: '改好了',
      toastDone: '已挪到下面「已完成」',
      toastRestore: '又回到总览里',
      toastDelete: '删掉了',
      errTitle: '给它起个名字吧',
      errDate: '先选一个日期',
      errTime: '时间格式不太对，重新选一下',
      leftPrefix: '还剩 ',
      leftShort: '还剩',
      overdue: '已过期 ',
      overdueShort: '过期 ',
      windowOnce: '共 ',
      windowWeekly: '一周一轮',
      windowMonthly: '一月一轮',
      windowDays: ' 天',
      percent: '已走 ',
      cycleOnce: '单次事件 · 记下即开始计时',
      cycleWeekly: '每周固定一次，按上一次到下一次滚动',
      cycleMonthly: '每月固定一次，按上一次到下一次滚动',
      dockUnit: '后',
      dockTag: { once: '单次', weekly: '每周', monthly: '每月' },
      dockTip: '最近：',
      dockTipEnd: ' · 点开面板看细节',
      none: '暂无安排',
      kickerAll: '最近的一件',
      dayUnit: ' 号'
    },
    en: {
      sub: 'Future plans as progress bars',
      kicker: 'Coming up next',
      emptyTitle: 'Nothing written down yet',
      emptySub: 'Tap “+ Add” and put the next thing on the calendar',
      allPlans: 'All plans',
      addBtn: '+ Add',
      countUnit: ' plans',
      emptyText: 'Still empty in here. A date, a call, a deep clean — start with one.',
      archive: 'Done',
      restore: 'Restore',
      foot: 'Computed locally · offline · no alerts · data stays on this machine',
      back: '‹ Back to overview',
      cancel: '‹ Cancel',
      edit: 'Edit',
      done: 'Mark done',
      remove: 'Delete',
      formNew: 'New plan',
      formEdit: 'Edit plan',
      lblTitle: 'What is it',
      phTitle: 'e.g. Coffee with A-Yao',
      lblRepeat: 'Repeat',
      kOnce: 'Once',
      kWeekly: 'Weekly',
      kMonthly: 'Monthly',
      lblDate: 'Which day',
      lblWeekday: 'Which weekday',
      lblDay: 'Which day of month',
      lblTime: 'What time',
      lblNote: 'Note (optional)',
      phNote: 'What to bring, who to call, how to reach them',
      hintOnce: 'The bar starts counting from the moment you write it down',
      hintWeekly: 'One week per cycle; resets when the cycle ends',
      hintMonthly: 'One month per cycle; resets when the cycle ends',
      factDate: 'Date',
      factCycle: 'Cycle',
      factCreated: 'Written',
      weeklyAt: 'Every ',
      monthlyAt: 'Monthly on day ',
      monthEndNote: 'This month has no such day, so month-end is used',
      toastSave: 'Written down',
      toastUpdate: 'Updated',
      toastDone: 'Moved to Done below',
      toastRestore: 'Back on the list',
      toastDelete: 'Deleted',
      errTitle: 'Give it a name first',
      errDate: 'Pick a date first',
      errTime: 'That time does not look right',
      leftPrefix: 'in ',
      leftShort: '',
      overdue: 'overdue ',
      overdueShort: 'overdue ',
      windowOnce: 'span ',
      windowWeekly: 'one week per cycle',
      windowMonthly: 'one month per cycle',
      windowDays: ' days',
      percent: '',
      cycleOnce: 'One-off · counting from when you wrote it',
      cycleWeekly: 'Repeats weekly, rolling from last time to next time',
      cycleMonthly: 'Repeats monthly, rolling from last time to next time',
      dockUnit: 'left',
      dockTag: { once: 'Once', weekly: 'Week', monthly: 'Month' },
      dockTip: 'Next: ',
      dockTipEnd: ' · click to open',
      none: 'Nothing scheduled',
      kickerAll: 'Coming up next',
      dayUnit: ''
    }
  };

  /* ---------- 基础工具 ---------- */

  function $(id) {
    return document.getElementById(id);
  }

  function api() {
    return (typeof window !== 'undefined' && window.KuroSkill) || null;
  }

  function zh() {
    return String(state.locale || 'zh-CN').toLowerCase().indexOf('zh') === 0;
  }

  function t() {
    return zh() ? DICT.zh : DICT.en;
  }

  function clamp(n, lo, hi) {
    return n < lo ? lo : n > hi ? hi : n;
  }

  function pad2(n) {
    return n < 10 ? '0' + n : '' + n;
  }

  function isoOf(d) {
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  function isoToday() {
    return isoOf(new Date());
  }

  function parseISO(text) {
    if (typeof text !== 'string') return null;
    var m = text.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return null;
    var d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 0, 0, 0, 0);
    return d.getFullYear() === Number(m[1]) && d.getMonth() === Number(m[2]) - 1 ? d : null;
  }

  function parseHHMM(text, fallback) {
    var def = fallback === undefined ? { h: 10, m: 0 } : fallback;
    if (typeof text !== 'string') return def;
    var m = text.match(/^(\d{1,2}):(\d{2})$/);
    if (!m) return def;
    var h = Number(m[1]);
    var mi = Number(m[2]);
    if (h > 23 || mi > 59) return def;
    return { h: h, m: mi, ok: true };
  }

  function hhmm(item) {
    return pad2(item.hour) + ':' + pad2(item.minute);
  }

  function daysInMonth(y, m) {
    return new Date(y, m + 1, 0).getDate();
  }

  function isoWeekday(d) {
    return d.getDay() === 0 ? 7 : d.getDay();
  }

  function weekdayName(n) {
    var mine = ['一', '二', '三', '四', '五', '六', '日'];
    var en = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    var i = clamp(Number(n) || 1, 1, 7) - 1;
    return zh() ? '周' + mine[i] : en[i];
  }

  function fmtDate(ts) {
    var d = new Date(ts);
    if (zh()) {
      var nowYear = new Date().getFullYear();
      var head = d.getFullYear() !== nowYear ? d.getFullYear() + ' 年 ' : '';
      return head + (d.getMonth() + 1) + ' 月 ' + d.getDate() + ' 日 ' + weekdayName(isoWeekday(d));
    }
    var months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return months[d.getMonth()] + ' ' + d.getDate() + ', ' + d.getFullYear() + ' · ' + weekdayName(isoWeekday(d));
  }

  function fmtWhen(item) {
    var hm = hhmm(item);
    if (item.kind === 'once') {
      var at = occurrence(item, Date.now()).next;
      return fmtDate(at) + ' · ' + hm;
    }
    if (item.kind === 'weekly') {
      return t().weeklyAt + weekdayName(item.weekday) + ' · ' + hm;
    }
    return t().monthlyAt + String(item.day) + (zh() ? ' 号' : '') + ' · ' + hm;
  }

  function fmtSpan(ms) {
    var total = Math.max(0, Math.round(ms / 60000));
    var d = Math.floor(total / 1440);
    var h = Math.floor((total % 1440) / 60);
    var m = total % 60;
    if (zh()) {
      if (d > 0) return d + ' 天' + (h > 0 ? ' ' + h + ' 小时' : '');
      if (h > 0) return h + ' 小时 ' + m + ' 分';
      return m + ' 分钟';
    }
    if (d > 0) return d + 'd' + (h > 0 ? ' ' + h + 'h' : '');
    if (h > 0) return h + 'h ' + m + 'm';
    return m + 'm';
  }

  function fmtSpanShort(ms) {
    var total = Math.max(0, Math.round(ms / 60000));
    var d = Math.floor(total / 1440);
    var h = Math.floor((total % 1440) / 60);
    if (zh()) {
      if (d > 0) return d + '天' + (h > 0 ? h + '时' : '');
      if (h > 0) return h + '时' + (total % 60) + '分';
      return total + '分';
    }
    if (d > 0) return d + 'd' + (h > 0 ? ' ' + h + 'h' : '');
    return h + 'h';
  }

  /* ---------- 时间计算 ---------- */

  var cachedOcc = { key: '', now: 0, value: null };

  function occurrence(item, now) {
    var cacheKey = item.id + '|' + item.kind + '|' + item.date + '|' + item.weekday + '|' + item.day + '|' + item.hour + ':' + item.minute;
    if (cachedOcc.key === cacheKey && Math.abs(now - cachedOcc.now) < 500 && cachedOcc.value) {
      return cachedOcc.value;
    }
    var value = computeOccurrence(item, now);
    cachedOcc = { key: cacheKey, now: now, value: value };
    return value;
  }

  function computeOccurrence(item, now) {
    var hour = clamp(Number(item.hour) || 0, 0, 23);
    var minute = clamp(Number(item.minute) || 0, 0, 59);
    if (item.kind === 'once') {
      var d = parseISO(item.date) || new Date(now);
      var at = new Date(d.getFullYear(), d.getMonth(), d.getDate(), hour, minute, 0, 0).getTime();
      var started = Number(item.createdAt) || now;
      return { prev: started, next: at, window: Math.max(1, at - started), done: now >= at };
    }
    if (item.kind === 'weekly') {
      var wd = clamp(Number(item.weekday) || 1, 1, 7);
      var anchor = new Date(now);
      anchor.setHours(hour, minute, 0, 0);
      var gap = (wd - isoWeekday(anchor) + 7) % 7;
      var cand = anchor.getTime() + gap * DAY_MS;
      var prev;
      var next;
      if (cand <= now) {
        prev = cand;
        next = cand + 7 * DAY_MS;
      } else {
        next = cand;
        prev = cand - 7 * DAY_MS;
      }
      return { prev: prev, next: next, window: next - prev, done: false };
    }
    var dayWanted = clamp(Number(item.day) || 1, 1, 31);
    var y = new Date(now).getFullYear();
    var mo = new Date(now).getMonth();
    var eff = Math.min(dayWanted, daysInMonth(y, mo));
    var cur = new Date(y, mo, eff, hour, minute, 0, 0).getTime();
    var pM = mo - 1;
    var pY = y;
    if (pM < 0) {
      pM = 11;
      pY -= 1;
    }
    var nMo = mo + 1;
    var nY = y;
    if (nMo > 11) {
      nMo = 0;
      nY += 1;
    }
    var prevOcc;
    var nextOcc;
    if (cur <= now) {
      prevOcc = cur;
      nextOcc = new Date(nY, nMo, Math.min(dayWanted, daysInMonth(nY, nMo)), hour, minute, 0, 0).getTime();
    } else {
      nextOcc = cur;
      prevOcc = new Date(pY, pM, Math.min(dayWanted, daysInMonth(pY, pM)), hour, minute, 0, 0).getTime();
    }
    return { prev: prevOcc, next: nextOcc, window: Math.max(1, nextOcc - prevOcc), done: false };
  }

  function progressOf(item, now) {
    if (item.done) return 1;
    var occ = occurrence(item, now);
    var span = occ.next - occ.prev;
    if (span <= 0) return now >= occ.next ? 1 : 0;
    return clamp((now - occ.prev) / span, 0, 1);
  }

  function remainOf(item, now) {
    var occ = occurrence(item, now);
    return occ.next - now;
  }

  function kindLabel(kind) {
    var d = t();
    if (kind === 'weekly') return d.kWeekly;
    if (kind === 'monthly') return d.kMonthly;
    return d.kOnce;
  }

  /* ---------- 数据 ---------- */

  function normalizeItem(raw) {
    if (!raw || typeof raw !== 'object') return null;
    var kind = KIND_LIST.indexOf(raw.kind) >= 0 ? raw.kind : 'once';
    var title = typeof raw.title === 'string' ? raw.title.trim().slice(0, 48) : '';
    if (!title) return null;
    var time = parseHHMM(raw.time, null);
    if (!time) {
      time = {
        h: clamp(Number(raw.hour), 0, 23),
        m: clamp(Number(raw.minute), 0, 59)
      };
      if (!isFinite(Number(raw.hour))) time.h = 10;
      if (!isFinite(Number(raw.minute))) time.m = 0;
    }
    var createdAt = Number(raw.createdAt) || Date.now();
    var item = {
      id: typeof raw.id === 'string' && raw.id ? raw.id.slice(0, 24) : 'm' + createdAt.toString(36),
      title: title,
      note: typeof raw.note === 'string' ? raw.note.slice(0, 160) : '',
      kind: kind,
      hour: time.h,
      minute: time.m,
      createdAt: createdAt,
      done: raw.done === true,
      doneAt: Number(raw.doneAt) || 0
    };
    if (kind === 'once') {
      var d = parseISO(raw.date);
      item.date = d ? isoOf(d) : isoToday();
    }
    if (kind === 'weekly') {
      item.weekday = clamp(Number(raw.weekday) || 1, 1, 7);
    }
    if (kind === 'monthly') {
      item.day = clamp(Number(raw.day) || 1, 1, 28);
    }
    return item;
  }

  function loadItems(saved) {
    var list = [];
    if (Array.isArray(saved)) list = saved;
    else if (saved && Array.isArray(saved.items)) list = saved.items;
    var out = [];
    for (var i = 0; i < list.length; i++) {
      var it = normalizeItem(list[i]);
      if (it) out.push(it);
    }
    return out.slice(0, 400);
  }

  function saveItems() {
    var k = api();
    if (!k || !k.storage || typeof k.storage.set !== 'function') return;
    try {
      var res = k.storage.set(STORE_KEY, { v: 1, items: state.items });
      if (res && typeof res.catch === 'function') res.catch(function () {});
    } catch (err) {
      /* 存不进去也不影响当前浏览 */
    }
  }

  function activeItems() {
    var out = [];
    for (var i = 0; i < state.items.length; i++) {
      if (!state.items[i].done) out.push(state.items[i]);
    }
    out.sort(function (a, b) {
      return remainOf(a, Date.now()) - remainOf(b, Date.now());
    });
    return out;
  }

  function findItem(id) {
    for (var i = 0; i < state.items.length; i++) {
      if (state.items[i].id === id) return state.items[i];
    }
    return null;
  }

  /* ---------- 视图切换 ---------- */

  function setView(view) {
    state.view = view;
    document.body.setAttribute('data-view', view);
    var map = { list: 'view-list', detail: 'view-detail', form: 'view-form' };
    var all = ['view-list', 'view-detail', 'view-form'];
    for (var i = 0; i < all.length; i++) {
      var el = $(all[i]);
      if (el) el.hidden = map[view] !== all[i];
    }
  }

  /* ---------- 渲染：列表 ---------- */

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  function renderHero() {
    var d = t();
    var list = activeItems();
    var item = list[0];
    if (!item) {
      $('hero-kicker').textContent = d.kicker;
      $('hero-tag').textContent = '';
      $('hero-name').textContent = d.emptyTitle;
      $('hero-time').textContent = '—';
      $('hero-sub').textContent = d.emptySub;
      $('hero-fill').style.width = '0%';
      $('hero-left').textContent = '0%';
      $('hero-right').textContent = '';
      return;
    }
    var now = Date.now();
    var rem = remainOf(item, now);
    var pct = progressOf(item, now);
    $('hero-kicker').textContent = d.kicker;
    $('hero-tag').textContent = kindLabel(item.kind);
    $('hero-name').textContent = item.title;
    $('hero-time').textContent = rem < 0 ? (zh() ? '已过期' : 'Overdue') : fmtSpan(rem);
    $('hero-sub').textContent = fmtWhen(item);
    $('hero-fill').style.width = Math.round(pct * 1000) / 10 + '%';
    $('hero-left').textContent = (zh() ? d.percent : '') + Math.round(pct * 100) + '%';
    $('hero-right').textContent = item.kind === 'once' ? d.windowOnce + fmtSpan(Math.max(1, occurrence(item, now).next - occurrence(item, now).prev)) : item.kind === 'weekly' ? d.windowWeekly : d.windowMonthly;
  }

  function urgencyWeight(rem) {
    if (rem < 0) return 1;
    var hours = rem / 3600000;
    if (hours <= 24) return 1;
    if (hours <= 48) return 0.62;
    if (hours <= 72) return 0.35;
    return 0.12;
  }

  function memoCard(item) {
    var now = Date.now();
    var rem = remainOf(item, now);
    var pct = progressOf(item, now);
    var d = t();
    var card = el('button', 'memo-card');
    card.type = 'button';
    card.setAttribute('data-id', item.id);
    if (rem < 0) card.classList.add('is-overdue');
    if (rem >= 0 && rem < 3 * DAY_MS) card.classList.add('is-near');

    if (rem >= 0) {
      var rootStyle = getComputedStyle(document.documentElement);
      var accent = (rootStyle.getPropertyValue('--amber') || '#d3f24b').trim() || '#d3f24b';
      var cardBase = (rootStyle.getPropertyValue('--card') || '#1e1e23').trim() || '#1e1e23';
      var lineBase = (rootStyle.getPropertyValue('--line') || '#2e2e35').trim() || '#2e2e35';
      var w = urgencyWeight(rem);
      card.style.setProperty('--memo-bg', mixHex(accent, cardBase, w * 0.32));
      card.style.setProperty('--memo-line', mixHex(accent, lineBase, w * 0.55));
    }

    var top = el('div', 'memo-top');
    top.appendChild(el('span', 'memo-name', item.title));
    var leftText;
    if (rem < 0) {
      leftText = (zh() ? d.overdue : d.overdueShort) + fmtSpan(-rem);
    } else {
      leftText = zh() ? d.leftPrefix + fmtSpan(rem) : fmtSpan(rem) + ' left';
    }
    top.appendChild(el('span', 'memo-left', leftText));
    card.appendChild(top);

    card.appendChild(el('div', 'memo-meta', fmtWhen(item)));

    var bar = el('div', 'memo-bar');
    var fill = el('i');
    fill.style.width = Math.round(pct * 1000) / 10 + '%';
    bar.appendChild(fill);
    card.appendChild(bar);
    return card;
  }

  function renderList() {
    var d = t();
    var list = activeItems();
    var hosted = $('memo-list');
    hosted.innerHTML = '';
    for (var i = 0; i < list.length; i++) {
      hosted.appendChild(memoCard(list[i]));
    }
    $('empty-box').hidden = list.length > 0;
    $('list-count').textContent = list.length + d.countUnit;

    var archived = [];
    for (var j = 0; j < state.items.length; j++) {
      if (state.items[j].done) archived.push(state.items[j]);
    }
    archived.sort(function (a, b) {
      return (b.doneAt || 0) - (a.doneAt || 0);
    });
    $('archive-box').hidden = archived.length === 0;
    $('archive-label').textContent = d.archive + ' · ' + archived.length;
    var collector = $('archive-list');
    collector.innerHTML = '';
    for (var m = 0; m < archived.length; m++) {
      var it = archived[m];
      var row = el('div', 'archive-row');
      row.appendChild(el('b', null, it.title));
      var btn = el('button', 'restore', d.restore);
      btn.type = 'button';
      btn.setAttribute('data-restore', it.id);
      row.appendChild(btn);
      collector.appendChild(row);
    }
    collector.hidden = !state.archiveOpen;
    $('archive-toggle').setAttribute('aria-expanded', state.archiveOpen ? 'true' : 'false');
    state.lastListAt = Date.now();
  }

  /* ---------- 渲染：详情 ---------- */

  function renderDetail() {
    var item = findItem(state.activeId);
    if (!item) {
      setView('list');
      return;
    }
    var d = t();
    var now = Date.now();
    var occ = occurrence(item, now);
    var pct = progressOf(item, now);
    var rem = occ.next - now;

    $('dt-kind').textContent = kindLabel(item.kind);
    $('dt-left').textContent = item.done
      ? (zh() ? '已完成' : 'Done')
      : rem < 0
        ? (zh() ? d.overdue : d.overdueShort) + fmtSpan(-rem)
        : zh() ? d.leftPrefix + fmtSpan(rem) : fmtSpan(rem) + ' left';
    $('dt-title').textContent = item.title;
    $('dt-when').textContent = fmtWhen(item);
    $('dt-fill').style.width = Math.round(pct * 1000) / 10 + '%';
    $('dt-percent').textContent = Math.round(pct * 100) + '%';
    $('dt-window').textContent = item.kind === 'once'
      ? fmtDate(occ.prev) + ' → ' + fmtDate(occ.next)
      : fmtDate(occ.prev) + ' → ' + fmtDate(occ.next);
    var note = $('dt-note');
    if (item.note) {
      note.textContent = item.note;
      note.hidden = false;
    } else {
      note.textContent = '';
      note.hidden = true;
    }
    $('dt-f1').textContent = d.factDate;
    $('dt-v1').textContent = fmtWhen(item);
    $('dt-f2').textContent = d.factCycle;
    $('dt-v2').textContent = item.kind === 'once'
      ? d.cycleOnce
      : item.kind === 'weekly'
        ? d.cycleWeekly
        : d.cycleMonthly;
    $('dt-f3').textContent = d.factCreated;
    $('dt-v3').textContent = fmtDate(item.createdAt) + ' · ' + pad2(new Date(item.createdAt).getHours()) + ':' + pad2(new Date(item.createdAt).getMinutes());
    $('dt-edit').textContent = d.edit;
    $('dt-done').textContent = item.done ? (zh() ? '撤销完成' : 'Undo done') : d.done;
    $('dt-delete').textContent = d.remove;
  }

  /* ---------- 表单 ---------- */

  function fillDaySelect() {
    var sel = $('fm-day');
    if (sel.options.length) return;
    for (var i = 1; i <= 28; i++) {
      var op = document.createElement('option');
      op.value = String(i);
      op.textContent = String(i) + (zh() ? ' 号' : '');
      sel.appendChild(op);
    }
  }

  function setKindUI(kind) {
    state.draftKind = KIND_LIST.indexOf(kind) >= 0 ? kind : 'once';
    var segs = document.querySelectorAll('.seg-btn');
    for (var i = 0; i < segs.length; i++) {
      var on = segs[i].getAttribute('data-kind') === state.draftKind;
      segs[i].className = 'seg-btn' + (on ? ' is-on' : '');
    }
    $('field-once').hidden = state.draftKind !== 'once';
    $('field-weekly').hidden = state.draftKind !== 'weekly';
    $('field-monthly').hidden = state.draftKind !== 'monthly';
    var hint = $('fm-hint');
    if (hint) {
      hint.textContent = state.draftKind === 'weekly' ? t().hintWeekly : state.draftKind === 'monthly' ? t().hintMonthly : t().hintOnce;
    }
  }

  function openForm(item) {
    var d = t();
    fillDaySelect();
    state.editingId = item ? item.id : null;
    $('form-title').textContent = item ? d.formEdit : d.formNew;
    $('fm-title').value = item ? item.title : '';
    $('fm-note').value = item ? item.note : '';
    $('fm-error').hidden = true;

    if (item) {
      setKindUI(item.kind);
      $('fm-date').value = item.kind === 'once' ? item.date : isoToday();
      $('fm-weekday').value = String(item.kind === 'weekly' ? item.weekday : isoWeekday(new Date()));
      $('fm-day').value = String(item.kind === 'monthly' ? item.day : clamp(new Date().getDate(), 1, 28));
      $('fm-time').value = hhmm(item);
    } else {
      setKindUI('once');
      var now = new Date();
      $('fm-date').value = isoToday();
      $('fm-weekday').value = String(isoWeekday(now));
      $('fm-day').value = String(clamp(now.getDate(), 1, 28));
      $('fm-time').value = pad2(now.getHours()) + ':' + pad2(now.getMinutes());
    }
    setView('form');
    window.setTimeout(function () {
      try {
        $('fm-title').focus();
      } catch (err) {}
    }, 80);
  }

  function submitForm() {
    var d = t();
    var title = $('fm-title').value.trim();
    if (!title) {
      showError(d.errTitle);
      return;
    }
    var timeText = $('fm-time').value;
    var hm = /^(\d{1,2}):(\d{2})$/.exec(timeText || '');
    if (!hm || Number(hm[1]) > 23 || Number(hm[2]) > 59) {
      showError(d.errTime);
      return;
    }
    var hh = { h: Number(hm[1]), m: Number(hm[2]) };
    var kind = state.draftKind;
    var payload = {
      title: title,
      note: $('fm-note').value.trim(),
      kind: kind,
      hour: hh.h,
      minute: hh.m
    };
    if (kind === 'once') {
      var chosen = $('fm-date').value;
      if (!parseISO(chosen)) {
        showError(d.errDate);
        return;
      }
      payload.date = chosen;
    }
    if (kind === 'weekly') {
      payload.weekday = clamp(Number($('fm-weekday').value) || 1, 1, 7);
    }
    if (kind === 'monthly') {
      payload.day = clamp(Number($('fm-day').value) || 1, 1, 28);
    }

    var existing = state.editingId ? findItem(state.editingId) : null;
    if (existing) {
      existing.title = payload.title;
      existing.note = payload.note;
      existing.kind = payload.kind;
      existing.hour = payload.hour;
      existing.minute = payload.minute;
      if (payload.date) existing.date = payload.date;
      if (payload.weekday) existing.weekday = payload.weekday;
      if (payload.day) existing.day = payload.day;
      toast(d.toastUpdate);
    } else {
      payload.id = 'm' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36);
      payload.createdAt = Date.now();
      payload.done = false;
      var made = normalizeItem(payload);
      if (made) {
        state.items.push(made);
        state.activeId = made.id;
      }
      toast(d.toastSave);
    }
    saveItems();
    state.editingId = null;
    renderList();
    renderHero();
    syncDock(true);
    setView('list');
  }

  function showError(text) {
    var box = $('fm-error');
    box.textContent = text;
    box.hidden = false;
  }

  /* ---------- Dock ---------- */

  function syncDock(force) {
    var k = api();
    if (!k || !k.dock) return;
    var list = activeItems();
    if (!list.length) {
      if (typeof k.dock.clear === 'function') {
        try {
          var cl = k.dock.clear();
          if (cl && typeof cl.catch === 'function') cl.catch(function () {});
        } catch (err) {}
      }
      state.lastDockKey = '';
      return;
    }
    if (typeof k.dock.set !== 'function') return;
    var item = list[0];
    var now = Date.now();
    var rem = remainOf(item, now);
    var pct = progressOf(item, now);
    var d = t();
    var value = rem < 0 ? (zh() ? '已过期' : 'Overdue') : fmtSpanShort(rem);
    var payload = {
      value: value,
      unit: d.dockUnit,
      badge: d.dockTag[item.kind] || d.dockTag.once,
      accent: dockAccent(),
      tooltip: d.dockTip + item.title + d.dockTipEnd
    };
    if (k.dock.supportsProgress) payload.progress = Math.round(pct * 100) / 100;
    var key = [item.id, value, payload.badge, Math.round(pct * 100)].join('|');
    if (!force && key === state.lastDockKey) return;
    state.lastDockKey = key;
    try {
      var res = k.dock.set(payload);
      if (res && typeof res.catch === 'function') res.catch(function () {});
    } catch (err) {}
  }

  /* ---------- 提示 --- */

  function toast(text) {
    var box = $('toast');
    if (!box) return;
    box.textContent = text;
    box.hidden = false;
    window.clearTimeout(toast._timer);
    toast._timer = window.setTimeout(function () {
      box.hidden = true;
    }, 1800);
  }

  /* ---------- 交互绑定 ---------- */

  function bind() {
    $('add-btn').addEventListener('click', function () {
      openForm(null);
    });
    $('fm-back').addEventListener('click', function () {
      state.editingId = null;
      setView('list');
    });
    $('fm-save').addEventListener('click', submitForm);

    var segs = document.querySelectorAll('.seg-btn');
    for (var i = 0; i < segs.length; i++) {
      segs[i].addEventListener('click', function (ev) {
        setKindUI(ev.currentTarget.getAttribute('data-kind'));
      });
    }

    $('fm-weekday').addEventListener('change', function () {
      /* 只换选项，不改已有数据 */
    });

    $('memo-list').addEventListener('click', function (ev) {
      var card = ev.target;
      while (card && card !== this && !(card.getAttribute && card.getAttribute('data-id'))) {
        card = card.parentNode;
      }
      if (!card || card === this) return;
      state.activeId = card.getAttribute('data-id');
      renderDetail();
      setView('detail');
    });

    $('archive-toggle').addEventListener('click', function () {
      state.archiveOpen = !state.archiveOpen;
      $('archive-list').hidden = !state.archiveOpen;
      this.setAttribute('aria-expanded', state.archiveOpen ? 'true' : 'false');
    });

    $('archive-list').addEventListener('click', function (ev) {
      var id = ev.target && ev.target.getAttribute ? ev.target.getAttribute('data-restore') : null;
      if (!id) return;
      var item = findItem(id);
      if (!item) return;
      item.done = false;
      item.doneAt = 0;
      saveItems();
      renderList();
      renderHero();
      syncDock(true);
      toast(t().toastRestore);
    });

    $('dt-back').addEventListener('click', function () {
      renderList();
      setView('list');
    });
    $('dt-edit').addEventListener('click', function () {
      var item = findItem(state.activeId);
      if (item) openForm(item);
    });
    $('dt-done').addEventListener('click', function () {
      var item = findItem(state.activeId);
      if (!item) return;
      item.done = !item.done;
      item.doneAt = item.done ? Date.now() : 0;
      saveItems();
      renderDetail();
      syncDock(true);
      toast(item.done ? t().toastDone : t().toastRestore);
    });
    $('dt-delete').addEventListener('click', function () {
      var item = findItem(state.activeId);
      if (!item) return;
      var next = [];
      for (var j = 0; j < state.items.length; j++) {
        if (state.items[j].id !== item.id) next.push(state.items[j]);
      }
      state.items = next;
      saveItems();
      state.activeId = null;
      renderList();
      renderHero();
      syncDock(true);
      setView('list');
      toast(t().toastDelete);
    });

    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) {
        renderHero();
        renderList();
        if (state.view === 'detail') renderDetail();
        syncDock(true);
      }
    });
  }

  /* ---------- 时钟 ---------- */

  function tick() {
    var now = Date.now();
    if (state.view === 'detail') renderDetail();
    else renderHero();
    if (now - state.lastListAt >= LIST_REFRESH_MS && state.view === 'list') renderList();
    syncDock(false);
  }

  function startClock() {
    if (state.clock) window.clearInterval(state.clock);
    state.clock = window.setInterval(tick, TICK_MS);
  }

  /* ---------- 静态文案 ---------- */

  function applyLocale() {
    var d = t();
    $('brand-sub').textContent = d.sub;
    $('hero-kicker').textContent = d.kicker;
    $('list-head-title').textContent = d.allPlans;
    $('add-btn').textContent = d.addBtn;
    $('empty-text').textContent = d.emptyText;
    $('foot-note').textContent = d.foot;
    $('dt-back').textContent = d.back;
    $('fm-back').textContent = d.cancel;
    $('lb-title').textContent = d.lblTitle;
    $('lb-note').textContent = d.lblNote;
    $('fm-title').placeholder = d.phTitle;
    $('fm-note').placeholder = d.phNote;
    var once = document.querySelector('#field-once .field-label');
    if (once) once.textContent = d.lblDate;
    var weekly = document.querySelector('#field-weekly .field-label');
    if (weekly) weekly.textContent = d.lblWeekday;
    var monthly = document.querySelector('#field-monthly .field-label');
    if (monthly) monthly.textContent = d.lblDay;
    var timeLabel = document.querySelector('#field-time .field-label');
    if (timeLabel) timeLabel.textContent = d.lblTime;
    var headLabel = document.querySelector('#field-kind .field-label');
    if (headLabel) headLabel.textContent = d.lblRepeat;
    $('seg-once').textContent = d.kOnce;
    $('seg-weekly').textContent = d.kWeekly;
    $('seg-monthly').textContent = d.kMonthly;
    $('form-title').textContent = state.editingId ? d.formEdit : d.formNew;
    setKindUI(state.draftKind);
  }

  /* ---------- 配色 ---------- */

  var LOOK_KEY = 'look';
  var THEMES = [
    { key: 'dark', name: '经典黑', en: 'Classic Black', accent: '#d3f24b', sw: '#2a3038' },
    { key: 'warm', name: '暖纸', en: 'Paper', accent: '#c9873f' },
    { key: 'pink', name: '樱粉', en: 'Sakura', accent: '#b96381' },
    { key: 'gray', name: '冷灰', en: 'Slate', accent: '#4a6a8f' }
  ];
  var CUSTOM_COLORS = ['#d3f24b', '#5bb8f5', '#6f8cff', '#b07cff', '#ff6fa5',
    '#ff5c5c', '#ff9a4d', '#e0a55e', '#3fa9a0', '#7bc96f'];

  var LOOK_VARS = ['--paper', '--card', '--ink', '--muted', '--line', '--line-soft', '--amber',
    '--amber-deep', '--amber-soft', '--track', '--danger', '--shadow', '--card-soft', '--hero-from',
    '--hero-to', '--hero-line', '--soft', '--soft-line', '--accent-line', '--bar-from', '--surface',
    '--surface-2', '--note-bg', '--note-line', '--note-ink', '--muted-soft', '--danger-soft',
    '--danger-line', '--danger-from', '--accent-shadow', '--shadow-sm', '--toast-bg', '--btn-ink',
    'color-scheme', '--item-ink'];

  function hex2rgb(h) {
    var s = String(h || '').replace('#', '');
    if (s.length === 3) s = s.charAt(0) + s.charAt(0) + s.charAt(1) + s.charAt(1) + s.charAt(2) + s.charAt(2);
    if (s.length !== 6) return null;
    var n = parseInt(s, 16);
    if (isNaN(n)) return null;
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function rgb2hex(rgb) {
    return '#' + rgb.map(function (v) {
      var c = Math.round(v < 0 ? 0 : v > 255 ? 255 : v);
      var t = c.toString(16);
      return c < 16 ? '0' + t : t;
    }).join('');
  }

  function mixHex(top, base, w) {
    var A = hex2rgb(top);
    var B = hex2rgb(base);
    if (!A || !B) return base;
    return rgb2hex([A[0] * w + B[0] * (1 - w), A[1] * w + B[1] * (1 - w), A[2] * w + B[2] * (1 - w)]);
  }

  function hslToHex(h, s, l) {
    var ss = s / 100;
    var ll = l / 100;
    var c = (1 - Math.abs(2 * ll - 1)) * ss;
    var hp = (((h % 360) + 360) % 360) / 60;
    var x = c * (1 - Math.abs(hp % 2 - 1));
    var r = 0;
    var g = 0;
    var b = 0;
    if (hp < 1) { r = c; g = x; } else if (hp < 2) { r = x; g = c; } else if (hp < 3) { g = c; b = x; } else if (hp < 4) { g = x; b = c; } else if (hp < 5) { r = x; b = c; } else { r = c; b = x; }
    var m = ll - c / 2;
    return rgb2hex([(r + m) * 255, (g + m) * 255, (b + m) * 255]);
  }

  function hexToHsl(hex) {
    var c = hex2rgb(hex);
    if (!c) return { h: 70, s: 80, l: 62 };
    var r = c[0] / 255;
    var g = c[1] / 255;
    var b = c[2] / 255;
    var max = Math.max(r, g, b);
    var min = Math.min(r, g, b);
    var d = max - min;
    var h = 0;
    if (d) {
      if (max === r) h = ((g - b) / d) % 6;
      else if (max === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      h *= 60;
      if (h < 0) h += 360;
    }
    var l = (max + min) / 2;
    var s = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
    return { h: Math.round(h), s: Math.round(s * 100), l: Math.round(l * 100) };
  }

  function syncPicker(hex) {
    var hsl = hexToHsl(hex);
    var h = $('pick-h');
    var s = $('pick-s');
    var l = $('pick-l');
    if (h) h.value = hsl.h;
    if (s) s.value = hsl.s;
    if (l) l.value = hsl.l;
    var prev = $('picker-preview');
    if (prev) prev.style.background = hex;
    var lab = $('pick-hex');
    if (lab) lab.textContent = String(hex).toUpperCase();
  }

  function pickerHex() {
    var h = $('pick-h');
    var s = $('pick-s');
    var l = $('pick-l');
    if (!h || !s || !l) return '#d3f24b';
    return hslToHex(Number(h.value), Number(s.value), Number(l.value));
  }

  function darkenHex(h, amount) {
    var A = hex2rgb(h);
    if (!A) return h;
    return rgb2hex([A[0] * (1 - amount), A[1] * (1 - amount), A[2] * (1 - amount)]);
  }

  function hueOf(h) {
    var A = hex2rgb(h);
    if (!A) return 0;
    var r = A[0] / 255, g = A[1] / 255, b = A[2] / 255;
    var max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
    if (!d) return 0;
    var hue;
    if (max === r) hue = ((g - b) / d) % 6;
    else if (max === g) hue = (b - r) / d + 2;
    else hue = (r - g) / d + 4;
    hue = hue * 60;
    return hue < 0 ? hue + 360 : hue;
  }

  function luminance(hex) {
    var c = hex2rgb(hex);
    if (!c) return 0.5;
    return (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255;
  }


  function customVars(hex, dark) {
    if (dark) {
      return {
        '--paper': '#0f0f13',
        '--card': '#1e1e23',
        '--ink': '#f2f2f3',
        '--muted': '#8f8f97',
        '--line': '#2e2e35',
        '--line-soft': '#26262c',
        '--amber': hex,
        // 深底下大字时间与「记一件」按钮用同一个颜色，避免再混白偏浅
        '--amber-deep': hex,
        '--amber-soft': mixHex(hex, '#1e1e23', 0.16),
        '--track': '#2a2a31',
        '--danger': '#ff6b5e',
        '--shadow': '0 1px 2px rgba(0, 0, 0, 0.45), 0 10px 22px rgba(0, 0, 0, 0.4)',
        '--card-soft': '#191a1e',
        '--hero-from': '#22232a',
        '--hero-to': '#1a1b20',
        '--hero-line': '#2f313a',
        '--soft': '#24252b',
        '--soft-line': '#34353d',
        '--accent-line': '#3f4048',
        '--bar-from': mixHex(hex, '#ffffff', 0.3),
        '--surface': '#1a1a1f',
        '--surface-2': '#232328',
        '--note-bg': '#1f2024',
        '--note-line': '#3a3b42',
        '--note-ink': '#c9c9cc',
        '--muted-soft': '#63636a',
        '--danger-soft': '#2a1f1f',
        '--danger-line': '#573634',
        '--danger-from': '#7d4038',
        '--accent-shadow': '0 4px 10px rgba(0, 0, 0, 0.32)',
        '--shadow-sm': '0 1px 2px rgba(0, 0, 0, 0.45)',
        '--toast-bg': 'rgba(10, 10, 12, 0.95)',
        '--btn-ink': '#ffffff',
        '--item-ink': '#a8a8b0',
        'color-scheme': 'dark'
      };
    }
    var card = '#ffffff';
    var ink = '#2b2a28';
    var paper = mixHex(hex, '#faf8f4', 0.06);
    return {
      '--paper': paper,
      '--card': card,
      '--ink': ink,
      '--muted': '#8a8681',
      '--line': mixHex(hex, card, 0.16),
      '--line-soft': mixHex(hex, card, 0.09),
      '--amber': hex,
      '--amber-deep': darkenHex(hex, 0.18),
      '--amber-soft': mixHex(hex, card, 0.1),
      '--track': mixHex(hex, paper, 0.14),
      '--danger': '#b3554a',
      '--shadow': '0 1px 2px rgba(43, 42, 40, 0.06), 0 8px 18px rgba(43, 42, 40, 0.05)',
      '--card-soft': mixHex(hex, card, 0.06),
      '--hero-from': mixHex(hex, card, 0.05),
      '--hero-to': mixHex(hex, card, 0.13),
      '--hero-line': mixHex(hex, card, 0.22),
      '--soft': mixHex(hex, card, 0.1),
      '--soft-line': mixHex(hex, card, 0.28),
      '--accent-line': mixHex(hex, card, 0.36),
      '--bar-from': mixHex(hex, '#ffffff', 0.45),
      '--surface': mixHex(hex, card, 0.04),
      '--surface-2': mixHex(hex, card, 0.09),
      '--note-bg': mixHex(hex, card, 0.07),
      '--note-line': mixHex(hex, card, 0.4),
      '--note-ink': mixHex(ink, card, 0.78),
      '--muted-soft': mixHex('#8a8681', card, 0.62),
      '--danger-soft': mixHex('#b3554a', card, 0.08),
      '--danger-line': mixHex('#b3554a', card, 0.32),
      '--danger-from': mixHex('#b3554a', '#ffffff', 0.45),
      '--accent-shadow': '0 4px 10px rgba(0, 0, 0, 0.16)',
      '--shadow-sm': '0 1px 2px rgba(43, 42, 40, 0.06)',
      '--toast-bg': 'rgba(43, 42, 40, 0.94)',
      '--btn-ink': '#ffffff',
      '--item-ink': '#7f7a74',
      'color-scheme': 'light'
    };
  }

  function normalizeLook(raw) {
    if (!raw || typeof raw !== 'object') return { mode: 'dark' };
    var mode = String(raw.mode || 'dark');
    var hex = hex2rgb(raw.hex) ? String(raw.hex) : null;
    if (mode === 'custom') {
      if (!hex) return { mode: 'dark' };
      return { mode: 'custom', hex: hex, dark: raw.dark !== false };
    }
    var known = THEMES.some(function (t) { return t.key === mode; });
    return { mode: known ? mode : 'dark' };
  }

  function applyLook(look) {
    var root = document.documentElement;
    var i;
    state.look = look;
    for (i = 0; i < LOOK_VARS.length; i += 1) root.style.removeProperty(LOOK_VARS[i]);
    if (look.mode === 'custom' && look.hex) {
      var vars = customVars(look.hex, !!look.dark);
      Object.keys(vars).forEach(function (key) { root.style.setProperty(key, vars[key]); });
      root.setAttribute('data-theme', 'custom');
    } else {
      root.setAttribute('data-theme', look.mode || 'dark');
    }
    markBar();
  }

  function saveLook(look) {
    var k = api();
    if (k && k.storage && typeof k.storage.set === 'function') {
      try {
        var res = k.storage.set(LOOK_KEY, { v: 1, mode: look.mode, hex: look.hex || null, dark: !!look.dark });
        if (res && typeof res.catch === 'function') res.catch(function () {});
      } catch (err) {}
    }
  }

  function setLook(look) {
    applyLook(look);
    saveLook(look);
    syncDock(true);
    if (state.view === 'list') renderList();
  }

  function presetAccent(key) {
    var hit = null;
    THEMES.forEach(function (t) { if (t.key === key) hit = t.accent; });
    return hit || '#d3f24b';
  }

  function markBar() {
    var look = state.look || { mode: 'dark' };
    var items = document.querySelectorAll('.theme-swatch');
    Array.prototype.forEach.call(items, function (el) {
      el.classList.toggle('is-on', look.mode === el.getAttribute('data-key'));
    });
    var btn = $('theme-custom-btn');
    if (btn) {
      btn.classList.toggle('is-on', look.mode === 'custom');
      var dot = $('theme-custom-dot');
      if (dot) dot.style.setProperty('--sw-dot', look.mode === 'custom' ? look.hex : presetAccent(look.mode));
    }
    var panel = $('theme-custom-panel');
    if (panel) panel.hidden = !(look.mode === 'custom' && state.panelOpen);
    var wrap = $('theme-wrap');
    if (wrap) wrap.hidden = !!state.uiCollapsed;
    var toggle = $('theme-toggle');
    if (toggle) {
      toggle.classList.toggle('is-collapsed', !!state.uiCollapsed);
      toggle.setAttribute('aria-expanded', state.uiCollapsed ? 'false' : 'true');
      var tdot = $('theme-toggle-dot');
      if (tdot) tdot.style.setProperty('--sw-dot', look.mode === 'custom' ? look.hex : presetAccent(look.mode));
      var caret = $('theme-caret');
      if (caret) caret.textContent = state.uiCollapsed ? '▸' : '▾';
    }
    var bgBox = $('theme-bg-toggle');
    if (bgBox) {
      var bgBtns = bgBox.querySelectorAll('.theme-bg-btn');
      Array.prototype.forEach.call(bgBtns, function (el) {
        var isDark = look.mode === 'custom' && !!look.dark;
        el.classList.toggle('is-on', (el.getAttribute('data-bg') === 'dark') === isDark);
      });
    }
    var dots = document.querySelectorAll('.custom-dot');
    Array.prototype.forEach.call(dots, function (el) {
      el.classList.toggle('is-on', look.mode === 'custom' && String(el.getAttribute('data-color')).toLowerCase() === String(look.hex || '').toLowerCase());
    });
    var pickBox = $('picker-box');
    if (pickBox) pickBox.hidden = !(look.mode === 'custom' && state.panelOpen && state.pickerOpen);
    var moreBtn = $('custom-more-btn');
    if (moreBtn) {
      moreBtn.classList.toggle('is-on', !!state.pickerOpen);
      var mdot = $('custom-more-dot');
      if (mdot) mdot.style.setProperty('--pick-dot', look.mode === 'custom' ? look.hex : presetAccent(look.mode));
      var mcaret = $('custom-more-caret');
      if (mcaret) mcaret.textContent = state.pickerOpen ? '▴' : '▾';
    }
    if (look.mode === 'custom' && look.hex) syncPicker(look.hex);
  }

  function buildThemeBar() {
    var box = $('theme-swatches');
    if (box) {
      THEMES.forEach(function (t) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'theme-swatch';
        btn.setAttribute('data-key', t.key);
        btn.setAttribute('title', zh() ? t.name : t.en);
        btn.setAttribute('aria-label', zh() ? t.name : t.en);
        btn.style.setProperty('--sw', t.sw || t.accent);
        btn.addEventListener('click', function () { state.panelOpen = false; state.pickerOpen = false; setLook({ mode: t.key }); });
        box.appendChild(btn);
      });
    }

    var toggle = $('theme-toggle');
    if (toggle) {
      toggle.addEventListener('click', function () {
        state.uiCollapsed = !state.uiCollapsed;
        markBar();
      });
    }

    var customBtn = $('theme-custom-btn');
    if (customBtn) {
      customBtn.addEventListener('click', function () {
        var look = state.look || {};
        if (look.mode === 'custom' && state.panelOpen) {
          state.panelOpen = false;
          state.pickerOpen = false;
          markBar();
          return;
        }
        var hex = (look.mode === 'custom' && look.hex) ? look.hex : presetAccent(look.mode);
        var dark = look.mode === 'custom' ? !!look.dark : look.mode === 'dark';
        state.uiCollapsed = false;
        state.panelOpen = true;
        setLook({ mode: 'custom', hex: hex, dark: dark });
        markBar();
      });
    }

    var dotBox = $('custom-dots');
    if (dotBox) {
      CUSTOM_COLORS.forEach(function (color) {
        var dot = document.createElement('button');
        dot.type = 'button';
        dot.className = 'custom-dot';
        dot.setAttribute('data-color', color);
        dot.setAttribute('title', color);
        dot.style.background = color;
        dot.addEventListener('click', function () {
          var dark = !!(state.look && state.look.dark);
          setLook({ mode: 'custom', hex: color, dark: dark });
        });
        dotBox.appendChild(dot);
      });
    }

    var moreBtn = $('custom-more-btn');
    if (moreBtn) {
      moreBtn.addEventListener('click', function () {
        state.pickerOpen = !state.pickerOpen;
        if (state.pickerOpen && state.look && state.look.hex) syncPicker(state.look.hex);
        markBar();
      });
    }
    var hIn = $('pick-h');
    var sIn = $('pick-s');
    var lIn = $('pick-l');
    function onPick() {
      var hex = pickerHex();
      var dark = !!(state.look && state.look.dark);
      setLook({ mode: 'custom', hex: hex, dark: dark });
      syncPicker(hex);
    }
    [hIn, sIn, lIn].forEach(function (el) {
      if (el) el.addEventListener('input', onPick);
    });
    var bgBox = $('theme-bg-toggle');
    if (bgBox) {
      var bgBtns = bgBox.querySelectorAll('.theme-bg-btn');
      Array.prototype.forEach.call(bgBtns, function (el) {
        el.addEventListener('click', function () {
          var hex = (state.look && state.look.hex) || pickerHex();
          setLook({ mode: 'custom', hex: hex, dark: el.getAttribute('data-bg') === 'dark' });
        });
      });
    }
    var toggleText = $('theme-toggle-text');
    if (toggleText) toggleText.textContent = zh() ? '配色' : 'Theme';
    var customText = $('theme-custom-text');
    if (customText) customText.textContent = zh() ? '自定义' : 'Custom';
    var moreText = $('custom-more-text');
    if (moreText) moreText.textContent = zh() ? '取色' : 'Pick';
    markBar();
  }

  function dockAccent() {
    var look = state.look || { mode: 'dark' };
    if (look.mode === 'custom' && look.hex) {
      var hue = hueOf(look.hex);
      if (hue >= 70 && hue <= 175) return 'lime';
      if (hue >= 15 && hue < 70) return 'amber';
      return 'violet';
    }
    if (look.mode === 'dark') return 'lime';
    return look.mode === 'warm' ? 'amber' : 'violet';
  }

  /* ---------- 启动 ---------- */

  async function boot() {
    var k = api();
    if (k && typeof k.ready === 'function') {
      try {
        var info = await k.ready();
        if (info && info.locale) state.locale = String(info.locale);
        if (info && info.petMeta && info.petMeta.name) state.petName = String(info.petMeta.name);
      } catch (err) {}
    }

    $('brand-title').textContent = zh() ? '进度猫' : 'Progress Cat';
    $('brand-sub').textContent = zh() ? '遥遥有期 · 把未来的事排成一条进度条' : 'Future plans as progress bars';

    applyLook(normalizeLook(null));

    if (k && k.storage && typeof k.storage.get === 'function') {
      try {
        var saved = await k.storage.get(STORE_KEY);
        state.items = loadItems(saved);
      } catch (err) {}
      try {
        var lookRaw = await k.storage.get(LOOK_KEY);
        applyLook(normalizeLook(lookRaw));
      } catch (err) {}
    } else {
      applyLook(normalizeLook(null));
    }

    bind();
    applyLocale();
    buildThemeBar();
    renderHero();
    renderList();
    setView('list');
    syncDock(true);
    startClock();

    if (k && k.pet && typeof k.pet.captureSnapshot === 'function') {
      try {
        var snap = await k.pet.captureSnapshot({ pose: 'idle', width: 320, height: 320 });
        if (snap && snap.dataUrl) {
          $('cat-snap').src = snap.dataUrl;
          $('cat-snap').hidden = false;
          $('cat-fallback').hidden = true;
        }
      } catch (err) {}
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
