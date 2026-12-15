/* 猫猫工资条 · 逐位跳动（KCS-PAY-TICKER）
 * KuroCat 桌宠技能 · MIT License · 作者：栗子
 *
 * 纯本地离线运行：
 * - 不发起任何网络请求，全部状态只通过宿主 storage.local 隔离存储读写；
 * - 不申请键鼠统计权限，不接触按键内容、窗口标题或剪贴板；
 * - 保存的数据只有：工作日、月薪/日薪金额、上下班时间，以及当天是否已弹过起止气泡。
 */
(function () {
  'use strict';

  var STORE_KEY = 'pay-ticker-v1';
  var CURRENCY = '¥';
  var DECIMALS = 2;
  var POLL_MS = 100; // 旧宿主（无 liveRate）铭牌推送间隔：100 ms 一次，2 位小数变化时能第一时间跟上
  var LIVE_RESYNC_MS = 30000; // liveRate 模式的校准间隔
  var TEXT_MS = 250; // 文本区刷新间隔
  var QUILL_MS = 9000; // 猫猫短句轮换间隔
  var ROLL_MS = 150; // 单个数位滚动的补间时长

  var WEEK_ZH = ['', '周一', '周二', '周三', '周四', '周五', '周六', '周日'];
  var WEEK_EN = ['', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  /* ------------------------------------------------------------------ 文案 */

  var TEXTS = {
    zh: {
      brand: '猫猫工资条',
      demoPill: '示例预览 · 模拟时间',
      gearAria: '计薪设置',
      closeAria: '关闭',
      earnedLabel: '今日已挣',
      headWorking: '逐位跳动中',
      headBefore: '到点自动开始',
      headAfter: '今日已封顶',
      headRest: '休息日不计薪',
      targetLabel: '今日日薪',
      hourlyLabel: '折合时薪',
      progStart: '上班 {t}',
      progEnd: '下班 {t}',
      progMidBefore: '未开工',
      progMidWorking: '已工作 {cd}',
      progMidAfter: '共 {dur}',
      progMidRest: '—',
      formulaDaily: '固定日薪 {daily}',
      formulaMonthly: '月薪 {pay} ÷ 本月 {n} 个工作日 = 日薪 {daily}',
      formulaMonthlyZero: '本月没有工作日，日薪按 ¥0.00 计',
      dailyFormulaLabel: '日薪折算',
      monthEarnedLabel: '本月已挣',
      monthOutOf: '/ {total}',
      footNote: '纯本地离线 · 铭牌常驻同步',
      footNoteMin: '点「—」最小化铭牌继续跳 · 点 × 会停下',
      state_working: '上班中',
      state_beforeWork: '待上班',
      state_afterWork: '已下班',
      state_rest: '休息日',
      dayWork: '工作日',
      dayRest: '休息日',
      statusBefore: '距上班 {cd} · 到点自动开始计薪',
      statusWorking: '距下班 {cd} · 还差 {left}',
      statusAfter: '今日已挣满 · 下个工作日 {next} 继续',
      statusRest: '今天休息，不计薪 · 下个工作日 {next}',
      earnedSr: '今日已挣 {val}，共 {total}',
      dockWorking: '上班中',
      dockBefore: '待上班',
      dockAfter: '已下班',
      dockRest: '休息',
      dockTipWorking: '猫猫工资条 · 上班中 · 已挣 {earned} / {total} · 距下班 {cd}',
      dockTipBefore: '猫猫工资条 · 待上班 · {start} 开工 · 日薪 {total}',
      dockTipAfter: '猫猫工资条 · 已下班 · 今日到手 {total}',
      dockTipRest: '猫猫工资条 · 休息日 · 今天不计薪',
      dockTipLiveWorking: '猫猫工资条 · 上班中 · 下班 {end} · 今日目标 {total}',
      dockTipWorkAhead: '猫猫工资条 · 次日上班中 · 目标 {total}',
      dockTipHold: '猫猫工资条 · 等待下一个计薪日',
      bubbleStartTitle: '开工啦！今日工资开始计薪',
      bubbleStartSub: '今日目标 {total}，每一毫秒都在到账',
      bubbleEndTitle: '下班啦！今日工资 {total} 全额到手',
      bubbleEndSub: '辛苦一天，准点收工',
      setTitle: '计薪设置',
      setSub: '改完点保存，滚轮与铭牌立刻生效',
      lblMode: '计薪方式',
      modeMonthly: '月薪',
      modeDaily: '日薪',
      lblAmountMonthly: '月薪金额（元）',
      lblAmountDaily: '日薪金额（元）',
      lblWorkdays: '工作日',
      wdHint: '每周 {n} 天',
      wdHintZero: '未选择工作日',
      preset5: '双休',
      preset6: '单休',
      preset7: '全勤',
      lblHours: '上下班时间',
      lblStart: '上班',
      lblEnd: '下班',
      previewDaily: '日薪 {daily}',
      previewDailyNone: '日薪 —',
      previewHours: '上班 {s} – 下班 {e} · 共 {h}',
      previewMonthDays: '本月 {n} 个工作日',
      previewMonthDaysZero: '本月没有工作日',
      previewWarnZero: '按当前设置，本月没有工作日，日薪为 ¥0.00',
      warnAmount: '请输入不小于 0 的有效金额',
      warnTime: '下班时间必须晚于上班时间',
      warnWorkdays: '请至少选择一个工作日',
      btnCancel: '取消',
      btnSave: '保存并同步铭牌',
      toastSaved: '已保存，滚轮与铭牌已同步',
      wdShort: ['', '一', '二', '三', '四', '五', '六', '日'],
      wdLong: ['', '周一', '周二', '周三', '周四', '周五', '周六', '周日'],
      quipBefore: ['还没开工，{cat} 先蹲在工位旁等着。', '到点自动开始计薪，先攒口气。', '上班前的时间，也是今天的缓冲垫。'],
      quipWorking: [
        '刚开工，数字已经开始滚了。',
        '每一毫秒都在到账，{cat} 盯着滚轮呢。',
        '进度过半之前，记得喝口水。',
        '大半天的工资已经进兜，稳住。',
        '快到点了，最后几格也要盯紧。'
      ],
      quipAfter: ['今天挣满啦，{cat} 的猫粮有着落了。', '数字停在今天的总数，明天再跳。', '准点收工，今日工资一分不少。'],
      quipRest: ['今天休息，工资条也休息。', '休息日不计薪，{cat} 陪你晒晒太阳。', '今天不用计薪，好好歇着。']
    },
    en: {
      brand: 'Cat Pay Slip',
      demoPill: 'Demo · simulated time',
      gearAria: 'Pay settings',
      closeAria: 'Close',
      earnedLabel: 'EARNED TODAY',
      headWorking: 'Rolling live',
      headBefore: 'Auto clock-in',
      headAfter: 'Capped for today',
      headRest: 'Day off · unpaid',
      targetLabel: "Today's rate",
      hourlyLabel: 'Per hour',
      progStart: 'In {t}',
      progEnd: 'Out {t}',
      progMidBefore: 'Not started',
      progMidWorking: 'Worked {cd}',
      progMidAfter: 'Total {dur}',
      progMidRest: '—',
      formulaDaily: 'Fixed daily rate {daily}',
      formulaMonthly: 'Monthly {pay} ÷ {n} workdays this month = {daily}',
      formulaMonthlyZero: 'No workdays this month, daily rate ¥0.00',
      dailyFormulaLabel: 'Daily rate',
      monthEarnedLabel: 'This month',
      monthOutOf: '/ {total}',
      footNote: 'Local & offline · Dock always on',
      footNoteMin: 'Minimize (—) to keep the Dock live · × stops it',
      state_working: 'Working',
      state_beforeWork: 'Before work',
      state_afterWork: 'Off work',
      state_rest: 'Day off',
      dayWork: 'Workday',
      dayRest: 'Day off',
      statusBefore: 'Starts in {cd} · auto clock-in',
      statusWorking: 'Off in {cd} · {left} to go',
      statusAfter: 'Fully earned · back {next}',
      statusRest: 'Day off · back {next}',
      earnedSr: 'Earned today {val} of {total}',
      dockWorking: 'Working',
      dockBefore: 'Not started',
      dockAfter: 'Off work',
      dockRest: 'Off',
      dockTipWorking: "Cat Pay Slip · working · {earned} / {total} · off in {cd}",
      dockTipBefore: "Cat Pay Slip · not started · starts {start} · daily {total}",
      dockTipAfter: "Cat Pay Slip · off work · earned {total}",
      dockTipRest: "Cat Pay Slip · day off · unpaid",
      dockTipLiveWorking: "Cat Pay Slip · working · ends {end} · target {total}",
      dockTipWorkAhead: "Cat Pay Slip · working (next day) · target {total}",
      dockTipHold: "Cat Pay Slip · waiting for the next workday",
      bubbleStartTitle: 'Work started! Pay is ticking',
      bubbleStartSub: "Today's target {total}, every millisecond counts",
      bubbleEndTitle: 'Off work! {total} earned today',
      bubbleEndSub: 'You made it — enjoy the evening',
      setTitle: 'Pay settings',
      setSub: 'Save to update the odometer and Dock right away',
      lblMode: 'Pay type',
      modeMonthly: 'Monthly',
      modeDaily: 'Daily',
      lblAmountMonthly: 'Monthly pay (CNY)',
      lblAmountDaily: 'Daily pay (CNY)',
      lblWorkdays: 'Workdays',
      wdHint: '{n} days / week',
      wdHintZero: 'No workday selected',
      preset5: 'Mon–Fri',
      preset6: 'Mon–Sat',
      preset7: 'Every day',
      lblHours: 'Work hours',
      lblStart: 'Start',
      lblEnd: 'End',
      previewDaily: 'Daily rate {daily}',
      previewDailyNone: 'Daily rate —',
      previewHours: '{s} – {e} · {h} in total',
      previewMonthDays: '{n} workdays this month',
      previewMonthDaysZero: 'No workdays this month',
      previewWarnZero: 'With these settings this month has no workdays, so the daily rate is ¥0.00',
      warnAmount: 'Enter a valid amount of 0 or more',
      warnTime: 'Clock-out must be later than clock-in',
      warnWorkdays: 'Pick at least one workday',
      btnCancel: 'Cancel',
      btnSave: 'Save & sync Dock',
      toastSaved: 'Saved — odometer and Dock are in sync',
      wdShort: ['', 'M', 'T', 'W', 'T', 'F', 'S', 'S'],
      wdLong: ['', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
      quipBefore: [
        'Not clocked in yet — {cat} is waiting by the desk.',
        'Pay starts ticking automatically at clock-in.',
        'A few quiet minutes before the counter starts.'
      ],
      quipWorking: [
        'Just started — the digits are already rolling.',
        'Every millisecond counts, and {cat} is watching the wheels.',
        'Halfway there soon — take a sip of water.',
        'Most of the day is already in the bank.',
        'Almost there — keep an eye on the last digits.'
      ],
      quipAfter: [
        "Today's pay is complete — {cat} approves.",
        'The wheels rest at today’s total until tomorrow.',
        'Clocked out right on time, every cent counted.'
      ],
      quipRest: [
        'Day off — the pay slip rests too.',
        'No pay today, {cat} is sunbathing with you.',
        'Nothing to count today. Enjoy the break.'
      ]
    }
  };

  /* ------------------------------------------------------------------ 状态 */

  var state = {
    host: false,
    demo: false,
    started: false,
    lang: 'zh',
    data: null,
    cfg: null,
    today: '',
    catName: '猫',
    catSeq: 0,
    wheels: [],
    intDigits: 2,
    cell: 60,
    textAt: 0,
    lastTextState: '',
    lastState: '',
    dockSig: '',
    dockAt: 0,
    fbAt: 0,
    liveBroken: false,
    reduceMotion: false,
    demoBase: 0,
    demoT0: 0,
    sheetOpen: false,
    sheetMode: 'monthly',
    draftMonthly: 12000,
    draftDaily: 400,
    sheetTimer: 0,
    toastTimer: 0,
    quipKey: '',
    quipAt: 0
  };

  /* ------------------------------------------------------------------ 基础工具 */

  function $(id) {
    return document.getElementById(id);
  }

  function pad2(n) {
    n = Math.floor(n) || 0;
    return (n < 10 ? '0' : '') + n;
  }

  function clamp01(v) {
    v = Number(v);
    if (!isFinite(v)) return 0;
    return v < 0 ? 0 : v > 1 ? 1 : v;
  }

  function isFiniteNum(v) {
    return typeof v === 'number' && isFinite(v);
  }

  function clampMoney(v, lo, hi) {
    v = Number(v);
    if (!isFinite(v)) return lo;
    if (v < lo) return lo;
    if (v > hi) return hi;
    return Math.round(v * 100) / 100;
  }

  function isHHMM(s) {
    return typeof s === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
  }

  function toMin(hhmm) {
    if (!isHHMM(hhmm)) return 0;
    var p = hhmm.split(':');
    return Number(p[0]) * 60 + Number(p[1]);
  }

  function weekdayOf(date) {
    var d = date.getDay();
    return d === 0 ? 7 : d;
  }

  function dateKey(date) {
    return date.getFullYear() + '-' + pad2(date.getMonth() + 1) + '-' + pad2(date.getDate());
  }

  function parseDateKey(key) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(key || ''));
    if (!m) return null;
    return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  }

  function t(key, vars) {
    var dict = TEXTS[state.lang] || TEXTS.zh;
    var s = dict[key];
    if (typeof s !== 'string') s = TEXTS.zh[key];
    if (typeof s !== 'string') return key;
    if (!vars) return s;
    return s.replace(/\{(\w+)\}/g, function (m, k) {
      return vars[k] != null ? String(vars[k]) : m;
    });
  }

  function fmtHMS(ms) {
    var total = Math.max(0, Math.floor(Number(ms) / 1000));
    var h = Math.floor(total / 3600);
    var m = Math.floor(total / 60) % 60;
    var s = total % 60;
    return pad2(h) + ':' + pad2(m) + ':' + pad2(s);
  }

  function fmtDur(ms) {
    var totalMin = Math.max(0, Math.round(Number(ms) / 60000));
    var h = Math.floor(totalMin / 60);
    var m = totalMin % 60;
    if (state.lang === 'en') {
      if (h && m) return h + 'h ' + m + 'm';
      if (h) return h + 'h';
      return m + 'm';
    }
    if (h && m) return h + ' 小时 ' + m + ' 分';
    if (h) return h + ' 小时';
    return m + ' 分钟';
  }

  function fmtHours(minutes) {
    var h = Math.round((Number(minutes) / 60) * 100) / 100;
    return state.lang === 'en' ? h + 'h' : h + ' 小时';
  }

  function fmtMoney2(n) {
    var v = Number(n) || 0;
    var s = v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return CURRENCY + s;
  }

  function money(n) {
    return CURRENCY + (Number(n) || 0).toFixed(DECIMALS);
  }

  function dateLabel(date, workday) {
    if (state.lang === 'en') {
      var mon = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][date.getMonth()];
      return mon + ' ' + date.getDate() + ' · ' + WEEK_EN[weekdayOf(date)] + ' · ' + t(workday ? 'dayWork' : 'dayRest');
    }
    return date.getMonth() + 1 + '月' + date.getDate() + '日 · ' + WEEK_ZH[weekdayOf(date)] + ' · ' + t(workday ? 'dayWork' : 'dayRest');
  }

  function clockLabel(date) {
    return pad2(date.getHours()) + ':' + pad2(date.getMinutes()) + ':' + pad2(date.getSeconds());
  }

  /* ------------------------------------------------------------------ 计薪核心 */

  function defaultCfg() {
    return { mode: 'monthly', monthly: 12000, daily: 400, workdays: [1, 2, 3, 4, 5], start: '09:00', end: '18:00' };
  }

  function normalizeData(raw) {
    if (typeof raw === 'string') {
      try {
        raw = JSON.parse(raw);
      } catch (e) {
        raw = null;
      }
    }
    var out = { v: 1, cfg: defaultCfg(), bubbleStartDay: '', bubbleEndDay: '' };
    var c = raw && typeof raw === 'object' && raw.cfg && typeof raw.cfg === 'object' ? raw.cfg : null;
    if (c) {
      var cfg = out.cfg;
      if (c.mode === 'daily' || c.mode === 'monthly') cfg.mode = c.mode;
      if (c.monthly != null && isFinite(Number(c.monthly))) cfg.monthly = clampMoney(Number(c.monthly), 0, 1e9);
      if (c.daily != null && isFinite(Number(c.daily))) cfg.daily = clampMoney(Number(c.daily), 0, 1e7);
      if (Array.isArray(c.workdays)) {
        var seen = {};
        var wds = [];
        for (var i = 0; i < c.workdays.length; i++) {
          var n = Number(c.workdays[i]);
          if (n >= 1 && n <= 7 && n === Math.floor(n) && !seen[n]) {
            seen[n] = 1;
            wds.push(n);
          }
        }
        if (wds.length) cfg.workdays = wds.sort(function (a, b) { return a - b; });
      }
      if (isHHMM(c.start)) cfg.start = c.start;
      if (isHHMM(c.end)) cfg.end = c.end;
      if (toMin(cfg.end) <= toMin(cfg.start)) {
        cfg.start = '09:00';
        cfg.end = '18:00';
      }
    }
    if (raw && typeof raw === 'object') {
      if (typeof raw.bubbleStartDay === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.bubbleStartDay)) {
        out.bubbleStartDay = raw.bubbleStartDay;
      }
      if (typeof raw.bubbleEndDay === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.bubbleEndDay)) {
        out.bubbleEndDay = raw.bubbleEndDay;
      }
    }
    return out;
  }

  function isWorkday(cfg, date) {
    return cfg.workdays.indexOf(weekdayOf(date)) >= 0;
  }

  function workdaysInMonth(cfg, date) {
    var y = date.getFullYear();
    var m = date.getMonth();
    var days = new Date(y, m + 1, 0).getDate();
    var n = 0;
    for (var d = 1; d <= days; d++) {
      if (isWorkday(cfg, new Date(y, m, d))) n++;
    }
    return n;
  }

  function dailyPayOf(cfg, date) {
    if (cfg.mode === 'daily') return cfg.daily;
    var n = workdaysInMonth(cfg, date);
    return n > 0 ? cfg.monthly / n : 0;
  }

  // 某一天的上下班边界与状态（不含“现在”）
  function boundsOf(cfg, date) {
    var day0 = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    var startMs = day0.getTime() + toMin(cfg.start) * 60000;
    var endMs = day0.getTime() + toMin(cfg.end) * 60000;
    var durMs = Math.max(0, endMs - startMs);
    return {
      date: date,
      day0: day0,
      startMs: startMs,
      endMs: endMs,
      durMs: durMs,
      workday: isWorkday(cfg, date),
      dailyPay: dailyPayOf(cfg, date),
      start: cfg.start,
      end: cfg.end
    };
  }

  function snapAt(cfg, date) {
    var b = boundsOf(cfg, date);
    var now = date.getTime();
    var snap = {
      date: date,
      day0: b.day0,
      nowMs: now,
      workday: b.workday,
      dailyPay: b.dailyPay,
      startMs: b.startMs,
      endMs: b.endMs,
      durMs: b.durMs,
      start: b.start,
      end: b.end,
      state: 'rest',
      earned: 0,
      progress: 0
    };
    if (!b.workday) return snap;
    if (b.durMs <= 0) {
      snap.state = 'afterWork';
      snap.earned = b.dailyPay;
      snap.progress = 1;
      return snap;
    }
    if (now < b.startMs) {
      snap.state = 'beforeWork';
      return snap;
    }
    if (now >= b.endMs) {
      snap.state = 'afterWork';
      snap.earned = b.dailyPay;
      snap.progress = 1;
      return snap;
    }
    snap.state = 'working';
    snap.progress = clamp01((now - b.startMs) / b.durMs);
    snap.earned = Math.min(b.dailyPay, b.dailyPay * snap.progress);
    return snap;
  }

  function monthStats(cfg, date, snap) {
    var y = date.getFullYear();
    var m = date.getMonth();
    var n = workdaysInMonth(cfg, date);
    var done = 0;
    for (var d = 1; d < date.getDate(); d++) {
      if (isWorkday(cfg, new Date(y, m, d))) done++;
    }
    var dp = snap.dailyPay;
    return {
      workdays: n,
      doneDays: done,
      total: dp * n,
      earned: dp * done + (snap.workday ? snap.earned : 0)
    };
  }

  function nextWorkdayName(cfg, fromDate) {
    for (var i = 1; i <= 31; i++) {
      var d = new Date(fromDate.getFullYear(), fromDate.getMonth(), fromDate.getDate() + i);
      if (isWorkday(cfg, d)) {
        var wk = state.lang === 'en' ? WEEK_EN[weekdayOf(d)] : WEEK_ZH[weekdayOf(d)];
        return wk + ' ' + (d.getMonth() + 1) + '/' + d.getDate();
      }
    }
    return '—';
  }

  function nowDate() {
    if (state.demo) return new Date(state.demoBase + (Date.now() - state.demoT0));
    return new Date();
  }

  /* ------------------------------------------------------------------ 宿主存储与桥接 */

  function saveStore() {
    if (!state.host || !state.data) return;
    var ks = window.KuroSkill;
    var st = ks && ks.storage;
    if (!st || typeof st.set !== 'function') return;
    try {
      var r = st.set(STORE_KEY, state.data);
      if (r && typeof r.then === 'function') r.catch(function () {});
    } catch (e) {}
  }

  function bubbleShow(opt) {
    if (!state.host) return;
    var ks = window.KuroSkill;
    var b = ks && ks.bubble;
    if (!b || typeof b.show !== 'function') return;
    try {
      var r = b.show(opt);
      if (r && typeof r.catch === 'function') r.catch(function () {});
    } catch (e) {}
  }

  function liveDockReady() {
    if (!state.host) return false;
    var ks = window.KuroSkill;
    var dock = ks && ks.dock;
    return !!(dock && typeof dock.set === 'function' && dock.supportsLiveRate && !state.liveBroken);
  }

  /* ------------------------------------------------------------------ 猫旁铭牌（Dock） */

  function accentFor(st) {
    if (st === 'working') return 'lime';
    if (st === 'beforeWork') return 'sky';
    if (st === 'afterWork') return 'amber';
    return 'violet';
  }

  function startBubble(total4) {
    return { icon: '💼', title: t('bubbleStartTitle'), sub: t('bubbleStartSub', { total: total4 }), accent: 'lime', ttlMs: 8000 };
  }

  function endBubble(total4) {
    return { icon: '🎉', title: t('bubbleEndTitle', { total: total4 }), sub: t('bubbleEndSub'), accent: 'amber', ttlMs: 12000 };
  }

  // 旧宿主（无 liveRate）：把当前毫秒级金额整理成静态载荷
  function buildStaticDock(snap) {
    var total4 = money(snap.dailyPay);
    if (snap.state === 'rest') {
      return { value: t('dockRest'), unit: '', accent: 'violet', progress: 0, tooltip: t('dockTipRest') };
    }
    var val = money(snap.earned);
    var unit = snap.state === 'working' ? t('dockWorking') : snap.state === 'beforeWork' ? t('dockBefore') : t('dockAfter');
    var tip;
    if (snap.state === 'working') {
      tip = t('dockTipWorking', { earned: val, total: total4, cd: fmtHMS(snap.endMs - snap.nowMs) });
    } else if (snap.state === 'beforeWork') {
      tip = t('dockTipBefore', { start: snap.start, total: total4 });
    } else {
      tip = t('dockTipAfter', { total: total4 });
    }
    return { value: val, unit: unit, accent: accentFor(snap.state), progress: clamp01(snap.progress), tooltip: tip };
  }

  function workStage(b, startedAt) {
    var dp = b.dailyPay;
    var dur = b.durMs;
    var total4 = money(dp);
    var elapsed = Math.max(0, Math.min(dur, startedAt - b.startMs));
    var prog = dur > 0 ? elapsed / dur : 0;
    var base = dp * prog;
    var rate = dur > 0 ? dp / (dur / 1000) : 0;
    return {
      value: money(base),
      unit: t('dockWorking'),
      accent: 'lime',
      progress: prog,
      tooltip: t('dockTipLiveWorking', { end: b.end, total: total4 }),
      liveRate: {
        baseValue: base,
        ratePerSec: rate,
        startedAt: startedAt,
        endAt: b.endMs,
        prefix: CURRENCY,
        decimals: DECIMALS,
        minValue: 0,
        maxValue: dp,
        progressBase: prog,
        progressRatePerSec: dur > 0 ? 1000 / dur : 0
      },
      onFinishBubble: endBubble(total4)
    };
  }

  function afterWorkStage(b, startedAt) {
    var dp = b.dailyPay;
    var total4 = money(dp);
    var nextMid = new Date(b.day0.getFullYear(), b.day0.getMonth(), b.day0.getDate() + 1).getTime();
    return {
      value: total4,
      unit: t('dockAfter'),
      accent: 'amber',
      progress: 1,
      tooltip: t('dockTipAfter', { total: total4 }),
      liveRate: {
        baseValue: dp,
        ratePerSec: 0,
        startedAt: startedAt,
        endAt: nextMid,
        prefix: CURRENCY,
        decimals: DECIMALS,
        minValue: dp,
        maxValue: dp,
        progressBase: 1,
        progressRatePerSec: 0
      }
    };
  }

  // 新宿主（dock.supportsLiveRate）：把“今天剩余阶段 + 明天整天”串成阶段链，关窗后由宿主按秒托管
  function buildLivePayload(snap) {
    if (snap.state === 'rest') return buildStaticDock(snap);
    var cfg = state.cfg;
    var nowMs = snap.nowMs;
    var cur = CURRENCY;
    var dp = snap.dailyPay;
    var total4 = money(dp);
    var y = snap.date.getFullYear();
    var m = snap.date.getMonth();
    var d = snap.date.getDate();
    var nextMid = new Date(y, m, d + 1).getTime();
    var stages = [];

    if (snap.state === 'afterWork') {
      stages.push(afterWorkStage(snap, nowMs));
    } else if (snap.state === 'beforeWork') {
      stages.push({
        value: money(0),
        unit: t('dockBefore'),
        accent: 'sky',
        progress: 0,
        tooltip: t('dockTipBefore', { start: cfg.start, total: total4 }),
        liveRate: {
          baseValue: 0,
          ratePerSec: 0,
          startedAt: nowMs,
          endAt: snap.startMs,
          prefix: cur,
          decimals: DECIMALS,
          minValue: 0,
          maxValue: dp,
          progressBase: 0,
          progressRatePerSec: 0
        },
        onFinishBubble: startBubble(total4)
      });
      stages.push(workStage(snap, snap.startMs));
      stages.push(afterWorkStage(snap, snap.endMs));
    } else {
      stages.push(workStage(snap, nowMs));
      stages.push(afterWorkStage(snap, snap.endMs));
    }

    // 明天（若也是工作日）：待上班 → 上班中 → 已下班，全部交给宿主按时间轴接管
    var tmDate = new Date(y, m, d + 1);
    var tm = boundsOf(cfg, tmDate);
    var tmMid = new Date(y, m, d + 2).getTime();
    if (tm.workday && tm.durMs > 0) {
      var tmTotal4 = money(tm.dailyPay);
      stages.push({
        value: money(0),
        unit: t('dockBefore'),
        accent: 'sky',
        progress: 0,
        tooltip: t('dockTipBefore', { start: cfg.start, total: tmTotal4 }),
        liveRate: {
          baseValue: 0,
          ratePerSec: 0,
          startedAt: nextMid,
          endAt: tm.startMs,
          prefix: cur,
          decimals: DECIMALS,
          minValue: 0,
          maxValue: tm.dailyPay,
          progressBase: 0,
          progressRatePerSec: 0
        },
        onFinishBubble: startBubble(tmTotal4)
      });
      var tmWork = workStage(tm, tm.startMs);
      tmWork.tooltip = t('dockTipWorkAhead', { total: tmTotal4 });
      stages.push(tmWork);
      var tmAfter = afterWorkStage(tm, tm.endMs);
      tmAfter.liveRate.endAt = tmMid;
      stages.push(tmAfter);
    }

    // 链尾静态兜底：宿主切到最后一个阶段后保持不动，等下一次校准或打开窗口
    stages.push({
      value: tm.workday ? money(0) : t('dockRest'),
      unit: tm.workday ? t('dockBefore') : '',
      accent: tm.workday ? 'sky' : 'violet',
      progress: 0,
      tooltip: t('dockTipHold'),
      onFinish: 'keep'
    });

    for (var i = stages.length - 2; i >= 0; i--) stages[i].onFinishNext = stages[i + 1];
    return stages[0];
  }

  function syncDock(snap, force) {
    if (!state.host) return;
    var ks = window.KuroSkill;
    var dock = ks && ks.dock;
    if (!dock || typeof dock.set !== 'function') return;
    var now = Date.now();
    if (dock.supportsLiveRate && !state.liveBroken) {
      var sig = snap.state + '|' + state.today + '|' + JSON.stringify(state.cfg);
      if (!force && sig === state.dockSig && now - state.dockAt < LIVE_RESYNC_MS) return;
      try {
        dock.set(buildLivePayload(snap));
        state.dockSig = sig;
        state.dockAt = now;
        return;
      } catch (e) {
        state.liveBroken = true;
      }
    }
    if (!force && now - state.fbAt < POLL_MS) return;
    state.fbAt = now;
    try {
      dock.set(buildStaticDock(snap));
    } catch (e2) {}
  }

  /* ------------------------------------------------------------------ 机械滚轮 */

  function intDigitsFor(dp) {
    var n = String(Math.max(0, Math.floor(dp || 0))).length;
    if (n < 1) n = 1;
    if (n > 6) n = 6;
    return n;
  }

  function makeWheel(k, isInt) {
    var w = document.createElement('span');
    w.className = 'wheel ' + (isInt ? 'int' : 'dec');
    w.setAttribute('data-k', String(k));
    var reel = document.createElement('span');
    reel.className = 'reel';
    for (var d = 0; d <= 10; d++) {
      var c = document.createElement('span');
      c.className = 'dcell';
      c.textContent = String(d % 10);
      reel.appendChild(c);
    }
    w.appendChild(reel);
    // pos：当前轮面位置（0..10 循环）；digit：当前朝向的目标数字；active：是否正在补间滚动
    state.wheels.push({ el: w, reel: reel, k: k, isInt: isInt, off: false, pos: 0, digit: null, active: false, from: 0, to: 0, t0: 0, dur: ROLL_MS });
    return w;
  }

  function buildOdometer() {
    var odo = $('odo');
    if (!odo) return;
    odo.innerHTML = '';
    state.wheels = [];
    state.intDigits = intDigitsFor(dailyPayOf(state.cfg, nowDate()));
    var cur = document.createElement('span');
    cur.className = 'cur';
    cur.textContent = CURRENCY;
    odo.appendChild(cur);
    for (var k = state.intDigits - 1; k >= 0; k--) odo.appendChild(makeWheel(k, true));
    var dot = document.createElement('span');
    dot.className = 'dot';
    dot.textContent = '.';
    odo.appendChild(dot);
    for (var j = 1; j <= DECIMALS; j++) odo.appendChild(makeWheel(-j, false));
    layoutOdometer();
  }

  function layoutOdometer() {
    var wrap = $('odo-wrap');
    var odo = $('odo');
    if (!wrap || !odo) return;
    var avail = wrap.clientWidth - 10;
    if (avail < 80) return;
    // 每个轮子的宽度（以 cell 为单位）：整数轮 0.62、小数轮 0.62、货币符号 0.58、小数点 0.30
    var units = state.intDigits * 0.62 + DECIMALS * 0.62 + 0.58 + 0.30;
    var cell = Math.floor(avail / units);
    if (cell > 70) cell = 70;
    if (cell < 28) cell = 28;
    odo.style.setProperty('--cell', cell + 'px');
    var probe = odo.querySelector('.dcell');
    var measured = probe ? probe.getBoundingClientRect().height : 0;
    state.cell = measured > 0 ? measured : cell;
  }

  // 把轮面位置从当前位置沿“正向”推进到目标数字，返回 >= 当前值的最近落点
  function wheelTargetPos(from, digit) {
    var d = digit;
    while (d < from - 1e-6) d += 10;
    if (d - from > 9.5) d -= 10;
    return d;
  }

  function advanceWheel(w, now) {
    if (!w.active) return w.pos;
    var p = (now - w.t0) / w.dur;
    if (p <= 0) return w.pos;
    if (p >= 1) {
      w.pos = w.to;
      w.active = false;
      return w.pos;
    }
    var e = 1 - Math.pow(1 - p, 3);
    w.pos = w.from + (w.to - w.from) * e;
    return w.pos;
  }

  // 读清晰的步进滚轮：
  // - 轮面在“静止”时总是对齐到完整数字，绝不半截裁切；
  // - 数字变化时从当前轮面位置向下滚一格（很慢的数位偶尔滚一下，很快的末位小数持续飞转）；
  // - 高速变化时不断从当前动画位置续接下一格，所以末两位是连续的机械飞轮，而整数位始终清楚可读。
  function renderOdometer(earned) {
    var cell = state.cell || 60;
    var now = Date.now();
    var value = earned > 0 ? earned : 0;
    var intPart = Math.floor(value + 1e-9);
    var snapMode = !!state.reduceMotion;
    for (var i = 0; i < state.wheels.length; i++) {
      var w = state.wheels[i];
      if (w.isInt) {
        var show = w.k === 0 || intPart >= Math.pow(10, w.k);
        if (!show) {
          if (!w.off) {
            w.el.classList.add('off');
            w.off = true;
          }
          w.pos = 0;
          w.digit = null;
          w.active = false;
          continue;
        }
        if (w.off) {
          w.el.classList.remove('off');
          w.off = false;
        }
      }
      var v = value / Math.pow(10, w.k);
      var whole = Math.floor(v + 1e-12);
      var digit = ((whole % 10) + 10) % 10;
      if (w.digit === null) {
        // 首次绘制 / 高位重新出现：直接对齐，不做补间
        w.digit = digit;
        w.pos = digit;
        w.active = false;
        w.from = digit;
        w.to = digit;
        w.t0 = now;
      } else if (digit !== w.digit) {
        var from = advanceWheel(w, now);
        var to = wheelTargetPos(from, digit);
        w.from = from;
        w.to = to;
        w.t0 = now;
        w.dur = snapMode ? 1 : ROLL_MS;
        w.active = true;
        if (snapMode) {
          w.pos = to;
          w.active = false;
        }
        w.digit = digit;
      }
      var pos = advanceWheel(w, now);
      var off = pos - Math.floor(pos / 10) * 10;
      w.reel.style.transform = 'translate3d(0,' + (-(off * cell)).toFixed(2) + 'px,0)';
    }
  }

  /* ------------------------------------------------------------------ 文本与状态渲染 */

  function pickQuip(snap) {
    var dict = TEXTS[state.lang] || TEXTS.zh;
    var group;
    var arr;
    var idx = 0;
    if (snap.state === 'beforeWork') {
      group = 'before';
      arr = dict.quipBefore;
      idx = Math.floor(Date.now() / QUILL_MS) % arr.length;
    } else if (snap.state === 'working') {
      group = 'working';
      arr = dict.quipWorking;
      var p = snap.progress;
      idx = p < 0.12 ? 0 : p < 0.42 ? 1 : p < 0.72 ? 2 : p < 0.92 ? 3 : 4;
    } else if (snap.state === 'afterWork') {
      group = 'after';
      arr = dict.quipAfter;
      idx = Math.floor(Date.now() / QUILL_MS) % arr.length;
    } else {
      group = 'rest';
      arr = dict.quipRest;
      idx = Math.floor(Date.now() / QUILL_MS) % arr.length;
    }
    var key = group + ':' + idx;
    if (key !== state.quipKey) {
      state.quipKey = key;
      var el = $('cat-say');
      if (el) el.textContent = arr[idx].replace(/\{cat\}/g, state.catName || (state.lang === 'en' ? 'the cat' : '猫'));
    }
  }

  function paintText(snap, nd) {
    var cfg = state.cfg;
    var dp = snap.dailyPay;
    var total4 = money(dp);
    var st = snap.state;

    var pill = $('state-pill');
    if (pill) {
      pill.textContent = t('state_' + st);
      pill.setAttribute('data-state', st);
    }
    var card = $('pay-card');
    if (card) card.setAttribute('data-state', st);

    var todayLbl = $('today-label');
    if (todayLbl) todayLbl.textContent = dateLabel(snap.date, snap.workday);

    var headRight = $('pay-head-right');
    if (headRight) {
      headRight.textContent = st === 'working' ? t('headWorking') : st === 'beforeWork' ? t('headBefore') : st === 'afterWork' ? t('headAfter') : t('headRest');
    }

    var ps = $('prog-start-lbl');
    if (ps) ps.textContent = t('progStart', { t: cfg.start });
    var pe = $('prog-end-lbl');
    if (pe) pe.textContent = t('progEnd', { t: cfg.end });

    var fill = $('prog-fill');
    if (fill) fill.style.width = (st === 'rest' ? 0 : clamp01(snap.progress) * 100).toFixed(2) + '%';

    var pm = $('prog-mid');
    if (pm) {
      if (st === 'working') pm.textContent = t('progMidWorking', { cd: fmtHMS(snap.nowMs - snap.startMs) });
      else if (st === 'afterWork') pm.textContent = t('progMidAfter', { dur: fmtDur(snap.durMs) });
      else if (st === 'beforeWork') pm.textContent = t('progMidBefore');
      else pm.textContent = t('progMidRest');
    }

    var status = '';
    if (st === 'beforeWork') status = t('statusBefore', { cd: fmtHMS(snap.startMs - snap.nowMs) });
    else if (st === 'working') status = t('statusWorking', { cd: fmtHMS(snap.endMs - snap.nowMs), left: money(Math.max(0, dp - snap.earned)) });
    else if (st === 'afterWork') status = t('statusAfter', { next: nextWorkdayName(cfg, snap.date) });
    else status = t('statusRest', { next: nextWorkdayName(cfg, snap.date) });
    var sl = $('status-line');
    if (sl) {
      sl.textContent = status;
      sl.setAttribute('title', status);
    }

    var mt = $('m-target');
    if (mt) mt.textContent = total4;
    var mh = $('m-hourly');
    if (mh) mh.textContent = money(snap.durMs > 0 ? dp / (snap.durMs / 3600000) : 0);

    var nMonth = workdaysInMonth(cfg, snap.date);
    var formula;
    if (cfg.mode === 'daily') formula = t('formulaDaily', { daily: total4 });
    else if (nMonth > 0) formula = t('formulaMonthly', { pay: fmtMoney2(cfg.monthly), n: nMonth, daily: total4 });
    else formula = t('formulaMonthlyZero');
    var ft = $('formula-text');
    if (ft) ft.textContent = formula;

    var ms = monthStats(cfg, snap.date, snap);
    var me = $('m-month-earned');
    if (me) me.textContent = money(ms.earned);
    var mtot = $('m-month-total');
    if (mtot) mtot.textContent = t('monthOutOf', { total: fmtMoney2(ms.total) });

    var sr = $('odo-sr');
    if (sr) sr.textContent = t('earnedSr', { val: money(st === 'rest' ? 0 : snap.earned), total: total4 });

    pickQuip(snap);

    var fc = $('foot-clock');
    if (fc) fc.textContent = clockLabel(nd);

    var fn = document.querySelector('.foot-note');
    if (fn) fn.textContent = state.host && !state.demo && !liveDockReady() ? t('footNoteMin') : t('footNote');
  }

  /* ------------------------------------------------------------------ 状态切换：起止气泡（旧宿主兜底） */

  function onStateChange(snap) {
    var prev = state.lastState;
    state.lastState = snap.state;
    if (!prev || !state.host || state.demo) return;
    if (liveDockReady()) return; // 新宿主由 onFinishBubble 负责
    var dayKey = state.today;
    if (snap.state === 'working' && prev === 'beforeWork' && state.data.bubbleStartDay !== dayKey) {
      state.data.bubbleStartDay = dayKey;
      saveStore();
      bubbleShow({ icon: '💼', title: t('bubbleStartTitle'), sub: t('bubbleStartSub', { total: money(snap.dailyPay) }), accent: 'lime', ttlMs: 8000 });
    } else if (snap.state === 'afterWork' && prev === 'working' && state.data.bubbleEndDay !== dayKey) {
      state.data.bubbleEndDay = dayKey;
      saveStore();
      bubbleShow({ icon: '🎉', title: t('bubbleEndTitle', { total: money(snap.dailyPay) }), sub: t('bubbleEndSub'), accent: 'amber', ttlMs: 10000 });
    }
  }

  /* ------------------------------------------------------------------ 主循环 */

  function tick(force) {
    if (!state.cfg || !state.data) return;
    var nd = nowDate();
    var snap = snapAt(state.cfg, nd);
    var key = dateKey(nd);
    if (key !== state.today) {
      state.today = key;
      buildOdometer();
      state.lastTextState = '';
      state.lastState = snap.state;
      state.quipKey = '';
      force = true;
    }
    if (snap.state !== state.lastState) onStateChange(snap);
    renderOdometer(snap.state === 'rest' ? 0 : snap.earned);
    var now = Date.now();
    if (force || state.lastTextState !== snap.state || now - state.textAt >= TEXT_MS) {
      state.textAt = now;
      state.lastTextState = snap.state;
      paintText(snap, nd);
    }
    syncDock(snap, !!force);
  }

  function startLoops() {
    if (state.started) return;
    state.started = true;
    (function rafLoop() {
      tick(false);
      window.requestAnimationFrame(rafLoop);
    })();
    // 窗口隐藏 / 最小化时 rAF 会停或变慢，用定时器保持铭牌与状态更新
    window.setInterval(function () {
      tick(false);
    }, POLL_MS);
  }

  /* ------------------------------------------------------------------ 抓拍猫咪 */

  function setCatImage(url) {
    var img = $('cat-img');
    var fb = $('cat-fallback');
    if (!img) return;
    img.onload = function () {
      img.hidden = false;
      if (fb) fb.hidden = true;
    };
    img.onerror = function () {
      img.hidden = true;
      if (fb) fb.hidden = false;
    };
    img.src = url;
  }

  function alphaRows(px, W, H) {
    var rows = new Array(H);
    for (var y = 0; y < H; y++) {
      var n = 0;
      var base = y * W * 4;
      for (var x = 0; x < W; x += 2) {
        if (px[base + x * 4 + 3] > 24) n++;
      }
      rows[y] = n * 2;
    }
    return rows;
  }

  // 宿主抓拍返回整块场景（猫 + 键盘）。按 alpha 行宽识别底部键盘横带并裁掉；识别不到就原样保留。
  function cropCatShot(dataUrl) {
    return new Promise(function (resolve) {
      if (!dataUrl || String(dataUrl).indexOf('data:image') !== 0) {
        resolve(dataUrl);
        return;
      }
      var img = new Image();
      img.onload = function () {
        try {
          var W = img.naturalWidth;
          var H = img.naturalHeight;
          if (!W || !H || H < 80) {
            resolve(dataUrl);
            return;
          }
          var cv = document.createElement('canvas');
          cv.width = W;
          cv.height = H;
          var ctx = cv.getContext('2d');
          if (!ctx) {
            resolve(dataUrl);
            return;
          }
          ctx.drawImage(img, 0, 0);
          var rows = alphaRows(ctx.getImageData(0, 0, W, H).data, W, H);
          var bottom = H - 1;
          while (bottom > 0 && rows[bottom] < W * 0.02) bottom--;
          var cut = bottom + 1;
          var limit = Math.floor(H * 0.62);
          var firstWide = -1;
          var lastWide = -1;
          var wideRows = 0;
          for (var y = bottom; y >= limit; y--) {
            if (rows[y] >= W * 0.72) {
              if (firstWide < 0) firstWide = y;
              lastWide = y;
              wideRows++;
            }
          }
          var need = Math.max(10, Math.round(H * 0.05));
          var contiguous = firstWide > 0 && lastWide > 0 && firstWide - lastWide <= wideRows * 1.8;
          if (wideRows >= need && contiguous && lastWide > H * 0.35) {
            cut = lastWide + 1 - Math.round(H * 0.02);
          }
          if (cut >= H - 2 || cut < H * 0.3) {
            resolve(dataUrl);
            return;
          }
          var out = document.createElement('canvas');
          out.width = W;
          out.height = cut;
          var octx = out.getContext('2d');
          if (!octx) {
            resolve(dataUrl);
            return;
          }
          octx.drawImage(img, 0, 0, W, cut, 0, 0, W, cut);
          resolve(out.toDataURL('image/png'));
        } catch (e) {
          resolve(dataUrl);
        }
      };
      img.onerror = function () {
        resolve(dataUrl);
      };
      img.src = dataUrl;
    });
  }

  function captureCat() {
    if (!state.host) return;
    var ks = window.KuroSkill;
    var pet = ks && ks.pet;
    if (!pet || typeof pet.captureSnapshot !== 'function') return;
    var seq = ++state.catSeq;
    var p;
    try {
      p = pet.captureSnapshot({ pose: 'current', width: 480, height: 360 });
    } catch (e) {
      return;
    }
    if (!p || typeof p.then !== 'function') return;
    p.then(function (res) {
      if (seq !== state.catSeq || !res || !res.dataUrl) return;
      return cropCatShot(res.dataUrl).then(function (url) {
        if (seq !== state.catSeq) return;
        setCatImage(url || res.dataUrl);
      });
    }).catch(function () {});
  }

  /* ------------------------------------------------------------------ 设置抽屉 */

  function setSeg(mode) {
    state.sheetMode = mode === 'daily' ? 'daily' : 'monthly';
    var btns = document.querySelectorAll('#seg-mode .seg-btn');
    for (var i = 0; i < btns.length; i++) {
      btns[i].setAttribute('aria-pressed', btns[i].getAttribute('data-mode') === state.sheetMode ? 'true' : 'false');
    }
    var lbl = $('lbl-amount');
    if (lbl) lbl.textContent = t(state.sheetMode === 'monthly' ? 'lblAmountMonthly' : 'lblAmountDaily');
    var inp = $('inp-amount');
    if (inp) inp.placeholder = state.sheetMode === 'monthly' ? '12000' : '400';
  }

  function setWdButtons(list) {
    var btns = document.querySelectorAll('#wd-row .wd');
    for (var i = 0; i < btns.length; i++) {
      var n = Number(btns[i].getAttribute('data-wd'));
      btns[i].setAttribute('aria-pressed', list.indexOf(n) >= 0 ? 'true' : 'false');
    }
  }

  function getWdFromButtons() {
    var out = [];
    var btns = document.querySelectorAll('#wd-row .wd');
    for (var i = 0; i < btns.length; i++) {
      if (btns[i].getAttribute('aria-pressed') === 'true') out.push(Number(btns[i].getAttribute('data-wd')));
    }
    return out.sort(function (a, b) { return a - b; });
  }

  function readForm() {
    var inp = $('inp-amount');
    var txt = inp ? String(inp.value).trim() : '';
    var num = txt === '' ? NaN : Number(txt);
    return {
      mode: state.sheetMode,
      amountText: txt,
      amountNum: num,
      workdays: getWdFromButtons(),
      start: $('inp-start') ? $('inp-start').value : '',
      end: $('inp-end') ? $('inp-end').value : ''
    };
  }

  function evaluateForm(raw) {
    var err = '';
    if (raw.amountText === '' || !isFinite(raw.amountNum) || raw.amountNum < 0) err = 'warnAmount';
    else if (!raw.workdays.length) err = 'warnWorkdays';
    else if (!isHHMM(raw.start) || !isHHMM(raw.end) || toMin(raw.end) <= toMin(raw.start)) err = 'warnTime';
    var cfg = {
      mode: raw.mode === 'daily' ? 'daily' : 'monthly',
      monthly: state.cfg.monthly,
      daily: state.cfg.daily,
      workdays: raw.workdays.slice().sort(function (a, b) { return a - b; }),
      start: isHHMM(raw.start) ? raw.start : state.cfg.start,
      end: isHHMM(raw.end) ? raw.end : state.cfg.end
    };
    if (cfg.workdays.length === 0) cfg.workdays = state.cfg.workdays.slice();
    if (raw.amountText !== '' && isFinite(raw.amountNum) && raw.amountNum >= 0) {
      if (cfg.mode === 'monthly') cfg.monthly = clampMoney(raw.amountNum, 0, 1e9);
      else cfg.daily = clampMoney(raw.amountNum, 0, 1e7);
    }
    return { ok: !err, err: err, cfg: cfg };
  }

  function updatePreview() {
    var raw = readForm();
    var ev = evaluateForm(raw);
    var cfg = ev.cfg;
    var refDate = nowDate();
    var n = workdaysInMonth(cfg, refDate);
    var dp = dailyPayOf(cfg, refDate);
    var warn = '';
    if (ev.err) warn = t(ev.err);
    else if (cfg.mode === 'monthly' && n === 0) warn = t('previewWarnZero');

    var box = $('set-preview');
    if (box) box.classList.toggle('bad', !!ev.err);
    var main = $('preview-main');
    if (main) {
      main.textContent = ev.err === 'warnAmount' || ev.err === 'warnWorkdays' ? t('previewDailyNone') : t('previewDaily', { daily: money(dp) });
    }
    var s = isHHMM(raw.start) ? raw.start : cfg.start;
    var e = isHHMM(raw.end) ? raw.end : cfg.end;
    var span = toMin(e) > toMin(s) ? toMin(e) - toMin(s) : 0;
    var sub = $('preview-sub');
    if (sub) {
      var parts = [t('previewHours', { s: s, e: e, h: fmtHours(span) })];
      if (raw.workdays.length) parts.push(n > 0 ? t('previewMonthDays', { n: n }) : t('previewMonthDaysZero'));
      sub.textContent = parts.join(' · ');
    }
    var wn = $('preview-warn');
    if (wn) {
      wn.hidden = !warn;
      wn.textContent = warn;
    }
    var hint = $('wd-hint');
    if (hint) hint.textContent = raw.workdays.length ? t('wdHint', { n: raw.workdays.length }) : t('wdHintZero');
  }

  function openSheet() {
    if (state.sheetTimer) {
      clearTimeout(state.sheetTimer);
      state.sheetTimer = 0;
    }
    state.sheetMode = state.cfg.mode;
    state.draftMonthly = state.cfg.monthly;
    state.draftDaily = state.cfg.daily;
    var inp = $('inp-amount');
    if (inp) inp.value = String(state.sheetMode === 'monthly' ? state.cfg.monthly : state.cfg.daily);
    setSeg(state.sheetMode);
    setWdButtons(state.cfg.workdays);
    if ($('inp-start')) $('inp-start').value = state.cfg.start;
    if ($('inp-end')) $('inp-end').value = state.cfg.end;
    updatePreview();
    var mask = $('sheet-mask');
    if (!mask) return;
    mask.hidden = false;
    state.sheetOpen = true;
    window.requestAnimationFrame(function () {
      mask.classList.add('show');
    });
    setTimeout(function () {
      try {
        $('sheet').focus({ preventScroll: true });
      } catch (e) {}
    }, 60);
  }

  function closeSheet() {
    var mask = $('sheet-mask');
    if (!mask || !state.sheetOpen) return;
    state.sheetOpen = false;
    mask.classList.remove('show');
    state.sheetTimer = window.setTimeout(function () {
      mask.hidden = true;
      state.sheetTimer = 0;
    }, 190);
  }

  function toast(msg) {
    var el = $('toast');
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    window.requestAnimationFrame(function () {
      el.classList.add('show');
    });
    if (state.toastTimer) clearTimeout(state.toastTimer);
    state.toastTimer = window.setTimeout(function () {
      el.classList.remove('show');
      state.toastTimer = window.setTimeout(function () {
        el.hidden = true;
        state.toastTimer = 0;
      }, 200);
    }, 2200);
  }

  function reanchorDemo() {
    var d = parseDateKey(state.today) || new Date();
    var guard = 0;
    while (!isWorkday(state.cfg, d) && guard++ < 14) {
      d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1);
    }
    var b = boundsOf(state.cfg, d);
    state.demoBase = b.startMs + Math.round(b.durMs * 0.618);
    state.demoT0 = Date.now();
    state.today = dateKey(nowDate());
  }

  function saveSheet() {
    var raw = readForm();
    var ev = evaluateForm(raw);
    if (!ev.ok) {
      updatePreview();
      var box = $('set-preview');
      if (box) {
        box.classList.remove('bad');
        void box.offsetWidth;
        box.classList.add('bad');
      }
      return;
    }
    state.cfg = ev.cfg;
    state.data.cfg = state.cfg;
    saveStore();
    state.lastState = '';
    state.lastTextState = '';
    state.quipKey = '';
    if (state.demo) reanchorDemo();
    buildOdometer();
    tick(true);
    closeSheet();
    toast(t('toastSaved'));
  }

  /* ------------------------------------------------------------------ 语言 */

  function applyLang(init) {
    var loc = '';
    if (init && typeof init.locale === 'string') loc = init.locale.toLowerCase();
    state.lang = loc && loc.indexOf('zh') !== 0 ? 'en' : 'zh';
    var dict = TEXTS[state.lang];
    document.documentElement.lang = state.lang === 'zh' ? 'zh-CN' : 'en';

    var nodes = document.querySelectorAll('[data-i18n]');
    for (var i = 0; i < nodes.length; i++) {
      var k = nodes[i].getAttribute('data-i18n');
      var val = dict[k];
      if (typeof val === 'string') nodes[i].textContent = val;
    }
    var arias = document.querySelectorAll('[data-i18n-aria]');
    for (var j = 0; j < arias.length; j++) {
      var ak = arias[j].getAttribute('data-i18n-aria');
      var av = dict[ak];
      if (typeof av === 'string') arias[j].setAttribute('aria-label', av);
    }
    var wds = document.querySelectorAll('#wd-row .wd');
    for (var w = 0; w < wds.length; w++) {
      var n = Number(wds[w].getAttribute('data-wd'));
      wds[w].textContent = dict.wdShort[n];
      wds[w].setAttribute('aria-label', dict.wdLong[n]);
    }
    var segs = document.querySelectorAll('#seg-mode .seg-btn');
    for (var s = 0; s < segs.length; s++) {
      var mk = segs[s].getAttribute('data-mode') === 'daily' ? 'modeDaily' : 'modeMonthly';
      segs[s].textContent = dict[mk];
    }
    var catSay = $('cat-say');
    if (catSay && state.lang === 'en' && !state.cfg) catSay.textContent = '…';
    if (state.cfg) {
      setSeg(state.sheetMode);
      if (state.sheetOpen) updatePreview();
    }
    state.lastTextState = '';
    state.quipKey = '';
  }

  /* ------------------------------------------------------------------ 事件 */

  function bindEvents() {
    var gear = $('btn-gear');
    if (gear) gear.addEventListener('click', openSheet);
    var x = $('btn-close');
    if (x) x.addEventListener('click', closeSheet);
    var cancel = $('btn-cancel');
    if (cancel) cancel.addEventListener('click', closeSheet);
    var mask = $('sheet-mask');
    if (mask) {
      mask.addEventListener('click', function (ev) {
        if (ev.target === mask) closeSheet();
      });
    }
    var save = $('btn-save');
    if (save) save.addEventListener('click', saveSheet);

    var segs = document.querySelectorAll('#seg-mode .seg-btn');
    for (var i = 0; i < segs.length; i++) {
      segs[i].addEventListener('click', function () {
        var next = this.getAttribute('data-mode');
        if (next === state.sheetMode) return;
        var curMode = state.sheetMode;
        var inp = $('inp-amount');
        if (inp) {
          var raw = String(inp.value).trim();
          var num = raw === '' ? NaN : Number(raw);
          if (isFinite(num) && num >= 0) {
            if (curMode === 'monthly') state.draftMonthly = clampMoney(num, 0, 1e9);
            else state.draftDaily = clampMoney(num, 0, 1e7);
          }
          setSeg(next);
          // 切换后带出该方式上次填写的金额：草稿与已保存配置取较新的一份
          var draft = next === 'monthly' ? state.draftMonthly : state.draftDaily;
          inp.value = String(draft);
        } else {
          setSeg(next);
        }
        updatePreview();
      });
    }

    var amount = $('inp-amount');
    if (amount) {
      amount.addEventListener('input', updatePreview);
      amount.addEventListener('change', updatePreview);
      amount.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter') saveSheet();
      });
    }

    var wds = document.querySelectorAll('#wd-row .wd');
    for (var w = 0; w < wds.length; w++) {
      wds[w].addEventListener('click', function () {
        var on = this.getAttribute('aria-pressed') === 'true';
        this.setAttribute('aria-pressed', on ? 'false' : 'true');
        updatePreview();
      });
    }

    var chips = document.querySelectorAll('.preset-row .chip');
    for (var c = 0; c < chips.length; c++) {
      chips[c].addEventListener('click', function () {
        var n = Number(this.getAttribute('data-preset'));
        var list = [];
        for (var k = 1; k <= n; k++) list.push(k);
        setWdButtons(list);
        updatePreview();
      });
    }

    ['inp-start', 'inp-end'].forEach(function (id) {
      var el = $(id);
      if (!el) return;
      el.addEventListener('input', updatePreview);
      el.addEventListener('change', updatePreview);
    });

    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && state.sheetOpen) closeSheet();
    });

    window.addEventListener('resize', layoutOdometer);
    if (typeof window.ResizeObserver === 'function') {
      var wrap = $('odo-wrap');
      if (wrap) {
        try {
          var ro = new window.ResizeObserver(function () {
            layoutOdometer();
          });
          ro.observe(wrap);
        } catch (e) {}
      }
    }
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) tick(true);
    });
    window.addEventListener('focus', function () {
      tick(true);
    });
  }

  /* ------------------------------------------------------------------ 启动 */

  function startDemo() {
    state.demo = true;
    state.host = false;
    applyLang(null);
    state.data = normalizeData(null);
    state.cfg = state.data.cfg;
    state.today = dateKey(new Date());
    reanchorDemo();
    var pill = $('demo-pill');
    if (pill) pill.hidden = false;
    buildOdometer();
    tick(true);
    startLoops();
  }

  function afterReady() {
    state.today = dateKey(nowDate());
    state.lastState = '';
    state.lastTextState = '';
    state.quipKey = '';
    buildOdometer();
    tick(true);
    startLoops();
  }

  function boot() {
    bindEvents();
    try {
      state.reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    } catch (e) {
      state.reduceMotion = false;
    }
    if (!window.KuroSkill) {
      startDemo();
      return;
    }
    state.host = true;
    state.data = normalizeData(null);
    state.cfg = state.data.cfg;
    var initObj = null;
    var readyP;
    try {
      readyP = typeof window.KuroSkill.ready === 'function' ? window.KuroSkill.ready() : Promise.resolve({});
    } catch (e) {
      readyP = Promise.resolve({});
    }
    Promise.resolve(readyP)
      .then(function (init) {
        initObj = init;
        applyLang(init);
        if (init && init.petMeta && typeof init.petMeta.name === 'string' && init.petMeta.name.trim()) {
          state.catName = init.petMeta.name.trim().slice(0, 12);
        }
        var st = window.KuroSkill.storage;
        if (!st || typeof st.get !== 'function') return null;
        try {
          return Promise.resolve(st.get(STORE_KEY)).catch(function () {
            return null;
          });
        } catch (e) {
          return null;
        }
      })
      .then(function (saved) {
        state.data = normalizeData(saved);
        state.cfg = state.data.cfg;
        afterReady();
        captureCat();
        if (typeof window.KuroSkill.on === 'function') {
          try {
            window.KuroSkill.on('pet-changed', captureCat);
          } catch (e) {}
        }
      })
      .catch(function () {
        state.data = normalizeData(null);
        state.cfg = state.data.cfg;
        applyLang(initObj);
        afterReady();
      });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
