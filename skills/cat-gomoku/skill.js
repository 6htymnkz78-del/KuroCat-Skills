/* =========================================================================
 * 猫咪五子棋 · cat-gomoku
 * 玩家执黑先手，猫执白。全部逻辑在本地运行，无网络请求。
 * MIT License
 * ========================================================================= */

(function () {
  'use strict';

  /* ---------------------------------------------------------------- 常量 */

  var N = 15;                 // 15 路棋盘
  var EMPTY = 0;
  var HUMAN = 1;              // 玩家：黑
  var CAT = 2;                // 猫：白
  var STORE_KEY = 'gomoku';
  var THINK_MIN = 200;
  var THINK_MAX = 520;

  var LEVELS = {
    easy: { name: '陪玩', pick: 8, slack: 0.34, defend: 0.7, look: 0 },
    normal: { name: '认真', pick: 5, slack: 0.06, defend: 0.88, look: 0 },
    hard: { name: '不让棋', pick: 4, slack: 0, defend: 0.96, look: 5 }
  };

  /* ---------------------------------------------------------------- 状态 */

  var state = {
    board: new Int8Array(N * N),
    history: [],              // {x, y, p}
    turn: HUMAN,
    level: 'normal',
    over: false,
    result: '',               // 'win' | 'lose' | 'draw'
    winLine: null,
    thinking: false,
    hover: null,
    lastMove: null
  };

  var stats = {
    date: '',
    win: 0,
    lose: 0,
    draw: 0,
    streak: 0,
    bestStreak: 0
  };

  var pet = { name: '', breed: '', img: null };
  var host = null;             // window.KuroSkill 或 null
  var locale = 'zh';

  /* ------------------------------------------------------------ DOM 引用 */

  var el = {};
  var canvas = null;
  var ctx = null;
  var cell = 32;
  var pad = 24;
  var cssSize = 520;
  var dpr = 1;

  /* --------------------------------------------------------- 宿主桥接层 */

  function bridge() {
    var api = null;
    if (typeof window !== 'undefined' && window.KuroSkill) {
      api = window.KuroSkill;
    }
    return api;
  }

  function safeCall(fn, fallback) {
    try {
      var v = fn();
      return typeof v === 'undefined' ? fallback : v;
    } catch (err) {
      return fallback;
    }
  }

  function storageGet() {
    if (!host || !host.storage || typeof host.storage.get !== 'function') return null;
    return safeCall(function () { return host.storage.get(STORE_KEY); }, null);
  }

  function storageSet(value) {
    if (!host || !host.storage || typeof host.storage.set !== 'function') return;
    safeCall(function () { return host.storage.set(STORE_KEY, value); }, null);
  }

  function todayKey() {
    var d = new Date();
    var m = d.getMonth() + 1;
    var day = d.getDate();
    return d.getFullYear() + '-' + (m < 10 ? '0' + m : m) + '-' + (day < 10 ? '0' + day : day);
  }

  /* ------------------------------------------------------------ 数据读写 */

  function applyStats(saved) {
    var today = todayKey();
    if (saved && typeof saved === 'object' && typeof saved.then !== 'function') {
      stats.win = Number(saved.win) || 0;
      stats.lose = Number(saved.lose) || 0;
      stats.draw = Number(saved.draw) || 0;
      stats.streak = Number(saved.streak) || 0;
      stats.bestStreak = Number(saved.bestStreak) || 0;
      stats.date = String(saved.date || today);
      if (stats.date !== today) {
        stats.win = 0;
        stats.lose = 0;
        stats.draw = 0;
        stats.streak = 0;
        stats.date = today;
        saveStats();
      }
    } else {
      stats.date = today;
    }
    paintStats();
  }

  function loadStats() {
    var saved = storageGet();
    if (saved && typeof saved.then === 'function') {
      saved.then(applyStats, function () { applyStats(null); });
      return;
    }
    applyStats(saved);
  }

  function saveStats() {
    storageSet({
      date: stats.date,
      win: stats.win,
      lose: stats.lose,
      draw: stats.draw,
      streak: stats.streak,
      bestStreak: stats.bestStreak
    });
  }

  function paintStats() {
    el.nWin.textContent = String(stats.win);
    el.nLose.textContent = String(stats.lose);
    el.nStreak.textContent = String(stats.streak);
    el.nMoves.textContent = String(state.history.length);
  }

  /* -------------------------------------------------------------- 棋盘层 */

  function idx(x, y) {
    return y * N + x;
  }

  function inside(x, y) {
    return x >= 0 && y >= 0 && x < N && y < N;
  }

  function stoneAt(x, y) {
    if (!inside(x, y)) return -1;
    return state.board[idx(x, y)];
  }

  function resetBoard() {
    state.board = new Int8Array(N * N);
    state.history = [];
    state.turn = HUMAN;
    state.over = false;
    state.result = '';
    state.winLine = null;
    state.lastMove = null;
    state.hover = null;
    state.thinking = false;
    el.btnUndo.disabled = true;
    setTurnText('你执黑，先落子', 'black');
    paintStats();
    draw();
  }

  function setTurnText(text, kind) {
    el.turnText.textContent = text;
    el.turnDot.className = 'turn-dot' + (kind === 'cat' ? ' cat' : kind === 'black' ? '' : ' white');
  }

  /* ------------------------------------------------------------ 落子判定 */

  function place(x, y, who) {
    if (!inside(x, y)) return false;
    if (state.board[idx(x, y)] !== EMPTY) return false;
    state.board[idx(x, y)] = who;
    state.history.push({ x: x, y: y, p: who });
    state.lastMove = { x: x, y: y };
    return true;
  }

  function removeLast() {
    var last = state.history.pop();
    if (!last) return null;
    state.board[idx(last.x, last.y)] = EMPTY;
    var prev = state.history.length ? state.history[state.history.length - 1] : null;
    state.lastMove = prev ? { x: prev.x, y: prev.y } : null;
    return last;
  }

  var DIRS = [
    [1, 0],
    [0, 1],
    [1, 1],
    [1, -1]
  ];

  function collectLine(x, y, dx, dy, who) {
    var cells = [{ x: x, y: y }];
    var i;
    var nx;
    var ny;

    nx = x + dx;
    ny = y + dy;
    for (i = 0; i < 4; i++) {
      if (!inside(nx, ny) || stoneAt(nx, ny) !== who) break;
      cells.push({ x: nx, y: ny });
      nx += dx;
      ny += dy;
    }

    nx = x - dx;
    ny = y - dy;
    for (i = 0; i < 4; i++) {
      if (!inside(nx, ny) || stoneAt(nx, ny) !== who) break;
      cells.unshift({ x: nx, y: ny });
      nx -= dx;
      ny -= dy;
    }

    return cells;
  }

  function findWin(x, y, who) {
    for (var d = 0; d < DIRS.length; d++) {
      var line = collectLine(x, y, DIRS[d][0], DIRS[d][1], who);
      if (line.length >= 5) return line.slice(0, 5);
    }
    return null;
  }

  /* ------------------------------------------------------------ 棋型评分 */

  function countShape(x, y, who, dx, dy) {
    var count = 1;
    var open = 0;
    var step;
    var nx;
    var ny;

    nx = x + dx;
    ny = y + dy;
    for (step = 1; step <= 4; step++) {
      if (!inside(nx, ny)) break;
      var v = stoneAt(nx, ny);
      if (v === who) {
        count++;
      } else {
        if (v === EMPTY) open++;
        break;
      }
      nx += dx;
      ny += dy;
    }

    nx = x - dx;
    ny = y - dy;
    for (step = 1; step <= 4; step++) {
      if (!inside(nx, ny)) break;
      var u = stoneAt(nx, ny);
      if (u === who) {
        count++;
      } else {
        if (u === EMPTY) open++;
        break;
      }
      nx -= dx;
      ny -= dy;
    }

    return { count: count, open: open };
  }

  function shapeValue(count, open) {
    if (count >= 5) return 1000000;
    if (count === 4) {
      if (open >= 2) return 120000;
      if (open === 1) return 15000;
      return 0;
    }
    if (count === 3) {
      if (open >= 2) return 9500;
      if (open === 1) return 950;
      return 0;
    }
    if (count === 2) {
      if (open >= 2) return 720;
      if (open === 1) return 95;
      return 0;
    }
    if (open >= 2) return 42;
    if (open === 1) return 9;
    return 0;
  }

  // 假设 who 落在 (x,y)，这一步自成的棋型分（不含对手因素）
  function attackScore(x, y, who) {
    var total = 0;
    var fours = 0;
    var threes = 0;

    for (var d = 0; d < DIRS.length; d++) {
      var shape = countShape(x, y, who, DIRS[d][0], DIRS[d][1]);
      total += shapeValue(shape.count, shape.open);
      if (shape.count === 4 && shape.open > 0) fours++;
      if (shape.count === 3 && shape.open >= 2) threes++;
    }

    if (fours >= 2) total += 90000;      // 双四
    if (fours >= 1 && threes >= 1) total += 60000;  // 四三
    if (threes >= 2) total += 22000;     // 双活三

    var cx = Math.abs(x - (N - 1) / 2);
    var cy = Math.abs(y - (N - 1) / 2);
    total += (14 - cx - cy) * 3;         // 轻微居中偏好

    return total;
  }

  function hasFive(x, y, who) {
    return !!findWin(x, y, who);
  }

  /* ------------------------------------------------------------ 候选点集 */

  function candidates() {
    var list = [];
    if (!state.history.length) {
      var c = (N - 1) / 2;
      list.push({ x: c, y: c });
      return list;
    }

    var seen = new Int8Array(N * N);
    for (var i = 0; i < state.history.length; i++) {
      var h = state.history[i];
      for (var dx = -2; dx <= 2; dx++) {
        for (var dy = -2; dy <= 2; dy++) {
          var x = h.x + dx;
          var y = h.y + dy;
          if (!inside(x, y)) continue;
          if (state.board[idx(x, y)] !== EMPTY) continue;
          if (seen[idx(x, y)]) continue;
          seen[idx(x, y)] = 1;
          list.push({ x: x, y: y });
        }
      }
    }
    return list;
  }

  /* ------------------------------------------------------------ 猫的大脑 */

  function chooseMove() {
    var conf = LEVELS[state.level] || LEVELS.normal;
    var pool = candidates();
    if (!pool.length) return null;

    var i;
    var p;

    // 1. 自己能连五，直接赢
    for (i = 0; i < pool.length; i++) {
      p = pool[i];
      if (hasFive(p.x, p.y, CAT)) return p;
    }

    // 2. 玩家下一手能连五，必须堵
    for (i = 0; i < pool.length; i++) {
      p = pool[i];
      if (hasFive(p.x, p.y, HUMAN)) return p;
    }

    // 3. 打分排序
    var scored = [];
    for (i = 0; i < pool.length; i++) {
      p = pool[i];
      var mine = attackScore(p.x, p.y, CAT);
      var theirs = attackScore(p.x, p.y, HUMAN);
      var total = mine + theirs * conf.defend + Math.random() * 12;
      scored.push({ x: p.x, y: p.y, total: total, mine: mine, theirs: theirs });
    }

    scored.sort(function (a, b) { return b.total - a.total; });

    // 陪玩档：留下一点人性化的失误
    if (conf.slack > 0 && Math.random() < conf.slack) {
      var loose = scored.slice(0, Math.max(3, conf.pick + 3));
      return loose[Math.floor(Math.random() * loose.length)];
    }

    var shortlist = scored.slice(0, conf.pick);

    if (!conf.look) {
      return shortlist[Math.floor(Math.random() * Math.min(2, shortlist.length))];
    }

    // 认真 / 不让棋：对前几个候选做一步预判
    var best = null;
    var bestValue = -Infinity;

    for (i = 0; i < shortlist.length; i++) {
      var cand = shortlist[i];
      var value = cand.total;
      if (conf.look) {
        state.board[idx(cand.x, cand.y)] = CAT;
        var threat = bestReplyScore(HUMAN);
        state.board[idx(cand.x, cand.y)] = EMPTY;
        value -= threat * (conf.defend - 0.16);
      }
      if (value > bestValue) {
        bestValue = value;
        best = cand;
      }
    }

    return best || shortlist[0];
  }

  // 假设轮到 who 走，他这一手能拿到的最高分（用于评估威胁）
  function bestReplyScore(who) {
    var pool = candidates();
    var best = 0;
    for (var i = 0; i < pool.length; i++) {
      var p = pool[i];
      var s = attackScore(p.x, p.y, who);
      if (s > best) best = s;
      if (best >= 1000000) return best;
    }
    return best;
  }

  /* ------------------------------------------------------------ 回合流程 */

  function humanMove(x, y) {
    if (state.over || state.thinking) return;
    if (state.turn !== HUMAN) return;
    if (!place(x, y, HUMAN)) return;

    paintStats();
    draw();

    var line = findWin(x, y, HUMAN);
    if (line) {
      endGame('win', line);
      return;
    }
    if (state.history.length >= N * N) {
      endGame('draw', null);
      return;
    }

    state.turn = CAT;
    setTurnText('猫在思考…', 'cat');
    say(pick(LINES.catThink));
    el.btnUndo.disabled = true;
    thinkAndPlay();
  }

  function thinkAndPlay() {
    state.thinking = true;
    var delay = THINK_MIN + Math.random() * (THINK_MAX - THINK_MIN);

    window.setTimeout(function () {
      if (state.over) {
        state.thinking = false;
        return;
      }

      var move = chooseMove();
      state.thinking = false;

      if (!move) {
        endGame('draw', null);
        return;
      }

      place(move.x, move.y, CAT);
      paintStats();
      draw();

      var line = findWin(move.x, move.y, CAT);
      if (line) {
        endGame('lose', line);
        return;
      }
      if (state.history.length >= N * N) {
        endGame('draw', null);
        return;
      }

      state.turn = HUMAN;
      setTurnText('轮到你', 'black');
      el.btnUndo.disabled = state.history.length < 2;
      say(pick(LINES.afterCat));
    }, delay);
  }

  function endGame(result, line) {
    state.over = true;
    state.result = result;
    state.winLine = line;
    state.thinking = false;
    el.btnUndo.disabled = true;

    if (result === 'win') {
      stats.win++;
      stats.streak++;
      if (stats.streak > stats.bestStreak) stats.bestStreak = stats.streak;
      setTurnText('你赢了', 'black');
      say(pick(LINES.playerWin));
    } else if (result === 'lose') {
      stats.lose++;
      stats.streak = 0;
      setTurnText('猫赢了', 'cat');
      say(pick(LINES.catWin));
    } else {
      stats.draw++;
      setTurnText('和棋', 'white');
      say(pick(LINES.draw));
    }

    saveStats();
    paintStats();
    draw();
  }

  /* -------------------------------------------------------------- 渲染 */

  function layout() {
    var wrap = canvas.parentNode;
    var w = wrap.clientWidth || 520;
    var h = wrap.clientHeight || 520;
    cssSize = Math.max(220, Math.min(w, h));
    cell = cssSize / (N + 0.55);
    pad = (cssSize - cell * (N - 1)) / 2;

    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.style.width = cssSize + 'px';
    canvas.style.height = cssSize + 'px';
    canvas.width = Math.round(cssSize * dpr);
    canvas.height = Math.round(cssSize * dpr);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function px(x) {
    return pad + x * cell;
  }

  function drawBoardBase() {
    var g = ctx.createLinearGradient(0, 0, cssSize, cssSize);
    g.addColorStop(0, '#e3c69d');
    g.addColorStop(0.55, '#d9b98a');
    g.addColorStop(1, '#cfa877');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, cssSize, cssSize);

    // 细木纹
    ctx.save();
    ctx.globalAlpha = 0.07;
    ctx.strokeStyle = '#7a5730';
    ctx.lineWidth = 1;
    for (var i = 0; i < 26; i++) {
      var y = (i / 26) * cssSize + ((i * 37) % 9);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(cssSize * 0.3, y + 4, cssSize * 0.7, y - 4, cssSize, y + 2);
      ctx.stroke();
    }
    ctx.restore();

    // 网格
    ctx.strokeStyle = 'rgba(107, 76, 41, 0.72)';
    ctx.lineWidth = Math.max(1, cssSize / 520);
    ctx.beginPath();
    for (var k = 0; k < N; k++) {
      var a = px(0);
      var b = px(k);
      var c = px(N - 1);
      ctx.moveTo(a, b);
      ctx.lineTo(c, b);
      ctx.moveTo(b, a);
      ctx.lineTo(b, c);
    }
    ctx.stroke();

    // 星位
    var stars = [
      [3, 3],
      [3, 11],
      [11, 3],
      [11, 11],
      [7, 7]
    ];
    ctx.fillStyle = 'rgba(107, 76, 41, 0.85)';
    for (var s = 0; s < stars.length; s++) {
      ctx.beginPath();
      ctx.arc(px(stars[s][0]), px(stars[s][1]), Math.max(2.2, cell * 0.105), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawStone(x, y, who, alpha) {
    var cx = px(x);
    var cy = px(y);
    var r = cell * 0.42;

    ctx.save();
    if (typeof alpha === 'number') ctx.globalAlpha = alpha;

    ctx.beginPath();
    ctx.arc(cx + r * 0.08, cy + r * 0.16, r, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(70, 48, 26, 0.22)';
    ctx.fill();

    var g = ctx.createRadialGradient(cx - r * 0.34, cy - r * 0.4, r * 0.12, cx, cy, r);
    if (who === HUMAN) {
      g.addColorStop(0, '#57504a');
      g.addColorStop(0.55, '#241f1b');
      g.addColorStop(1, '#0f0c0a');
    } else {
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.62, '#f3ebdc');
      g.addColorStop(1, '#dccdb6');
    }

    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = g;
    ctx.fill();

    ctx.lineWidth = Math.max(0.6, cssSize / 900);
    ctx.strokeStyle = who === HUMAN ? 'rgba(0,0,0,0.5)' : 'rgba(140, 116, 84, 0.45)';
    ctx.stroke();

    ctx.restore();
  }

  function drawHover() {
    if (!state.hover || state.over || state.turn !== HUMAN || state.thinking) return;
    if (stoneAt(state.hover.x, state.hover.y) !== EMPTY) return;
    drawStone(state.hover.x, state.hover.y, HUMAN, 0.34);
  }

  function drawLastMarker() {
    if (!state.lastMove) return;
    var x = px(state.lastMove.x);
    var y = px(state.lastMove.y);
    ctx.beginPath();
    ctx.arc(x, y, Math.max(2, cell * 0.1), 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(196, 92, 54, 0.92)';
    ctx.fill();
  }

  function drawWinLine() {
    if (!state.winLine || !state.winLine.length) return;
    var a = state.winLine[0];
    var b = state.winLine[state.winLine.length - 1];
    ctx.save();
    ctx.strokeStyle = 'rgba(178, 65, 44, 0.85)';
    ctx.lineWidth = Math.max(2, cell * 0.13);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(px(a.x), px(a.y));
    ctx.lineTo(px(b.x), px(b.y));
    ctx.stroke();
    ctx.restore();
  }

  function draw() {
    if (!ctx) return;
    ctx.clearRect(0, 0, cssSize, cssSize);
    drawBoardBase();

    for (var y = 0; y < N; y++) {
      for (var x = 0; x < N; x++) {
        var v = state.board[idx(x, y)];
        if (v !== EMPTY) drawStone(x, y, v);
      }
    }

    drawHover();
    drawLastMarker();
    drawWinLine();
  }

  /* -------------------------------------------------------------- 交互 */

  function toGrid(clientX, clientY) {
    var rect = canvas.getBoundingClientRect();
    var rx = (clientX - rect.left) / (rect.width / cssSize);
    var ry = (clientY - rect.top) / (rect.height / cssSize);
    var gx = Math.round((rx - pad) / cell);
    var gy = Math.round((ry - pad) / cell);
    if (!inside(gx, gy)) return null;
    var dx = rx - px(gx);
    var dy = ry - px(gy);
    if (Math.sqrt(dx * dx + dy * dy) > cell * 0.62) return null;
    return { x: gx, y: gy };
  }

  function onPointerMove(ev) {
    if (state.over || state.turn !== HUMAN || state.thinking) {
      if (state.hover) {
        state.hover = null;
        draw();
      }
      return;
    }
    var g = toGrid(ev.clientX, ev.clientY);
    var changed = false;
    if (!g && state.hover) {
      state.hover = null;
      changed = true;
    } else if (g && (!state.hover || state.hover.x !== g.x || state.hover.y !== g.y)) {
      state.hover = g;
      changed = true;
    }
    if (changed) draw();
  }

  function onPointerLeave() {
    if (state.hover) {
      state.hover = null;
      draw();
    }
  }

  function onPointerDown(ev) {
    ev.preventDefault();
    var g = toGrid(ev.clientX, ev.clientY);
    if (!g) return;
    humanMove(g.x, g.y);
  }

  /* -------------------------------------------------------------- 文案 */

  function pick(arr) {
    if (!arr || !arr.length) return '';
    return arr[Math.floor(Math.random() * arr.length)];
  }

  var LINES = {
    start: [
      '来一盘？我让你先手。',
      '棋盘摆好了，你先。',
      '让我看看你今天手气。'
    ],
    catThink: [
      '让我看看…',
      '这步有点意思。',
      '嗯，容我想想。',
      '别催，思考也是实力。'
    ],
    afterCat: [
      '轮到你了。',
      '我先占这儿。',
      '你打算怎么接？',
      '这手不亏。',
      '看清楚再下。',
      '我在这儿等你半天了。'
    ],
    playerWin: [
      '行，这盘你赢。',
      '…我大意了。',
      '再来一盘，我不信。',
      '你今天是有点东西。'
    ],
    catWin: [
      '承让。',
      '这盘归我。',
      '刚才那步，你后悔了吧。',
      '再来？我还没热身完。'
    ],
    draw: [
      '和棋，谁也没占着便宜。',
      '棋盘满了，握手吧。'
    ],
    undo: [
      '悔棋可以，记住欠我一次。',
      '行吧，退回去重来。'
    ],
    levelUp: [
      '要认真了，别怪我不留情。',
      '这档我可不让。'
    ],
    levelDown: [
      '陪你慢慢下。',
      '那就轻松点。'
    ]
  };

  function say(text) {
    if (!text) return;
    el.petSay.classList.add('fade');
    window.setTimeout(function () {
      el.petSay.textContent = text;
      el.petSay.classList.remove('fade');
    }, 110);
  }

  function toast(text) {
    el.toast.textContent = text;
    el.toast.classList.add('show');
    window.clearTimeout(toast._t);
    toast._t = window.setTimeout(function () {
      el.toast.classList.remove('show');
    }, 1800);
  }

  /* ---------------------------------------------------------- 猫咪与元信息 */

  function paintPetMeta() {
    var parts = [];
    if (pet.name) parts.push(pet.name);
    if (pet.breed) parts.push(pet.breed);
    el.petMeta.textContent = parts.length ? parts.join(' · ') : '还没认领猫，先下棋吧';
  }

  function applyMeta(meta) {
    if (!meta || typeof meta !== 'object') return;
    pet.name = meta.name || meta.nickname || pet.name || '';
    pet.breed = meta.breed || meta.breedName || pet.breed || '';
    paintPetMeta();
  }

  function loadPet() {
    if (!host || !host.pet) {
      paintPetMeta();
      return;
    }

    var meta = safeCall(function () { return host.pet.getMeta(); }, null);
    if (meta && typeof meta.then === 'function') {
      meta.then(applyMeta, function () { paintPetMeta(); });
    } else {
      applyMeta(meta);
      paintPetMeta();
    }

    var snap = safeCall(function () { return host.pet.captureSnapshot(); }, null);
    if (snap && typeof snap.then === 'function') {
      snap.then(function (res) {
        applySnapshot(res);
      }, function () {
        paintPetMeta();
      });
    } else {
      applySnapshot(snap);
    }
  }

  function applySnapshot(res) {
    var url = '';
    if (typeof res === 'string') url = res;
    else if (res && typeof res === 'object') url = res.dataUrl || res.url || '';
    if (!url) {
      paintPetMeta();
      return;
    }
    pet.img = url;
    el.petImg.src = url;
    el.petImg.classList.add('ready');
    el.petFrame.classList.add('has-cat');
    paintPetMeta();
  }

  /* ------------------------------------------------------------ 战报导出 */

  function roundRect(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.lineTo(x + w - r, y);
    c.quadraticCurveTo(x + w, y, x + w, y + r);
    c.lineTo(x + w, y + h - r);
    c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    c.lineTo(x + r, y + h);
    c.quadraticCurveTo(x, y + h, x, y + h - r);
    c.lineTo(x, y + r);
    c.quadraticCurveTo(x, y, x + r, y);
    c.closePath();
  }

  function drawCardBoard(c, ox, oy, size) {
    var step = size / (N + 0.6);
    var origin = (size - step * (N - 1)) / 2;

    c.save();
    roundRect(c, ox, oy, size, size, 22);
    c.fillStyle = '#dcbd93';
    c.fill();
    c.clip();

    c.strokeStyle = 'rgba(107, 76, 41, 0.6)';
    c.lineWidth = 1.4;
    c.beginPath();
    for (var k = 0; k < N; k++) {
      c.moveTo(ox + origin, oy + origin + k * step);
      c.lineTo(ox + origin + step * (N - 1), oy + origin + k * step);
      c.moveTo(ox + origin + k * step, oy + origin);
      c.lineTo(ox + origin + k * step, oy + origin + step * (N - 1));
    }
    c.stroke();

    // 星位
    var stars = [[3, 3], [3, 11], [11, 3], [11, 11], [7, 7]];
    c.fillStyle = 'rgba(107, 76, 41, 0.8)';
    for (var si = 0; si < stars.length; si++) {
      c.beginPath();
      c.arc(ox + origin + stars[si][0] * step, oy + origin + stars[si][1] * step, Math.max(2, step * 0.09), 0, Math.PI * 2);
      c.fill();
    }
    c.restore();

    for (var y = 0; y < N; y++) {
      for (var x = 0; x < N; x++) {
        var v = state.board[idx(x, y)];
        if (v === EMPTY) continue;
        var cx = ox + origin + x * step;
        var cy = oy + origin + y * step;
        var r = step * 0.42;
        c.beginPath();
        c.arc(cx, cy, r, 0, Math.PI * 2);
        c.fillStyle = v === HUMAN ? '#241f1b' : '#fbf8f1';
        c.fill();
        c.lineWidth = 1;
        c.strokeStyle = v === HUMAN ? 'rgba(0,0,0,0.4)' : 'rgba(140,116,84,0.5)';
        c.stroke();
      }
    }

    // 最后一手
    if (state.lastMove) {
      c.beginPath();
      c.arc(ox + origin + state.lastMove.x * step, oy + origin + state.lastMove.y * step, Math.max(2.5, step * 0.11), 0, Math.PI * 2);
      c.fillStyle = 'rgba(196, 92, 54, 0.92)';
      c.fill();
    }

    // 五连线
    if (state.winLine && state.winLine.length > 1) {
      var a = state.winLine[0];
      var b = state.winLine[state.winLine.length - 1];
      c.save();
      c.strokeStyle = 'rgba(178, 65, 44, 0.85)';
      c.lineWidth = Math.max(3, step * 0.14);
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(ox + origin + a.x * step, oy + origin + a.y * step);
      c.lineTo(ox + origin + b.x * step, oy + origin + b.y * step);
      c.stroke();
      c.restore();
    }
  }

  function buildCard() {
    var W = 960;
    var H = 1280;
    var c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    var g = c.getContext('2d');

    g.fillStyle = '#f7f2e8';
    g.fillRect(0, 0, W, H);

    g.fillStyle = 'rgba(196, 178, 150, 0.28)';
    g.beginPath();
    g.arc(W - 90, 120, 240, 0, Math.PI * 2);
    g.fill();

    // 猫咪头像
    var cx = W / 2;
    var cy = 190;
    var rr = 96;
    g.save();
    g.beginPath();
    g.arc(cx, cy, rr, 0, Math.PI * 2);
    g.closePath();
    g.fillStyle = '#efe3d1';
    g.fill();
    g.clip();
    if (pet.img) {
      var img = new Image();
      img.src = pet.img;
      if (img.complete && img.naturalWidth) {
        var scale = Math.min((rr * 2) / img.naturalWidth, (rr * 2) / img.naturalHeight);
        var dw = img.naturalWidth * scale;
        var dh = img.naturalHeight * scale;
        g.drawImage(img, cx - dw / 2, cy - dh / 2, dw, dh);
      }
    }
    g.restore();

    g.strokeStyle = 'rgba(150, 120, 85, 0.35)';
    g.lineWidth = 3;
    g.beginPath();
    g.arc(cx, cy, rr, 0, Math.PI * 2);
    g.stroke();

    // 标题
    g.textAlign = 'center';
    g.fillStyle = '#6f665c';
    g.font = '500 30px "PingFang SC", "Microsoft YaHei", sans-serif';
    g.fillText('猫咪五子棋 · 战报', cx, 330);

    var title = state.result === 'win' ? '你赢了' : state.result === 'lose' ? '猫赢了' : '和棋';
    var color = state.result === 'win' ? '#3f6b4c' : state.result === 'lose' ? '#a8503d' : '#6f665c';
    g.fillStyle = color;
    g.font = '600 70px "PingFang SC", "Microsoft YaHei", sans-serif';
    g.fillText(title, cx, 412);

    g.fillStyle = '#8a8074';
    g.font = '400 24px "PingFang SC", "Microsoft YaHei", sans-serif';
    g.fillText('难度 · ' + (LEVELS[state.level] ? LEVELS[state.level].name : '认真'), cx, 452);

    // 三个数字
    var nums = [
      { v: String(state.history.length), t: '总手数' },
      { v: stats.win + '-' + stats.lose, t: '今日战绩' },
      { v: String(stats.streak), t: '当前连胜' }
    ];
    var boxW = 240;
    var gap = 30;
    var startX = (W - (boxW * 3 + gap * 2)) / 2;

    for (var i = 0; i < nums.length; i++) {
      var bx = startX + i * (boxW + gap);
      roundRect(g, bx, 492, boxW, 134, 20);
      g.fillStyle = '#fbf8f2';
      g.fill();
      g.strokeStyle = 'rgba(190, 172, 148, 0.55)';
      g.lineWidth = 2;
      g.stroke();

      g.fillStyle = '#2a2622';
      g.font = '600 44px "PingFang SC", "Microsoft YaHei", sans-serif';
      g.fillText(nums[i].v, bx + boxW / 2, 557);

      g.fillStyle = '#8a8074';
      g.font = '400 22px "PingFang SC", "Microsoft YaHei", sans-serif';
      g.fillText(nums[i].t, bx + boxW / 2, 597);
    }

    // 棋盘快照
    var boardSize = 520;
    var boardY = 676;
    drawCardBoard(g, (W - boardSize) / 2, boardY, boardSize);
    g.strokeStyle = 'rgba(150, 120, 85, 0.4)';
    g.lineWidth = 2;
    roundRect(g, (W - boardSize) / 2, boardY, boardSize, boardSize, 22);
    g.stroke();

    // 页脚
    g.fillStyle = '#a29889';
    g.font = '400 22px "PingFang SC", "Microsoft YaHei", sans-serif';
    g.fillText('KuroCat Skills · MIT', W / 2, H - 34);
    if (pet.name) {
      g.fillText(pet.name + ' 陪你下的这一盘', W / 2, H - 68);
    }

    return c.toDataURL('image/png');
  }

  function exportCard() {
    if (!state.over) {
      toast('下完这一盘再导出');
      return;
    }

    var dataUrl = buildCard();
    var fileName = 'cat-gomoku-' + Date.now() + '.png';
    var api = host && host.image ? host.image : null;

    if (!api) {
      toast('当前环境不支持导出');
      return;
    }

    if (typeof api.savePng === 'function') {
      var ok = safeCall(function () { return api.savePng(dataUrl, fileName); }, false);
      toast(ok === false ? '保存失败' : '战报已保存');
      return;
    }

    if (typeof api.copyPng === 'function') {
      var done = safeCall(function () { return api.copyPng(dataUrl); }, false);
      toast(done === false ? '复制失败' : '战报已复制');
      return;
    }

    toast('当前环境不支持导出');
  }

  /* -------------------------------------------------------------- 控件 */

  function setLevel(level) {
    if (!LEVELS[level]) return;
    var prev = state.level;
    state.level = level;

    var buttons = el.levels.querySelectorAll('.lv');
    for (var i = 0; i < buttons.length; i++) {
      buttons[i].classList.toggle('on', buttons[i].getAttribute('data-level') === level);
    }

    if (level === 'hard' && prev !== 'hard') say(pick(LINES.levelUp));
    else if (level === 'easy' && prev !== 'easy') say(pick(LINES.levelDown));

    if (state.history.length && !state.over) {
      toast('新难度从下一盘生效');
    }
  }

  function undo() {
    if (state.over || state.thinking || !state.history.length) return;

    var undone = 0;
    if (state.history.length && state.history[state.history.length - 1].p === CAT) {
      removeLast();
      undone++;
    }
    if (state.history.length && state.history[state.history.length - 1].p === HUMAN) {
      removeLast();
      undone++;
    }

    state.turn = HUMAN;
    state.winLine = null;
    el.btnUndo.disabled = state.history.length < 2;
    setTurnText('轮到你', 'black');
    if (undone) say(pick(LINES.undo));
    paintStats();
    draw();
  }

  function newGame() {
    resetBoard();
    say(pick(LINES.start));
  }

  /* -------------------------------------------------------------- 启动 */

  function cacheDom() {
    el.levels = document.getElementById('levels');
    el.turnText = document.getElementById('turnText');
    el.turnDot = document.getElementById('turnDot');
    el.petImg = document.getElementById('petImg');
    el.petFrame = document.getElementById('petFrame');
    el.petSay = document.getElementById('petSay');
    el.petMeta = document.getElementById('petMeta');
    el.nWin = document.getElementById('nWin');
    el.nLose = document.getElementById('nLose');
    el.nStreak = document.getElementById('nStreak');
    el.nMoves = document.getElementById('nMoves');
    el.btnUndo = document.getElementById('btnUndo');
    el.btnNew = document.getElementById('btnNew');
    el.btnShare = document.getElementById('btnShare');
    el.toast = document.getElementById('toast');
    canvas = document.getElementById('board');
    ctx = canvas.getContext('2d');
  }

  function bindEvents() {
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerleave', onPointerLeave);
    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('contextmenu', function (ev) { ev.preventDefault(); });

    el.levels.addEventListener('click', function (ev) {
      var btn = ev.target.closest ? ev.target.closest('.lv') : null;
      if (!btn) return;
      setLevel(btn.getAttribute('data-level'));
    });

    el.btnUndo.addEventListener('click', undo);
    el.btnNew.addEventListener('click', newGame);
    el.btnShare.addEventListener('click', exportCard);

    window.addEventListener('resize', function () {
      layout();
      draw();
    });

    if (typeof ResizeObserver === 'function') {
      new ResizeObserver(function () {
        layout();
        draw();
      }).observe(canvas.parentNode);
    }
  }

  function boot() {
    cacheDom();
    host = bridge();

    if (host && typeof host.ready === 'function') {
      var ready = safeCall(function () { return host.ready(); }, null);
      if (ready && typeof ready.then === 'function') {
        ready.then(function (info) {
          if (info && info.locale) locale = String(info.locale);
        });
      } else if (ready && ready.locale) {
        locale = String(ready.locale);
      }
    }

    layout();
    bindEvents();
    resetBoard();
    loadStats();
    loadPet();
    say(pick(LINES.start));

    el.btnUndo.disabled = true;
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();