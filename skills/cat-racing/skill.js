// Meow Racers · 猫眯赛车 — Thehsy, MIT
(() => {
  'use strict';

  const $ = id => document.getElementById(id);
  const clamp = (x, min, max) => Math.max(min, Math.min(max, x));
  const lerp = (a, b, t) => a + (b - a) * t;
  const wrap = (x, size) => ((x % size) + size) % size;
  const TAU = Math.PI * 2;
  const { sin, cos, abs, round, floor } = Math;
  const shortTime = ms => {
    if (ms == null) return '--:--.---';
    const pad = (x, n = 2) => String(x).padStart(n, '0');
    const t = Math.max(0, round(ms));
    return pad(floor(t / 60000)) + ':' + pad(floor(t / 1000) % 60) + '.' + pad(t % 1000, 3);
  };
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const api = window.KuroSkill;
  let english = false;
  const tr = (zh, en) => english ? en : zh;
  const nameOf = item => tr(item.zh, item.en);
  const garage = $('garage');
  const game = $('game');
  const panel = $('panel');
  const content = $('content');
  let race = null;

  const tracks = [
    {
      zh: '灯塔海湾', en: 'Beacon Bay', length: 1080,
      // Control points in map coordinates, resampled by arc length below.
      path: [[0,35], [60,35], [85,54], [114,54], [135,29], [126,5],
        [80,-11], [46,-2], [10,-14], [-20,-3], [-22,23]],
      sky: ['#168ff8', '#55d6ff', '#fffbc8'], grass: ['#69cd76', '#86dc74'],
      road: ['#657795', '#687b99'], kerb: '#ff4d43', fog: '#caefff', edge: '#fffce3',
      pads: [[.089, 2.2], [.415, -2.4], [.768, 1.8]]
    },
    {
      zh: '樱花山道', en: 'Sakura Pass', length: 1296,
      path: [[0,36], [42,36], [63,13], [83,32], [108,45], [133,30],
        [130,6], [110,-2], [102,-26], [73,-36], [36,-14], [4,-28], [-24,-14], [-28,15]],
      sky: ['#7777ea', '#ffb6cd', '#ffe7a8'], grass: ['#b3cc82', '#d6d98b'],
      road: ['#716e91', '#767296'], kerb: '#f14c80', fog: '#ffdfed', edge: '#ffeac8',
      pads: [[.054, -2.8], [.308, 1.8], [.595, -2.2], [.869, 1]]
    },
    {
      zh: '霓虹夜城', en: 'Neon City', length: 1512,
      path: [[0,37], [43,37], [61,16], [87,40], [113,39], [115,13], [139,3],
        [136,-25], [105,-40], [80,-15], [56,-40], [30,-36], [20,-10],
        [-8,-21], [-29,0], [-22,30]],
      sky: ['#121850', '#5033a8', '#fe79bd'], grass: ['#254586', '#2a4988'],
      road: ['#373965', '#3e4274'], kerb: '#ff4da0', fog: '#997fff', edge: '#72f9ff',
      pads: [[.053, 2.3], [.258, 0], [.491, -2.5], [.69, 1.7], [.93, -2]]
    }
  ];
  const cars = [
    {
      zh: '草莓闪电', en: 'Berry Bolt', type: ['均衡型', 'All-round'], number: '07',
      paint: ['#ff9071', '#ff433e', '#ce1635', '#8d1640'], trim: '#fff7da',
      top: 45, accel: 15.8, steer: 10.8, grip: 1, boost: 1.8
    },
    {
      zh: '薄荷旋风', en: 'Mint Drift', type: ['灵巧型', 'Agile'], number: '23',
      paint: ['#9bffe4', '#10d6c0', '#0388aa', '#1e4f76'], trim: '#fff198',
      top: 43.6, accel: 19.8, steer: 11.7, grip: 1.2, boost: 2.0
    },
    {
      zh: '星夜飞梭', en: 'Star Jet', type: ['极速型', 'Speed'], number: '88',
      paint: ['#a89bff', '#7757fb', '#5035bd', '#2f2668'], trim: '#6bfbff',
      top: 47.8, accel: 13.4, steer: 10.1, grip: .88, boost: 1.85
    }
  ];
  const cats = [
    { zh: '橘子', en: 'Mikan', fur: '#ffae45', light: '#ffcf68', shade: '#ec7430', mark: '#ca5726', bib: '#fff5da' },
    { zh: '乌米', en: 'Inky', fur: '#354262', light: '#52627a', shade: '#27334c', mark: '#1b2542', bib: '#fff5e9' },
    { zh: '奶芙', en: 'Mochi', fur: '#fffdfa', light: '#ffffff', shade: '#e0d1e2', mark: '#ffa046', bib: '#fffefa' },
    { zh: '银豆', en: 'Pip', fur: '#a8bad3', light: '#d6e4ec', shade: '#7684a8', mark: '#5e6d96', bib: '#fff8ef' }
  ];

  // Keep a closed, bounded schema. A time trial ghost has one [ms, lateral cm]
  // sample every 6 m. It contains vehicle coordinates, never an input stream.
  const defaults = {
    track: 0, car: 0, cat: 0, song: 0, laps: 2, trial: false, auto: true,
    ghost: true, mute: false, effects: true, desktop: true, usePet: true
  };
  let prefs = { ...defaults };
  const records = {};
  const recent = [];
  const laps = () => prefs.trial ? 1 : prefs.laps;
  const recordKey = (track, n, trial) => track + (trial ? '-solo' : '-' + n);
  const currentKey = () => recordKey(prefs.track, laps(), prefs.trial);
  const inRange = (n, min, max) => Number.isInteger(n) && n >= min && n <= max;
  const indexLimit = { track: 2, car: 2, cat: 3, song: 3, laps: 3 };
  const maxTime = 24 * 60 * 60 * 1000;
  const storageKey = 'championship-v1';
  let storageState = 'loading';
  let writeQueue = Promise.resolve();

  function readResult(row, allowGhost) {
    if (!row || !inRange(row.track, 0, 2) || !inRange(row.car, 0, 2) ||
        !inRange(row.cat, 0, petSlot) || !inRange(row.laps, 1, 3) ||
        typeof row.trial !== 'boolean' || !inRange(row.ms, 1, maxTime) ||
        !inRange(row.rank, 1, 6) || (row.trial && (row.laps !== 1 || row.rank !== 1))) return;
    const { track, car, cat, trial, laps, ms, rank, ghost } = row;
    const result = { track, car, cat, trial, laps, ms, rank };
    if (allowGhost && trial && Array.isArray(ghost) && ghost.length === tracks[track].length / 6 + 1 &&
        ghost.every((pt, i) => Array.isArray(pt) && pt.length === 2 &&
          inRange(pt[0], 0, ms) && inRange(pt[1], -720, 720) &&
          (i === 0 ? pt[0] === 0 : pt[0] > ghost[i - 1][0])) && ghost.at(-1)[0] === ms) {
      result.ghost = ghost;
    }
    return result;
  }

  function restore(data) {
    if (!data || typeof data !== 'object') return;
    for (const key of Object.keys(defaults)) {
      const value = data.prefs?.[key];
      if (typeof defaults[key] === 'boolean' ? typeof value === 'boolean'
        : inRange(value, key === 'laps' ? 1 : 0, indexLimit[key])) prefs[key] = value;
    }
    for (const [key, row] of Object.entries(data.records || {})) {
      const result = readResult(row, true);
      if (result && recordKey(result.track, result.laps, result.trial) === key) records[key] = result;
    }
    if (Array.isArray(data.recent)) {
      for (const row of data.recent.slice(0, 12)) {
        const result = readResult(row, false);
        if (result) recent.push(result);
      }
    }
  }

  function save() {
    if (storageState !== 'ready') return;
    const snapshot = JSON.stringify({ prefs, records, recent });
    if (new TextEncoder().encode(snapshot).length > 60 * 1024) {
      storageState = 'failed';
      showSaveStatus();
      return;
    }
    writeQueue = writeQueue.then(() => api.storage.set(storageKey, JSON.parse(snapshot))).catch(() => {
      storageState = 'failed';
      showSaveStatus();
    });
  }

  // Optional desktop feedback is best-effort, including on 5.2.3.
  function desktopCall(group, method, payload) {
    try {
      const reply = api?.[group]?.[method]?.(payload);
      reply?.catch?.(() => {});
    } catch { /* No desktop bridge in standalone previews. */ }
  }

  function clearDesktop() {
    if (!prefs.desktop) return;
    desktopCall('dock', 'clear');
    desktopCall('bubble', 'dismiss');
  }

  function publishProgress(force = false) {
    if (!prefs.desktop || !api?.dock?.set || !race) return;
    const seconds = floor(race.elapsed);
    if (!force && seconds === race.lastDock) return;
    race.lastDock = seconds;
    desktopCall('dock', 'set', {
      value: race.paused ? tr('暂停', 'Paused') : shortTime(seconds * 1000).slice(0, -4),
      badge: prefs.trial ? tr('计时', 'Solo') : race.rank + '/6',
      unit: race.lap + '/' + laps(),
      tooltip: nameOf(race.track) + ' · ' + tr('点击回到赛道', 'Click to return'),
      accent: race.rank === 1 ? 'amber' : 'lime'
    });
  }

  // Only a driver slot is recorded. The host owns the cat catalogue, skin and
  // name. Snapshots live in this window, with one stable driver per race.
  const petSlot = 4; // Stable ID in championship-v1, following the four original drivers.
  const hasCamera = typeof api?.pet?.captureSnapshot === 'function';
  let pet = null;
  let petState = hasCamera ? 'idle' : 'offline';
  let captureId = 0;
  let refreshChooser;
  const selectedPet = () => prefs.usePet ? pet : null;
  const petTitle = () => tr('我的桌宠', 'My pet');
  const driverName = (id, driver) => driver?.name || (id === petSlot ? petTitle() : nameOf(cats[id]));

  function withTimeout(task, ms) {
    let timer;
    return Promise.race([task, new Promise((_, reject) => {
      timer = setTimeout(reject, ms);
    })]).finally(() => clearTimeout(timer));
  }

  // Both renderers include the desk and tail in the PNG bounds. Measure the
  // longest opaque run in each upper scanline to centre the face independently
  // of mouse side, keyboard layout, whiskers and transparent margins.
  function framePet(image) {
    const probe = document.createElement('canvas');
    const width = probe.width = 192;
    const height = probe.height = round(width * image.height / image.width);
    const ctx = probe.getContext('2d');
    ctx.drawImage(image, 0, 0, width, height);
    const data = ctx.getImageData(0, 0, width, Math.ceil(height * .41)).data;
    const rows = [];
    let top = -1;
    for (let y = 0; y < height * .41; y++) {
      let span = 0, run = 0, center = 0;
      for (let x = 0; x < width; x++) {
        run = data[(y * width + x) * 4 + 3] >= 96 ? run + 1 : 0;
        if (run > span) {
          span = run;
          center = x + 1 - span / 2;
        }
      }
      if (span >= 3 && top === -1) top = y;
      if (span >= width * .12) rows.push({ y, span, center });
    }
    if (rows.length < 5) throw new Error('Empty pet');
    rows.sort((a, b) => a.span - b.span);
    const face = rows[floor(rows.length * .78)].span;
    const wide = rows.filter(row => row.span >= face * .94).sort((a, b) => a.center - b.center);
    const center = wide[floor(wide.length / 2)].center;
    // Bake the outline once at 2x. Leave the bottom behind the kart body.
    const portrait = document.createElement('canvas');
    portrait.width = 504;
    portrait.height = 456;
    const c = portrait.getContext('2d');
    // Tall accessories push the eyes lower. Leave extra room above the scarf.
    const brow = Math.min(...rows.filter(row => row.span >= face * .8).map(row => row.y));
    const hat = Math.max(0, brow - top - face * .245);
    const scale = Math.max(184 / (face + 1.65 * hat), 220 / (height * .60 - top));
    c.scale(2, 2);
    c.drawImage(image, 126 - center * scale, 8 - top * scale, width * scale, height * scale);
    const rim = document.createElement('canvas');
    rim.width = portrait.width;
    rim.height = portrait.height;
    const r = rim.getContext('2d');
    r.drawImage(portrait, 0, 0);
    // Don't expand fine whiskers into thick stripes with the outline.
    r.globalCompositeOperation = 'destination-in';
    r.drawImage(portrait, 0, 3);
    r.drawImage(portrait, 0, -3);
    r.globalCompositeOperation = 'source-in';
    r.fillStyle = ink;
    r.fillRect(0, 0, rim.width, rim.height);
    c.globalCompositeOperation = 'destination-over';
    for (let i = 0; i < 12; i++) {
      c.drawImage(rim, 3.4 * cos(i * TAU / 12), 4.7 * sin(i * TAU / 12), 252, 228);
    }
    return portrait;
  }

  async function capture(pose) {
    const shot = await api.pet.captureSnapshot({ pose, width: 960, height: 640 });
    const src = shot?.dataUrl;
    if (typeof src !== 'string' || !src.startsWith('data:image/png;base64,') || src.length > 8 * 1024 * 1024) {
      throw new Error('Invalid pet image');
    }
    const image = new Image();
    image.src = src;
    await image.decode();
    if (image.width < 32 || image.height < 32 || image.width * image.height > 12000000 ||
        image.height > 4 * image.width || image.width > 4 * image.height) throw new Error('Invalid pet size');
    return { portrait: framePet(image), breed: shot.breed, mode: shot.mode };
  }

  function syncPet() {
    syncGarage();
    if (panelName === 'driver') refreshChooser?.();
    else if (!garage.hidden) showroom();
  }

  async function loadPet(meta) {
    if (!hasCamera) return;
    const id = ++captureId;
    pet = null;
    petState = 'loading';
    syncPet();
    try {
      const info = meta || withTimeout(Promise.resolve().then(() => api.pet.getMeta()), 1400).catch(() => null);
      const [photo, details] = await Promise.all([withTimeout(capture('current'), 4800), info]);
      if (id !== captureId) return;
      const name = details?.breed === photo.breed && typeof details?.name === 'string'
        ? details.name.trim().slice(0, 32) : '';
      const driver = {
        portrait: photo.portrait, mode: photo.mode === '3d' ? '3D' : '2D',
        name: name && name !== 'KuroCat' ? name : petTitle()
      };
      pet = driver;
      petState = 'ready';
      syncPet();
      // Boost and finish use a second pose when supported. Never mix cats
      // if the user changes skins between the two asynchronous host replies.
      if (photo.mode === '3d') {
        const happy = await withTimeout(capture('happy'), 4800).catch(() => null);
        if (id === captureId && happy?.breed === photo.breed && happy?.mode === photo.mode) {
          driver.happy = happy.portrait;
        }
      }
    } catch {
      if (id !== captureId) return;
      pet = null;
      petState = 'error';
      syncPet();
    }
  }

  function petChanged(meta) {
    if (prefs.usePet || panelName === 'driver') loadPet(meta);
    else {
      captureId++;
      pet = null;
      petState = 'idle';
    }
  }

  // Canvas artwork uses small vector primitives at a fixed design scale.
  const ink = '#142544';
  const white = '#fff';
  const yellow = '#ffcf35';
  const pathCache = new Map();

  function paint(c, p, fill, stroke, width = 1) {
    if (fill) {
      c.fillStyle = fill;
      c.fill(p);
    }
    if (stroke) {
      c.lineWidth = width;
      c.strokeStyle = stroke;
      c.stroke(p);
    }
  }

  function shape(c, d, fill, stroke, width) {
    if (!pathCache.has(d)) pathCache.set(d, new Path2D(d));
    paint(c, pathCache.get(d), fill, stroke, width);
  }

  function oval(c, x, y, rx, ry, fill, stroke, width = 1, tilt = 0) {
    c.beginPath();
    c.ellipse(x, y, rx, ry, tilt, 0, TAU);
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.lineWidth = width; c.strokeStyle = stroke; c.stroke(); }
  }

  function box(c, x, y, w, h, radius, fill, stroke, width) {
    const path = new Path2D();
    if (path.roundRect) path.roundRect(x, y, w, h, radius);
    else path.rect(x, y, w, h);
    paint(c, path, fill, stroke, width);
  }

  function polygon(c, fill, ...points) {
    c.fillStyle = fill;
    c.beginPath();
    c.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
    c.closePath();
    c.fill();
  }

  function line(c, stroke, width, ...points) {
    c.lineWidth = width;
    c.strokeStyle = stroke;
    c.beginPath();
    c.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
    c.stroke();
  }

  function grad(c, y1, y2, ...colors) {
    const g = c.createLinearGradient(0, y1, 0, y2);
    colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
    return g;
  }

  function at(c, x, y, scale, draw, angle = 0) {
    c.save();
    c.translate(x, y);
    if (angle) c.rotate(angle);
    c.scale(scale, scale);
    draw();
    c.restore();
  }

  function badge(c, text, x, y, size, fill, outline, width = 2) {
    c.font = 'italic 1000 ' + size + 'px "Arial Black", "Segoe UI", "Microsoft YaHei", sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    if (outline) { c.strokeStyle = outline; c.lineWidth = width; c.strokeText(text, x, y); }
    c.fillStyle = fill;
    c.fillText(text, x, y);
  }

  function star(c, x, y, r, color = white) {
    at(c, x, y, r / 10, () => shape(c, 'M0-13Q1-2 10 0Q1 1 0 13Q-2 2-10 0Q-2-1 0-13Z', color));
  }

  function paw(c, x, y, s, col) {
    at(c, x, y, s, () => {
      shape(c, 'M-10 4Q-6-4 0-3Q6-4 10 4Q15 14 0 10Q-15 14-10 4', col);
      for (const side of [-1, 1]) {
        oval(c, 12 * side, -4, 3.6, 4.8, col, null, 0, side * .44);
        oval(c, 4.5 * side, -10, 3.65, 5, col, null, 0, side * .1);
      }
    });
  }

  function catHead(c, index, blink = false, back = false) {
    const cat = cats[index];
    const { fur, light, shade, mark, bib } = cat;
    const head = 'M-79-19Q-88-57-79-89Q-75-100-41-76L-30-68Q-6-75 28-68Q58-94 72-94Q83-93 80-25Q92-4 89 16C87 48 52 65 0 65Q-75 66-88 27Q-96 6-79-19Z';
    const fill = grad(c, -69, 52, light, fur, fur, shade);
    shape(c, head, fill, ink, 5);
    c.save();
    c.clip(pathCache.get(head));
    if (!back) {
      shape(c, 'M-72-41Q-76-75-71-82Q-57-78-40-59L-71-34ZM41-60Q56-77 70-81Q75-72 69-39Z', '#ff9890', mark, 3);
      shape(c, 'M-73-51L-62-44-68-60-56-50-52-41ZM52-51L62-59 61-47 70-54 68-39Z', bib);
    }
    if (index === 2) {
      shape(c, 'M0-83Q3-49-25-30Q-46-6-96-9L-94-96Z', mark);
      shape(c, 'M32-82Q31-22 94-15L102-92Z', '#425069');
    } else {
      for (const side of [-1, 1]) {
        c.save();
        c.scale(side, 1);
        shape(c, 'M91-8Q56-2 65 4Q72 11 93 8ZM96 14Q55 14 68 24Q74 29 93 30Z', mark);
        shape(c, 'M19-74Q13-51 17-44Q24-44 33-77Z', mark);
        c.restore();
      }
      shape(c, 'M-7-74Q-4-27 1-35Q7-37 8-75Z', mark);
    }
    if (back) {
      shape(c, 'M-100-41Q0-20 99-41L99-10Q0 7-99-10Z', '#1c3457', ink, 5);
      shape(c, 'M-100-30Q0-12 99-30L100-23Q0-5-100-23Z', '#67dfff');
      box(c, -20, -32, 40, 32, 7, yellow, ink, 4);
      paw(c, 0, -14, .85, ink);
      shape(c, 'M-84 41Q-24 58 0 41Q24 59 84 41V78H-84Z', shade);
    } else {
      shape(c, 'M-89 34Q-53 6-24 13Q-6 1 12 12Q44 3 84 34L60 70H-65Z', bib);
    }
    c.restore();
    shape(c, head, null, ink, 5);
    if (back) return;

    // Aviator goggles sit above the eyes, leaving the face visible.
    at(c, -4, -49, 1, () => {
      shape(c, 'M-83 11Q-25-8 77 5L81 20Q7 11-82 26Z', '#395271', ink, 4);
      box(c, -18, -1, 36, 14, 6, yellow, ink, 4);
      for (const side of [-1, 1]) {
        at(c, 39 * side, 4, 1, () => {
          oval(c, 0, 0, 32, 25, '#ffe059', ink, 4);
          oval(c, 0, 0, 25, 19, grad(c, -18, 17, '#16366c', '#157ac2', '#6de8ff'), ink, 3);
          shape(c, 'M-21-8Q-14-19 5-17L-7 3-15 2-4-14Z', '#96f7ff');
          line(c, white, 3.5, -16, -8, -11, -12, -6, -13);
          oval(c, 16, 5, 3.2, 2.5, '#fff9bd');
        }, side * .11);
      }
    }, -.055);
    for (const side of [-1, 1]) {
      const x = side * 37 - 7;
      if (blink) {
        at(c, x, 7, 1, () => shape(c, 'M-12 2Q0 12 12 1', null, ink, 5));
      } else {
        oval(c, x, 4, 11.5, 15, '#151e39', index === 1 ? '#ffd563' : null, 3);
        oval(c, x, 11, 7, 4.8, '#674448');
        oval(c, x - 3.5, -2, 4.8, 5.1, white);
        oval(c, x + 4.5, 7, 2.6, 2.6, '#ffe4bf');
      }
      oval(c, side * 54 - 6, 23, 12, 6, '#ff9390');
      line(c, '#ff686a', 2, side * 54 - 9, 21, side * 54 - 11, 25);
      line(c, '#ff686a', 2, side * 54 - 3, 21, side * 54 - 5, 25);
      for (let k = 0; k < 2; k++) {
        line(c, ink, 3.4, side * 68, 19 + k * 9, side * (99 - k * 5), 14 + k * 23);
      }
    }
    at(c, -8, 17, 1, () => {
      shape(c, 'M-6-2Q-8-7 0-7T6-2L1 2Q0 4-6-2Z', ink);
      shape(c, 'M-10 10Q1 32 10 10L0 4Z', '#ff7e85', ink, 3);
      shape(c, 'M-18 5Q-10 16 0 4Q10 16 18 5M0 4V1', null, ink, 3.8);
    });
  }

  function wheel(c, x, y, scale, car) {
    at(c, x, y, scale, () => {
      oval(c, -13, -2, 50, 55, '#112139', ink, 4);
      oval(c, 0, 0, 49, 56, grad(c, -55, 44, '#48516b', '#1f2d4a', '#101931'), '#101e33', 4);
      oval(c, 5, 0, 38, 45, '#162540', '#4e5b73', 3);
      oval(c, 7, 0, 31, 38, '#182940', '#b3d0e9', 5);
      for (let k = 0; k < 5; k++) {
        c.save();
        c.translate(7, 0);
        c.scale(.83, 1);
        c.rotate(TAU * k / 5 + .14);
        shape(c, 'M-8 1L-5-35Q0-39 8-35L7 0Z', grad(c, -35, 2, white, '#87a5c9', '#cad8f1'), '#0f2946', 2);
        c.restore();
      }
      oval(c, 8, 0, 13, 16, car.paint[1], ink, 3);
      oval(c, 8, 0, 6, 7, '#ffe891', '#fff3c8', 2);
      shape(c, 'M-39-26Q-21-64 15-50', null, '#7186a7', 4);
    });
  }

  // The seat is behind the real pet. Scarf, wheel, gloves and bonnet sit
  // in front, hiding the desk in the original transparent host snapshot.
  function showcase(c, carIndex, catIndex, blink, driver = selectedPet(), finish = false) {
    const car = cars[carIndex];
    const [light, main, mid, dark] = car.paint;
    const trim = car.trim;
    const body = grad(c, 175, 294, light, main, main, mid, dark);
    const cat = cats[catIndex];
    oval(c, 250, 301, 232, 21, '#0917304d', null, 0, -.037);
    oval(c, 243, 301, 204, 14, '#0b193e7d', null, 0, -.04);
    wheel(c, 89, 256, .97, car);
    wheel(c, 387, 235, .92, car);
    shape(c, 'M365 176L380 142H408L398 184Z', '#4a5573', ink, 5);
    if (carIndex === 1) {
      shape(c, 'M345 140Q398 118 450 121L438 143Q386 161 348 155Z', main, ink, 5);
      line(c, trim, 6, 383, 143, 437, 132);
    } else {
      shape(c, 'M324 133L444 119Q451 120 450 128L444 144L340 156Z', mid, ink, 5);
      shape(c, 'M387 128L454 112Q465 110 461 121L449 150L383 153Z', main, ink, 5);
      line(c, light, 4, 394, 132, 444, 120);
      line(c, trim, 6, 414, 142, 444, 138);
    }
    shape(c, 'M63 263L120 187L324 165L431 201L400 259L236 304L65 294Z', '#1b2a4c', ink, 6);
    shape(c, 'M110 222Q147 155 222 160L333 155Q423 147 454 210L444 239L381 246L300 274Z', body, ink, 6);
    shape(c, 'M177 181Q189 147 302 160L364 170Q354 202 303 215L153 210Z', '#212e50', ink, 5);
    // Scarf trails behind the driver.
    shape(c, 'M290 147Q353 116 372 141T447 150Q429 161 404 161L420 172Q370 181 332 160L289 166Z', '#ff5345', ink, 4);
    shape(c, 'M322 145Q359 124 377 144L400 155Q374 154 359 143Z', '#ffb041');
    if (driver) {
      c.save();
      c.clip(new Path2D('M118-12H388V140L336 222H198L150 165H118Z'));
      const photo = (finish || blink) && driver.happy ? driver.happy : driver.portrait;
      at(c, 254, 105, 1, () => c.drawImage(photo, -126, -103, 252, 228), -.045);
      c.restore();
      shape(c, 'M181 151Q253 181 335 146L328 168Q264 199 185 169Z', '#ef3544', ink, 4);
      shape(c, 'M269 167L300 155L281 190Z', '#ff4c3f', ink, 4);
      oval(c, 284, 167, 11, 10, yellow, ink, 3);
      paw(c, 284, 168, .43, ink);
    } else {
      shape(c, 'M204 208Q209 152 270 145Q322 143 335 203Z', cat.fur, ink, 5);
      shape(c, 'M205 163Q265 173 317 153L312 176Q264 197 209 180Z', '#e82f44', ink, 4);
      at(c, 261, 101, 1.03, () => catHead(c, catIndex, blink), -.05);
    }
    oval(c, 208, 195, 48, 26, null, ink, 14, .15);
    oval(c, 208, 195, 48, 26, null, '#46516c', 7, .15);
    line(c, yellow, 8, 202, 169, 214, 170);
    for (const [x, y, tilt] of [[164,180,-.34],[252,190,.28]]) {
      at(c, x, y, 1, () => {
        oval(c, 0, 0, 19, 15, driver ? '#fff8e7' : cat.bib, ink, 4);
        shape(c, 'M-7 13L-6 7M4 14L5 8', null, '#c68d72', 2.5);
      }, tilt);
    }
    const shell = 'M26 245Q29 216 61 205L126 191Q160 181 228 192Q265 195 292 209L346 198Q379 153 427 179Q465 198 464 235L426 257L314 287L231 299L50 291Q10 283 26 245Z';
    shape(c, shell, body, ink, 6);
    c.save();
    c.clip(pathCache.get(shell));
    shape(c, 'M10 264Q102 274 194 259L265 270L475 217L463 291L84 325Z', mid);
    shape(c, 'M116 186L154 187Q82 218 91 270L47 270Q48 218 116 186ZM165 188L178 188Q105 223 116 271L104 271Q99 220 165 188Z', trim);
    shape(c, 'M274 254L380 220L366 255L288 276Z', trim);
    if (carIndex === 2) {
      shape(c, 'M87 215L13 240L19 222L96 204ZM140 211L204 231L190 240L134 219Z', '#8ddfff');
      shape(c, 'M284 249L360 213L344 230L370 225L302 263L315 244Z', '#ffdf5f');
    }
    if (carIndex === 1) {
      for (let x = 0; x < 5; x++) {
        oval(c, 351 - x * 16, 224 + x * 6, 5, 5, '#ffffdc');
      }
    }
    shape(c, 'M20 278Q121 290 183 271L316 273L457 232L445 280L279 314L40 311Z', dark);
    shape(c, 'M55 210Q125 180 223 196Q177 199 156 202Q125 194 55 210Z', '#ffffffa8');
    shape(c, 'M278 207Q307 211 356 192Q338 210 305 215Z', light);
    c.restore();
    // Chrome bumper, lights and vents.
    shape(c, 'M25 261Q76 268 174 261L204 280L193 298Q102 309 28 291L15 280Q9 263 25 261Z', '#273650', ink, 5);
    shape(c, 'M22 265Q104 272 173 264L188 278L162 281L30 279Z', '#647694');
    shape(c, 'M33 289Q117 302 187 291L185 298Q101 307 39 295Z', trim);
    box(c, 55, 269, 85, 16, 8, '#11223a', ink, 3);
    line(c, '#7e96ad', 2, 64, 275, 129, 276);
    for (const [x, y, k] of [[44,236,.75],[151,235,1]]) {
      at(c, x, y, k, () => {
        if (carIndex === 2) {
          shape(c, 'M-22-13L24-4L15 12L-13 12Z', '#caffff', ink, 5);
          line(c, '#63c5ff', 3, -9, 7, 13, 7);
        } else {
          oval(c, 0, 0, 23, 21, '#d7edff', ink, 4);
          oval(c, 1, 0, 17, 16, grad(c, -13, 15, white, '#ffffd1', '#ffbd4f'), '#d38728', 2);
          oval(c, -4, -5, 8, 5, white);
        }
      }, -.15);
    }
    paw(c, 93, 237, .83, ink);
    shape(c, 'M286 276L415 243L411 259L295 291Z', '#344966', ink, 5);
    line(c, '#e5f6ff', 4, 305, 278, 383, 259);
    wheel(c, 418, 232, .98, car);
    wheel(c, 246, 264, 1.17, car);
    shape(c, 'M169 240Q177 191 218 185Q275 172 299 232Q268 192 224 201Q194 204 169 240Z', main, ink, 4);
    shape(c, 'M184 212Q223 165 275 205Q225 178 184 212Z', light);
    shape(c, 'M356 212Q371 170 405 168Q449 166 469 211Q418 147 356 212Z', main, ink, 4);
    shape(c, 'M379 188Q407 159 445 187Q407 171 379 188Z', light);
    at(c, 334, 236, 1, () => {
      oval(c, 0, 0, 31, 25, '#fffcee', ink, 3.5);
      badge(c, car.number, -1, 1, 27, ink);
    }, -.2);
    star(c, 130, 191, 10);
    star(c, 392, 177, 8);
  }

  function cloud(c, x, y, size, rim, base) {
    at(c, x, y, size, () => {
      shape(c, 'M-116 2Q-106-11-82-9Q-79-32-49-30C-35-66 7-76 33-43Q53-47 66-25Q89-26 95-9Q124-8 127 2Z', rim);
      shape(c, 'M-96 2Q-81-4-56-5Q-50-17-28-14Q-9-51 28-30Q56-32 63-13Q84-13 101 2Z', base);
    });
  }

  function tower(c, x, y, size) {
    at(c, x, y, size, () => {
      shape(c, 'M-34 0L-19-140H17L37 0Z', '#fff7da', '#365683', 3);
      shape(c, 'M-24-99H23L28-65H-27ZM-32-32H33L37 0H-34Z', '#ff564e');
      shape(c, 'M0-139H18L36 0H8Z', '#25497941');
      box(c, -6, -57, 11, 17, 5, '#355e87');
      box(c, -6, -119, 11, 13, 5, '#355e87');
      box(c, -19, -171, 38, 36, 4, '#ffed8b', '#2b4d76', 4);
      line(c, '#365883', 3, -8, -170, -8, -140);
      line(c, '#365883', 3, 8, -170, 8, -140);
      shape(c, 'M-25-171L0-193L25-171Z', '#ff534b', '#365583', 3);
      line(c, '#355785', 4, 0, -193, 0, -212);
      polygon(c, '#f64b51', 1, -210, 36, -203, 1, -196);
      box(c, -32, -142, 64, 10, 4, '#42628c');
      line(c, '#375e87', 2, -29, -142, -29, -154, 29, -154, 29, -142);
      star(c, -10, -158, 10);
    });
  }

  function sail(c, x, y, size, color) {
    at(c, x, y, size, () => {
      polygon(c, '#fdfef9', -28, -6, 3, -70, 3, -7);
      polygon(c, color, 9, -54, 30, -8, 9, -8);
      polygon(c, '#2b5e96', -36, -3, 36, -3, 25, 4, -25, 4);
      line(c, '#fffae7', 3, -31, 7, 32, 7);
    });
  }

  function palm(c, x, y, size) {
    at(c, x, y, size, () => {
      shape(c, 'M-12 0Q-8-114 42-175Q8-76 12 0Z', '#975b49', '#633b48', 3);
      shape(c, 'M-5-5Q1-115 42-175Q3-85 9-5Z', '#d59261');
      for (let i = 0; i < 6; i++) {
        const a = i / 6;
        line(c, '#81434b', 3.5, -9 + a * a * 34, -14 - 142 * a, 8 + a * a * 20, -11 - 142 * a);
      }
      const leaf = 'M0 0Q36-63 115-7L91-8L94-1L66-7L69 1L50-5L51 4Q24-5 0 0Z';
      at(c, 39, -167, 1, () => {
        for (const side of [1, -1]) {
          c.save();
          c.scale(side, 1);
          for (const angle of [-.68, .17, .88]) {
            at(c, 0, 0, angle > .8 ? .85 : 1, () => {
              shape(c, leaf, '#008269', '#186173', 2);
              shape(c, 'M1-1Q36-62 112-8Q42-33 1-1Z', angle > .8 ? '#3ac677' : '#9fe452');
            }, angle);
          }
          c.restore();
        }
        oval(c, 0, 5, 8, 9, '#714451');
        oval(c, 12, 6, 8, 9, '#a2634e');
      });
    });
  }

  function sakura(c, x, y, s) {
    at(c, x, y, s, () => {
      shape(c, 'M-11 2Q0-76-20-108L-62-134L-28-128L-43-167L-6-122L11-158L8-108L54-162L33-112L10-89L12 3Z', '#623758', '#422d54', 3);
      shape(c, 'M-5 0Q9-79-10-100Q14-79 5 0Z', '#b96470');
      for (const [cx, cy, r] of [[0,-166,51],[-60,-141,42],[56,-147,45],[19,-131,36],[-21,-126,32]]) {
        oval(c, cx, cy, r * 1.08, r, '#cf5187');
        oval(c, cx - 3, cy - 7, r, r * .94, '#ff8cb6');
        oval(c, cx - 9, cy - 14, r * .82, r * .68, '#ffc2d1');
        oval(c, cx - 14, cy - 21, r * .5, r * .39, '#ffe0e0');
        for (let k = 0; k < 7; k++) {
          oval(c, cx + sin(k * 35) * r * .7, cy + cos(k * 38) * r * .6, 4, 3, '#fff2e5');
        }
      }
    });
  }

  function pagoda(c, x, y, s) {
    at(c, x, y, s, () => {
      line(c, '#573963', 5, 0, -148, 0, -216);
      for (let k = 0; k < 4; k++) {
        at(c, 0, -k * 38, 1 - k * .1, () => {
          box(c, -39, -44, 78, 44, 2, '#bc405f', '#763454', 3);
          for (let w = -25; w < 32; w += 17) box(c, w - 5, -34, 10, 20, 1, '#ffca83');
          shape(c, 'M-68-51Q-39-41 0-81Q39-41 68-51L48-37H-47Z', '#553b70', '#43325d', 2);
          line(c, '#ffa169', 4, -53, -37, 53, -37);
        });
      }
    });
  }

  function building(c, x, y, w, h, seed, far) {
    const color = seed % 3 === 0 ? '#18dffa' : seed % 3 === 1 ? '#fe5eb6' : '#d5a8ff';
    const wall = far ? '#6649bf' : '#242362';
    c.fillStyle = wall;
    c.fillRect(x, y - h, w, h + 2);
    c.fillStyle = far ? '#8a63d9' : '#393284';
    c.fillRect(x, y - h, w * .27, h + 1);
    if (!far && seed % 3 === 1) {
      box(c, x + w * .25, y - h - 12, w * .5, 13, 2, wall);
      line(c, wall, 3, x + w / 2, y - h - 38, x + w / 2, y - h);
      oval(c, x + w / 2, y - h - 38, 2.6, 2.6, '#ff6e9c');
    }
    c.fillStyle = color;
    c.fillRect(x, y - h + 3, w, far ? 2 : 4);
    if (seed % 3 === 0) c.fillRect(x + w * .24, y - h + 3, 2, h - 4);
    for (let a = 5; a < w - 5; a += 9) {
      for (let b = 10; b < h - 3; b += 11) {
        if (cos(a * b + seed * 14) > -.15) c.fillRect(x + a, y - h + b, 4.4, 4.5);
      }
    }
  }

  // A panorama tile spans x=0..1000. The road renderer scrolls two copies
  // according to the actual bearing of the course.
  function landscape(c, id, hero = false) {
    const track = tracks[id];
    c.fillStyle = grad(c, 0, 246, ...track.sky);
    c.fillRect(0, 0, 1000, 375);
    const night = id === 2;
    const sunX = hero ? 465 : 689;
    const sunY = id === 1 ? 126 : 90;
    const glow = c.createRadialGradient(sunX, sunY, 20, sunX, sunY, 190);
    glow.addColorStop(0, night ? '#ffabe289' : '#fffbcc99');
    glow.addColorStop(1, '#fff8cc00');
    c.fillStyle = glow;
    c.fillRect(sunX - 195, 0, 390, 280);
    if (night) {
      for (let i = 0; i < 107; i++) {
        const x = wrap(i * 307.29, 1000);
        const y = wrap(i * 35.67, 185);
        if (i % 17) oval(c, x, y, 1.2, 1.2, '#ffe2fe');
        else star(c, x, y, 5);
      }
      oval(c, sunX, 107, 65, 65, grad(c, 38, 170, '#fff1b9', '#ff9ca6', '#ff41ab'));
      for (let i = 0; i < 7; i++) {
        const y = 103 + 9 * i;
        c.fillStyle = '#ad51b8';
        c.fillRect(sunX - 66, y, 132, 2 + i * .7);
      }
      for (let i = 0; i < 32; i++) {
        building(c, i * 32, 261, 33, 100 + 62 * sin(1.4 * i) ** 2, i, true);
      }
      for (let i = 0; i < 20; i++) {
        const dx = abs(i * 50 + 25 - sunX);
        building(c, i * 50, 266, 51, 87 + Math.min(1, dx / 168) * (36 + 101 * cos(i * 2.5) ** 2), i, false);
      }
      for (const x of [158, 837]) {
        line(c, '#151945', 18, x, 245, x, 90);
        line(c, '#fa6fc3', 6, x, 234, x, 90, x + 18, 90);
        const curve = new Path2D();
        curve.moveTo(x - 270, 242);
        curve.quadraticCurveTo(x - 60, 230, x, 97);
        curve.quadraticCurveTo(x + 70, 230, x + 290, 242);
        paint(c, curve, null, '#27dff4', 3);
      }
    } else {
      if (id === 1) oval(c, sunX - 48, sunY + 16, 60, 60, '#fff1b5');
      const rim = id === 0 ? '#ffffff' : '#ffeddc';
      const base = id === 0 ? '#ccf3fe' : '#ffcdd7';
      cloud(c, 43, 120, 1.74, rim, base);
      cloud(c, 246, 94, .62, rim, base);
      cloud(c, 613, 101, 1.12, rim, base);
      cloud(c, 905, 135, 2.03, rim, base);
      for (let i = 0; i < 10; i++) cloud(c, 101 * i, 192 + 23 * cos(i * 7), .97, rim, base);
      if (id === 1) {
        at(c, hero ? 683 : 415, 233, 1.03, () => {
          shape(c, 'M-352 4Q-181-32-43-161L1-170L26-171Q194-23 357 4Z', '#827ac0');
          shape(c, 'M-235 0L0-166L41-100L106-65L133 0Z', '#6360a6');
          shape(c, 'M-136-86L-43-161L1-170L26-171L142-81L36-120L38-96L-14-137L-89-87L-73-117Z', '#fff4ea');
        });
      }
      for (let k = 0; k < 3; k++) {
        const color = id === 1 ? ['#ae80bd', '#986eaa', '#694f84'][k] : ['#85ccdf', '#5aadc5', '#329f9a'][k];
        for (let i = -1; i < 9; i++) {
          const x = 144 * i + k * 34;
          const h = (14 + 37 * sin(2.1 * i + k * 4) ** 2) * (1 - .22 * k);
          oval(c, x, 236 + 5 * k, 123, h, color);
        }
      }
      if (id === 0) {
        for (const [x, y, s] of [[380,71,.83],[414,52,.55],[298,152,.78],[797,77,.9],[841,90,.6]]) {
          at(c, x, y, s, () => shape(c, 'M-14-5Q-6-6 0 2Q5-6 14-7', null, '#2e6f9c', 3));
        }
      }
    }
    const water = night ? ['#8232ad','#3051b4','#182b63'] : id === 1
      ? ['#fa9ab8','#c088c7','#7371b9'] : ['#00b1e3','#27e5e0','#0286c6'];
    c.fillStyle = grad(c, 240, 365, ...water);
    c.fillRect(0, 240, 1000, 138);
    for (let i = 0; i < 193; i++) {
      const x = wrap(39.77 * i, 1000);
      const y = wrap(33.1 * i, 123);
      c.fillStyle = i % 3 ? '#ffffff67' : night ? '#ff5ad0' : '#fff7dd';
      c.fillRect(x, y + 241, 6 + sin(i) ** 2 * 32, 1.5 + y * .021);
    }
    if (!night) {
      const islandX = hero === 'tall' ? 765 : hero ? 508 : 719;
      at(c, islandX, 265, 1, () => {
        shape(c, 'M-130 0L-103-13L-74-27L-44-30L-5-45L39-39L52-26L104-15L124 1Z', '#376582');
        shape(c, 'M-104-13L-74-27L-44-30L-5-45L39-39L52-26L104-15L58-12L26-14L-30-7Z', '#258575');
        for (let i = 0; i < 11; i++) {
          oval(c, i * 16 - 80, -20 - 12 * sin(i / 10 * Math.PI), 20, 12 + sin(i) * 5,
            id === 1 ? '#df668a' : i % 2 ? '#5bcf60' : '#9ed957');
        }
        if (id === 0) tower(c, -4, -31, .92);
        else pagoda(c, -3, -26, .94);
        if (id === 1) sakura(c, 53, -15, .43);
        line(c, '#fff5e1', 4, -121, 1, 139, 1);
      });
      sail(c, 282, 274, .9, '#ff5145');
      sail(c, 859, 282, 1.12, '#ffaf31');
      sail(c, 335, 252, .48, '#fff5cb');
      star(c, 354, 286, 7);
      star(c, 189, 255, 6);
    }
  }

  function preview(c, id, w, h) {
    const track = tracks[id];
    c.save();
    const span = clamp(w / h * 434, 668, 1000);
    c.scale(w / span, h / 434);
    c.translate((span - 1000) * .55, 0);
    landscape(c, id);
    if (id === 0) {
      palm(c, 0, 346, 1.63);
      palm(c, 182, 308, .9);
    } else if (id === 1) {
      sakura(c, 50, 339, 1.82);
      sakura(c, 924, 291, 1.08);
    } else {
      building(c, 38, 313, 117, 259, 4, false);
      building(c, 880, 313, 75, 272, 5, false);
      box(c, 108, 104, 99, 90, 17, '#671d96', '#ff80bf', 7);
      paw(c, 157, 153, 2.2, '#fffbaa');
    }
    const barrier = id === 2 ? '#4bebff' : '#fff7ce';
    shape(c, 'M-20 439V307Q102 239 478 289T1020 209V440Z', track.road[0]);
    shape(c, 'M-21 307Q102 239 478 289T1020 209', null, barrier, 14);
    shape(c, 'M1100 290Q791 277 671 302Q515 334 871 441H1080Z', track.grass[0]);
    shape(c, 'M1100 290Q791 277 671 302Q515 334 871 441', null, track.kerb, 26);
    c.setLineDash([53, 59]);
    shape(c, 'M1100 290Q791 277 671 302Q515 334 871 441', null, '#fff8e5', 26);
    shape(c, 'M-10 405Q138 301 520 302', null, '#fffcdd', 12);
    c.restore();
  }

  function checks(c, x, y, cols, rows, step, dark, light) {
    for (let i = 0; i < rows; i++) {
      for (let j = 0; j < cols; j++) {
        c.fillStyle = (i + j) % 2 ? light : dark;
        c.fillRect(x + j * step, y + i * step, step + .3, step + .3);
      }
    }
  }

  function logo(c) {
    c.save();
    c.rotate(-.058);
    c.transform(1, 0, -.12, 1, 12, 0);
    shape(c, 'M-207-3L198-3L179 61L-182 61Z', ink, ink, 6);
    shape(c, 'M-211-1H-147L-157 12H-202ZM-224-23H-149V-12H-209Z', yellow, ink, 5);
    shape(c, 'M208 14L225 0H141V15ZM188 34L209 23H149V34Z', yellow, ink, 5);
    const zh = ['猫','眯','赛','车'];
    const text = english ? ['M','E','O','W'] : zh;
    for (let layer = 0; layer < 4; layer++) {
      for (let n = 0; n < 4; n++) {
        const x = (n - 1.5) * 87;
        const y = -14 + [8, 5, 0, 0][layer];
        c.font = '1000 ' + (english ? 102 : 84) + 'px "Arial Black","Microsoft YaHei","PingFang SC",sans-serif';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.lineWidth = [23, 17, 13, 3][layer];
        c.strokeStyle = [ink,'#1263bf',ink,'#fffef0'][layer];
        c.strokeText(text[n], x, y);
        if (layer === 3) {
          c.fillStyle = '#fffef0';
          c.fillText(text[n], x, y);
        }
      }
    }
    shape(c, 'M-123 37H130L112 80H-139Z', '#ffcc26', ink, 6);
    checks(c, -173, 40, 5, 3, 9, ink, '#fff');
    checks(c, 130, 40, 5, 3, 9, ink, '#fff');
    badge(c, english ? 'RACERS' : 'MEOW RACERS', -4, 60, english ? 31 : 24, ink, ink, .6);
    star(c, -174, -68, 16, '#ffe444');
    star(c, 191, -53, 12);
    star(c, 208, -70, 6, '#fff586');
    c.restore();
  }

  function surface(canvas, sizeCap = 2) {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    const ratio = Math.min(window.devicePixelRatio || 1, sizeCap);
    canvas.width = Math.max(1, round(w * ratio));
    canvas.height = Math.max(1, round(h * ratio));
    const c = canvas.getContext('2d');
    c.setTransform(ratio, 0, 0, ratio, 0, 0);
    c.lineCap = c.lineJoin = 'round';
    return { c, w, h };
  }

  let blinking = false;
  function showroom() {
    const { c, w, h } = surface($('scene'));
    const id = prefs.track;
    const tall = matchMedia('(max-aspect-ratio: 4/5) and (min-height: 585px)').matches;
    const horizon = h * (tall ? .528 : .54);
    c.save();
    c.scale(w / 1000, horizon / 240);
    landscape(c, id, tall ? 'tall' : true);
    if (id === 0) {
      palm(c, -52, 340, 1.94);
      palm(c, 961, 291, 1.34);
    } else if (id === 1) {
      sakura(c, -42, 309, 1.67);
      sakura(c, 986, 313, 1.44);
    } else {
      building(c, 5, 302, 82, 290, 5, false);
      building(c, 922, 320, 98, 298, 7, false);
    }
    const light = id === 2 ? '#64eafa' : '#fff8e9';
    polygon(c, ink, -5, 327, 1005, 251, 1005, 275, -5, 355);
    for (let i = -1; i < 15; i++) {
      const x = i * 81;
      const y = 322 - x * .075;
      polygon(c, i % 2 ? tracks[id].kerb : light, x, y, x + 82, y - 6.1, x + 82, y + 16, x, y + 23);
    }
    polygon(c, grad(c, 272, 445, id === 2 ? '#4a468e' : '#647695', '#34466d'), -5, 351, 1004, 273, 1004, 604, -5, 604);
    polygon(c, light, 0, 376, 1000, 287, 1000, 290, 0, 386);
    polygon(c, id === 2 ? '#f66ee6' : '#ffd87d', 176, 466, 1000, 333, 1000, 337, 215, 474);
    for (let i = 0; i < 22; i++) {
      const x = wrap(177 * i, 1043);
      const y = 366 - x * .079 + 126 * sin(i * 9) ** 2;
      line(c, '#ffffff3b', i % 3 + 1, x - 115, y + 15, x + 7, y - 1);
    }
    c.restore();
    const base = tall ? h - $('car').offsetHeight - h * .045 - $('driver-tag').offsetHeight - 18 : h * .97;
    const nav = $('help').parentElement;
    const safeTop = nav.offsetTop + nav.offsetHeight + 5;
    const scale = tall ? Math.min(w * .88 / 480, (base - h * .30) / 330)
      : Math.min(w * .51 / 480, (base - safeTop) / 330);
    const x = tall ? w / 2 : w * .723;
    if (tall) {
      const available = nav.offsetLeft - 24;
      const s = Math.min(available / 442, h * .25 / 153);
      at(c, nav.offsetLeft * .505, h * .156, s, () => logo(c));
    } else {
      const s = Math.min(w * .426 / 430, h * .475 / 153);
      at(c, w * .235, h * .349, s, () => logo(c));
    }
    Object.assign($('driver').style, {
      left: (x - 232 * scale) + 'px', top: (base - 322 * scale) + 'px',
      width: (453 * scale) + 'px', height: (319 * scale) + 'px'
    });
    at(c, x - 244 * scale, base - 330 * scale, scale, () => showcase(c, prefs.car, prefs.cat, blinking));
  }

  const trackButtons = [...document.querySelectorAll('.track')];
  function drawGarage() {
    if (garage.hidden) return;
    showroom();
    trackButtons.forEach((button, id) => {
      const { c, w, h } = surface(button.querySelector('canvas'));
      preview(c, id, w, h);
    });
  }

  // Closed Catmull-Rom splines. Resample each course at one-metre intervals
  // so drawing, steering, ghost checkpoints and the map use the same distance.
  function plotCourse(track) {
    const nodes = track.path;
    const arc = [];
    let total = 0;
    function cubic(a, b, c, d, t) {
      return b + .5 * t * (c - a + t * (2*a - 5*b + 4*c - d + t * (3*b - a - 3*c + d)));
    }
    for (let i = 0; i < nodes.length; i++) {
      const [a, b, c, d] = [-1, 0, 1, 2].map(k => nodes[wrap(i + k, nodes.length)]);
      for (let k = 0; k <= 100; k++) {
        if (i && k === 0) continue;
        const x = cubic(a[0], b[0], c[0], d[0], k / 100);
        const y = cubic(a[1], b[1], c[1], d[1], k / 100);
        const prev = arc.at(-1);
        if (prev) total += Math.hypot(x - prev.x, y - prev.y);
        arc.push({ x, y, total });
      }
    }
    const points = [];
    const scale = track.length / total;
    let next = 1;
    for (let d = 0; d < track.length; d++) {
      const target = d / scale;
      while (arc[next].total < target) next++;
      const a = arc[next - 1];
      const b = arc[next];
      const t = (target - a.total) / (b.total - a.total);
      points.push({ x: lerp(a.x, b.x, t) * scale, y: lerp(a.y, b.y, t) * scale });
    }
    const point = d => points[wrap(d, track.length)];
    points.forEach((p, d) => {
      const a = point(d - 6);
      const b = point(d + 6);
      p.angle = Math.atan2(b.y - a.y, b.x - a.x);
    });
    points.forEach((p, d) => {
      const turn = angleDiff(point(d + 16).angle, point(d - 12).angle);
      p.bend = clamp(turn * 1.32, -1.18, 1.18);
    });
    const xs = points.map(p => p.x);
    const ys = points.map(p => p.y);
    const minX = Math.min(...xs);
    const minY = Math.min(...ys);
    const width = Math.max(...xs) - minX;
    const height = Math.max(...ys) - minY;
    const mapScale = Math.min(296 / width, 178 / height);
    points.forEach(p => {
      p.mx = 180 + (p.x - minX - width / 2) * mapScale;
      p.my = 120 + (p.y - minY - height / 2) * mapScale;
    });
    const items = [];
    for (const [fraction, x] of track.pads) {
      items.push({ d: round(fraction * track.length), x, pad: true });
    }
    for (let d = 56; d < track.length - 32; d += 82) {
      if (items.some(item => item.pad && abs(item.d - d) < 30)) continue;
      const inside = point(d + 7).bend;
      const x = abs(inside) > .26 ? inside * 2.4 : sin(d) * 2.9;
      for (const offset of [0, 10, 20]) items.push({ d: d + offset, x, pad: false });
    }
    track.points = points;
    track.items = items.sort((a, b) => a.d - b.d);
  }

  const angleDiff = (a, b) => wrap(a - b + Math.PI, TAU) - Math.PI;
  tracks.forEach(plotCourse);

  function position(track, distance) {
    const d = floor(distance);
    const a = track.points[wrap(d, track.length)];
    const b = track.points[wrap(d + 1, track.length)];
    const f = distance - d;
    return {
      x: lerp(a.x, b.x, f), y: lerp(a.y, b.y, f),
      angle: a.angle + angleDiff(b.angle, a.angle) * f,
      bend: lerp(a.bend, b.bend, f)
    };
  }

  function relativeDistance(d, origin, size) {
    return wrap(d - origin + size / 2, size) - size / 2;
  }

  function ghostPosition(result, ms) {
    const samples = result?.ghost;
    if (!samples || ms < 0 || ms >= result.ms) return null;
    let lo = 0, hi = samples.length - 1;
    while (hi > lo + 1) {
      const i = (lo + hi) >> 1;
      if (samples[i][0] <= ms) lo = i;
      else hi = i;
    }
    const a = samples[lo], b = samples[hi];
    const t = (ms - a[0]) / (b[0] - a[0]);
    return { d: 6 * (lo + t), x: lerp(a[1], b[1], t) / 100, car: result.car, cat: result.cat };
  }

  // Fixed step simulation, in seconds and metres. Progress along the spline
  // and lateral position within its local road frame are independent.
  const STEP = 1 / 120;
  const ROAD_HALF = 6.6;
  const ROUGH = 5.72;
  const LIMIT = 7.15;
  const inputs = { left: false, right: false, gas: false, brake: false };
  const approach = (a, b, amount) => a + clamp(b - a, -amount, amount);

  function makeRace() {
    const track = tracks[prefs.track];
    const car = cars[prefs.car];
    const rivals = [];
    if (!prefs.trial) {
      for (let i = 0; i < 5; i++) {
        rivals.push({
          d: 7 * floor((i + 1) / 2), x: i % 2 ? -2.35 : 2.35,
          v: 0, lane: [3.8, -3.5, .2, -2.2, 2.2][i],
          pace: [37.2, 42.7, 40.1, 45.5, 47.2][i] + prefs.track * 2.35,
          turbo: 0, lastPad: -1,
          car: (i + prefs.car + 1) % opponentCars.length, cat: (prefs.cat + 2 * i + floor(i / 2) + 1) % cats.length,
          phase: i * 1.67, bump: 0, finished: false
        });
      }
    }
    const x = prefs.trial ? 0 : -2.35;
    const driver = selectedPet();
    return {
      track, car, rivals, carId: prefs.car, catId: driver ? petSlot : prefs.cat, driver,
      x, d: 0, vx: 0, v: 0, steer: 0, energy: 50, boost: 0, bump: 0, slide: 0,
      elapsed: 0, lap: 1, lapTimes: [], rank: 1 + rivals.length, countdown: 3,
      total: track.length * laps(), collected: new Set(), fish: 0,
      paused: false, done: false, lastDock: -1, message: '', messageUntil: 0,
      samples: [[0, round(x * 100)]],
      ghost: prefs.trial && prefs.ghost ? records[currentKey()] : null
    };
  }

  function announce(message, duration = 1.1) {
    race.message = message;
    race.messageUntil = race.elapsed + duration;
  }

  function boost() {
    if (!race || race.done || race.paused || race.countdown > 0 || race.boost > 0) return;
    if (race.energy < 50) {
      announce(tr('收集小鱼，攒满半格再冲刺', 'Collect fish to fill half the gauge'));
      return;
    }
    race.energy -= 50;
    race.boost = race.car.boost;
    race.v = Math.min(race.v + 12, race.car.top * 1.4);
    audio.effect('boost');
    announce(tr('冲刺！', 'Boost!'), .8);
  }

  function driveRivals(r, dt) {
    // Lane changes begin before slower cars. Rivals see one another and the
    // player, but never gain speed from the player's rank.
    for (const ai of r.rivals) {
      if (ai.finished) continue;
      const ahead = r.track.points[wrap(floor(ai.d + 10), r.track.length)];
      const lane = ai.lane + 1.12 * sin(r.elapsed * .69 + ai.phase) + ahead.bend * 1.35;
      let target = lane;
      for (const [fraction, x] of r.track.pads) {
        const pad = floor(ai.d / r.track.length) * r.track.length + round(fraction * r.track.length);
        const gap = pad - ai.d;
        if (ai.pace > 43 && gap > 0 && gap < 38) target = x;
        if (pad !== ai.lastPad && gap >= 0 && gap < .7 && abs(ai.x - x) < 2.03) {
          ai.turbo = 1.16;
          ai.lastPad = pad;
        }
      }
      ai.turbo = Math.max(0, ai.turbo - dt);
      let speed = ai.pace * (1 - .15 * abs(ahead.bend)) + 1.8 * sin(r.elapsed * .97 + ai.phase);
      if (ai.turbo) speed *= 1.34;
      for (const other of [...r.rivals, r]) {
        if (ai === other || other.finished) continue;
        const gap = relativeDistance(other.d, ai.d, r.track.length);
        const dx = ai.x - other.x;
        if (gap > 0 && gap < 13 && abs(dx) < 2.65) {
          const side = abs(other.x) > 2.2 ? -Math.sign(other.x) : dx < 0 ? -1 : 1;
          target = other.x + 3 * side;
          if (gap < 3.6 && abs(dx) < 1.95) speed = Math.min(speed, other.v * .93);
        }
      }
      ai.bump = Math.max(0, ai.bump - dt);
      ai.x = approach(ai.x, clamp(target, -4.8, 4.8), dt * (ai.bump ? 1 : 3.85));
      ai.v = approach(ai.v, speed, dt * (ai.turbo ? 28 : ai.v < speed ? 14 + sin(ai.phase) * 2 : 21));
      ai.d += ai.v * dt;
      if (ai.d >= r.total) {
        ai.finished = true;
        ai.finishMs = (r.elapsed - (ai.d - r.total) / ai.v) * 1000;
        continue;
      }
      if (abs(relativeDistance(ai.d, r.d, r.track.length)) < 2.54 && abs(ai.x - r.x) < 2.1 && !r.bump && !ai.bump) {
        const side = r.x < ai.x ? -1 : 1;
        r.vx += side * 7;
        ai.x = clamp(ai.x - side * .65, -5.2, 5.2);
        if (!r.boost) r.v *= .82;
        ai.v *= r.boost ? .67 : .9;
        r.bump = .72;
        ai.bump = 1.05;
        audio.effect('bump');
      }
    }
    r.rank = 1 + r.rivals.filter(ai => ai.finished || ai.d > r.d).length;
  }

  function drive(r, dt) {
    const car = r.car;
    const oldD = r.d, oldX = r.x;
    const bend = position(r.track, r.d).bend;
    const rough = abs(r.x) > ROUGH;
    const brake = inputs.brake;
    const dir = Number(inputs.right) - Number(inputs.left);
    const turbo = r.boost > 0;
    r.elapsed += dt;
    r.boost = Math.max(0, r.boost - dt);
    r.bump = Math.max(0, r.bump - dt);
    r.energy = Math.min(100, r.energy + (turbo ? 0 : dt * Math.min(1, r.v / 32) * 1.5));
    const target = rough ? car.top * .53 : car.top * (turbo ? 1.41 : 1);
    if (brake) r.v = Math.max(0, r.v - 29 * dt);
    else if (prefs.auto || inputs.gas || turbo) {
      const accel = r.v > target ? (rough ? 27 : 13) : turbo ? 29 : car.accel;
      r.v = approach(r.v, target, accel * dt);
    } else r.v = Math.max(0, r.v - (rough ? 24 : 6) * dt);

    // A short, controlled brake into a bend trades speed for boost charge.
    if (brake && !rough && dir * bend > .22 && r.v > 19) {
      r.slide += dt;
    } else {
      if (!rough && r.slide >= .25) {
        const credit = Math.min(20, round(r.slide * 27), floor(100 - r.energy));
        r.energy += credit;
        if (credit) announce(tr('漂移 +', 'Drift +') + credit + '%', .86);
      }
      r.slide = 0;
    }
    r.steer = approach(r.steer, dir, dt * (dir ? 8 : 12));
    const ratio = r.v / 45;
    const turn = r.steer * car.steer * Math.min(1, r.v / 13) * (brake ? 1.18 : 1);
    const drift = bend * 7.6 * ratio ** 1.82 / car.grip;
    const recovery = rough ? Math.sign(r.x) * (abs(r.x) - ROUGH) * Math.min(4, r.v) : 0;
    r.vx += (turn - drift - recovery - r.vx) * Math.min(1, dt * 10 * car.grip);
    r.x = clamp(r.x + r.vx * dt, -LIMIT, LIMIT);
    if (abs(r.x) === LIMIT && Math.sign(r.vx) === Math.sign(r.x)) r.vx = 0;
    r.d += r.v * dt;
    if (r.rivals.length) driveRivals(r, dt);

    for (const item of r.track.items) {
      const d = item.d + (r.lap - 1) * r.track.length;
      if (d <= oldD || d > r.d || abs(r.x - item.x) > (item.pad ? 2.03 : 1.55)) continue;
      r.collected.add(item);
      if (item.pad) {
        r.boost = Math.max(r.boost, 1.16);
        r.v = Math.min(car.top * 1.41, r.v + 9);
        announce(tr('加速带！', 'Turbo strip!'), .72);
        audio.effect('boost');
      } else {
        r.fish++;
        r.energy = Math.min(100, r.energy + (r.carId === 1 ? 13 : 10));
        audio.effect('fish', r.fish);
      }
    }

    // Interpolate crossings within the step, including the final ghost point.
    const crossing = d => (r.elapsed - dt + dt * (d - oldD) / (r.d - oldD)) * 1000;
    if (prefs.trial) {
      const sampleD = r.samples.length * 6;
      if (sampleD <= r.d && sampleD <= r.total) {
        const x = lerp(oldX, r.x, (sampleD - oldD) / (r.d - oldD));
        r.samples.push([round(crossing(sampleD)), round(x * 100)]);
      }
    }
    if (r.d >= r.lap * r.track.length) {
      const ms = round(crossing(r.lap * r.track.length));
      r.lapTimes.push(ms - r.lapTimes.reduce((a, b) => a + b, 0));
      if (r.lap === laps()) {
        r.done = true;
        r.d = r.total;
        r.elapsed = ms / 1000;
        r.rank = 1 + r.rivals.filter(ai => ai.finishMs < ms).length;
        return;
      }
      r.lap++;
      r.collected.clear();
      announce(tr('第 ' + r.lap + ' 圈', 'Lap ' + r.lap) + '  ·  ' + shortTime(r.lapTimes.at(-1)), 2);
      audio.effect('lap');
    }
  }

  // Race artwork. Bake repeatable scenery into local transparent canvases.
  const opponentCars = cars.concat([
    { paint: ['#fff185','#ffb51e','#ed680e','#a23d23'], trim: '#fff8de', number: '12' },
    { paint: ['#ffc1dc','#ff6aa8','#cf3571','#801950'], trim: '#fff2c2', number: '56' },
    { paint: ['#81e1ff','#2597ff','#1051ab','#1b3270'], trim: '#caffff', number: '31' }
  ]);
  const props = new Map();
  let panorama;
  let roadView;

  function bitmap(w, h, draw) {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const c = canvas.getContext('2d');
    c.lineJoin = c.lineCap = 'round';
    draw(c, w, h);
    return canvas;
  }

  function rearKart(c, carId, catId, steer, wave, brake, portrait) {
    const car = opponentCars[carId];
    const [shine, main, mid, dark] = car.paint;
    // Rear tyres, tread and rear axle.
    oval(c, 0, -4, 139, 14, '#0c12396e');
    box(c, -95, -44, 190, 34, 10, '#131b33');
    for (const side of [-1, 1]) {
      at(c, side * 102, -38, 1, () => {
        box(c, -30, -46, 60, 83, 13, grad(c, -46, 38, '#394965', '#13223e', '#0b162e'), '#0a162c', 4);
        for (let k = 0; k < 4; k++) shapeTread(k);
        function shapeTread(k) {
          line(c, '#48526a', 3, -25, -31 + k * 16, -11, -24 + k * 16);
          line(c, '#48526a', 3, 25, -31 + k * 16, 11, -24 + k * 16);
        }
        line(c, '#090f27', 4, 0, -43, 0, 29);
      });
    }
    shape(c, 'M-109-70L-76-115Q0-146 76-115L109-70Z', mid, ink, 5);
    // The host supplies a front view. The pet looks back over the spoiler
    // and leans with the kart. Past pet ghosts use a neutral silhouette.
    at(c, steer * 7, -146 + wave, .855, () => {
      if (portrait) {
        c.drawImage(portrait, 0, 0, 504, 374, -121, -106, 242, 180);
        shape(c, 'M-77 38Q0 64 77 38L72 62Q0 92-72 62Z', '#ff4941', ink, 4);
        line(c, '#ffac45', 4, -34, 55, 16, 60);
      } else {
        catHead(c, catId === petSlot ? 1 : catId, false, true);
        shape(c, 'M-54 57Q0 67 55 55L56 81H-58Z', '#ff5648', ink, 4);
      }
    }, steer * .087);
    at(c, -29, -95, 1, () => {
      shape(c, 'M15 8Q-17 22-42 3T-113-1L-90-14L-105-25Q-65-32-35-13Q-13 0 10-9Z', '#ff4941', ink, 4);
      shape(c, 'M-101-22Q-68-28-38-10Q-73-19-101-22Z', '#ffb048');
    }, wave * .035 + steer * .09);
    const shell = 'M-110-66Q-91-95-48-99H48Q91-95 110-66L95-20Q0-4-95-20Z';
    shape(c, shell, grad(c, -94, -19, shine, main, mid, dark), ink, 5);
    shape(c, 'M-25-98H-6V-20H-32ZM25-98H6V-20H32Z', car.trim);
    for (const side of [-1, 1]) {
      c.save();
      c.scale(side, 1);
      shape(c, 'M80-63Q93-111 135-81L135-64Q116-80 80-63Z', main, ink, 4);
      shape(c, 'M88-69Q106-93 132-76Q113-88 88-69Z', shine);
      line(c, ink, 10, 66, -87, 60, -66);
      if (brake) oval(c, 68, -55, 39, 20, '#ff610a9c');
      box(c, 34, -66, 61, 21, 9, '#681738', ink, 4);
      box(c, 39, -63, 51, 13, 6, brake ? '#fffab1' : '#ff493d');
      line(c, brake ? white : '#ffac69', 4, 43, -59, 86, -59);
      oval(c, 62, -24, 19, 12, '#647394', ink, 4);
      oval(c, 62, -23, 13, 8, '#101b33');
      c.restore();
    }
    box(c, -29, -57, 58, 36, 7, '#fff4dd', ink, 4);
    badge(c, car.number, 0, -36, 26, ink);
    if (carId === 1) {
      shape(c, 'M-103-92Q0-111 103-92L98-77Q0-88-98-77Z', main, ink, 5);
    } else {
      box(c, -109, -98, 218, 21, 5, main, ink, 5);
      line(c, shine, 3, -103, -94, 103, -94);
      for (const side of [-1, 1]) {
        box(c, side * 104 - 7, -105, 14, 35, 5, mid, ink, 4);
      }
    }
    if (portrait) {
      for (const side of [-1, 1]) {
        at(c, 51 * side + steer * 5, -99 + wave * .32, 1, () => {
          oval(c, 0, 0, 17, 12, '#fff8e7', ink, 4);
          shape(c, 'M-5 10L-5 4M5 10L5 4', null, '#c68d72', 2.5);
        }, side * .09);
      }
    }
    paw(c, 0, -86, .66, car.trim);
  }

  function exhaust(c, t, scale) {
    for (const side of [-1, 1]) {
      at(c, 62 * side, -23, scale, () => {
        polygon(c, '#1ed2ffad', -17, 0, 16, 0, 23, 34, 11, 28, 0, 58 + sin(t * 30) * 14, -18, 22);
        polygon(c, '#ecffff', -9, -2, 10, -2, 10, 18, 0, 34 + cos(t * 36) * 7, -11, 12);
      }, -side * .19);
    }
  }

  function fishToken(c) {
    oval(c, 0, 0, 44, 44, '#ffa925', '#753e29', 5);
    oval(c, 0, -2, 40, 39, grad(c, -37, 36, '#fff694', '#ffce2a', '#ff9813'), '#fff9be', 4);
    shape(c, 'M-14 0Q4-24 27 0Q4 24-14 0L-27 12V-13Z', '#fffbc9', '#984b17', 3.6);
    oval(c, 13, -2, 3, 3, '#743c27');
    star(c, -20, -27, 10);
  }

  function arch(c, id) {
    const accent = id === 2 ? '#66eeff' : yellow;
    for (const x of [-360, 360]) {
      box(c, x - 18, -324, 36, 330, 6, white, ink, 8);
      box(c, x - 31, -60, 62, 68, 6, '#f04c44', ink, 7);
      checks(c, x - 17, -255, 2, 8, 17, ink, white);
    }
    box(c, -406, -379, 812, 118, 15, ink, '#0a1c3d', 6);
    checks(c, -385, -356, 6, 4, 18, '#1a3453', white);
    checks(c, 277, -356, 6, 4, 18, '#1a3453', white);
    box(c, -250, -367, 500, 91, 14, accent, ink, 5);
    badge(c, 'MEOW RACERS', 0, -316, 52, ink, ink, 1.5);
    for (let i = -2; i <= 2; i++) oval(c, i * 42, -260, 14, 14, '#58efac', ink, 6);
  }

  function prepareArtwork(id) {
    props.clear();
    panorama = bitmap(2000, 700, c => {
      c.scale(2, 2);
      landscape(c, id);
    });
    function prop(key, w, h, draw) {
      props.set(key, bitmap(w * 2, h * 2, c => {
        c.scale(2, 2);
        c.translate(w / 2, h - 3);
        draw(c);
      }));
    }
    prop('tree', 300, 282, c => {
      if (id === 0) palm(c, -30, 0, 1.01);
      if (id === 1) sakura(c, 0, 0, 1.24);
      if (id === 2) {
        line(c, '#23204c', 13, 0, 0, 0, -235, -75, -270);
        line(c, '#79f9ff', 6, 0, 0, 0, -235, -75, -270);
        box(c, -47, -206, 94, 92, 18, '#372470', '#ff599f', 6);
        paw(c, 0, -155, 2.2, '#ffffa0');
      }
    });
    prop('landmark', 332, 393, c => {
      if (id === 1) pagoda(c, 0, 0, 1.72);
      if (id === 2) {
        building(c, -105, 0, 210, 345, 7, false);
        box(c, -74, -279, 148, 96, 18, '#681d91', '#56ffff', 6);
        badge(c, 'GO!', 0, -223, 55, '#ffdc4e');
      }
    });
    prop('flag', 142, 252, c => {
      line(c, ink, 8, -31, 0, -31, -245);
      shape(c, 'M-28-238H59L40-82H-28Z', id === 2 ? '#cc46e8' : '#fc5040', ink, 4);
      paw(c, 6, -185, 1.85, white);
      checks(c, -28, -137, 5, 3, 14, ink, white);
    });
    prop('turn', 160, 141, c => {
      line(c, ink, 11, 0, 0, 0, -62);
      box(c, -73, -131, 146, 88, 8, id === 2 ? '#81f2ff' : yellow, ink, 6);
      for (let i = -1; i <= 1; i++) line(c, ink, 13, 37 * i - 10, -111, 37 * i + 11, -87, 37 * i - 10, -63);
    });
    prop('arch', 830, 402, c => arch(c, id));
    prop('coin', 106, 108, c => at(c, 0, -50, 1, () => fishToken(c)));
    const drivers = [...race.rivals, race.ghost].filter(Boolean);
    for (const ai of drivers) {
      prop('kart' + ai.car + ai.cat, 302, 257, c => {
        at(c, 0, -12, 1, () => rearKart(c, ai.car, ai.cat, 0, 0, false));
      });
    }
  }

  function makeProjection(r, w, h) {
    const origin = position(r.track, r.d);
    const rightX = -sin(origin.angle);
    const rightY = cos(origin.angle);
    const horizon = h * .354;
    const focal = Math.min(Math.max(w * .72, Math.min(w * .91, h * .98)), h * 1.12);
    const depth = 10;
    const eye = (.784 * h - horizon) * depth;
    const cameraX = r.x * .85;
    // Longitudinal distance is the depth axis. This keeps the downhill
    // sightline continuous even around tight hairpins on the city course.
    function project(delta) {
      const p = position(r.track, r.d + delta);
      const side = (p.x - origin.x) * rightX + (p.y - origin.y) * rightY;
      const zoom = focal / (depth + delta);
      return {
        x: w / 2 + (side * .94 - cameraX) * zoom,
        y: horizon + eye / (depth + delta),
        z: zoom
      };
    }
    return { project, horizon, heading: origin.angle };
  }

  function strip(c, near, far, left, right, color) {
    polygon(c, color,
      near.x + near.z * left, near.y + .6,
      near.x + near.z * right, near.y + .6,
      far.x + far.z * right, far.y - .35,
      far.x + far.z * left, far.y - .35);
  }

  function rail(c, a, b, side, id, n) {
    const x = a.x + a.z * 8.4 * side;
    const x2 = b.x + b.z * 8.4 * side;
    const color = id === 2 ? '#44327b' : '#5a6e91';
    line(c, color, Math.max(1, .12 * a.z), x, a.y, x, a.y - .82 * a.z);
    polygon(c, color, x, a.y - .26 * a.z, x2, b.y - .26 * b.z,
      x2, b.y - .78 * b.z, x, a.y - .78 * a.z);
    const stripe = id === 2 ? (n % 4 ? '#74ebff' : '#ff5eb7') : (n % 5 ? '#faf7ed' : '#ff604d');
    polygon(c, stripe, x, a.y - .54 * a.z, x2, b.y - .54 * b.z,
      x2, b.y - .8 * b.z, x, a.y - .8 * a.z);
  }

  function roadSurface(c, r, project, w, h, horizon, objects) {
    const t = r.track;
    const id = prefs.track;
    c.fillStyle = t.grass[1];
    c.fillRect(0, horizon, w, h - horizon);
    const from = floor(r.d / 3);
    const bands = [];
    let far = project((from + 62) * 3 - r.d);
    for (let i = 61; i >= -2; i--) {
      const d = (from + i) * 3;
      const delta = d - r.d;
      const p = project(delta);
      const n = wrap(from + i, t.length / 3);
      const phase = floor(n / 2) % 2;
      if (far.y > h + 2) break;
      c.fillStyle = t.grass[phase];
      c.fillRect(0, far.y - .5, w, p.y - far.y + 1.1);
      bands.push({ p, far, phase, n, d, delta });
      far = p;
    }
    for (const { p, far, phase, n, d, delta } of bands) {
      strip(c, p, far, -7.46, 7.46, id === 2 ? '#6e5da3' : '#d5b58e');
      strip(c, p, far, -ROAD_HALF, ROAD_HALF, t.road[phase]);
      for (const sign of [-1, 1]) {
        strip(c, p, far, 6.42 * sign, 7.19 * sign, n % 2 ? t.kerb : white);
        strip(c, p, far, 6.20 * sign, 6.42 * sign, t.edge);
        strip(c, p, far, 5.71 * sign, 6.13 * sign, '#18284928');
        if (n % 4 < 2) strip(c, p, far, 2.08 * sign, 2.22 * sign, '#f7fbffcc');
        if (delta < 63) {
          strip(c, p, far, 3.33 * sign, 3.93 * sign, '#14214412');
          strip(c, p, far, .71 * sign, 1.24 * sign, '#1421440d');
        }
        rail(c, p, far, sign, id, n);
      }
      if (n % 4 === 0 && delta > -3 && delta < 146) {
        const turn = t.points[wrap(d + 9, t.length)].bend;
        const outside = -Math.sign(turn);
        for (const side of [-1, 1]) {
          const k = n / 4 + side;
          if (abs(turn) > .42 && side === outside) {
            objects.push({ delta, key: 'turn', x: side * 8.26, width: 3.06, flip: turn < 0 });
          } else if (k % 3 === 0) {
            objects.push({ delta, key: 'flag', x: side * 8.8, width: 2.8 });
          }
          if (k % 2 === 0 && (id !== 0 || k % 6 !== 0) || n === 4) {
            objects.push({ delta, key: 'tree', x: side * (11.9 + 2 * sin(n * side)), width: 10.5, flip: side > 0 });
          }
        }
      }
      if (id > 0 && n % 70 === 29) {
        objects.push({ delta, key: 'landmark', x: sin(n) < 0 ? 19 : -19, width: 18 });
      }
    }
    const stripeD = relativeDistance(0, r.d, t.length);
    if (stripeD > -3 && stripeD < 130) {
      for (let row = 0; row < 3; row++) {
        const a = project(stripeD + row * .76);
        const b = project(stripeD + (row + 1) * .76);
        for (let col = 0; col < 16; col++) {
          strip(c, a, b, (col - 8) * .78, (col - 7) * .78, (row + col) % 2 ? ink : white);
        }
      }
    }
    if (r.d < 19 && !prefs.trial) {
      for (const d of [0, 7, 14]) {
        if (d - r.d < -4) continue;
        for (const x of [-2.35, 2.35]) {
          const near = project(d - r.d + .3);
          const far = project(d - r.d + 2);
          strip(c, near, far, x - 1.63, x - 1.51, white);
          strip(c, near, far, x + 1.51, x + 1.63, white);
          strip(c, project(d - r.d + 1.7), far, x - 1.63, x + 1.63, white);
        }
      }
    }
    if (r.d < 27) objects.push({ delta: 21 - r.d, key: 'arch', x: 0, width: 17.2 });
    if (stripeD > -5 && stripeD < 138 && r.d > 140) {
      objects.push({ delta: stripeD, key: 'arch', x: 0, width: 17.2 });
    }
    for (const item of t.items) {
      const delta = relativeDistance(item.d, r.d, t.length);
      if (delta > 124 || delta < -4 || delta + r.d > r.total) continue;
      if (item.pad) drawPad(c, project, item.x, delta);
      else if (delta > 0 || !r.collected.has(item)) {
        objects.push({ delta, key: 'coin', x: item.x, width: 1.22, lift: .69 + .13 * sin(r.elapsed * 5 + item.d) });
      }
    }
  }

  function drawPad(c, project, x, d) {
    const a = project(d - 1.9);
    const b = project(d + 4.4);
    strip(c, a, b, x - 1.9, x + 1.9, '#0954cd');
    strip(c, a, b, x - 1.68, x + 1.68, '#15cafa');
    for (let i = 0; i < 3; i++) {
      const near = project(d - 1.66 + i * 1.93);
      const mid = project(d - .95 + i * 1.93);
      const tip = project(d + i * 1.93);
      const cut = project(d - .6 + i * 1.93);
      polygon(c, '#efffff', near.x + (x - 1.56) * near.z, near.y,
        mid.x + (x - 1.56) * mid.z, mid.y, tip.x + x * tip.z, tip.y,
        mid.x + (x + 1.56) * mid.z, mid.y, near.x + (x + 1.56) * near.z, near.y,
        cut.x + x * cut.z, cut.y);
    }
  }

  function drawObject(c, obj, project, w, h) {
    const p = project(obj.delta);
    const img = props.get(obj.key);
    const width = obj.width * p.z;
    const height = width * img.height / img.width;
    const x = p.x + obj.x * p.z;
    const y = p.y - (obj.lift || 0) * p.z;
    if (x < -width * .55 || x > w + width * .55 || y - height > h || width < 1) return;
    c.save();
    c.globalAlpha = (obj.ghost ? .4 : 1) * clamp((151 - obj.delta) / 60, 0, 1);
    if (obj.kart) c.globalAlpha *= clamp(1 + obj.delta / 1.5, 0, 1);
    c.translate(x, y);
    if (obj.flip) c.scale(-1, 1);
    if (obj.key === 'coin') {
      oval(c, 0, p.y - y, width * .41, width * .096, '#19265055');
      if (!reduced.matches) c.scale(.8 + .2 * sin(race.elapsed * 6 + obj.delta * .04), 1);
    }
    c.drawImage(img, -width / 2, -height, width, height);
    if (obj.key === 'arch' && race.countdown > 0) {
      at(c, 0, -3 * width / 830, width / 830, () => {
        for (let i = -2; i <= 2; i++) oval(c, i * 42, -260, 14, 14, '#ff5048', ink, 6);
      });
    }
    if (obj.turbo) at(c, 0, -width * .05, width / 302, () => exhaust(c, race.elapsed, .9));
    c.restore();
  }

  function drawMap(r, ghost) {
    const c = $('map').getContext('2d');
    c.clearRect(0, 0, 360, 240);
    c.lineJoin = c.lineCap = 'round';
    const route = new Path2D();
    for (let i = 0; i < r.track.length; i += 4) {
      const p = r.track.points[i];
      route.lineTo(p.mx, p.my);
    }
    route.closePath();
    paint(c, route, '#11214242', '#0d1f48db', 23);
    paint(c, route, null, '#e6f2ff', 11);
    const start = r.track.points[0];
    checks(c, start.mx - 10, start.my - 14, 3, 4, 7, ink, white);
    function pin(d, radius, color) {
      const p = r.track.points[wrap(floor(d), r.track.length)];
      oval(c, p.mx, p.my, radius, radius, color, ink, 4);
    }
    for (const ai of r.rivals) {
      if (!ai.finished) pin(ai.d, 9, opponentCars[ai.car].paint[1]);
    }
    if (ghost) pin(ghost.d, 11, '#53f6ff');
    pin(r.d, 16, yellow);
    const p = r.track.points[wrap(floor(r.d), r.track.length)];
    at(c, p.mx, p.my, 1, () => polygon(c, ink, 11, 0, -7, -9, -4, 0, -7, 9), p.angle);
  }

  function speedLines(c, w, h, r) {
    for (let k = 0; k < 28; k++) {
      const angle = k * TAU / 28;
      const t = wrap(k * .423 + r.elapsed * 1.9, 1);
      const x = cos(angle) * w, y = sin(angle) * h;
      const start = .31 + t * .34;
      line(c, '#fff8bd70', 2 + t * 2, w / 2 + x * start, h * .44 + y * start,
        w / 2 + x * (start + .16), h * .44 + y * (start + .16));
    }
  }

  function paintRace() {
    const { c, w, h } = roadView;
    const r = race;
    const { project, horizon, heading } = makeProjection(r, w, h);
    const panW = Math.max(w * 1.16, horizon * 3.32);
    const panH = horizon * 350 / 291;
    const offset = -wrap(heading * 4 / TAU, 2) * panW;
    for (let tile = 0; tile < 3; tile++) {
      const x = offset + tile * panW;
      if (x > w || x + panW < 0) continue;
      c.save();
      c.translate(x, 0);
      if (tile % 2) { c.translate(panW, 0); c.scale(-1, 1); }
      c.drawImage(panorama, -.5, 0, panW + 1, panH);
      c.restore();
    }
    const objects = [];
    roadSurface(c, r, project, w, h, horizon, objects);
    const haze = c.createLinearGradient(0, horizon, 0, horizon + h * .085);
    haze.addColorStop(0, r.track.fog);
    haze.addColorStop(1, r.track.fog + '00');
    c.fillStyle = haze;
    c.fillRect(0, horizon, w, h * .09);
    const ghost = ghostPosition(r.ghost, r.elapsed * 1000);
    for (const ai of ghost ? [...r.rivals, ghost] : r.rivals) {
      if (ai.finished) continue;
      const delta = relativeDistance(ai.d, r.d, r.track.length);
      if (delta < -1.5 || delta > 125) continue;
      objects.push({
        delta, key: 'kart' + ai.car + ai.cat, x: ai.x, width: 2.95, kart: true, ghost: ai === ghost, turbo: ai.turbo
      });
    }
    const origin = project(0);
    const px = origin.x + r.x * origin.z;
    const py = origin.y;
    const k = origin.z * .0098;
    const wave = reduced.matches ? 0 : sin(r.elapsed * 16) * Math.min(1, r.v / 10) *
      (abs(r.x) > ROUGH ? 5.6 : 1.2);
    objects.sort((a, b) => b.delta - a.delta);
    objects.push({ player: true });
    for (const obj of objects) {
      if (!obj.player) {
        drawObject(c, obj, project, w, h);
        continue;
      }
      at(c, px, py + wave * .45, k, () => {
        const portrait = (r.boost > 0 || r.done) && r.driver?.happy || r.driver?.portrait;
        rearKart(c, r.carId, r.catId, r.steer, wave, inputs.brake, portrait);
        if (r.boost > 0) exhaust(c, r.elapsed, 1);
      }, reduced.matches ? 0 : r.steer * (r.slide ? .125 : .049));
      if (r.slide > .08 && !reduced.matches) {
        for (let i = 0; i < 12; i++) {
          const t = wrap(r.elapsed * 2.1 + .177 * i, 1);
          const x = px + k * ((i % 2 ? 85 : -85) - r.steer * t * 105);
          const y = py - 7 + k * t * 52;
          oval(c, x, y, k * (9 + t * 21), k * (7 + t * 14), '#ffffff77');
          if (r.slide > .25 && i % 3 === 0) star(c, x, y, 9 * k, '#ffe051');
        }
      }
      if (abs(r.x) > ROUGH && r.v > 6 && !reduced.matches) {
        for (let i = 0; i < 12; i++) {
          const t = wrap(r.elapsed * 2 + .218 * i, 1);
          oval(c, px + (i % 2 ? 1 : -1) * (96 + t * 58) * k,
            py + t * 49 * k, (7 + t * 14) * k, (6 + t * 9) * k, '#ffda9485');
        }
      }
      if (r.bump > .47 && !reduced.matches) {
        for (let i = 0; i < 5; i++) {
          star(c, px + 150 * k * cos(i * 1.25), py - 90 * k + 90 * k * sin(i * 1.25), 13 * k, yellow);
        }
      }
    }
    if (!reduced.matches && r.boost > 0) speedLines(c, w, h, r);
    drawMap(r, ghost);
  }

  function setText(id, value) {
    const node = $(id);
    const text = String(value);
    if (node.textContent !== text) node.textContent = text;
  }

  function updateHud() {
    const r = race;
    const duringStart = r.countdown > 0;
    const firstMoment = !duringStart && r.elapsed < .7;
    const waitingForGas = !prefs.auto && r.elapsed > 1 && r.v === 0;
    game.classList.toggle('show-hint', duringStart || waitingForGas);
    setText('count', duringStart ? Math.ceil(r.countdown) : firstMoment ? 'GO!' : '');
    setText('hint', duringStart ? (prefs.auto
      ? tr('自动油门 · ← → 转向 · ↓ 刹车 · 空格冲刺', 'Auto gas · ← → steer · ↓ brake · Space boost')
      : tr('↑ 油门 · ← → 转向 · ↓ 刹车 · 空格冲刺', '↑ gas · ← → steer · ↓ brake · Space boost'))
      : (waitingForGas ? tr('按住 ↑ 或油门起步', 'Hold ↑ or the gas pedal') : ''));
    setText('callout', r.messageUntil > r.elapsed ? r.message
      : abs(r.x) > ROUGH ? tr('驶回赛道', 'Back to the road') : '');
    if (!prefs.trial) setText('place', r.rank);
    setText('field', prefs.trial ? '' : '/6');
    setText('lap', prefs.trial ? tr('计时赛', 'Time trial') : tr('圈数 ', 'Lap ') + r.lap + ' / ' + laps());
    setText('timer', shortTime(r.elapsed * 1000));
    setText('speed', round(r.v * 3.6));
    setText('fish-count', r.fish);
    const samples = r.ghost?.ghost;
    $('delta').hidden = !samples;
    if (samples) {
      const i = Math.min(floor(r.d / 6), samples.length - 2);
      const reference = lerp(samples[i][0], samples[i+1][0], r.d / 6 - i);
      const gap = round((r.elapsed - reference / 1000) * 100) / 100;
      setText('delta', (gap > 0 ? '+' : '') + gap.toFixed(2) + ' s');
      $('delta').classList.toggle('ahead', gap <= 0);
    }
    $('energy-bar').style.width = r.energy + '%';
    $('energy-bar').classList.toggle('ready', r.energy >= 50);
    document.querySelector('[data-control="boost"]').classList.toggle('charged', r.energy >= 50 && r.boost <= 0);
  }

  // Original, locally synthesized arrangements. Pitches are MIDI note
  // numbers. Zero means rest. No audio files, microphones or remote assets.
  const music = [
    {
      zh: '海盐汽水', en: 'Sea Soda', bpm: 126, wave: 'triangle',
      roots: [48, 43, 45, 41, 48, 43, 41, 43],
      lead: [
        76,0,79,81,0,79,76,72, 74,0,71,74,0,79,78,0,
        76,0,72,76,81,0,84,81, 79,77,0,72,0,69,72,74,
        76,79,84,0,0,83,81,79, 74,0,79,0,71,74,76,0,
        77,0,76,72,69,72,77,81, 79,0,74,0,71,74,79,0
      ]
    },
    {
      zh: '花见小调', en: 'Petal Waltz', bpm: 109, wave: 'sine',
      roots: [50, 45, 47, 43, 47, 45, 43, 50],
      lead: [
        78,81,0,78,76,0,74,0, 73,0,69,0,76,78,76,0,
        71,0,74,78,0,81,83,0, 79,0,78,76,74,0,71,0,
        71,74,78,0,81,0,78,0, 76,0,73,0,69,73,76,78,
        79,0,83,81,0,79,78,76, 74,0,0,69,74,0,0,0
      ]
    },
    {
      zh: '午夜电台', en: 'Night FM', bpm: 142, wave: 'square',
      roots: [40, 40, 36, 38, 40, 43, 45, 38],
      lead: [
        64,0,71,76,0,67,0,71, 0,76,0,79,78,0,71,0,
        72,0,67,0,76,0,67,72, 74,69,0,74,0,78,0,69,
        64,0,71,0,79,78,0,76, 67,0,74,0,79,0,83,81,
        81,76,72,0,69,0,76,0, 74,0,69,74,78,0,66,0
      ]
    },
    { zh: '关闭配乐', en: 'Music off' }
  ];

  const audio = (() => {
    let ctx, output, noise, engine, engineGain, beatTimer;
    let step = 0, next = 0;
    const hz = n => 440 * 2 ** ((n - 69) / 12);
    function open() {
      if (prefs.mute) return false;
      try {
        if (!ctx) {
          ctx = new AudioContext();
          noise = ctx.createBuffer(1, floor(ctx.sampleRate * .1), ctx.sampleRate);
          const values = noise.getChannelData(0);
          for (let i = 0; i < values.length; i++) values[i] = Math.random() * 2 - 1;
        }
        if (ctx.state === 'suspended') ctx.resume().catch(() => {});
        if (!output) {
          output = ctx.createGain();
          output.gain.value = .66;
          output.connect(ctx.destination);
        }
        return true;
      } catch { return false; }
    }

    function note(frequency, duration, volume, type = 'sine', time = ctx.currentTime, end) {
      const voice = type === 'noise' ? ctx.createBufferSource() : ctx.createOscillator();
      if (type === 'noise') voice.buffer = noise;
      else {
        voice.type = type;
        voice.frequency.setValueAtTime(frequency, time);
        if (end) voice.frequency.exponentialRampToValueAtTime(end, time + duration);
      }
      const amp = ctx.createGain();
      amp.gain.setValueAtTime(0, time);
      amp.gain.linearRampToValueAtTime(volume, time + .008);
      amp.gain.exponentialRampToValueAtTime(.0001, time + duration);
      voice.connect(amp).connect(output);
      voice.start(time);
      voice.stop(time + duration + .02);
    }

    function schedule(song) {
      const beat = 30 / song.bpm;
      if (next < ctx.currentTime) next = ctx.currentTime;
      while (next < ctx.currentTime + .12) {
        const i = step % song.lead.length;
        const n = song.lead[i];
        const root = song.roots[floor(i / 8)];
        if (n) {
          note(hz(n), beat * 1.65, song.wave === 'square' ? .042 : .12, song.wave, next);
          note(hz(n), beat * .96, .025, 'sine', next + beat * .75);
        }
        if (i % 2 === 0) {
          note(hz(root + (i % 8 === 6 ? 7 : 0)), beat * 1.75, .145, 'triangle', next);
          note(148, .128, .18, 'sine', next, 43);
        } else {
          note(hz(root + 19), beat * .77, .045, 'triangle', next);
          note(0, .035, .032, 'noise', next);
        }
        if (i % 4 === 2) note(0, .098, .067, 'noise', next);
        next += beat;
        step++;
      }
    }

    function stop() {
      clearInterval(beatTimer);
      if (engine) { engine.stop(); engine = null; }
      if (output) {
        output.gain.setTargetAtTime(0, ctx.currentTime, .012);
        output = null;
      }
    }

    function play(index, racing = false) {
      stop();
      if (!open()) return false;
      if (music[index].lead) {
        next = ctx.currentTime + .025;
        step = 0;
        schedule(music[index]);
        beatTimer = setInterval(() => schedule(music[index]), 70);
      }
      if (racing && prefs.effects) {
        engine = ctx.createOscillator();
        engine.type = 'triangle';
        engineGain = ctx.createGain();
        engineGain.gain.value = .012;
        engine.frequency.value = 40;
        engine.connect(engineGain).connect(output);
        engine.start();
      }
      return true;
    }

    function rev(speed) {
      if (!engine) return;
      const pitch = 46 + speed * 1.05 + (speed % 15) * 2.8;
      engine.frequency.setTargetAtTime(pitch, ctx.currentTime, .046);
      engineGain.gain.setTargetAtTime(speed > 1 ? .048 : .01, ctx.currentTime, .07);
    }

    function effect(kind, n) {
      if (!prefs.effects || !open()) return;
      if (kind === 'tick') note(493, .19, .17, 'triangle');
      if (kind === 'go') note(987, .36, .23, 'triangle');
      if (kind === 'fish') note(hz([84, 88, 91][(n - 1) % 3]), .17, .14, 'sine');
      if (kind === 'boost') note(190, .43, .115, 'triangle', ctx.currentTime, 1290);
      if (kind === 'bump') {
        note(165, .19, .19, 'triangle', ctx.currentTime, 53);
        note(0, .08, .095, 'noise');
      }
      if (kind === 'finish' || kind === 'lap') {
        const notes = kind === 'lap' ? [76, 79, 84] : [72, 76, 79, 84, 88, 91, 96];
        notes.forEach((pitch, i) => note(hz(pitch), .45, .15, 'triangle', ctx.currentTime + .081 * i));
      }
    }
    return { open, stop, play, effect, rev };
  })();

  // Garage and dialogs. Dynamic text is always inserted as text nodes.
  let panelName = '';
  let previewing = -1;
  let toastTimer;

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }
  function icon(name) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    const use = document.createElementNS(ns, 'use');
    use.setAttribute('href', '#i-' + name);
    svg.setAttribute('aria-hidden', 'true');
    svg.append(use);
    return svg;
  }
  function label(node, text) {
    node.setAttribute('aria-label', text);
    node.title = text;
  }
  function button(text, className, onClick) {
    const b = el('button', className, text);
    b.type = 'button';
    b.addEventListener('click', onClick);
    return b;
  }
  function row(key, value) {
    const line = el('div', 'row');
    line.append(el('span', '', key), el('strong', '', value));
    content.append(line);
  }
  function buttons(...list) {
    const group = el('div', 'buttons');
    group.append(...list);
    content.append(group);
  }
  function pressed(node, on) { node.setAttribute('aria-pressed', String(on)); }
  function options(key, list, onChange, render = value => value) {
    const group = el('div', 'choice-row');
    for (const value of list) {
      const b = button(render(value), 'choice', () => {
        prefs[key] = value;
        for (const other of group.children) pressed(other, other === b);
        onChange?.(value);
        changed();
      });
      pressed(b, prefs[key] === value);
      group.append(b);
    }
    content.append(group);
    return group;
  }
  function toggle(key, text, onChange) {
    const wrapper = el('label', 'toggle', text);
    const input = el('input');
    input.type = 'checkbox';
    input.checked = prefs[key];
    input.addEventListener('change', () => {
      onChange?.(input.checked);
      prefs[key] = input.checked;
      changed();
    });
    wrapper.append(input);
    content.append(wrapper);
  }
  function toast(message) {
    clearTimeout(toastTimer);
    $('toast').hidden = false;
    $('toast').textContent = message;
    toastTimer = setTimeout(() => { $('toast').hidden = true; }, 3200);
  }
  function showSaveStatus() {
    const msg = storageState === 'failed' ? tr('存档暂不可用，本次成绩只保留到关闭窗口。', 'Storage unavailable. Results last until this window closes.')
      : storageState === 'memory' ? tr('当前为独立预览，关闭窗口后成绩会消失。', 'Standalone preview. Results last until you close the window.') : '';
    if (!msg) return;
    if (panel.open) {
      if (!$('save-note')) {
        const note = el('p', 'center', msg);
        note.id = 'save-note';
        content.append(note);
      }
    } else toast(msg);
  }

  function showPanel(kind, title) {
    panelName = kind;
    content.replaceChildren();
    $('panel-title').textContent = title;
    $('close').hidden = kind === 'result';
    if (!panel.open) panel.showModal();
    panel.scrollTop = 0;
  }
  function hidePanel() {
    if (panelName === 'music') {
      audio.stop();
      previewing = -1;
    }
    panelName = '';
    refreshChooser = null;
    panel.close();
  }
  function dismiss() {
    if (panelName === 'pause') resume();
    else if (panelName === 'result') returnHome();
    else if (panelName === 'erase') showRecords();
    else hidePanel();
  }

  function raceType(solo, n) {
    return solo ? tr('计时赛', 'Time trial')
      : tr('竞速赛 · ' + n + ' 圈', 'Race · ' + n + (n === 1 ? ' lap' : ' laps'));
  }

  function syncGarage() {
    $('car-name').textContent = nameOf(cars[prefs.car]);
    $('car-type').textContent = tr(...cars[prefs.car].type);
    label($('car'), tr('选择赛车与车手', 'Choose kart and cat') + ' · ' + nameOf(cars[prefs.car]));
    const driver = selectedPet();
    const waiting = prefs.usePet && petState === 'loading';
    const title = driverName(prefs.cat, driver);
    const status = waiting ? tr('桌宠上车中…', 'Loading pet…')
      : prefs.usePet && petState === 'error' ? tr('重试桌宠实拍', 'Retry pet photo')
      : driver ? title + ' · ' + driver.mode : title;
    label($('driver'), tr('更换车手', 'Choose driver') + ' · ' + title);
    $('driver-name').textContent = status;
    $('driver-tag').hidden = !hasCamera;
    label($('driver-tag'), tr('选择车手', 'Choose driver') + ' · ' + status);
    $('start').disabled = waiting;
    $('mode-name').textContent = raceType(prefs.trial, laps());
    $('song-name').textContent = nameOf(music[prefs.song]);
    $('best').textContent = shortTime(records[currentKey()]?.ms);
    $('mute').replaceChildren(icon(prefs.mute ? 'muted' : 'sound'));
    label($('mute'), prefs.mute ? tr('打开声音', 'Unmute') : tr('静音', 'Mute'));
    pressed($('mute'), prefs.mute);
    trackButtons.forEach((b, i) => pressed(b, i === prefs.track));
  }

  function changed(redraw = false) {
    syncGarage();
    if (redraw && !garage.hidden) showroom();
    save();
  }

  function initGarage() {
    document.documentElement.lang = english ? 'en' : 'zh-CN';
    for (const node of document.querySelectorAll('[data-label]')) label(node, tr(...node.dataset.label.split('|')));
    if (english) {
      for (const node of document.querySelectorAll('[data-en]')) node.textContent = node.dataset.en;
    }
    trackButtons.forEach((b, id) => {
      const track = tracks[id];
      const difficulty = tr(['入门', '进阶', '挑战'][id], ['Easy', 'Medium', 'Hard'][id]);
      label(b, nameOf(track) + ' · ' + track.length + ' m · ' + difficulty);
      const check = el('span', 'check');
      check.append(icon('check'));
      const title = el('span', 'track-title', nameOf(track));
      const rating = el('span', 'rating');
      for (let n = 0; n < 3; n++) rating.append(el('i', n > id ? 'empty' : ''));
      title.append(rating);
      b.append(check, title);
      b.onclick = () => {
        prefs.track = id;
        changed(true);
      };
    });
    for (const [id, dir] of [['prev', -1], ['next', 1]]) {
      $(id).onclick = () => {
        prefs.car = wrap(prefs.car + dir, cars.length);
        changed(true);
      };
    }
    $('mute').onclick = () => {
      prefs.mute = !prefs.mute;
      if (prefs.mute) audio.stop();
      else audio.effect('tick');
      changed();
    };
    $('car').onclick = $('driver').onclick = chooseDriver;
    $('driver-tag').onclick = () => {
      if (prefs.usePet && petState === 'error') loadPet();
      else chooseDriver();
    };
    $('music').onclick = chooseMusic;
    $('mode').onclick = configure;
    $('records').onclick = showRecords;
    $('help').onclick = instructions;
    $('start').onclick = start;
    $('pause').onclick = pause;
    $('close').onclick = dismiss;
    panel.addEventListener('cancel', e => {
      e.preventDefault();
      dismiss();
    });
    syncGarage();
    drawGarage();
  }

  function chooseDriver() {
    showPanel('driver', tr('赛车与车手', 'Karts and drivers'));
    const details = el('p', 'center');
    function updateDetails() {
      const car = cars[prefs.car];
      const type = tr(...car.type);
      const extra = [
        tr('起步、过弯和极速均衡', 'Balanced handling'),
        tr('转向更快，每条小鱼多充 3%', 'Quick turns, +3% per fish'),
        tr('直道最快，入弯记得减速', 'Fast on straights, brake early')
      ];
      details.textContent = type + ' · ' + round(car.top * 3.6) + ' km/h · ' + extra[prefs.car];
    }
    function refresh() {
      for (const [i, b] of [...carOptions.children].entries()) {
        const { c, w, h } = surface(b.querySelector('canvas'));
        const k = Math.min(w / 485, h / 333);
        at(c, w / 2 - 242 * k, (h - k * 330) / 2, k, () => showcase(c, i, prefs.cat, false));
      }
      for (const [i, b] of [...catOptions.children].entries()) {
        pressed(b, !selectedPet() && i === prefs.cat);
        const { c, w, h } = surface(b.querySelector('canvas'));
        const k = Math.min(w / 210, h / 170);
        at(c, w / 2, h * .59, k, () => catHead(c, i));
      }
      const waiting = petState === 'loading';
      pressed(petButton, !!selectedPet());
      petButton.disabled = !pet;
      refreshButton.disabled = waiting;
      petName.textContent = pet?.name || petTitle();
      petStatus.textContent = pet ? pet.mode + (selectedPet() ? tr(' · 已上车', ' · Driving') : tr(' · 点此上车', ' · Pick driver'))
        : waiting ? tr('正在实拍…', 'Taking photo…') : hasCamera ? tr('暂时无法实拍', 'Photo unavailable') : tr('需要 KuroCat 客户端', 'Requires KuroCat');
      thumbnail.hidden = !pet;
      placeholder.toggleAttribute('hidden', !!pet);
      if (pet) {
        const { c, w, h } = surface(thumbnail);
        const k = Math.min(w / 242, h / 184);
        c.drawImage(pet.portrait, 0, 0, 504, 360, w / 2 - 126 * k, 0, 252 * k, 180 * k);
      }
      updateDetails();
      showroom();
    }
    const carOptions = options('car', [0, 1, 2], refresh, i => nameOf(cars[i]));
    content.append(details, el('h3', 'pet-heading', tr('选择车手', 'Choose your cat')));
    const petRow = el('div', 'pet-row');
    const petButton = button('', 'choice pet-choice', () => {
      prefs.usePet = true;
      changed();
      refresh();
    });
    const thumbnail = el('canvas');
    const placeholder = icon('paw');
    const petLabel = el('span', 'pet-label');
    const petName = el('b');
    const petStatus = el('small');
    petStatus.setAttribute('aria-live', 'polite');
    petLabel.append(petName, petStatus);
    petButton.append(thumbnail, placeholder, petLabel);
    const refreshButton = button(tr('重新实拍', 'Refresh'), 'link', () => loadPet());
    refreshButton.hidden = !hasCamera;
    petRow.append(petButton, refreshButton);
    const hint = hasCamera
      ? tr('在 KuroCat 中切换内置猫或自定义猫，车库会跟着更新。', 'Switch built-in or custom cats in KuroCat to update this garage.')
      : tr('在 KuroCat 中打开技能，就能让你的内置猫或自定义猫上车。', 'Open the skill in KuroCat to race your own built-in or custom cat.');
    content.append(petRow, el('p', 'pet-hint', hint));
    const catOptions = options('cat', [0, 1, 2, 3], () => {
      prefs.usePet = false;
      refresh();
    }, i => nameOf(cats[i]));
    for (const b of [...carOptions.children, ...catOptions.children]) b.prepend(el('canvas'));
    for (const b of catOptions.children) b.classList.add('driver');
    buttons(button(tr('准备好了', 'Ready'), 'primary', hidePanel));
    content.lastElementChild.classList.add('driver-ready');
    refreshChooser = refresh;
    if (petState === 'idle') loadPet();
    else refresh();
  }

  function configure() {
    showPanel('mode', tr('比赛设置', 'Race setup'));
    const description = el('p');
    function changeMode() {
      description.textContent = prefs.trial
        ? tr('单人跑一圈，挑战自己在这条赛道的最佳时间。', 'One solo lap against your personal best on this track.')
        : tr('和五位猫咪车手同时出发，第一个冲线获胜。', 'Start alongside five cats. Cross the line first to win.');
      lapsTitle.hidden = lapChoices.hidden = prefs.trial;
      ghostOption.hidden = !prefs.trial;
    }
    options('trial', [false, true], changeMode, solo => solo ? tr('计时赛', 'Time trial') : tr('竞速赛', 'Race'));
    const lapsTitle = el('h3', '', tr('比赛圈数', 'Race length'));
    content.append(description, lapsTitle);
    const lapChoices = options('laps', [1, 2, 3], null, n => tr(n + ' 圈', n + (n === 1 ? ' lap' : ' laps')));
    toggle('ghost', tr('显示这条赛道的个人最佳影车', 'Show my best ghost on this track'));
    const ghostOption = content.lastElementChild;
    toggle('auto', tr('自动油门（关闭后按住 ↑ 或 W 加速）', 'Auto gas (hold ↑ or W if off)'));
    if (api?.dock?.set || api?.bubble?.show) {
      toggle('desktop', tr('猫旁比赛进度和冲线气泡', 'Desktop race progress and finish bubble'), on => {
        if (!on) clearDesktop();
      });
    }
    buttons(button(tr('完成', 'Done'), 'primary', hidePanel));
    changeMode();
  }

  function chooseMusic() {
    showPanel('music', tr('比赛配乐', 'Race soundtrack'));
    const picks = [], play = [];
    const note = el('p');
    function update() {
      picks.forEach((b, i) => {
        pressed(b, i === prefs.song);
        b.lastElementChild.style.visibility = i === prefs.song ? 'visible' : 'hidden';
      });
      play.forEach((b, i) => {
        const active = i === previewing;
        b.replaceChildren(icon(active ? 'pause' : 'play'));
        pressed(b, active);
        label(b, (active ? tr('停止试听', 'Stop') : tr('试听', 'Preview')) + ' · ' + nameOf(music[i]));
      });
      note.textContent = prefs.mute ? tr('当前已静音。试听会打开声音。', 'Muted. Previewing turns sound on.') : '';
    }
    music.forEach((song, i) => {
      const line = el('div', 'tune');
      const pick = button('', 'choose', () => {
        prefs.song = i;
        if (previewing !== i) {
          audio.stop();
          previewing = -1;
        }
        changed();
        update();
      });
      pick.append(icon(song.lead ? 'music' : 'muted'), el('span', '', nameOf(song)), icon('check'));
      if (song.lead) pick.insertBefore(el('small', '', song.bpm + ' bpm'), pick.lastChild);
      picks.push(pick);
      line.append(pick);
      if (song.lead) {
        const listen = button('', 'round', () => {
          if (previewing === i) {
            previewing = -1;
            audio.stop();
          } else {
            prefs.mute = false;
            changed();
            previewing = audio.play(i) ? i : -1;
          }
          update();
          if (!window.AudioContext) note.textContent = tr('当前环境不支持音频。', 'Audio is unavailable here.');
        });
        play.push(listen);
        line.append(listen);
      }
      content.append(line);
    });
    toggle('effects', tr('引擎与比赛音效', 'Engine and race effects'));
    content.append(note);
    buttons(button(tr('完成', 'Done'), 'primary', hidePanel));
    update();
  }

  function instructions() {
    showPanel('help', tr('驾驶指南', 'How to race'));
    content.append(el('p', '', tr('在 KuroCat 中切换内置或自定义猫咪，车库会自动更新。点猫咪或车名可重新实拍、换车手和赛车。发车后，换猫会在下一场生效。',
      'Switch built-in or custom cats in KuroCat. Tap the cat or kart name to refresh the photo, pick a driver or change karts. Mid-race switches apply to the next run.')));
    row(tr('左右转向', 'Steer'), '← →  /  A D');
    row(tr('手动油门 / 刹车', 'Gas / Brake'), '↑ ↓  /  W S');
    row(tr('冲刺 / 暂停', 'Boost / Pause'), tr('空格 / Esc 或 P', 'Space / Esc or P'));
    content.append(el('p', '', tr('默认自动加速。也可按住屏幕上的方向键和踏板。离开窗口会暂停比赛。',
      'Auto gas is on by default. Hold the on-screen arrows and pedals to drive. Losing focus pauses the race.')));
    content.append(el('h3', '', tr('出弯时冲刺', 'Boost out of corners')));
    content.append(el('p', '', tr('金色小鱼补充能量，每次冲刺消耗半管。蓝色箭头会免费加速。高速入弯容易滑出路肩，碰车和压草地都会减速。',
      'Gold fish recharge your gauge. Each boost costs half. Blue arrows give free speed. Brake into tight turns to avoid sliding onto the grass or hitting other karts.')));
    content.append(el('p', '', tr('高速时顺弯转向并轻踩刹车，保持漂移四分之一秒以上，松开可回充能量。计时赛的绿色负秒差表示领先影车。',
      'Steer into a fast turn and brake for at least a quarter second to recharge on release. In time trials a negative gap means you are ahead of your ghost.')));
    buttons(button(tr('知道了', 'Got it'), 'primary', hidePanel));
  }

  function showRecords() {
    showPanel('records', tr('我的战绩', 'My records'));
    const board = el('div');
    function render(isHistory) {
      board.replaceChildren();
      const list = isHistory ? recent : Object.values(records).sort((a, b) =>
        a.track - b.track || Number(a.trial) - Number(b.trial) || a.laps - b.laps);
      if (!list.length) {
        board.append(el('p', 'center', tr('还没有成绩，跑完第一场比赛就会出现在这里。', 'Finish your first race to see it here.')));
      }
      for (const entry of list) {
        const { track, car, cat, rank, trial, laps, ms } = entry;
        const li = el('div', 'record');
        const info = el('div', '', nameOf(tracks[track]) + ' · ' + raceType(trial, laps));
        info.append(el('small', '', nameOf(cars[car]) + ' / ' + driverName(cat)));
        li.append(info, el('b', '', shortTime(ms)), el('span', 'rank' + (rank === 1 ? ' win' : ''),
          trial ? tr('单人', 'Solo') : '#' + rank));
        board.append(li);
      }
    }
    const best = button(tr('个人最佳', 'Bests'), 'choice', () => tab(false));
    const history = button(tr('最近 12 场', 'Last 12'), 'choice', () => tab(true));
    const tabs = el('div', 'choice-row');
    tabs.append(best, history);
    content.append(tabs, board);
    function tab(isHistory) {
      pressed(best, !isHistory);
      pressed(history, isHistory);
      render(isHistory);
      panel.scrollTop = 0;
    }
    tab(false);
    if (recent.length || Object.keys(records).length) {
      content.append(button(tr('清空比赛记录', 'Clear race data'), 'link danger', () => {
        showPanel('erase', tr('清空比赛记录？', 'Clear race data?'));
        content.append(el('p', '', tr('将删除本技能的全部成绩和最佳影车。保留赛车、配乐和驾驶设置。此操作无法撤销。',
          'All results and ghosts will be erased. Your preferences stay. This cannot be undone.')));
        buttons(button(tr('取消', 'Cancel'), 'secondary', showRecords),
          button(tr('确认清空', 'Clear all'), 'primary', () => {
            recent.length = 0;
            for (const k of Object.keys(records)) delete records[k];
            changed();
            showRecords();
          }));
        content.querySelector('button').focus();
      }));
    }
    showSaveStatus();
  }

  function finish() {
    const r = race;
    clearInput();
    audio.stop();
    audio.effect('finish');
    if (prefs.desktop) desktopCall('dock', 'clear');
    const entry = {
      track: prefs.track, car: r.carId, cat: r.catId, laps: laps(), trial: prefs.trial,
      ms: round(r.elapsed * 1000), rank: r.rank
    };
    const key = currentKey();
    const previous = records[key];
    const valid = entry.ms <= maxTime;
    const best = valid && (!previous || entry.ms < previous.ms);
    if (valid) {
      if (best) {
        records[key] = prefs.trial ? { ...entry, ghost: r.samples } : entry;
      }
      recent.unshift(entry);
      recent.length = Math.min(recent.length, 12);
      save();
    }
    const title = prefs.trial ? tr('计时完成', 'Time trial complete')
      : r.rank === 1 ? tr('冠军到站！', 'First place!') : tr('冲线！第 ' + r.rank + ' 名', 'Finished · #' + r.rank);
    const course = nameOf(r.track) + ' · ' + raceType(prefs.trial, laps());
    if (prefs.desktop) {
      desktopCall('bubble', 'show', {
        title: tr('猫眯赛车', 'Meow Racers') + ' · ' + title,
        sub: nameOf(r.track) + '  ' + shortTime(entry.ms) + (best ? tr(' · 个人最佳', ' · Personal best') : ''),
        icon: '🏁', actionLabel: tr('查看战绩', 'See result'), accent: best ? 'amber' : 'sky', ttlMs: 6500
      });
    }
    showPanel('result', title);
    const art = el('canvas', 'finish-art');
    const sub = el('p', 'center', course);
    const time = el('div', 'result-time', shortTime(entry.ms));
    const ribbon = el('div', 'center');
    if (best) ribbon.append(el('span', 'new-best', previous ? tr('刷新纪录', 'New record') : tr('首次完赛', 'First finish')));
    if (previous) {
      const diff = (entry.ms - previous.ms) / 1000;
      ribbon.append(el('span', '', '  ' + tr('与原纪录相差 ', 'vs best ') + (diff > 0 ? '+' : '') + diff.toFixed(3) + ' s'));
    }
    const splits = el('div', 'result-laps');
    if (r.lapTimes.length > 1) {
      r.lapTimes.forEach((ms, i) => splits.append(el('span', '', tr('第 ' + (i+1) + ' 圈 ', 'Lap ' + (i+1) + ' ') + shortTime(ms))));
    }
    content.append(art, sub, time, ribbon, splits);
    content.append(el('p', 'center result-driver', driverName(r.catId, r.driver) + ' · ' + nameOf(cars[r.carId]) + ' · ' + tr('小鱼 × ', 'Fish × ') + r.fish));
    if (!valid) content.append(el('p', 'center', tr('赛程超过 24 小时，未保存。', 'Runs longer than 24 hours are not saved.')));
    buttons(button(tr('回到车库', 'Garage'), 'secondary', returnHome), button(tr('再跑一场', 'Race again'), 'primary', start));
    const { c, w, h } = surface(art);
    const k = Math.min(h / 348, w * .8 / 480);
    for (let i = 0; i < 34; i++) {
      const x = (.5 + .47 * sin(i * 71)) * w;
      const y = (.5 + .4 * cos(i * 31)) * h;
      if (abs(x - w / 2) < k * 190) continue;
      const color = ['#18aed6', '#ffc02a', '#ff5561', '#9263eb'][i % 4];
      if (i % 3 === 0) star(c, x, y, 7, color);
      else line(c, color, 4, x, y, x + 6 * sin(i), y + 7 * cos(i));
    }
    at(c, w / 2 - 240 * k, 3, k, () => showcase(c, r.carId, r.catId, false, r.driver, true));
    content.querySelector('.primary').focus({ preventScroll: true });
    showSaveStatus();
  }

  // Race lifecycle. Only controls held right now exist in memory.
  const pedals = [...document.querySelectorAll('[data-control]')];
  const controlSources = new Map();
  const bindings = new Map([
    ['ArrowLeft', 'left'], ['KeyA', 'left'], ['ArrowRight', 'right'], ['KeyD', 'right'],
    ['ArrowUp', 'gas'], ['KeyW', 'gas'], ['ArrowDown', 'brake'], ['KeyS', 'brake'],
    ['Space', 'boost']
  ]);
  const active = () => race && !race.done && !race.paused && !panel.open;
  function syncControls() {
    const actions = new Set(controlSources.values());
    for (const key of Object.keys(inputs)) inputs[key] = actions.has(key);
    for (const b of pedals) b.classList.toggle('held', actions.has(b.dataset.control));
  }
  function clearInput() {
    controlSources.clear();
    syncControls();
  }
  function press(source, action) {
    if (!active()) return;
    controlSources.set(source, action);
    syncControls();
    if (action === 'boost') boost();
  }
  function release(source) {
    if (controlSources.delete(source)) syncControls();
  }
  for (const b of pedals) {
    b.addEventListener('pointerdown', e => {
      if (!active() || e.button !== 0) return;
      e.preventDefault();
      b.setPointerCapture(e.pointerId);
      press(e.pointerId, b.dataset.control);
    });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      b.addEventListener(type, e => release(e.pointerId));
    }
    b.addEventListener('contextmenu', e => e.preventDefault());
    b.addEventListener('click', e => {
      if (e.detail === 0 && b.dataset.control === 'boost' && active()) boost();
    });
  }
  window.addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.isComposing) return;
    if (e.code === 'KeyP' && panelName === 'pause' && !e.repeat) {
      e.preventDefault();
      resume();
      return;
    }
    if (!active()) return;
    if (e.code === 'Escape' || e.code === 'KeyP') {
      e.preventDefault();
      if (!e.repeat) pause();
      return;
    }
    const action = bindings.get(e.code);
    if (!action) return;
    e.preventDefault();
    if (!e.repeat) press('key-' + action + (e.code.startsWith('Arrow') ? '-arrow' : ''), action);
  });
  window.addEventListener('keyup', e => {
    const action = bindings.get(e.code);
    if (action) release('key-' + action + (e.code.startsWith('Arrow') ? '-arrow' : ''));
  });

  let frameId = 0;
  let previousFrame = 0;
  let accumulator = 0;
  function frame(now) {
    if (!active()) return;
    const delta = Math.max(0, (now - previousFrame) / 1000);
    previousFrame = now;
    if (delta > 1 || document.hidden) {
      pause();
      return;
    }
    accumulator += delta;
    while (accumulator >= STEP && !race.done) {
      if (race.countdown > 0) {
        const before = Math.ceil(race.countdown);
        race.countdown = Math.max(0, race.countdown - STEP);
        if (race.countdown < 1e-8) {
          race.countdown = 0;
          audio.play(prefs.song, true);
          audio.effect('go');
        } else if (Math.ceil(race.countdown) < before) audio.effect('tick');
      } else drive(race, STEP);
      accumulator -= STEP;
    }
    audio.rev(race.v);
    paintRace();
    updateHud();
    if (race.done) finish();
    else {
      publishProgress();
      frameId = requestAnimationFrame(frame);
    }
  }

  function run() {
    game.focus({ preventScroll: true });
    previousFrame = performance.now();
    frameId = requestAnimationFrame(frame);
  }

  function start() {
    if (prefs.usePet && petState === 'loading') {
      if (race) returnHome();
      return;
    }
    cancelAnimationFrame(frameId);
    hidePanel();
    clearInput();
    clearDesktop();
    $('toast').hidden = true;
    garage.hidden = true;
    game.hidden = false;
    game.classList.toggle('manual', !prefs.auto);
    label($('delta'), tr('与个人最佳影车的差距，负数表示领先', 'Gap to personal best. Negative means ahead.'));
    label($('fish-count'), tr('收集的小鱼', 'Fish collected'));
    document.querySelector('[data-control="gas"]').hidden = prefs.auto;
    $('place').replaceChildren();
    if (prefs.trial) $('place').append(icon('timer'));
    audio.stop();
    audio.open();
    audio.effect('tick');
    race = makeRace();
    accumulator = 0;
    prepareArtwork(prefs.track);
    roadView = surface($('road'), 1.75);
    paintRace();
    updateHud();
    run();
  }

  function pause() {
    if (!active()) return;
    cancelAnimationFrame(frameId);
    race.paused = true;
    audio.stop();
    clearInput();
    publishProgress(true);
    showPanel('pause', tr('比赛暂停', 'Paused'));
    row(nameOf(race.track), raceType(prefs.trial, laps()));
    row(tr('当前用时', 'Elapsed'), shortTime(race.elapsed * 1000));
    toggle('mute', tr('静音', 'Mute'));
    buttons(button(tr('继续比赛', 'Resume'), 'primary', resume));
    buttons(button(tr('回到车库', 'Garage'), 'secondary', returnHome),
      button(tr('重新开始', 'Restart'), 'secondary', start));
    content.append(el('p', 'center', tr('未完赛的成绩不会保存。', 'Unfinished races are not saved.')));
    content.querySelector('.primary').focus({ preventScroll: true });
  }

  function resume() {
    if (!race?.paused || document.hidden) return;
    hidePanel();
    race.paused = false;
    if (race.countdown <= 0) audio.play(prefs.song, true);
    else audio.open();
    publishProgress(true);
    run();
  }

  function returnHome() {
    cancelAnimationFrame(frameId);
    hidePanel();
    clearDesktop();
    audio.stop();
    clearInput();
    race = null;
    props.clear();
    panorama = null;
    roadView = null;
    game.hidden = true;
    garage.hidden = false;
    syncGarage();
    drawGarage();
    $('start').focus({ preventScroll: true });
  }

  function loseFocus() {
    if (active()) pause();
    else if (panelName === 'music' && previewing >= 0) {
      audio.stop();
      previewing = -1;
      chooseMusic();
    } else audio.stop();
    clearInput();
  }
  window.addEventListener('blur', loseFocus);
  document.addEventListener('visibilitychange', () => { if (document.hidden) loseFocus(); });
  window.addEventListener('pagehide', () => {
    loseFocus();
    clearDesktop();
  });
  window.addEventListener('resize', () => {
    if (!garage.hidden) {
      drawGarage();
      if (panelName === 'driver') refreshChooser?.();
    } else if (race) {
      roadView = surface($('road'), 1.75);
      paintRace();
    }
  });

  async function boot() {
    garage.inert = true;
    storageState = 'memory';
    let meta;
    if (api?.ready) {
      try {
        const init = await withTimeout(api.ready(), 2400);
        meta = init?.petMeta;
        english = Boolean(init?.locale && !/^zh/i.test(init.locale));
        restore(await withTimeout(api.storage.get(storageKey), 2400));
        storageState = 'ready';
      } catch {
        // A failed read must never lead to overwriting a previous save.
        storageState = 'failed';
      }
    }
    initGarage();
    if (hasCamera) {
      api.on?.('pet-changed', petChanged);
      if (prefs.usePet) loadPet(meta);
    }
    // Idle garages are event-driven apart from a short, infrequent blink.
    setInterval(() => {
      if (race || panel.open || document.hidden || reduced.matches) return;
      if (selectedPet() && !pet.happy) return;
      blinking = true;
      showroom();
      setTimeout(() => {
        blinking = false;
        if (!garage.hidden) showroom();
      }, selectedPet() ? 580 : 125);
    }, 5400);
    garage.inert = false;
    if (storageState === 'failed') showSaveStatus();
  }
  boot();
})();
