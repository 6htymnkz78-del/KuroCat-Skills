'use strict';

const W = 1440,
  H = 810,
  pi = Math.PI,
  sin = Math.sin,
  cos = Math.cos,
  TAU = pi * 2;
const $ = (id) => document.getElementById(id);
const screen = $('scene'),
  ctx = screen.getContext('2d');
let c,
  seed = 1877;
function rnd() {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
  return seed / 4294967296;
}
function rect(x, y, w, h, f) {
  c.fillStyle = f;
  c.fillRect(x, y, w, h);
}
function path(d, f, s, w = 1) {
  const p = new Path2D(d);
  if (f) {
    c.fillStyle = f;
    c.fill(p);
  }
  if (s) {
    c.lineWidth = w;
    c.strokeStyle = s;
    c.stroke(p);
  }
}
function oval(x, y, w, h, f) {
  c.beginPath();
  c.ellipse(x, y, w, h, 0, 0, TAU);
  c.fillStyle = f;
  c.fill();
}
function grad(x, y, u, v, ...cols) {
  let g = c.createLinearGradient(x, y, u, v);
  cols.forEach((k, i) => g.addColorStop(i / (cols.length - 1), k));
  return g;
}
function halo(x, y, w, h, col, alpha = 1) {
  c.save();
  c.translate(x, y);
  c.scale(w, h);
  let g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
  g.addColorStop(0, col);
  g.addColorStop(1, col.slice(0, 7) + '00');
  c.globalAlpha *= alpha;
  rect(-1, -1, 2, 2, g);
  c.restore();
}
function star(x, y, s, k) {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  path('M0 -1 Q.06 -.08 .78 0 Q.06 .09 0 1 Q-.06 .09 -.78 0 Q-.06 -.08 0 -1', k);
  c.restore();
}
function ring(x, y, w, h, ink, l = 1, a = 0, b = TAU) {
  c.beginPath();
  c.ellipse(x, y, w, h, 0, a, b);
  c.lineWidth = l;
  c.strokeStyle = ink;
  c.stroke();
}

const pitches = [
  53, 55, 57, 60, 62, 65, 67, 69, 72, 74, 76, 77, 79, 81, 84, 86, 89, 91, 93, 96, 36, 38, 41, 43, 45, 48,
  50,
];
const thirds = pitches.map((n) => ([0, 5, 7].includes(n % 12) ? 4 : 3));

const keys = '1234567890QWERTYUIOPASDFGHJ';
const noteName = (midi) =>
  ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'][midi % 12] +
  (Math.floor(midi / 12) - 1);

// Each slot is half a beat. A dash lets the previous strike ring.
// The second line supplies one bass bell per bar, with dots for silence.
function piece(title, bpm, melody, bass) {
  const events = [];
  const unit = 30 / bpm;
  const slots = melody.replace(/\s/g, '');
  for (let i = 0; i < slots.length; i++) {
    const notes = [];
    if (keys.includes(slots[i])) notes.push(pitches[keys.indexOf(slots[i])]);
    if (i % 8 === 0 && keys.includes(bass[i / 8])) {
      notes.push(pitches[keys.indexOf(bass[i / 8])] - 12);
    }
    if (notes.length) {
      events.push({ at: i * unit, notes, strength: i % 4 === 0 ? 1 : 0.76 });
      if (i % 16 === 0 && notes[0] >= 65 && slots[i + 1] === '-') {
        events.push({ at: (i + 1) * unit, notes: [notes[0] + 12], strength: 0.48 });
      }
    }
  }
  return { title, bpm, events, duration: slots.length * unit };
}

const songs = [
  piece(
    '云水谣',
    76,
    [
      '1---4-5- 6---54-- 3-2-1-23 4-------',
      '5-6-87-6 5---4-3- 2-34-2-- 1-------',
      '4-56-8-9 0---98-- 7-6-54-5 6---4---',
      '5-6-87-6 5---4-3- 2-34-2-- 1-------',
    ].join(''),
    '.14.124.1423144.',
  ),
  piece(
    '踏歌行',
    112,
    [
      '4-456-54 3-231--- 2-234-32 1-3-4---',
      '5-568-65 4-345--- 6-878-65 4---3-2-',
      '1-234-56 7-678--- 9-908-67 5-6-4---',
      '4-456-54 3-231--- 2-345-32 1-------',
      '6-568-65 4-345--- 6-878-65 4---3-2-',
      '1-234-56 7-678--- 9-875-42 6-------',
    ].join(''),
    '141.2131124114112131.241',
  ),
  piece(
    '月下听泉',
    60,
    [
      '1------- 4---3--- 2-3-5--- 4-------',
      '6---8-7- 6-5-4--- 3---2-34 5-------',
      '8---9-0- 9-8-7--- 6-54-3-- 2-------',
      '4-5-6--- 3---4-2- 1---4--- 6-------',
    ].join(''),
    '...1124.414.1211',
  ),
];

