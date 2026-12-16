(function () {
  'use strict';

  var STORE_KEY = 'spinner.v1';
  var MAX_HISTORY_DAYS = 7;
  // 上限是 2600 × 2：前半程（0~2600）铺满老版本的整根速度条，
  // 越过 2600 才进「熔毁」，后半程全是真·超载区。
  var MAX_RPM = 5200;
  var BAR_RPM = 5200;
  var TIER_STEADY = 300;
  var TIER_FAST = 900;
  var TIER_OVER = 1800;
  // 2600 是老版本的天花板，留作熔毁线的锚点，正好是速度条 50% 的刻度位置
  var TIER_MELT = 2600;
  var MAX_RUNS = 6;

  // 三个叶片按 0°/120°/240° 均布，转角对 120° 取模之后才是人眼看到的变化量。
  // 一步超过 60° 时视觉会挑更短的路径，于是转速越高反而越像在倒转（车轮效应）。
  // 所以可见转角用软饱和压到 55° 以内：只要角度一直增，方向就永远朝前。
  var VISUAL_STEP_CAP = 55;
  // 软饱和的「半速点」：转角到这里时差不多用掉一半的可见行程。
  // 取 26° 让 300 RPM 以下基本线性（慢转看得清），再往上逐渐吃满并停在 55°。
  var VISUAL_KNEE = 26;
  // 模糊从 400 RPM 起递增到满速，让高频区和低速区在视觉上仍然分得开
  var BLUR_FROM_RPM = 400;

  // 单步可见转角：deg 越大越接近 VISUAL_STEP_CAP，但永远不会超过，
  // 同时严格单调递增 —— 不会像硬截断那样把高速区全压成同一个速度。
  function visualStep(deg) {
    if (deg <= 0) return deg;
    return VISUAL_STEP_CAP * (deg / (deg + VISUAL_KNEE));
  }

  // 兜底猫 SVG 的 viewBox 是 0 0 280 210：
  // - 两只耳朵是两根尖刺，耳尖大约在 y=8
  // - 两耳之间真正能坐东西的是颅顶，在 y=26
  // 没有猫图抓拍时（权限被拒、快照失败）必须用颅顶当锚点，
  // 不能用 state.catTopRatio 的抓拍默认值 0.22，否则陀螺会压到额头上盖住耳朵。
  var FALLBACK_CAT_VB_H = 210;
  var FALLBACK_CAT_SKULL_Y = 26;
  var FALLBACK_HEAD_RATIO = FALLBACK_CAT_SKULL_Y / FALLBACK_CAT_VB_H;

  var I18N = {
    zh: {
      appName: '指尖陀螺',
      tierStop: '停着',
      tierSlow: '慢转',
      tierSteady: '稳转',
      tierFast: '高速',
      tierOver: '超载',
      tierMelt: '熔毁',
      tierMax: '极限',
      nextTier: '再 {n} 到{tier}',
      best: '最佳 {n}',
      statTurns: '今日圈数',
      statTotal: '累计圈数',
      statFlicks: '今日拨动',
      flick: '轻推一把',
      spinHard: '猛转',
      stop: '按住停',
      dockTitle: '贴猫小条',
      dockOn: '已同步 RPM',
      dockOff: '小条已收起',
      details: '陀螺的底细',
      timeline: '最近几次转速',
      timelineEmpty: '陀螺还没转过，先甩一把',
      timelineSum: '{n} 次 · 最高 {r}',
      detailsSum: '今天拨了 {n} 次 · 峰值 {r}',
      history: '最近七天',
      historyAvg: '区间峰值 {n}',
      settings: '陀螺的规矩',
      settingsOpen: '打开陀螺设置',
      settingsBack: '返回陀螺',
      settingsNote: '只在技能开着时生效',
      theme: '陀螺配色',
      friction: '摩擦手感',
      bubble: '桌面气泡',
      sway: '猫跟着晃',
      copy: '复制成绩图',
      save: '保存高清 PNG',
      copied: '成绩图复制好了，去群里显摆吧',
      saved: '存好了：{path}',
      copyFail: '没复制成，再点一次？',
      saveFail: '没存成，再点一次？',
      resetToday: '今日归零',
      clearHistory: '全清了',
      resetOk: '今天重新开始',
      clearOk: '记录清空了，陀螺失忆了',
      resetConfirm: '再点一下，今天就从零开始',
      clearConfirm: '再点一下，记录就真没了',
      privacy: '🔒 只存转速 · 不联网 · 不看你键盘',
      hintDrag: '按住陀螺左右甩，松手就开转',
      hintSpin: '继续甩，看能不能破纪录',
      hintOver: '要飞了，按住停能刹住',
      hintMelt: '熔毁区！猫的头顶快冒烟了',
      demoNote: '这是示例数据，装上桌面端就能看见自家猫',
      posterTitle: '陀螺成绩单',
      posterToday: '今日最高',
      posterFlicks: '今日拨动',
      posterTurns: '今日圈数',
      posterBest: '历史最佳',
      posterLocal: 'KuroCat · 只存在本地 · 不联网',
      bubbles: {
        stop: [
          '顶稳了，甩我一把试试',
          '陀螺落好了，等你下手',
          '猫一动不动，怕陀螺掉下来',
          '我稳着呢，来啊'
        ],
        slow: [
          '慢慢悠悠，猫都困了',
          '这也叫转？再使点劲',
          '刚热身，别急着夸我',
          '有点意思了，继续'
        ],
        steady: [
          '稳了稳了，猫开始摇尾巴',
          '这个节奏猫很满意',
          '手感对了，再来一把',
          '照这样下去能破纪录'
        ],
        fast: [
          '猫的头顶在嗡嗡响',
          '转这么快，猫毛都立起来了',
          '再快一点，猫要起飞了',
          '稳住！猫已经不敢眨眼'
        ],
        over: [
          '超载了，猫的耳朵在抖',
          '要飞走了，快抓住',
          '猫：这玩意儿转得我头晕',
          '继续！猫陪你一起疯'
        ],
        melt: [
          '熔毁了，猫的头顶在冒烟',
          '这已经不是陀螺，是风扇',
          '猫：我不认识这个转速',
          '陀螺在尖叫，猫也在'
        ]
      },
      bubbleTitle: '陀螺 {r} RPM',
      bubbleSub: '{tier} · 猫的头顶都要起飞了',
      bubbleRecord: '新纪录 {r} RPM',
      bubbleRecordSub: '{tier} · 猫说这手法可以吹一年',
      themeNames: { violet: '薰衣草', mint: '薄荷', amber: '琥珀', rose: '玫瑰' },
      frictionNames: { soft: '顺滑', normal: '标准', grip: '紧一点' },
      weekdays: ['日', '一', '二', '三', '四', '五', '六'],
      quotes: {
        melt: [
          '陀螺已经进入物理课本的反面。',
          '这个转速，猫的头顶在发光。',
          '别停下，猫想看看世界纪录长什么样。'
        ],
        over: [
          '猫头顶的陀螺快过猫的理智。',
          '这转速，猫已经不认识你了。',
          '陀螺在飞，猫在飘。'
        ],
        fast: [
          '手感不错，猫的尾巴跟着打拍子。',
          '转得漂亮，猫勉强给你鼓个掌。',
          '这个速度，够猫看一整天。'
        ],
        steady: [
          '不紧不慢，猫开始打哈欠。',
          '节奏在线，陀螺很给面子。',
          '这样转下去，猫能睡着。'
        ],
        idle: [
          '陀螺歇着，猫也歇着。',
          '还没开始转，猫已经等急了。',
          '一只停着的陀螺，和一只无聊的猫。'
        ]
      }
    },
    en: {
      appName: 'Fidget Spinner',
      tierStop: 'Idle',
      tierSlow: 'Slow',
      tierSteady: 'Steady',
      tierFast: 'Fast',
      tierOver: 'Overdrive',
      tierMelt: 'Meltdown',
      tierMax: 'the limit',
      nextTier: '{n} more to {tier}',
      best: 'Best {n}',
      statTurns: 'Turns today',
      statTotal: 'Turns total',
      statFlicks: 'Flicks today',
      flick: 'Light flick',
      spinHard: 'Hard spin',
      stop: 'Hold to stop',
      dockTitle: 'Skill Dock',
      dockOn: 'RPM mirrored',
      dockOff: 'Dock cleared',
      details: 'Spinner details',
      timeline: 'Recent spins',
      timelineEmpty: 'Nothing spun yet — give it a flick',
      timelineSum: '{n} spins · peak {r}',
      detailsSum: '{n} flicks today · peak {r}',
      history: 'Last seven days',
      historyAvg: 'Range peak {n}',
      settings: 'House rules',
      settingsOpen: 'Open spinner settings',
      settingsBack: 'Back to the spinner',
      settingsNote: 'Only while the skill is open',
      theme: 'Blade colours',
      friction: 'Friction',
      bubble: 'Desktop bubble',
      sway: 'Cat sways',
      copy: 'Copy the score card',
      save: 'Save HD PNG',
      copied: 'Score card copied — go show it off',
      saved: 'Saved: {path}',
      copyFail: 'Did not copy. Try again?',
      saveFail: 'Did not save. Try again?',
      resetToday: 'Reset today',
      clearHistory: 'Wipe it all',
      resetOk: 'Today starts over',
      clearOk: 'Wiped. The spinner forgot everything.',
      resetConfirm: 'Tap again to start today over',
      clearConfirm: 'Tap again and it is really gone',
      privacy: '🔒 Spin data only · No network · No keystrokes',
      hintDrag: 'Drag the spinner sideways, let go and it spins',
      hintSpin: 'Keep flicking — can you beat the record?',
      hintOver: 'It is flying. Hold stop to brake.',
      hintMelt: 'Meltdown zone — the cat head is smoking',
      demoNote: 'Sample data — install the desktop app to see your own cat',
      posterTitle: 'Spinner Score Card',
      posterToday: 'Today peak',
      posterFlicks: 'Flicks',
      posterTurns: 'Turns',
      posterBest: 'All-time best',
      posterLocal: 'KuroCat · stays local · no network',
      bubbles: {
        stop: [
          'Sitting pretty. Flick me.',
          'Balanced on the cat. Your move.',
          'The cat is frozen so I do not fall',
          'Ready when you are'
        ],
        slow: [
          'Barely moving. The cat yawned.',
          'That is it? Push harder.',
          'Just warming up',
          'Now we are talking'
        ],
        steady: [
          'Nice and steady — tail is wagging',
          'The cat approves this rhythm',
          'Good feel. One more.',
          'On pace for a record'
        ],
        fast: [
          'The cat head is humming',
          'Spinning this fast, fur stands up',
          'Faster — the cat might take off',
          'Hold it! The cat stopped blinking'
        ],
        over: [
          'Overdrive. Ears are shaking.',
          'About to fly — grab it',
          'Cat says: this is dizzying',
          'Keep going. The cat is in.'
        ],
        melt: [
          'Meltdown. The cat head is smoking.',
          'That is no longer a spinner, it is a fan',
          'Cat: I do not know this speed',
          'The spinner is screaming. So is the cat.'
        ]
      },
      bubbleTitle: 'Spinner at {r} RPM',
      bubbleSub: '{tier} · the cat head is about to lift off',
      bubbleRecord: 'New record {r} RPM',
      bubbleRecordSub: '{tier} · the cat says that was clean',
      themeNames: { violet: 'Lavender', mint: 'Mint', amber: 'Amber', rose: 'Rose' },
      frictionNames: { soft: 'Slick', normal: 'Standard', grip: 'Grippy' },
      weekdays: ['S', 'M', 'T', 'W', 'T', 'F', 'S'],
      quotes: {
        melt: [
          'The spinner crossed into the wrong side of physics.',
          'At this speed the cat head is glowing.',
          'Do not stop — the cat wants to see a world record.'
        ],
        over: [
          'The spinner outran the cat\u2019s common sense.',
          'At this speed the cat no longer recognises you.',
          'Spinner flying, cat floating.'
        ],
        fast: [
          'Good hands — the tail keeps time.',
          'Clean spin. The cat claps once.',
          'Fast enough to entertain a cat all day.'
        ],
        steady: [
          'Unhurried. The cat started yawning.',
          'On rhythm. The spinner is being polite.',
          'Keep this up and the cat falls asleep.'
        ],
        idle: [
          'Spinner resting, cat resting.',
          'Not spinning yet — the cat is waiting.',
          'A still spinner and a bored cat.'
        ]
      }
    }
  };

  var THEMES = {
    violet: ['#a99cf7', '#7c6cf0', '#5b49d6'],
    mint: ['#7fe0c8', '#33c1a3', '#1e9b83'],
    amber: ['#f6c471', '#e79a34', '#c47a1c'],
    rose: ['#f4a3bd', '#e2668a', '#bf476b']
  };

  var FRICTION = { soft: 0.18, normal: 0.3, grip: 0.5 };

  var state = {
    lang: 'zh',
    host: false,
    ready: false,
    prefs: {
      theme: 'violet',
      friction: 'normal',
      dock: true,
      bubble: true,
      sway: true
    },
    rpm: 0,
    angle: 0,
    dragging: false,
    braking: false,
    dragVel: 0,
    lastPointerX: 0,
    lastPointerT: 0,
    lastFrameAt: 0,
    frameId: 0,
    turnsToday: 0,
    flicksToday: 0,
    turnsTotal: 0,
    best: 0,
    days: {},
    runs: [],
    today: '',
    catUrl: '',
    catTopRatio: 0.22,
    catCenterX: 0.5,
    petMeta: null,
    detailsOpen: false,
    toastTimer: null,
    lastUiAt: 0,
    lastCountAt: 0,
    lastDockAt: 0,
    lastBubbleAt: 0,
    lastCardBubbleAt: 0,
    lastTier: 'stop',
    lastBubbleLine: '',
    confirming: '',
    confirmAt: 0,
    dockVisible: false,
    bgTimer: 0,
    bgAt: 0,
  };

  function $(id) {
    return document.getElementById(id);
  }

  function dict() {
    return I18N[state.lang] || I18N.zh;
  }

  function fmt(tpl, map) {
    var out = tpl;
    for (var k in map) {
      if (Object.prototype.hasOwnProperty.call(map, k)) {
        out = out.split('{' + k + '}').join(String(map[k]));
      }
    }
    return out;
  }

  function clamp(n, lo, hi) {
    return Math.min(hi, Math.max(lo, n));
  }

  function num(n) {
    var v = Math.max(0, Math.round(Number(n) || 0));
    return v.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  function pad2(n) {
    return (n < 10 ? '0' : '') + n;
  }

  function dateKey(d) {
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  function todayKey() {
    return dateKey(new Date());
  }

  function shiftKey(key, delta) {
    var p = key.split('-');
    var d = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
    d.setDate(d.getDate() + delta);
    return dateKey(d);
  }

  function clockHM(d) {
    return pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }

  function pickLine(pool) {
    if (!pool || !pool.length) return '';
    return pool[Math.floor(Math.random() * pool.length)];
  }

  /* ---------- 档位 ---------- */

  function tierOf(rpm) {
    if (rpm >= TIER_MELT) return 'melt';
    if (rpm >= TIER_OVER) return 'over';
    if (rpm >= TIER_FAST) return 'fast';
    if (rpm >= TIER_STEADY) return 'steady';
    if (rpm >= 1) return 'slow';
    return 'stop';
  }

  function tierRank(tier) {
    return { stop: 0, slow: 1, steady: 2, fast: 3, over: 4, melt: 5 }[tier] || 0;
  }

  function tierLabel(tier) {
    var d = dict();
    return {
      stop: d.tierStop,
      slow: d.tierSlow,
      steady: d.tierSteady,
      fast: d.tierFast,
      over: d.tierOver,
      melt: d.tierMelt
    }[tier] || d.tierStop;
  }

  function nextTierHint(rpm) {
    var d = dict();
    if (rpm >= MAX_RPM) return d.tierMax;
    if (rpm >= TIER_MELT) return fmt(d.nextTier, { n: Math.ceil(MAX_RPM - rpm), tier: d.tierMax });
    if (rpm >= TIER_OVER) return fmt(d.nextTier, { n: Math.ceil(TIER_MELT - rpm), tier: d.tierMelt });
    if (rpm < TIER_STEADY) return fmt(d.nextTier, { n: Math.ceil(TIER_STEADY - rpm), tier: d.tierSteady });
    if (rpm < TIER_FAST) return fmt(d.nextTier, { n: Math.ceil(TIER_FAST - rpm), tier: d.tierFast });
    return fmt(d.nextTier, { n: Math.ceil(TIER_OVER - rpm), tier: d.tierOver });
  }

  /* ---------- 存储 ---------- */

  function ensureDay() {
    var key = state.today;
    if (!state.days[key] || typeof state.days[key] !== 'object') {
      state.days[key] = { turns: 0, flicks: 0, peak: 0 };
    }
    var d = state.days[key];
    d.turns = Math.max(0, Math.round(Number(d.turns) || 0));
    d.flicks = Math.max(0, Math.round(Number(d.flicks) || 0));
    d.peak = Math.max(0, Math.round(Number(d.peak) || 0));
    return d;
  }

  function pruneDays() {
    var keys = Object.keys(state.days).sort();
    while (keys.length > MAX_HISTORY_DAYS) {
      delete state.days[keys.shift()];
    }
  }

  function loadStore() {
    if (!window.KuroSkill || !window.KuroSkill.storage) return Promise.resolve(null);
    return window.KuroSkill.storage.get(STORE_KEY).catch(function () {
      return null;
    });
  }

  function saveStore() {
    pruneDays();
    if (!window.KuroSkill || !window.KuroSkill.storage) return Promise.resolve();
    var payload = {
      prefs: state.prefs,
      days: state.days,
      best: state.best,
      turnsTotal: state.turnsTotal,
      runs: state.runs.slice(-MAX_RUNS)
    };
    return window.KuroSkill.storage.set(STORE_KEY, payload).catch(function () {});
  }

  function applyStore(raw) {
    if (!raw || typeof raw !== 'object') return;
    if (raw.prefs && typeof raw.prefs === 'object') {
      var p = raw.prefs;
      state.prefs = {
        theme: THEMES[p.theme] ? p.theme : 'violet',
        friction: FRICTION[p.friction] ? p.friction : 'normal',
        dock: p.dock !== false,
        bubble: p.bubble !== false,
        sway: p.sway !== false
      };
    }
    if (raw.days && typeof raw.days === 'object') {
      var clean = {};
      var keys = Object.keys(raw.days);
      for (var i = 0; i < keys.length; i++) {
        var k = keys[i];
        if (!/^\d{4}-\d{2}-\d{2}$/.test(k)) continue;
        var d = raw.days[k];
        if (!d || typeof d !== 'object') continue;
        clean[k] = {
          turns: clamp(Number(d.turns) || 0, 0, 5000000),
          flicks: clamp(Number(d.flicks) || 0, 0, 100000),
          peak: clamp(Number(d.peak) || 0, 0, 100000)
        };
      }
      state.days = clean;
    }
    if (typeof raw.best === 'number') state.best = clamp(raw.best, 0, 100000);
    if (typeof raw.turnsTotal === 'number') state.turnsTotal = clamp(raw.turnsTotal, 0, 50000000);
    if (Array.isArray(raw.runs)) {
      var runs = [];
      for (var j = 0; j < raw.runs.length; j++) {
        var r = raw.runs[j];
        if (!r || typeof r !== 'object') continue;
        runs.push({ t: String(r.t || '--:--').slice(0, 5), rpm: clamp(Number(r.rpm) || 0, 0, 100000) });
      }
      state.runs = runs.slice(-MAX_RUNS);
    }
  }

  /* ---------- 渲染 ---------- */

  function applyTheme() {
    var theme = THEMES[state.prefs.theme] || THEMES.violet;
    var root = document.documentElement;
    root.style.setProperty('--blade-a', theme[0]);
    root.style.setProperty('--blade-b', theme[1]);
    root.style.setProperty('--blade-c', theme[2]);
  }

  function renderHeader() {
    var d = dict();
    $('brand-name').textContent = d.appName;
    $('today-date').textContent = state.today;
    $('lbl-flick').textContent = d.flick;
    $('lbl-spin-hard').textContent = d.spinHard;
    $('lbl-stop').textContent = d.stop;
    $('lbl-dock-title').textContent = d.dockTitle;
    $('lbl-details').textContent = d.details;
    $('lbl-details-title').textContent = d.details;
    $('lbl-timeline').textContent = d.timeline;
    $('lbl-history').textContent = d.history;
    $('lbl-settings').textContent = d.settings;
    $('remind-hint').textContent = d.settingsNote;
    $('lbl-theme').textContent = d.theme;
    $('lbl-friction').textContent = d.friction;
    $('lbl-bubble').textContent = d.bubble;
    $('lbl-sway').textContent = d.sway;
    $('lbl-copy').textContent = d.copy;
    $('lbl-save').textContent = d.save;
    $('lbl-reset-today').textContent = d.resetToday;
    $('lbl-clear-history').textContent = d.clearHistory;
    $('privacy-pill').textContent = d.privacy;
    $('btn-settings').setAttribute('aria-label', d.settings);
  }

  function renderStats() {
    var day = ensureDay();
    $('stat-turns').textContent = num(day.turns);
    $('stat-total').textContent = num(state.turnsTotal);
    $('stat-flicks').textContent = num(day.flicks);
  }

  function renderSpeed() {
    var d = dict();
    var tier = tierOf(state.rpm);
    var rpmText = Math.round(state.rpm);
    $('rpm-value').textContent = num(rpmText);
    $('rpm-value').style.color = tier === 'melt' ? 'var(--melt)' : tier === 'over' ? 'var(--rose)' : tier === 'fast' ? 'var(--mint)' : 'var(--accent-deep)';

    var chip = $('tier-chip');
    chip.textContent = tierLabel(tier);
    chip.className = 'tier-chip' + (tier === 'steady' ? ' steady' : tier === 'fast' ? ' fast' : tier === 'over' ? ' over' : tier === 'melt' ? ' melt' : '');

    $('speed-fill').style.width = Math.round(clamp(state.rpm / BAR_RPM, 0, 1) * 100) + '%';
    $('tier-next').textContent = nextTierHint(state.rpm);
    $('best-rpm').textContent = fmt(d.best, { n: num(state.best) });

    var visual = $('cat-visual');
    var spinner = $('spinner');
    spinner.classList.toggle('fast', tier === 'fast');
    spinner.classList.toggle('over', tier === 'over');
    spinner.classList.toggle('melt', tier === 'melt');
    spinner.classList.toggle('hot', tier === 'fast' || tier === 'over' || tier === 'melt');

    // 转速越高叶片越糊：可见转角被软饱和压住之后，靠模糊来区分「快」和「更快」。
    // 上限只给到 1.5px —— blur 会把绘制范围往外扩，糊过头会越过耳尖压住耳朵。
    var blur = clamp((state.rpm - BLUR_FROM_RPM) / (MAX_RPM - BLUR_FROM_RPM), 0, 1);
    spinner.style.setProperty('--blade-blur', (blur * 1.5).toFixed(2) + 'px');

    var swayOn = state.prefs.sway && (tier === 'steady' || tier === 'fast' || tier === 'over' || tier === 'melt');
    visual.classList.toggle('sway', !!swayOn);
    visual.classList.toggle('fast', tier === 'fast' || tier === 'over' || tier === 'melt');
    visual.classList.toggle('melt', tier === 'melt');

    var bubble = $('cat-bubble');
    bubble.classList.toggle('hot', tier === 'over');
    bubble.classList.toggle('melt', tier === 'melt');
  }

  function renderBubble(force, line) {
    var el = $('cat-bubble');
    if (!force && state.lastCardBubbleAt && Date.now() - state.lastCardBubbleAt < 2600) return;
    var next = line || pickLine(dict().bubbles[tierOf(state.rpm)] || dict().bubbles.stop);
    if (!next) return;
    if (next === state.lastBubbleLine) {
      next = pickLine(dict().bubbles[tierOf(state.rpm)] || dict().bubbles.stop) || next;
    }
    state.lastCardBubbleAt = Date.now();
    state.lastBubbleLine = next;
    el.textContent = next;
    el.classList.remove('pop');
    void el.offsetWidth;
    el.classList.add('pop');
  }

  function renderHint(tier) {
    var d = dict();
    var el = $('flick-hint');
    el.textContent = tier === 'melt' ? d.hintMelt : tier === 'over' ? d.hintOver : state.flicksToday > 0 ? d.hintSpin : d.hintDrag;
  }

  // 最近几次转速画成折线：横轴是先后顺序，纵轴是 RPM，
  // 一眼能看出这一阵子是越甩越高还是越甩越没劲
  function renderTimeline() {
    var d = dict();
    var wrap = $('timeline-list');
    wrap.innerHTML = '';
    if (!state.runs.length) {
      var empty = document.createElement('span');
      empty.className = 'tl-empty';
      empty.textContent = d.timelineEmpty;
      wrap.appendChild(empty);
      $('timeline-sum').textContent = '--';
      return;
    }

    var list = state.runs.slice(-MAX_RUNS);
    var peak = 0;
    var i;
    for (i = 0; i < list.length; i++) {
      if (list[i].rpm > peak) peak = list[i].rpm;
    }

    var W = 300;
    var H = 88;
    var padL = 10;
    var padR = 16;
    var padT = 12;
    var padB = 16;
    var plotW = W - padL - padR;
    var plotH = H - padT - padB;

    // 纵轴顶取「峰值向上取整到整百」再留一成余量，别让折线贴天花板
    var topRpm = Math.max(TIER_STEADY, Math.ceil(peak / 100) * 100);
    topRpm = Math.ceil((topRpm * 1.15) / 100) * 100;

    function px(idx) {
      if (list.length === 1) return padL + plotW / 2;
      return padL + (plotW * idx) / (list.length - 1);
    }
    function py(v) {
      return padT + plotH - plotH * clamp(v / topRpm, 0, 1);
    }

    var pts = [];
    for (i = 0; i < list.length; i++) {
      pts.push([px(i), py(list[i].rpm)]);
    }

    var line = '';
    for (i = 0; i < pts.length; i++) {
      line += (i ? 'L' : 'M') + pts[i][0].toFixed(1) + ' ' + pts[i][1].toFixed(1) + ' ';
    }
    var baseY = (padT + plotH).toFixed(1);
    var area = line + 'L' + pts[pts.length - 1][0].toFixed(1) + ' ' + baseY +
      ' L' + pts[0][0].toFixed(1) + ' ' + baseY + ' Z';

    var svg = '<svg class="tl-chart" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true">';
    svg += '<defs><linearGradient id="tlFill" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0%" stop-color="#7c6cf0" stop-opacity="0.22"/>' +
      '<stop offset="100%" stop-color="#7c6cf0" stop-opacity="0"/>' +
      '</linearGradient></defs>';

    // 横向网格线（半量程与满量程）
    var ticks = [0.5, 1];
    for (i = 0; i < ticks.length; i++) {
      var gy = (padT + plotH - plotH * ticks[i]).toFixed(1);
      svg += '<line class="tl-grid" x1="' + padL + '" y1="' + gy + '" x2="' + (W - padR) + '" y2="' + gy + '"/>';
    }

    svg += '<path class="tl-area" d="' + area + '"/>';
    svg += '<path class="tl-line" d="' + line.trim() + '"/>';

    for (i = 0; i < pts.length; i++) {
      var isPeak = list[i].rpm === peak;
      svg += '<circle class="tl-pt' + (isPeak ? ' peak' : '') + '" cx="' + pts[i][0].toFixed(1) +
        '" cy="' + pts[i][1].toFixed(1) + '" r="' + (isPeak ? 3.4 : 2.5) + '"/>';
    }
    svg += '</svg>';

    // 时间标签按数据点的实际 x 定位，否则会和折线错位
    var labels = '<div class="tl-labels">';
    for (i = 0; i < list.length; i++) {
      var pct = (pts[i][0] / W) * 100;
      labels += '<span class="tl-time" style="left:' + pct.toFixed(2) + '%">' + list[i].t + '</span>';
    }
    labels += '</div>';

    wrap.innerHTML = svg + labels;
    wrap.title = list
      .map(function (r) {
        return r.t + ' · ' + num(r.rpm) + ' RPM';
      })
      .join('\n');
    $('timeline-sum').textContent = fmt(d.timelineSum, { n: list.length, r: num(peak) + ' RPM' });
  }

  function renderHistory() {
    var d = dict();
    var wrap = $('history-bars');
    var keys = [];
    var i;
    for (i = 6; i >= 0; i--) keys.push(shiftKey(state.today, -i));
    var peaks = [];
    // 基线仍是 1800：七天都没到超载时柱子按老比例画，别因为上限抬高就集体变矮
    var maxPeak = TIER_OVER;
    for (i = 0; i < keys.length; i++) {
      var v = state.days[keys[i]] ? Number(state.days[keys[i]].peak) || 0 : 0;
      peaks.push(v);
      if (v > maxPeak) maxPeak = v;
    }
    wrap.innerHTML = '';
    for (i = 0; i < keys.length; i++) {
      var key = keys[i];
      var peak = peaks[i];
      var col = document.createElement('div');
      col.className = 'hb-col';
      var barWrap = document.createElement('div');
      barWrap.className = 'hb-bar-wrap';
      var bar = document.createElement('div');
      var barTier = peak >= TIER_MELT ? ' melt' : peak >= TIER_OVER ? ' over' : peak >= TIER_FAST ? ' fast' : '';
      bar.className = 'hb-bar' + barTier + (key === state.today ? ' today' : '');
      bar.style.height = Math.max(4, clamp(peak / maxPeak, 0, 1) * 100) + '%';
      bar.title = key + ' · ' + num(peak) + ' RPM';
      barWrap.appendChild(bar);
      var p = key.split('-');
      var dow = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2])).getDay();
      var label = document.createElement('span');
      label.className = 'hb-label' + (key === state.today ? ' today' : '');
      label.textContent = d.weekdays[dow];
      col.appendChild(barWrap);
      col.appendChild(label);
      wrap.appendChild(col);
    }
    var top = 0;
    for (i = 0; i < peaks.length; i++) if (peaks[i] > top) top = peaks[i];
    $('history-avg').textContent = fmt(d.historyAvg, { n: num(top) + ' RPM' });
  }

  function renderDetailsSub() {
    var day = ensureDay();
    var el = $('details-sub');
    // 有历史拨动记录（含跨天的 runs）就不该显示「还没转过」
    var hasRuns = state.runs.length > 0;
    var hasFlicks = day.flicks > 0;
    if (!hasRuns && !hasFlicks) {
      el.textContent = dict().timelineEmpty;
    } else {
      // 峰值要覆盖全部 runs，不能只看最后一条，否则会和折线图标题的「最高」打架
      var peak = Number(day.peak) || 0;
      for (var i = 0; i < state.runs.length; i++) {
        var rv = Number(state.runs[i].rpm) || 0;
        if (rv > peak) peak = rv;
      }
      el.textContent = fmt(dict().detailsSum, {
        n: num(hasFlicks ? day.flicks : state.runs.length),
        r: num(Math.round(peak)) + ' RPM'
      });
    }
    $('details-sum').textContent = el.textContent;
  }

  function renderSettings() {
    var d = dict();
    var themeWrap = $('theme-chips');
    var fricWrap = $('friction-chips');
    themeWrap.innerHTML = '';
    fricWrap.innerHTML = '';

    Object.keys(THEMES).forEach(function (key) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'chip' + (state.prefs.theme === key ? ' active' : '');
      btn.textContent = d.themeNames[key] || key;
      btn.addEventListener('click', function () {
        state.prefs.theme = key;
        applyTheme();
        saveStore();
        renderSettings();
      });
      themeWrap.appendChild(btn);
    });

    Object.keys(FRICTION).forEach(function (key) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'chip' + (state.prefs.friction === key ? ' active' : '');
      btn.textContent = d.frictionNames[key] || key;
      btn.addEventListener('click', function () {
        state.prefs.friction = key;
        saveStore();
        renderSettings();
      });
      fricWrap.appendChild(btn);
    });

    $('chk-bubble').checked = !!state.prefs.bubble;
    $('chk-sway').checked = !!state.prefs.sway;
    $('chk-dock').checked = !!state.prefs.dock;
    renderDockRow();
  }

  function renderGearButton() {
    var gear = $('btn-settings');
    if (!gear) return;
    var d = dict();
    // 图标是内联 SVG，靠 is-back 切换，不能再用 textContent 覆盖
    gear.classList.toggle('is-back', state.detailsOpen);
    gear.setAttribute('aria-label', state.detailsOpen ? d.settingsBack : d.settingsOpen);
    gear.setAttribute('aria-expanded', state.detailsOpen ? 'true' : 'false');
  }

  function renderCat() {
    var img = $('cat-img');
    var fb = $('cat-fallback');
    if (state.catUrl) {
      var name = state.petMeta && state.petMeta.name ? String(state.petMeta.name) : 'KuroCat';
      img.onload = function () {
        placeSpinner();
      };
      img.src = state.catUrl;
      img.alt = name + ' · KuroCat';
      img.hidden = false;
      fb.hidden = true;
    } else {
      img.hidden = true;
      fb.hidden = false;
    }
    placeSpinner();
  }
  function renderDockRow() {
    var d = dict();
    var row = document.querySelector('.dock-row');
    var on = !!state.prefs.dock;
    $('dock-meta').textContent = on ? d.dockOn : d.dockOff;
    if (row) row.classList.toggle('off', !on);
  }

  function renderAll() {
    renderHeader();
    renderStats();
    renderSpeed();
    renderTimeline();
    renderHistory();
    renderSettings();
    renderDetailsSub();
    renderCat();
    renderHint(tierOf(state.rpm));
    $('details').hidden = !state.detailsOpen;
    var card = $('spinner-card');
    if (card) card.classList.toggle('details-open', state.detailsOpen);
    $('btn-details').setAttribute('aria-expanded', state.detailsOpen ? 'true' : 'false');
    renderGearButton();
  }

  /* ---------- 物理 ---------- */

  function applyAngle() {
    $('spinner').style.transform = 'rotate(' + state.angle.toFixed(2) + 'deg)';
  }

  function startLoop() {
    if (state.frameId) return;
    state.lastFrameAt = 0;
    state.frameId = window.requestAnimationFrame(frame);
  }

  function stopLoop() {
    if (!state.frameId) return;
    window.cancelAnimationFrame(state.frameId);
    state.frameId = 0;
  }

  // 窗口收起后 rAF 会被浏览器挂起，转速会停在那儿不动。
  // 用一个不受 rAF 节流影响的定时器接管物理步进，
  // 这样面板关掉之后 Dock 小条和头顶气泡还能继续跑。
  function startBgLoop() {
    if (state.bgTimer) return;
    state.bgAt = Date.now();
    state.bgTimer = window.setInterval(function () {
      if (state.rpm <= 0 && !state.dragging) {
        stopBgLoop();
        return;
      }
      var now = Date.now();
      var dt = (now - state.bgAt) / 1000;
      state.bgAt = now;
      if (dt <= 0) return;
      step(Math.min(0.25, dt), now);
    }, 100);
  }

  function stopBgLoop() {
    if (!state.bgTimer) return;
    window.clearInterval(state.bgTimer);
    state.bgTimer = 0;
  }

  // 单步积分：rAF 与后台定时器共用，保证两条路径的手感完全一致
  function step(dt, now) {
    var before = tierOf(state.rpm);

    if (state.braking) {
      state.rpm = Math.max(0, state.rpm - 1400 * dt);
    } else if (!state.dragging) {
      var k = FRICTION[state.prefs.friction] || FRICTION.normal;
      state.rpm = Math.max(0, state.rpm * Math.exp(-k * dt) - 14 * dt);
      if (state.rpm < 1) state.rpm = 0;
    }

    if (state.rpm > 0) {
      // 真实转角决定圈数，可见转角决定画面：
      // 可见转角用软饱和压进 55°，既保证方向永远朝前，又保留高速更快的观感
      var deg = state.rpm * 6 * dt;
      var visDeg = visualStep(deg);
      state.angle = (state.angle + visDeg) % 360;
      applyAngle();
      if (!state.dragging && !state.braking) accumulateTurns(deg);
    }

    var after = tierOf(state.rpm);
    var uiDue = now - state.lastUiAt > 90;
    if (uiDue && (state.rpm > 0 || before !== after)) {
      state.lastUiAt = now;
      if (isVisible()) {
        renderSpeed();
        renderHint(after);
      }
      if (after !== before) onTierChange(before, after);
      var day = ensureDay();
      if (Math.round(state.rpm) > day.peak) {
        day.peak = Math.round(state.rpm);
        saveStoreSoon();
      }
    }

    updateDock(false);
    return before;
  }

  function isVisible() {
    return document.visibilityState !== 'hidden';
  }

  function frame(now) {
    state.frameId = window.requestAnimationFrame(frame);
    if (!state.lastFrameAt) state.lastFrameAt = now;
    var dt = Math.min(0.1, (now - state.lastFrameAt) / 1000);
    state.lastFrameAt = now;
    if (dt <= 0) return;

    var before = step(dt, now);

    if (state.rpm <= 0 && !state.dragging) {
      stopLoop();
      if (before !== 'stop') {
        renderSpeed();
        renderStats();
        renderTimeline();
        renderHistory();
        renderDetailsSub();
        renderBubble(true, pickLine(dict().bubbles.stop));
      }
      saveStore();
    }
  }

  var saveSoonAt = 0;

  function saveStoreSoon() {
    var now = Date.now();
    if (saveSoonAt && now - saveSoonAt < 4000) return;
    saveSoonAt = now;
    saveStore();
  }

  function accumulateTurns(deg) {
    var delta = deg / 360;
    if (delta <= 0) return;
    var day = ensureDay();
    day.turns = Math.min(5000000, day.turns + delta);
    state.turnsTotal = Math.min(50000000, state.turnsTotal + delta);
    var now = Date.now();
    if (now - (state.lastCountAt || 0) > 320) {
      state.lastCountAt = now;
      $('stat-turns').textContent = num(day.turns);
      $('stat-total').textContent = num(state.turnsTotal);
    }
  }

  function onTierChange(before, after) {
    if (tierRank(after) > tierRank(before)) {
      renderBubble(true);
      fireBubble(after);
    }
  }

  function fireBubble(tier) {
    if (!state.prefs.bubble) return;
    var now = Date.now();
    if (now - state.lastBubbleAt < 8000) return;
    var api = window.KuroSkill;
    if (!api || !api.bubble || typeof api.bubble.show !== 'function') return;
    state.lastBubbleAt = now;
    var d = dict();
    var rpm = Math.round(state.rpm);
    var accent = tier === 'melt' ? 'amber' : tier === 'over' ? 'rose' : tier === 'fast' ? 'violet' : 'sky';
    try {
      api.bubble.show({
        title: fmt(d.bubbleTitle, { r: num(rpm) }),
        sub: fmt(d.bubbleSub, { tier: tierLabel(tier) }),
        accent: accent,
        ttlMs: 5200
      });
    } catch (e) {}
  }

  function updateDock(force) {
    if (!state.ready) return;
    var api = window.KuroSkill;
    if (!api || !api.dock) return;

    if (!state.prefs.dock) {
      if (state.dockVisible) clearDock();
      return;
    }

    var now = Date.now();
    if (!force && now - state.lastDockAt < 600) return;
    state.lastDockAt = now;
    if (typeof api.dock.set !== 'function') return;
    state.dockVisible = true;
    try {
      api.dock.set({
        value: num(Math.round(state.rpm)),
        unit: 'RPM',
        badge: tierLabel(tierOf(state.rpm)),
        tooltip: dict().appName + ' · ' + num(Math.round(state.rpm)) + ' RPM',
        accent: 'violet'
      });
    } catch (e) {}
  }

  function clearDock() {
    var api = window.KuroSkill;
    if (!api || !api.dock || typeof api.dock.clear !== 'function') return;
    try {
      api.dock.clear();
    } catch (e) {}
    state.dockVisible = false;
  }

  function dismissBubble() {
    var api = window.KuroSkill;
    if (!api || !api.bubble || typeof api.bubble.dismiss !== 'function') return;
    try {
      api.bubble.dismiss();
    } catch (e) {}
  }

  /* ---------- 交互 ---------- */

  function commitFlick(rpm) {
    var value = Math.round(clamp(Number(rpm) || 0, 0, MAX_RPM));
    var day = ensureDay();
    day.flicks = Math.min(100000, day.flicks + 1);
    state.flicksToday = day.flicks;
    $('stat-flicks').textContent = num(day.flicks);

    state.runs.push({ t: clockHM(new Date()), rpm: value });
    if (state.runs.length > MAX_RUNS) state.runs = state.runs.slice(-MAX_RUNS);

    // 峰值在这里就记下来：拨动当下转速就是峰值候选，
    // 否则要等下一帧 step() 才更新，详情栏会短暂显示旧峰值
    if (value > day.peak) day.peak = value;

    var isRecord = value > state.best;
    if (isRecord) state.best = value;

    saveStore();
    renderStats();
    renderTimeline();
    renderDetailsSub();
    if (isRecord) {
      var card = $('spinner-card');
      card.classList.add('celebrate');
      window.setTimeout(function () {
        card.classList.remove('celebrate');
      }, 1200);
      celebrateBubble(value);
      return true;
    }
    fireBubble(tierOf(value), false);
    return false;
  }

  function setRpm(value, countFlick) {
    var next = clamp(Number(value) || 0, 0, MAX_RPM);
    state.rpm = next;
    if (countFlick && next >= 60) commitFlick(next);
    startLoop();
    // 面板收起时 rAF 不跑，改由后台定时器继续衰减
    if (!isVisible()) startBgLoop();
    if (isVisible()) {
      renderSpeed();
      renderHint(tierOf(state.rpm));
      renderBubble(true);
      bounce();
    }
  }

  function celebrateBubble(rpm) {
    if (!state.prefs.bubble) return;
    var api = window.KuroSkill;
    if (!api || !api.bubble || typeof api.bubble.show !== 'function') return;
    var d = dict();
    state.lastBubbleAt = Date.now();
    try {
      api.bubble.show({
        title: fmt(d.bubbleRecord, { r: num(rpm) }),
        sub: fmt(d.bubbleRecordSub, { tier: tierLabel(tierOf(rpm)) }),
        accent: 'rose',
        ttlMs: 6000
      });
    } catch (e) {}
  }

  function bounce() {
    var mount = $('spinner-mount');
    mount.classList.remove('bumped');
    void mount.offsetWidth;
    mount.classList.add('bumped');
    $('rpm-value').classList.remove('pop');
    void $('rpm-value').offsetWidth;
    $('rpm-value').classList.add('pop');
  }

  function onPointerDown(ev) {
    state.dragging = true;
    state.dragVel = 0;
    state.lastPointerX = ev.clientX;
    state.lastPointerT = ev.timeStamp || Date.now();
    if (ev.pointerId !== undefined && ev.target.setPointerCapture) {
      try {
        ev.target.setPointerCapture(ev.pointerId);
      } catch (e) {}
    }
    $('flick-hint').classList.add('fade');
    if (ev.cancelable) ev.preventDefault();
  }

  function onPointerMove(ev) {
    if (!state.dragging) return;
    var now = ev.timeStamp || Date.now();
    var dt = Math.max(0.008, (now - state.lastPointerT) / 1000);
    var dx = ev.clientX - state.lastPointerX;
    state.lastPointerX = ev.clientX;
    state.lastPointerT = now;

    // 拖拽时同样走软饱和：一次 pointermove 甩出几百像素时，
    // dx*0.8 会轻松超过 60°，画面就会挑短路走成倒转
    state.angle = (state.angle + visualStep(Math.abs(dx) * 0.8) * (dx < 0 ? -1 : 1)) % 360;
    applyAngle();

    var speed = Math.abs(dx) / dt;
    state.dragVel = state.dragVel * 0.55 + speed * 0.45;
    state.rpm = clamp(state.dragVel * 1.45, 0, MAX_RPM);
    renderSpeed();
    renderHint(tierOf(state.rpm));
    if (ev.cancelable) ev.preventDefault();
  }

  function onPointerUp() {
    if (!state.dragging) return;
    state.dragging = false;
    $('flick-hint').classList.remove('fade');
    var rpm = clamp(state.dragVel * 1.45, 0, MAX_RPM);
    if (rpm >= 60) {
      state.rpm = rpm;
      commitFlick(rpm);
      renderBubble(true);
      bounce();
      startLoop();
      if (!isVisible()) startBgLoop();
    } else {
      state.rpm = 0;
      renderSpeed();
      renderHint('stop');
      stopLoop();
      stopBgLoop();
    }
  }

  function guardedConfirm(action, label) {
    var now = Date.now();
    if (state.confirming === action && now - state.confirmAt < 2600) {
      state.confirming = '';
      state.confirmAt = 0;
      return true;
    }
    state.confirming = action;
    state.confirmAt = now;
    showToast(label);
    return false;
  }

  function resetToday() {
    if (!guardedConfirm('reset', dict().resetConfirm)) return;
    state.days[state.today] = { turns: 0, flicks: 0, peak: 0 };
    state.runs = [];
    saveStore();
    renderAll();
    showToast(dict().resetOk);
  }

  function clearHistory() {
    if (!guardedConfirm('clear', dict().clearConfirm)) return;
    state.days = {};
    state.days[state.today] = { turns: 0, flicks: 0, peak: 0 };
    state.turnsTotal = 0;
    state.best = 0;
    state.runs = [];
    saveStore();
    renderAll();
    showToast(dict().clearOk);
  }

  function showToast(msg) {
    var el = $('toast');
    el.textContent = msg;
    el.hidden = false;
    el.classList.add('show');
    if (state.toastTimer) window.clearTimeout(state.toastTimer);
    state.toastTimer = window.setTimeout(function () {
      el.classList.remove('show');
      window.setTimeout(function () {
        el.hidden = true;
      }, 240);
    }, 2400);
  }

  /* ---------- 猫咪抓拍 ---------- */

  // 抓拍图四周有透明留白，直接把陀螺放到图片顶端会悬空。
  // 这里降采样扫一遍 alpha，找出猫真正开始的那一行，再据此把陀螺坐到头顶。
  // 同时量出猫身的水平中心：抓拍图里猫常常偏左、右边拖着尾巴，
  // 直接放在容器正中会让陀螺歪向一边。
  var topRatioCache = {};

  function measureCatBox(src) {
    return new Promise(function (resolve) {
      var fallback = { top: 0.22, cx: 0.5 };
      if (!src || String(src).indexOf('data:image') !== 0) {
        resolve(fallback);
        return;
      }
      if (topRatioCache[src] !== undefined) {
        resolve(topRatioCache[src]);
        return;
      }
      var img = new Image();
      img.onload = function () {
        try {
          var W = 64;
          var H = Math.max(8, Math.round((img.naturalHeight / img.naturalWidth) * W));
          var canvas = document.createElement('canvas');
          canvas.width = W;
          canvas.height = H;
          var ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(fallback);
            return;
          }
          ctx.drawImage(img, 0, 0, W, H);
          var data = ctx.getImageData(0, 0, W, H).data;
          var top = -1;
          for (var y = 0; y < H; y++) {
            var hits = 0;
            for (var x = 0; x < W; x++) {
              if (data[(y * W + x) * 4 + 3] > 24) hits++;
            }
            if (hits >= Math.max(1, W * 0.04)) {
              top = y;
              break;
            }
          }
          // 只看头顶往下 40% 这一段来算水平中心，
          // 避开尾巴把重心拽到一边
          var headBottom = top > 0 ? Math.min(H - 1, top + Math.round((H - top) * 0.4)) : H - 1;
          var minX = W;
          var maxX = -1;
          for (var yy = Math.max(0, top); yy <= headBottom; yy++) {
            for (var xx = 0; xx < W; xx++) {
              if (data[(yy * W + xx) * 4 + 3] > 24) {
                if (xx < minX) minX = xx;
                if (xx > maxX) maxX = xx;
              }
            }
          }
          var box = {
            top: top > 0 ? top / H : 0.22,
            cx: maxX >= minX ? (minX + maxX) / 2 / W : 0.5
          };
          topRatioCache[src] = box;
          resolve(box);
        } catch (e) {
          resolve(fallback);
        }
      };
      img.onerror = function () {
        resolve(fallback);
      };
      img.src = src;
    });
  }

  // 陀螺按「头顶实测位置 - 一点重叠」落座，看起来像真的顶着
  function placeSpinner(ratio) {
    var mount = $('spinner-mount');
    var visual = $('cat-visual');
    var img = $('cat-img');
    var fb = $('cat-fallback');
    if (!mount || !visual) return;
    var stageH = visual.clientHeight || 254;
    var usingShot = !!(img && !img.hidden);
    var shown = usingShot ? img : fb;
    var catH = shown ? shown.clientHeight : 0;
    if (!catH) catH = 186;
    // 有抓拍图就用手动量出来的头顶比例；没有抓拍时必须用兜底猫自己的颅顶常量，
    // 否则会退回 0.22 把陀螺压到额头上
    var r = usingShot ? (typeof ratio === 'number' ? ratio : state.catTopRatio) : FALLBACK_HEAD_RATIO;
    // headTop 是从槽位底部往上量的头顶高度
    var headTop = catH - catH * clamp(r, 0, 0.7);
    // 陀螺底端压在头顶下方约 10px，像真的坐上去
    var bottom = headTop - 10;
    mount.style.bottom = Math.round(Math.max(8, Math.min(stageH - 40, bottom))) + 'px';

    // 水平方向跟着猫身的实际中心走，而不是死钉在容器正中
    if (usingShot) {
      var stageW = visual.clientWidth || 0;
      var imgW = img.clientWidth || 0;
      var cx = clamp(state.catCenterX, 0, 1);
      var offset = stageW / 2 - (stageW - imgW) / 2 - imgW * cx;
      mount.style.marginLeft = Math.round(-38 - offset) + 'px';
    } else {
      mount.style.marginLeft = '-38px';
    }
  }

  function captureCat() {
    if (!window.KuroSkill || !window.KuroSkill.pet) return Promise.resolve();
    if (typeof window.KuroSkill.pet.captureSnapshot !== 'function') return Promise.resolve();
    return window.KuroSkill.pet
      .captureSnapshot({ pose: 'current', width: 640, height: 480 })
      .then(function (res) {
        if (!res || !res.dataUrl) return;
        state.catUrl = res.dataUrl;
        renderCat();
        return measureCatBox(res.dataUrl).then(function (box) {
          state.catTopRatio = box.top;
          state.catCenterX = box.cx;
          placeSpinner(box.top);
        });
      })
      .catch(function () {});
  }

  /* ---------- 分享图 ---------- */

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
      if (!src) {
        resolve(null);
        return;
      }
      var img = new Image();
      img.onload = function () {
        resolve(img);
      };
      img.onerror = function () {
        resolve(null);
      };
      img.src = src;
    });
  }

  function drawSpinner(ctx, cx, cy, r, angleDeg, colors) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((angleDeg * Math.PI) / 180);
    for (var i = 0; i < 3; i++) {
      ctx.save();
      ctx.rotate((i * 120 * Math.PI) / 180);
      var grad = ctx.createLinearGradient(0, 0, 0, -r);
      grad.addColorStop(0, colors[1]);
      grad.addColorStop(1, colors[0]);
      ctx.beginPath();
      ctx.moveTo(-r * 0.3, 0);
      ctx.quadraticCurveTo(-r * 0.34, -r * 0.78, 0, -r);
      ctx.quadraticCurveTo(r * 0.34, -r * 0.78, r * 0.3, 0);
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.restore();
    }
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.3, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.lineWidth = Math.max(2, r * 0.035);
    ctx.strokeStyle = colors[2];
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.1, 0, Math.PI * 2);
    ctx.fillStyle = colors[2];
    ctx.fill();
    ctx.restore();
  }

  function posterQuote() {
    var d = dict();
    var tier = tierOf(ensureDay().peak);
    if (tier === 'melt') return pickLine(d.quotes.melt);
    if (tier === 'over') return pickLine(d.quotes.over);
    if (tier === 'fast') return pickLine(d.quotes.fast);
    if (tier === 'steady') return pickLine(d.quotes.steady);
    return pickLine(d.quotes.idle);
  }

  function buildPoster() {
    var d = dict();
    var day = ensureDay();
    var W = 1080;
    var H = 1350;
    var canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    var ctx = canvas.getContext('2d');
    var theme = THEMES[state.prefs.theme] || THEMES.violet;

    var bg = ctx.createLinearGradient(0, 0, W * 0.5, H);
    bg.addColorStop(0, '#ffffff');
    bg.addColorStop(0.5, '#faf8ff');
    bg.addColorStop(1, '#f0ebff');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    var glow = ctx.createRadialGradient(180, 140, 20, 180, 140, 480);
    glow.addColorStop(0, 'rgba(124,108,240,0.20)');
    glow.addColorStop(1, 'rgba(124,108,240,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    roundRect(ctx, 60, 60, W - 120, H - 120, 40);
    ctx.fillStyle = 'rgba(255,255,255,0.94)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(124,108,240,0.20)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#5b49d6';
    ctx.font = '800 34px -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('KuroCat', 116, 116);

    ctx.fillStyle = '#7b7896';
    ctx.font = '600 26px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(state.today, W - 116, 120);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#23203a';
    ctx.font = '800 56px -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", sans-serif';
    ctx.fillText(d.posterTitle, 116, 186);

    ctx.fillStyle = '#7b7896';
    ctx.font = '600 26px -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", sans-serif';
    ctx.fillText(d.posterToday, 116, 268);

    // 大号 RPM：先量数字宽度（用数字自己的字体），再在其右侧放单位
    var peakText = num(day.peak);
    ctx.fillStyle = '#5b49d6';
    ctx.font = '800 118px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.textBaseline = 'alphabetic';
    var peakW = ctx.measureText(peakText).width;
    ctx.fillText(peakText, 116, 400);

    ctx.fillStyle = '#7b7896';
    ctx.font = '800 30px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillText('RPM', 116 + peakW + 14, 398);

    // 记录档位：取历史最佳，和今日最高分开看
    var tier = tierOf(state.best || day.peak);
    var tierText = tierLabel(tier);
    ctx.font = '700 26px -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", sans-serif';
    var pillW = ctx.measureText(tierText).width + 52;
    roundRect(ctx, W - 116 - pillW, 318, pillW, 54, 27);
    ctx.fillStyle = tier === 'melt'
      ? 'rgba(231,154,52,0.16)'
      : tier === 'over' ? 'rgba(226,102,138,0.14)' : 'rgba(124,108,240,0.12)';
    ctx.fill();
    ctx.fillStyle = tier === 'melt' ? '#a86a15' : tier === 'over' ? '#bf476b' : '#5b49d6';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(tierText, W - 116 - pillW / 2, 345);

    // 三格统计
    var cells = [
      [d.posterTurns, num(day.turns)],
      [d.posterFlicks, num(day.flicks)],
      [d.posterBest, num(state.best)]
    ];
    var cellW = (W - 232 - 20) / 3;
    for (var i = 0; i < cells.length; i++) {
      var cx = 116 + i * (cellW + 10);
      roundRect(ctx, cx, 440, cellW, 116, 22);
      ctx.fillStyle = '#faf8ff';
      ctx.fill();
      ctx.strokeStyle = 'rgba(124,108,240,0.14)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillStyle = '#23203a';
      ctx.font = '800 42px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      ctx.fillText(cells[i][1], cx + cellW / 2, 470);
      ctx.fillStyle = '#7b7896';
      ctx.font = '600 20px -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", sans-serif';
      ctx.fillText(cells[i][0], cx + cellW / 2, 522);
    }

    // 猫和头顶的陀螺：猫脚落在 catBottom，猫顶给陀螺留出 2r 的高度
    var catBottom = 972;
    var boxH = 270;
    var catTop = catBottom - boxH;
    var sr = 60;

    return loadImage(state.catUrl || fallbackCatDataUrl()).then(function (img) {
      var hasArt = !!(img && img.naturalWidth > 0);
      var dw = 0;
      var dh = 0;
      var dx = W / 2;
      var dy = catBottom;
      if (hasArt) {
        var scale = Math.min((W - 380) / img.naturalWidth, boxH / img.naturalHeight);
        dw = img.naturalWidth * scale;
        dh = img.naturalHeight * scale;
        dx = (W - dw) / 2;
        dy = catTop + (boxH - dh);
        ctx.drawImage(img, dx, dy, dw, dh);
      }

      if (hasArt) {
        ctx.fillStyle = 'rgba(124,108,240,0.10)';
        ctx.beginPath();
        ctx.ellipse(W / 2, dy + dh - 4, Math.min(230, Math.max(96, dw * 0.38)), 20, 0, 0, Math.PI * 2);
        ctx.fill();

        // 兜底猫用颅顶常量，和实时界面共用同一套换算
        var headRatio = state.catUrl ? state.catTopRatio : FALLBACK_HEAD_RATIO;
        var headY = dy + dh * clamp(headRatio, 0, 0.7);
        drawSpinner(ctx, dx + dw / 2, headY - sr + 16, sr, state.angle, theme);
      } else {
        ctx.fillStyle = '#9b97b4';
        ctx.font = '600 26px -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(dict().appName + ' · KuroCat', W / 2, catTop + 190);
      }

      // 近七天最高转速柱（含星期标签，柱底压在容器内边距上）
      var chX = 116;
      var chY = 1050;
      var chW = W - 232;
      var chH = 140;
      roundRect(ctx, chX, chY, chW, chH, 24);
      ctx.fillStyle = '#fbfaff';
      ctx.fill();
      ctx.strokeStyle = 'rgba(124,108,240,0.14)';
      ctx.lineWidth = 2;
      ctx.stroke();
      var step = chW / 7;
      var barW = 40;
      var barAreaTop = chY + 16;
      var barAreaH = chH - 48;
      var maxPeak = TIER_OVER;
      var keys = [];
      for (var k = 6; k >= 0; k--) keys.push(shiftKey(state.today, -k));
      for (var m = 0; m < keys.length; m++) {
        var pv = state.days[keys[m]] ? Number(state.days[keys[m]].peak) || 0 : 0;
        if (pv > maxPeak) maxPeak = pv;
      }
      for (var n = 0; n < 7; n++) {
        var peak = state.days[keys[n]] ? Number(state.days[keys[n]].peak) || 0 : 0;
        var bh = Math.max(6, clamp(peak / maxPeak, 0, 1) * barAreaH);
        var bx = chX + step * n + (step - barW) / 2;
        var by = barAreaTop + barAreaH - bh;
        roundRect(ctx, bx, by, barW, bh, 10);
        var bgrad = ctx.createLinearGradient(0, by, 0, by + bh);
        bgrad.addColorStop(0, theme[0]);
        bgrad.addColorStop(1, theme[2]);
        ctx.fillStyle = bgrad;
        ctx.fill();

        var p = keys[n].split('-');
        var dow = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2])).getDay();
        ctx.fillStyle = '#a09cbb';
        ctx.font = '600 20px -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(d.weekdays[dow], chX + step * n + step / 2, chY + chH - 28);
      }

      ctx.fillStyle = '#5c5878';
      ctx.font = '600 30px -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(posterQuote(), W / 2, 1232);

      ctx.fillStyle = '#a09cbb';
      ctx.font = '600 22px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      ctx.fillText(d.posterLocal, W / 2, 1274);

      return canvas.toDataURL('image/png');
    });
  }

  function copyPoster() {
    var d = dict();
    buildPoster()
      .then(function (dataUrl) {
        if (!window.KuroSkill || !window.KuroSkill.image || typeof window.KuroSkill.image.copyPng !== 'function') {
          showToast(d.copyFail);
          return null;
        }
        return window.KuroSkill.image.copyPng(dataUrl).then(function () {
          showToast(d.copied);
        });
      })
      .catch(function () {
        showToast(dict().copyFail);
      });
  }

  function savePoster() {
    var d = dict();
    buildPoster()
      .then(function (dataUrl) {
        if (!window.KuroSkill || !window.KuroSkill.image || typeof window.KuroSkill.image.savePng !== 'function') {
          showToast(d.saveFail);
          return null;
        }
        var fname = 'KuroCat-Spinner-' + state.today + '.png';
        return window.KuroSkill.image.savePng(dataUrl, fname).then(function (res) {
          showToast(res && res.path ? fmt(d.saved, { path: res.path }) : fmt(d.saved, { path: fname }));
        });
      })
      .catch(function () {
        showToast(dict().saveFail);
      });
  }

  /* ---------- 默认猫 ---------- */

  // 与官方示例 daily-typing-report 的兜底猫保持一致：KuroCat 坐在小黑机械键盘上
  function fallbackCatMarkup() {
    return (
      '<svg viewBox="0 0 280 210" width="236" height="176" fill="none" xmlns="http://www.w3.org/2000/svg">' +
      '<ellipse cx="42" cy="176" rx="18" ry="12" fill="#f3f2ee" stroke="#d5d3cc" stroke-width="2"/>' +
      '<line x1="42" y1="164" x2="42" y2="175" stroke="#bcb9b0" stroke-width="1.6"/>' +
      '<rect x="66" y="156" width="194" height="40" rx="10" fill="#23252c" stroke="#363945" stroke-width="2"/>' +
      '<rect x="75" y="163" width="24" height="11" rx="3" fill="#e88a2a"/>' +
      '<rect x="103" y="163" width="18" height="11" rx="3" fill="#f5f3ec"/>' +
      '<rect x="125" y="163" width="18" height="11" rx="3" fill="#f5f3ec"/>' +
      '<rect x="147" y="163" width="18" height="11" rx="3" fill="#f5f3ec"/>' +
      '<rect x="169" y="163" width="18" height="11" rx="3" fill="#f5f3ec"/>' +
      '<rect x="191" y="163" width="18" height="11" rx="3" fill="#f5f3ec"/>' +
      '<rect x="213" y="163" width="18" height="11" rx="3" fill="#f5f3ec"/>' +
      '<rect x="235" y="163" width="17" height="11" rx="3" fill="#e88a2a"/>' +
      '<rect x="106" y="178" width="96" height="10" rx="3.5" fill="#f5f3ec"/>' +
      '<path d="M196 132C225 129 246 116 257 98" stroke="#1b1c20" stroke-width="13" stroke-linecap="round"/>' +
      '<path d="M98 62C98 34 114 26 146 26C178 26 194 34 194 62C202 88 206 112 200 138C194 156 176 162 146 162C116 162 98 156 92 138C86 112 90 88 98 62Z" fill="#1b1c20"/>' +
      '<path d="M104 42L112 12C114 7 121 7 124 12L134 32Z" fill="#1b1c20"/>' +
      '<path d="M188 42L180 12C178 7 171 7 168 12L158 32Z" fill="#1b1c20"/>' +
      '<ellipse cx="129" cy="60" rx="13.5" ry="15" fill="#c8f538"/>' +
      '<ellipse cx="163" cy="60" rx="13.5" ry="15" fill="#c8f538"/>' +
      '<ellipse cx="129" cy="60" rx="6.5" ry="9.5" fill="#121316"/>' +
      '<ellipse cx="163" cy="60" rx="6.5" ry="9.5" fill="#121316"/>' +
      '<circle cx="132" cy="55" r="2.6" fill="#ffffff" opacity="0.9"/>' +
      '<circle cx="166" cy="55" r="2.6" fill="#ffffff" opacity="0.9"/>' +
      '<path d="M88 73H104M88 79H103M188 73H204M189 79H204" stroke="#858894" stroke-width="2" stroke-linecap="round"/>' +
      '<path d="M100 84Q146 102 192 84" stroke="#d9382e" stroke-width="6" stroke-linecap="round"/>' +
      '<circle cx="146" cy="98" r="6" fill="#f5c842" stroke="#d19a1c" stroke-width="1.5"/>' +
      '<ellipse cx="116" cy="156" rx="14" ry="9" fill="#1b1c20"/>' +
      '<ellipse cx="176" cy="156" rx="14" ry="9" fill="#1b1c20"/>' +
      '</svg>'
    );
  }

  function fallbackCatSvg() {
    var wrap = $('cat-fallback');
    if (!wrap) return;
    wrap.innerHTML = fallbackCatMarkup();
  }

  // 分享图没有猫咪抓拍时，用同一只兜底猫，避免中间整块留白
  function fallbackCatDataUrl() {
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(fallbackCatMarkup());
  }

  /* ---------- 启动 ---------- */

  function detectLang(init) {
    var loc = '';
    if (init && typeof init.locale === 'string') loc = init.locale;
    else if (navigator && navigator.language) loc = navigator.language;
    return String(loc || '').toLowerCase().indexOf('zh') === 0 ? 'zh' : 'en';
  }

  function bindEvents() {
    var spinner = $('spinner');
    spinner.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    window.addEventListener('resize', placeSpinner);

    $('btn-flick').addEventListener('click', function () {
      setRpm(state.rpm + 420, true);
    });

    $('btn-spin-hard').addEventListener('click', function () {
      setRpm(Math.max(state.rpm + 900, TIER_OVER + 120), true);
    });

    var stopBtn = $('btn-stop');
    function brakeOn(ev) {
      state.braking = true;
      if (ev && ev.cancelable) ev.preventDefault();
      startLoop();
    }
    function brakeOff() {
      state.braking = false;
    }
    stopBtn.addEventListener('pointerdown', brakeOn);
    stopBtn.addEventListener('pointerup', brakeOff);
    stopBtn.addEventListener('pointerleave', brakeOff);
    stopBtn.addEventListener('pointercancel', brakeOff);

    $('cat-bubble').addEventListener('click', function () {
      renderBubble(true);
    });

    $('btn-settings').addEventListener('click', function () {
      state.detailsOpen = !state.detailsOpen;
      renderAll();
    });

    $('btn-details').addEventListener('click', function () {
      state.detailsOpen = true;
      renderAll();
    });

    $('chk-bubble').addEventListener('change', function (ev) {
      state.prefs.bubble = !!ev.target.checked;
      if (!state.prefs.bubble) dismissBubble();
      saveStore();
    });

    $('chk-sway').addEventListener('change', function (ev) {
      state.prefs.sway = !!ev.target.checked;
      saveStore();
      renderSpeed();
    });

    $('chk-dock').addEventListener('change', function (ev) {
      state.prefs.dock = !!ev.target.checked;
      saveStore();
      renderDockRow();
      if (!state.prefs.dock) {
        clearDock();
      } else {
        state.lastDockAt = 0;
        updateDock(true);
      }
    });

    $('btn-copy').addEventListener('click', copyPoster);
    $('btn-save').addEventListener('click', savePoster);
    $('btn-reset-today').addEventListener('click', resetToday);
    $('btn-clear-history').addEventListener('click', clearHistory);

    // 面板被收起时接管物理步进，让 Dock 小条与头顶气泡继续跟着转速走
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'hidden') {
        stopLoop();
        if (state.rpm > 0) startBgLoop();
      } else {
        stopBgLoop();
        if (state.rpm > 0) {
          startLoop();
          renderAll();
          placeSpinner();
        }
        updateDock(true);
      }
    });

    // 只有真正关掉技能时才收拾桌面挂件
    window.addEventListener('beforeunload', function () {
      stopLoop();
      stopBgLoop();
      clearDock();
      dismissBubble();
    });
  }

  function seedDemo() {
    var day = ensureDay();
    day.turns = 326;
    day.flicks = 14;
    day.peak = 1140;
    state.turnsTotal = 1284;
    state.best = 1140;
    state.runs = [
      { t: '10:12', rpm: 640 },
      { t: '11:38', rpm: 880 },
      { t: '14:05', rpm: 1140 }
    ];
    var samples = [720, 980, 640, 1240, 860, 1010];
    for (var i = 6; i >= 1; i--) {
      state.days[shiftKey(state.today, -i)] = {
        turns: samples[i - 1],
        flicks: 6 + i,
        peak: samples[i - 1] + 200
      };
    }
  }

  function bootstrap() {
    state.today = todayKey();
    fallbackCatSvg();
    bindEvents();
    applyTheme();

    if (!window.KuroSkill) {
      state.lang = detectLang(null);
      state.catTopRatio = FALLBACK_HEAD_RATIO;
      applyTheme();
      seedDemo();
      renderAll();
      renderBubble(true, dict().bubbles.stop[0]);
      applyAngle();
      placeSpinner(FALLBACK_HEAD_RATIO);
      window.setTimeout(function () {
        showToast(dict().demoNote);
      }, 700);
      return;
    }

    state.host = true;
    window.KuroSkill.ready()
      .then(function (init) {
        state.ready = true;
        state.lang = detectLang(init);
        if (init && init.petMeta) state.petMeta = init.petMeta;
        return loadStore();
      })
      .then(function (raw) {
        applyStore(raw);
        ensureDay();
        state.flicksToday = ensureDay().flicks;
        applyTheme();
        renderAll();
        renderBubble(true, dict().bubbles.stop[0]);
        applyAngle();
        updateDock(true);
        return captureCat();
      })
      .then(function () {
        if (window.KuroSkill.on) {
          window.KuroSkill.on('pet-changed', function () {
            captureCat();
          });
        }
      })
      .catch(function () {
        renderAll();
        placeSpinner();
        applyAngle();
      });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap);
  } else {
    bootstrap();
  }
})();
