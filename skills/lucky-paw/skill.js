(function () {
  const FORTUNES = [
    { lv: 5, zh: '今天这一签，是猫替你按下的确认', en: 'Today the cat stamps its paw on your plan', advZh: '想做的决定，今天就能定', advEn: 'Decide today and it will hold' },
    { lv: 5, zh: '难事放上午，下午留给摸鱼', en: 'Hard work in the morning, slack in the afternoon', advZh: '猫在旁边打呼噜，说明你有余力', advEn: 'The cat is purring, you can afford it' },
    { lv: 5, zh: '你惦记很久的那件事，今天会松口', en: 'What you have been waiting on loosens up today', advZh: '发那条一直没敢发的消息', advEn: 'Send the message you were holding back' },
    { lv: 5, zh: '今天适合开新坑，猫会蹲在旁边看', en: 'A fine day to start something new, the cat will watch', advZh: '先做十分钟就够了', advEn: 'Ten minutes is enough to begin' },
    { lv: 4, zh: '按部就班的一天，别硬找刺激', en: 'A steady day, do not force excitement', advZh: '照旧做完手里这三件', advEn: 'Just clear the three things you have' },
    { lv: 4, zh: '会有人来问你一件小事，顺手帮了', en: 'Someone asks a small favour, give it', advZh: '帮完记得给自己倒杯水', advEn: 'Then pour yourself some water' },
    { lv: 4, zh: '早上的手感最好，重活先干', en: 'Your hands are best in the morning', advZh: '十点前别开会', advEn: 'No meetings before ten' },
    { lv: 4, zh: '今天说的话会比预想的更管用', en: 'Your words carry further than you expect', advZh: '该说的别憋着', advEn: 'Say the thing' },
    { lv: 4, zh: '钱包安静，适合把订阅清一清', en: 'A quiet wallet, a good day to prune subscriptions', advZh: '退掉两个不用的', advEn: 'Cancel the two you never use' },
    { lv: 3, zh: '普普通通的一天，也算稳', en: 'An ordinary day, and that is fine', advZh: '别为平静感到内疚', advEn: 'Do not feel guilty about calm' },
    { lv: 3, zh: '会有一件小事反复来烦你', en: 'One small thing keeps coming back', advZh: '记在纸上，别留在脑子里', advEn: 'Write it down, free your head' },
    { lv: 3, zh: '今天不太适合一次做三件事', en: 'Today is no day for three things at once', advZh: '一件收尾再开下一件', advEn: 'Finish one before the next' },
    { lv: 3, zh: '猫今天格外黏人，是提醒你歇一会', en: 'The cat is clingy today, take a break', advZh: '站起来走两圈', advEn: 'Walk two laps and come back' },
    { lv: 3, zh: '晚饭别太晚，也别太撑', en: 'Dinner not too late, not too much', advZh: '七分饱最舒服', advEn: 'Leave a little room' },
    { lv: 3, zh: '期待的事会慢半拍，但不是不来', en: 'What you hope for is late, not missing', advZh: '先把手头的做完', advEn: 'Finish what is in front of you' },
    { lv: 2, zh: '有点小运气，落在不重要的地方', en: 'A little luck, in places that do not matter', advZh: '抽到优惠券也算', advEn: 'A coupon still counts' },
    { lv: 2, zh: '今天适合把旧事收个尾', en: 'A good day to close an old loop', advZh: '那封没回的邮件，回了吧', advEn: 'Answer the mail you ignored' },
    { lv: 2, zh: '会碰到一个熟面孔，别装作没看见', en: 'A familiar face shows up, do not pretend', advZh: '打个招呼就够', advEn: 'A hello is enough' },
    { lv: 2, zh: '出门带把伞，不下雨也能遮太阳', en: 'Take an umbrella, sun counts too', advZh: '天气比预报更任性', advEn: 'Weather is moodier than forecasts' },
    { lv: 2, zh: '今天少说两句，会顺很多', en: 'Two fewer sentences, a smoother day', advZh: '忍到第三句再决定', advEn: 'Wait until the third sentence' },
    { lv: 1, zh: '今天会遇上一位不太好说话的人', en: 'Someone will be hard to talk to today', advZh: '别在气头上回消息', advEn: 'Do not reply while annoyed' },
    { lv: 1, zh: '容易把小事放大，先睡一觉再判断', en: 'Small things look big, sleep before judging', advZh: '明早再看一眼', advEn: 'Look again in the morning' },
    { lv: 1, zh: '文件记得多存一份，今天容易手滑', en: 'Save a spare copy, today invites slips', advZh: '改完就存，别赌运气', advEn: 'Save right after editing' },
    { lv: 1, zh: '今天不适合跟人比进度', en: 'Not a day for comparing progress', advZh: '只看自己昨天', advEn: 'Only compare with yesterday' },
  ];

  const GRADE = {
    zh: { 5: '上上签', 4: '上签', 3: '中签', 2: '小吉', 1: '留意签' },
    en: { 5: 'Great', 4: 'Good', 3: 'Fair', 2: 'Lucky', 1: 'Heads-up' },
  };

  const TEXT = {
    zh: {
      title: '猫猫签筒',
      sub: '摇一摇，看看今天猫给你什么话',
      idle: '点一下猫爪，抽今天这一签',
      idleAdvice: '每天一签，抽了就会收进下面的相册',
      shake: '摇一摇',
      again: '再摇一次',
      saved: '签卡已保存',
      fail: '保存失败，请重试',
      lblAlbum: '运气相册',
      emptyAlbum: '还没有记录',
      lblTotal: '累计求签',
      lblStreak: '连续天数',
      lblBest: '最好签',
      note: '100% 本地离线 · 签库写在代码里 · 不联网、不记录按键',
      cardTitle: '今日签卡',
      viewing: '正在看这天',
      backToday: '回到今天',
      drewToday: '今日已求得',
      sfxOn: '🔊 音效',
      sfxOff: '🔇 静音',
      bubbleTitle: '今天的签：{grade}',
      bubbleNone: '今天还没摇签',
      dockDrawn: '今日已抽',
      dockTodo: '未抽',
      dockBest: '最好{grade}',
    },
    en: {
      title: 'Lucky Paw Draw',
      sub: 'Shake the paw, see what the cat says today',
      idle: 'Tap the paw to draw today\'s slip',
      idleAdvice: 'One slip per day, each draw lands in the album below',
      shake: 'Shake',
      again: 'Shake again',
      saved: 'Slip saved',
      fail: 'Save failed, try again',
      lblAlbum: 'Luck album',
      emptyAlbum: 'No records yet',
      lblTotal: 'Total draws',
      lblStreak: 'Streak',
      lblBest: 'Best slip',
      note: '100% local and offline · the fortune library lives in the code · no network, no keystrokes',
      cardTitle: 'Today\'s Slip',
      viewing: 'Viewing this day',
      backToday: 'Back to today',
      drewToday: 'Already drawn today',
      sfxOn: '🔊 Sound',
      sfxOff: '🔇 Muted',
      bubbleTitle: 'Today: {grade}',
      bubbleNone: 'Not drawn yet',
      dockDrawn: 'drawn',
      dockTodo: 'not yet',
      dockBest: 'best {grade}',
    },
  };

  const state = {
    lang: 'zh',
    today: '',
    viewDate: '',
    history: {},
    shaking: false,
    catSnap: null,
    catMeta: null,
    sfx: true,
    toastTimer: null,
  };

  function d() {
    return TEXT[state.lang] || TEXT.zh;
  }

  function $(id) {
    return document.getElementById(id);
  }

  function pad2(n) {
    return n < 10 ? '0' + n : '' + n;
  }

  function isoOf(dt) {
    return dt.getFullYear() + '-' + pad2(dt.getMonth() + 1) + '-' + pad2(dt.getDate());
  }

  function todayIso() {
    return isoOf(new Date());
  }

  function shiftIso(baseIso, deltaDays) {
    const parts = String(baseIso).split('-');
    const dt = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
    dt.setDate(dt.getDate() + deltaDays);
    return isoOf(dt);
  }

  function shortDate(iso) {
    const parts = String(iso).split('-');
    if (parts.length < 3) return iso;
    return parts[1] + '/' + parts[2];
  }

  function hashStr(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = (h * 16777619) >>> 0;
    }
    return h;
  }

  function gradeText(lv) {
    const g = GRADE[state.lang] || GRADE.zh;
    return g[lv] || g[3];
  }

  function gradeColor(lv) {
    if (lv >= 5) return '#c98a2e';
    if (lv === 4) return '#4f9a74';
    if (lv === 3) return '#6c78d6';
    if (lv === 2) return '#8a7bc6';
    return '#a2698c';
  }

  function currentItem() {
    const date = state.viewDate || state.today;
    const idx = state.history[date];
    if (typeof idx !== 'number' || idx < 0 || idx >= FORTUNES.length) return null;
    return { date: date, item: FORTUNES[idx], idx: idx };
  }

  function showToast(msg) {
    const el = $('toast');
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    if (state.toastTimer) clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(function () {
      el.hidden = true;
    }, 2800);
  }

  // ---- 1.1.0：宿主联动（pet.react / playSfx / bubble / dock）----
  const hostFx = { last: {}, count: 0, windowAt: 0 };

  function react(action, ms) {
    try {
      const api = window.KuroSkill;
      if (!api || !api.pet || typeof api.pet.react !== 'function') return;
      const now = Date.now();
      if (now - hostFx.windowAt > 60000) {
        hostFx.windowAt = now;
        hostFx.count = 0;
      }
      if (hostFx.count >= 4) return;
      if (hostFx.last[action] && now - hostFx.last[action] < 2000) return;
      hostFx.last[action] = now;
      hostFx.count += 1;
      Promise.resolve(api.pet.react(action, { durationMs: ms || 2000 })).catch(function () {});
    } catch (e) {}
  }

  function sfx(name) {
    if (!state.sfx) return;
    try {
      const api = window.KuroSkill;
      if (!api || !api.pet || typeof api.pet.playSfx !== 'function') return;
      Promise.resolve(api.pet.playSfx(name)).catch(function () {});
    } catch (e) {}
  }

  function bubble(payload) {
    try {
      const api = window.KuroSkill;
      if (!api || !api.bubble || typeof api.bubble.show !== 'function') return;
      Promise.resolve(api.bubble.show(payload)).catch(function () {});
    } catch (e) {}
  }

  function dock(payload) {
    try {
      const api = window.KuroSkill;
      if (!api || !api.dock) return;
      if (payload === null) {
        if (typeof api.dock.clear === 'function') api.dock.clear();
        return;
      }
      if (typeof api.dock.set === 'function') api.dock.set(payload);
    } catch (e) {}
  }

  const TIER_FX = {
    5: { action: 'cheer', sound: 'chime', accent: 'violet', ms: 2500 },
    4: { action: 'happy', sound: 'chime', accent: 'amber', ms: 2000 },
    3: { action: 'curious', sound: 'click', accent: 'lime', ms: 1800 },
    2: { action: 'tail_pat', sound: '', accent: 'sky', ms: 1800 },
    1: { action: 'doze', sound: 'notice', accent: 'rose', ms: 2200 },
  };

  function updateDock() {
    const todayLv = state.history[state.today];
    const drawn = typeof todayLv === 'number';
    const best = bestLevel();
    const t = d();
    dock({
      value: drawn ? gradeText(todayLv) : t.dockTodo,
      unit: state.lang === 'zh' ? '签' : '',
      badge: best ? fmtBest(t.dockBest, best) : '',
      accent: drawn ? (TIER_FX[todayLv] || TIER_FX[3]).accent : 'violet',
      tooltip: drawn ? (state.lang === 'zh' ? '今天这一签已收进相册' : 'Today slip saved') : t.idle,
    });
  }

  function fmtBest(tpl, lv) {
    return String(tpl).replace('{grade}', gradeText(lv));
  }

  function renderSfx() {
    const btn = $('btn-sfx');
    if (btn) btn.textContent = state.sfx ? d().sfxOn : d().sfxOff;
  }

  function renderSlip(item, isIdle) {
    const t = d();
    const gradeEl = $('grade');
    const dateEl = $('slip-date');
    const textEl = $('slip-text');
    const advEl = $('slip-advice');
    const slipEl = $('slip');

    if (!item) {
      if (slipEl) slipEl.classList.add('is-idle');
      if (gradeEl) {
        gradeEl.textContent = '—';
        gradeEl.style.background = '#f1ecdf';
        gradeEl.style.color = '#a39172';
        gradeEl.style.borderColor = 'rgba(196,166,110,0.5)';
      }
      if (dateEl) dateEl.textContent = shortDate(state.viewDate || state.today);
      if (textEl) textEl.textContent = isIdle ? t.idle : t.idle;
      if (advEl) advEl.textContent = t.idleAdvice;
      return;
    }

    if (slipEl) slipEl.classList.remove('is-idle');
    const lv = item.item.lv;
    if (gradeEl) {
      gradeEl.textContent = gradeText(lv);
      const c = gradeColor(lv);
      gradeEl.style.color = c;
      gradeEl.style.background = 'rgba(255,255,255,0.72)';
      gradeEl.style.borderColor = c;
    }
    if (dateEl) {
      dateEl.textContent = shortDate(item.date) + (state.viewDate && state.viewDate !== state.today ? ' · ' + t.viewing : '');
    }
    if (textEl) textEl.textContent = state.lang === 'zh' ? item.item.zh : item.item.en;
    if (advEl) advEl.textContent = state.lang === 'zh' ? item.item.advZh : item.item.advEn;
  }

  function renderButton() {
    const btnLabel = $('btn-label');
    const hasToday = typeof state.history[state.today] === 'number';
    if (btnLabel) btnLabel.textContent = hasToday ? d().again : d().shake;
  }

  function renderAlbum() {
    const grid = $('album-grid');
    if (!grid) return;
    grid.innerHTML = '';
    const t = d();
    const dates = [];
    for (let i = 11; i >= 0; i--) dates.push(shiftIso(state.today, -i));
    let filled = 0;
    for (let i = 0; i < dates.length; i++) {
      const date = dates[i];
      const idx = state.history[date];
      const cell = document.createElement('button');
      cell.type = 'button';
      cell.className = 'cell-slip' + (typeof idx === 'number' ? ' has' : '') + (date === state.viewDate ? ' on' : '');
      const lv = typeof idx === 'number' ? FORTUNES[idx].lv : 0;
      if (lv) {
        filled++;
        cell.style.borderColor = gradeColor(lv);
        cell.innerHTML = '<span class="cs-day">' + shortDate(date) + '</span><span class="cs-lv" style="color:' + gradeColor(lv) + '">' + gradeText(lv).slice(0, 1) + '</span>';
      } else {
        cell.innerHTML = '<span class="cs-day">' + shortDate(date) + '</span><span class="cs-lv">·</span>';
      }
      cell.addEventListener('click', (function (dt) {
        return function () {
          if (typeof state.history[dt] !== 'number') return;
          state.viewDate = dt === state.today ? '' : dt;
          render();
        };
      })(date));
      grid.appendChild(cell);
    }
    const emptyEl = $('album-empty');
    if (emptyEl) emptyEl.hidden = filled > 0;
    const lbl = $('lbl-album');
    if (lbl) lbl.textContent = t.lblAlbum;
  }

  function streakDays() {
    let streak = 0;
    let date = typeof state.history[state.today] === 'number' ? state.today : shiftIso(state.today, -1);
    for (let i = 0; i < 400; i++) {
      if (typeof state.history[date] !== 'number') break;
      streak++;
      date = shiftIso(date, -1);
    }
    return streak;
  }

  function bestLevel() {
    let best = 0;
    const keys = Object.keys(state.history);
    for (let i = 0; i < keys.length; i++) {
      const idx = state.history[keys[i]];
      if (typeof idx === 'number' && idx >= 0 && idx < FORTUNES.length) {
        const lv = FORTUNES[idx].lv;
        if (lv > best) best = lv;
      }
    }
    return best;
  }

  function renderStats() {
    const t = d();
    const total = Object.keys(state.history).length;
    const totalEl = $('st-total');
    if (totalEl) totalEl.textContent = '' + total;
    const streakEl = $('st-streak');
    if (streakEl) streakEl.textContent = '' + streakDays();
    const bestEl = $('st-best');
    if (bestEl) {
      const best = bestLevel();
      bestEl.textContent = best > 0 ? gradeText(best).slice(0, 2) : '—';
      if (best > 0) bestEl.style.color = gradeColor(best);
    }
    const lblTotal = $('lbl-total');
    if (lblTotal) lblTotal.textContent = t.lblTotal;
    const lblStreak = $('lbl-streak');
    if (lblStreak) lblStreak.textContent = t.lblStreak;
    const lblBest = $('lbl-best');
    if (lblBest) lblBest.textContent = t.lblBest;

    const noteEl = document.querySelector('.note');
    if (noteEl) noteEl.textContent = t.note;
    const titleEl = $('title');
    if (titleEl) {
      titleEl.textContent = state.catMeta && state.catMeta.catName
        ? (state.lang === 'zh' ? state.catMeta.catName + ' 的签筒' : state.catMeta.catName + '\'s Draw')
        : t.title;
    }
    const subEl = $('sub');
    if (subEl) subEl.textContent = t.sub;
    const pngBtn = $('btn-png');
    if (pngBtn) pngBtn.textContent = state.lang === 'zh' ? '保存签卡' : 'Save slip';
  }

  function render() {
    renderSlip(currentItem(), false);
    renderAlbum();
    renderStats();
    renderButton();
    renderSfx();
  }

  function persist() {
    if (!window.KuroSkill || !window.KuroSkill.storage) return;
    try {
      window.KuroSkill.storage
        .set('lucky', { history: state.history, sfx: state.sfx })
        .then(function () {})
        .catch(function () {});
    } catch (e) {}
  }

  function trimHistory() {
    const keys = Object.keys(state.history).sort();
    while (keys.length > 400) {
      const old = keys.shift();
      delete state.history[old];
    }
  }

  function shake() {
    if (state.shaking) return;
    state.shaking = true;
    react('curious', 1500);
    const slipEl = $('slip');
    if (slipEl) slipEl.classList.add('is-shaking');
    let n = 0;
    const timer = setInterval(function () {
      n++;
      const probe = Math.floor(Math.random() * FORTUNES.length);
      const gradeEl = $('grade');
      const textEl = $('slip-text');
      const advEl = $('slip-advice');
      const item = FORTUNES[probe];
      if (gradeEl) {
        gradeEl.textContent = gradeText(item.lv);
        gradeEl.style.color = gradeColor(item.lv);
        gradeEl.style.background = 'rgba(255,255,255,0.72)';
        gradeEl.style.borderColor = gradeColor(item.lv);
      }
      if (textEl) textEl.textContent = state.lang === 'zh' ? item.zh : item.en;
      if (advEl) advEl.textContent = state.lang === 'zh' ? item.advZh : item.advEn;
      if (n >= 8) {
        clearInterval(timer);
        state.shaking = false;
        if (slipEl) slipEl.classList.remove('is-shaking');
        const idx = Math.floor(Math.random() * FORTUNES.length);
        state.history[state.today] = idx;
        state.viewDate = '';
        trimHistory();
        persist();
        render();
        const drawn = FORTUNES[idx];
        const fx = TIER_FX[drawn.lv] || TIER_FX[3];
        react(fx.action, fx.ms);
        if (fx.sound) sfx(fx.sound);
        bubble({
          title: fmtBest(d().bubbleTitle, drawn.lv),
          sub: state.lang === 'zh' ? drawn.zh : drawn.en,
          icon: '🎋',
          accent: fx.accent,
          ttlMs: 12000,
        });
        updateDock();
      }
    }, 70);
  }

  function loadCatImage() {
    return new Promise(function (resolve) {
      if (!state.catSnap) {
        resolve(null);
        return;
      }
      const img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = function () { resolve(null); };
      img.src = state.catSnap;
    });
  }

  function roundRect(ctx, x, y, w, h, r) {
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

  function wrapLines(ctx, text, maxWidth, maxLines) {
    const out = [];
    let line = '';
    for (let i = 0; i < text.length; i++) {
      const ch = text.charAt(i);
      const probe = line + ch;
      if (ctx.measureText(probe).width > maxWidth && line) {
        out.push(line);
        line = ch;
        if (out.length >= maxLines - 1) break;
      } else {
        line = probe;
      }
    }
    if (line && out.length < maxLines) out.push(line);
    return out;
  }

  async function buildCard() {
    const t = d();
    const cur = currentItem();
    const W = 720;
    const H = 900;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#fffdf8');
    bg.addColorStop(0.55, '#fbf4e6');
    bg.addColorStop(1, '#f4ead8');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    roundRect(ctx, 40, 40, W - 80, H - 80, 34);
    ctx.fill();
    ctx.strokeStyle = 'rgba(196,166,110,0.28)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#b08846';
    ctx.font = '600 20px sans-serif';
    ctx.fillText('KCS-LUCKY-PAW', 76, 96);

    ctx.fillStyle = '#3a3226';
    ctx.font = '700 40px sans-serif';
    ctx.fillText(t.cardTitle, 76, 152);

    const who = state.catMeta && state.catMeta.catName
      ? state.catMeta.catName + ' · ' + (cur ? cur.date : state.today)
      : (cur ? cur.date : state.today);
    ctx.fillStyle = '#8d7f66';
    ctx.font = '400 19px sans-serif';
    ctx.fillText(who, 76, 188);

    const img = await loadCatImage();
    const catBox = 200;
    if (img) {
      ctx.save();
      roundRect(ctx, W - 76 - catBox, 96, catBox, catBox, 22);
      ctx.clip();
      const scale = Math.min(catBox / img.width, catBox / img.height) * 0.92;
      const w = img.width * scale;
      const h = img.height * scale;
      ctx.drawImage(img, W - 76 - catBox + (catBox - w) / 2, 96 + (catBox - h) / 2, w, h);
      ctx.restore();
      ctx.strokeStyle = 'rgba(196,166,110,0.25)';
      roundRect(ctx, W - 76 - catBox, 96, catBox, catBox, 22);
      ctx.stroke();
    }

    if (!cur) {
      ctx.fillStyle = '#a39172';
      ctx.font = '400 26px sans-serif';
      ctx.fillText(state.lang === 'zh' ? '今天还没有抽签' : 'No slip drawn today', 76, 320);
    } else {
      const lv = cur.item.lv;
      const c = gradeColor(lv);
      ctx.fillStyle = c;
      ctx.font = '700 34px sans-serif';
      ctx.fillText(gradeText(lv), 76, 300);

      ctx.strokeStyle = 'rgba(196,166,110,0.3)';
      ctx.beginPath();
      ctx.moveTo(76, 326);
      ctx.lineTo(W - 76, 326);
      ctx.stroke();

      ctx.fillStyle = '#3a3226';
      ctx.font = '700 40px sans-serif';
      const lines = wrapLines(ctx, state.lang === 'zh' ? cur.item.zh : cur.item.en, W - 152, 3);
      for (let i = 0; i < lines.length; i++) {
        ctx.fillText(lines[i], 76, 392 + i * 54);
      }

      ctx.fillStyle = '#7d6f57';
      ctx.font = '400 24px sans-serif';
      const advLines = wrapLines(ctx, state.lang === 'zh' ? cur.item.advZh : cur.item.advEn, W - 152, 2);
      for (let i = 0; i < advLines.length; i++) {
        ctx.fillText(advLines[i], 76, 392 + lines.length * 54 + 24 + i * 34);
      }
    }

    ctx.fillStyle = 'rgba(196,166,110,0.34)';
    roundRect(ctx, 76, 700, W - 152, 2, 1);
    ctx.fill();

    ctx.fillStyle = '#8d7f66';
    ctx.font = '400 18px sans-serif';
    ctx.fillText(t.lblTotal + ' ' + Object.keys(state.history).length + ' · ' + t.lblStreak + ' ' + streakDays(), 76, 748);
    ctx.fillText(t.note, 76, 786);
    ctx.fillText('KuroCat Skills · MIT', 76, 820);

    return canvas.toDataURL('image/png');
  }

  async function onSave() {
    const t = d();
    try {
      const dataUrl = await buildCard();
      const name = 'kurocat-lucky-' + (state.viewDate || state.today) + '.png';
      if (window.KuroSkill && window.KuroSkill.image && typeof window.KuroSkill.image.savePng === 'function') {
        await window.KuroSkill.image.savePng(dataUrl, name);
      }
      showToast(t.saved);
    } catch (e) {
      showToast(t.fail);
    }
  }

  function bind() {
    const btn = $('btn-shake');
    if (btn) btn.addEventListener('click', shake);
    const png = $('btn-png');
    if (png) png.addEventListener('click', onSave);
    const sfxBtn = $('btn-sfx');
    if (sfxBtn)
      sfxBtn.addEventListener('click', function () {
        state.sfx = !state.sfx;
        renderSfx();
        persist();
        if (state.sfx) sfx('click');
      });
  }

  async function syncSnapshot() {
    const api = window.KuroSkill;
    if (!api || !api.pet || typeof api.pet.captureSnapshot !== 'function') return;
    try {
      const snap = await api.pet.captureSnapshot();
      if (snap && snap.dataUrl) {
        state.catSnap = snap.dataUrl;
        const img = $('cat-snap');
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
    state.lang = 'zh';
    state.today = todayIso();
    state.history = {};
    state.viewDate = '';
    bind();
    render();

    const api = window.KuroSkill;
    if (!api) {
      state.history[state.today] = 2;
      state.history[shiftIso(state.today, -1)] = 5;
      state.history[shiftIso(state.today, -2)] = 3;
      render();
      return;
    }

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
        const saved = await api.storage.get('lucky');
        if (saved && saved.history && typeof saved.history === 'object') {
          const clean = {};
          const keys = Object.keys(saved.history);
          for (let i = 0; i < keys.length; i++) {
            const idx = saved.history[keys[i]];
            if (/^\d{4}-\d{2}-\d{2}$/.test(keys[i]) && typeof idx === 'number' && idx >= 0 && idx < FORTUNES.length) {
              clean[keys[i]] = idx;
            }
          }
          state.history = clean;
        }
        if (typeof saved.sfx === 'boolean') state.sfx = saved.sfx;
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

    try {
      if (api.on) {
        api.on('pet-changed', function () {
          syncSnapshot();
        });
      }
    } catch (e) {}

    await syncSnapshot();
    render();
    updateDock();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