// Modal synthesis. Each bell has two strike points. A side strike
// favors the upper mode of each pair while the other still resonates.
const samples = new Map();
let audio, master;
function synth(index, side) {
  const rate = 24000;
  const base = 440 * 2 ** ((pitches[index] - 69) / 12);
  const pair = 2 ** (thirds[index] / 12);
  const life = Math.min(1.72, (255 / base) ** 0.55);
  // The higher bells have closer partial pairs and a much shorter tail.
  // Interpolate toward the reported spectrum of replica 1_T_2.
  const bright = Math.min(1, Math.max(0, (base - 330) / 1060));
  const blend = (low, high) => low + (high - low) * bright;
  const buffer = audio.createBuffer(1, Math.ceil(rate * 3.6 * life), rate);
  const wave = buffer.getChannelData(0);
  // Ratio, front gain, side gain, amplitude time constant in seconds.
  const modes = [
    [1, 1, 0.14, 0.49],
    [pair, 0.1, 1, 0.42],
    [blend(2.08, 2521 / 1391), 0.49, 0.09, 0.3],
    [blend(2.56, 2902 / 1391), 0.07, 0.51, 0.24],
    [blend(3.19, 3828 / 1391), 0.38, 0.11, 0.17],
    [blend(3.73, 4049 / 1391), 0.09, 0.32, 0.14],
    [4.61, 0.19, 0.12, 0.11],
    [5.38, 0.12, 0.2, 0.09],
    [6.94, 0.11, 0.1, 0.065],
    [8.32, 0.09, 0.08, 0.046],
    [10.55, 0.055, 0.06, 0.027],
    [(side ? pair : 1) + 1.6 / base, 0.19, 0.19, 0.38],
    [12.19, 0.06, 0.05, 0.035],
    [14.73, 0.06, 0.07, 0.028],
    [17.07, 0.04, 0.03, 0.021],
  ];
  for (const [ratio, front, off, decay] of modes) {
    const hz = base * ratio;
    if (hz > 5500) continue;
    const step = (2 * Math.PI * hz) / rate;
    const damp = Math.exp(-1 / (rate * life * decay));
    const coeff = 2 * Math.cos(step) * damp;
    let last = 0;
    let current = (Math.sin(step) * (side ? off : front)) / (1 + (hz / 4400) ** 4);
    for (let i = 0; i < Math.min(wave.length, rate * life * decay * 9); i++) {
      wave[i] += current;
      const next = coeff * current - damp * damp * last;
      last = current;
      current = next;
    }
  }
  let wood = 0;
  for (let i = 0; i < wave.length; i++) {
    if (i < 1200) {
      wood = 0.75 * wood + 0.25 * (Math.random() * 2 - 1);
      wave[i] += (0.56 * wood + 0.16 * Math.sin(i * (index >= 20 ? 0.15 : 0.31))) * Math.exp(-i / 161);
    }
    wave[i] *= 0.33 * Math.min(1, i / 38, (wave.length - i) / 1200);
  }
  // Two weak, filtered early reflections retain the short bronze attack.
  for (const delay of [713, 1187]) {
    for (let i = wave.length - 1; i > delay; i--) {
      wave[i] += 0.043 * (wave[i - delay] + wave[i - delay - 1]);
    }
  }
  return buffer;
}

function unlock() {
  try {
    if (!audio) {
      audio = new AudioContext();
      master = audio.createGain();
      master.gain.value = $('volume').value / 100;
      const limiter = audio.createDynamicsCompressor();
      limiter.threshold.value = -12;
      limiter.knee.value = 9;
      limiter.ratio.value = 8;
      limiter.attack.value = 0.002;
      master.connect(limiter).connect(audio.destination);
    }
    if (audio.state !== 'running') audio.resume().catch(() => hint('请点击乐台恢复声音'));
    return true;
  } catch {
    hint('当前环境无法启动音频，请在支持 Web Audio 的客户端打开');
    return false;
  }
}

const voices = new Set();
function strike(index, side, midi, when, strength) {
  const key = index + (side ? pitches.length : 0);
  if (!samples.has(key)) samples.set(key, synth(index, side));
  const source = audio.createBufferSource();
  source.buffer = samples.get(key);
  const root = pitches[index] + (side ? thirds[index] : 0);
  source.playbackRate.value = 2 ** ((midi - root) / 12);
  const gain = audio.createGain();
  gain.gain.value = strength;
  const pan = audio.createStereoPanner();
  pan.pan.value = (bells[index].x / 720 - 1) * 0.52;
  source.connect(gain).connect(pan).connect(master);
  voices.add(source);
  source.onended = () => voices.delete(source);
  source.start(when);
}

function resolveNote(midi) {
  let index = 0;
  let side = false;
  let best = Infinity;
  for (let i = 0; i < pitches.length; i++) {
    for (const offset of [0, thirds[i]]) {
      const delta = Math.abs(pitches[i] + offset - midi) + (offset ? 0.1 : 0);
      if (delta < best) {
        best = delta;
        index = i;
        side = offset !== 0;
      }
    }
  }
  return { index, side, midi };
}

ctx.scale(1.5, 1.5);
let dirty = true,
  last = 0,
  fadeTimer;
