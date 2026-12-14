(function () {
  var card = document.getElementById('card');
  var strip = document.getElementById('strip');
  var slot = document.getElementById('paper-slot');
  var pinWrap = document.getElementById('pins');
  var spClock = document.getElementById('sp-clock');
  var spMeta = document.getElementById('sp-meta');
  var scrim = document.getElementById('scrim');
  var btnMain = document.getElementById('btn-main');
  var btnOpen = document.getElementById('btn-open');
  var receipt = document.getElementById('receipt');
  var footNote = document.getElementById('foot-note');
  var seatBtn = document.getElementById('seat-btn');
  var toolsEl = document.getElementById('tools');
  var toastEl = document.getElementById('toast');

  var SEATS = [
    { id: 'toilet', name: '马桶', el: 'p-toilet' },
    { id: 'litter', name: '猫砂盆', el: 'p-litter' },
    { id: 'squat', name: '蹲便', el: 'p-squat' }
  ];
  // —— 猫猫语录池：随机取，且不连着重复同一条 ——
  var CAT = {
    note: {
      zero: ['蹲了个寂寞。', '什么也没发生，你还坐那么久。', '空手而归，猫都替你尴尬。'],
      big: ['这么大的事，值得通报全组。', '分量惊人，建议你洗个手。', '这一趟，整层楼都听见了。'],
      homeLong: ['家里蹲这么久，水电费你付。', '家里的水也是钱，猫替你心疼。', '再蹲下去，水表要转飞了。'],
      short: ['进去又出来，你当巡场呢。', '闪电蹲，位置都没坐热。', '这么快，是去确认一下有没有纸？'],
      mid: ['这个时长，刚刚好。', '刚刚好，我也刚好打了个哈欠。', '节奏不错，就这么蹲。', '挺标准的，我没什么可说的。'],
      long: ['手机刷了两屏吧？', '腿还在吗，我帮你数着。', '你这是在跟马桶谈恋爱。'],
      huge: ['你是把马桶当工位了。', '再不走，我要去敲门了。', '建议直接搬张床进来。']
    },
    mile5: ['才五分钟，热身呢。', '五分钟，我尾巴还没摆完。', '刚坐下就想走？'],
    mile10: ['十分钟，开始有点意思了。', '该考虑起来了，我说真的。', '我盯着你呢，别装睡。'],
    mile20: ['二十分，你是在开会吗。', '腿快麻了吧，我看得出来。', '这么久，纸都凉了。'],
    mile30: ['半小时，你的腿已经不属于你。', '再蹲下去，我就要替你请假了。', '起来吧，我求你了。'],
    slot: ['喵 · 到点了。', '该去了，别装忙。', '时间到，我在这儿等你。', '走，现在就去。', '坑位已预留，请准时入场。', '膀胱来电：快。', '摸鱼时间到，名正言顺那种。', '我先把坑给你焐热了。', '此刻蹲坑，胜过一切开会。', '机会难得，走廊没人。'],
    slotSub: ['去蹲一趟，今天第 N 次', '我陪你，快点的', '别拖，拖了就不想去了', '蹲完回来还能接着干', '带手机可以，别带工作', '就当去贵宾休息室', '蹲完这趟，下午全是你的', '速去速回，我看着表呢', '这一趟算我请的', '纸巾我帮你数好了'],
    // 追加提醒（隔 5 分钟一轮，N=过了几分钟）：前几轮按顺序升级，后面随机复读
    nag: ['都过 N 分钟了，坑都要凉了。', '我数着呢，已经 N 分钟了。', '又 N 分钟，你是没听见吗？', '第 N 分钟了，别让我等成雕像。', 'N 分钟了，猫都换了个睡姿。', '再不去，我就要挠沙发了。', 'N 分钟……我是真的会谢。', '行，你厉害，我接着等。', '我不管，N 分钟了就是 N 分钟了。', '最后一遍……才怪，我还会再来。'],
    goal: ['目标达成，明天见。', '今天够了，别硬凑。', '三趟齐活，收工。', '行吧，你赢了。'],
    record: ['破纪录了，我记住了。', '比上次还久，你真行。', '新纪录，恭喜（我不太情愿）。'],
    empty: ['还没有一张票', '一张票都还没打出来', '票夹空着，等你第一趟'],
    finale: {
      flush: {
        t: ['哗啦啦——', '冲掉证据，毁尸灭迹', '落水成功，这一单结了'],
        s: ['正在办理退房', '服务完毕，请收票', '水费记你账上']
      },
      dig: {
        t: ['埋好埋好，神不知猫不觉', '刨砂盖味，专业操作', '砂面已复原，完美退场'],
        s: ['正在掩埋现场', '施工收尾中', '砂粒飞溅，请勿靠近']
      }
    }
  };
  var lastPick = {};
  function pick(key, arr) {
    if (!arr || !arr.length) return '';
    if (arr.length === 1) return arr[0];
    var i = Math.floor(Math.random() * arr.length);
    if (lastPick[key] === arr[i]) i = (i + 1) % arr.length;
    lastPick[key] = arr[i];
    return arr[i];
  }
  // 比 pick 多避一句：avoid 是上一轮落盘的那条。窗口是重建的，lastPick 一开窗就是空的，
  // 光靠它挡不住「这次和上次撞句子」，所以把上一轮的也一起避开
  function pickFresh(key, arr, avoid) {
    if (!arr || !arr.length) return '';
    if (arr.length === 1) return arr[0];
    var i = Math.floor(Math.random() * arr.length), guard = 0;
    while ((arr[i] === avoid || arr[i] === lastPick[key]) && guard < arr.length) {
      i = (i + 1) % arr.length;
      guard++;
    }
    lastPick[key] = arr[i];
    return arr[i];
  }

  var RANKS = [
    { max: 120, name: '新手蹲' },
    { max: 240, name: '见习蹲' },
    { max: 420, name: '熟练蹲' },
    { max: 600, name: '资深蹲' },
    { max: 840, name: '老坑' },
    { max: 1200, name: '坑王' },
    { max: 1e9, name: '蹲神' }
  ];

  var SZ = ['', '💩', '💩💩', '💩💩💩'];
  var SZ_NAME = ['💨', '💩', '💩💩', '💩💩💩'];
  var PLACES = ['公司', '家里'];
  var MILESTONES = {
    300: ['mile5', '五分整'],
    600: ['mile10', '十分钟了'],
    1200: ['mile20', '二十分'],
    1800: ['mile30', '半小时']
  };

  // state 只放运行期数据；落盘字段见 STORE_KEY 的结构（storage.local 上限 64 KB）
  var api = window.KuroSkill || null;
  var STORE_KEY = 'potty.v1';
  var state = {
    seat: 0, running: false, sec: 0, timer: null, startAt: 0,
    today: 0, goal: 3, total: 0, lifeSec: 0, wage: 30,
    place: 0, size: 1, bestBefore: 0, maxed: false,
    slots: ['10:30', '15:00', '17:30'], slotDone: [0, 0, 0], slotDay: '', reNag: true,
    records: [], weeklyShown: '', dayISO: '', buddy: 'real', usePhoto: true, sound: true, petName: 'KuroCat',
    // 上一轮冲水/埋砂说过的那句：窗口每次都是新页面，随机不带着记忆就会连着两轮同一句，
    // 所以这一条跟着存档一起落盘
    busyPrev: ''
  };

  // —— 日期 ——
  // 内存里记录用「距今天 N 天」(day) 渲染，落盘换成绝对日期 YYYY-MM-DD，
  // 这样过了零点、或者隔几天再打开，账本都会自动归位
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function isoOf(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function todayISO() { return isoOf(new Date()); }
  function isoShift(iso, delta) {
    var p = iso.split('-');
    var d = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
    d.setDate(d.getDate() + delta);
    return isoOf(d);
  }
  function daysBetween(fromISO, toISO) {
    var a = fromISO.split('-'), b = toISO.split('-');
    var ta = new Date(Number(a[0]), Number(a[1]) - 1, Number(a[2])).getTime();
    var tb = new Date(Number(b[0]), Number(b[1]) - 1, Number(b[2])).getTime();
    return Math.round((tb - ta) / 86400000);
  }
  function nowHHMM() { var d = new Date(); return pad2(d.getHours()) + ':' + pad2(d.getMinutes()); }

  function intIn(v, lo, hi, dft) {
    var n = parseInt(v, 10);
    if (!isFinite(n)) n = dft;
    return Math.max(lo, Math.min(hi, n));
  }

  // —— 持久化 ——
  // 宿主给这个技能的空间只有 64 KB，一条记录大概 70 字节，所以最多留 500 条（约 35 KB），
  // 更早的逐日明细会被丢掉，但「共蹲多少次、一共多久」是单独存的，不会少。
  var MAX_RECS = 500;
  function recPayload() {
    var t = todayISO();
    return {
      v: 1,
      goal: state.goal, wage: state.wage, place: state.place, size: state.size, seat: state.seat,
      total: state.total, lifeSec: state.lifeSec, bestBefore: state.bestBefore,
      slots: state.slots, slotDay: state.slotDay, slotDone: state.slotDone, reNag: !!state.reNag, buddy: state.buddy, usePhoto: !!state.usePhoto, sound: !!state.sound,
      weeklyShown: state.weeklyShown,
      busy: state.busyPrev || '',
      // 上一张猫照的缩略图：重开窗口时先把它铺上，不用再等一轮抓拍
      shot: shotCache ? { p: shotCache.p, u: shotCache.u } : null,
      running: !!state.running, startAt: state.startAt || 0, seatRun: state.seatRun | 0,
      records: state.records.map(function (r) {
        return { date: isoShift(t, -r.day), t: r.t, d: r.d, seat: r.seat, size: r.size };
      })
    };
  }
  function persist() {
    if (!api || !api.storage) return;
    if (state.records.length > MAX_RECS) state.records = state.records.slice(state.records.length - MAX_RECS);
    var payload = recPayload();
    // 猫照缩略图和记录共用这 64 KB：记录优先，照片塞不下就这次不带（照片下次抓拍还会有）
    try {
      if (payload.shot && JSON.stringify(payload).length > 58000) payload.shot = null;
    } catch (e) {}
    var wrote;
    try { wrote = api.storage.set(STORE_KEY, payload); } catch (e) { return; }
    if (wrote && typeof wrote.catch === 'function') {
      wrote.catch(function () {
        // 真的撞到 64 KB 上限了：砍到 150 条再写一次，别让后面的记录悄悄存不进去
        state.records = state.records.slice(Math.max(0, state.records.length - 150));
        var slim = recPayload();
        slim.shot = null;
        try { api.storage.set(STORE_KEY, slim).catch(function () {}); } catch (e) {}
      });
    }
  }

  function hydrate(data) {
    if (!data || typeof data !== 'object') return;
    var t = todayISO();
    state.goal = intIn(data.goal, 1, 6, 3);
    state.wage = intIn(data.wage, 1, 999, 30);
    state.place = data.place === 1 ? 1 : 0;
    state.size = intIn(data.size, 0, 3, 1);
    state.seat = intIn(data.seat, 0, 2, 0);
    state.total = Math.max(0, data.total | 0);
    state.lifeSec = Math.max(0, data.lifeSec | 0);
    state.bestBefore = Math.max(0, data.bestBefore | 0);
    state.slots = Array.isArray(data.slots) && data.slots.length ? data.slots.slice(0, 6) : ['10:30', '15:00', '17:30'];
    state.slotDay = typeof data.slotDay === 'string' ? data.slotDay : '';
    state.slotDone = Array.isArray(data.slotDone) ? data.slotDone.slice(0, 6) : [];
    while (state.slotDone.length < state.slots.length) state.slotDone.push(0);
    state.weeklyShown = typeof data.weeklyShown === 'string' ? data.weeklyShown : '';
    state.busyPrev = typeof data.busy === 'string' ? data.busy.slice(0, 40) : '';
    state.reNag = data.reNag !== false;
    // 旧备份里的字段叫 ticketPhoto（只管小票），现在统一成 usePhoto（舞台+小票+长图）
    if (data.buddy === 'real' || data.buddy === 'orange' || data.buddy === 'black') state.buddy = data.buddy;
    else state.buddy = data.usePhoto === false ? 'orange' : 'real';
    state.usePhoto = state.buddy === 'real';
    state.sound = data.sound !== false;
    state.startAt = Math.max(0, data.startAt | 0);
    state.running = !!data.running && state.startAt > 0;
    state.seatRun = intIn(data.seatRun, 0, 2, state.seat);
    state.records = (Array.isArray(data.records) ? data.records : []).map(function (r) {
      var day = daysBetween(r.date, t);
      return { day: day, t: String(r.t || '00:00'), d: Math.max(0, r.d | 0), seat: intIn(r.seat, 0, 2, 0), size: intIn(r.size, 0, 3, 1) };
    }).filter(function (r) { return r.day >= 0 && r.day <= 400; });
    state.records.sort(function (a, b) { return a.day - b.day || (a.t < b.t ? -1 : a.t > b.t ? 1 : 0); });
    if (state.slotDay !== t) { state.slotDay = t; for (var i = 0; i < state.slotDone.length; i++) state.slotDone[i] = 0; }
    // 上次落盘的猫照（缩略图）：新窗口一开就拿它上屏，抓拍在后台换新
    if (data.shot && typeof data.shot.u === 'string' && data.shot.u.indexOf('data:image') === 0
      && (data.shot.p === 'current' || data.shot.p === 'happy') && data.shot.u.length <= 40000) {
      shotCache = { p: data.shot.p, u: data.shot.u };
    }
    state.dayISO = t;
    recalcToday();
  }

  function recalcToday() {
    var n = 0;
    for (var i = 0; i < state.records.length; i++) if (state.records[i].day === 0) n++;
    state.today = n;
  }


  // 更早的 26 天：mock 成真实记录，柜子才翻得开；总次数 / 总时长都由 records 反推，保证自洽
  // 造一批更早的模拟记录，只在 ?demo= 时调用
  function seedOlder() {
    var seed = 20261213;
    function rnd() { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; }
    var times = ['07:52', '10:30', '12:48', '15:16', '18:34', '20:22', '22:40'];
    for (var day = 32; day >= 7; day--) {
      var n = day === 9 ? 2 : 1;
      for (var k = 0; k < n; k++) {
        state.records.push({
          t: times[(Math.floor(rnd() * times.length) + k * 3) % times.length],
          d: 240 + Math.floor(rnd() * 600),
          seat: Math.floor(rnd() * 3),
          day: day,
          size: Math.floor(rnd() * 4)
        });
      }
    }
    state.records.sort(function (a, b) { return a.day - b.day || (a.t < b.t ? -1 : a.t > b.t ? 1 : 0); });
    state.total = state.records.length;
    state.lifeSec = 0;
    for (var i = 0; i < state.records.length; i++) state.lifeSec += state.records[i].d;
  }

  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function clock(sec) { return pad(Math.floor(sec / 60)) + ':' + pad(sec % 60); }

  var NOTES = [
    { max: 60, s: '闪电蹲，位置都没坐热。' },
    { max: 180, s: '速战速决，堪称模范员工。' },
    { max: 420, s: '这个时长，刚刚好。' },
    { max: 720, s: '手机刷了两屏吧？' },
    { max: 1200, s: '再不站起来，腿要报废了。' },
    { max: 1e9, s: '你是把马桶当工位了。' }
  ];
  function noteOf(sec, size) {
    if (size === 0) return pick('n0', CAT.note.zero);
    if (size === 3) return pick('n3', CAT.note.big);
    if (state.place === 1 && sec > 600) return pick('nh', CAT.note.homeLong);
    if (sec < 60) return pick('na', CAT.note.short);
    if (sec <= 420) return pick('nb', CAT.note.mid);
    if (sec <= 1200) return pick('nc', CAT.note.long);
    return pick('nd', CAT.note.huge);
  }
  function payOf(sec) {
    return state.place === 0 ? '¥' + (sec / 3600 * state.wage).toFixed(2) : '—';
  }

  var RULE_N = 30;
  var rulesHost = document.getElementById('sp-rules');
  (function () {
    var s = '';
    for (var i = 0; i < RULE_N; i++) {
      s += '<div class="sp-rule' + (i % 4 === 2 ? ' dim' : '') + '"><i></i><i></i></div>';
    }
    rulesHost.innerHTML = s;
  })();
  var rules = rulesHost.children;

  // 纸的高度由内容决定：时钟 + 位置 + 每分钟一行
  function resetPaperRules() {
    document.getElementById('sp-dot').classList.remove('on');
    for (var i = 0; i < RULE_N; i++) rules[i].classList.remove('on');
  }
  function renderPaper() {
    if (!state.running) {
      spClock.classList.add('idle');
      spClock.textContent = '00:00';
      resetPaperRules();
      return;
    }
    var mins = Math.floor(state.sec / 60);
    spClock.classList.remove('idle');
    spClock.textContent = clock(state.sec);
    spMeta.innerHTML = SEATS[state.seat].name + '<i>·</i>第 ' + (state.today + 1) + ' 次';
    var n = Math.min(RULE_N, mins);
    document.getElementById('sp-dot').classList.toggle('on', n > 0);
    for (var i = 0; i < RULE_N; i++) {
      rules[i].classList.toggle('on', i < n);
    }
  }

  // ---- 猫：到点跳上器具，随时长换姿势（0 精神 1 玩手机 2 犯困 4 累瘫 3 睡着；周报也抓睡着）----
  function poseOf(sec) {
    // 刚蹲上：端坐微笑（12）；5 分钟后开始玩手机
    if (sec < 300) return 12;
    if (sec < 900) return 1;
    // 蹲过一刻钟：每分钟头 12 秒切「用力蹲坑」（努力中，其余时间犯困）
    if (sec < 1800) return (sec % 60) < 12 ? 7 : 2;
    if (sec < 2700) return 4;
    // 蹬过 45 分钟：猫直接睡着了，你赢不了它
    return 3;
  }
  // 待机姿势：目标没够（傍晚/深夜）或提醒槽错过还没蹲，猫看表催你
  function idlePose() {
    if (state.today < state.goal) {
      var h = new Date().getHours();
      if (h >= 17 || h < 6) return 10;
    }
    if (slotStat().missed > 0) return 10;
    return 0;
  }
  // 场景猫 v3：两只手绘搭子随选（橘猫 / 黑猫），姿势丰富 + 会眨眼摆尾。
  // 机位不变（头心 120,96），四+一姿势：精神 → 玩手机 → 犯困 → 睡着 → 累瘫
  var BUDDY_PAL = {
    orange: { fur: '#F2B27C', stripe: '#DE9757', pink: '#F0A184', cream: '#FDEBD0', eye: '#40342A', eyeArc: '#40342A', mouth: '#A9684E', nose: '#E07B5F', blush: '#F0A184', blushOp: .52, whisk: 'rgba(255,251,240,0.6)', stripeOp: .85 },
    black: { fur: '#4A505E', stripe: '#3E4450', pink: '#9A7B8F', cream: '#EFEAE2', eye: '#E0B14C', pupil: '#1E2026', eyeArc: '#EFEAE2', mouth: '#8E93A0', nose: '#C96A5E', blush: '#C98A9E', blushOp: .42, whisk: 'rgba(232,228,220,0.5)', stripeOp: .4 }
  };
  // 真猫（照片模式）的抓拍图没到货时也会走手绘回退——按「默认是用户自己养的猫」
  // 给黑猫配色，而不是橘猫（第一次打开闪出一只橘猫就穿帮了）
  BUDDY_PAL.real = BUDDY_PAL.black;
  function catPal() { return BUDDY_PAL[state.buddy] || BUDDY_PAL.orange; }

  // 五官（含腮红胡须），姿势 p：0 端坐（平嘴正常脸）1 玩手机 2 犯困 3 睡着 4 累瘫
  // 5 按冲水 6 刨砂 7 用力蹲坑 8 伸懒腰 9 甩尾巴 10 看表催你 11 舔毛 12 端坐微笑（蹲上）
  // 设计原则：按情境给真实表情，不硬塞笑容——待机（没在蹲）就是正常脸，
  // 微笑留给「蹲上去了」的姿势 12。鼻子必须用椭圆+人中竖线——
  // 尖朝下的三角鼻夹在两眼中间会被读成向下弯的撇嘴（踩过两次坑了）
  function catFace(p, pal) {
    var blinkCls = (p === 0 || p === 12) ? ' class="e-open"' : '';
    // 黄眼睛（黑猫）专用：大瞳孔盖住大半虹膜 + 深色描边收边，
    // 否则一个纯黄圆片在深色脸上就是两个小灯泡。深色眼睛的猫不用这条路。
    function catEye(cy, r, dx, dy, prx, pry, cls) {
      if (!pal.pupil) return null;
      var out = '';
      [100, 140].forEach(function (cx) {
        out += '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + pal.eye + '" stroke="' + pal.pupil + '" stroke-width="1.6" stroke-opacity=".5"/>' +
          '<ellipse cx="' + (cx + dx) + '" cy="' + (cy + dy) + '" rx="' + prx + '" ry="' + pry + '" fill="' + pal.pupil + '"/>' +
          '<circle cx="' + (cx - 3) + '" cy="' + (cy - 3.5) + '" r="2.2" fill="#fff" opacity=".92"/>';
      });
      return cls ? '<g' + cls + '>' + out + '</g>' : out;
    }
    var eyes;
    if (p === 7 || p === 9) {
      // 用力蹲坑 / 甩水：>_< 使劲眯眼
      eyes = '<path d="M94 88l6.5 5.5L107 88" fill="none" stroke="' + pal.eyeArc + '" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<path d="M133 88l6.5 5.5L146 88" fill="none" stroke="' + pal.eyeArc + '" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/>';
    } else if (p === 8) {
      // 伸懒腰：舒服地闭成上弯的弧（∩），跟睡着的下垂弧区分开
      eyes = '<path d="M93 96q7-7 14 0" fill="none" stroke="' + pal.eyeArc + '" stroke-width="4" stroke-linecap="round"/>' +
        '<path d="M133 96q7-7 14 0" fill="none" stroke="' + pal.eyeArc + '" stroke-width="4" stroke-linecap="round"/>';
    } else if (p === 11) {
      // 舔毛：舒服地眯眼（同懒腰的 ∩ 弧）
      eyes = '<path d="M93 96q7-7 14 0" fill="none" stroke="' + pal.eyeArc + '" stroke-width="4" stroke-linecap="round"/>' +
        '<path d="M133 96q7-7 14 0" fill="none" stroke="' + pal.eyeArc + '" stroke-width="4" stroke-linecap="round"/>';
    } else if (p === 10) {
      // 看表催你：眼睛往上看瞟（瞳孔上移），不耐烦
      eyes = catEye(91, 8.5, 0, -2.5, 3.8, 5.2) || (
        '<circle cx="100" cy="91" r="9" fill="' + pal.eye + '"/><circle cx="140" cy="91" r="9" fill="' + pal.eye + '"/>' +
        '<circle cx="96.5" cy="86" r="3" fill="#fff"/><circle cx="136.5" cy="86" r="3" fill="#fff"/>' +
        '<circle cx="103" cy="93" r="1.5" fill="#fff" opacity=".8"/><circle cx="143" cy="93" r="1.5" fill="#fff" opacity=".8"/>');
    } else if (p === 6) {
      // 刨砂：闭眼发力，专心干活
      eyes = '<path d="M93 91q7 6 14 0" fill="none" stroke="' + pal.eyeArc + '" stroke-width="4.5" stroke-linecap="round"/>' +
        '<path d="M133 91q7 6 14 0" fill="none" stroke="' + pal.eyeArc + '" stroke-width="4.5" stroke-linecap="round"/>';
    } else if (p === 2) {
      // 犯困：眯成缝
      eyes = '<g' + blinkCls + '><path d="M93 91q7 6 14 0" fill="none" stroke="' + pal.eyeArc + '" stroke-width="5" stroke-linecap="round"/>' +
        '<path d="M133 91q7 6 14 0" fill="none" stroke="' + pal.eyeArc + '" stroke-width="5" stroke-linecap="round"/></g>';
    } else if (p === 3) {
      // 睡着：闭眼
      eyes = '<g' + blinkCls + '><path d="M93 89q7 8 14 0" fill="none" stroke="' + pal.eyeArc + '" stroke-width="4" stroke-linecap="round"/>' +
        '<path d="M133 89q7 8 14 0" fill="none" stroke="' + pal.eyeArc + '" stroke-width="4" stroke-linecap="round"/></g>';
    } else if (p === 4) {
      // 累瘫：X 眼
      eyes = '<path d="M95 87l10 10M105 87l-10 10" fill="none" stroke="' + pal.eyeArc + '" stroke-width="3.5" stroke-linecap="round"/>' +
        '<path d="M135 87l10 10M145 87l-10 10" fill="none" stroke="' + pal.eyeArc + '" stroke-width="3.5" stroke-linecap="round"/>';
    } else if (p === 5) {
      // 按冲水：吓瞪——眼睛放大、瞳孔缩成小点
      eyes = catEye(92, 10, 0, 1, 3.4, 3.8, blinkCls) || (
        '<g' + blinkCls + '><circle cx="100" cy="92" r="10.5" fill="' + pal.eye + '"/><circle cx="140" cy="92" r="10.5" fill="' + pal.eye + '"/>' +
        '<circle cx="100" cy="93" r="3" fill="' + (pal.pupil || pal.eyeArc) + '"/><circle cx="140" cy="93" r="3" fill="' + (pal.pupil || pal.eyeArc) + '"/>' +
        '<circle cx="96.5" cy="87.5" r="2" fill="#fff" opacity=".95"/><circle cx="136.5" cy="87.5" r="2" fill="#fff" opacity=".95"/></g>');
    } else if (p === 1) {
      // 玩手机：视线朝下盯着屏幕，专注
      eyes = catEye(94, 8.5, 0, 2.8, 3.8, 5.2, blinkCls) || (
        '<g' + blinkCls + '><circle cx="100" cy="94" r="8.5" fill="' + pal.eye + '"/><circle cx="140" cy="94" r="8.5" fill="' + pal.eye + '"/>' +
        '<circle cx="103" cy="97.5" r="2.8" fill="#fff" opacity=".9"/><circle cx="143" cy="97.5" r="2.8" fill="#fff" opacity=".9"/></g>');
    } else {
      // 端坐（0 待机正常脸 / 12 蹲上微笑）：放松圆眼，偶尔眨一下
      eyes = catEye(92, 8.5, 0, 0.5, 4.4, 6.2, blinkCls) || (
        '<g' + blinkCls + '><circle cx="100" cy="92" r="9" fill="' + pal.eye + '"/><circle cx="140" cy="92" r="9" fill="' + pal.eye + '"/>' +
        '<circle cx="97" cy="88.5" r="3" fill="#fff"/><circle cx="137" cy="88.5" r="3" fill="#fff"/>' +
        '<circle cx="103" cy="95" r="1.5" fill="#fff" opacity=".8"/><circle cx="143" cy="95" r="1.5" fill="#fff" opacity=".8"/></g>');
    }
    // 端坐姿势（0/12）配一对「闭眼弧」，眨眼时换出来
    var blinkClosed = (p === 0 || p === 12)
      ? '<g class="e-closed"><path d="M93 91q7 6 14 0" fill="none" stroke="' + pal.eyeArc + '" stroke-width="4.5" stroke-linecap="round"/>' +
        '<path d="M133 91q7 6 14 0" fill="none" stroke="' + pal.eyeArc + '" stroke-width="4.5" stroke-linecap="round"/></g>'
      : '';
    // 鼻子：小椭圆（尖朝下的三角鼻会被读成撇嘴，踩过两次坑）；不再画人中——
    // ω 双弧嘴描边一粗就糊成八字胡，也是踩过坑的，嘴统一直接用微笑弧
    var nose = '<ellipse cx="120" cy="109.5" rx="4.2" ry="3" fill="' + pal.nose + '"/>';
    var mouth;
    if (p === 3) {
      // 睡着：小 o 嘴
      mouth = '<ellipse cx="120" cy="119" rx="4" ry="3" fill="' + pal.mouth + '" opacity=".9"/>';
    } else if (p === 7) {
      // 用力蹲坑：抿紧的小扁嘴（一使劲嘴就抿成一条）
      mouth = '<path d="M114.5 118.5h11" fill="none" stroke="' + pal.mouth + '" stroke-width="2.4" stroke-linecap="round"/>';
    } else if (p === 8) {
      // 伸懒腰：舒服地张大嘴（伸懒腰总要打个哈欠）
      mouth = '<ellipse cx="120" cy="121" rx="6.5" ry="5.4" fill="' + pal.mouth + '" opacity=".92"/>' +
        '<ellipse cx="120" cy="124" rx="3.8" ry="2.2" fill="#F08A78" opacity=".8"/>';
    } else if (p === 9) {
      // 甩水：发力的小 o 嘴
      mouth = '<ellipse cx="120" cy="119.5" rx="4.5" ry="4" fill="' + pal.mouth + '" opacity=".92"/>';
    } else if (p === 10) {
      // 看表催你：抿平的嘴（不耐烦但不撇）
      mouth = '<path d="M114.5 118.5h11" fill="none" stroke="' + pal.mouth + '" stroke-width="2.2" stroke-linecap="round"/>';
    } else if (p === 5) {
      // 按冲水钮：惊讶小 o 嘴（水声要来了）
      mouth = '<ellipse cx="120" cy="119.5" rx="5.5" ry="5" fill="' + pal.mouth + '" opacity=".92"/>';
    } else if (p === 11) {
      // 舔毛：小嘴张着舔爪，粉舌头露一点
      mouth = '<ellipse cx="120" cy="120" rx="5.2" ry="4.4" fill="' + pal.mouth + '" opacity=".92"/>' +
        '<ellipse cx="120" cy="123.5" rx="3.4" ry="2" fill="#F08A78"/>';
    } else if (p === 6) {
      // 刨砂：发力张嘴 + 小舌头
      mouth = '<path d="M112 115.5q8 9.5 16 0z" fill="' + pal.mouth + '" opacity=".92"/>' +
        '<path d="M115.5 122q4.5 3.5 9 0" fill="none" stroke="#F08A78" stroke-width="2.6" stroke-linecap="round"/>';
    } else if (p === 4) {
      // 累瘫：张嘴吐舌
      mouth = '<ellipse cx="120" cy="120" rx="7" ry="6" fill="' + pal.mouth + '"/>' +
        '<ellipse cx="120" cy="123" rx="4.2" ry="2.6" fill="#F08A78"/>';
    } else if (p === 2) {
      // 犯困：打哈欠——微张椭圆嘴露一点舌头
      mouth = '<ellipse cx="120" cy="120" rx="5.6" ry="4.6" fill="' + pal.mouth + '" opacity=".9"/>' +
        '<ellipse cx="120" cy="122.6" rx="3.2" ry="1.8" fill="#F08A78" opacity=".75"/>';
    } else if (p === 1) {
      // 玩手机：浅浅的微笑，专注
      mouth = '<path d="M114 118q6 4.2 12 0" fill="none" stroke="' + pal.mouth + '" stroke-width="2" stroke-linecap="round"/>';
    } else if (p === 12) {
      // 端坐微笑（蹲上去了）：一条干净的微笑弧——任何尺寸都不会被误读
      mouth = '<path d="M113.5 117.5q6.5 5.2 13 0" fill="none" stroke="' + pal.mouth + '" stroke-width="2.1" stroke-linecap="round"/>';
    } else {
      // 待机正常脸（没在蹲不硬笑）：放松的短平嘴
      mouth = '<path d="M115 118.5q5 1.6 10 0" fill="none" stroke="' + pal.mouth + '" stroke-width="2" stroke-linecap="round"/>';
    }
    var whisk;
    if (p === 4) {
      whisk = '<line x1="90" y1="104" x2="66" y2="112"/><line x1="150" y1="104" x2="174" y2="112"/>';
    } else {
      whisk = '<line x1="90" y1="100" x2="64" y2="97"/><line x1="90" y1="107" x2="64" y2="110"/>' +
        '<line x1="150" y1="100" x2="176" y2="97"/><line x1="150" y1="107" x2="176" y2="110"/>';
    }
    return '<ellipse cx="120" cy="117" rx="17" ry="11" fill="' + pal.cream + '" opacity=".92"/>' +
      nose + mouth +
      '<g fill="' + pal.blush + '" opacity="' + pal.blushOp + '">' +
      '<ellipse cx="85" cy="106" rx="8" ry="4.5"/><ellipse cx="155" cy="106" rx="8" ry="4.5"/></g>' +
      // 用力蹲坑：脸上憋红一层
      (p === 7 ? '<g fill="#E88A6E" opacity=".4"><ellipse cx="85" cy="106" rx="9" ry="5"/><ellipse cx="155" cy="106" rx="9" ry="5"/></g>' : '') +
      '<g stroke="' + pal.whisk + '" stroke-width="1.8" stroke-linecap="round">' + whisk + '</g>' +
      eyes + blinkClosed;
  }

  // 耳朵 + 头 + 额纹 + 五官；返回内层字符串（头心 120,96 r50）
  function catHead(p, pal) {
    var TILTS = [0, 3, 7, 12, 12, 5, 10, 8, 3, 0, 2, 5];
    var earTilt = TILTS[p] !== undefined ? TILTS[p] : 0;
    // 耳朵挂 class 供 CSS 偶发抖动（抖在子 path 上，跟父组的 tilt 变换互不干扰）
    return '<g transform="rotate(' + earTilt + ' 120 80)">' +
      '<path class="earl" d="M72 84 Q58 34 102 58 Z" fill="' + pal.fur + '"/>' +
      '<path d="M78 76 Q70 46 96 60 Z" fill="' + pal.pink + '" opacity=".8"/>' +
      '<path class="earr" d="M168 84 Q182 34 138 58 Z" fill="' + pal.fur + '"/>' +
      '<path d="M162 76 Q170 46 144 60 Z" fill="' + pal.pink + '" opacity=".8"/></g>' +
      '<circle cx="120" cy="96" r="50" fill="' + pal.fur + '"/>' +
      '<g fill="none" stroke="' + pal.stripe + '" stroke-width="5" stroke-linecap="round" opacity="' + pal.stripeOp + '">' +
      '<path d="M106 50q3 8 0 14"/><path d="M120 47q3 9 0 16"/><path d="M134 50q-3 8 0 14"/></g>' +
      catFace(p, pal);
  }

  function catSvg(p) {
    var pal = catPal();
    // 姿势序号：0 端坐(正常脸) 1 玩手机 2 犯困 3 睡着 4 累瘫 5 按冲水 6 刨砂
    // 7 用力蹲坑 8 伸懒腰 9 甩尾巴 10 看表催你 11 舔毛（随机小剧场专属）12 端坐微笑
    var pv = p >= 0 && p <= 12 ? p : 0;
    if (pv === 12) pv = 0; // 端坐微笑跟待机同一副身体，只换嘴
    var bodyCy = [160, 160, 162, 164, 168, 160, 170, 172, 164, 160, 160, 162][pv];
    var bodyRy = [44, 44, 45, 46, 48, 46, 50, 50, 42, 44, 44, 45][pv];
    var tail = [
      '<path d="M170 168q40-8 34-54" fill="none" stroke="' + pal.fur + '" stroke-width="13" stroke-linecap="round"/>',
      '<path d="M172 168q38 4 30-40" fill="none" stroke="' + pal.fur + '" stroke-width="13" stroke-linecap="round"/>',
      '<path d="M172 174q36 0 36-34" fill="none" stroke="' + pal.fur + '" stroke-width="13" stroke-linecap="round"/>',
      '<path d="M174 182q34 6 44-12" fill="none" stroke="' + pal.fur + '" stroke-width="13" stroke-linecap="round"/>',
      '<path d="M176 190q44 4 54-14" fill="none" stroke="' + pal.fur + '" stroke-width="13" stroke-linecap="round"/>',
      // 按冲水：尾巴竖直炸毛（猫都怕水声）
      '<path d="M170 162q22-18 10-58" fill="none" stroke="' + pal.fur + '" stroke-width="14" stroke-linecap="round"/>',
      // 刨砂：尾巴低低甩向后方
      '<path d="M172 176q30 12 44 4" fill="none" stroke="' + pal.fur + '" stroke-width="13" stroke-linecap="round"/>',
      // 用力蹲坑：尾巴紧紧收在身侧
      '<path d="M172 176q28 4 26 16" fill="none" stroke="' + pal.fur + '" stroke-width="13" stroke-linecap="round"/>',
      // 伸懒腰：尾巴平平地伸向后方拉直
      '<path d="M174 186q40 8 58-2" fill="none" stroke="' + pal.fur + '" stroke-width="12" stroke-linecap="round"/>',
      // 甩尾巴：尾巴甩到身前（水珠挂在尾巴尖，extra 里画）
      '<path d="M172 172q44 2 52-30" fill="none" stroke="' + pal.fur + '" stroke-width="13" stroke-linecap="round"/>',
      // 看表催你：尾巴不耐烦地一下一下拍地（CSS 加速摆）
      '<path d="M170 170q42-6 36-40" fill="none" stroke="' + pal.fur + '" stroke-width="13" stroke-linecap="round"/>',
      // 舔毛：尾巴放松地卷着，心情好
      '<path d="M172 172q42-4 36-46" fill="none" stroke="' + pal.fur + '" stroke-width="13" stroke-linecap="round"/>'
    ][pv];
    var extra = '';
    if (pv === 1) {
      // 玩手机：手机下端架在肚子上立着、微微后仰，前爪扶在两侧下缘，低头看
      extra += '<g transform="rotate(-7 120 158)">' +
        '<rect x="107" y="124" width="26" height="40" rx="5" fill="#333A46"/>' +
        '<rect x="110.5" y="128" width="19" height="29" rx="3" fill="#BFE0F2" opacity=".92"/>' +
        '<rect x="110.5" y="128" width="19" height="12" rx="3" fill="#fff" opacity=".4"/>' +
        '<circle cx="120" cy="159.5" r="1.8" fill="#666"/></g>' +
        '<g fill="' + pal.cream + '">' +
        '<ellipse cx="104" cy="157" rx="10" ry="6.5" transform="rotate(-24 104 157)"/>' +
        '<ellipse cx="136" cy="157" rx="10" ry="6.5" transform="rotate(24 136 157)"/></g>';
    }
    if (pv === 3) {
      extra += '<g fill="#C9A06B" font-family="ui-monospace,monospace" font-weight="700">' +
        '<text x="180" y="56" font-size="13">z</text>' +
        '<text x="192" y="40" font-size="16">z</text>' +
        '<text x="206" y="22" font-size="20">Z</text></g>';
    }
    if (pv === 4) {
      extra += '<path d="M168 58c6 0 9 5 9 9 0 5-4 8-9 8" fill="none" stroke="#9FC8E8" stroke-width="3" stroke-linecap="round"/>' +
        '<circle cx="168" cy="80" r="2.4" fill="#9FC8E8"/>' +
        '<path d="M156 28l-5 9h5l-3 8 8-11h-5z" fill="' + pal.nose + '" opacity=".9"/>';
    }
    if (pv === 5) {
      // 按冲水：前爪向前下方伸，压在冲水钮上（CSS 会做按压摆动）
      extra += '<g class="arm-press">' +
        '<path d="M84 146Q54 156 42 178" fill="none" stroke="' + pal.fur + '" stroke-width="13" stroke-linecap="round"/>' +
        '<ellipse cx="40" cy="184" rx="12" ry="8.5" transform="rotate(30 40 184)" fill="' + pal.cream + '"/>' +
        '<g fill="none" stroke="' + pal.stripe + '" stroke-width="1.6" stroke-linecap="round" opacity=".7">' +
        '<path d="M36 181v5M42 183v5"/></g></g>';
    }
    if (pv === 6) {
      // 刨砂：前爪往砂里刨（CSS 做快速挠动），旁边几道刨动弧线
      extra += '<g class="arm-dig">' +
        '<path d="M96 158Q64 172 44 178" fill="none" stroke="' + pal.fur + '" stroke-width="13" stroke-linecap="round"/>' +
        '<ellipse cx="40" cy="179" rx="13" ry="8.5" transform="rotate(12 40 179)" fill="' + pal.cream + '"/></g>' +
        '<g fill="none" stroke="' + pal.stripe + '" stroke-width="2.4" stroke-linecap="round" opacity=".8">' +
        '<path d="M28 166q-8 6-6 16"/><path d="M36 178q-6 8-2 14"/></g>';
    }
    if (pv === 7) {
      // 用力蹲坑：太阳穴挂汗，头上两道使劲纹
      extra += '<path d="M164 56c5 0 8 4 8 8 0 5-4 8-8 8" fill="none" stroke="#9FC8E8" stroke-width="3" stroke-linecap="round"/>' +
        '<circle cx="164" cy="78" r="2.4" fill="#9FC8E8"/>' +
        '<g fill="none" stroke="' + pal.stripe + '" stroke-width="2" stroke-linecap="round" opacity=".7">' +
        '<path d="M100 46l6 4M140 46l-6 4"/></g>';
    }
    if (pv === 8) {
      // 伸懒腰：前爪大大地往前伸平，两道拉伸的动势弧线
      extra += '<g fill="' + pal.cream + '">' +
        '<ellipse cx="92" cy="197" rx="17" ry="8"/><ellipse cx="148" cy="197" rx="17" ry="8"/></g>' +
        '<g fill="none" stroke="' + pal.stripe + '" stroke-width="2" stroke-linecap="round" opacity=".55">' +
        '<path d="M64 148q-10 16-2 30M176 148q10 16 2 30"/></g>';
    }
    if (pv === 9) {
      // 甩尾巴：尾巴尖挂水珠（CSS 会左右甩动整个身子）
      extra += '<g fill="#9FC8E8">' +
        '<circle cx="228" cy="132" r="2.6"/><circle cx="234" cy="140" r="2"/><circle cx="224" cy="122" r="1.8"/>' +
        '<circle cx="60" cy="150" r="2"/><circle cx="54" cy="160" r="2.4"/></g>';
    }
    if (pv === 10) {
      // 看表催你：右爪举到脸旁，手腕上一块小表；头顶飘个小钟
      extra += '<path d="M166 152Q176 134 168 116" fill="none" stroke="' + pal.fur + '" stroke-width="12" stroke-linecap="round"/>' +
        '<circle cx="166" cy="112" r="9" fill="' + pal.cream + '"/>' +
        '<rect x="158" y="122" width="16" height="7" rx="3.5" fill="#8A6D3B"/>' +
        '<circle cx="196" cy="56" r="9" fill="#F5EFE2" stroke="#B09A6A" stroke-width="2.4"/>' +
        '<path d="M196 56v-5M196 56l3.5 2" fill="none" stroke="#8A6D3B" stroke-width="1.8" stroke-linecap="round"/>';
    }
    if (pv === 11) {
      // 舔毛洗脸：右爪抬到嘴边（CSS 轻轻挠），两道舔动的弧线
      extra += '<g class="lick">' +
        '<ellipse cx="140" cy="127" rx="9.5" ry="6.5" transform="rotate(30 140 127)" fill="' + pal.cream + '"/>' +
        '<ellipse cx="146" cy="119" rx="7.5" ry="5" transform="rotate(48 146 119)" fill="' + pal.cream + '"/></g>' +
        '<g fill="none" stroke="' + pal.stripe + '" stroke-width="1.8" stroke-linecap="round" opacity=".55">' +
        '<path d="M152 108q6 3 8 8"/><path d="M148 100q7 4 10 10"/></g>';
    }
    var contact = '<ellipse cx="120" cy="203" rx="52" ry="7" fill="#6E6759" opacity=".16"/>'
      + '<ellipse cx="120" cy="202" rx="36" ry="4.4" fill="#6E6759" opacity=".12"/>';
    var headG = pv === 6
      ? '<g transform="rotate(-8 120 140)">' + catHead(p, pal) + '</g>'
      : catHead(p, pal); // 传原始 p：姿势 12 的微笑嘴在 catFace 里按 p 区分
    return '<svg viewBox="0 0 240 210">' + contact +
      '<g class="tail">' + tail + '</g>' +
      // 身体必须画在头之前：身体上边缘(顶到 y=bodyCy-bodyRy≈116)会正好盖住
      // 嘴(≈y117-120)——之前身体画在头后面，嘴从来没渲染出来过，整张脸只剩
      // 一个鼻子悬着，怎么改嘴型都「看着不高兴」，就是这个原因
      '<ellipse cx="120" cy="' + bodyCy + '" rx="57" ry="' + bodyRy + '" fill="' + pal.fur + '"/>' +
      '<ellipse cx="120" cy="' + (bodyCy + 8) + '" rx="36" ry="' + (bodyRy - 12) + '" fill="' + pal.cream + '"/>' +
      headG +
      '<g fill="' + pal.cream + '">' +
      '<ellipse cx="100" cy="198" rx="14" ry="8"/><ellipse cx="140" cy="198" rx="14" ry="8"/></g>' +
      '<g fill="none" stroke="' + pal.stripe + '" stroke-width="1.6" stroke-linecap="round" opacity=".7">' +
      '<path d="M96 195v5M104 195v5M136 195v5M144 195v5"/></g>' +
      extra + '</svg>';
  }

  // 票面头像用：只画头，姿势映射 表情→脸（0 是待机正常脸，票面统一用 12 端坐微笑）
  function FACE_OF(pose) { return pose === 'exhausted' ? 4 : pose === 'sleep' ? 3 : 12; }
  function catFaceSvg(p) {
    var pal = catPal();
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="56 26 128 130">' + catHead(p, pal) + '</svg>';
  }
  var catPose = -1;
  // 真猫表情按场景走，一张 pose 一个槽位：
  // happy = 轻松收票 / 破纪录 / 长图；exhausted = 单趟 30 分钟以上腿麻；sleep = 周报（蹲完一周躺平）
  var POSE_DEFAULT = 'happy';
  var catShots = {}; // pose -> { img: Image, ok: bool }
  // 落盘的上一张猫照（压缩成 ~200px 高的 webp，占 8~16 KB）：开窗先铺它，抓拍到货再换
  var shotCache = null; // { p: pose, u: dataUrl }
  function shotFor(pose) { return catShots[pose || POSE_DEFAULT]; }
  function hasTicketPhoto(pose) {
    if (!state.usePhoto) return true; // 手绘搭子的脸随时能画
    var s = shotFor(pose);
    if (s && s.ok) return true;
    var d = shotFor(POSE_DEFAULT);
    return !!(d && d.ok);
  }
  // 抓拍到的猫常常四周一大圈透明边，按 alpha 包围盒裁一刀再用
  function trimPhoto(url) {
    return new Promise(function (resolve) {
      var img = new Image();
      img.onload = function () {
        try {
          var w0 = img.naturalWidth, h0 = img.naturalHeight;
          var c = newCanvas(w0, h0);
          var cx2 = c.getContext('2d');
          cx2.drawImage(img, 0, 0);
          var d = cx2.getImageData(0, 0, w0, h0).data;
          var minX = w0, minY = h0, maxX = -1, maxY = -1;
          for (var yy = 0; yy < h0; yy++) {
            for (var xx = 0; xx < w0; xx++) {
              if (d[(yy * w0 + xx) * 4 + 3] > 6) {
                if (xx < minX) minX = xx;
                if (xx > maxX) maxX = xx;
                if (yy < minY) minY = yy;
                if (yy > maxY) maxY = yy;
              }
            }
          }
          if (maxX < 0) { resolve(url); return; }
          var tw = maxX - minX + 1, th = maxY - minY + 1;
          var o = newCanvas(tw, th);
          o.getContext('2d').drawImage(c, minX, minY, tw, th, 0, 0, tw, th);
          resolve(o.toDataURL('image/png'));
        } catch (e) { resolve(url); }
      };
      img.onerror = function () { resolve(url); };
      img.src = url;
    });
  }

  // 开机第一次抓拍偶尔赶在猫窗口就绪前（宿主 4 秒超时返回空），静默重试两次；
  // 两次都没抓到就把场景切到「没拍到你家的猫 + 重拍一次」，不留一只假猫顶班
  var catRetries = 0;
  function retryGrabCat(pose) {
    pose = pose || POSE_DEFAULT;
    if (catShots[pose] || catRetries >= 2) {
      updateCatPrev();
      if (!catShots[pose] && photoState() === 'fail') renderCat(true);
      return;
    }
    catRetries++;
    setTimeout(function () { grabWhenCalm(pose); }, 3000);
  }
  function loadShot(pose, url) {
    var img = new Image();
    img.onload = function () {
      catShots[pose] = { img: img, ok: true };
      photoFailAt = 0;
      updateCatPrev();
      if (state.usePhoto && !finaleOn) renderCat(true); // 抓拍图到货换真猫（收工演出中不抢场）
      cacheShot(pose, url);
    };
    img.onerror = function () { catShots[pose] = { img: img, ok: false }; };
    img.src = url;
  }
  // —— 猫照落盘 ——
  // 宿主每次开窗才加载技能，内存里的抓拍图活不过关窗。所以把「上屏用的那张」
  // 压成 200px 高的 webp 存进技能自己的存储（64 KB 额度里只占 8~16 KB），
  // 下次开窗直接从存档铺上——不用再经历一轮「正在拍你家猫…」。
  function compressShot(url) {
    return new Promise(function (resolve) {
      var img = new Image();
      img.onload = function () {
        try {
          var W = img.naturalWidth, H = img.naturalHeight;
          if (!W || !H) { resolve(''); return; }
          var th = Math.min(H, 200);
          var tw = Math.max(1, Math.round(W * th / H));
          var c = newCanvas(tw, th);
          var ctx = c.getContext('2d');
          if (!ctx) { resolve(''); return; }
          ctx.drawImage(img, 0, 0, tw, th);
          var out = c.toDataURL('image/webp', 0.72);
          if (out.length > 24000) out = c.toDataURL('image/webp', 0.52);
          if (out.length > 26000) out = c.toDataURL('image/jpeg', 0.62);
          resolve(out.length <= 30000 ? out : '');
        } catch (e) { resolve(''); }
      };
      img.onerror = function () { resolve(''); };
      img.src = url;
    });
  }
  function cacheShot(pose, url) {
    if (!state.usePhoto || (pose !== 'current' && pose !== 'happy')) return;
    compressShot(url).then(function (u) {
      if (!u || (shotCache && shotCache.u === u)) return;
      shotCache = { p: pose, u: u };
      persist();
    });
  }
  // 开窗时把存档里的那张先解码好再渲染，避免先闪一下占位
  function preloadShotCache() {
    if (!shotCache || !state.usePhoto) return Promise.resolve();
    var cached = shotCache; // 异步期间 shotCache 可能被新抓拍换掉，锁住这一份
    return new Promise(function (res) {
      var img = new Image();
      img.onload = function () {
        catShots[cached.p] = { img: img, ok: true };
        res();
        // 旧版本存下来的照片可能还带着键盘：开窗顺手补一刀（已切干净的会原样返回，
        // 判断相等直接跳过，等于零成本）。切干净了就换掉缓存，下次开窗第一帧就干净
        cropKeyboard(cached.u).then(function (u) {
          if (!u || u === cached.u || !shotCache || shotCache.u !== cached.u) return;
          var im2 = new Image();
          im2.onload = function () {
            catShots[cached.p] = { img: im2, ok: true };
            if (state.usePhoto && !finaleOn) renderCat(true);
            cacheShot(cached.p, u);
          };
          im2.src = u;
        });
      };
      img.onerror = function () { res(); };
      img.src = cached.u;
    });
  }
  // 手绘搭子的票面头像：把 catFaceSvg 光栅化缓存好再画
  var faceImgs = {}; // key: buddy:facePose -> Image
  function ensureFace(pose) {
    var key = state.buddy + ':' + FACE_OF(pose);
    var it = faceImgs[key];
    if (it && it.ok) return Promise.resolve();
    return new Promise(function (res) {
      var img = new Image();
      img.onload = function () { img.ok = true; faceImgs[key] = img; res(); };
      img.onerror = function () { img.ok = false; faceImgs[key] = img; res(); };
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(catFaceSvg(FACE_OF(pose)));
    });
  }
  function faceSrc(pose) {
    var key = state.buddy + ':' + FACE_OF(pose);
    var it = faceImgs[key];
    return it && it.ok ? it.src : 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(catFaceSvg(FACE_OF(pose)));
  }
  function grabCat(pose, force) {
    pose = pose || POSE_DEFAULT;
    if (!state.usePhoto) return ensureFace(pose);
    if (catShots[pose] && !force) return Promise.resolve();
    if (!api || !api.pet || typeof api.pet.captureSnapshot !== 'function') {
      // 这个环境根本没抓拍接口：直接落到「这个环境拍不到 + 重拍一次」，不画假猫
      renderCat(true);
      return Promise.resolve();
    }
    return api.pet.captureSnapshot({ pose: pose, width: 560, height: 420 }).then(function (res) {
      if (!res || !res.dataUrl) { retryGrabCat(pose); return; }
      catRetries = 0;
      return trimPhoto(res.dataUrl).then(function (url) {
        // 抓拍必然连键盘一起拍进来（客户端 2D 引擎写死了），按键盘带裁掉
        return cropKeyboard(url).then(function (url2) {
          loadShot(pose, url2);
        });
      });
    }).catch(function () { retryGrabCat(pose); });
  }
  // 票面表情：这趟蹲了 30 分钟以上腿麻，猫累瘫；其余（含破纪录）都开心
  function ticketPose() {
    return (state.lastSec || 0) >= 1800 ? 'exhausted' : 'happy';
  }
  // 场景+票面需要的表情抓齐。宿主快照只有 4 个槽位且没有「平静正常脸」：
  // happy=强制眯眼笑、exhausted/sleep=闭眼、current=实况帧；且表情覆盖只改
  // 眼睛/腮红，**爪子永远是实况**。所以待机全身照走 current 连拍（多采样总有
  // 干净帧，每张到货立即上屏），happy/exhausted/sleep 三个摆拍槽只喂票面的
  // 圆形脸部裁剪（爪子不入镜），放到 7s 后慢慢抓，不抢首屏。
  function grabAllShots() {
    winOpenT = Date.now();
    photoFailAt = Date.now() + 14000; // 14 秒还一张都没到货，就把占位切到「没拍到 + 重拍」
    // 存档里一张都没有（真·第一次跑）才抢跑：立刻要一张实况帧，宁可姿势一般，
    // 也别让人对着「正在拍你家猫…」干等。有缓存时照片已经上屏，交给后台慢慢刷新。
    if (!shotCache && !catShots.current) grabCat('current', true);
    var plan = [['happy', 2500], ['exhausted', 4000], ['sleep', 5500],
      ['current', 4500], ['current', 8500], ['current', 13000], ['current', 18000]];
    for (var i = 0; i < plan.length; i++) {
      (function (pose, ms, force) {
        setTimeout(function () { if (state.usePhoto) grabWhenCalm(pose, 0, force); }, ms);
      })(plan[i][0], plan[i][1], plan[i][0] === 'current');
    }
    startShotPoll();
  }
  // —— 抓拍门闸：所有抓拍（开机错峰、轮拍、双击补拍）统一走这道闸。
  // 「猫已安静」= 鼠标在窗口里持续待了 4.2 秒以上（桌宠至少 4 秒没被碰，
  // 被摸反应肯定收场了），或者开窗超过 15 秒（哪怕鼠标一直没进窗）。
  // 鼠标超过 2.5 秒没动静再动，多半是从桌宠那边回来的，重新计时。
  var lastMoveT = 0, winEnterT = Date.now(), winOpenT = 0, shotPollOn = false, pollIdx = 0;
  function petCalm() {
    return Date.now() - winEnterT > 4200 || (winOpenT && Date.now() - winOpenT > 15000);
  }
  function grabWhenCalm(pose, waited, force) {
    if (petCalm() || (waited || 0) > 6000) { grabCat(pose, force); return; }
    setTimeout(function () { grabWhenCalm(pose, (waited || 0) + 700, force); }, 700);
  }
  // —— 门闸轮拍：窗口开着时轮流刷新抓拍（每 7s 一张）。current 排双份（每 14s
  // 刷一次待机全身照），其余喂票面。只在「鼠标刚在窗口里动过 + 猫已安静」时才真抓。
  var POLL_SHOTS = ['current', 'current', 'happy', 'exhausted', 'sleep'];
  function startShotPoll() {
    if (shotPollOn || !state.usePhoto) return;
    shotPollOn = true;
    setInterval(function () {
      if (!state.usePhoto || finaleOn || receipt.classList.contains('on') || document.hidden) return;
      if (Date.now() - lastMoveT > 2200 || !petCalm()) return;
      grabCat(POLL_SHOTS[pollIdx++ % POLL_SHOTS.length], true);
    }, 7000);
  }
  document.addEventListener('mousemove', function () {
    var now = Date.now();
    if (now - lastMoveT > 2500) winEnterT = now;
    lastMoveT = now;
  }, { passive: true });
  // 手动补拍：待机时双击场景猫，立即重抓「现在这一刻」（双击发生在窗口里，
  // 鼠标必然不在桌宠上）。current 最先抓（待机全身照马上刷新），摆拍三槽错开 0.9s
  // 跟上喂票面；全部过门闸——桌面猫正举着爪时抓也是举着爪，等它放下再双击。
  document.getElementById('cat').addEventListener('dblclick', function () {
    if (!state.usePhoto || state.running || finaleOn || receipt.classList.contains('on')) return;
    if (Date.now() - lastMoveT > 2500) return;
    grabWhenCalm('current', 0, true);
    setTimeout(function () { grabWhenCalm('happy', 0, true); }, 900);
    setTimeout(function () { grabWhenCalm('exhausted', 0, true); }, 1800);
    setTimeout(function () { grabWhenCalm('sleep', 0, true); }, 2700);
    toast('重拍了几张猫猫');
  });
  // 占位上的「重拍一次」：和双击补拍同一条管线（点发生在窗口里，鼠标必然不在桌宠上）
  document.getElementById('cat').addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.getAttribute || !t.getAttribute('data-recat')) return;
    if (!api || !api.pet || typeof api.pet.captureSnapshot !== 'function') {
      toast('这个环境抓拍不了 · 设置里搭子可以换成画的');
      return;
    }
    catRetries = 0;
    photoFailAt = Date.now() + 14000;
    renderCat(true); // 先把占位切回「正在拍…」
    toast('再拍一张试试');
    grabCat('current', true);
    setTimeout(function () { grabWhenCalm(POSE_DEFAULT, 0, true); }, 900);
  });

  // 智能裁键盘（移植自 water-reminder 的成熟实现）：按 alpha 行剖面，从下往上找
  // 「贴底、接近满宽的平板带」——猫趴在键盘上时键盘就是这个形状，切在带上沿。
  // 阈值宁可宽松也要命中真机（太严的结果就是键盘留在画面里），
  // 唯一的红线是带子太厚不许切：那说明宽的部分已经是猫身子，切了只剩脑袋。
  function shotAlphaProfile(px, W, H) {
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
  function cropKeyboard(url) {
    return new Promise(function (resolve) {
      var img = new Image();
      img.onload = function () {
        try {
          var W = img.naturalWidth, H = img.naturalHeight;
          if (!W || !H || H < 80) { resolve(url); return; }
          var canvas = newCanvas(W, H);
          var ctx = canvas.getContext('2d');
          if (!ctx) { resolve(url); return; }
          ctx.drawImage(img, 0, 0);
          var rows = shotAlphaProfile(ctx.getImageData(0, 0, W, H).data, W, H);
          var bottom = H - 1;
          while (bottom > 0 && rows[bottom] < W * 0.02) bottom--;
          var cut = bottom + 1;
          // 真机实测：这只猫坐着时身子就有 0.72~0.75 图宽，用「绝对满宽 72%」找横带时，
          // 猫身和键盘在剖面里连成一整片，lastWide 直接跑到猫身上，什么校验都过不了、
          // 一张都切不掉。所以改成按「宽度断崖」找键盘上沿——键盘是一条贴底的平板，
          // 它的上沿一定是「本行 ≥0.80 图宽（比任何体态下的猫身都宽）、上面三行立刻
          // 窄下去 ≥0.12 图宽」；再加上带子够薄（≤0.30 图高）够实心（七成行宽），
          // 三条同时满足才切。找不到就宁可留着键盘，也绝不切猫的腿。
          var cutLine = -1, bestJump = 0;
          for (var ky = Math.max(3, Math.round(H * 0.30)); ky <= bottom; ky++) {
            var above = rows[Math.max(0, ky - 3)] || 0;
            if (rows[ky] < W * 0.80) continue;        // 不够宽：这是猫身，不是键盘
            if (above > rows[ky] * 0.80) continue;    // 上面也宽：还没走到键盘上沿
            var jump = rows[ky] - above;
            if (jump < W * 0.12) continue;            // 不像硬边，是渐变
            var bandH = bottom - ky + 1;
            if (bandH < 6 || bandH > H * 0.30) continue; // 太厚=把猫身也算进来了
            var solid = 0;
            for (var sy = ky; sy <= bottom; sy++) if (rows[sy] >= W * 0.72) solid++;
            if (solid < bandH * 0.70) continue;       // 带子不实心
            if (jump > bestJump) { bestJump = jump; cutLine = ky; }
          }
          if (cutLine > 0) cut = cutLine + 1 - Math.round(H * 0.015);
          if (cut >= H - 2 || cut < H * 0.55) { resolve(url); return; }
          var out = newCanvas(W, cut);
          out.getContext('2d').drawImage(img, 0, 0, W, cut, 0, 0, W, cut);
          resolve(out.toDataURL('image/png'));
        } catch (e) { resolve(url); }
      };
      img.onerror = function () { resolve(url); };
      img.src = url;
    });
  }

  // 设置页的抓拍预览：一眼看出到底抓到真猫没有
  function updateCatPrev() {
    var box = document.getElementById('cat-prev');
    var img = document.getElementById('cat-prev-img');
    var tip = document.getElementById('cat-prev-tip');
    if (!box || !img || !tip) return;
    if (!state.usePhoto) { box.hidden = false; img.src = faceSrc('happy'); tip.textContent = '画的搭子 · ' + (state.buddy === 'black' ? '黑猫' : '橘猫'); syncNoteCats(); return; }
    box.hidden = false;
    var hs = shotFor(POSE_DEFAULT);
    if (hs && hs.ok) {
      img.src = hs.img.src;
      tip.textContent = '抓拍成功';
    } else if (!api || !api.pet || typeof api.pet.captureSnapshot !== 'function') {
      tip.textContent = '这个环境抓拍不了，先用画的那只';
    } else {
      img.removeAttribute('src');
      tip.textContent = catRetries >= 2 ? '没抓拍到，先画着 · 重开一次技能再试' : '正在抓拍…';
    }
    syncNoteCats();
  }

  // 结算票/周报评语旁的圆形小头像：结算票跟 ticketPose，周报固定 sleep
  function syncNoteCats() {
    var pairs = [['rc-cat', ticketPose()], ['wk-cat', 'sleep']];
    for (var i = 0; i < pairs.length; i++) {
      var el = document.getElementById(pairs[i][0]);
      if (!el) continue;
      var pose = pairs[i][1];
      var s = state.usePhoto ? shotFor(pose) : null;
      var ok = !state.usePhoto || (s && s.ok);
      el.hidden = !ok;
      if (ok) el.src = state.usePhoto ? s.img.src : faceSrc(pose);
    }
  }

  // 场景猫跟搭子走：选了真猫就用抓拍图（已裁键盘），抓不到再退回手绘。
  // 真猫演不了按冲水/刨砂这些加戏动作，用坐姿顶着，特效照常播；
  // 伸懒腰/甩尾巴连坐姿顶替都不合适，真猫直接跳过这个节拍。
  // 真猫表情按场景走，一张 pose 一个槽位：待机(0)用 current（猫此刻的样子，不硬笑），
  // 12 端坐微笑=happy；7 用力脸给 exhausted（使劲≠开心，且 15~30min 区间犯困/用力
  // 同图，照片不会每分钟闪跳）；5/6 是收工演出姿势，current 在结算那一刻现抓
  // 真猫抓拍映射：待机 0 和「看表催你」10 都用 current 实况——happy 是宿主强制
  // 眯眼笑的摆拍槽，待机用它是「永远笑脸」的根因（10 是 17 点后未达标/错过提醒点
  // 的常驻待机姿势，之前一直映射 happy，用户看到的待机照就永远是眯眼笑）；
  // 12 端坐微笑=happy（蹲上去了才笑）；8/9/11 手绘专属动作照片复现不了，也走实况。
  var SCENE_SHOT = { 0: 'current', 1: 'happy', 2: 'exhausted', 3: 'sleep', 4: 'exhausted', 5: 'current', 6: 'current', 7: 'exhausted', 8: 'current', 9: 'current', 10: 'current', 11: 'current', 12: 'happy' };
  // 看表催你（真猫版）的小表盘道具：手绘猫的表画在爪里，照片猫只能浮一只
  var WATCH_SVG = '<svg class="cat-watch" viewBox="0 0 40 40">'
    + '<circle cx="20" cy="20" r="14" fill="#fffdf5" stroke="#8a7a63" stroke-width="2.5"/>'
    + '<line x1="20" y1="20" x2="20" y2="11" stroke="#8a7a63" stroke-width="2.5" stroke-linecap="round"/>'
    + '<line x1="20" y1="20" x2="27" y2="24" stroke="#8a7a63" stroke-width="2.5" stroke-linecap="round"/>'
    + '<circle cx="20" cy="20" r="1.8" fill="#8a7a63"/></svg>';
  // —— 随机小剧场：20~60 秒随机来一段 2~3 秒的小动作，猫永远有事干 ——
  // 手绘全量（舔毛/哈欠/懒腰/甩头/小跳），真猫照片版走 CSS 能吃的（甩头/小跳）
  var theaterT = 0, theaterUntil = 0;
  function scheduleTheater() {
    clearTimeout(theaterT);
    theaterT = setTimeout(runTheater, 20000 + Math.random() * 40000);
  }
  function runTheater() {
    scheduleTheater();
    if (finaleOn || receipt.classList.contains('on') || document.hidden) return;
    var el = document.getElementById('cat');
    if (!el) return;
    var moves = state.usePhoto ? ['shake', 'hop', 'shake'] : ['lick', 'yawn', 'stretch', 'shake', 'lick', 'hop'];
    var mv = moves[Math.floor(Math.random() * moves.length)];
    if (mv === 'shake') {
      el.classList.add('fx-shake');
      setTimeout(function () { el.classList.remove('fx-shake'); }, 900);
      return;
    }
    if (mv === 'hop') {
      el.classList.add('hop');
      setTimeout(function () { el.classList.remove('hop'); }, 620);
      return;
    }
    // 手绘专属定格：舔毛 11 / 哈欠 2 / 懒腰 8，演 2.4 秒再回来
    var p = mv === 'lick' ? 11 : (mv === 'yawn' ? 2 : 8);
    theaterUntil = Date.now() + 2400;
    catPose = p;
    el.innerHTML = catSvg(p);
    setTimeout(function () {
      if (!finaleOn && Date.now() >= theaterUntil) { catPose = -1; renderCat(true); }
    }, 2500);
  }
  // 占位用的虚线圈：不画一只假猫，只给个「这里有只猫」的位置
  var HOLD_CAT_SVG = '<svg viewBox="0 0 120 104" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="4.5 4.5">'
    + '<path d="M45 32 L39 13 L59 26"/><path d="M75 32 L81 13 L61 26"/>'
    + '<circle cx="60" cy="42" r="21"/><ellipse cx="60" cy="78" rx="25" ry="19"/>'
    + '<path d="M84 84 q16 -6 13 -22"/></g></svg>';
  // 抓拍状态：none=这个环境没有抓拍接口 / fail=抓过几次没抓到 / loading=还在抓
  // 宿主偶尔会「不回话」（抓拍管线挂住），所以除了重试次数，还留一条超时兜底：
  // 开窗 14 秒仍一张图都没有，就按失败处理，别让人一直盯着「正在拍…」
  var photoFailAt = 0;
  function photoState() {
    if (!api || !api.pet || typeof api.pet.captureSnapshot !== 'function') return 'none';
    if (catRetries >= 2) return 'fail';
    if (photoFailAt && Date.now() > photoFailAt) return 'fail';
    return 'loading';
  }
  // 姿势槽缺失时按「实况 → 默认摆拍」的顺序找图；一张都没有才算没图
  function photoShot(pose) {
    var order = [SCENE_SHOT[pose] || POSE_DEFAULT, 'current', POSE_DEFAULT, 'happy', 'exhausted', 'sleep'];
    for (var i = 0; i < order.length; i++) {
      var s = shotFor(order[i]);
      if (s && s.ok) return s;
    }
    return null;
  }
  // 照片搭子：有图就上真猫，没图就老实留占位——绝不用手绘猫顶替（那一眼就穿帮）
  function renderPhotoCat(el, p) {
    el.classList.add('ph');
    var s = photoShot(p);
    if (s) {
      el.removeAttribute('data-hold');
      el.title = state.running ? '' : '双击一下，马上重拍几张猫猫';
      // 同一张图不重绘：每秒的常规渲染不该把正在呼吸的猫重刷一遍（看表道具算进 key）
      var key = s.img.src + (p === 10 ? '|w' : '');
      if (el.getAttribute('data-shot') === key) return;
      el.setAttribute('data-shot', key);
      el.innerHTML = '<img class="cat-real" alt="">' + (p === 10 ? WATCH_SVG : '');
      el.firstChild.src = s.img.src;
      el.classList.remove('is-in');
      void el.offsetWidth;
      el.classList.add('is-in');
      setTimeout(function () { el.classList.remove('is-in'); }, 320);
      return;
    }
    el.title = '';
    el.removeAttribute('data-shot');
    var st = photoState();
    // 占位只在状态变化时重画，不然每秒的常规渲染会把它刷一遍
    if (el.getAttribute('data-hold') === st) return;
    el.setAttribute('data-hold', st);
    var label = st === 'fail' ? '没拍到你家的猫' : st === 'none' ? '这个环境拍不到你家的猫' : '正在拍你家猫…';
    var act = st === 'loading' ? ''
      : st === 'fail' ? '<button type="button" class="ch-btn" data-recat="1">重拍一次</button>'
        : '<span class="ch-t ch-hint">设置 · 搭子 · 可以换成画的</span>';
    el.innerHTML = '<div class="cat-hold"><div class="ch-cap"><span class="ch-t">' + label + '</span>' + act + '</div>'
      + HOLD_CAT_SVG + '</div>';
  }
  function renderCat(force) {
    // 小剧场演出的 2.4 秒内不让每秒的常规渲染顶掉
    if (!force && Date.now() < theaterUntil) return;
    var p = state.running ? poseOf(state.sec) : idlePose();
    var el = document.getElementById('cat');
    el.classList.toggle('idle', !state.running);
    // 「在器具上」这件事跟运行状态走：冲完水 / 收票后猫要回到器具旁边，
    // 不再蹲在座圈（照片猫靠 .idle 换位，手绘猫靠去掉 .on 回左下）
    el.classList.toggle('on', state.running);
    if (!force && p === catPose) {
      // 姿势没变时也放行一次：照片还没到货的占位要跟着抓拍状态走（正在拍 → 没拍到）
      if (state.usePhoto && !photoShot(p)) renderPhotoCat(el, p);
      return;
    }
    var wasPose = catPose;
    catPose = p;
    if (state.usePhoto) {
      layoutCat(); // 首屏可能赶在布局稳定前量过一次，这里顺手校正（有缓存，量过就不重复）
      renderPhotoCat(el, p);
    } else {
      el.classList.remove('ph', 'is-in');
      el.removeAttribute('data-shot');
      el.title = '';
      el.innerHTML = catSvg(p);
    }
    // 切到「看表催你」时催一句（每次激活只催一遍）
    if (p === 10 && wasPose !== 10) {
      bubble(pick('urge', ['都这个点了，目标还没够呢', '看什么看，快去蹲', '今天的份额还差着呢']), '该蹲坑了');
    }
  }

  var EMOJI_FONT = "'Segoe UI Emoji','Apple Color Emoji',sans-serif";
  // 票面/长图上的猫头像（圆形裁剪，等比铺满）：真猫用抓拍图，手绘搭子用光栅化的脸
  function drawCatBadge(ctx, cx, cy, r, pose, sticker) {
    var srcImg = null;
    if (state.usePhoto) {
      var s = shotFor(pose);
      if (!(s && s.ok)) s = shotFor(POSE_DEFAULT);
      if (s && s.ok) srcImg = s.img;
    } else {
      var f = faceImgs[state.buddy + ':' + FACE_OF(pose || 'happy')];
      if (f && f.ok) srcImg = f;
    }
    if (!srcImg) return false;
    try {
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.clip();
      var img = srcImg;
      var s2 = Math.max((r * 2) / img.width, (r * 2) / img.height);
      var dw = img.width * s2, dh = img.height * s2;
      ctx.drawImage(img, cx - dw / 2, cy - dh / 2, dw, dh);
      ctx.restore();
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(216,205,184,0.95)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      if (sticker) {
        ctx.save();
        ctx.fillStyle = '#fffdf5';
        ctx.beginPath(); ctx.arc(cx + r * 0.85, cy + r * 0.85, 10, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(216,205,184,0.95)'; ctx.lineWidth = 1; ctx.stroke();
        ctx.font = '13px ' + EMOJI_FONT;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(sticker, cx + r * 0.85, cy + r * 0.85 + 1);
        ctx.restore();
      }
      return true;
    } catch (e) { return false; }
  }

  // —— 自家猫照片的摆位：三个数（座圈线 / 座位中心 / 舞台高度）都按真实 DOM 量成 px ——
  // 手绘猫的百分比锚点是照它自己的画幅调的（脚在 viewBox 里偏下、下半身故意被桶沿压住），
  // 照片套不进去：竖构图按宽度一定偏小，底边又落在桶沿以下。所以照片单独走一套舞台框。
  // 「座圈前沿」在各坑位前层 svg 里的纵向比例（从 viewBox 顶算起）：
  var RIM_Y = { toilet: 84 / 160, litter: 74 / 122, squat: 110 / 142 };
  // 座圈中心在同一张 svg 里的横向比例：
  var RIM_X = { toilet: 128 / 250, litter: 125 / 250, squat: 118 / 250 };
  var CAT_STAGE = 0.22;   // 舞台框高 = 场景高的 30%（比手绘猫高一半多，但不会顶到挂墙器具）
  var CAT_MAXW = 0.48;    // 宽度上限：横躺的猫最多铺到场景宽的 52%
  var CAT_IDLE_L = 0.25;  // 待机站位：坑位左侧地面，和蹲坑时同一套尺寸
  var CAT_IDLE_B = 0.07;
  var catStageKey = '';
  function layoutCat(force) {
    var scene = document.getElementById('scene');
    var catEl = document.getElementById('cat');
    if (!scene || !catEl) return;
    var sw = scene.clientWidth, sh = scene.clientHeight;
    if (!sw || !sh) return;
    var seatId = SEATS[state.seat].id;
    // 场景尺寸没变就不重复写样式（这个函数每秒钟会被 renderCat 顺带叫一次）
    var key = sw + 'x' + sh + ':' + seatId;
    if (!force && key === catStageKey) return;
    catStageKey = key;
    var prop = document.getElementById(SEATS[state.seat].el + '-f');
    var foot = sh * 0.26, seatL = sw * 0.5;
    if (prop) {
      var pr = prop.getBoundingClientRect(), sr = scene.getBoundingClientRect();
      if (pr.height > 0 && pr.width > 0) {
        foot = sr.bottom - (pr.top + pr.height * RIM_Y[seatId]);
        seatL = (pr.left + pr.width * RIM_X[seatId]) - sr.left;
      }
    }
    // 舞台顶给打印机 / 挂墙器具留 10% 空隙，同时不许高过座圈线本身
    var h = Math.min(sh * CAT_STAGE, sh - foot - sh * 0.10);
    h = Math.max(h, sh * 0.16);
    catEl.style.setProperty('--cat-h', Math.round(h) + 'px');
    catEl.style.setProperty('--cat-foot', Math.round(foot) + 'px');
    catEl.style.setProperty('--cat-seat-l', Math.round(seatL) + 'px');
    catEl.style.setProperty('--cat-maxw', Math.round(sw * CAT_MAXW) + 'px');
    catEl.style.setProperty('--cat-idle-l', Math.round(sw * CAT_IDLE_L) + 'px');
    catEl.style.setProperty('--cat-idle-b', Math.round(sh * CAT_IDLE_B) + 'px');
  }

  function renderSeats() {
    for (var i = 0; i < SEATS.length; i++) {
      document.getElementById(SEATS[i].el).style.display = (i === state.seat ? 'block' : 'none');
      document.getElementById(SEATS[i].el + '-f').style.display = (i === state.seat ? 'block' : 'none');
    }
    var icons = seatBtn.querySelectorAll('svg');
    for (var j = 0; j < icons.length; j++) {
      icons[j].classList.toggle('on', icons[j].dataset.seat === SEATS[state.seat].id);
    }
    seatBtn.dataset.tip = '换坑位 · 当前 ' + SEATS[state.seat].name;
    var isSquat = SEATS[state.seat].id === 'squat';
    var seatBottom = { toilet: '21%', litter: '16.8%', squat: '15.3%' }[SEATS[state.seat].id] || '26%';
    var seatLeft = { toilet: '43%', litter: '55%', squat: '52%' }[SEATS[state.seat].id] || '51%';
    var seatW = { toilet: '28%', litter: '32%', squat: '28%' }[SEATS[state.seat].id] || '32%';
    var catEl = document.getElementById('cat');
    catEl.style.setProperty('--cat-b', seatBottom);
    catEl.style.setProperty('--cat-l', seatLeft);
    catEl.style.setProperty('--cat-w', seatW);
    layoutCat();
    if (!state.running) spMeta.innerHTML = SEATS[state.seat].name + '<i>·</i>第 ' + (state.today + 1) + ' 次';
  }

  // 今日目标：左上角那张小牌，跟着 today / goal 变
  // 数字如实显示 today（蹲了 4 次、目标是 3 → 4/3），只有进度条格数受目标限制
  function syncGoalCard() {
    var card = document.getElementById('goalcard');
    if (!card) return;
    var g = Math.max(1, state.goal);
    var n = Math.max(0, state.today);
    var lit = Math.min(n, g);
    var bars = '';
    for (var i = 0; i < g; i++) bars += '<i' + (i < lit ? ' class="on"' : '') + '></i>';
    document.getElementById('gc-bar').innerHTML = bars;
    document.getElementById('gc-now').textContent = n;
    document.getElementById('gc-goal').textContent = g;
    card.classList.toggle('done', n >= g);
  }

  function renderHeader() {
    syncGoalCard();
    renderNext();
    syncRankChip();
  }

  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('on');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { toastEl.classList.remove('on'); }, 1800);
  }

  function fillReceipt(sec, t) {
    var now = new Date();
    grabCat(ticketPose()).then(syncNoteCats);
    document.getElementById('rc-time').textContent =
      now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate()) + ' ' + t;
    document.getElementById('rc-place').textContent =
      PLACES[state.place] + ' · ' + SEATS[state.seatRun].name;
    document.getElementById('rc-title').textContent =
      state.place === 0 ? '带薪如厕结算单' : '如厕结算单';
    document.getElementById('rc-order').textContent = state.today + ' 次';
    document.getElementById('rc-dur').textContent = durCN(sec);
    syncReceiptSize();
    document.getElementById('rc-pay').textContent = payOf(sec);
    var ri = rankIdx(sec);
    document.getElementById('rc-rank').textContent = RANKS[ri].name;
    var lo = ri === 0 ? 0 : RANKS[ri - 1].max;
    var hi = RANKS[ri].max;
    var pct = ri === RANKS.length - 1 ? 100 : Math.max(4, Math.min(100, (sec - lo) / (hi - lo) * 100));
    document.getElementById('rc-rank-fill').style.width = pct + '%';
    document.getElementById('rc-rank-next').textContent = ri === RANKS.length - 1
      ? '已经在最高段位，没有下一个了'
      : '再蹲 ' + Math.ceil((hi - sec) / 60) + ' 分钟升「' + RANKS[ri + 1].name + '」';
    var nb = numbOf(sec);
    var nh = '';
    for (var k = 0; k < 4; k++) nh += '<i class="mb' + (k < nb[0] ? ' on' : '') + '"></i>';
    document.getElementById('rc-numb').innerHTML = nh + '<em>' + nb[1] + '</em>';
    document.getElementById('rc-note').textContent = noteOf(sec, state.size);
  }

  function numbOf(sec) {
    if (sec < 300) return [1, '神清气爽'];
    if (sec < 900) return [2, '腿有点麻'];
    if (sec < 1800) return [3, '站不直了'];
    return [4, '灵魂出窍'];
  }

  var bubbleEl = document.getElementById('bubble');
  var bubT = document.getElementById('bub-t');
  var bubS = document.getElementById('bub-s');
  // loud=true 时同一句话也冒到桌宠头顶（里程碑、到点、达标这些值得抬头看一眼的时刻）
  function bubble(t, s, loud, icon, ttl) {
    bubT.textContent = t;
    bubS.textContent = s;
    bubbleEl.classList.add('on');
    clearTimeout(bubble._t);
    bubble._t = setTimeout(function () { bubbleEl.classList.remove('on'); }, 6500);
    if (loud && api && api.bubble && typeof api.bubble.show === 'function') {
      try {
        api.bubble.show({ title: t, sub: s, icon: icon || '🚽', accent: 'amber', ttlMs: ttl || 10000 });
      } catch (e) {}
    }
  }

  // 桌宠旁常驻小条：蹲着时显示计时，闲着时显示今日进度
  // Dock 上那一格：蹲着显示秒表，闲着显示今日进度
  var dockKey = '';
  function syncDock(force) {
    if (!api || !api.dock || typeof api.dock.set !== 'function') return;
    var opts;
    if (state.running) {
      // 蹲着只留秒表：今日进度蹲的过程中不会变（收票才 +1），闲着时再显示
      opts = {
        value: clock(state.sec),
        accent: 'amber',
        tooltip: '猫猫蹲坑搭子 · 第 ' + (state.today + 1) + ' 趟，蹲着'
      };
    } else {
      opts = {
        value: state.today + '/' + state.goal,
        accent: 'lime',
        tooltip: '今日 ' + state.today + ' 次 · 目标 ' + state.goal + ' 次 · 一起蹲过 ' + hhmmCN(state.lifeSec)
      };
    }
    // 内容没变就不写宿主；蹲着时秒表每秒都变，本来就该每秒推一次
    var key = opts.value + '|' + (opts.badge || '');
    if (!force && key === dockKey) return;
    dockKey = key;
    try { api.dock.set(opts); } catch (e) {}
  }

  // ---- 蹲坑时刻：个数 = 每日目标，到点卡片开着就催 ----
  var SLOT_ADD = ['10:30', '15:00', '17:30', '20:00', '22:00', '08:30'];
  var slotTimer = null;
  var slotFired = {}, slotFiredDay = '';
  var __now = new URLSearchParams(location.search).get('now'); // 调试：?now=16:00 假装当前时间
  function hmNow() {
    if (__now) return __now;
    var d = new Date();
    return pad(d.getHours()) + ':' + pad(d.getMinutes());
  }
  // 蹲坑提醒的实时状态：还剩几个、下一个未来的提醒是哪个、第一个已经过时间的提醒是哪个
  function slotStat() {
    var nowS = hmNow();
    var st = { total: state.slots.length, left: 0, next: -1, missed: 0, firstMissed: -1 };
    for (var i = 0; i < st.total; i++) {
      if (state.slotDone[i]) continue;
      st.left++;
      if (state.slots[i] > nowS) { if (st.next < 0) st.next = i; }
      else { st.missed++; if (st.firstMissed < 0) st.firstMissed = i; }
    }
    return st;
  }
  // 底部脚注：只回答两件事——"下一次什么时候提醒你蹲"和"总共蹲了多少"
  // 旧的「下一个点 17:30 · 已记录 48 次」有三个毛病：17:30 已经过去了还说"下一个"；
  // "点"指代不清（是钟点还是第几个）；"已记录"看不出是今天还是总共
  function renderNext() {
    var st = slotStat();
    var cnt = ' · 已蹲 ' + state.total + ' 次';
    if (!state.total) { footNote.textContent = '第一趟还没开始 · 点下面「开始蹲」'; return; }
    if (!st.left) footNote.textContent = '今天的 ' + st.total + ' 个提醒都蹲完了' + cnt;
    else if (st.next >= 0) footNote.textContent = state.slots[st.next] + ' 提醒你蹲' + cnt;
    else footNote.textContent = state.slots[st.firstMissed] + ' 早过了，还没蹲' + cnt;
  }
  var SLOT_PRESETS = ['06:30', '07:00', '07:30', '08:00', '09:00', '09:30', '10:00', '10:30', '11:00', '12:00', '13:00', '14:00', '15:00', '15:30', '16:00', '16:30', '17:00', '17:30', '18:00', '19:00', '20:00', '21:00', '22:00', '23:00'];
  var popSlot = -1;
  function renderSlots() {
    var host = document.getElementById('slot-list');
    var nowS = hmNow();
    var nx = slotStat().next;
    var out = '';
    for (i = 0; i < state.slots.length; i++) {
      var done = state.slotDone[i];
      var missed = !done && state.slots[i] <= nowS;
      var cls = (done ? 'done' : (missed ? 'missed' : '')) + (i === nx ? ' next' : '');
      var word = done ? '已蹲' : (missed ? '错过了' : '等它到');
      // 原生 time 输入在沙箱里又小又难点：换成 ‹ › 步进（±15 分）+ 点时间弹常用时刻格
      out += '<div class="slot ' + cls + '">'
        + '<i class="slot-i">' + (i + 1) + '</i>'
        + '<button class="slot-arr" data-a="-5" data-i="' + i + '" aria-label="提前5分钟">‹</button>'
        + '<button class="slot-t" data-i="' + i + '">' + state.slots[i] + '</button>'
        + '<button class="slot-arr" data-a="5" data-i="' + i + '" aria-label="推后5分钟">›</button>'
        + '<i class="slot-s">' + word + '</i></div>';
    }
    host.innerHTML = out;
    document.getElementById('slot-count').textContent = state.slots.length + ' 个提醒';
    renderNext();
  }
  function closeSlotPop() {
    var p = document.getElementById('slot-pop');
    if (p) p.classList.remove('on');
    popSlot = -1;
  }
  function openSlotPop(i) {
    popSlot = i;
    var p = document.getElementById('slot-pop');
    var out = '';
    for (var k = 0; k < SLOT_PRESETS.length; k++) {
      out += '<button data-v="' + SLOT_PRESETS[k] + '"' + (SLOT_PRESETS[k] === state.slots[i] ? ' class="on"' : '') + '>' + SLOT_PRESETS[k] + '</button>';
    }
    p.innerHTML = '<div class="sp-card"><div class="sp-t">第 ' + (i + 1) + ' 个提醒定在几点？</div>'
      + '<div class="sp-grid">' + out + '</div>'
      + '<div class="sp-custom"><input id="sp-inp" inputmode="numeric" maxlength="6" placeholder="自定义，如 10:25 或 1025"><button data-ok="1">确定</button></div>'
      + '<div class="sp-tip">回车或点确定生效 · 两侧 ‹ › 一格 5 分钟</div></div>';
    p.classList.add('on');
    var inp = document.getElementById('sp-inp');
    inp.value = state.slots[i];
    setTimeout(function () { try { inp.focus(); inp.select(); } catch (e) {} }, 30);
  }
  // 宽容解析：930 / 9:25 / 0925 / 09:25 都认；非法返回 null
  function parseHM(v) {
    var d = String(v).replace(/[^0-9]/g, '');
    if (!d.length || d.length > 4) return null;
    var hh = d.length <= 2 ? d : d.slice(0, d.length - 2);
    var mm = d.length <= 2 ? '0' : d.slice(d.length - 2);
    var h = parseInt(hh, 10), m = parseInt(mm, 10);
    if (isNaN(h) || isNaN(m) || h > 23 || m > 59) return null;
    return pad2(h) + ':' + pad2(m);
  }
  function applySlotTime(i, v) {
    var t = parseHM(v);
    if (!t) { toast('时间没看懂，照 10:25 这样填'); return false; }
    state.slots[i] = t;
    state.slotDone[i] = 0;
    renderSlots();
    persist();
    toast('第 ' + (i + 1) + ' 个提醒改到 ' + t);
    return true;
  }
  function syncSlotCount() {
    while (state.slots.length > state.goal) { state.slots.pop(); state.slotDone.pop(); }
    while (state.slots.length < state.goal) {
      var i = state.slots.length;
      state.slots.push(SLOT_ADD[i] || '23:30');
      state.slotDone.push(0);
    }
    renderSlots();
  }
  function toMin(hm) {
    var a = String(hm).split(':');
    return (parseInt(a[0], 10) || 0) * 60 + (parseInt(a[1], 10) || 0);
  }
  function checkSlots() {
    if (state.running) return;
    if (receipt.classList.contains('on')) return;
    if (document.getElementById('ov-set').classList.contains('on')) return;
    if (document.getElementById('ov-scroll').classList.contains('on')) return;
    var t = todayISO();
    if (slotFiredDay !== t) { slotFired = {}; slotFiredDay = t; } // 去重表按天清空，不然同一个点第二天永远不响
    var nowS = hmNow();
    var nowMin = toMin(nowS);
    renderNext(); // 脚注跟着时间走：过了点之后自动从"17:30 提醒你蹲"换成"17:30 早过了，还没蹲"
    for (var i = 0; i < state.slots.length; i++) {
      if (state.slotDone[i]) continue;
      var tMin = toMin(state.slots[i]);
      if (nowMin < tMin) continue;
      // 这一槽的催促边界：下一个更晚的槽点；没有就是 24:00（过了今天就停）
      var bound = 1440;
      for (var j = 0; j < state.slots.length; j++) {
        var jm = toMin(state.slots[j]);
        if (jm > tMin && jm < bound) bound = jm;
      }
      if (nowMin >= bound) continue;
      var off = nowMin - tMin;
      if (off === 0) {
        // 到点正场提醒
        var key = i + '@' + nowS;
        if (slotFired[key]) continue;
        slotFired[key] = 1;
        sfx.remind();
        // 第三参 loud：同时推到桌宠气泡——到点提醒多半发生在技能窗口没开的时候，
        // 只写窗口内气泡等于白喊
        bubble(pick('sl', CAT.slot), pick('sls', CAT.slotSub).replace('N', state.today + 1), true, null, 60000);
        return;
      }
      // 追加提醒：到点没蹲，每 5 分钟催一次。自动停的条件都在上面了——
      // 蹲了（slotDone 置位）、到下个槽点、或过了今天，这套循环就再也不进这一槽
      if (state.reNag && off % 5 === 0) {
        var k2 = i + '#' + off;
        if (slotFired[k2]) continue;
        slotFired[k2] = 1;
        sfx.remind();
        var r = off / 5;
        var line = r <= CAT.nag.length ? CAT.nag[r - 1] : pick('ng', CAT.nag);
        bubble(line.replace('N', off), state.slots[i] + ' 那一趟还欠着', true, '⏰', 60000);
        return;
      }
    }
  }
  function armSlots() {
    clearInterval(slotTimer);
    slotTimer = setInterval(checkSlots, 15000);
  }

  // resumeSec：关窗后重开时把上一趟接着算（按 startAt 时间戳推算，不靠 tick 累加）
  // —— 音效：Web Audio 现场合成，零文件零体积（沙箱 CSP 拦音频文件，弹珠技能同款做法）——
  var sfx = (function () {
    var ctx = null;
    function ensure() {
      if (!state.sound) return null;
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!ctx) ctx = new AC();
      if (ctx.state === 'suspended') { try { ctx.resume(); } catch (e) {} }
      return ctx;
    }
    function tone(freq, dur, type, vol, delay) {
      var c = ensure(); if (!c) return;
      var t0 = c.currentTime + (delay || 0);
      var o = c.createOscillator(), g = c.createGain();
      o.type = type || 'triangle';
      o.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol || 0.07, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + (dur || 0.14));
      o.connect(g); g.connect(c.destination);
      o.start(t0); o.stop(t0 + (dur || 0.14) + 0.02);
    }
    // —— v2 降噪版分层合成（与试听通过的 wav 小样同一套数学）：
    //   噪声源 + RBJ 滤波（频率可扫）+ smoothstep 包络 + 可选 LFO 调增益 ——
    // pts=[[秒,值],...] 包络点，采样成 64 点曲线一次写入（半余弦平滑，听感顺）
    function envCurve(pts, n) {
      var vals = new Float32Array(n);
      var total = pts[pts.length - 1][0];
      for (var i = 0; i < n; i++) {
        var t = (i / (n - 1)) * total, v = pts[pts.length - 1][1];
        if (t <= pts[0][0]) v = pts[0][1];
        else for (var k = 1; k < pts.length; k++) {
          if (t <= pts[k][0]) {
            var p0 = pts[k - 1], p1 = pts[k];
            var u = (t - p0[0]) / (p1[0] - p0[0]);
            var s = u * u * (3 - 2 * u);
            v = p0[1] + (p1[1] - p0[1]) * s;
            break;
          }
        }
        vals[i] = v;
      }
      return vals;
    }
    // 一层噪声：offset 秒后开始，持续 dur，滤波类型 lp/bp/hp + Q，频率 f0→f1 线性扫
    // lfo={rate,depth} 用「底量走包络曲线 + 摆幅经包络曲线两级放大」拆解乘法调制
    function layer(offset, dur, ftype, q, f0, f1, pts, lfo, master) {
      var c = ensure(); if (!c) return;
      var t0 = c.currentTime + (offset || 0);
      var len = Math.max(1, Math.round(c.sampleRate * dur));
      var buf = c.createBuffer(1, len, c.sampleRate);
      var d = buf.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      var src = c.createBufferSource(); src.buffer = buf;
      var f = c.createBiquadFilter();
      f.type = ftype === 'lp' ? 'lowpass' : ftype === 'hp' ? 'highpass' : 'bandpass';
      f.Q.value = q;
      f.frequency.setValueAtTime(f0, t0);
      f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t0 + dur);
      var g = c.createGain();
      if (lfo) {
        // env*(1-d/2 + d/2*sin) = 底量 env*(1-d/2) + LFO 摆幅 env*(d/2)*sin
        var base = [];
        for (var k = 0; k < pts.length; k++) base.push([pts[k][0], pts[k][1] * (1 - lfo.depth / 2)]);
        g.gain.setValueCurveAtTime(envCurve(base, 64), t0, dur);
        var lo = c.createOscillator(), lAmp = c.createGain(), lEnv = c.createGain();
        lo.frequency.value = lfo.rate;
        lAmp.gain.value = lfo.depth / 2;
        lEnv.gain.setValueCurveAtTime(envCurve(pts, 64), t0, dur);
        lo.connect(lAmp); lAmp.connect(lEnv); lEnv.connect(g.gain);
        lo.start(t0); lo.stop(t0 + dur + 0.02);
      } else {
        g.gain.setValueCurveAtTime(envCurve(pts, 64), t0, dur);
      }
      var out = c.createGain();
      out.gain.value = master || 0.6;
      src.connect(f); f.connect(g); g.connect(out); out.connect(c.destination);
      src.start(t0); src.stop(t0 + dur + 0.02);
    }
    return {
      warm: function () { ensure(); },
      // 开蹲：轻快上行双音（猫跳上器具的动作配个起跑发令声）；兼作音效开关试音
      start: function () { tone(420, 0.08, 'sine', 0.04); tone(560, 0.1, 'sine', 0.035, 0.06); },
      record: function () { tone(523.25, 0.12, 'triangle', 0.07); tone(659.25, 0.12, 'triangle', 0.07, 0.1); tone(783.99, 0.2, 'triangle', 0.08, 0.2); },
      // 马桶冲水 v3.1：音量再降一档
      flush: function () {
        layer(0, 2.8, 'lp', 1.6, 105, 85, [[0, 0], [0.06, 0.38], [1.6, 0.3], [2.8, 0]], null, 0.42);
        layer(0, 2.4, 'bp', 3.6, 760, 460, [[0, 0], [0.05, 0.45], [1.3, 0.4], [2.4, 0]], { rate: 6.5, depth: 0.62 }, 0.42);
        layer(0, 1.8, 'bp', 4.2, 1500, 820, [[0, 0], [0.06, 0.13], [1.0, 0.1], [1.8, 0]], null, 0.42);
        layer(0, 1.4, 'hp', 2.0, 2600, 2900, [[0, 0], [0.04, 0.035], [0.8, 0.025], [1.4, 0]], null, 0.42);
        tone(1250, 0.05, 'sine', 0.16, 2.62);
        tone(980, 0.05, 'sine', 0.13, 2.85);
        tone(1400, 0.05, 'sine', 0.10, 3.05);
      },
      // 蹲便冲水 v3.1：刺耳的高频水柱层大幅收窄压低（Q 3.0、峰值减半），整体更闷更柔和
      flushS: function () {
        layer(0, 1.4, 'hp', 3.0, 950, 1150, [[0, 0], [0.025, 0.2], [0.6, 0.14], [1.4, 0]], null, 0.42);
        layer(0, 1.2, 'lp', 1.5, 140, 105, [[0, 0], [0.05, 0.3], [1.2, 0]], null, 0.42);
        layer(0.15, 1.9, 'bp', 4.0, 1250, 850, [[0, 0], [0.08, 0.24], [1.2, 0.17], [1.9, 0]], { rate: 8, depth: 0.4 }, 0.42);
      },
      // 刨砂 v3：Q 收窄让每一拍颗粒更分明（听感是清晰的砂粒不是糊成一片的沙沙）
      dig: function () {
        for (var b = 0; b < 4; b++) {
          var t0 = b * 0.5;
          layer(t0, 0.16, 'bp', 2.6, 2300, 1800, [[0, 0], [0.012, 0.42], [0.16, 0]], null, 0.7);
          for (var k = 0; k < 3; k++) {
            layer(t0 + 0.03 + k * 0.04, 0.03, 'bp', 2.8, 3000, 2700, [[0, 0], [0.005, 0.09], [0.03, 0]], null, 0.7);
          }
        }
        for (var k2 = 0; k2 < 5; k2++) {
          layer(2.0 + k2 * 0.08, 0.025, 'bp', 3.0, 2600, 2400, [[0, 0], [0.004, 0.07], [0.025, 0]], null, 0.7);
        }
      },
      // 提醒槽到点：闹钟式「滴滴滴」三连音
      remind: function () {
        tone(1200, 0.09, 'sine', 0.055);
        tone(1200, 0.09, 'sine', 0.055, 0.18);
        tone(1200, 0.09, 'sine', 0.055, 0.36);
      },
      // 蹲坑里程碑（5 分钟、10 分钟…）：干净一声「叮」，比提醒音高、更短促
      chime: function () { tone(1568, 0.08, 'sine', 0.045); }
    };
  })();

  function start(resumeSec) {
    if (!resumeSec) sfx.start();
    state.running = true;
    state.sec = Math.max(0, Math.round(resumeSec || 0));
    state.startAt = Date.now() - state.sec * 1000;
    state.seatRun = state.seat;
    receipt.classList.remove('on', 'gone');
    scrim.classList.remove('on');
    pinWrap.classList.add('hide');
    strip.classList.remove('cut');
    toolsEl.classList.add('locked');
    seatBtn.disabled = true; // 真禁用：坑位是整个演出的一部分，中途换器具会把特效和水声怼错地方
    btnMain.disabled = false;
    document.body.classList.remove('is-finale');
    var catEl = document.getElementById('cat');
    catEl.classList.add('on', 'hop');
    setTimeout(function () { catEl.classList.remove('hop'); }, 600);
    renderCat(true);
    resetPaperRules();
    btnMain.textContent = '起来了 · 结算';
    btnMain.classList.add('is-stop');
    btnMain.classList.remove('is-save');
    clearInterval(state.timer);
    state.timer = setInterval(function () {
      state.sec = Math.max(0, Math.round((Date.now() - state.startAt) / 1000));
      renderPaper();
      renderCat();
      syncRankChip();
      syncDock();
      // 热敏纸吐新行：猫点一下头表示「听到了」（不抢戏，半秒完事）
      if (state.sec > 0 && state.sec % 60 === 0 && !finaleOn) {
        catEl.classList.remove('notice');
        void catEl.offsetWidth;
        catEl.classList.add('notice');
        setTimeout(function () { catEl.classList.remove('notice'); }, 650);
      }
      if (MILESTONES[state.sec]) {
        var mk = MILESTONES[state.sec];
        sfx.chime();
        bubble(mk[1], pick(mk[0], CAT[mk[0]]), true);
      }
    }, 1000);
    persist();
    renderPaper();
    syncDock(true);
  }

  // 结束演出：马桶/蹲坑 → 跳上水箱按冲水（吓一跳），猫砂盆 → 刨砂掩埋现场。
  // 演完 1.5 秒再撕票出结算单。
  var finaleOn = false;
  var busyT = 0; // 冲水后半程换文案的定时器（甩尾巴那一刻）
  var finaleT = 0;
  function playFinale(done) {
    var seatId = SEATS[state.seatRun].id;
    var kind = seatId === 'litter' ? 'dig' : 'flush';
    var catEl = document.getElementById('cat');
    catPose = -9;
    // 真猫精简兼容：跳过伸懒腰和甩尾巴两个加戏节拍，直接进正戏
    var fancy = !state.usePhoto;
    if (fancy) {
      // 开场先伸个懒腰（手绘猫专属），650ms 后进正戏
      catEl.innerHTML = catSvg(8);
    } else {
      // 真猫：结算这一刻鼠标在技能窗口里、不在桌宠身上，正好现抓一张自然状态
      // 的 current 上镜。先删旧缓存再 force——不然等待轮询会立刻命中旧图
      //（主程序换宠后尤甚），新图还没到戏就开演了
      delete catShots.current;
      grabCat('current', true);
    }
    function act() {
      var p = kind === 'dig' ? 6 : 5;
      if (state.usePhoto) {
        // current 没赶上（抓拍管线偶尔慢）就用 happy 兜底——happy 有门闸轮拍保 fresh，
        // 同一只猫，只是表情普通些；两者都没有才退手绘
        var s = shotFor('current');
        if (!(s && s.ok)) s = shotFor('happy');
        if (s && s.ok) {
          catEl.innerHTML = '<img class="cat-real" alt="">';
          catEl.firstChild.src = s.img.src;
        } else {
          catEl.innerHTML = catSvg(p);
        }
      } else {
        catEl.innerHTML = catSvg(p);
      }
      if (kind === 'dig') {
        var fxd = document.getElementById('fx-dig');
        if (fxd) fxd.classList.add('on');
        sfx.dig();
      } else {
        // 先跳上水箱盖（马桶/蹲便水箱位置差不多），再低头按冲水钮。
        // 真猫照片不会跳上去（`up` 是手绘猫的站位），留在座圈上抖一下就行
        if (!state.usePhoto) catEl.classList.add('up');
        catEl.classList.add('hop');
        setTimeout(function () { catEl.classList.remove('hop'); }, 620);
        var fx = document.getElementById(seatId === 'toilet' ? 'fx-flush' : 'fx-flush-s');
        setTimeout(function () {
          if (fx) fx.classList.add('on');
          // 马桶/蹲便各用各的冲水声（v2 降噪版）
          if (seatId === 'toilet') sfx.flush(); else sfx.flushS();
          // 猫怕水声：冲到一半吓一跳
          setTimeout(function () { catEl.classList.add('hop'); }, 900);
          setTimeout(function () { catEl.classList.remove('hop'); }, 1420);
          // 冲完甩甩尾巴上的水：手绘换甩尾姿势；真猫对现抓照片直接摇头（CSS 开放了 img）
          setTimeout(function () {
            if (!state.usePhoto) catEl.innerHTML = catSvg(9);
            catEl.classList.add('fx-shake');
          }, 1500);
        }, 700);
      }
    }
    // 冲水/埋砂这几秒的话都放进猫头顶那颗气泡：标题是猫的吐槽，副题沿用原来的器具旁白。
    // 既然不用底部按钮说话了，那块按钮就整块淡出，同一件事不在画面里说两遍
    var fin = CAT.finale[kind];
    var finaleMs = fancy ? 4400 : 3400;
    var busyPool = kind === 'dig'
      ? ['砂子有点扎脚…', '扒拉扒拉，再扒拉…', '一爪一爪，铺平整…', '这活儿真费爪子…',
         '埋严实点，别留味儿…', '左三爪，右三爪…', '我这算给自己修工事…', '砂子，你给我听话…']
      : ['水声一来，腿都软了…', '坐稳了，别被冲走…', '这漩涡也太大了吧…', '爪子扒紧，稳住…',
         '好家伙，这是要起航吗…', '冲就冲，别溅我一身…', '我宣布，现场已被淹没…', '水啊，你轻点…'];
    var busyLine2 = kind === 'dig'
      ? ['拍拍爪子上的砂…', '手艺人，收工前得净手…', '砂抖干净，别带上床…', '爪缝里全是砂，服了…']
      : ['甩甩尾巴上的水…', '毛都湿了，回去得舔半天…', '等我抖一抖，别靠太近…', '这水花，值回票价…'];
    var line1 = pickFresh('busy-' + kind, busyPool, state.busyPrev);
    bubble(line1, kind === 'dig' ? '沙沙沙 · 正在埋砂' : '哗啦啦 · 正在冲水');
    // 这句落盘：窗口每次都是重建的，内存记不住上一轮，只能靠存档避开「怎么又是这句」
    state.busyPrev = line1;
    persist();
    clearTimeout(busyT);
    busyT = setTimeout(function () {
      if (!finaleOn || receipt.classList.contains('on')) return;
      bubble(pickFresh('busy2-' + kind, busyLine2, ''), pick('fins2-' + kind, fin.s));
    }, Math.round(finaleMs * 0.62));
    if (fancy) setTimeout(act, 650);
    else {
      // 真猫：等结算时现抓的 current 到货再上镜（缓存里已删旧图，只会等到新的；
      // 最多等 1.6s，还没到就 happy 兜底开演）
      var waited = 0;
      (function waitAct() {
        var s = shotFor('current');
        if ((s && s.ok) || waited >= 1600) act();
        else { waited += 80; setTimeout(waitAct, 80); }
      })();
    }
    finaleT = setTimeout(function () {
      catEl.classList.remove('hop', 'up', 'fx-shake');
      var a = document.getElementById('fx-flush');
      var b = document.getElementById('fx-flush-s');
      var c = document.getElementById('fx-dig');
      if (a) a.classList.remove('on');
      if (b) b.classList.remove('on');
      if (c) c.classList.remove('on');
      catPose = -1;
      finaleOn = false;
      bubbleEl.classList.remove('on'); // 演出的话收掉，接下来是小票
      renderCat(true); // 冲完水别坐回座圈：猫当场跳下器具，走回旁边的待机位
      // 按钮区先不回来——等小票真正弹出那一刻再一起淡入，中间不留空窗
      done();
    }, fancy ? 4400 : 3400);
  }

  function settle() {
    clearInterval(state.timer);
    state.running = false;
    var sec = state.sec;
    var best = 0;
    for (var i = 0; i < state.records.length; i++) {
      if (state.records[i].d > best) best = state.records[i].d;
    }
    state.bestBefore = best;
    state.maxed = sec > best;
    state.lastSec = sec;
    state.total += 1;
    for (var si = 0; si < state.slotDone.length; si++) {
      if (!state.slotDone[si]) { state.slotDone[si] = 1; break; }
    }
    var t = nowHHMM();
    state.records.push({ t: t, d: sec, seat: state.seatRun, size: state.size, day: 0 });
    recalcToday();
    persist();
    renderHeader();
    syncDock(true);

    // 冲水/埋砂这几秒：底部按钮整块淡出（这几秒的话改由猫头顶气泡说，同一件事不说两遍），
    // 坑位也真禁用——演出演的就是这一个器具，中途换马桶会把特效和水声怼到别处
    if (finaleOn) return;
    finaleOn = true;
    btnMain.disabled = true;
    btnMain.classList.remove('is-stop');
    seatBtn.disabled = true;
    document.body.classList.add('is-finale');
    playFinale(function () {
      strip.classList.add('cut');

      fillReceipt(sec, t);
      receipt.classList.toggle('record', state.maxed);
      setTimeout(function () {
        // 按钮区跟小票同一刻回来：先把字换成「收下这张票」再淡入，
        // 否则淡入的头一帧还挂着「起来了 · 结算」
        btnMain.textContent = '收下这张票';
        btnMain.disabled = false;
        btnMain.classList.remove('is-stop');
        btnMain.classList.add('is-save');
        receipt.classList.add('on');
        scrim.classList.add('on');
        pinWrap.classList.add('hide');
        document.getElementById('ticket-acts').classList.add('on');
        clearTimeout(busyT);
        document.body.classList.remove('is-finale');
      }, 250);
      setTimeout(function () {
        strip.classList.remove('cut');
        renderPaper();
      }, 720);
    });
  }

  function collapse() {
    disarmDrop();
    clearTimeout(busyT); // 掐演出时别让后半程那句文案再冒出来
    // 演出没演完就点了收票：掐掉演出，直接进入收票流程
    if (finaleOn) {
      clearTimeout(finaleT);
      finaleOn = false;
      var fxIds = ['fx-flush', 'fx-flush-s', 'fx-dig'];
      for (var fi = 0; fi < fxIds.length; fi++) {
        var el = document.getElementById(fxIds[fi]);
        if (el) el.classList.remove('on');
      }
      document.getElementById('cat').classList.remove('hop', 'up');
      catPose = -1;
      clearTimeout(bubble._t);
      bubbleEl.classList.remove('on');
      document.body.classList.remove('is-finale');
    }
    receipt.classList.add('gone');
    scrim.classList.remove('on');
    document.getElementById('ticket-acts').classList.remove('on');
    var hitGoal = state.today >= state.goal;
    var maxed = state.maxed;
    var sec = state.lastSec;
    var before = state.bestBefore;
    setTimeout(function () {
      receipt.classList.remove('on', 'gone', 'record');
      pinWrap.classList.remove('hide');
      reset();
      if (maxed) { sfx.record(); bubble('新纪录 ' + durCN(sec), pick('rec', CAT.record) + ' 上次 ' + durCN(before)); }
      else if (hitGoal) { bubble('今天 ' + state.today + '/' + state.goal, pick('goal', CAT.goal)); }
      else toast('收进票夹了');
    }, 460);
  }

  // 丢掉这张票：撤掉刚记录的这条（次数、蹲点勾选都回滚），不留图
  function discard() {
    receipt.classList.remove('record');
    var last = state.records.pop();
    if (last) {
      state.total = Math.max(0, state.total - 1);
      recalcToday();
      persist();
    }
    for (var i = state.slotDone.length - 1; i >= 0; i--) {
      if (state.slotDone[i]) { state.slotDone[i] = 0; break; }
    }
    renderHeader();
    syncDock(true);
    receipt.classList.add('gone');
    scrim.classList.remove('on');
    document.getElementById('ticket-acts').classList.remove('on');
    setTimeout(function () {
      receipt.classList.remove('on', 'gone', 'record');
      pinWrap.classList.remove('hide');
      reset();
      toast('这张票丢了 · 没进票夹');
    }, 460);
  }

  function reset() {
    disarmDrop();
    resetAct(btnBrag);
    resetAct(btnSaveTk);
    spClock.textContent = '00:00';
    spClock.classList.add('idle');
    spMeta.innerHTML = SEATS[state.seat].name + '<i>·</i>第 ' + (state.today + 1) + ' 次';
    renderPaper();
    btnMain.textContent = '开始蹲';
    btnMain.disabled = false;
    clearTimeout(busyT);
    btnMain.classList.remove('is-save', 'is-stop');
    document.body.classList.remove('is-finale');
    seatBtn.disabled = false;
    toolsEl.classList.remove('locked');
    document.getElementById('ticket-acts').classList.remove('on');
    // 产量不记上次选择：每趟新票默认 1 个💩，想改在小票上现点
    state.size = 1;
    syncReceiptSize();
    document.getElementById('cat').classList.remove('on', 'up');
    renderCat(true);
    renderSlots();
  }

  function syncReceiptSize() {
    var bs = document.querySelectorAll('#rc-size .rc-sz');
    for (var i = 0; i < bs.length; i++) {
      bs[i].classList.toggle('on', parseInt(bs[i].dataset.s, 10) === state.size);
    }
  }

  // 产量：直接在小票「本次产量」那一行点选
  document.getElementById('rc-size').addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('.rc-sz') : null;
    if (!b) return;
    state.size = parseInt(b.dataset.s, 10);
    syncReceiptSize();
    document.getElementById('rc-note').textContent = noteOf(state.lastSec, state.size);
    var last = state.records[state.records.length - 1];
    if (last) last.size = state.size;
  });

  // 主按钮：开始 → 结算 → 收起。冲水演出中小票还没出来时点了不响应（别打断
  // 演出也别误开新蹲坑）；小票出来后随时可以收票（收尾演出直接掐掉）
  btnMain.addEventListener('click', function () {
    if (finaleOn && !receipt.classList.contains('on')) return;
    if (state.running) { settle(); return; }
    if (btnMain.classList.contains('is-save')) { collapse(); return; }
    start();
  });

  // ---- 结算小票的三个出口 ----
  // 沙箱没有「把 DOM 截成图」的接口，所以小票和长图都是 canvas 一笔一笔画出来的：
  //   炫耀战绩 = image.copyPng（只进剪贴板，不落文件）
  //   存图到桌面 = image.savePng
  //   丢掉这张票 = 记录回滚，什么都不留
  var FONT = '-apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif';
  var MONO = 'ui-monospace, SFMono-Regular, Menlo, Consolas, "Courier New", monospace';
  var C = {
    ink: '#2b2823', ink2: '#6f685c', ink3: '#a49b8a', line: '#d9d1bd',
    paper: '#fdfaf1', edge: '#cfc6b0', coral: '#c2503c', mint: '#2f8a6f', gold: '#d0a850'
  };

  function newCanvas(w, h) {
    var c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }
  function txtOf(id) {
    var el = document.getElementById(id);
    return el ? el.textContent.replace(/\s+/g, ' ').trim() : '';
  }
  function wrapText(ctx, text, maxW) {
    var lines = [], line = '';
    for (var i = 0; i < text.length; i++) {
      var ch = text.charAt(i);
      if (ch === '\n') { lines.push(line); line = ''; continue; }
      if (line && ctx.measureText(line + ch).width > maxW) { lines.push(line); line = ch; }
      else line += ch;
    }
    if (line) lines.push(line);
    return lines.length ? lines : [''];
  }
  function drawDashes(ctx, x1, x2, y, color) {
    ctx.save();
    ctx.strokeStyle = color || C.line;
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(x1, y);
    ctx.lineTo(x2, y);
    ctx.stroke();
    ctx.restore();
  }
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
  // 票据底边的锯齿：像热敏纸撕下来的那道口子
  function paperPath(ctx, x, y, w, h, tooth) {
    var yy = y;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + w, y);
    ctx.lineTo(x + w, y + h - tooth);
    var steps = Math.round(w / (tooth * 2));
    for (var i = steps; i >= 0; i--) {
      var px = x + (w / steps) * i;
      var py = (i % 2 === 0) ? y + h : y + h - tooth;
      ctx.lineTo(px, py);
    }
    ctx.lineTo(x, y);
    ctx.closePath();
  }

  function ticketName() {
    var d = new Date();
    return 'KuroCat-Potty-' + d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate()) + '-' + pad2(d.getHours()) + pad2(d.getMinutes()) + '.png';
  }

  // 小票：460 逻辑宽，2 倍图输出
  function ticketPng() {
    var isRecord = receipt.classList.contains('record');
    var title = txtOf('rc-title') || '如厕结算单';
    var place = txtOf('rc-place') || '公司 · 马桶';
    var order = txtOf('rc-order') || '1 次';
    var dur = txtOf('rc-dur') || '00:00';
    var pay = txtOf('rc-pay') || '—';
    var rank = txtOf('rc-rank') || '新手蹲';
    var rankNext = txtOf('rc-rank-next') || '';
    var when = txtOf('rc-time') || '';
    var note = txtOf('rc-note') || '';
    var sec = state.lastSec || 0;
    var size = state.size;
    var W = 460, PAD = 30, IW = W - PAD * 2;

    var tkPose = ticketPose();
    var hasCat = hasTicketPhoto(tkPose);
    var noteX = PAD + (hasCat ? 58 : 0);
    var probe = newCanvas(10, 10).getContext('2d');
    probe.font = '13px ' + FONT;
    var noteLines = wrapText(probe, note, IW - 6 - (hasCat ? 58 : 0));
    probe.font = '11px ' + FONT;
    var rankNextLines = wrapText(probe, rankNext, IW - 44);

    var H = 34                      // 顶部留白（新纪录缎带）
      + 22                          // 品牌
      + 30                          // 标题
      + 22 + 12                     // 时间 + 虚线
      + 27 * 3                      // 位置 / 今日第 / 时长
      + 27 + 27 + 34                // 产量 / 带薪 / 腿麻
      + 86                          // 段位框
      + 18 + 18 + noteLines.length * 22 + 14
      + 34 + 18 + 18 + 30;          // 条码 / 编号 / 页脚 / 底部
    H = Math.round(H);

    var scale = 2;
    var cv = newCanvas(W * scale, H * scale);
    var ctx = cv.getContext('2d');
    ctx.scale(scale, scale);

    // 纸面
    ctx.save();
    ctx.shadowColor = 'rgba(80,64,40,0.16)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 3;
    ctx.fillStyle = C.paper;
    paperPath(ctx, 0.5, 0.5, W - 1, H - 1, 8);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = C.edge;
    ctx.lineWidth = 1;
    paperPath(ctx, 0.5, 0.5, W - 1, H - 1, 8);
    ctx.stroke();

    // 破纪录：金边 + 缎带
    if (isRecord) {
      ctx.strokeStyle = C.gold;
      ctx.lineWidth = 2;
      roundRect(ctx, 8, 8, W - 16, H - 20, 3);
      ctx.stroke();
      ctx.fillStyle = C.gold;
      roundRect(ctx, W / 2 - 32, 0, 64, 20, 0);
      ctx.fill();
      ctx.fillStyle = '#fffdf5';
      ctx.font = '600 11px ' + FONT;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('新纪录', W / 2, 10.5);
    }

    var y = 34;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = C.ink3;
    ctx.font = '600 11px ' + MONO;
    ctx.fillText('KUROCAT · W.C.', W / 2, y + 8);
    y += 22;

    ctx.fillStyle = C.ink;
    ctx.font = '700 21px ' + FONT;
    ctx.fillText(title, W / 2, y + 16);
    y += 30;

    ctx.fillStyle = C.ink3;
    ctx.font = '11px ' + MONO;
    ctx.fillText(when, W / 2, y + 10);
    y += 22;

    drawDashes(ctx, PAD, W - PAD, y);
    y += 12;

    // 信息行
    function row(label, value, opts) {
      var o = opts || {};
      ctx.textAlign = 'left';
      ctx.font = (o.big ? '600 12px ' : '12px ') + FONT;
      ctx.fillStyle = C.ink2;
      ctx.fillText(label, PAD, y + 14);
      ctx.textAlign = 'right';
      ctx.font = (o.big ? '700 17px ' : '600 13px ') + (o.mono ? MONO : FONT);
      ctx.fillStyle = o.coral ? C.coral : C.ink;
      ctx.fillText(value, W - PAD, y + (o.big ? 15 : 14));
      y += o.h || 27;
    }
    row('位置', place);
    row('今日第', order);
    row('本次时长', dur, { big: true });
    // 产量：小票上只印这一单选中的那档，四个格子是挑选时的交互，不该印到票据上
    ctx.textAlign = 'left';
    ctx.font = '12px ' + FONT;
    ctx.fillStyle = C.ink2;
    ctx.fillText('本次产量', PAD, y + 14);
    ctx.textAlign = 'right';
    ctx.fillStyle = C.ink;
    ctx.font = '600 15px ' + FONT;
    ctx.fillText(SZ_NAME[size], W - PAD, y + 16);
    y += 27;
    row('本次带薪', pay, { coral: state.place === 0 });
    // 腿麻指数
    ctx.textAlign = 'left';
    ctx.font = '12px ' + FONT;
    ctx.fillStyle = C.ink2;
    ctx.fillText('本次腿麻指数', PAD, y + 14);
    var nb = numbOf(sec);
    var bx = W - PAD;
    ctx.textAlign = 'right';
    ctx.font = '600 12px ' + FONT;
    ctx.fillStyle = C.ink;
    ctx.fillText(nb[1], bx, y + 14);
    var tw = ctx.measureText(nb[1]).width;
    bx -= tw + 8;
    for (var b = 3; b >= 0; b--) {
      bx -= 7;
      ctx.fillStyle = b < nb[0] ? C.coral : '#e9dfca';
      ctx.fillRect(bx, y + 6, 5, 9);
      bx -= 2;
    }
    y += 34;

    // 段位框
    roundRect(ctx, PAD - 8, y, IW + 16, 70, 8);
    ctx.fillStyle = 'rgba(233,223,202,0.35)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(214,201,177,0.9)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.textAlign = 'left';
    ctx.font = '11px ' + FONT;
    ctx.fillStyle = C.ink3;
    ctx.fillText('段位', PAD, y + 18);
    ctx.textAlign = 'right';
    ctx.font = '700 14px ' + FONT;
    ctx.fillStyle = C.ink;
    ctx.fillText(rank, W - PAD, y + 19);
    // 进度条
    var barY = y + 30, barW = IW, fill = 0;
    var fillEl = document.getElementById('rc-rank-fill');
    if (fillEl) fill = parseFloat(fillEl.style.width) || 0;
    ctx.fillStyle = '#e9dfca';
    roundRect(ctx, PAD, barY, barW, 5, 3);
    ctx.fill();
    if (fill > 0) {
      ctx.fillStyle = C.coral;
      roundRect(ctx, PAD, barY, Math.max(5, barW * Math.min(1, fill / 100)), 5, 3);
      ctx.fill();
    }
    ctx.textAlign = 'left';
    ctx.font = '11px ' + FONT;
    ctx.fillStyle = C.ink3;
    for (var rl = 0; rl < rankNextLines.length; rl++) {
      ctx.fillText(rankNextLines[rl], PAD, y + 50 + rl * 14);
    }
    y += 78 + 8;

    drawDashes(ctx, PAD, W - PAD, y);
    y += 18;
    if (hasCat) drawCatBadge(ctx, PAD + 22, y + 20, 22, tkPose, state.maxed ? '🎉' : '');
    ctx.textAlign = 'left';
    ctx.font = '11px ' + FONT;
    ctx.fillStyle = C.ink3;
    ctx.fillText('猫猫评语', noteX, y + 2);
    y += 18;
    ctx.font = '13px ' + FONT;
    ctx.fillStyle = C.ink2;
    for (var nl = 0; nl < noteLines.length; nl++) {
      ctx.fillText(noteLines[nl], noteX, y + nl * 22);
    }
    y += noteLines.length * 22 + 14;

    // 条码（按记录时间生成，纯装饰）
    var seed = 0;
    for (var ci = 0; ci < when.length; ci++) seed = (seed * 31 + when.charCodeAt(ci)) % 9973;
    var bxx = PAD;
    ctx.fillStyle = C.ink;
    while (bxx < W - PAD) {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      var bw = 1 + (seed % 3);
      ctx.fillRect(bxx, y, bw, 26);
      bxx += bw + 2 + (seed % 2) * 2;
    }
    y += 34;
    ctx.textAlign = 'center';
    ctx.font = '10px ' + MONO;
    ctx.fillStyle = C.ink3;
    ctx.fillText('KCS-POTTY-BUDDY / ' + (when.split(' ')[0] || '').replace(/-/g, ''), W / 2, y + 8);
    y += 18;
    ctx.font = '10px ' + FONT;
    ctx.fillStyle = '#b6ad9c';
    ctx.fillText('纯玩笑换算 · 不涉及任何真实支付', W / 2, y + 6);

    return cv.toDataURL('image/png');
  }
  // 点完短暂换个词（已复制 / 已存好），1.8s 回到原标签
  function flash(btn, txt) {
    var label = btn.querySelector('span');
    if (!btn.dataset.raw) btn.dataset.raw = label.textContent;
    btn.classList.add('done');
    label.textContent = txt;
    clearTimeout(btn._t);
    btn._t = setTimeout(function () { resetAct(btn); }, 1800);
  }
  function resetAct(btn) {
    if (!btn) return;
    clearTimeout(btn._t);
    btn.classList.remove('done');
    if (btn.dataset.raw) btn.querySelector('span').textContent = btn.dataset.raw;
  }
  var btnBrag = document.getElementById('btn-brag');
  var btnSaveTk = document.getElementById('btn-save-tk');

  btnBrag.addEventListener('click', function () {
    grabCat(ticketPose()).then(function () {
      var url;
      try { url = ticketPng(); } catch (e) { toast('票没画出来，再点一次'); return; }
      if (api && api.image && api.image.copyPng) {
        api.image.copyPng(url).then(function () {
          flash(btnBrag, '已复制');
          toast('票已复制 · 去聊天窗粘贴');
        }).catch(function () { toast('没复制成，再点一次'); });
      } else {
        flash(btnBrag, '已复制');
        toast('预览模式下剪贴板不可用');
      }
    });
  });
  btnSaveTk.addEventListener('click', function () {
    grabCat(ticketPose()).then(function () {
      var url;
      try { url = ticketPng(); } catch (e) { toast('票没画出来，再点一次'); return; }
    if (api && api.image && api.image.savePng) {
      api.image.savePng(url, ticketName()).then(function (res) {
        flash(btnSaveTk, '已存好');
        toast(res && res.path ? '存在桌面了 · ' + res.path : '已存到桌面 · ' + ticketName());
      }).catch(function () { toast('没存成，再点一次'); });
    } else {
      flash(btnSaveTk, '已存好');
      toast('预览模式：' + ticketName());
    }
    });
  });
  var dropTimer = 0;
  var btnDrop = document.getElementById('btn-drop');
  var btnDropTxt = btnDrop.querySelector('span');
  function disarmDrop() {
    clearTimeout(dropTimer);
    if (!btnDrop) return;
    dropTimer = 0;
    btnDrop.classList.remove('arm');
    btnDropTxt.textContent = '丢掉这张票';
  }
  btnDrop.addEventListener('click', function () {
    if (!dropTimer) {
      btnDrop.classList.add('arm');
      btnDropTxt.textContent = '真的丢掉？';
      dropTimer = setTimeout(disarmDrop, 2600);
      return;
    }
    disarmDrop();
    discard();
  });

  document.getElementById('seat-btn').addEventListener('click', function () {
    if (state.running) { toast('蹲着的时候别换'); return; }
    if (finaleOn) { toast('等这趟冲完再换'); return; } // 按钮已 disabled，这层只兜键盘/边角情况
    state.seat = (state.seat + 1) % SEATS.length;
    renderSeats();
  });

  // ---- 票夹：按天分组、可展开，点单条看那张票 ----
  var openDays = { 0: true };
  var openCab = false;

  function dateObj(day) {
    var d = new Date();
    d.setDate(d.getDate() - day);
    return d;
  }
  function mdText(d) { return pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function dayLabel(day) {
    if (day === 0) return '今天 ' + mdText(dateObj(0));
    if (day === 1) return '昨天 ' + mdText(dateObj(1));
    return mdText(dateObj(day));
  }
  var pendingDel = null;
  var currentRo = null;

  // 中文时长：卡片上"6 小时 43 分"比"6h43"直白，不用再挂一个"一起蹲的"的小尾巴
  function hhmmCN(sec) {
    var h = Math.floor(sec / 3600), m = Math.round(sec % 3600 / 60);
    if (m >= 60) { h += 1; m = 0; }
    if (h && m) return h + ' 小时 ' + m + ' 分';
    if (h) return h + ' 小时';
    return m + ' 分';
  }
  // 单次时长：小票、流水单上写「12 分 27 秒」，比 12:27 不含糊（旁边就有 22:19 这种钟点）
  function durCN(sec) {
    sec = Math.max(0, Math.round(sec));
    var h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60;
    if (h) return h + ' 小时 ' + pad(m) + ' 分';
    return m + ' 分 ' + pad(s) + ' 秒';
  }
  // 表格里要挤一列，去掉空格：8分06秒
  function durTight(sec) { return durCN(sec).replace(/ /g, ''); }
  // 日/周汇总的时长：不到 60 分就写分钟，过了就写「1 小时 12 分」
  function minCN(m) {
    m = Math.max(0, Math.round(m));
    return m >= 60 ? Math.floor(m / 60) + ' 小时 ' + pad(m % 60) + ' 分' : m + ' 分';
  }
  function spanText(sec) { return minCN(Math.round(sec / 60)); }
  function dateOf(day) {
    var d = dateObj(day);
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }
  function dayRecs(day) {
    var out = [];
    for (var i = 0; i < state.records.length; i++) if (state.records[i].day === day) out.push(state.records[i]);
    return out;
  }
  function dayOrder(maxDay) {
    var order = [], seen = {};
    var cap = typeof maxDay === 'number' ? maxDay : 6;
    for (var i = 0; i < state.records.length; i++) {
      var d = state.records[i].day;
      if (d > cap || seen[d]) continue;
      seen[d] = 1;
      order.push(d);
    }
    order.sort(function (a, b) { return a - b; });
    return order;
  }
  // 柜子里：更早的那些天（day > 6），从近往远排
  function oldOrder() {
    var order = [], seen = {};
    for (var i = 0; i < state.records.length; i++) {
      var d = state.records[i].day;
      if (d <= 6 || seen[d]) continue;
      seen[d] = 1;
      order.push(d);
    }
    order.sort(function (a, b) { return a - b; });
    return order;
  }
  function oldCount() {
    var n = 0;
    for (var i = 0; i < state.records.length; i++) if (state.records[i].day > 6) n++;
    return n;
  }

  function dayBlock(day, isOld) {
    var list = dayRecs(day).slice().reverse();
    var sum = 0;
    for (var j = 0; j < list.length; j++) sum += list[j].d;
    var open = !!openDays[day];
    var out = '<div class="lg-day' + (open ? ' open' : '') + (isOld ? ' old' : '') + '" data-day="' + day + '">'
      + '<i class="lg-cv"></i><b>' + dayLabel(day) + '</b>'
      + '<span>' + (open ? '收起' : list.length + ' 次 · ' + spanText(sum)) + '</span></div>';
    if (!open) return out;
    for (var m = 0; m < list.length; m++) {
      var r = list[m];
      if (pendingDel && pendingDel.day === day && pendingDel.t === r.t) {
        out += '<div class="lg-row ask" data-day="' + day + '" data-t="' + r.t + '">'
          + '<span class="lg-ask-k">删掉 ' + r.t + ' 这条？</span>'
          + '<button type="button" class="lg-yes">删掉</button>'
          + '<button type="button" class="lg-no">算了</button></div>';
        continue;
      }
      out += '<button type="button" class="lg-row" data-day="' + day + '" data-t="' + r.t + '">'
        + '<span class="lg-t">' + r.t + '</span>'
        + '<span class="lg-d">' + durTight(r.d) + '</span>'
        + '<span class="lg-z' + (r.size === 0 ? ' none' : '') + '">' + SZ_NAME[r.size] + '</span>'
        + '<span class="lg-s">' + SEATS[r.seat].name + '</span>'
        + '<i class="lg-del" title="删掉这条">×</i></button>';
    }
    return out;
  }

  function renderLedger() {
    var body = document.getElementById('ledger-body');
    var order = dayOrder(6);
    var old = oldOrder();
    document.getElementById('lg-rank').textContent = lifeRankName();
    document.getElementById('lg-tot').textContent = state.total + ' 次 · ' + hhmmCN(state.lifeSec);
    document.getElementById('lg-cards').innerHTML = renderWeekCard() + renderLifeCards();

    if (!order.length && !old.length) {
      body.innerHTML = '<div class="lg-empty"><b>' + pick('emp', CAT.empty) + '</b>蹲完第一次，这里就会攒起来</div>';
      return;
    }

    var out = '';
    for (var g = 0; g < order.length; g++) out += dayBlock(order[g], false);
    if (old.length) {
      out += '<button type="button" class="lg-cab' + (openCab ? ' open' : '') + '" id="lg-cab">'
        + '<i class="lg-cv"></i>更早的 ' + old.length + ' 天 · ' + oldCount() + ' 次，收在柜子里'
        + '<span>' + (openCab ? '收起' : '翻一翻') + '</span></button>';
      if (openCab) {
        out += '<div class="lg-cab-body">';
        for (var q = 0; q < old.length; q++) out += dayBlock(old[q], true);
        out += '</div>';
      }
    }
    body.innerHTML = out;
  }

  // 一起蹲过（原「陪伴账」）+ 厕所基金
  function renderLifeCards() {
    if (!state.total) return '';
    var pay = lifePayNum();
    var cups = Math.floor(pay / 22);
    var left = Math.max(0, 400 - pay);
    var sleep = catSleptTimes();
    return '<div class="lg-card"><div class="k">一起蹲过</div>'
      + '<div class="v">' + hhmmCN(state.lifeSec) + '</div>'
      + '<div class="s">' + (sleep ? '其中 ' + sleep + ' 次它先睡着了' : '它全程都醒着') + '</div></div>'
      + '<div class="lg-card"><div class="k">厕所基金</div>'
      + '<div class="v">¥' + Math.round(pay) + '</div>'
      + '<div class="s">' + (cups ? '够 ' + cups + ' 杯美式，' : '还换不到一杯，')
      + (left > 0 ? '差 ¥' + Math.round(left) + ' 吃火锅' : '火锅也够了，别装了') + '</div></div>';
  }

  // 近七天柱（票夹第一张卡）
  // 上周（day 7..13）一共蹲了多少秒，用来做「比上周多/少」的对比
  function lastWeekSec() {
    var sum = 0;
    for (var i = 0; i < state.records.length; i++) {
      var d = state.records[i].day;
      if (d >= 7 && d <= 13) sum += state.records[i].d;
    }
    return sum;
  }

  function renderWeekCard() {
    if (!state.records.length) return '';
    var sums = [], max = 1, week = 0, bars = '';
    for (var d = 6; d >= 0; d--) {
      var sum = 0, list = dayRecs(d);
      for (var i = 0; i < list.length; i++) sum += list[i].d;
      sums.push({ d: d, s: sum });
      week += sum;
      if (sum > max) max = sum;
    }
    for (var k = 0; k < sums.length; k++) {
      var h = sums[k].s ? Math.max(4, Math.round(sums[k].s / max * 28)) : 3;
      bars += '<i' + (sums[k].d === 0 ? ' class="now"' : '') + ' style="height:' + h + 'px"></i>';
    }
    var prev = lastWeekSec();
    var diff = Math.round((week - prev) / 60);
    var cmp = !prev
      ? (week ? '上周还没蹲过' : '还没开始')
      : diff === 0
        ? '和上周一样'
        : (diff > 0 ? '比上周多蹲 ' + minCN(diff) : '比上周少蹲 ' + minCN(-diff));
    return '<div class="lg-card wk-card"><div class="k">近 7 天</div>'
      + '<div class="bars">' + bars + '</div>'
      + '<div class="s"><b>' + spanText(week) + '</b></div>'
      + '<div class="s2">' + cmp + '</div></div>';
  }

  // 单张票（只读）
  var ovTicket = document.getElementById('ov-ticket');
  function deleteRec(day, t) {
    var hit = -1;
    for (var i = 0; i < state.records.length; i++) {
      if (state.records[i].day === day && state.records[i].t === t) { hit = i; break; }
    }
    if (hit < 0) return false;
    var r = state.records.splice(hit, 1)[0];
    state.total = Math.max(0, state.total - 1);
    state.lifeSec = Math.max(0, state.lifeSec - r.d);
    recalcToday();
    persist();
    pendingDel = null;
    renderHeader();
    renderLedger();
    renderStamps();
    toast('删掉了 · ' + dateOf(day).slice(5) + ' ' + r.t + ' 那张票');
    return true;
  }

  function openTicket(day, t) {
    var list = dayRecs(day), rec = null, n = 0;
    for (var i = 0; i < list.length; i++) if (list[i].t === t) { rec = list[i]; n = i + 1; }
    if (!rec) return;
    document.getElementById('ro-title').textContent = state.place === 0 ? '带薪如厕小票' : '如厕小票';
    document.getElementById('ro-time').textContent = dateOf(day) + ' ' + rec.t;
    document.getElementById('ro-place').textContent = PLACES[state.place] + ' · ' + SEATS[rec.seat].name;
    document.getElementById('ro-order').textContent = n + ' 次';
    document.getElementById('ro-dur').textContent = durCN(rec.d);
    document.getElementById('ro-size').textContent = SZ_NAME[rec.size];
    document.getElementById('ro-pay').textContent = payOf(rec.d);
    var nb = numbOf(rec.d), nh = '';
    for (var k = 0; k < 4; k++) nh += '<i class="mb' + (k < nb[0] ? ' on' : '') + '"></i>';
    document.getElementById('ro-numb').innerHTML = nh + '<em>' + nb[1] + '</em>';
    document.getElementById('ro-note').textContent = noteOf(rec.d, rec.size);
    document.getElementById('ro-id').textContent =
      'KCS-' + dateOf(day).replace(/-/g, '') + '-' + rec.t.replace(':', '');
    currentRo = { day: day, t: t };
    disarmRo();
    ovTicket.classList.add('on');
  }

  // 总账长图
  var ovExport = document.getElementById('ov-export');
  function renderExport() {
    var order = dayOrder(6);
    var allSec = 0;
    for (var i = 0; i < state.records.length; i++) allSec += state.records[i].d;

    var bars = '', max = 1, sums = [];
    for (var w = 6; w >= 0; w--) {
      var ss = 0, dl = dayRecs(w);
      for (var j = 0; j < dl.length; j++) ss += dl[j].d;
      sums.push({ d: w, s: ss });
      if (ss > max) max = ss;
    }
    for (var k = 0; k < sums.length; k++) {
      var hh = sums[k].s ? Math.max(8, Math.round(sums[k].s / max * 86)) : 6;
      bars += '<i' + (sums[k].d === 0 ? ' class="now"' : '') + ' style="height:' + hh + 'px"></i>';
    }

    var body = '';
    for (var g = 0; g < order.length; g++) {
      var day = order[g];
      var list = dayRecs(day).slice().reverse();
      var sum = 0;
      for (var m = 0; m < list.length; m++) sum += list[m].d;
      body += '<div class="x-day"><b>' + dayLabel(day) + '</b><span>' + list.length + ' 次 · ' + spanText(sum) + '</span></div>';
      for (var n = 0; n < list.length; n++) {
        var r = list[n];
        body += '<div class="x-row"><span class="t">' + r.t + '</span>'
          + '<span class="d">' + durTight(r.d) + '</span>'
          + '<span class="z">' + SZ_NAME[r.size] + '</span>'
          + '<span class="s">' + SEATS[r.seat].name + '</span></div>';
      }
    }
    var oldD = oldOrder();
    if (oldD.length) {
      body += '<div class="x-more">更早的 ' + oldD.length + ' 天 · ' + oldCount() + ' 次，收在柜子里</div>';
    }

    var st = '', got = 0;
    for (var b = 0; b < BDS.length; b++) {
      var on = BDS[b][3] >= BDS[b][4];
      if (on) got++;
      var hidB = BDS[b][6] === 1 && !on;
      st += '<div class="x-st' + (on ? ' on' : '') + (hidB ? ' hid' : '') + '">' + (hidB ? '?' : BDS[b][0]) + '</div>';
    }

    var lifePay = '¥' + Math.round(state.lifeSec / 3600 * state.wage);
    var lifeTxt = hhmmCN(state.lifeSec);
    document.getElementById('export-sheet').innerHTML =
      '<div class="x-brand">KUROCAT · W.C. · 猫猫蹲坑搭子</div>'
      + '<div class="x-rank">' + lifeRankName() + '</div>'
      + '<div class="x-sub">生涯总账 · 从第一次蹲起算</div>'
      + '<div class="x-sums">'
      + '<div><div class="x-sum-v">' + state.total + '</div><div class="x-sum-k">总次数</div></div>'
      + '<div><div class="x-sum-v' + (lifeTxt.length > 4 ? ' sm' : '') + '">' + lifeTxt + '</div><div class="x-sum-k">总时长</div></div>'
      + '<div><div class="x-sum-v">' + lifePay + '</div><div class="x-sum-k">累计带薪</div></div>'
      + '<div><div class="x-sum-v">' + got + '/' + BDS.length + '</div><div class="x-sum-k">集章</div></div>'
      + '</div>'
      + '<div class="x-bars">' + bars + '</div>'
      + '<div class="x-cards">'
      + '<div><div class="k">一起蹲过</div><div class="v">' + hhmmCN(state.lifeSec) + '</div>'
      + '<div class="s">' + (catSleptTimes() ? '其中 ' + catSleptTimes() + ' 次它先睡着了' : '它全程都醒着') + '</div></div>'
      + '<div><div class="k">厕所基金</div><div class="v">¥' + Math.round(lifePayNum()) + '<em>够 ' + Math.floor(lifePayNum() / 22) + ' 杯美式</em></div>'
      + '<div class="s">' + (lifePayNum() >= 400 ? '够一顿火锅了' : '还差 ¥' + Math.round(400 - lifePayNum()) + ' 够一顿火锅') + '</div></div>'
      + '</div>'
      + '<div class="x-dash"></div>'
      + body
      + '<div class="x-dash"></div>'
      + '<div class="x-stamps">' + st + '</div>'
      + '<div class="x-code">KCS-POTTY-BUDDY / ' + todayISO().replace(/-/g, '') + '</div>'
      + '<div class="x-foot">纯玩笑换算 · 不涉及任何真实支付</div>';
    var sheet = document.getElementById('export-sheet');
    document.getElementById('export-box').style.height = Math.round(sheet.offsetHeight * 0.42) + 'px';
  }
  // 总账长图：1080 逻辑宽，canvas 手绘（沙箱没法直接把 DOM 转成图）
  function ledgerPng() {
    var W = 1080, M = 72, IW = W - M * 2;
    var order = dayOrder(6);
    var list7 = [];
    for (var d = 6; d >= 0; d--) {
      var dl = dayRecs(d), sum = 0;
      for (var j = 0; j < dl.length; j++) sum += dl[j].d;
      list7.push({ day: d, sum: sum, n: dl.length });
    }
    var rowsTotal = 0;
    for (var g = 0; g < order.length; g++) rowsTotal += dayRecs(order[g]).length + 1;
    var oldD = oldOrder();
    var got = 0;
    for (var b = 0; b < BDS.length; b++) if (BDS[b][3] >= BDS[b][4]) got++;

    var H = 96 + 86 + 40 + 150 + 190 + 130 + 46 + rowsTotal * 38
      + (order.length > 1 ? (order.length - 1) * 16 : 0)
      + (oldD.length ? 74 : 0) + 46
      + 300 + 60 + 60 + 120;
    var scale = 1.5;
    var cv = newCanvas(Math.round(W * scale), Math.round(H * scale));
    var ctx = cv.getContext('2d');
    ctx.scale(scale, scale);
    ctx.fillStyle = '#fffdf5';
    ctx.fillRect(0, 0, W, H);

    var y = 96;
    ctx.textAlign = 'center';
    ctx.fillStyle = C.ink3;
    ctx.font = '600 26px ' + MONO;
    ctx.fillText('KUROCAT · W.C. · 猫猫蹲坑搭子', W / 2, y);
    drawCatBadge(ctx, W - M - 30, y - 14, 30, 'happy');
    y += 74;
    ctx.fillStyle = C.ink;
    ctx.font = '700 62px ' + FONT;
    ctx.fillText(lifeRankName(), W / 2, y);
    y += 40;
    ctx.fillStyle = C.ink3;
    ctx.font = '26px ' + FONT;
    ctx.fillText('生涯总账 · 从第一次蹲起算', W / 2, y);
    y += 54;

    // 四格汇总
    var sums = [
      { v: String(state.total), k: '总次数' },
      { v: hhmmCN(state.lifeSec), k: '总时长' },
      { v: '¥' + Math.round(lifePayNum()), k: '累计带薪' },
      { v: got + '/' + BDS.length, k: '集章' }
    ];
    var colW = IW / 4;
    for (var c = 0; c < 4; c++) {
      var cx = M + colW * c + colW / 2;
      ctx.textAlign = 'center';
      ctx.fillStyle = C.ink;
      // 「6 小时 43 分」比「6h43」宽得多，放不下就缩一档，别让它压到隔壁格
      var sumFont = 52;
      ctx.font = '700 ' + sumFont + 'px ' + FONT;
      while (sumFont > 28 && ctx.measureText(sums[c].v).width > colW - 14) {
        sumFont -= 6;
        ctx.font = '700 ' + sumFont + 'px ' + FONT;
      }
      ctx.fillText(sums[c].v, cx, y);
      ctx.fillStyle = C.ink3;
      ctx.font = '24px ' + FONT;
      ctx.fillText(sums[c].k, cx, y + 38);
      if (c) {
        ctx.strokeStyle = 'rgba(207,198,176,0.7)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(M + colW * c, y - 50);
        ctx.lineTo(M + colW * c, y + 26);
        ctx.stroke();
      }
    }
    y += 208;

    // 七天柱
    var maxS = 1;
    for (var q = 0; q < list7.length; q++) if (list7[q].sum > maxS) maxS = list7[q].sum;
    var barW = 56, gapB = Math.round((IW - barW * 7) / 6);
    ctx.strokeStyle = 'rgba(217,209,189,0.85)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(M, y + 1);
    ctx.lineTo(W - M, y + 1);
    ctx.stroke();
    for (var r2 = 0; r2 < list7.length; r2++) {
      var hh2 = list7[r2].sum ? Math.max(16, Math.round(list7[r2].sum / maxS * 148)) : 8;
      var bx = M + r2 * (barW + gapB);
      ctx.fillStyle = list7[r2].day === 0 ? C.coral : '#e2d8c4';
      roundRect(ctx, bx, y - hh2, barW, hh2, 6);
      ctx.fill();
      ctx.fillStyle = C.ink3;
      ctx.font = '20px ' + FONT;
      ctx.textAlign = 'center';
      ctx.fillText(dayLabel(list7[r2].day).replace('今天', '今天').slice(-2), bx + barW / 2, y + 26);
    }
    y += 62;

    // 两张卡
    var cardW = (IW - 24) / 2, cardH = 112;
    for (var k2 = 0; k2 < 2; k2++) {
      var ccx = M + k2 * (cardW + 24);
      roundRect(ctx, ccx, y, cardW, cardH, 14);
      ctx.fillStyle = '#fbf6e9';
      ctx.fill();
      ctx.strokeStyle = '#e6dbc4';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.textAlign = 'left';
      ctx.fillStyle = C.ink3;
      ctx.font = '22px ' + FONT;
      ctx.fillText(k2 === 0 ? '一起蹲过' : '厕所基金', ccx + 22, y + 32);
      ctx.fillStyle = C.ink;
      ctx.font = '700 40px ' + FONT;
      if (k2 === 0) {
        ctx.fillText(hhmmCN(state.lifeSec), ccx + 22, y + 76);
        ctx.fillStyle = C.ink3;
        ctx.font = '20px ' + FONT;
        var sl = catSleptTimes();
        ctx.fillText(sl ? '其中 ' + sl + ' 次它先睡着了' : '它全程都醒着', ccx + 22, y + 102);
      } else {
        ctx.fillText('¥' + Math.round(lifePayNum()), ccx + 22, y + 76);
        ctx.fillStyle = C.ink3;
        ctx.font = '20px ' + FONT;
        var cups = Math.floor(lifePayNum() / 22);
        var rest = Math.max(0, 400 - lifePayNum());
        ctx.font = '19px ' + FONT;
        ctx.fillText((cups ? cups + ' 杯美式 · ' : '') + (rest > 0 ? '差 ¥' + Math.round(rest) + ' 火锅' : '火锅也够了'), ccx + 22, y + 102);
      }
    }
    y += cardH + 40;

    ctx.strokeStyle = '#cfc6b6';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 6]);
    ctx.beginPath(); ctx.moveTo(M, y); ctx.lineTo(W - M, y); ctx.stroke();
    ctx.setLineDash([]);
    y += 42;

    // 逐日
    for (var g2 = 0; g2 < order.length; g2++) {
      var day2 = order[g2];
      var recs = dayRecs(day2).slice().reverse();
      var ssum = 0;
      for (var m2 = 0; m2 < recs.length; m2++) ssum += recs[m2].d;
      if (g2) y += 16;                       // 别让日期标题贴着上一组的最后一行
      ctx.textAlign = 'left';
      ctx.fillStyle = C.ink;
      ctx.font = '600 27px ' + FONT;
      ctx.fillText(dayLabel(day2), M, y);
      ctx.textAlign = 'right';
      ctx.fillStyle = C.ink3;
      ctx.font = '23px ' + FONT;
      ctx.fillText(recs.length + ' 次 · ' + spanText(ssum), W - M, y);
      y += 20;
      ctx.strokeStyle = 'rgba(217,209,189,0.8)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(M, y + 6); ctx.lineTo(W - M, y + 6); ctx.stroke();
      y += 26;
      for (var n2 = 0; n2 < recs.length; n2++) {
        var r3 = recs[n2];
        ctx.textAlign = 'left';
        ctx.fillStyle = C.ink2;
        ctx.font = '24px ' + MONO;
        ctx.fillText(r3.t, M + 6, y);
        ctx.fillStyle = C.ink;
        ctx.font = '600 22px ' + FONT;
        ctx.fillText(durTight(r3.d), M + 126, y);
        ctx.font = '24px ' + FONT;
        ctx.fillText(SZ_NAME[r3.size], M + 250, y);
        ctx.fillStyle = C.ink3;
        ctx.font = '23px ' + FONT;
        ctx.fillText(SEATS[r3.seat].name, M + 386, y);
        y += 38;
      }
    }
    if (oldD.length) {
      roundRect(ctx, M, y - 8, IW, 56, 12);
      ctx.fillStyle = 'rgba(233,223,202,0.45)';
      ctx.fill();
      ctx.setLineDash([6, 5]);
      ctx.strokeStyle = '#d8cdb8';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.textAlign = 'center';
      ctx.fillStyle = C.ink2;
      ctx.font = '24px ' + FONT;
      ctx.fillText('更早的 ' + oldD.length + ' 天 · ' + oldCount() + ' 次，收在柜子里', W / 2, y + 28);
      y += 74;
    }
    y += 20;
    ctx.strokeStyle = '#cfc6b6';
    ctx.setLineDash([8, 6]);
    ctx.beginPath(); ctx.moveTo(M, y); ctx.lineTo(W - M, y); ctx.stroke();
    ctx.setLineDash([]);
    y += 48;

    // 集章
    var stW = 88, stGap = 18;
    var cols = 9;
    var startX = W / 2 - ((stW + stGap) * cols - stGap) / 2;
    for (var b2 = 0; b2 < BDS.length; b2++) {
      var on2 = BDS[b2][3] >= BDS[b2][4];
      var hid2 = BDS[b2][6] === 1 && !on2;
      var sx = startX + (b2 % cols) * (stW + stGap);
      var sy = y + Math.floor(b2 / cols) * (stW + stGap);
      ctx.beginPath();
      ctx.arc(sx + stW / 2, sy + stW / 2, stW / 2, 0, Math.PI * 2);
      ctx.fillStyle = on2 ? 'rgba(194,80,60,0.85)' : '#efe9dc';
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.fillStyle = on2 ? '#fff8f3' : '#c0b7a3';
      ctx.font = '700 38px ' + FONT;
      ctx.fillText(hid2 ? '?' : BDS[b2][0], sx + stW / 2, sy + stW / 2 + 14);
    }
    y += (stW + stGap) + 30;
    ctx.textAlign = 'center';
    ctx.fillStyle = C.ink3;
    ctx.font = '22px ' + MONO;
    ctx.fillText('KCS-POTTY-BUDDY / ' + todayISO().replace(/-/g, ''), W / 2, y);
    y += 30;
    ctx.font = '21px ' + FONT;
    ctx.fillStyle = '#b6ad9c';
    ctx.fillText('纯玩笑换算 · 不涉及任何真实支付', W / 2, y);

    // 画完按实际内容高度裁一刀，避免底部留一大片空白
    var used = Math.min(H, Math.ceil(y + 56));
    var out = newCanvas(Math.round(W * scale), Math.round(used * scale));
    out.getContext('2d').drawImage(cv, 0, 0);
    return out.toDataURL('image/png');
  }

  function openExport() {
    ovExport.classList.add('on');
    renderExport();
  }
  function rankIdx(sec) {
    for (var i = 0; i < RANKS.length; i++) { if (sec <= RANKS[i].max) return i; }
    return RANKS.length - 1;
  }

  // 生涯段位：按「最久的单次时长」算，和小票上的段位同一把尺
  function bestSec() {
    var b = 0;
    for (var i = 0; i < state.records.length; i++) if (state.records[i].d > b) b = state.records[i].d;
    return b;
  }
  function lifeRankName() { var b = bestSec(); return b ? RANKS[rankIdx(b)].name : '新手蹲'; }

  var hdrRank = document.getElementById('hdr-rank');
  var rankShown = '';
  function syncRankChip() {
    var txt, tip;
    if (state.running) {
      txt = '本趟 · ' + RANKS[rankIdx(state.sec)].name;
      tip = '这一趟已经蹲了 ' + durCN(state.sec) + '，按单次时长算段位';
    } else {
      var b = bestSec();
      txt = b ? RANKS[rankIdx(b)].name : '新手蹲';
      tip = b ? '生涯最久的一趟 ' + durCN(b) + '，段位按它算' : '还没蹲过，第一趟至少是新手蹲';
    }
    if (txt !== rankShown) {
      rankShown = txt;
      hdrRank.textContent = txt;
      hdrRank.classList.remove('flash');
      void hdrRank.offsetWidth;
      hdrRank.classList.add('flash');
    }
    hdrRank.title = tip;
  }

  // 徽章：字形 / 名称 / 条件 / 当前 / 目标 / 章形（c圆 s方 t三角 h六边 x星 d双环 o八边 k票根）
  // 六元组：字形 / 名称 / 条件 / 当前 / 目标 / 章形；第七位 1 = 隐藏章（未解锁时只显示 ?）
  var BDS = [
    ['首', '初次打卡', '随便蹲一次', 1, 1, 'c', 0],
    ['十', '十次熟客', '累计 10 次', 47, 10, 's', 0],
    ['伍', '一天五趟', '同一天蹲 5 次', 3, 5, 't', 0],
    ['五', '五分钟起步', '单次超过 5 分钟', 1, 1, 'h', 0],
    ['廿', '二十分硬核', '单次超过 20 分钟', 12, 20, 'x', 0],
    ['夜', '凌晨三点', '凌晨三点蹲一次', 0, 1, 'd', 0],
    ['坑', '三坑轮转', '三种器具各蹲过一次', 3, 3, 'k', 0],
    ['百', '百次元老', '累计 100 次', 47, 100, 'o', 0],
    ['三', '一天三坑', '同一天把三种器具都蹲一遍', 0, 1, 'c', 1]
  ];

  function lifePayNum() { return state.lifeSec / 3600 * state.wage; }
  // 猫陪你蹲的时长里，它先睡着的次数（单次超过 15 分钟就当成它睡着了）
  function catSleptTimes() {
    var n = 0;
    for (var i = 0; i < state.records.length; i++) if (state.records[i].d >= 900) n++;
    return n;
  }

  // 当天用过几种器具（隐藏章的判定依据）
  function daySeatKinds(day) {
    var seen = {}, n = 0;
    for (var i = 0; i < state.records.length; i++) {
      var r = state.records[i];
      if (r.day !== day) continue;
      if (!seen[r.seat]) { seen[r.seat] = 1; n++; }
    }
    return n;
  }
  function renderStamps() {
    var host = document.getElementById('st-grid');
    var out = '';
    var got = 0;
    // 隐藏章的当前值按今天的记录实时算
    BDS[BDS.length - 1][3] = daySeatKinds(0) >= 3 ? 1 : 0;
    for (var i = 0; i < BDS.length; i++) {
      var on = state.total > 0 && BDS[i][3] >= BDS[i][4];
      var hid = BDS[i][6] === 1 && !on;
      if (on) got++;
      out += '<div class="bd ' + BDS[i][5] + (on ? ' on' : ' off') + (hid ? ' hid' : '') + '" title="' + (hid ? '隐藏徽章 · 还没解锁' : BDS[i][2]) + '">'
        + '<i class="bd-s"><b>' + (hid ? '?' : BDS[i][0]) + '</b></i>'
        + '<div class="bd-n">' + (hid ? '隐藏徽章' : BDS[i][1]) + '</div>'
        + '<div class="bd-p">' + (on ? '已盖' : (hid ? '未解锁' : (state.total > 0 ? BDS[i][3] : 0) + ' / ' + BDS[i][4])) + '</div>'
        + '</div>';
    }
    host.innerHTML = out;
    document.getElementById('st-count').textContent = got + ' / ' + BDS.length;
  }

  var ovScroll = document.getElementById('ov-scroll');
  var ovSet = document.getElementById('ov-set');
  var ovWeekly = document.getElementById('ov-weekly');

  var WEEK_NOTES = [
    '这周你在厕所待了 {h}，够看完{film}。',
    '一周 {n} 趟，猫都记住你走路的声音了。',
    '平均每趟 {avg}，卡在“刚刚好”和“有点久”之间。',
    '这周比上周{more}，你自己心里有数。',
    '统计完了，我不评价，我只是记着。'
  ];
  function openWeekly() {
    grabCat('sleep').then(syncNoteCats);
    var sum = 0, best = 0, bestDay = 0, n = state.records.length;
    for (var i = 0; i < n; i++) {
      var r = state.records[i];
      sum += r.d;
      if (r.d > best) { best = r.d; bestDay = r.day; }
    }
    if (!n) return;
    var m = Math.round(sum / 60);
    // 403 分钟说「够看完一部电影」就不对了，按小时分档
    var film = m >= 360 ? '三部电影'
      : m >= 240 ? '两部电影'
        : m >= 110 ? '一部电影'
          : m >= 60 ? '两集剧'
            : m >= 40 ? '一期播客' : '半本小说';
    var diff = Math.round((sum - lastWeekSec()) / 60);
    var note = pick('wk', WEEK_NOTES)
      .replace('{h}', m >= 60 ? minCN(m) : m + ' 分钟')
      .replace('{film}', film)
      .replace('{n}', n)
      .replace('{avg}', Math.round(m / n) + ' 分钟')
      .replace('{more}', diff >= 0 ? '多蹲了 ' + minCN(diff) : '少蹲了 ' + minCN(Math.abs(diff)));
    var WD = ['日', '一', '二', '三', '四', '五', '六'];
    var t0 = new Date();
    var bd = new Date(t0.getFullYear(), t0.getMonth(), t0.getDate() - bestDay).getDay();
    var mon = new Date(t0.getFullYear(), t0.getMonth(), t0.getDate() - 6);
    document.getElementById('wk-range').textContent = isoOf(mon).slice(5) + ' ~ ' + isoOf(t0).slice(5);
    document.getElementById('wk-times').textContent = n + ' 次';
    document.getElementById('wk-total').textContent = hhmmCN(sum);
    document.getElementById('wk-best').textContent = durCN(best) + ' · 周' + WD[bd];
    document.getElementById('wk-diff').textContent =
      (diff >= 0 ? '多 ' : '少 ') + minCN(Math.abs(diff));
    document.getElementById('wk-note').textContent = note;
    ovWeekly.classList.add('on');
  }
  document.getElementById('wk-close').addEventListener('click', function () { ovWeekly.classList.remove('on'); });
  document.getElementById('wk-copy').addEventListener('click', function () { toast('周报已复制 · 去聊天窗粘贴'); });
  document.getElementById('wk-save').addEventListener('click', function () { toast('已存到桌面 · squat-week-1213.png'); });
  ovWeekly.addEventListener('click', function (e) { if (e.target === ovWeekly) ovWeekly.classList.remove('on'); });

  // 周五 18:00 之后、这周还没弹过，就自动打一张
  function maybeWeekly() {
    var d = new Date();
    var mon = new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7));
    var key = 'w' + isoOf(mon);
    if (d.getDay() !== 5 || d.getHours() < 18) return;
    if (state.weeklyShown === key) return;
    state.weeklyShown = key;
    openWeekly();
  }

  btnOpen.addEventListener('click', function () {
    if (receipt.classList.contains('on')) { toast('先把这张票收起来'); return; }
    openScroll();
  });
  function openScroll() {
    if (state.running) { toast('蹲完再翻票夹'); return; }
    renderLedger();
    renderStamps();
    ovScroll.classList.add('on');
  }
  document.getElementById('ov-close').addEventListener('click', function () { ovScroll.classList.remove('on'); });
  document.getElementById('ov-export-roll').addEventListener('click', openExport);

  // 票夹里：点日期展开 / 点「还有 N 条」全展开 / 点单条看那张票
  document.getElementById('ledger-body').addEventListener('click', function (e) {
    var el = e.target;
    var d, node;

    node = el.closest ? el.closest('.lg-del') : null;
    if (node) {
      var rr = node.closest('.lg-row');
      pendingDel = { day: parseInt(rr.getAttribute('data-day'), 10), t: rr.getAttribute('data-t') };
      renderLedger();
      return;
    }
    node = el.closest ? el.closest('.lg-yes') : null;
    if (node) {
      var ry = node.closest('.lg-row');
      deleteRec(parseInt(ry.getAttribute('data-day'), 10), ry.getAttribute('data-t'));
      return;
    }
    node = el.closest ? el.closest('.lg-no') : null;
    if (node) {
      pendingDel = null;
      renderLedger();
      return;
    }
    node = el.closest ? el.closest('.lg-cab') : null;
    if (node) {
      openCab = !openCab;
      renderLedger();
      var cab = document.getElementById('lg-cab');
      if (cab && cab.scrollIntoView) cab.scrollIntoView({ block: 'nearest' });
      return;
    }
    node = el.closest ? el.closest('.lg-day') : null;
    if (node) {
      d = parseInt(node.getAttribute('data-day'), 10);
      openDays[d] = !openDays[d];
      renderLedger();
      var again = document.querySelector('.lg-day[data-day="' + d + '"]');
      if (again && again.scrollIntoView) again.scrollIntoView({ block: 'nearest' });
      return;
    }
    node = el.closest ? el.closest('.lg-row') : null;
    if (node) openTicket(parseInt(node.getAttribute('data-day'), 10), node.getAttribute('data-t'));
  });

  // 单张票：点空白关掉，两个出口
  ovTicket.addEventListener('click', function (e) {
    if (e.target === ovTicket) { ovTicket.classList.remove('on'); disarmRo(); }
  });
  document.getElementById('ro-copy').addEventListener('click', function () {
    toast('这张票已复制 · 去聊天窗粘贴');
  });
  document.getElementById('ro-save').addEventListener('click', function () {
    toast('已存到桌面 · ' + ticketName());
  });
  var roDel = document.getElementById('ro-del'), roArmed = false, roTimer;
  function disarmRo() {
    clearTimeout(roTimer);
    roArmed = false;
    if (roDel) roDel.textContent = '删掉';
  }
  roDel.addEventListener('click', function () {
    if (!roArmed) {
      roArmed = true;
      roDel.textContent = '真的删掉？';
      clearTimeout(roTimer);
      roTimer = setTimeout(disarmRo, 2600);
      return;
    }
    if (currentRo && deleteRec(currentRo.day, currentRo.t)) ovTicket.classList.remove('on');
    disarmRo();
  });

  // 总账长图
  document.getElementById('ov-x-close').addEventListener('click', function () { ovExport.classList.remove('on'); });
  // —— 记录备份：整包 JSON 导出/导入（沙箱没有文件选择框，用文本框搬运）——
  var ovData = document.getElementById('ov-data');
  var dataBox = document.getElementById('data-box');
  var dataTip = document.getElementById('data-tip');

  function exportPayload() {
    var t = todayISO();
    return {
      app: 'kurocat-potty-buddy',
      v: 1,
      exportedAt: new Date().toISOString(),
      goal: state.goal, wage: state.wage, place: state.place, size: state.size, seat: state.seat,
      total: state.total, lifeSec: state.lifeSec, bestBefore: state.bestBefore,
      slots: state.slots, slotDay: state.slotDay, slotDone: state.slotDone,
      weeklyShown: state.weeklyShown, buddy: state.buddy, usePhoto: !!state.usePhoto, sound: !!state.sound,
      records: state.records.map(function (r) {
        return { date: isoShift(t, -r.day), t: r.t, d: r.d, seat: r.seat, size: r.size };
      })
    };
  }

  // —— 备份存折图：把 JSON 备份编进 PNG 像素里 ——
  // 宿主给技能的落盘命令只有存图（skill_save_png，内部还用 image 库真解码，纯 JSON 塞不进去），
  // 所以导出走存图通道：数据按 RGB 三字节一像素铺进画面下方数据区，PNG 无损，导入时再从像素还原。
  var BK_MAGIC = [80, 66, 75, 49]; // "PBK1"
  var BK_W = 300;    // 数据区固定宽（像素）
  var BK_TOP = 120;  // 数据区起始 y（上面画票据卡头，不承载数据）
  function utf8Bytes(str) {
    if (window.TextEncoder) return new TextEncoder().encode(str);
    var out = [];
    for (var i = 0; i < str.length; i++) {
      var c = str.charCodeAt(i);
      if (c < 128) out.push(c);
      else if (c < 2048) out.push(192 | (c >> 6), 128 | (c & 63));
      else { out.push(224 | (c >> 12), 128 | ((c >> 6) & 63), 128 | (c & 63)); }
    }
    return new Uint8Array(out);
  }
  function backupBytes(payload) {
    var json = utf8Bytes(payload);
    var len = json.length;
    var sum = 2166136261; // FNV-1a，防像素被截断/改动后还原出垃圾
    for (var i = 0; i < len; i++) { sum ^= json[i]; sum = (sum * 16777619) >>> 0; }
    var total = 4 + 4 + len + 4;
    var out = new Uint8Array(total);
    out.set(BK_MAGIC, 0);
    out[4] = (len >>> 24) & 255; out[5] = (len >>> 16) & 255; out[6] = (len >>> 8) & 255; out[7] = len & 255;
    out.set(json, 8);
    out[total - 4] = (sum >>> 24) & 255; out[total - 3] = (sum >>> 16) & 255; out[total - 2] = (sum >>> 8) & 255; out[total - 1] = sum & 255;
    return out;
  }
  function backupPngUrl(payload, dateText) {
    var bytes = backupBytes(payload);
    var rows = Math.ceil(bytes.length / (BK_W * 3));
    var c = newCanvas(BK_W, BK_TOP + rows + 2);
    var ctx = c.getContext('2d');
    // 卡头：一眼看得出这是干嘛的图（数据区从 y=120 开始）
    ctx.fillStyle = '#F7F1E3'; ctx.fillRect(0, 0, BK_W, BK_TOP + rows + 2);
    ctx.fillStyle = '#6E6759';
    ctx.font = '700 17px ui-monospace,monospace';
    ctx.fillText('猫猫蹲坑搭子 · 备份存折', 16, 34);
    ctx.font = '12px ui-monospace,monospace';
    ctx.fillStyle = '#9A8F7A';
    ctx.fillText(dateText, 16, 56);
    ctx.fillText('导入时选这张图，账本自动还原', 16, 76);
    ctx.fillText('（别裁剪、别改格式，像素就是数据）', 16, 96);
    // 数据区：RGB 三字节一像素，alpha 恒 255（避免预乘精度坑）
    var img = ctx.createImageData(BK_W, rows);
    var d = img.data;
    for (var i = 0, p = 0; i < bytes.length; i += 3, p += 4) {
      d[p] = bytes[i];
      d[p + 1] = i + 1 < bytes.length ? bytes[i + 1] : 0;
      d[p + 2] = i + 2 < bytes.length ? bytes[i + 2] : 0;
      d[p + 3] = 255;
    }
    ctx.putImageData(img, 0, BK_TOP);
    return c.toDataURL('image/png');
  }
  function decodeBackupPng(url) {
    return new Promise(function (resolve) {
      var img = new Image();
      img.onload = function () {
        try {
          var rows = img.naturalHeight - BK_TOP;
          if (img.naturalWidth < BK_W || rows <= 0) { resolve(null); return; }
          var c = newCanvas(BK_W, rows);
          var ctx = c.getContext('2d');
          // 只把数据区画进画布：整图上移 BK_TOP，读的时候从 0 开始
          ctx.drawImage(img, 0, -BK_TOP);
          var d = ctx.getImageData(0, 0, BK_W, rows).data;
          var bytes = [];
          for (var p = 0; p + 2 < d.length; p += 4) bytes.push(d[p], d[p + 1], d[p + 2]);
          if (bytes[0] !== BK_MAGIC[0] || bytes[1] !== BK_MAGIC[1] || bytes[2] !== BK_MAGIC[2] || bytes[3] !== BK_MAGIC[3]) { resolve(null); return; }
          var len = ((bytes[4] << 24) | (bytes[5] << 16) | (bytes[6] << 8) | bytes[7]) >>> 0;
          if (!len || len > bytes.length - 12) { resolve(null); return; }
          var sum = 2166136261;
          for (var i = 0; i < len; i++) { sum ^= bytes[8 + i]; sum = (sum * 16777619) >>> 0; }
          var want = ((bytes[8 + len] << 24) | (bytes[9 + len] << 16) | (bytes[10 + len] << 8) | bytes[11 + len]) >>> 0;
          if (sum !== want) { resolve(null); return; }
          var arr = new Uint8Array(len);
          for (var j = 0; j < len; j++) arr[j] = bytes[8 + j];
          resolve(window.TextDecoder ? new TextDecoder('utf-8').decode(arr) : utf8Decode(arr));
        } catch (e) { resolve(null); }
      };
      img.onerror = function () { resolve(null); };
      img.src = url;
    });
  }
  function utf8Decode(arr) {
    var s = '', i = 0;
    while (i < arr.length) {
      var c = arr[i];
      if (c < 128) { s += String.fromCharCode(c); i++; }
      else if (c < 224) { s += String.fromCharCode(((c & 31) << 6) | (arr[i + 1] & 63)); i += 2; }
      else if (c < 240) { s += String.fromCharCode(((c & 15) << 12) | ((arr[i + 1] & 63) << 6) | (arr[i + 2] & 63)); i += 3; }
      else {
        // 4 字节（emoji 等增补平面字符）→ 代理对
        var cp = ((c & 7) << 18) | ((arr[i + 1] & 63) << 12) | ((arr[i + 2] & 63) << 6) | (arr[i + 3] & 63);
        cp -= 0x10000;
        s += String.fromCharCode(0xD800 + (cp >> 10), 0xDC00 + (cp & 1023));
        i += 4;
      }
    }
    return s;
  }

  // 导出：真机走存图通道落一张「备份存折图」到桌面；浏览器预览再试保存框，最后退回复制
  document.getElementById('btn-data-out').addEventListener('click', function () {
    var payload = JSON.stringify(exportPayload(), null, 1);
    var dNow = new Date();
    var stamp = dNow.getFullYear() + pad2(dNow.getMonth() + 1) + pad2(dNow.getDate()) + '-' + pad2(dNow.getHours()) + pad2(dNow.getMinutes()) + pad2(dNow.getSeconds());
    var fname = 'KuroCat-Potty-Backup-' + stamp + '.json';
    if (api && api.image && typeof api.image.savePng === 'function') {
      var pngName = 'KuroCat-Potty-Backup-' + stamp + '.png';
      try {
        var url = backupPngUrl(payload, todayISO());
        api.image.savePng(url, pngName).then(function (res) {
          toast(res && res.path ? '备份图存在桌面了 · 导入选这张图' : '备份图已存到桌面 · 导入选这张图');
        }).catch(function () { copyOut(payload, fname); });
      } catch (e) { copyOut(payload, fname); }
      return;
    }
    var picked = false;
    try {
      if (typeof window.showSaveFilePicker === 'function') {
        picked = true;
        window.showSaveFilePicker({
          suggestedName: fname,
          types: [{ description: 'JSON', accept: { 'application/json': ['.json'] } }]
        }).then(function (h) {
          return h.createWritable().then(function (w) {
            return w.write(new Blob([payload], { type: 'application/json' })).then(function () { return w.close(); });
          });
        }).then(function () {
          toast('备份已保存 · ' + fname);
        }).catch(function (e) {
          if (e && e.name === 'AbortError') return; // 用户点了取消，别打扰
          copyOut(payload, fname);
        });
      }
    } catch (e) { picked = false; }
    if (!picked) copyOut(payload, fname);

    function copyOut(text, name) {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      document.body.removeChild(ta);
      toast(ok ? '备份已复制 · 自己存成 ' + name : '没复制成，再点一次');
    }
  });
  // 导入：直接弹文件选择框，选完就读；环境不支持时退回手动粘贴框
  document.getElementById('btn-data-in').addEventListener('click', function () {
    var inp = document.getElementById('file-in');
    if (!inp) {
      dataBox.value = '';
      dataTip.textContent = '把备份粘到下面，点「导入这段」会覆盖现有记录。';
      ovData.classList.add('on');
      dataBox.focus();
      return;
    }
    try { inp.value = ''; } catch (e) {}
    inp.click();
  });
  document.getElementById('file-in').addEventListener('change', function () {
    var f = this.files && this.files[0];
    if (!f) return;
    var isPng = /image\/png/i.test(f.type || '') || /\.png$/i.test(f.name || '');
    var rd = new FileReader();
    rd.onload = function () {
      if (isPng) {
        // 备份存折图：从像素还原 JSON
        toast('正在读这张备份图……');
        decodeBackupPng(String(rd.result || '')).then(function (json) {
          if (!json) { toast('图里没有有效备份'); return; }
          importRaw(json);
        });
        return;
      }
      importRaw(String(rd.result || ''));
    };
    rd.onerror = function () { toast('文件读不出来'); };
    if (isPng) rd.readAsDataURL(f); else rd.readAsText(f);
  });
  function importRaw(raw) {
    raw = (raw || '').trim();
    if (!raw) { toast('文件读不出来'); return; }
    var data = null;
    try { data = JSON.parse(raw); } catch (e) { data = null; }
    if (!data || !Array.isArray(data.records) || (data.app && data.app !== 'kurocat-potty-buddy')) { toast('这不是本技能的备份'); return; }
    hydrate(data);
    if (!state.records.length && data.total) state.total = data.total;
    persist();
    renderSeats();
    renderCat(true);
    renderPaper();
    renderHeader();
    renderSlots();
    renderStamps();
    renderLedger();
    syncDock();
    ovData.classList.remove('on');
    toast('导入好了 · 共 ' + state.total + ' 次');
  }
  document.getElementById('data-close').addEventListener('click', function () { ovData.classList.remove('on'); });
  document.getElementById('data-copy').addEventListener('click', function () {
    var btn = this;
    dataBox.focus();
    dataBox.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    var label = btn.querySelector('span');
    var raw = label.textContent;
    label.textContent = ok ? '已复制' : '请手动全选复制';
    setTimeout(function () { label.textContent = raw; }, 1800);
  });
  document.getElementById('data-import').addEventListener('click', function () {
    importRaw(dataBox.value);
  });

  document.getElementById('ov-x-save').addEventListener('click', function () {
    grabCat('happy').then(function () {
      var url;
      try { url = ledgerPng(); } catch (e) { toast('长图没画出来，再点一次'); return; }
    var d = new Date();
    var name = 'KuroCat-Potty-Ledger-' + d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate()) + '-' + pad2(d.getHours()) + pad2(d.getMinutes()) + '.png';
    if (api && api.image && api.image.savePng) {
      api.image.savePng(url, name).then(function (res) {
        toast(res && res.path ? '存在桌面了 · ' + res.path : '已存到桌面 · ' + name);
      }).catch(function () { toast('没存成，再点一次'); });
    } else {
      toast('预览模式：' + name);
    }
    });
  });

  document.getElementById('seg-cat').addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('button') : null;
    if (!b) return;
    if (state.buddy === b.dataset.b) return; // 没换就不折腾
    state.buddy = b.dataset.b;
    state.usePhoto = state.buddy === 'real';
    // 切搭子不再清空抓拍缓存：抓的都是同一只桌宠，换搭子不影响照片有效性；
    // 切回自家猫能立刻沿用上一张（不再闪一只假猫），同时补抓实况刷新。
    // 真正换宠由主程序 pet-changed 事件统一作废重抓。
    catRetries = 0;
    photoFailAt = state.usePhoto ? Date.now() + 14000 : 0;
    var bs = this.querySelectorAll('button');
    for (var i = 0; i < bs.length; i++) bs[i].classList.toggle('on', bs[i] === b);
    if (state.usePhoto) {
      grabCat('current', true);
      grabAllShots();
    }
    persist();
    updateCatPrev();
    renderCat(true);
    toast(state.buddy === 'real' ? '搭子换成你养的那只' : state.buddy === 'black' ? '搭子换成黑猫' : '搭子换成橘猫');
  });

  document.getElementById('seg-place').addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('button') : null;
    if (!b) return;
    state.place = parseInt(b.dataset.p, 10);
    var bs = this.querySelectorAll('button');
    for (var i = 0; i < bs.length; i++) bs[i].classList.toggle('on', bs[i] === b);
    toast(state.place === 0 ? '之后的小票按公司算带薪' : '家里不算带薪，小票上会写「—」');
  });

  document.getElementById('seg-sound').addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('button') : null;
    if (!b) return;
    state.sound = b.dataset.s === '1';
    var bs = this.querySelectorAll('button');
    for (var i = 0; i < bs.length; i++) bs[i].classList.toggle('on', bs[i] === b);
    persist();
    if (state.sound) sfx.start();
    toast(state.sound ? '音效开 · 开蹲会有声了' : '音效关 · 世界安静了');
  });

  // 浏览器规定用户没碰过页面不许出声：第一次点击把声音通道预热
  document.addEventListener('pointerdown', function () { sfx.warm(); }, { once: true });

  document.getElementById('seg-renag').addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('button') : null;
    if (!b) return;
    state.reNag = b.dataset.n === '1';
    var bs = this.querySelectorAll('button');
    for (var i = 0; i < bs.length; i++) bs[i].classList.toggle('on', bs[i] === b);
    persist();
    toast(state.reNag ? '到点没蹲会再催' : '只提醒一次，不催');
  });

  function renderSet() {
    var pbs = document.querySelectorAll('#seg-place button');
    for (var i = 0; i < pbs.length; i++) pbs[i].classList.toggle('on', parseInt(pbs[i].dataset.p, 10) === state.place);
    var sbs = document.querySelectorAll('#seg-sound button');
    for (var k = 0; k < sbs.length; k++) sbs[k].classList.toggle('on', (sbs[k].dataset.s === '1') === !!state.sound);
    var nbs = document.querySelectorAll('#seg-renag button');
    for (var n = 0; n < nbs.length; n++) nbs[n].classList.toggle('on', (nbs[n].dataset.n === '1') === !!state.reNag);
    var cbs = document.querySelectorAll('#seg-cat button');
    for (var j = 0; j < cbs.length; j++) cbs[j].classList.toggle('on', cbs[j].dataset.b === state.buddy);
    document.getElementById('inp-wage').value = state.wage;
    document.getElementById('inp-goal').value = state.goal;
    updateCatPrev();
  }

  document.getElementById('btn-set').addEventListener('click', function () {
    if (state.running) { toast('蹲着的时候先别改设置'); return; }
    renderSet();
    ovSet.classList.add('on');
  });
  document.getElementById('set-close').addEventListener('click', function () { ovSet.classList.remove('on'); });
  var clearArm = false, clearTimer;
  document.getElementById('btn-clear').addEventListener('click', function () {
    var b = this;
    if (!clearArm) {
      clearArm = true;
      b.textContent = '再点一下，真的清空';
      b.classList.add('arm');
      clearTimeout(clearTimer);
      // 确认窗口给足 5 秒：第一次点完要抬头看清提示再点第二次，2.6 秒根本不够
      clearTimer = setTimeout(function () {
        clearArm = false; b.textContent = '清空全部记录'; b.classList.remove('arm');
      }, 5000);
      return;
    }
    clearTimeout(clearTimer);
    clearArm = false; b.textContent = '清空全部记录'; b.classList.remove('arm');
    state.records = []; state.total = 0; state.lifeSec = 0;
    state.bestBefore = 0;
    state.slotDone = state.slotDone.map(function () { return 0; });
    recalcToday();
    persist();
    // 浮层里肉眼可见的都要当场刷新：提醒槽的「已蹲」、票夹、目标卡、场景猫，
    // 还有开始面板的「猫砂盆·第 N 次」（它在 renderSeats 里，上次漏了它）
    renderHeader(); renderSeats(); renderSlots(); renderLedger(); renderStamps();
    renderCat(true);
    syncDock(true);
    toast('清空了 · 从第一趟重新开始');
  });
  document.getElementById('inp-wage').addEventListener('change', function (e) {
    var w = parseFloat(e.target.value) || 0;
    state.wage = Math.max(0, Math.min(999, w));
    persist();
    toast('时薪按 ¥' + state.wage + ' / 小时算');
  });

  document.getElementById('inp-goal').addEventListener('change', function (e) {
    var v = parseInt(e.target.value, 10) || 3;
    state.goal = Math.max(1, Math.min(6, v));
    renderHeader();
    syncSlotCount();
    persist();
  });

  document.getElementById('slot-list').addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('button') : null;
    if (!b) return;
    var i = parseInt(b.dataset.i, 10);
    if (isNaN(i)) return;
    if (b.classList.contains('slot-t')) { openSlotPop(i); return; }
    var m = Math.max(0, Math.min(1425, toMin(state.slots[i]) + parseInt(b.dataset.a, 10)));
    state.slots[i] = pad2(Math.floor(m / 60)) + ':' + pad2(m % 60);
    state.slotDone[i] = 0;
    renderSlots();
    persist();
    toast('第 ' + (i + 1) + ' 个提醒改到 ' + state.slots[i]);
  });
  document.getElementById('slot-pop').addEventListener('click', function (e) {
    // 输入框里的点击不许关弹层
    if (e.target && e.target.id === 'sp-inp') return;
    var ok = e.target.closest ? e.target.closest('button[data-ok]') : null;
    if (ok) {
      if (popSlot < 0) return;
      var v = document.getElementById('sp-inp').value;
      if (applySlotTime(popSlot, v)) closeSlotPop();
      return;
    }
    var b = e.target.closest ? e.target.closest('button[data-v]') : null;
    if (!b) { closeSlotPop(); return; } // 点空白处收起
    if (popSlot < 0) return;
    var i = popSlot;
    state.slots[i] = b.dataset.v;
    state.slotDone[i] = 0;
    renderSlots();
    persist();
    closeSlotPop(); // 先取序号再收弹层，closeSlotPop 会把 popSlot 重置
    toast('第 ' + (i + 1) + ' 个提醒改到 ' + state.slots[i]);
  });
  document.getElementById('slot-pop').addEventListener('keydown', function (e) {
    if (e.target && e.target.id === 'sp-inp' && e.key === 'Enter') {
      if (popSlot < 0) return;
      if (applySlotTime(popSlot, e.target.value)) closeSlotPop();
    }
  });


  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      ovScroll.classList.remove('on'); ovSet.classList.remove('on');
      ovTicket.classList.remove('on'); ovExport.classList.remove('on');
      ovData.classList.remove('on');
    }
    if (e.key === 's' && !ovScroll.classList.contains('on')) { ovSet.classList.toggle('on'); }
  });

  // ---------- 启动 ----------
  // 窗口关掉后脚本就停了，Dock 上的秒表会冻住 —— 换成「待结算」，别让它显示一个不动的数字
  window.addEventListener('pagehide', function () {
    if (!state.running || !api || !api.dock || typeof api.dock.set !== 'function') return;
    try {
      api.dock.set({
        value: clock(state.sec),
        badge: '待结算',
        accent: 'amber',
        tooltip: '窗口关了，先把这一趟记着 · 回来接着算'
      });
    } catch (e) {}
  });

  function boot() {
    var resume = 0;
    if (state.running && state.startAt) {
      resume = Math.round((Date.now() - state.startAt) / 1000);
      // 不到 5 秒（误触）或超过 6 小时（多半忘了结算）就不恢复了
      if (resume < 5 || resume > 6 * 3600) {
        resume = 0;
        state.running = false;
        state.startAt = 0;
      }
    }
    state.dayISO = todayISO();
    renderSeats();
    renderCat(true);
    renderPaper();
    renderHeader();
    renderSlots();
    scheduleTheater();
    armSlots();
    if (resume) {
      start(resume);
      toast('上一趟还没结算，接着给你算着');
    }
    renderSet();
    syncDock();
    grabAllShots();
    // 窗口尺寸变了：舞台框的 px 锚点要重算（照片按高度定尺，不能靠百分比硬扛）。
    // 首屏那一量常常赶在字体/文案把卡片撑定之前，所以盯场景本身，尺寸一变就重量。
    window.addEventListener('resize', function () { layoutCat(true); });
    if (window.ResizeObserver) {
      new ResizeObserver(function () { layoutCat(true); }).observe(document.getElementById('scene'));
    }
    // 待机时慢轮询：跨过 17 点（或达标数变化）让猫自动切换待机姿势/催你
    setInterval(function () { if (!state.running && !finaleOn) renderCat(); }, 10000);
    if (api && typeof api.on === 'function') {
      // 猫换了形象（捏脸/换装），清掉缓存把各表情重新抓一遍
      api.on('pet-changed', function () {
        var poses = Object.keys(catShots);
        catShots = {};
        shotCache = null; // 换了只猫，存档里的旧照立刻作废
        catRetries = 0;
        persist();
        renderCat(true);
        for (var pi = 0; pi < poses.length; pi++) grabCat(poses[pi]);
        grabCat('current', true);
      });
    }
    setTimeout(function () { maybeWeekly(); }, 1200);
  }

  // ---------- 演示数据（只在 ?demo= 时用，正常使用不会触发）----------
  var DEMO_WEEK = [
    { t: '10:05', d: 388, seat: 2, day: 6, size: 1 },
    { t: '09:10', d: 264, seat: 0, day: 5, size: 0 },
    { t: '21:30', d: 702, seat: 0, day: 5, size: 2 },
    { t: '07:55', d: 342, seat: 1, day: 4, size: 1 },
    { t: '16:40', d: 1104, seat: 2, day: 4, size: 3 },
    { t: '08:20', d: 410, seat: 0, day: 3, size: 1 },
    { t: '12:35', d: 655, seat: 1, day: 3, size: 2 },
    { t: '18:10', d: 288, seat: 0, day: 3, size: 0 },
    { t: '07:42', d: 370, seat: 0, day: 2, size: 1 },
    { t: '09:15', d: 512, seat: 1, day: 2, size: 2 },
    { t: '10:03', d: 288, seat: 0, day: 2, size: 0 },
    { t: '11:26', d: 744, seat: 2, day: 1, size: 3 },
    { t: '13:08', d: 402, seat: 0, day: 1, size: 0 },
    { t: '14:51', d: 596, seat: 1, day: 1, size: 2 },
    { t: '16:20', d: 233, seat: 0, day: 1, size: 1 },
    { t: '17:44', d: 918, seat: 0, day: 0, size: 3 },
    { t: '19:02', d: 341, seat: 0, day: 0, size: 0 },
    { t: '20:35', d: 655, seat: 1, day: 0, size: 2 },
    { t: '21:58', d: 279, seat: 0, day: 0, size: 1 },
    { t: '23:11', d: 486, seat: 1, day: 0, size: 1 }
  ];
  function seedDemo() {
    state.records = DEMO_WEEK.slice();
    seedOlder();
    recalcToday();
    state.bestBefore = 1104;
    state.slotDone = [1, 1, 0];
    state.slotDay = todayISO();
    renderHeader();
  }

  function runDemo(name) {
    seedDemo();
    if (name === 'running' || name === 'settled') {
      start();
      // 计时器每秒按 startAt 重算，光改 sec 会被下一帧抹平，得把起点一起挪
      state.startAt = Date.now() - 747 * 1000;
      state.sec = 747;
      renderPaper();
      // 启动时若过了 17 点，会先弹一句「该蹲坑了」；截图里猫已经在蹲，这句会打架
      bubbleEl.classList.remove('on');
      if (name === 'settled') { clearInterval(state.timer); settle(); }
      return;
    }
    if (name === 'flush') {
      // 定格冲水演出的中段（水花 + 猫跳上水箱 + 头顶吐槽 + 底部按钮退场），截图用
      var cel = document.getElementById('cat');
      var act = document.querySelector('.actions');
      if (act) act.style.transition = 'none';
      cel.classList.add('on', 'up');
      cel.innerHTML = catSvg(5);
      catPose = 5;
      var fxf = document.getElementById('fx-flush');
      if (fxf) fxf.classList.add('on');
      btnMain.disabled = true;
      document.body.classList.add('is-finale');
      bubble('水声一来，腿都软了…', '哗啦啦 · 正在冲水');
      return;
    }
    if (name === 'scroll') { openScroll(); return; }
    if (name === 'ticket') {
      openScroll();
      var dl0 = dayRecs(0);
      if (dl0.length) openTicket(0, dl0[dl0.length - 1].t);
      return;
    }
    if (name === 'weekly') { openWeekly(); return; }
    if (name === 'record') {
      state.seatRun = 0; state.lastSec = 1420; state.maxed = true;
      state.size = 3;
      fillReceipt(1420, '21:12');
      receipt.classList.add('record', 'on');
      scrim.classList.add('on');
      document.getElementById('ticket-acts').classList.add('on');
      btnMain.textContent = '收下这张票';
      btnMain.classList.add('is-save');
      return;
    }
    if (name === 'export') { openScroll(); openExport(); return; }
    if (name === 'cab' || name === 'cab2') {
      openCab = true;
      openDays[7] = true;
      openScroll();
      var sb = document.getElementById('scroll-body');
      if (name === 'cab2' && sb) sb.scrollTop = 9999;
      else {
        var cb = document.getElementById('lg-cab');
        if (cb && cb.scrollIntoView) cb.scrollIntoView({ block: 'start' });
      }
      return;
    }
    if (name === 'scrollend') {
      openScroll();
      var sbs = document.getElementById('scroll-body');
      if (sbs) sbs.scrollTop = 9999;
      return;
    }
    if (name === 'empty') {
      state.records = []; state.total = 0; state.lifeSec = 0;
      recalcToday();
      renderHeader(); openScroll();
      return;
    }
    if (name === 'set') { renderSet(); ovSet.classList.add('on'); return; }
    if (name === 'setend') {
      renderSet(); ovSet.classList.add('on');
      var scs = ovSet.querySelector('.scroll');
      if (scs) scs.scrollTop = 9999;
      return;
    }
    if (name === 'data') {
      renderSet(); ovSet.classList.add('on');
      document.getElementById('btn-data-out').click();
      return;
    }
    if (name === 'pins') { pinWrap.classList.remove('hide'); return; }
    if (name === 'bubble') { bubble('十分钟了', '该考虑起来了', true); return; }
    if (name === 'photo') {
      // 本地没有宿主，用矢量猫冒充「抓拍图」，走完整裁剪管线看票面头像的画法
      var mock2 = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(catSvg(0));
      trimPhoto(mock2).then(cropKeyboard).then(function (u) {
        loadShot('happy', u);
        renderCat(true);
      });
      return;
    }
    if (name === 'short') { start(); state.sec = 44; state.startAt = Date.now() - 44000; renderPaper(); return; }
    if (name === 'long') { start(); state.sec = 1350; state.startAt = Date.now() - 1350000; renderPaper(); return; }
    if (name === 'phone') { start(); state.sec = 600; state.startAt = Date.now() - 600000; renderPaper(); return; }
    if (name === 'effort' || name === 'stretch' || name === 'shake' || name === 'urge' || name === 'lick') {
      // 新姿势定格：effort=用力蹲坑 stretch=伸懒腰 shake=甩尾巴 urge=看表催你 lick=舔毛
      catPose = -9;
      document.getElementById('cat').innerHTML = catSvg(name === 'effort' ? 7 : name === 'stretch' ? 8 : name === 'shake' ? 9 : name === 'lick' ? 11 : 10);
      if (name === 'shake') document.getElementById('cat').classList.add('fx-shake');
      return;
    }
    if (name === 'flush' || name === 'dig') {
      // 结束动作定格：flush=猫在水箱盖上按冲水+漩涡，dig=刨砂+砂粒
      state.seat = name === 'dig' ? 1 : 2;
      state.seatRun = state.seat;
      renderSeats();
      document.getElementById('cat').classList.add('on');
      if (name === 'flush') document.getElementById('cat').classList.add('up');
      catPose = -9;
      document.getElementById('cat').innerHTML = catSvg(name === 'dig' ? 6 : 5);
      var fxE = document.getElementById(name === 'dig' ? 'fx-dig' : (state.seat === 2 ? 'fx-flush' : 'fx-flush-s'));
      if (fxE) fxE.classList.add('on');
      return;
    }
    if (name === 'squat' || name === 'squatrun') {
      state.seat = 2;
      if (name === 'squatrun') { start(); state.sec = 300; renderPaper(); renderCat(true); }
      renderSeats();
      return;
    }
    if (name === 'litter' || name === 'litterrun') {
      state.seat = 1;
      if (name === 'litterrun') { start(); state.sec = 300; renderPaper(); renderCat(true); }
      renderSeats();
      return;
    }
  }

  var qsAll = new URLSearchParams(location.search);
  var qBuddy = qsAll.get('buddy');
  if (qBuddy === 'orange' || qBuddy === 'black' || qBuddy === 'real') {
    state.buddy = qBuddy;
    state.usePhoto = qBuddy === 'real';
  }
  // 宿主可用就等 ready()（拿 locale / 猫名 / 读本地存档），否则当普通网页先跑起来
  if (api && typeof api.ready === 'function') {
    api.ready().then(function (init) {
      if (init && init.petMeta && init.petMeta.name) state.petName = init.petMeta.name;
      if (init && init.locale) state.locale = init.locale;
      return api.storage.get(STORE_KEY).then(function (d) {
        hydrate(d);
        // 先把存档里的猫照解码好再 boot，首帧就是真猫，不是占位
        return preloadShotCache();
      }).catch(function () {});
    }).catch(function () {}).then(boot);
  } else {
    boot();
  }

  var qsAll = new URLSearchParams(location.search);

  if (qsAll.get('photo') === '1') {
    // 与真机同一条管线：矢量猫冒充抓拍图 → 裁透明边 → 裁头脸
    var mockUrl = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
      catSvg(0).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ')
    );
    trimPhoto(mockUrl).then(cropKeyboard).then(function (u) {
      loadShot('happy', u);
    });
  }
  var demoName = qsAll.get('demo');
  if (demoName) {
    runDemo(demoName);
    // 自测用：virtual-time 不推进 CSS transition，关掉过渡免得截到淡入的中间帧
    receipt.style.transition = 'none';
    btnMain.style.transition = 'none';
    document.getElementById('cat').style.transition = 'none';
  }

  // 开发自测：?png=ticket 直接把生成的小票贴到页面上看效果（正常使用不会走到）
  if (new URLSearchParams(location.search).get('png') === 'ledger') {
    setTimeout(function () {
      var url = '', err = '';
      try { url = ledgerPng(); } catch (e) { err = String((e && e.stack) || e); }
      document.body.innerHTML = err
        ? '<pre style="padding:20px;font-size:12px;white-space:pre-wrap">' + err + '</pre>'
        : '<div style="padding:0;background:#ddd8cd"><img src="' + url + '" style="width:1080px;display:block"></div>';
      document.body.style.overflow = 'auto';
      window.scrollTo(0, 0);
    }, 150);
  }
  if (new URLSearchParams(location.search).get('png') === 'ticket') {
    setTimeout(function () {
      var url = '', err = '';
      try { url = ticketPng(); } catch (e) { err = String((e && e.stack) || e); }
      document.body.innerHTML = err
        ? '<pre style="padding:20px;font-size:12px;white-space:pre-wrap">' + err + '</pre>'
        : '<div style="padding:16px;background:#ddd8cd"><img src="' + url + '" style="width:460px;display:block;box-shadow:0 10px 30px rgba(0,0,0,.2)"></div>';
    }, 420);
  }
})();
