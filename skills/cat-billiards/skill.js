(function () {
  'use strict';

  /* ---------- 桌面几何 ---------- */
  const W = 520;
  const H = 300;
  const FELT = { x: 16, y: 16, w: 488, h: 268 };
  const R = 9;
  const POCKET_R = 13;
  const SINK_R = 12.4;
  const CUE_HOME = { x: FELT.x + FELT.w * 0.26, y: FELT.y + FELT.h / 2 };
  const POCKETS = [
    { x: FELT.x + 3, y: FELT.y + 3 },
    { x: FELT.x + FELT.w / 2, y: FELT.y - 3 },
    { x: FELT.x + FELT.w - 3, y: FELT.y + 3 },
    { x: FELT.x + 3, y: FELT.y + FELT.h - 3 },
    { x: FELT.x + FELT.w / 2, y: FELT.y + FELT.h + 3 },
    { x: FELT.x + FELT.w - 3, y: FELT.y + FELT.h - 3 }
  ];

  const COLORS = {
    1: '#e6bf5c',
    2: '#3a6795',
    3: '#b34a3d',
    4: '#7a569c',
    5: '#d0812f',
    6: '#3d7a58',
    7: '#8a3a46',
    8: '#2a2a2a',
    9: '#e6bf5c'
  };

  const TEXT = {
    zh: {
      title: '猫咪台球厅',
      sub: '拖一杆，它替你把球撞进去',
      hint: '按住台面拖动瞄准，松手开杆',
      note: '纯本地离线 · 零网络请求 · 不记录任何按键内容',
      potted: '今日进球',
      clears: '今日清台',
      best: '最佳杆数',
      rack: '重新摆球',
      copy: '复制战报',
      save: '保存 PNG',
      idle: '摆球了，你先开。',
      shoot: '这一杆…看着有点悬。',
      pot: '进得干净。',
      miss: '没事，台面还长。',
      foul: '白球掉了，重来一颗。',
      clear: '清台。收工。',
      saved: '战报已保存',
      copied: '战报已复制',
      fail: '导出失败，再试一次',
      cardTitle: '台球战报',
      cardWho: '陪我打球的',
      cardStreak: '今日最长连进',
      cardGames: '清台',
      cardPots: '进球',
      cardBest: '最佳杆数',
      cardFoot: '100% 本地离线 · 零网络请求',
      noBest: '—'
    },
    en: {
      title: 'Cat Billiards',
      sub: 'Take the shot. It takes the credit.',
      hint: 'Drag on the table to aim, release to shoot',
      note: '100% local & offline · zero network requests · never reads what you type',
      potted: 'Potted',
      clears: 'Racks cleared',
      best: 'Best strokes',
      rack: 'Re-rack',
      copy: 'Copy card',
      save: 'Save PNG',
      idle: 'Racked. You break.',
      shoot: 'That one looks doubtful.',
      pot: 'Clean pot.',
      miss: 'Fine. Table is long.',
      foul: 'Cue ball down. Here is another.',
      clear: 'Table cleared. We are done.',
      saved: 'Card saved',
      copied: 'Card copied',
      fail: 'Export failed, try again',
      cardTitle: 'Billiards Report',
      cardWho: 'Playing with',
      cardStreak: 'Longest streak',
      cardGames: 'Cleared',
      cardPots: 'Potted',
      cardBest: 'Best strokes',
      cardFoot: '100% local and offline · zero network requests',
      noBest: '—'
    }
  };

  const state = {
    ctx: null,
    dpr: 1,
    cue: { x: CUE_HOME.x, y: CUE_HOME.y, vx: 0, vy: 0 },
    balls: [],
    aiming: false,
    aim: { dx: 1, dy: 0, power: 0.5 },
    raf: 0,
    lastTs: 0,
    shotActive: false,
    shotPots: 0,
    cueHidden: false,
    locked: false,
    date: '',
    potted: 0,
    clears: 0,
    best: 0,
    streak: 0,
    bestStreak: 0,
    lang: 'zh',
    catSnap: null,
    catMeta: null,
    toastTimer: 0,
    catTimer: 0
  };

  function t() {
    return TEXT[state.lang] || TEXT.zh;
  }

  function $(id) {
    return document.getElementById(id);
  }

  function todayIso() {
    const now = new Date();
    const p = function (n) {
      return n < 10 ? '0' + n : '' + n;
    };
    return now.getFullYear() + '-' + p(now.getMonth() + 1) + '-' + p(now.getDate());
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  /* ---------- 球桌 / 摆球 ---------- */
  function makeBall(n, x, y) {
    return {
      n: n,
      x: x,
      y: y,
      vx: 0,
      vy: 0,
      color: COLORS[n] || '#888888',
      striped: n === 9
    };
  }

  function rack() {
    const balls = [];
    const colDx = R * 2.06;
    const rowDy = R * 2.3;
    const x0 = FELT.x + FELT.w * 0.7;
    const cy = FELT.y + FELT.h / 2;
    const layout = [
      [0],
      [-1, 1],
      [-2, 0, 2],
      [-1, 1],
      [0]
    ];
    let n = 1;
    for (let c = 0; c < layout.length; c++) {
      const col = layout[c];
      for (let i = 0; i < col.length; i++) {
        balls.push(makeBall(n, x0 + c * colDx, cy + col[i] * (rowDy / 2)));
        n += 1;
      }
    }
    state.balls = balls;
    state.cue = { x: CUE_HOME.x, y: CUE_HOME.y, vx: 0, vy: 0 };
    state.cueHidden = false;
    state.shotActive = false;
    state.shotPots = 0;
    state.aiming = false;
    state.shots = 0;
    draw();
  }

  function allBalls() {
    const list = state.balls.slice();
    if (!state.cueHidden) list.push(state.cue);
    return list;
  }

  function isMoving() {
    const list = allBalls();
    for (let i = 0; i < list.length; i++) {
      if (Math.abs(list[i].vx) > 0.02 || Math.abs(list[i].vy) > 0.02) return true;
    }
    return false;
  }

  /* ---------- 物理 ---------- */
  function collide(list) {
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const a = list[i];
        const b = list[j];
        let dx = b.x - a.x;
        let dy = b.y - a.y;
        let dist = Math.sqrt(dx * dx + dy * dy);
        if (dist === 0) {
          dx = 0.01;
          dy = 0;
          dist = 0.01;
        }
        if (dist >= R * 2) continue;
        const nx = dx / dist;
        const ny = dy / dist;
        const overlap = R * 2 - dist;
        a.x -= nx * overlap * 0.5;
        a.y -= ny * overlap * 0.5;
        b.x += nx * overlap * 0.5;
        b.y += ny * overlap * 0.5;
        const va = a.vx * nx + a.vy * ny;
        const vb = b.vx * nx + b.vy * ny;
        if (va - vb <= 0) continue;
        const transfer = (va - vb) * 0.94;
        a.vx -= transfer * nx;
        a.vy -= transfer * ny;
        b.vx += transfer * nx;
        b.vy += transfer * ny;
      }
    }
  }

  function bounce(list) {
    for (let i = 0; i < list.length; i++) {
      const b = list[i];
      const minX = FELT.x + R;
      const maxX = FELT.x + FELT.w - R;
      const minY = FELT.y + R;
      const maxY = FELT.y + FELT.h - R;
      if (b.x < minX) {
        b.x = minX;
        b.vx = Math.abs(b.vx) * 0.82;
      } else if (b.x > maxX) {
        b.x = maxX;
        b.vx = -Math.abs(b.vx) * 0.82;
      }
      if (b.y < minY) {
        b.y = minY;
        b.vy = Math.abs(b.vy) * 0.82;
      } else if (b.y > maxY) {
        b.y = maxY;
        b.vy = -Math.abs(b.vy) * 0.82;
      }
    }
  }

  function sinkCheck() {
    for (let p = 0; p < POCKETS.length; p++) {
      const pk = POCKETS[p];
      for (let i = state.balls.length - 1; i >= 0; i--) {
        const b = state.balls[i];
        if (Math.hypot(b.x - pk.x, b.y - pk.y) < SINK_R) {
          state.balls.splice(i, 1);
          state.potted += 1;
          state.shotPots += 1;
        }
      }
      if (!state.cueHidden && Math.hypot(state.cue.x - pk.x, state.cue.y - pk.y) < SINK_R) {
        cueFoul();
      }
    }
  }

  function cueFoul() {
    if (state.cueHidden) return;
    state.cueHidden = true;
    state.cue.x = -999;
    state.cue.y = -999;
    state.cue.vx = 0;
    state.cue.vy = 0;
    say(t().foul);
    setTimeout(function () {
      state.cueHidden = false;
      state.cue.x = CUE_HOME.x;
      state.cue.y = CUE_HOME.y;
      state.cue.vx = 0;
      state.cue.vy = 0;
      draw();
    }, 700);
  }

  function physics(k) {
    const list = allBalls();
    let maxV = 0;
    for (let i = 0; i < list.length; i++) {
      maxV = Math.max(maxV, Math.hypot(list[i].vx, list[i].vy));
    }
    const steps = clamp(Math.ceil((maxV * k) / 3), 1, 8);
    const sub = k / steps;
    for (let s = 0; s < steps; s++) {
      for (let i = 0; i < list.length; i++) {
        list[i].x += list[i].vx * sub;
        list[i].y += list[i].vy * sub;
      }
      collide(list);
      bounce(list);
    }
    const damp = Math.pow(0.978, k);
    for (let i = 0; i < list.length; i++) {
      const b = list[i];
      b.vx *= damp;
      b.vy *= damp;
      if (Math.hypot(b.vx, b.vy) < 0.05) {
        b.vx = 0;
        b.vy = 0;
      }
    }
    sinkCheck();
  }

  /* ---------- 绘制 ---------- */
  function rr(ctx, x, y, w, h, r) {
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

  function drawFrame(ctx) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#d5b78e');
    g.addColorStop(0.45, '#c8a67a');
    g.addColorStop(1, '#b18f63');
    rr(ctx, 0, 0, W, H, 16);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = 'rgba(88, 64, 38, 0.3)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 246, 230, 0.55)';
    for (let i = 1; i <= 7; i++) {
      const x = FELT.x + (FELT.w / 8) * i;
      ctx.beginPath();
      ctx.arc(x, 8, 1.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x, H - 8, 1.7, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 1; i <= 3; i++) {
      const y = FELT.y + (FELT.h / 4) * i;
      ctx.beginPath();
      ctx.arc(8, y, 1.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(W - 8, y, 1.7, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawFelt(ctx) {
    rr(ctx, FELT.x, FELT.y, FELT.w, FELT.h, 10);
    const g = ctx.createRadialGradient(W / 2, FELT.y + FELT.h * 0.35, 30, W / 2, H / 2, W * 0.62);
    g.addColorStop(0, '#3d7061');
    g.addColorStop(1, '#264b41');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.2)';
    ctx.lineWidth = 12;
    rr(ctx, FELT.x, FELT.y, FELT.w, FELT.h, 10);
    ctx.stroke();
    ctx.restore();
  }

  function drawPockets(ctx) {
    for (let i = 0; i < POCKETS.length; i++) {
      const p = POCKETS[i];
      ctx.beginPath();
      ctx.arc(p.x, p.y, POCKET_R + 2.5, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(24, 40, 34, 0.55)';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(p.x, p.y, POCKET_R, 0, Math.PI * 2);
      const g = ctx.createRadialGradient(p.x, p.y - 2, 1, p.x, p.y, POCKET_R);
      g.addColorStop(0, '#0f1a16');
      g.addColorStop(1, '#050a08');
      ctx.fillStyle = g;
      ctx.fill();
      ctx.strokeStyle = 'rgba(214, 186, 132, 0.35)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
  }

  function drawBall(ctx, b, isCue) {
    const x = b.x;
    const y = b.y;
    if (x < -50) return;
    ctx.beginPath();
    ctx.ellipse(x + 1, y + 3.2, R * 1.02, R * 0.68, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(12, 28, 22, 0.32)';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(x, y, R, 0, Math.PI * 2);
    ctx.fillStyle = isCue ? '#fbf8f0' : b.color;
    ctx.fill();

    if (b.striped) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(x, y, R, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = '#fbf8f0';
      ctx.fillRect(x - R, y - R, R * 2, R * 2);
      ctx.fillStyle = b.color;
      ctx.fillRect(x - R, y - R * 0.66, R * 2, R * 1.32);
      ctx.restore();
    }

    const g = ctx.createRadialGradient(x - R * 0.38, y - R * 0.42, R * 0.1, x, y, R * 1.15);
    g.addColorStop(0, 'rgba(255, 255, 255, 0.6)');
    g.addColorStop(0.42, 'rgba(255, 255, 255, 0.05)');
    g.addColorStop(1, 'rgba(0, 0, 0, 0.24)');
    ctx.beginPath();
    ctx.arc(x, y, R, 0, Math.PI * 2);
    ctx.fillStyle = g;
    ctx.fill();

    if (!isCue) {
      ctx.beginPath();
      ctx.arc(x, y, R * 0.54, 0, Math.PI * 2);
      ctx.fillStyle = '#fbf8f0';
      ctx.fill();
      ctx.fillStyle = '#243029';
      ctx.font = '700 ' + Math.round(R * 0.78) + 'px -apple-system, "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(b.n), x, y + 0.5);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
    }
  }

  function traceRay(dx, dy) {
    const cue = state.cue;
    let tdist = R + 2;
    const maxT = 420;
    while (tdist < maxT) {
      const px = cue.x + dx * tdist;
      const py = cue.y + dy * tdist;
      if (
        px < FELT.x + R ||
        px > FELT.x + FELT.w - R ||
        py < FELT.y + R ||
        py > FELT.y + FELT.h - R
      ) {
        break;
      }
      let hit = false;
      for (let i = 0; i < state.balls.length; i++) {
        const b = state.balls[i];
        if (Math.hypot(b.x - px, b.y - py) < R * 2 - 0.6) {
          hit = true;
          break;
        }
      }
      if (hit) break;
      tdist += 3;
    }
    return { x: cue.x + dx * tdist, y: cue.y + dy * tdist, dist: tdist };
  }

  function drawAim(ctx) {
    const cue = state.cue;
    const aim = state.aim;
    const end = traceRay(aim.dx, aim.dy);

    ctx.save();
    ctx.setLineDash([6, 6]);
    ctx.strokeStyle = 'rgba(250, 246, 236, 0.55)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(cue.x + aim.dx * (R + 2), cue.y + aim.dy * (R + 2));
    ctx.lineTo(end.x, end.y);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.beginPath();
    ctx.arc(end.x, end.y, R, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(250, 246, 236, 0.4)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    const gap = 22 + aim.power * 30;
    const tx = cue.x - aim.dx * gap;
    const ty = cue.y - aim.dy * gap;
    const bx = cue.x - aim.dx * (gap + 168);
    const by = cue.y - aim.dy * (gap + 168);
    const wood = ctx.createLinearGradient(tx, ty, bx, by);
    wood.addColorStop(0, '#e7d0aa');
    wood.addColorStop(0.55, '#c08f57');
    wood.addColorStop(1, '#6f4f2e');
    ctx.strokeStyle = wood;
    ctx.lineWidth = 4.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.lineTo(bx, by);
    ctx.stroke();
    ctx.strokeStyle = '#2f3a35';
    ctx.lineWidth = 4.4;
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.lineTo(tx + aim.dx * 5, ty + aim.dy * 5);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cue.x, cue.y, R + 8, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * aim.power);
    ctx.strokeStyle = 'rgba(240, 214, 158, 0.85)';
    ctx.lineWidth = 2.6;
    ctx.stroke();
    ctx.restore();
  }

  function draw() {
    const ctx = state.ctx;
    if (!ctx) return;
    ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    drawFrame(ctx);
    drawFelt(ctx);
    drawPockets(ctx);
    for (let i = 0; i < state.balls.length; i++) drawBall(ctx, state.balls[i], false);
    if (!state.cueHidden) drawBall(ctx, state.cue, true);
    if (state.aiming && !state.cueHidden) drawAim(ctx);
  }

  /* ---------- 循环 ---------- */
  function ensureLoop() {
    if (state.raf) return;
    state.lastTs = 0;
    state.raf = requestAnimationFrame(frame);
  }

  function frame(ts) {
    state.raf = 0;
    const now = typeof ts === 'number' ? ts : Date.now();
    if (!state.lastTs) state.lastTs = now;
    let k = (now - state.lastTs) / 16.667;
    state.lastTs = now;
    if (k < 0) k = 0;
    if (k > 3) k = 3;
    const moving = isMoving();
    if (moving) physics(k || 1);
    draw();
    if (moving) {
      state.raf = requestAnimationFrame(frame);
      return;
    }
    if (state.shotActive) {
      state.shotActive = false;
      resolveShot();
    }
  }

  /* ---------- 击球 ---------- */
  function localPoint(ev) {
    const canvas = $('board');
    const rect = canvas.getBoundingClientRect();
    const sx = W / rect.width;
    const sy = H / rect.height;
    return { x: (ev.clientX - rect.left) * sx, y: (ev.clientY - rect.top) * sy };
  }

  function updateAim(p) {
    const cue = state.cue;
    const dx = p.x - cue.x;
    const dy = p.y - cue.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 3) {
      state.aim.dx = dx / dist;
      state.aim.dy = dy / dist;
    }
    state.aim.power = clamp((dist - 22) / 190, 0.08, 1);
  }

  function onDown(ev) {
    if (state.locked || state.cueHidden || isMoving()) return;
    state.aiming = true;
    updateAim(localPoint(ev));
    if (ev.target.setPointerCapture) {
      try {
        ev.target.setPointerCapture(ev.pointerId);
      } catch (e) {}
    }
    draw();
  }

  function onMove(ev) {
    if (!state.aiming) return;
    updateAim(localPoint(ev));
    draw();
  }

  function onUp(ev) {
    if (!state.aiming) return;
    state.aiming = false;
    updateAim(localPoint(ev));
    shoot();
  }

  function onCancel() {
    if (!state.aiming) return;
    state.aiming = false;
    draw();
  }

  function shoot() {
    const speed = 2.6 + state.aim.power * 11.4;
    state.shots += 1;
    state.cue.vx = state.aim.dx * speed;
    state.cue.vy = state.aim.dy * speed;
    state.shotActive = true;
    state.shotPots = 0;
    setCat('shoot', 480);
    ensureLoop();
  }

  function resolveShot() {
    if (state.shotPots > 0) {
      state.streak += state.shotPots;
      if (state.streak > state.bestStreak) state.bestStreak = state.streak;
      setCat('happy', 1100);
      say(t().pot);
    } else {
      state.streak = 0;
      setCat('sad', 900);
      say(t().miss);
    }
    renderStats();
    persist();

    if (state.balls.length === 0) finishRack();
  }

  function finishRack() {
    state.clears += 1;
    if (state.best === 0 || state.shots < state.best) state.best = state.shots;
    renderStats();
    persist();
    setCat('happy', 2600);
    say(t().clear);
    remind(t().clear);
    state.locked = true;
    setTimeout(function () {
      state.locked = false;
      rack();
    }, 2600);
  }

  /* ---------- 猫咪 / 文案 ---------- */
  function setCat(kind, ms) {
    const frameEl = $('cat-frame');
    if (!frameEl) return;
    frameEl.className = 'cat-frame is-' + kind;
    if (state.catTimer) clearTimeout(state.catTimer);
    state.catTimer = setTimeout(function () {
      frameEl.className = 'cat-frame';
    }, ms || 900);
  }

  function say(text) {
    const el = $('bubble');
    if (el) el.textContent = text;
  }

  function remind(text) {
    if (window.KuroSkill && window.KuroSkill.pet && typeof window.KuroSkill.pet.remind === 'function') {
      try {
        window.KuroSkill.pet.remind(text).catch(function () {});
      } catch (e) {}
    }
  }

  function showToast(msg) {
    const el = $('toast');
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    if (state.toastTimer) clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(function () {
      el.hidden = true;
    }, 2400);
  }

  /* ---------- 数据 ---------- */
  function rollDate() {
    const today = todayIso();
    if (today === state.date) return;
    state.date = today;
    state.potted = 0;
    state.clears = 0;
    state.best = 0;
    state.streak = 0;
    state.bestStreak = 0;
  }

  function renderStats() {
    const el1 = $('stat-potted');
    const el2 = $('stat-clears');
    const el3 = $('stat-best');
    if (el1) el1.textContent = String(state.potted);
    if (el2) el2.textContent = String(state.clears);
    if (el3) el3.textContent = state.best ? String(state.best) : t().noBest;
  }

  function persist() {
    if (!window.KuroSkill || !window.KuroSkill.storage) return;
    const payload = {
      date: state.date,
      potted: state.potted,
      clears: state.clears,
      best: state.best,
      bestStreak: state.bestStreak,
      streak: state.streak
    };
    try {
      window.KuroSkill.storage.set('billiards', payload).catch(function () {});
    } catch (e) {}
  }

  function applyStored(saved) {
    if (!saved || typeof saved !== 'object') {
      state.date = todayIso();
      return;
    }
    state.date = saved.date || todayIso();
    if (state.date === todayIso()) {
      state.potted = typeof saved.potted === 'number' ? saved.potted : 0;
      state.clears = typeof saved.clears === 'number' ? saved.clears : 0;
      state.best = typeof saved.best === 'number' ? saved.best : 0;
      state.bestStreak = typeof saved.bestStreak === 'number' ? saved.bestStreak : 0;
    } else {
      state.date = todayIso();
    }
    state.streak = 0;
    state.shots = 0;
  }

  /* ---------- 战报卡 ---------- */
  function loadCatImage() {
    return new Promise(function (resolve) {
      if (!state.catSnap) {
        resolve(null);
        return;
      }
      const img = new Image();
      img.onload = function () {
        resolve(img);
      };
      img.onerror = function () {
        resolve(null);
      };
      img.src = state.catSnap;
    });
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.arcTo(x + w, y, x + w, y + r, r);
    ctx.lineTo(x + w, y + h - r);
    ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
    ctx.lineTo(x + r, y + h);
    ctx.arcTo(x, y + h, x, y + h - r, r);
    ctx.lineTo(x, y + r);
    ctx.arcTo(x, y, x + r, y, r);
    ctx.closePath();
  }

  function drawMiniTable(ctx, x, y, w, h) {
    roundRectPath(ctx, x, y, w, h, 18);
    ctx.fillStyle = '#2c564a';
    ctx.fill();
    ctx.strokeStyle = 'rgba(201, 168, 124, 0.9)';
    ctx.lineWidth = 7;
    ctx.stroke();

    const pads = [
      [x + 6, y + 6],
      [x + w / 2, y + 2],
      [x + w - 6, y + 6],
      [x + 6, y + h - 6],
      [x + w / 2, y + h - 2],
      [x + w - 6, y + h - 6]
    ];
    for (let i = 0; i < pads.length; i++) {
      ctx.beginPath();
      ctx.arc(pads[i][0], pads[i][1], 8, 0, Math.PI * 2);
      ctx.fillStyle = '#0d1714';
      ctx.fill();
    }

    const cols = ['#e6bf5c', '#3a6795', '#b34a3d', '#7a569c', '#d0812f', '#3d7a58'];
    const rackX = x + w * 0.56;
    const rackY = y + h / 2;
    const spots = [
      [0, 0],
      [15, -11],
      [15, 11],
      [30, -22],
      [30, 0],
      [30, 22]
    ];
    for (let i = 0; i < spots.length; i++) {
      ctx.beginPath();
      ctx.arc(rackX + spots[i][0], rackY + spots[i][1], 6.5, 0, Math.PI * 2);
      ctx.fillStyle = cols[i];
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(x + w * 0.24, rackY, 6.5, 0, Math.PI * 2);
    ctx.fillStyle = '#fbf8f0';
    ctx.fill();
  }

  async function buildCard() {
    const canvas = document.createElement('canvas');
    canvas.width = 900;
    canvas.height = 1200;
    const ctx = canvas.getContext('2d');
    const txt = t();

    const bg = ctx.createLinearGradient(0, 0, 900, 1200);
    bg.addColorStop(0, '#fffdf8');
    bg.addColorStop(0.55, '#f8f3e9');
    bg.addColorStop(1, '#efe8db');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 900, 1200);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    roundRectPath(ctx, 48, 48, 804, 1104, 40);
    ctx.fill();
    ctx.strokeStyle = 'rgba(47, 93, 80, 0.14)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#b4763f';
    ctx.font = '600 19px -apple-system, "Segoe UI", sans-serif';
    ctx.fillText('KCS-CAT-BILLIARDS', 92, 118);

    ctx.fillStyle = '#22302b';
    ctx.font = '700 46px -apple-system, "Segoe UI", sans-serif';
    ctx.fillText(txt.cardTitle, 92, 182);

    ctx.fillStyle = '#8b968e';
    ctx.font = '400 20px -apple-system, "Segoe UI", sans-serif';
    const who = state.catMeta && state.catMeta.catName ? txt.cardWho + ' ' + state.catMeta.catName : txt.sub;
    ctx.fillText(who, 92, 218);

    ctx.textAlign = 'right';
    ctx.fillText(state.date || todayIso(), 808, 118);
    ctx.textAlign = 'left';

    const boxX = 250;
    const boxY = 260;
    const boxS = 400;
    ctx.save();
    ctx.beginPath();
    ctx.arc(boxX + boxS / 2, boxY + boxS / 2, boxS / 2, 0, Math.PI * 2);
    ctx.fillStyle = '#eaf1ec';
    ctx.fill();
    ctx.clip();
    const img = await loadCatImage();
    if (img) {
      const scale = Math.min(boxS / img.width, boxS / img.height) * 0.92;
      const iw = img.width * scale;
      const ih = img.height * scale;
      ctx.drawImage(img, boxX + (boxS - iw) / 2, boxY + (boxS - ih) / 2, iw, ih);
    } else {
      ctx.fillStyle = '#d5e0da';
      ctx.beginPath();
      ctx.arc(boxX + boxS / 2, boxY + boxS / 2 - 10, 92, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(boxX + 60, boxY + 380);
      ctx.quadraticCurveTo(boxX + 200, boxY + 210, boxX + 340, boxY + 380);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    ctx.beginPath();
    ctx.arc(boxX + boxS / 2, boxY + boxS / 2, boxS / 2, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(47, 93, 80, 0.14)';
    ctx.lineWidth = 2;
    ctx.stroke();

    const colsX = [160, 450, 740];
    const labels = [txt.cardPots, txt.cardGames, txt.cardBest];
    const values = [
      String(state.potted),
      String(state.clears),
      state.best ? String(state.best) : '—'
    ];
    for (let i = 0; i < 3; i++) {
      ctx.textAlign = 'center';
      ctx.fillStyle = '#2f5d50';
      ctx.font = '700 62px -apple-system, "Segoe UI", sans-serif';
      ctx.fillText(values[i], colsX[i], 776);
      ctx.fillStyle = '#8b968e';
      ctx.font = '400 20px -apple-system, "Segoe UI", sans-serif';
      ctx.fillText(labels[i], colsX[i], 810);
    }
    ctx.textAlign = 'left';

    drawMiniTable(ctx, 92, 846, 716, 168);

    ctx.fillStyle = '#5b6a62';
    ctx.font = '400 20px -apple-system, "Segoe UI", sans-serif';
    ctx.fillText(txt.cardStreak + ' · ' + state.bestStreak + ' ' + (state.lang === 'zh' ? '球' : 'balls'), 92, 1064);

    ctx.strokeStyle = 'rgba(47, 93, 80, 0.16)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(92, 1090);
    ctx.lineTo(808, 1090);
    ctx.stroke();

    ctx.fillStyle = '#a2aaa4';
    ctx.font = '400 17px -apple-system, "Segoe UI", sans-serif';
    ctx.fillText(txt.cardFoot, 92, 1124);
    ctx.textAlign = 'right';
    ctx.fillText('KuroCat Skills · MIT', 808, 1124);
    ctx.textAlign = 'left';

    return canvas.toDataURL('image/png');
  }

  function fileName() {
    return 'kurocat-billiards-' + (state.date || todayIso()) + '.png';
  }

  async function onSave() {
    const api = window.KuroSkill;
    if (!api || !api.image || typeof api.image.savePng !== 'function') {
      showToast(t().fail);
      return;
    }
    try {
      const dataUrl = await buildCard();
      await api.image.savePng(dataUrl, fileName());
      showToast(t().saved);
    } catch (e) {
      showToast(t().fail);
    }
  }

  async function onCopy() {
    const api = window.KuroSkill;
    if (!api || !api.image || typeof api.image.copyPng !== 'function') {
      showToast(t().fail);
      return;
    }
    try {
      const dataUrl = await buildCard();
      await api.image.copyPng(dataUrl);
      showToast(t().copied);
    } catch (e) {
      showToast(t().fail);
    }
  }

  /* ---------- 文案 / 初始化 ---------- */
  function applyLocale() {
    const txt = t();
    const title = $('title');
    if (title) {
      title.textContent =
        state.catMeta && state.catMeta.catName
          ? state.lang === 'zh'
            ? state.catMeta.catName + ' 的台球厅'
            : state.catMeta.catName + "'s Billiards"
          : txt.title;
    }
    const sub = $('sub');
    if (sub) sub.textContent = txt.sub;
    const hint = $('hint');
    if (hint) hint.textContent = txt.hint;
    const note = $('note');
    if (note) note.textContent = txt.note;
    const btnRack = $('btn-rack');
    if (btnRack) btnRack.textContent = txt.rack;
    const btnCopy = $('btn-copy');
    if (btnCopy) btnCopy.textContent = txt.copy;
    const btnSave = $('btn-save');
    if (btnSave) btnSave.textContent = txt.save;
    const lb1 = $('lb-potted');
    if (lb1) lb1.textContent = txt.potted;
    const lb2 = $('lb-clears');
    if (lb2) lb2.textContent = txt.clears;
    const lb3 = $('lb-best');
    if (lb3) lb3.textContent = txt.best;
    say(txt.idle);
    renderStats();
  }

  function bind() {
    const canvas = $('board');
    if (canvas) {
      canvas.addEventListener('pointerdown', onDown);
      canvas.addEventListener('pointermove', onMove);
      canvas.addEventListener('pointerup', onUp);
      canvas.addEventListener('pointercancel', onCancel);
    }
    const btnRack = $('btn-rack');
    if (btnRack) {
      btnRack.addEventListener('click', function () {
        if (state.locked) return;
        rack();
        say(t().idle);
      });
    }
    const btnCopy = $('btn-copy');
    if (btnCopy) btnCopy.addEventListener('click', onCopy);
    const btnSave = $('btn-save');
    if (btnSave) btnSave.addEventListener('click', onSave);
  }

  function setupCanvas() {
    const canvas = $('board');
    if (!canvas) return;
    state.dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(W * state.dpr);
    canvas.height = Math.round(H * state.dpr);
    state.ctx = canvas.getContext('2d');
    state.ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
  }

  async function syncSnapshot() {
    const api = window.KuroSkill;
    if (!api || !api.pet || typeof api.pet.captureSnapshot !== 'function') return;
    try {
      const snap = await api.pet.captureSnapshot();
      if (snap && snap.dataUrl) {
        state.catSnap = snap.dataUrl;
        const img = $('cat-img');
        const fb = $('cat-fallback');
        if (img) {
          img.src = snap.dataUrl;
          img.hidden = false;
        }
        if (fb) fb.hidden = true;
      }
    } catch (e) {}
  }

  async function init() {
    state.date = todayIso();
    state.shots = 0;
    setupCanvas();
    bind();
    rack();
    applyLocale();

    const api = window.KuroSkill;
    if (!api) return;

    try {
      if (typeof api.ready === 'function') {
        const info = await api.ready();
        if (info && typeof info.locale === 'string') {
          state.lang = info.locale.toLowerCase().indexOf('zh') === 0 ? 'zh' : 'en';
        }
        if (info && info.petMeta) state.catMeta = info.petMeta;
      }
    } catch (e) {}

    try {
      if (api.storage) {
        const saved = await api.storage.get('billiards');
        applyStored(saved);
      }
    } catch (e) {}

    try {
      if (api.pet && typeof api.pet.getMeta === 'function') {
        const meta = await api.pet.getMeta();
        if (meta) {
          state.catMeta = meta;
          if (typeof meta.locale === 'string') {
            state.lang = meta.locale.toLowerCase().indexOf('zh') === 0 ? 'zh' : 'en';
          }
        }
      }
    } catch (e) {}

    await syncSnapshot();

    if (api.on) {
      try {
        api.on('pet-changed', function () {
          syncSnapshot();
        });
      } catch (e) {}
    }

    applyLocale();
    renderStats();
    draw();
  }

  // 启动
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();