const reduced = matchMedia('(prefers-reduced-motion:reduce)').matches;
// The drawing is a single plate. Each tapered bell gets its own local hit region.
const anchors = [
  [10, 119, 797, 57],
  [9, 194, 774, 63],
  [8, 272, 746, 70],
  [0, 357, 718, 77],
  [2, 450, 690, 87],
  [3, 557, 657, 101],
  [11, 1132, 375, 54],
  [7, 1204, 346, 61],
  [6, 1279, 319, 70],
  [1, 1366, 286, 83],
  [4, 1466, 247, 94],
  [5, 1586, 207, 114],
];
const physical = anchors.map(([i, x, y, w]) => ({
  i,
  x: (x * W) / 1672,
  y: (y * H) / 941,
  w: (w * W) / 1672,
}));
const bells = [];
for (const b of physical) bells[b.i] = b;
for (const i of [10, 11, 9, 7, 8, 6, 10, 11, 0, 1, 2, 3, 4, 5, 0]) bells.push(bells[i]);
function pick(e) {
  const r = screen.getBoundingClientRect(),
    x = ((e.clientX - r.left) * W) / r.width,
    y = ((e.clientY - r.top) * H) / r.height;
  let best = 1,
    key = -1;
  for (const b of physical) {
    const d = Math.max(Math.abs(x - b.x) / (0.49 * b.w + 3), Math.abs(y - b.y) / (0.58 * b.w + 4));
    if (d < best) {
      best = d;
      key = b.i;
    }
  }
  return key;
}
function echo(b, dt, side, alpha = 1) {
  const r = b.w * 0.52;
  c.save();
  c.translate(b.x + (side ? r * 0.38 : 0), b.y);
  c.globalAlpha = alpha * (1 - dt) ** 2;
  halo(0, 0, r * 1.5, r * 1.6, '#ffb145', 1);
  halo(0, 0, r * 0.7, r * 0.52, '#fffad3', 1);
  star(0, 0, r * 0.56, '#fff');
  if (!reduced) {
    const z = r * (0.6 + 1.31 * Math.sqrt(dt));
    c.rotate(-0.37);
    ring(0, 0, z * 1.34, z * 0.7, '#a02e2a', 1.65, 0.4, 3.98);
    ring(0, 0, z * 1.47, z * 0.79, '#cb873a', 1.2, 2.76, 6.53);
    for (let i = 0; i < 11; i++) {
      const a = 17.17 * i + b.x,
        q = r * (0.48 + dt * (2.8 + 0.91 * sin(i * 19)));
      star(q * cos(a), q * sin(a) + dt * dt * 26, 2 + (i % 5), i % 2 ? '#9e292a' : '#e6a338');
    }
  }
  c.restore();
}
function brush(b, dt, side) {
  if (reduced || dt < -0.19 || dt > 0.32) return;
  const s = b.x < 720 ? 1 : -1,
    d = Math.abs(dt) / (0.255 - 0.065 * (dt < 0));
  const l = Math.min(b.w, 65),
    a = Math.min(d, 1);
  c.save();
  c.translate(b.x + (side ? b.w * 0.2 : 0), b.y);
  c.globalAlpha = Math.max(0, Math.min(1, 1.6 - 1.6 * d));
  c.rotate(-s * (0.52 + 0.46 * a));
  c.translate(0, l * 0.3 * a);
  c.lineCap = 'round';
  path('M0 0V' + l, null, '#231d22', 5);
  path('M1 0V' + l, null, '#b33829', 2);
  for (let y of [11, l - 6, l - 11]) rect(-2.5, y, 5, 1.8, '#e8bb77');
  oval(0, 0, 9, 8, '#682923');
  oval(0, -1, 8, 7.6, '#efd3a8');
  oval(-2, -3, 5, 4, '#fff5e0');
  c.restore();
}
const motes = Array.from({ length: 32 }, () => [rnd() * W, rnd() * H, rnd() * TAU, 0.45 + rnd()]);
function paint(t, demo = false) {
  c = ctx;
  c.drawImage($('court'), 0, 0, W, H);
  if (!reduced)
    for (const [x, y, o, r] of motes) {
      const u = demo ? t : performance.now() * 0.001;
      c.save();
      c.translate((x + u * 14 * r) % W, y + 22 * sin(o + u * 0.83));
      c.rotate(o + u * 0.53);
      c.scale(r, r * (0.42 + 0.26 * cos(u + o)));
      path('M-5 0Q-1 -3 6 0Q1 4 -5 0', o < 2 ? '#ad3123aa' : '#56888461');
      c.restore();
    }
  let delta = Infinity;
  function cue(a, dt) {
    if (dt < -0.19 || dt >= 1) return;
    if (dt >= 0) {
      delta = Math.min(delta, dt);
      echo(a.b, dt, a.side);
    }
    brush(a.b, dt, a.side);
  }
  if (playing || demo) {
    const seq = tracks[track];
    for (let k = demo ? 0 : Math.max(0, idx - 1600); k < seq.length; k++) {
      const a = seq[k];
      if (a.at > t + 0.2 * speed) break;
      if (!inGame() || a.target === undefined) cue(a, (t - a.at) / speed);
    }
  }
  for (const a of manual) cue(a, (performance.now() - a.now) / 1000);
  if (hover >= 0 && !inGame()) echo(bells[hover], 0.05, false, 0.46);
  conduct(delta, performance.now());
  if (inGame()) prompts(t);
}

const tracks = songs.map((s) =>
  s.events.flatMap((e) => e.notes.map((n) => ({ ...resolveNote(n), at: e.at, strength: e.strength }))),
);
for (let list of tracks) for (let a of list) a.b = bells[a.index];
let track = 0,
  playing = false,
  manual = [],
  point = 0,
  epoch = 0,
  idx = 0,
  hover = -1;

