(function () {
  'use strict';

  var STORE_KEY = 'salarySettings';
  var DEFAULTS = { monthly: 12000, hours: 8, days: 21.75 };

  var state = {
    settings: { monthly: 12000, hours: 8, days: 21.75 },
    startTs: 0,
    catUrl: '',
    petName: '',
    toastTimer: null
  };

  function $(id) { return document.getElementById(id); }

  function money(v) {
    var n = Number(v);
    if (!isFinite(n)) n = 0;
    return '\u00a5' + n.toFixed(2);
  }

  function pad(n) { return n < 10 ? '0' + n : '' + n; }

  function perSecond(s) {
    var hours = Math.max(0.25, Number(s.hours) || 8);
    var days = Math.max(1, Number(s.days) || 21.75);
    return (Number(s.monthly) || 12000) / (hours * days * 3600);
  }

  function elapsedMs() { return Math.max(0, Date.now() - state.startTs); }

  function earnedNow() { return perSecond(state.settings) * (elapsedMs() / 1000); }

  function showToast(msg) {
    var el = $('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.remove('hidden');
    if (state.toastTimer) clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(function () { el.classList.add('hidden'); }, 2800);
  }

  function renderTick() {
    var s = state.settings;
    var rate = perSecond(s);
    var ms = elapsedMs();
    var sec = Math.floor(ms / 1000);
    var hours = Math.max(0.25, Number(s.hours) || 8);
    var pct = Math.min(100, (sec / (hours * 3600)) * 100);

    $('amount').textContent = money(rate * (ms / 1000));
    $('rate').textContent = money(rate) + ' / 秒';
    $('elapsed').textContent = pad(Math.floor(sec / 3600)) + ':' + pad(Math.floor(sec / 60) % 60) + ':' + pad(sec % 60);
    $('progress-fill').style.width = pct.toFixed(2) + '%';
    $('progress-caption').textContent = '今日工时进度 ' + pct.toFixed(0) + '%';
    $('progress-right').textContent = (ms / 3600000).toFixed(1) + ' / ' + hours.toFixed(1) + ' h';
  }

  function renderStats() {
    var s = state.settings;
    var rate = perSecond(s);
    var hours = Math.max(0.25, Number(s.hours) || 8);
    var days = Math.max(1, Number(s.days) || 21.75);
    $('stat-hourly').textContent = money(rate * 3600);
    $('stat-daily').textContent = money(rate * hours * 3600);
    $('stat-persec').textContent = money(rate);
  }

  function renderCat() {
    var img = $('cat-img');
    var ph = $('cat-placeholder');
    if (state.catUrl) {
      img.src = state.catUrl;
      img.classList.remove('hidden');
      ph.classList.add('hidden');
    } else {
      img.classList.add('hidden');
      ph.classList.remove('hidden');
    }
    $('cat-title').textContent = state.petName ? (state.petName + ' · 陪你数钱') : '你的猫咪 · 陪你数钱';
  }

  function syncInputs() {
    $('inp-monthly').value = String(state.settings.monthly);
    $('inp-hours').value = String(state.settings.hours);
    $('inp-days').value = String(state.settings.days);
  }

  function loadSettings() {
    if (!window.KuroSkill || !window.KuroSkill.storage) return Promise.resolve(null);
    return window.KuroSkill.storage.get(STORE_KEY).catch(function () { return null; });
  }

  function saveSettings() {
    if (!window.KuroSkill || !window.KuroSkill.storage) return;
    window.KuroSkill.storage.set(STORE_KEY, state.settings).catch(function () {});
  }

  function refreshCat() {
    if (!window.KuroSkill || !window.KuroSkill.pet || !window.KuroSkill.pet.captureSnapshot) {
      renderCat();
      return;
    }
    window.KuroSkill.pet.captureSnapshot({ pose: 'current', width: 720, height: 480 })
      .then(function (res) {
        if (res && res.dataUrl) state.catUrl = res.dataUrl;
        renderCat();
      })
      .catch(function () { renderCat(); });
  }

  function buildCard() {
    return new Promise(function (resolve) {
      var c = document.createElement('canvas');
      c.width = 1080;
      c.height = 1440;
      var x = c.getContext('2d');

      var bg = x.createLinearGradient(0, 0, 1080, 1440);
      bg.addColorStop(0, '#101a2e');
      bg.addColorStop(1, '#080d18');
      x.fillStyle = bg;
      x.fillRect(0, 0, 1080, 1440);

      x.strokeStyle = 'rgba(120,160,230,0.05)';
      x.lineWidth = 1;
      for (var gx = 0; gx < 1080; gx += 40) {
        x.beginPath();
        x.moveTo(gx, 0);
        x.lineTo(gx, 1440);
        x.stroke();
      }
      for (var gy = 0; gy < 1440; gy += 40) {
        x.beginPath();
        x.moveTo(0, gy);
        x.lineTo(1080, gy);
        x.stroke();
      }

      x.textAlign = 'center';
      x.fillStyle = '#8fa4cc';
      x.font = '500 28px sans-serif';
      x.fillText('工 资 到 账 计 时 器  ·  KCS-SALARY-TICKER', 540, 96);

      var gold = x.createLinearGradient(160, 0, 920, 0);
      gold.addColorStop(0, '#fff3cf');
      gold.addColorStop(0.5, '#ffd76a');
      gold.addColorStop(1, '#f5a623');
      x.fillStyle = gold;
      x.font = 'bold 104px sans-serif';
      x.fillText(money(earnedNow()), 540, 250);

      x.fillStyle = '#78e0b0';
      x.font = '500 32px sans-serif';
      x.fillText(money(perSecond(state.settings)) + ' / 秒  ·  已运行 ' + $('elapsed').textContent, 540, 308);

      var s = state.settings;
      var rate = perSecond(s);
      var hours = Math.max(0.25, Number(s.hours) || 8);

      function paint(catImg) {
        if (catImg) {
          var ratio = Math.min(820 / catImg.width, 620 / catImg.height);
          var w = catImg.width * ratio;
          var h = catImg.height * ratio;
          x.drawImage(catImg, (1080 - w) / 2, 370 + (620 - h) / 2, w, h);
        } else {
          x.fillStyle = '#2c3a5c';
          x.font = '150px sans-serif';
          x.fillText('CAT', 540, 790);
        }

        x.fillStyle = '#eaf1ff';
        x.font = '600 38px sans-serif';
        x.fillText('时薪 ' + money(rate * 3600) + '  ·  日薪 ' + money(rate * hours * 3600), 540, 1090);
        x.fillStyle = '#a8b8d8';
        x.font = '400 28px sans-serif';
        x.fillText('月薪 ' + money(s.monthly) + '  ·  每秒 ' + money(rate), 540, 1150);

        x.fillStyle = '#6f82a8';
        x.font = '400 24px sans-serif';
        x.fillText('纯本地推算  ·  不联网  ·  不读取按键内容', 540, 1370);
        resolve(c.toDataURL('image/png'));
      }

      if (state.catUrl) {
        var im = new Image();
        im.onload = function () { paint(im); };
        im.onerror = function () { paint(null); };
        im.src = state.catUrl;
      } else {
        paint(null);
      }
    });
  }

  function exportPng(mode) {
    buildCard().then(function (dataUrl) {
      var api = window.KuroSkill && window.KuroSkill.image;
      if (!api) throw new Error('host image bridge unavailable');
      if (mode === 'copy' && api.copyPng) return api.copyPng(dataUrl);
      if (mode === 'save' && api.savePng) return api.savePng(dataUrl, 'salary-ticker.png');
      throw new Error('host image method unavailable');
    }).then(function () {
      showToast(mode === 'copy' ? '已复制 PNG 到剪贴板' : '已保存 1080×1440 PNG');
    }).catch(function () {
      showToast('请在 KuroCat 客户端内使用导出功能');
    });
  }

  function bindEvents() {
    $('btn-settings').addEventListener('click', function () {
      var panel = $('settings-panel');
      var open = panel.classList.toggle('hidden') === false;
      $('btn-settings').setAttribute('aria-expanded', open ? 'true' : 'false');
    });

    $('btn-apply').addEventListener('click', function () {
      var monthly = Number($('inp-monthly').value);
      var hours = Number($('inp-hours').value);
      var days = Number($('inp-days').value);
      if (!isFinite(monthly) || monthly <= 0) monthly = DEFAULTS.monthly;
      if (!isFinite(hours) || hours < 0.5 || hours > 24) hours = DEFAULTS.hours;
      if (!isFinite(days) || days < 1 || days > 31) days = DEFAULTS.days;
      state.settings = { monthly: monthly, hours: hours, days: days };
      syncInputs();
      saveSettings();
      renderTick();
      renderStats();
      showToast('设置已保存，仅存于本地隔离存储');
    });

    $('btn-refresh-cat').addEventListener('click', function () {
      refreshCat();
      showToast('已重新抓拍当前猫咪');
    });

    $('btn-copy').addEventListener('click', function () { exportPng('copy'); });
    $('btn-save').addEventListener('click', function () { exportPng('save'); });
  }

  function bootstrap() {
    state.startTs = Date.now();
    state.settings = { monthly: DEFAULTS.monthly, hours: DEFAULTS.hours, days: DEFAULTS.days };
    syncInputs();
    bindEvents();
    renderTick();
    renderStats();
    renderCat();

    if (window.KuroSkill && window.KuroSkill.ready) {
      window.KuroSkill.ready().then(function (init) {
        var meta = init && init.petMeta;
        if (meta) state.petName = meta.name || meta.petName || meta.nickname || '';
        return loadSettings();
      }).then(function (pref) {
        if (pref && typeof pref === 'object') {
          var m = Number(pref.monthly);
          var h = Number(pref.hours);
          var d = Number(pref.days);
          if (isFinite(m) && m > 0) state.settings.monthly = m;
          if (isFinite(h) && h >= 0.5 && h <= 24) state.settings.hours = h;
          if (isFinite(d) && d >= 1 && d <= 31) state.settings.days = d;
        }
        syncInputs();
        renderTick();
        renderStats();
        renderCat();
        refreshCat();

        if (window.KuroSkill.on) {
          window.KuroSkill.on('pet-changed', function () { refreshCat(); });
        }
      }).catch(function () {});
    }

    setInterval(function () {
      renderTick();
      renderStats();
    }, 1000);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap);
  } else {
    bootstrap();
  }
})();
