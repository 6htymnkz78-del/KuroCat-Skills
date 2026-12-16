/*
 * KuroCat · 猫咪便签 (KCS-CAT-NOTES)
 * 纯本地离线技能：三色便签 + 到点应激式猫叫 / 头顶气泡 / Skill Dock + PNG 分享图导出
 * 本文件不包含任何网络请求、代码动态执行或浏览器持久化调用，全部数据经宿主隔离存储读写。
 */
(function () {
  'use strict';

  var STORAGE_KEY = 'cat-sticky-notes';
  var STORAGE_LIMIT = 64 * 1024;
  var TICK_MS = 15000;
  var DAY_MS = 24 * 60 * 60 * 1000;
  var COLORS = ['yellow', 'pink', 'blue'];

  var PAPER = {
    yellow: { bg: '#fff1b6', deep: '#ecd77e' },
    pink: { bg: '#ffd8e3', deep: '#f0aebf' },
    blue: { bg: '#d3e5ff', deep: '#a6c6f2' }
  };

  var state = {
    notes: [],
    cat: { name: '', breed: '', locale: '' },
    snapshot: '',
    editingId: null,
    editorColor: 'yellow',
    hasHost: false,
    demo: false,
    timer: null,
    toastTimer: null
  };

  /* ---------------- 通用工具 ---------------- */

  function $(id) {
    return document.getElementById(id);
  }

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  function pad(n) {
    return n < 10 ? '0' + n : '' + n;
  }

  function uid() {
    return 'n' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  function byteLength(str) {
    if (typeof TextEncoder !== 'undefined') {
      return new TextEncoder().encode(str).length;
    }
    return unescape(encodeURIComponent(str)).length;
  }

  function toast(msg) {
    var bar = $('toast');
    bar.textContent = msg;
    bar.classList.remove('hidden');
    if (state.toastTimer) window.clearTimeout(state.toastTimer);
    state.toastTimer = window.setTimeout(function () {
      bar.classList.add('hidden');
    }, 2600);
  }

  function iconBtn(symbol, label, onClick, extra) {
    var b = el('button', 'note-act-btn' + (extra ? ' ' + extra : ''), symbol);
    b.type = 'button';
    b.title = label;
    b.setAttribute('aria-label', label);
    b.addEventListener('click', onClick);
    return b;
  }

  function findNote(id) {
    for (var i = 0; i < state.notes.length; i++) {
      if (state.notes[i].id === id) return state.notes[i];
    }
    return null;
  }

  /* ---------------- 时间格式化 ---------------- */

  function toLocalInputValue(ts) {
    var d = new Date(ts);
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) +
      'T' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }

  function fmtRemind(note) {
    if (!note.remindAt) return '';
    var d = new Date(note.remindAt);
    var hm = pad(d.getHours()) + ':' + pad(d.getMinutes());
    if (note.daily) return '每天 ' + hm;
    var now = new Date();
    var weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
    var datePart = pad(d.getMonth() + 1) + '月' + pad(d.getDate()) + '日';
    if (d.getFullYear() !== now.getFullYear()) {
      datePart = d.getFullYear() + '年' + datePart;
    }
    return datePart + ' ' + weekdays[d.getDay()] + ' ' + hm;
  }

  function stampNow() {
    var d = new Date();
    return '' + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) +
      '-' + pad(d.getHours()) + pad(d.getMinutes());
  }

  function todayAt(h, m) {
    var d = new Date();
    d.setHours(h, m, 0, 0);
    return d.getTime();
  }

  /* ---------------- 持久化（宿主隔离存储） ---------------- */

  function persist() {
    var payload = { notes: state.notes };
    var json = JSON.stringify(payload);
    if (byteLength(json) > STORAGE_LIMIT) {
      toast('隔离存储已达 64 KB 上限，请先清理部分便签');
      return false;
    }
    var api = window.KuroSkill;
    if (api && api.storage && typeof api.storage.set === 'function') {
      api.storage.set(STORAGE_KEY, payload).catch(function (e) {
        toast('便签保存失败：' + (e && e.message ? e.message : '存储受限'));
      });
    }
    return true;
  }

  function loadStored() {
    var api = window.KuroSkill;
    if (!api || !api.storage) return Promise.resolve(null);
    return api.storage.get(STORAGE_KEY).catch(function () {
      return null;
    });
  }

  function normalize(raw) {
    var notes = [];
    if (raw && Array.isArray(raw.notes)) {
      raw.notes.forEach(function (n) {
        if (!n || typeof n !== 'object') return;
        notes.push({
          id: typeof n.id === 'string' ? n.id : uid(),
          title: typeof n.title === 'string' ? n.title : '',
          body: typeof n.body === 'string' ? n.body : '',
          color: COLORS.indexOf(n.color) >= 0 ? n.color : 'yellow',
          remindAt: typeof n.remindAt === 'number' && n.remindAt > 0 ? n.remindAt : null,
          daily: !!n.daily,
          done: !!n.done,
          createdAt: typeof n.createdAt === 'number' ? n.createdAt : Date.now(),
          lastFiredAt: typeof n.lastFiredAt === 'number' ? n.lastFiredAt : 0
        });
      });
    }
    state.notes = notes;
  }

  /* ---------------- 便签渲染 ---------------- */

  function render() {
    var list = $('notes-list');
    list.innerHTML = '';
    var pending = 0;
    state.notes.forEach(function (note) {
      if (!note.done) pending += 1;
      list.appendChild(buildNoteCard(note));
    });
    $('list-summary').textContent = '共 ' + state.notes.length + ' 张 · 待办 ' + pending + ' 张';
    $('empty-state').classList.toggle('hidden', state.notes.length !== 0);
    var hasDone = state.notes.some(function (n) {
      return n.done;
    });
    $('btn-clear-done').classList.toggle('hidden', !hasDone);
    syncDock();
  }

  function buildNoteCard(note) {
    var card = el('div', 'note-card paper-' + note.color + (note.done ? ' is-done' : ''));
    card.dataset.id = note.id;

    var actions = el('div', 'note-actions');
    actions.appendChild(iconBtn(note.done ? '↺' : '✓', note.done ? '取消完成' : '标记完成', function () {
      toggleDone(note.id);
    }));
    actions.appendChild(iconBtn('✎', '编辑便签', function () {
      openEditor(note.id);
    }));
    actions.appendChild(iconBtn('🖼', '导出 PNG 分享图', function () {
      exportNote(note.id);
    }));
    actions.appendChild(iconBtn('×', '删除便签', function () {
      removeNote(note.id);
    }, 'danger'));
    card.appendChild(actions);

    card.appendChild(el('h3', 'note-title', note.title || '（无标题便签）'));
    if (note.body) card.appendChild(el('p', 'note-body', note.body));

    if (note.remindAt) {
      var meta = el('div', 'note-meta');
      meta.appendChild(el('span', '', '⏰'));
      meta.appendChild(el('span', '', fmtRemind(note)));
      if (!note.done && note.remindAt <= Date.now()) {
        meta.appendChild(el('span', 'meta-urgent', '· 等待触发'));
      }
      card.appendChild(meta);
    }
    return card;
  }

  /* ---------------- 便签增删改 ---------------- */

  function removeNote(id) {
    state.notes = state.notes.filter(function (n) {
      return n.id !== id;
    });
    persist();
    render();
    toast('便签已移除');
  }

  function toggleDone(id) {
    var note = findNote(id);
    if (!note) return;
    note.done = !note.done;
    persist();
    render();
  }

  function clearDone() {
    state.notes = state.notes.filter(function (n) {
      return !n.done;
    });
    persist();
    render();
    toast('已清除完成的便签');
  }

  /* ---------------- 编辑器 ---------------- */

  function markColorDots(color) {
    state.editorColor = color;
    document.querySelectorAll('.color-dot').forEach(function (d) {
      d.classList.toggle('active', d.dataset.color === color);
    });
  }

  function openEditor(id) {
    var note = id ? findNote(id) : null;
    state.editingId = id || null;
    state.editorColor = note ? note.color : 'yellow';
    $('ed-title').value = note ? note.title : '';
    $('ed-body').value = note ? note.body : '';
    $('ed-time').value = note && note.remindAt ? toLocalInputValue(note.remindAt) : '';
    $('ed-daily').checked = note ? note.daily : false;
    markColorDots(state.editorColor);
    $('editor').classList.remove('hidden');
    $('editor').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    $('ed-title').focus();
  }

  function closeEditor() {
    state.editingId = null;
    $('editor').classList.add('hidden');
  }

  function saveEditor() {
    var editing = !!state.editingId;
    var title = $('ed-title').value.trim();
    var body = $('ed-body').value.trim();
    var timeVal = $('ed-time').value;
    var daily = $('ed-daily').checked;
    var remindAt = null;
    if (timeVal) {
      var t = new Date(timeVal).getTime();
      if (!isNaN(t)) remindAt = t;
    }
    if (!title && !body) {
      toast('便签总得写点什么吧');
      return;
    }
    if (!remindAt && daily) {
      toast('请先选择提醒时间，再设置每天重复');
      return;
    }

    if (editing) {
      var note = findNote(state.editingId);
      if (note) {
        note.title = title;
        note.body = body;
        note.color = state.editorColor;
        note.remindAt = remindAt;
        note.daily = daily;
        note.lastFiredAt = 0;
      }
    } else {
      state.notes.unshift({
        id: uid(),
        title: title,
        body: body,
        color: state.editorColor,
        remindAt: remindAt,
        daily: daily,
        done: false,
        createdAt: Date.now(),
        lastFiredAt: 0
      });
    }
    persist();
    closeEditor();
    render();
    toast(editing ? '便签已更新' : '便签已贴好');
  }

  /* ---------------- 猫咪元信息与抓拍 ---------------- */

  function renderCatMeta() {
    $('cat-name').textContent = state.cat.name || '未命名的小猫';
    var breedMap = {
      black: '黑猫',
      orange: '橘猫',
      white: '白猫',
      gray: '灰猫',
      tabby: '虎斑猫'
    };
    var breed = state.cat.breed;
    $('cat-breed').textContent = breed
      ? breedMap[breed.toLowerCase()] || breed
      : '';
  }

  function applyMeta(meta) {
    if (!meta) return;
    var name = meta.name || meta.catName || '';
    state.cat.name = name ? String(name) : '';
    state.cat.breed = meta.breed ? String(meta.breed) : '';
    if (meta.locale) state.cat.locale = String(meta.locale);
    renderCatMeta();
  }

  function refreshSnapshot() {
    var api = window.KuroSkill;
    var btn = $('btn-refresh');
    if (btn) {
      btn.classList.remove('spin');
      void btn.offsetWidth;
      btn.classList.add('spin');
    }
    if (!api || !api.pet || typeof api.pet.captureSnapshot !== 'function') {
      return Promise.resolve();
    }
    return api.pet.captureSnapshot({ pose: 'current', width: 320, height: 320 })
      .then(function (res) {
        if (res && res.dataUrl) {
          state.snapshot = res.dataUrl;
          var img = $('cat-img');
          img.src = res.dataUrl;
          img.classList.remove('hidden');
          $('cat-fallback').classList.add('hidden');
        }
      })
      .catch(function () {});
  }

  /* ---------------- 提醒引擎（应激模式） ---------------- */

  function tickReminders() {
    var now = Date.now();
    var firedAny = false;
    state.notes.forEach(function (note) {
      if (note.done || !note.remindAt) return;
      if (note.lastFiredAt >= note.remindAt) return;
      if (now < note.remindAt) return;
      fireStress(note);
      note.lastFiredAt = note.remindAt;
      if (note.daily) {
        var next = note.remindAt;
        while (next <= now) {
          next += DAY_MS;
        }
        note.remindAt = next;
      } else {
        note.remindAt = null;
      }
      firedAny = true;
    });
    if (firedAny) {
      persist();
      render();
    }
  }

  function fireStress(note) {
    var api = window.KuroSkill;
    var title = note.title || '猫咪便签提醒';
    var sub = note.body || '';
    if (sub.length > 84) sub = sub.slice(0, 83) + '…';

    if (api && api.bubble && typeof api.bubble.show === 'function') {
      try {
        api.bubble.show({
          title: title,
          sub: sub || undefined,
          actionLabel: '查看便签',
          accent: 'rose',
          ttlMs: 15000
        });
      } catch (e) {}
    }

    var line = title + (note.body ? '：' + note.body : '');
    if (api && api.pet && typeof api.pet.remind === 'function') {
      try {
        api.pet.remind(line);
        /* 应激模式：十秒后再催一声，形成连续催促 */
        window.setTimeout(function () {
          try {
            api.pet.remind(line);
          } catch (e) {}
        }, 10000);
      } catch (e) {}
    }

    pulseCard(note.id);
    toast('🐱 应激提醒：' + title);
  }

  function pulseCard(noteId) {
    var card = document.querySelector('.note-card[data-id="' + noteId + '"]');
    if (!card) return;
    card.classList.remove('urgent-pulse');
    void card.offsetWidth;
    card.classList.add('urgent-pulse');
  }

  /* ---------------- Skill Dock 同步 ---------------- */

  function syncDock() {
    var api = window.KuroSkill;
    if (!api || !api.dock) return;
    var pending = state.notes.filter(function (n) {
      return !n.done;
    });
    if (!pending.length) {
      try {
        api.dock.clear();
      } catch (e) {}
      return;
    }
    var upcoming = pending
      .filter(function (n) {
        return !!n.remindAt;
      })
      .sort(function (a, b) {
        return a.remindAt - b.remindAt;
      });
    var badge = '!';
    var tooltip = pending.length + ' 张待办便签';
    if (upcoming.length) {
      var d = new Date(upcoming[0].remindAt);
      badge = pad(d.getHours()) + ':' + pad(d.getMinutes());
      tooltip = '下一张：' + (upcoming[0].title || '无标题') + ' · ' + fmtRemind(upcoming[0]);
    }
    try {
      api.dock.set({
        value: String(pending.length),
        unit: '张',
        badge: badge,
        tooltip: tooltip,
        accent: 'amber'
      });
    } catch (e) {}
  }

  /* ---------------- PNG 分享图（纯 Canvas 绘制） ---------------- */

  function loadImage(src) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      img.onload = function () {
        resolve(img);
      };
      img.onerror = reject;
      img.src = src;
    });
  }

  function roundedRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function wrapText(ctx, text, maxWidth) {
    var lines = [];
    String(text)
      .split('\n')
      .forEach(function (p) {
        var line = '';
        for (var i = 0; i < p.length; i++) {
          var ch = p.charAt(i);
          if (line && ctx.measureText(line + ch).width > maxWidth) {
            lines.push(line);
            line = ch;
          } else {
            line += ch;
          }
        }
        lines.push(line);
      });
    return lines;
  }

  function drawPaw(ctx, x, y, s, color) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y + 6 * s, 14 * s, 11 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    var toes = [[-16, -8], [0, -14], [16, -8]];
    toes.forEach(function (t) {
      ctx.beginPath();
      ctx.ellipse(x + t[0] * s, y + t[1] * s, 5.5 * s, 6.5 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }

  function drawFallbackCat(ctx, cx, cy) {
    ctx.save();
    ctx.fillStyle = '#2c2926';
    ctx.beginPath();
    ctx.moveTo(cx - 46, cy - 30);
    ctx.lineTo(cx - 30, cy - 78);
    ctx.lineTo(cx - 12, cy - 40);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx + 46, cy - 30);
    ctx.lineTo(cx + 30, cy - 78);
    ctx.lineTo(cx + 12, cy - 40);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(cx, cy, 78, 64, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f3c455';
    ctx.beginPath();
    ctx.arc(cx - 28, cy - 6, 9, 0, Math.PI * 2);
    ctx.arc(cx + 28, cy - 6, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function buildPoster(note) {
    var W = 1080;
    var H = 1440;
    var canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    var ctx = canvas.getContext('2d');

    var bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#f8f2e3');
    bg.addColorStop(1, '#efe5d0');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    var paper = PAPER[note.color] || PAPER.yellow;
    ctx.save();
    ctx.shadowColor = 'rgba(80, 64, 35, 0.22)';
    ctx.shadowBlur = 34;
    ctx.shadowOffsetY = 14;
    roundedRect(ctx, 80, 150, 920, 1110, 26);
    ctx.fillStyle = paper.bg;
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    roundedRect(ctx, 80, 150, 920, 96, 26);
    ctx.fill();

    ctx.fillStyle = '#6b6253';
    ctx.font = '700 30px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText('🐾 猫咪便签', 120, 198);
    ctx.textAlign = 'right';
    var now = new Date();
    ctx.fillText(pad(now.getMonth() + 1) + '-' + pad(now.getDate()), 960, 198);

    var y = 330;
    ctx.fillStyle = '#332e26';
    ctx.textAlign = 'left';
    ctx.font = '800 46px "PingFang SC", "Microsoft YaHei", sans-serif';
    wrapText(ctx, note.title || '（无标题便签）', 840).forEach(function (line) {
      ctx.fillText(line, 120, y);
      y += 62;
    });

    if (note.body) {
      y += 18;
      ctx.fillStyle = '#554d40';
      ctx.font = '400 32px "PingFang SC", "Microsoft YaHei", sans-serif';
      wrapText(ctx, note.body, 840)
        .slice(0, 7)
        .forEach(function (line) {
          ctx.fillText(line, 120, y);
          y += 48;
        });
    }

    /* 版面随内容长度自适应：猫的位置在 860–1010 之间浮动，留白处补浅爪印 */
    var catY = Math.max(860, Math.min(1010, y + 150));
    var remindY = catY + 165;
    if (catY - y > 220) {
      var midY = (y + catY) / 2;
      ctx.save();
      ctx.globalAlpha = 0.16;
      drawPaw(ctx, W / 2 - 150, midY, 1.1, '#6b6253');
      drawPaw(ctx, W / 2, midY - 30, 0.9, '#6b6253');
      drawPaw(ctx, W / 2 + 150, midY + 10, 1.0, '#6b6253');
      ctx.restore();
    }

    if (state.snapshot) {
      return loadImage(state.snapshot)
        .then(function (img) {
          var size = 320;
          var ratio = img.width && img.height ? img.width / img.height : 1;
          var dw = ratio >= 1 ? size : size * ratio;
          var dh = ratio >= 1 ? size / ratio : size;
          ctx.drawImage(img, W / 2 - dw / 2, catY - dh / 2, dw, dh);
          finishPoster(ctx, note, W, remindY);
          return canvas.toDataURL('image/png');
        })
        .catch(function () {
          drawFallbackCat(ctx, W / 2, catY);
          finishPoster(ctx, note, W, remindY);
          return canvas.toDataURL('image/png');
        });
    }

    drawFallbackCat(ctx, W / 2, catY);
    finishPoster(ctx, note, W, remindY);
    return Promise.resolve(canvas.toDataURL('image/png'));
  }

  function finishPoster(ctx, note, W, remindY) {
    if (note.remindAt) {
      ctx.fillStyle = '#e05577';
      ctx.textAlign = 'left';
      ctx.font = '700 28px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText('⏰ ' + fmtRemind(note), 120, remindY);
    }
    ctx.fillStyle = '#9a8f7c';
    ctx.textAlign = 'center';
    ctx.font = '400 24px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText('KuroCat · KCS-CAT-NOTES · 100% 本地离线', W / 2, 1330);
  }

  function exportNote(id) {
    var note = findNote(id);
    if (!note) return Promise.resolve();
    toast('正在绘制分享图…');
    return buildPoster(note)
      .then(function (dataUrl) {
        var api = window.KuroSkill;
        var fname = 'cat-note-' + stampNow() + '.png';
        if (api && api.image) {
          if (typeof api.image.copyPng === 'function') {
            return api.image.copyPng(dataUrl)
              .then(function () {
                toast('分享图已复制，可直接粘贴分享');
              })
              .catch(function () {
                return saveViaFallback(api, dataUrl, fname);
              });
          }
          return saveViaFallback(api, dataUrl, fname);
        }
        return downloadLocally(dataUrl, fname);
      })
      .catch(function () {
        toast('分享图生成失败，请重试');
      });
  }

  function saveViaFallback(api, dataUrl, fname) {
    if (api.image && typeof api.image.savePng === 'function') {
      return api.image.savePng(dataUrl, fname)
        .then(function () {
          toast('PNG 已保存到本地');
        })
        .catch(function () {
          return downloadLocally(dataUrl, fname);
        });
    }
    return downloadLocally(dataUrl, fname);
  }

  function downloadLocally(dataUrl, fname) {
    var a = document.createElement('a');
    a.href = dataUrl;
    a.download = fname;
    document.body.appendChild(a);
    a.click();
    a.remove();
    toast('PNG 已触发下载');
  }

  /* ---------------- 演示数据（无宿主环境） ---------------- */

  function seedDemo() {
    state.notes = [
      {
        id: uid(),
        title: '下班顺路买猫粮',
        body: '鸡肉味的快吃完了，记得囤两袋。',
        color: 'yellow',
        remindAt: Date.now() + 35 * 60 * 1000,
        daily: false,
        done: false,
        createdAt: Date.now(),
        lastFiredAt: 0
      },
      {
        id: uid(),
        title: '晚上十点喂罐头',
        body: '别让它一直盯着你叫。',
        color: 'pink',
        remindAt: todayAt(22, 0),
        daily: true,
        done: false,
        createdAt: Date.now(),
        lastFiredAt: 0
      },
      {
        id: uid(),
        title: '整理 KuroCat 投稿材料',
        body: '截图、权限说明与 PR 描述。',
        color: 'blue',
        remindAt: null,
        daily: false,
        done: true,
        createdAt: Date.now(),
        lastFiredAt: 0
      }
    ];
  }

  /* ---------------- 事件绑定与启动 ---------------- */

  function bindEvents() {
    $('btn-new').addEventListener('click', function () {
      openEditor(null);
    });
    $('btn-refresh').addEventListener('click', function () {
      refreshSnapshot();
    });
    $('ed-cancel').addEventListener('click', closeEditor);
    $('ed-save').addEventListener('click', saveEditor);
    $('btn-clear-done').addEventListener('click', clearDone);
    document.querySelectorAll('.color-dot').forEach(function (d) {
      d.addEventListener('click', function () {
        markColorDots(d.dataset.color);
      });
    });
    $('ed-time').addEventListener('change', function () {
      if (!$('ed-time').value) $('ed-daily').checked = false;
    });
  }

  function init() {
    bindEvents();
    var api = window.KuroSkill;
    state.hasHost = !!api;

    if (!api) {
      state.demo = true;
      seedDemo();
      render();
      toast('当前为浏览器预览模式，数据不会保存');
      return;
    }

    var metaTask = Promise.resolve();
    if (typeof api.ready === 'function') {
      metaTask = api.ready()
        .then(function (info) {
          if (!info) return;
          if (info.locale) state.cat.locale = String(info.locale);
          if (info.petMeta) applyMeta(info.petMeta);
        })
        .catch(function () {});
    }

    metaTask
      .then(loadStored)
      .then(function (raw) {
        normalize(raw);
        if (api.pet && typeof api.pet.getMeta === 'function') {
          return api.pet.getMeta().then(applyMeta).catch(function () {});
        }
      })
      .then(function () {
        renderCatMeta();
        render();
        return refreshSnapshot();
      })
      .then(function () {
        if (api.on) {
          try {
            api.on('pet-changed', function () {
              refreshSnapshot();
              if (api.pet && typeof api.pet.getMeta === 'function') {
                api.pet.getMeta().then(applyMeta).catch(function () {});
              }
            });
          } catch (e) {}
        }

        tickReminders();
        state.timer = window.setInterval(tickReminders, TICK_MS);
        document.addEventListener('visibilitychange', function () {
          if (!document.hidden) tickReminders();
        });
      });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