function parsePitch(value) {
  let n = value;
  if (typeof value === 'string') {
    const m = /^([A-G])([#♯b♭]?)(-?\d)$/i.exec(value.trim());
    if (m) {
      const accidental = !m[2] ? 0 : /[#♯]/.test(m[2]) ? 1 : -1;
      n = 12 * (+m[3] + 1) + [0, 2, 4, 5, 7, 9, 11]['CDEFGAB'.indexOf(m[1].toUpperCase())] + accidental;
    } else if (/^\d+$/.test(value)) n = Number(value);
  }
  if (!Number.isInteger(n) || n < 21 || n > 108) throw Error('音高需为 A0–C8 或 MIDI 21–108');
  while (n < 36) n += 12;
  while (n > 99) n -= 12;
  return n;
}

function readScore(text) {
  const score = JSON.parse(text.replace(/^\uFEFF/, ''));
  const bpm = score?.bpm ?? 90;
  if (
    !Array.isArray(score?.steps) ||
    score.steps.length > 8000 ||
    (score.format && score.format !== 'kurocat-piano-v1')
  ) {
    throw Error('请选择钢琴厅 v1 JSON 曲谱，最多 8000 步');
  }
  if (!Number.isFinite(bpm) || bpm < 30 || bpm > 240) throw Error('速度须在 30–240 BPM 之间');
  const events = [];
  let duration = 0;
  for (const step of score.steps) {
    if (!Number.isFinite(step?.t) || step.t <= 0 || step.t > 64) throw Error('曲谱节拍无效');
    const notes = [...new Set([step.r ?? [], step.l ?? []].flat().map(parsePitch))];
    if (notes.length > 10) throw Error('一次最多同时敲十口钟');
    if (notes.length)
      events.push({
        at: duration,
        notes,
        strength: Number.isFinite(step.v) ? Math.min(1, Math.max(0.2, step.v)) : 0.86,
      });
    duration += (step.t * 60) / bpm;
    if (duration > 3600 || (events.length > 32 && duration - events.at(-33).at < 1)) {
      throw Error('曲谱过长或过密，请缩短后再导入');
    }
  }
  if (!events.length) throw Error('曲谱里没有可演奏的音符');
  const title =
    typeof score.title === 'string' && score.title.trim() ? score.title.trim().slice(0, 40) : '我的曲谱';
  return { title, bpm, events, duration };
}

const lanes = [2, 3, 4, 5],
  targets = [];
let letters = 'DFJK',
  speed = 1,
  assist = true,
  loop = 'off',
  style = 'listen';
const api = window.KuroSkill;
const descriptions = {
  listen: '点击猫爪跟奏　·　按住扫钟',
  type: '任意字母或空格　·　逐拍奏响',
  duet: '随打字加和声　·　听岚奏主旋律',
  free: '左排 123456　·　右排 QWERTY',
};
const builtins = songs.length;

function prepareGame() {
  targets.length = 0;
  let last = -Infinity;
  for (const a of tracks[track]) {
    delete a.target;
    a.b = bells[a.index];
    if (a.at - last < Math.max(0.36, 53 / songs[track].bpm)) continue;
    const i = targets.length,
      lane = lanes[(i + Math.floor(i / 4)) % 4];
    a.target = i;
    a.lane = lane;
    a.b = bells[lane];
    targets.push(a);
    last = a.at;
  }
  $('resultSong').textContent = '听岚 · ' + songs[track].title;
}
function restoreNotes() {
  for (const a of targets) {
    delete a.target;
    a.b = bells[a.index];
  }
  targets.length = 0;
}
function setStyle(value) {
  style = value;
  if (value === 'free' || value === 'type') pause();
  $('modes')
    .querySelectorAll('[data-mode]')
    .forEach((b) => b.setAttribute('aria-pressed', b.dataset.mode === style));
  $('outside').hidden = !(api?.activity?.getLiveState && (style === 'type' || style === 'duet'));
  $('outside').setAttribute('aria-pressed', 'false');
  baseline = null;
  tip(descriptions[style]);
  if (style === 'duet' && !playing) begin();
  if (style === 'type') unlock();
  updateDock();
}
function duet() {
  if (!playing) begin();
  if (!playing) return;
  const ref = tracks[track][Math.max(0, idx - 1)];
  const midi = ref.midi - (ref.midi > 52 ? 12 : -7);
  const n = resolveNote(midi);
  const a = { ...n, b: bells[n.index], strength: 0.52, now: performance.now() };
  manual.push(a);
  sound(a, audio.currentTime);
}
let baseline = null,
  busy = false;
async function followOutside() {
  if (
    document.hasFocus() ||
    mode !== 'listen' ||
    $('outside').getAttribute('aria-pressed') !== 'true' ||
    (style === 'duet' && !playing)
  ) {
    baseline = null;
    return;
  }
  if (busy) return;
  busy = true;
  try {
    const s = await api.activity.getLiveState();
    if (document.hasFocus() || mode !== 'listen' || $('outside').getAttribute('aria-pressed') !== 'true')
      return;
    if (!s?.trackingEnabled || !Number.isFinite(s.todayKeys)) throw Error();
    const n = baseline === null ? 0 : s.todayKeys - baseline;
    baseline = s.todayKeys;
    if (n > 0 && n <= 10) {
      if (style === 'duet') duet();
      else if (style === 'type') for (let i = 0; i < Math.min(n, 3); i++) tapPaw();
    }
  } catch {
    $('outside').setAttribute('aria-pressed', 'false');
    tip('桌面统计不可用，请在窗口内试奏');
  } finally {
    busy = false;
  }
}
window.addEventListener('focus', () => {
  baseline = null;
});
if (api?.activity?.getLiveState) setInterval(followOutside, 145);
$('outside').onclick = () => {
  const v = $('outside').getAttribute('aria-pressed') !== 'true';
  $('outside').setAttribute('aria-pressed', String(v));
  baseline = null;
  if (v) unlock();
  tip(v ? '已开启　·　仅使用按键总数变化' : descriptions[style]);
};

let dockActive = false,
  lastDock = -Infinity;
function updateDock() {
  if (!api?.dock?.set) return;
  if (mode !== 'listen' || (!playing && !point && style !== 'type')) {
    if (dockActive) api.dock.clear().catch(() => {});
    dockActive = false;
    return;
  }
  const length = songs[track].duration,
    pos = Math.max(0, Math.min(length, now()));
  const step = style === 'type',
    title = track >= builtins ? '导入曲谱' : songs[track].title;
  const slot = {
    value: clock(pos),
    badge: title,
    tooltip: '猫咪编钟 · ' + title,
    progress: pos / length,
    accent: 'amber',
    quickAction: {
      id: step ? 'step' : playing ? 'pause' : 'resume',
      label: step ? '敲' : playing ? '暂停' : '继续',
    },
  };
  if (playing) {
    slot.countdownTo = Date.now() + (1000 * (length - pos)) / speed;
    slot.onFinish = 'clear';
  }
  dockActive = true;
  api.dock.set(slot).catch(() => {});
}
api?.on?.('dock-action', ({ actionId }) => {
  if (!dockActive || mode !== 'listen' || performance.now() - lastDock < 80) return;
  lastDock = performance.now();
  if (actionId === 'step' && style === 'type') tapPaw();
  if (actionId === 'pause' && playing) pause();
  if (actionId === 'resume' && !playing) begin();
});
window.addEventListener('pagehide', () => {
  if (dockActive) api.dock.clear().catch(() => {});
});
$('modes')
  .querySelectorAll('[data-mode]')
  .forEach(
    (b) =>
      (b.onclick = () => {
        setStyle(b.dataset.mode);
        b.blur();
        if (style === 'listen' && !playing) begin();
      }),
  );
$('repeat').onclick = () => {
  const button = $('repeat');
  loop = loop === 'off' ? 'one' : loop === 'one' ? 'all' : 'off';
  button.textContent = { off: '不循环', one: '单曲', all: '列表' }[loop];
  button.title = {
    off: '播完停止，点击切换单曲循环',
    one: '单曲循环，点击切换列表循环',
    all: '列表循环，点击关闭循环',
  }[loop];
  button.setAttribute('aria-pressed', String(loop !== 'off'));
  button.blur();
  tip(button.title.split('，')[0]);
};
$('rate').onchange = () => {
  const run = playing;
  pause();
  speed = +$('rate').value;
  if (run) begin();
  $('rate').blur();
};
$('layout').onclick = () => {
  letters = letters === 'DFJK' ? 'QWER' : letters === 'QWER' ? 'WASD' : 'DFJK';
  $('layout').textContent = letters;
  document.querySelectorAll('.how b').forEach((b, i) => (b.textContent = letters[i]));
  $('layout').blur();
};
$('assist').onclick = () => {
  $('assist').setAttribute('aria-pressed', String((assist = !assist)));
  $('assist').blur();
};

async function loadSheet(input) {
  if (!input || input.length > 524288) throw Error('请选择 512 KB 以内的曲谱');
  const s = readScore(input);
  const seq = s.events.flatMap((e) =>
    e.notes.map((n) => {
      const a = resolveNote(n);
      return { ...a, at: e.at, strength: e.strength, b: bells[a.index] };
    }),
  );
  if (mode !== 'listen') return;
  songs[builtins] = s;
  tracks[builtins] = seq;
  song.options[builtins] = new Option(s.title);
  selectSong(builtins);
  tip('已载入 · ' + s.title);
}
function loadError(e) {
  tip(e instanceof SyntaxError ? '曲谱不是有效的 JSON' : String(e.message || '导入失败').slice(0, 25));
}
$('load').onclick = async () => {
  if (!api?.file?.pickText) {
    if (!api) $('file').click();
    else tip('请在支持本地曲谱的版本中打开');
    return;
  }
  try {
    const r = await api.file.pickText({ title: '导入钢琴厅 v1 曲谱', extensions: ['json'] });
    if (r?.content != null) await loadSheet(r.content);
  } catch (e) {
    loadError(e);
  }
};
$('file').onchange = async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  try {
    if (file.size > 524288) throw Error('文件过大');
    await loadSheet(await file.text());
  } catch (e) {
    loadError(e);
  } finally {
    e.target.value = '';
  }
};

const $play = $('play'),
  seek = $('seek'),
  song = $('song'),
  time = $('time');
let mode = 'listen',
  combo = 0,
  best = 0,
  total = 0,
  perfect = 0,
  scoreNow = 0,
  flashAt = -2,
  feedback = '',
  awaken = 0,
  miss = 0;
const inGame = () => mode === 'challenge';
function now() {
  return playing ? (audio.currentTime - epoch) * speed : point;
}
function sound(a, at, gain = 1) {
  strike(a.index, a.side, a.midi, at, a.strength * 0.68 * gain);
}
function pause(reset = false) {
  point = reset ? 0 : Math.max(0, now());
  playing = false;
  dirty = true;
  for (const v of voices) v.stop();
  $play.classList.remove('on');
  $play.title = '自动演奏';
  $play.setAttribute('aria-label', '自动演奏');
  $('hold').textContent = '继续';
  updateDock();
  $('controls').classList.remove('fade');
}
function begin(fresh = false) {
  if (!unlock()) return;
  if (point >= songs[track].duration - 0.01) point = 0;
  if (fresh || !point) idx = 0;
  else {
    idx = tracks[track].findIndex((a) => a.at >= point - 0.001);
    if (idx < 0) idx = tracks[track].length;
  }
  epoch = audio.currentTime + (inGame() ? (fresh ? 2.15 : 1.05) : 0.28) - point / speed;
  playing = true;
  $play.classList.add('on');
  $play.title = '暂停';
  $play.setAttribute('aria-label', '暂停');
  $('hold').textContent = '暂停';
  pump();
  updateDock();
  reveal();
}
function gameState(value) {
  mode = value;
  document.body.dataset.mode = value;
  $('finished').hidden = mode !== 'result';
  $('hud').hidden = !inGame();
  $('controls').hidden = mode !== 'listen';
  $('entry').hidden = mode !== 'listen';
  dirty = true;
}
function startGame() {
  document.activeElement?.blur();
  pause(true);
  manual.length = 0;
  prepareGame();
  gameState('challenge');
  updateDock();
  combo = best = total = perfect = scoreNow = miss = awaken = 0;
  flashAt = -2;
  for (const a of targets) a.judged = '';
  begin(true);
}
function leave() {
  pause(true);
  awaken = 0;
  manual = [];
  restoreNotes();
  gameState('listen');
  setStyle('listen');
  reveal();
}
function finish() {
  pause(true);
  gameState('result');
  if (total > 0) react('cheer');
  $('rank').textContent =
    total === targets.length ? '万钟齐鸣' : total >= targets.length * 0.72 ? '听岚已醒' : '余音未尽';
  $('summary').textContent =
    '命中 ' + total + ' / ' + targets.length + '　完美 ' + perfect + '　最高连击 ' + best;
  $('points').textContent = scoreNow + ' 分';
}
function mark(a, label) {
  a.judged = label;
  feedback = label;
  flashAt = now();
  if (label === '错过') {
    combo = 0;
    miss++;
    return;
  }
  combo++;
  total++;
  best = Math.max(best, combo);
  if (label === '完美') perfect++;
  scoreNow += label === '完美' ? 100 : 65;
  if (total >= Math.ceil(((awaken + 1) * targets.length) / 4)) awaken++;
}
function pump() {
  if (!playing) return;
  const t = now(),
    seq = tracks[track];
  while (idx < seq.length && seq[idx].at < t + 0.33 * speed) {
    const a = seq[idx++];
    if (a.at > t - 0.06 && (!inGame() || a.target === undefined)) sound(a, epoch + a.at / speed);
  }
  if (inGame()) {
    for (let a of targets)
      if (!a.judged && t > a.at + 0.22 * speed) {
        mark(a, '错过');
        if (assist) {
          sound(a, audio.currentTime, 0.68);
          manual.push({ ...a, now: performance.now() });
          feedback = '听岚补音';
        }
      }
    if (t >= songs[track].duration) finish();
  } else if (t >= songs[track].duration) {
    if (loop === 'all') {
      selectSong(track + 1);
    } else {
      pause(true);
      if (loop === 'one') begin(true);
      else react('cheer');
    }
    reveal();
  }
}
function selectSong(i) {
  const run = playing;
  pause(true);
  manual = [];
  tip(descriptions[style]);
  track = (i + songs.length) % songs.length;
  song.selectedIndex = track;
  song.title = songs[track].title;
  seek.max = songs[track].duration;
  if (run) begin();
  else updateDock();
}
function hit(i, side = false) {
  if (mode === 'result' || (inGame() && !playing) || !unlock()) return;
  const b = bells[i];
  let a = { index: i, b, side, midi: pitches[i] + (side ? thirds[i] : 0), strength: 1 };
  if (inGame()) {
    const t = now(),
      target = targets.find((q) => !q.judged && q.lane === i && Math.abs(q.at - t) <= 0.22 * speed);
    if (!target) {
      if (t >= -0.22) {
        feedback = '再听一拍';
        flashAt = t;
        combo = 0;
      }
      return;
    }
    mark(target, Math.abs(target.at - t) < 0.093 * speed ? '完美' : '合拍');
    a = { ...target, strength: 1 };
  }
  manual = manual.filter((e) => performance.now() - e.now < 1200);
  manual.push({ ...a, now: performance.now() });
  sound(a, audio.currentTime);
}
function circleLabel(x, y, size, fill, label, fg = '#fff5dc') {
  oval(x, y, size, size, fill);
  ring(x, y, size - 1.5, size - 1.5, '#ffde98', 1.7);
  c.fillStyle = fg;
  c.font = 'bold ' + Math.round(size * 1.17) + 'px Georgia';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(label, x, y + 1);
}
function prompts(t) {
  c.save();
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  for (const [i, key] of lanes.entries()) {
    const b = bells[key],
      x = b.x,
      y = b.y;
    const a = targets.find((q) => !q.judged && q.lane === key && q.at - t < 1.16 * speed);
    if (a) {
      const dt = Math.max(0, (a.at - t) / speed),
        r = 23 + 35 * dt;
      halo(x, y, 81, 81, '#ffc256', 0.91);
      ring(x, y, r, r, '#fff6c6', 4);
      ring(x, y, r + 3, r + 3, '#a13720', 1.45);
      circleLabel(x, y, 23, dt < 0.21 ? '#ad2822' : '#20565a', letters[i]);
    } else circleLabel(x, y, 16, '#182929c9', letters[i]);
  }
  const msg = !playing
    ? '已暂停'
    : t < -0.35
      ? String(Math.ceil(-t))
      : t < 0.22
        ? '敲！'
        : t - flashAt < 0.56
          ? feedback
          : '';
  if (msg) {
    c.font = 'bold 32px KaiTi';
    c.lineWidth = 6;
    c.strokeStyle = '#fff8e8';
    c.strokeText(msg, 174, 158);
    c.fillStyle = msg === '完美' ? '#b42d23' : '#243f3f';
    c.fillText(msg, 174, 158);
  }
  for (let i = 0; i < 4; i++) {
    c.save();
    c.translate(143 + i * 21, 202);
    c.rotate(pi / 4);
    rect(-5, -5, 10, 10, i < awaken ? '#c63226' : '#c8bdab');
    c.restore();
  }
  c.restore();
}
function clock(t) {
  return Math.floor(t / 60) + ':' + ('0' + Math.floor(t % 60)).slice(-2);
}
function update() {
  const t = now();

  if (
    playing ||
    manual.length ||
    dirty ||
    performance.now() - petAt < 1300 ||
    (!reduced && performance.now() - last > 70)
  ) {
    paint(playing || inGame() ? t : performance.now() * 0.001);
    last = performance.now();
    dirty = false;
  }
  manual = manual.filter((a) => performance.now() - a.now < 1400);
  seek.value = Math.max(0, t);
  seek.style.setProperty('--p', (100 * seek.value) / seek.max + '%');
  time.value = clock(Math.max(0, t)) + ' / ' + clock(+seek.max);
  if (inGame()) {
    $('combo').textContent = combo + ' 连击';
    $('live').textContent = scoreNow + ' 分';
    $('fill').style.width = (100 * Math.max(0, t)) / songs[track].duration + '%';
    $('counter').textContent = total + ' / ' + targets.length;
  }
  requestAnimationFrame(update);
}
function reveal() {
  $('controls').classList.remove('fade');
  clearTimeout(fadeTimer);
  if (playing && !inGame())
    fadeTimer = setTimeout(() => {
      if (playing) $('controls').classList.add('fade');
    }, 3200);
}
// The kitten conducts from its raised paw. The tip follows a damped swing.
let petAt = -Infinity,
  pawAt = -Infinity;
function conduct(delta, clockMs) {
  const p = (clockMs - petAt) / 1000,
    paw = (clockMs - pawAt) / 1000;
  const tick = delta >= 0 && delta < 0.56;
  if (!reduced && tick) {
    const angle = 0.44 * Math.sin(12 * delta) * Math.exp(-5.4 * delta);
    c.save();
    c.lineCap = 'round';
    path('M874 167L1044 41', null, '#fff', 11);
    oval(1043, 41, 12, 12, '#fff');
    c.translate(871, 169);
    c.rotate(-0.641 + angle);
    path('M0 0H214', null, '#231d20', 5.4);
    path('M1 -1H210', null, '#69635f', 1);
    path('M84 0H187', null, '#9b3026', 3.4);
    for (let x = 86; x < 185; x += 14) rect(x, -2.5, 2, 5, '#381a19');
    oval(214, 0, 10, 10, '#b6987c');
    oval(213, -1, 9.5, 9.5, '#f6eadd');
    oval(215, 3, 7, 4, '#d1bba5');
    halo(214, 0, 52, 52, '#ffd08b', Math.max(0, 1 - delta * 2.5));
    star(214, 0, 17 * (1 - delta / 0.56), '#fff');
    c.restore();
  }
  if ((paw >= 0 && paw < 0.66) || hover === -2) {
    const u = paw < 0.66 ? paw / 0.66 : 0;
    c.save();
    c.globalAlpha = 1 - u;
    halo(591, 343, 64, 53, '#ffb293', 0.65);
    if (!reduced) ring(591, 343, 37 + u * 37, 36 + u * 37, '#ae3c30', 1.5, 1.2, 5.8);
    c.restore();
  }
  if (p >= 0 && p < 1.24) {
    c.save();
    for (const [x, y] of [
      [666, 285],
      [769, 262],
    ])
      halo(x, y, 23, 10, '#ff8e88', 0.75);
    if (!reduced && p < 0.77) {
      // Two ink arcs and tapered fur patches for the smiling expression.
      path('M642 258 Q671 216 711 262 L706 269 L681 279 Q660 279 642 258', '#282729');
      path('M737 258 Q734 220 780 217 Q776 248 757 255 L739 260', '#272628');
      path(
        'M658 265 Q680 241 704 263 Q680 250 658 265 M739 251 Q750 222 771 230 Q752 231 739 251',
        '#08090a',
      );
      path('M682 277 L711 263 L707 273Z M738 258 L761 251 L749 264Z', '#fffafa');
    }
    for (let i = 0; i < 3; i++) {
      const u = (p - 0.11 * i) / 0.98;
      if (u < 0 || u > 1) continue;
      c.save();
      c.translate(571 - 24 * i, 167 - (!reduced ? 80 * u : 0) + i * 8);
      c.rotate(-0.33);
      c.scale(1 - i * 0.18, 1 - i * 0.18);
      c.globalAlpha = Math.min(1, 4 - 4 * u);
      path('M0 11 C-26 -5 -8 -18 0 -8 C9 -18 25 -5 0 11', '#bb342f');
      c.restore();
    }
    c.restore();
  }
}
const fingers = new Map(),
  playable = '123456QWERTY';
function tip(msg) {
  $('guide').textContent = msg;
}
function locate(e) {
  const r = screen.getBoundingClientRect(),
    x = ((e.clientX - r.left) * W) / r.width,
    y = ((e.clientY - r.top) * H) / r.height;
  if (mode === 'listen') {
    if (Math.hypot(x - 592, y - 341) < 55) return -2;
    if (Math.hypot((x - 708) / 119, (y - 225) / 91) < 1) return -3;
    if (Math.hypot(x - 1043, y - 41) < 35) return -4;
  }
  return pick(e);
}
function tapPaw() {
  if (mode !== 'listen' || !unlock()) return;
  const seq = tracks[track];
  if (playing) pause();
  let k = seq.findIndex((a) => a.at >= point - 0.001);
  if (k < 0) k = 0;
  const at = seq[k].at;
  pawAt = performance.now();
  do {
    const a = seq[k++];
    sound(a, audio.currentTime);
    manual.push({ ...a, now: pawAt });
  } while (k < seq.length && seq[k].at === at);
  point = k === seq.length ? songs[track].duration : seq[k].at;
  updateDock();
  tip('猫爪跟奏　·　' + songs[track].title + '　' + clock(at));
  dirty = true;
  reveal();
}
function petCat() {
  if (mode !== 'listen') return;
  petAt = performance.now();
  dirty = true;
  if (!playing && unlock()) {
    for (const [index, delay] of [
      [3, 0],
      [5, 0.115],
      [7, 0.225],
    ]) {
      const a = { index, b: bells[index], side: false, midi: pitches[index], strength: 0.64 };
      sound(a, audio.currentTime + delay);
      manual.push({ ...a, now: petAt + delay * 1000 });
    }
  }
  react('happy');
}
function react(name) {
  try {
    window.KuroSkill?.pet?.react?.(name, { durationMs: 1200 })?.catch(() => {});
  } catch {}
}

screen.onpointermove = (e) => {
  const i = locate(e);
  if (fingers.has(e.pointerId) && !inGame()) {
    if (i >= 0 && fingers.get(e.pointerId) !== i) hit(i, e.shiftKey);
    fingers.set(e.pointerId, i);
  }
  if (i === hover) return;
  hover = i;
  dirty = true;
  screen.style.cursor = i === -1 ? 'default' : 'pointer';
  if (i >= 0) {
    const k = physical.findIndex((b) => b.i === i);
    tip(
      playable[k] + '　' + noteName(pitches[i]) + '　·　Shift 侧击 ' + noteName(pitches[i] + thirds[i]),
    );
  } else
    tip(
      i === -2
        ? '点一下猫爪，奏下一拍'
        : i === -3
          ? '摸摸听岚'
          : i === -4
            ? '轻点槌尖播放或暂停'
            : descriptions[style],
    );
};
screen.onpointerleave = () => {
  hover = -1;
  dirty = true;
  tip(descriptions[style]);
};
screen.onpointerdown = (e) => {
  if (e.button !== 0) return;
  const i = locate(e);
  if (i >= 0) {
    screen.setPointerCapture(e.pointerId);
    fingers.set(e.pointerId, i);
    hit(i, e.shiftKey);
  } else if (i === -2) tapPaw();
  else if (i === -3) petCat();
  else if (i === -4) $play.click();
};
screen.onlostpointercapture =
  screen.onpointerup =
  screen.onpointercancel =
    (e) => fingers.delete(e.pointerId);
$('paw').onclick = tapPaw;
$('petting').onclick = petCat;

$play.onclick = () => {
  if (!playing && (style === 'type' || style === 'free')) setStyle('listen');
  playing ? pause() : begin();
  reveal();
};
$('prev').onclick = () => selectSong(track - 1);
$('next').onclick = () => selectSong(track + 1);
songs.forEach((s) => song.add(new Option(s.title)));
song.onchange = () => {
  selectSong(song.selectedIndex);
  song.blur();
};
seek.oninput = () => {
  const run = playing;
  pause();
  point = +seek.value;
  if (run) begin();
  else updateDock();
};
$('volume').style.setProperty('--p', '37%');
$('volume').oninput = (e) => {
  e.target.style.setProperty('--p', e.target.value + '%');
  if (master) master.gain.setTargetAtTime(+e.target.value / 100, audio.currentTime, 0.015);
};
$('rhythm').onclick = $('start').onclick = $('retry').onclick = startGame;
$('exit').onclick = $('back').onclick = leave;
$('hold').onclick = () => (playing ? pause() : begin());
document.onkeydown = (e) => {
  if (e.repeat || e.ctrlKey || e.altKey || e.metaKey) return;
  if (e.code === 'Space' && e.target.tagName === 'BUTTON' && e.target.matches(':focus-visible')) return;
  if (e.code === 'Escape' && mode !== 'listen') {
    leave();
    return;
  }
  if (mode === 'result') return;
  if (
    mode === 'listen' &&
    !['INPUT', 'SELECT'].includes(e.target.tagName) &&
    /^(Key[A-Z]|Digit[0-9]|Space)$/.test(e.code)
  ) {
    if (style === 'type' || (style === 'duet' && e.code !== 'Space')) {
      e.preventDefault();
      style === 'type' ? tapPaw() : duet();
      return;
    }
    if (style === 'listen' && e.code !== 'Space') return;
  }
  if (e.code === 'Space' && e.target.tagName !== 'SELECT') {
    e.preventDefault();
    inGame() ? $('hold').click() : $play.click();
    return;
  }
  if (!inGame() && ['INPUT', 'SELECT'].includes(e.target.tagName)) return;
  if (inGame()) {
    const arrows = ['ArrowLeft', 'ArrowDown', 'ArrowUp', 'ArrowRight'];
    if (letters === 'WASD' && arrows.includes(e.code)) {
      e.preventDefault();
      hit(lanes[arrows.indexOf(e.code)]);
      return;
    }
    const n = letters.indexOf(e.code.slice(3));
    if (e.code.startsWith('Key') && n >= 0) hit(lanes[n]);
    return;
  }
  if (e.code === 'ArrowRight') {
    e.preventDefault();
    tapPaw();
    return;
  }
  const row = [
    'KeyA',
    'KeyS',
    'KeyD',
    'KeyF',
    'KeyG',
    'KeyH',
    'KeyJ',
    'KeyK',
    'KeyL',
    'Semicolon',
    'Quote',
  ];
  const low = ['KeyZ', 'KeyX', 'KeyC', 'KeyV', 'KeyB', 'KeyN', 'KeyM'];
  if (row.includes(e.code)) {
    hit(row.indexOf(e.code), e.shiftKey);
    return;
  }
  if (low.includes(e.code)) {
    hit(20 + low.indexOf(e.code), e.shiftKey);
    return;
  }
  const k = /^(Key[A-Z]|Digit[0-9])$/.test(e.code) ? playable.indexOf(e.code.slice(-1)) : -1;
  if (k >= 0) hit(physical[k].i, e.shiftKey);
};
document.addEventListener('visibilitychange', () => {
  if (document.hidden && inGame() && playing) pause();
});
document.addEventListener('pointermove', reveal);
document.addEventListener('pointerdown', reveal);
$('controls').addEventListener('focusin', reveal);
function hint(msg) {
  $('hint').textContent = msg;
}
Promise.all([$('court').decode()]).then(() => {
  selectSong(0);
  gameState('listen');
  setStyle('listen');
  paint(0);
  window.ready = true;
  window.KuroSkill?.ready?.()?.catch(() => {});
  setInterval(pump, 30);
  requestAnimationFrame(update);
});
