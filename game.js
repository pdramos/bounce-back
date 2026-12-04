// Bounce Back!
(() => {
'use strict';

const T = 32, COLS = 30, ROWS = 17;
const W = COLS * T, H = ROWS * T;

const GRAV = 1800;
const RUN = 230, ACCEL = 1800, DRAG = 1500;
const R = 11; // hitbox is a 22x22 square, drawn as a circle
const vFor = h => Math.sqrt(2 * GRAV * h);
// heights in px. normal clears 2 tiles, big clears 3,
// one body clears 5, two stacked clear 6
const BOUNCE = { normal: vFor(80), big: vFor(116), soft: vFor(18), pad: vFor(152), mud: vFor(12) };

const FONT = '"Lilita One", "Arial Rounded MT Bold", "Trebuchet MS", sans-serif';
const HAND = '"Gochi Hand", "Comic Sans MS", cursive';

const C = {
  sky: '#aab8f0', skyDot: '#bcc8f5', ink: '#35244a',
  rock: '#35244a', rockTop: '#6a4c8c', rockSpeck: '#432f5c', rockShade: '#2a1c3b',
  ball: '#f07a28', ballDark: '#3a1d0c',
  pad: '#d8763a', padDark: '#7a3510',
  spike: '#e2e5f0', spikeDark: '#4d5512',
  mud: '#7d2470', mudTop: '#d24aa6', mudBubble: '#ffb3e6',
  teal: '#22c3a6', tealDark: '#137a69',
  flag: '#ffe14d', paper: '#fff8ec', hud: '#d9cdea', locked: '#9aa3cf',
};

const STR = {
  en: {
    play: 'Play', cont: 'Continue', levels: 'Levels', sound: 'Sound', on: 'on', off: 'off',
    langBtn: 'Português',
    tagline: 'in this town everybody goes out partying. except you. huss huss huss.',
    controls: '← →  move      ↑ / space  bounce higher      ↓  bounce lower      X  pop      R  restart',
    pops: 'pops', par: 'par', cleared: 'Swish!', next: 'Next level', finish: 'Finish', retry: 'Try again', menu: 'Menu',
    paused: 'Paused', resume: 'Resume', restart: 'Restart', back: 'Back', pick: 'Pick a level',
    newBest: 'new best!', endTitle: 'Huss complete!', endPops: 'pops along the way', endStars: 'stars',
    endLine: 'they all went out partying. you got better.',
    hudHelp: '← → move    ↑ ↓ bounce    X pop    R restart    Esc pause',
    time: 'time', click: 'click!',
    quipsPop: ['almost', 'almost...', 'pop!', 'almost'],
    quipsBack: ['back to training', 'huss', 'again!', 'no party for me', 'huss huss', 'not done yet'],
  },
  pt: {
    play: 'Jogar', cont: 'Continuar', levels: 'Fases', sound: 'Som', on: 'ligado', off: 'desligado',
    langBtn: 'English',
    tagline: 'nesta cidade todo mundo vai pra festa. menos você. huss huss huss.',
    controls: '← →  mover      ↑ / espaço  quicar mais alto      ↓  quicar mais baixo      X  estourar      R  reiniciar',
    pops: 'estouros', par: 'meta', cleared: 'Cesta!', next: 'Próxima fase', finish: 'Terminar', retry: 'De novo', menu: 'Menu',
    paused: 'Pausado', resume: 'Continuar', restart: 'Reiniciar', back: 'Voltar', pick: 'Escolha uma fase',
    newBest: 'recorde!', endTitle: 'Treino completo!', endPops: 'estouros pelo caminho', endStars: 'estrelas',
    endLine: 'todo mundo foi pra festa. você ficou melhor.',
    hudHelp: '← → mover    ↑ ↓ quicar    X estourar    R reiniciar    Esc pausa',
    time: 'tempo', click: 'clique!',
    quipsPop: ['almost', 'almost...', 'pop!', 'almost'],
    quipsBack: ['bora treinar', 'huss', 'de novo!', 'festa? não', 'huss huss', 'ainda não acabou'],
  },
};

// ---------- utils ----------
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const approach = (v, t, d) => v < t ? Math.min(v + d, t) : Math.max(v - d, t);
const rand = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
function hash(x, y) {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
const fmtTime = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');

// ---------- canvas ----------
const cv = document.getElementById('game');
const ctx = cv.getContext('2d');
let px = 1;

function fit() {
  const s = Math.max(0.25, Math.min(innerWidth / W, innerHeight / H) * 0.96);
  cv.style.width = Math.floor(W * s) + 'px';
  cv.style.height = Math.floor(H * s) + 'px';
  px = Math.min(s * (window.devicePixelRatio || 1), 3);
  cv.width = Math.round(W * px);
  cv.height = Math.round(H * px);
}
addEventListener('resize', fit);
fit();

function rr(x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// ---------- save ----------
const SAVE_KEY = 'bounceback.save';
const save = { unlocked: 1, best: {}, lang: null, muted: false };
try { Object.assign(save, JSON.parse(localStorage.getItem(SAVE_KEY)) || {}); } catch (e) { /* private mode etc */ }
if (!save.lang) save.lang = (navigator.language || 'en').toLowerCase().startsWith('pt') ? 'pt' : 'en';
function persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {} }
const tr = k => STR[save.lang][k];
const loc = o => o[save.lang] || o.en;

// ---------- audio ----------
let ac = null, master = null, noiseBuf = null;

function unlockAudio() {
  if (!ac) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ac = new AC();
    master = ac.createGain();
    master.gain.value = 0.5;
    master.connect(ac.destination);
  }
  if (ac.state === 'suspended') ac.resume();
  syncMusic();
}

// background music: starts on the first key/click (browsers block autoplay).
// Played through Web Audio so the loop has no gap; falls back to <audio> where fetch fails (file://).
const MUSIC_URL = 'sounds/music.mp3', MUSIC_VOL = 0.35;
let musicBuf = null, musicSrc = null, musicEl = null, musicLoading = false;
function musicFallback() {
  if (musicEl) return;
  musicEl = new Audio(MUSIC_URL);
  musicEl.loop = true;
  musicEl.volume = MUSIC_VOL;
}
function loadMusic() {
  if (musicLoading) return;
  musicLoading = true;
  if (!ac) { musicFallback(); syncMusic(); return; }
  fetch(MUSIC_URL)
    .then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
    .then(b => new Promise((res, rej) => ac.decodeAudioData(b, res, rej)))
    .then(buf => { musicBuf = buf; syncMusic(); })
    .catch(() => { musicFallback(); syncMusic(); });
}
function syncMusic() {
  const on = !save.muted && !document.hidden;
  if (musicBuf) {
    if (on && !musicSrc) {
      const g = ac.createGain();
      g.gain.value = MUSIC_VOL;
      g.connect(ac.destination);
      musicSrc = ac.createBufferSource();
      musicSrc.buffer = musicBuf;
      musicSrc.loop = true;
      musicSrc.connect(g);
      musicSrc.start();
    } else if (!on && musicSrc) {
      musicSrc.stop();
      musicSrc.disconnect();
      musicSrc = null;
    }
    return;
  }
  if (!musicEl) { loadMusic(); return; }
  if (!on) musicEl.pause();
  else if (musicEl.paused) musicEl.play().catch(() => {});
}
document.addEventListener('visibilitychange', () => { if (ac) syncMusic(); });

function tone(f0, f1, dur, type = 'sine', vol = 0.2, delay = 0) {
  if (!ac || save.muted) return;
  const t0 = ac.currentTime + delay;
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, t0);
  o.frequency.exponentialRampToValueAtTime(Math.max(f1, 1), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g);
  g.connect(master);
  o.start(t0);
  o.stop(t0 + dur + 0.02);
}

function noise(dur, vol, freq) {
  if (!ac || save.muted) return;
  if (!noiseBuf) {
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 0.5, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const t0 = ac.currentTime;
  const s = ac.createBufferSource();
  const f = ac.createBiquadFilter();
  const g = ac.createGain();
  s.buffer = noiseBuf;
  f.type = 'bandpass';
  f.frequency.value = freq;
  f.Q.value = 0.8;
  g.gain.setValueAtTime(vol, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  s.connect(f); f.connect(g); g.connect(master);
  s.start(t0);
  s.stop(t0 + dur);
}

// voice clips from the "huss" and "almost" memes (sounds/)
const clips = {};
['huss', 'huss3', 'almost'].forEach(n => {
  const a = new Audio(`sounds/${n}.mp3`);
  a.preload = 'auto';
  clips[n] = a;
});
function voice(name, vol) {
  const a = clips[name];
  if (!a || save.muted) return;
  a.pause();
  a.currentTime = 0;
  a.volume = vol;
  a.play().catch(() => {});
}

const sfx = {
  bounce(kind, effort) {
    const j = rand(0.94, 1.06);
    if (kind === 'pad') { tone(160 * j, 760 * j, 0.28, 'sine', 0.22); tone(320 * j, 1100 * j, 0.18, 'triangle', 0.05); }
    else if (kind === 'mud') tone(110 * j, 60, 0.14, 'sine', 0.2);
    else if (kind === 'big') tone(200 * j, 520 * j, 0.16, 'triangle', 0.13);
    else if (kind === 'soft') tone(260 * j, 340 * j, 0.07, 'triangle', 0.06);
    else tone(230 * j, 430 * j, 0.11, 'triangle', 0.1);
    if (kind === 'pad' || effort) voice('huss', 0.7);
  },
  wall() { tone(150, 90, 0.07, 'square', 0.04); },
  bonk() { tone(180, 120, 0.06, 'square', 0.04); },
  pop() { noise(0.22, 0.5, 1400); tone(420, 70, 0.22, 'square', 0.07); voice('almost', 0.8); },
  spike() { noise(0.25, 0.5, 2600); tone(700, 90, 0.25, 'sawtooth', 0.06); voice('almost', 0.8); },
  thud() { tone(110, 45, 0.16, 'sine', 0.3); noise(0.08, 0.15, 400); },
  spawn() { tone(330, 660, 0.09, 'sine', 0.08); },
  gate() { tone(180, 720, 0.45, 'sawtooth', 0.05); tone(360, 1440, 0.45, 'sine', 0.06); },
  win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, f * 1.01, 0.22, 'triangle', 0.14, i * 0.085)); clips.huss.pause(); voice('huss3', 0.8); },
  click() { tone(520, 640, 0.05, 'square', 0.04); },
  nope() { tone(160, 120, 0.12, 'square', 0.05); },
};

// ---------- input ----------
const keys = { left: false, right: false, up: false, down: false };
const KEYMAP = {
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'up', KeyW: 'up', Space: 'up', ArrowDown: 'down', KeyS: 'down',
};

addEventListener('keydown', e => {
  unlockAudio();
  const k = KEYMAP[e.code];
  if (k) { keys[k] = true; e.preventDefault(); }
  if (e.code === 'Enter') e.preventDefault();
  if (e.repeat) return;
  onPress(e.code);
});
addEventListener('keyup', e => {
  const k = KEYMAP[e.code];
  if (k) keys[k] = false;
});
addEventListener('blur', () => {
  for (const k in keys) keys[k] = false;
  if (state === 'play') pause();
});

function toGame(e) {
  const b = cv.getBoundingClientRect();
  return { x: (e.clientX - b.left) / b.width * W, y: (e.clientY - b.top) / b.height * H };
}
const inside = (p, it) => p.x >= it.x && p.x <= it.x + it.w && p.y >= it.y && p.y <= it.y + it.h;

cv.addEventListener('pointermove', e => {
  if (!menu) return;
  const p = toGame(e);
  let over = false;
  menu.items.forEach((it, i) => { if (inside(p, it)) { menu.focus = i; over = true; } });
  cv.style.cursor = over ? 'pointer' : 'default';
});
cv.addEventListener('pointerdown', e => {
  unlockAudio();
  cv.focus();
  if (!menu) return;
  const p = toGame(e);
  menu.items.forEach((it, i) => { if (inside(p, it)) { menu.focus = i; activate(i); } });
});

// touch buttons, only shown on touch screens
const touchUI = document.getElementById('touch');
if (window.matchMedia && matchMedia('(pointer: coarse)').matches) {
  touchUI.hidden = false;
  touchUI.querySelectorAll('button').forEach(btn => {
    const k = btn.dataset.key, act = btn.dataset.act;
    const down = e => {
      e.preventDefault();
      unlockAudio();
      btn.classList.add('on');
      if (k) keys[k] = true;
      if (act === 'pop') onPress('KeyX');
      if (act === 'pause') onPress('Escape');
    };
    const up = e => {
      e.preventDefault();
      btn.classList.remove('on');
      if (k) keys[k] = false;
    };
    btn.addEventListener('pointerdown', down);
    btn.addEventListener('pointerup', up);
    btn.addEventListener('pointercancel', up);
    btn.addEventListener('pointerleave', up);
  });
}

// ---------- game state ----------
let state = 'title';
let menu = null;
let time = 0;

let lvlIndex = 0, lvl = null, grid = [];
let spawn = { c: 2, r: 2 }, exit = { c: 0, r: 0 };
let buttons = [], gates = [], gateOpen = false, gateAnim = 0;
let padMeta = new Map(), falling = [];
let ball = null, deaths = 0, lvlTime = 0, respawnTimer = 0;
let particles = [], floaters = [];
let shake = 0, clearT = 0, newBest = false;
let titleBall = { x: 120, y: 400, vx: 140, vy: 0, sx: 1, sy: 1 };

const cellAt = (c, r) => (c < 0 || c >= COLS || r < 0) ? '#' : r >= ROWS ? '.' : grid[r][c];
const isSolid = ch => ch === '#' || ch === '~' || ch === 'P' || ch === 'B' || (ch === 'G' && !gateOpen);
const solidAt = (c, r) => isSolid(cellAt(c, r));
const padPass = ch => ch === '.' || ch === '^' || ch === 'v' || ch === 'E' || (ch === 'G' && gateOpen);
const isRock = ch => ch === '#' || ch === 'B';

function startLevel(i) {
  lvlIndex = i;
  lvl = LEVELS[i];
  curTheme = THEMES[lvl.theme] || THEMES.street;
  grid = lvl.map.map(row => row.split(''));
  buttons = [];
  gates = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const ch = grid[r][c];
      if (ch === 'S') { spawn = { c, r }; grid[r][c] = '.'; }
      else if (ch === 'E') exit = { c, r };
      else if (ch === 'B') buttons.push({ c, r });
      else if (ch === 'G') gates.push({ c, r });
    }
  }
  padMeta = new Map();
  falling = [];
  particles = [];
  floaters = [];
  gateOpen = false;
  gateAnim = 0;
  deaths = 0;
  lvlTime = 0;
  shake = 0;
  state = 'play';
  menu = null;
  cv.style.cursor = 'default';
  respawn(true);
}

function respawn(first) {
  let r = spawn.r;
  while (r > 1 && solidAt(spawn.c, r)) r--;
  ball = {
    x: spawn.c * T + T / 2, y: r * T + T / 2,
    vx: 0, vy: -60, alive: true, mud: false,
    sx: 0.4, sy: 0.4, look: 1, blink: 0, age: 0, gone: 0,
  };
  respawnTimer = 0;
  burst(ball.x, ball.y, C.ball, 8, 110);
  if (!first) floater(ball.x, ball.y - 26, pick(tr('quipsBack')));
  sfx.spawn();
}

function die(cause) {
  if (!ball.alive || state !== 'play') return;
  ball.alive = false;
  deaths++;
  let c = clamp(Math.floor(ball.x / T), 0, COLS - 1);
  let r = Math.floor(ball.y / T);
  if (r < ROWS) {
    r = Math.max(r, 0);
    while (r > 0 && isSolid(cellAt(c, r))) r--;
    falling.push({ c, y: r * T, vy: cause === 'pop' ? -120 : 0, n: deaths });
  }
  burst(ball.x, ball.y, C.ball, 22, 320);
  burst(ball.x, ball.y, C.paper, 8, 200);
  floater(ball.x, ball.y - 20, pick(tr('quipsPop')));
  shake = cause === 'pop' ? 5 : 7;
  if (cause === 'spike') sfx.spike(); else sfx.pop();
  respawnTimer = 0.75;
}

function popSelf() {
  if (ball && ball.alive && ball.age > 0.15) die('pop');
}

function win() {
  state = 'clear';
  clearT = 0;
  sfx.win();
  confetti(exit.c * T + T / 2, exit.r * T + 6, 50);
  const prev = save.best[lvlIndex];
  const stars = starsFor(deaths, lvl.par);
  newBest = !!prev && (deaths < prev.pops || (deaths === prev.pops && lvlTime < prev.time));
  if (!prev || newBest) save.best[lvlIndex] = { pops: deaths, time: Math.round(lvlTime * 10) / 10, stars };
  save.unlocked = Math.max(save.unlocked, Math.min(LEVELS.length, lvlIndex + 2));
  persist();
  const last = lvlIndex === LEVELS.length - 1;
  menu = listMenu([
    { label: () => last ? tr('finish') : tr('next'), act: () => last ? openEnd() : startLevel(lvlIndex + 1) },
    { label: () => tr('retry'), act: () => startLevel(lvlIndex) },
    { label: () => tr('menu'), act: openTitle },
  ], W / 2, 300, 250, 44, 10);
}

const starsFor = (pops, par) => pops <= par ? 3 : pops <= par + 2 ? 2 : 1;

// ---------- physics ----------
function stepBall(dt) {
  const b = ball;
  b.age += dt;

  const dir = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
  const max = b.mud ? RUN * 0.55 : RUN;
  if (dir) { b.vx += dir * ACCEL * dt; b.look = dir; }
  else b.vx = approach(b.vx, 0, DRAG * dt);
  b.vx = clamp(b.vx, -max, max);
  b.vy = Math.min(b.vy + GRAV * dt, 950);

  // horizontal
  b.x += b.vx * dt;
  if (b.vx !== 0) {
    const c = Math.floor((b.vx > 0 ? b.x + R : b.x - R) / T);
    const r0 = Math.floor((b.y - R) / T), r1 = Math.floor((b.y + R - 0.01) / T);
    let hit = false, onlyLow = true;
    for (let r = r0; r <= r1; r++) {
      if (solidAt(c, r)) { hit = true; if (r !== r1) onlyLow = false; }
    }
    if (hit) {
      if (onlyLow && (b.y + R) - r1 * T < 6) {
        // basically cleared that corner, let it through
        b.y = r1 * T - R - 0.01;
      } else {
        b.x = b.vx > 0 ? c * T - R - 0.01 : (c + 1) * T + R + 0.01;
        if (Math.abs(b.vx) > 90) { sfx.wall(); b.sx = 0.75; b.sy = 1.2; }
        b.vx = -b.vx * 0.45; // walls bounce you back too
      }
    }
  }

  // vertical
  b.y += b.vy * dt;
  const c0 = Math.floor((b.x - R) / T), c1 = Math.floor((b.x + R - 0.01) / T);
  if (b.vy > 0) {
    const r = Math.floor((b.y + R) / T);
    const hits = [];
    for (let c = c0; c <= c1; c++) if (solidAt(c, r)) hits.push(c);
    if (hits.length) {
      b.y = r * T - R - 0.01;
      land(r, hits);
    }
  } else if (b.vy < 0) {
    const r = Math.floor((b.y - R) / T);
    const hits = [];
    for (let c = c0; c <= c1; c++) if (solidAt(c, r)) hits.push(c);
    if (hits.length === 1 && c0 !== c1) {
      // clipped a ceiling corner by a few px: slide past it
      const c = hits[0];
      const over = c === c0 ? (c + 1) * T - (b.x - R) : (b.x + R) - c * T;
      if (over < 7) { b.x += c === c0 ? over : -over; hits.length = 0; }
    }
    if (hits.length) {
      b.y = (r + 1) * T + R + 0.01;
      b.vy = 40;
      b.sy = 0.8; b.sx = 1.15;
      sfx.bonk();
    }
  }

  if (b.y - R > H) return die('fall');

  // spikes + exit
  const x0 = b.x - R + 2, x1 = b.x + R - 2, y0 = b.y - R + 2, y1 = b.y + R - 2;
  const hitBox = (x, y, w, h) => x0 < x + w && x1 > x && y0 < y + h && y1 > y;
  for (let r = Math.floor(y0 / T); r <= Math.floor(y1 / T); r++) {
    for (let c = Math.floor(x0 / T); c <= Math.floor(x1 / T); c++) {
      const ch = cellAt(c, r);
      if (ch === '^' && hitBox(c * T + 5, r * T + 13, 22, 19)) return die('spike');
      if (ch === 'v' && hitBox(c * T + 5, r * T, 22, 16)) return die('spike');
    }
  }
  if (hitBox(exit.c * T + 4, exit.r * T + 2, 24, 30)) win();
}

function land(r, cols) {
  const b = ball;
  const types = cols.map(c => grid[r] ? grid[r][c] : '#');
  let kind;
  if (types.includes('P')) kind = keys.down ? 'normal' : 'pad';
  else if (types.every(t => t === '~')) kind = 'mud';
  else kind = keys.up ? 'big' : keys.down ? 'soft' : 'normal';

  b.mud = kind === 'mud';
  b.vy = -BOUNCE[kind];

  const squash = { pad: [1.45, 0.5], big: [1.35, 0.58], normal: [1.28, 0.66], soft: [1.12, 0.85], mud: [1.4, 0.55] }[kind];
  b.sx = squash[0];
  b.sy = squash[1];

  if (kind === 'pad') {
    cols.forEach(c => { const m = padMeta.get(r * COLS + c); if (m) m.squish = 1; });
  }
  const fx = b.x, fy = b.y + R;
  if (kind === 'mud') {
    for (let i = 0; i < 4; i++) particles.push(part(fx + rand(-8, 8), fy, rand(-40, 40), rand(-80, -30), C.mudTop, rand(2, 4), 0.5));
  } else if (kind !== 'soft') {
    for (let i = 0; i < 3; i++) particles.push(part(fx + rand(-8, 8), fy, rand(-60, 60), rand(-40, -10), 'rgba(255,255,255,.7)', rand(1.5, 3), 0.35));
  }
  // huss on every bounce that takes effort: big ones, or while running
  const effort = kind === 'big' || (kind === 'normal' && Math.abs(b.vx) > 60);
  sfx.bounce(kind, effort);
  if (effort || kind === 'pad') {
    if (!floaters.some(f => f.huss && f.life > 0.55)) floaters.push({ x: b.x + rand(-10, 10), y: b.y - 26, text: 'huss', life: 0.75, huss: true });
    particles.push(part(b.x + rand(-6, 6), b.y - R, rand(-50, 50), rand(-160, -90), '#9fd8ff', 2.2, 0.45));
  }
}

function stepPads(dt) {
  for (let i = falling.length - 1; i >= 0; i--) {
    const p = falling[i];
    p.vy = Math.min(p.vy + GRAV * dt, 1100);
    p.y += p.vy * dt;
    if (p.y > H + 40) { falling.splice(i, 1); continue; }
    let r = Math.max(0, Math.floor(p.y / T));
    if (r >= ROWS) continue;
    while (r + 1 < ROWS && padPass(cellAt(p.c, r + 1))) r++;
    if (r + 1 >= ROWS) continue; // nothing under it, let it drop off screen
    if (cellAt(p.c, r + 1) === '~') r++; // mud swallows it, top ends up flush with the mud
    if (p.y >= r * T) {
      settle(p, r);
      falling.splice(i, 1);
    }
  }
}

function settle(p, r) {
  const ch = grid[r][p.c];
  const cx = p.c * T + T / 2, cy = r * T + T / 2;
  if (ch === 'E') {
    // don't let bodies block the flag
    burst(cx, cy, C.pad, 12, 160);
    return;
  }
  grid[r][p.c] = 'P';
  padMeta.set(r * COLS + p.c, { n: p.n, squish: 0.9 });
  sfx.thud();
  burst(cx, r * T + T, 'rgba(255,255,255,.8)', 6, 90);
  if (ch === '^' || ch === 'v') burst(cx, cy, C.spike, 8, 140);
  if (ch === '~') burst(cx, r * T, C.mudTop, 10, 120);
  if (ball && ball.alive) {
    const b = ball;
    if (b.x + R > p.c * T && b.x - R < p.c * T + T && b.y + R > r * T && b.y - R < r * T + T) {
      b.y = r * T - R - 0.5;
      b.vy = -BOUNCE.pad;
    }
  }
  checkButtons();
}

function checkButtons() {
  if (gateOpen || !buttons.length) return;
  if (buttons.every(b => cellAt(b.c, b.r - 1) === 'P')) {
    gateOpen = true;
    shake = 4;
    sfx.gate();
    const g = gates[0];
    if (g) floater(g.c * T + T / 2, g.r * T - 10, tr('click'));
  }
}

// ---------- particles ----------
function part(x, y, vx, vy, color, size, life, grav = 600) {
  return { x, y, vx, vy, color, size, life, max: life, grav, rot: rand(0, 6), spin: rand(-8, 8), square: false };
}
function burst(x, y, color, n, speed) {
  for (let i = 0; i < n; i++) {
    const a = rand(0, Math.PI * 2), s = rand(speed * 0.3, speed);
    particles.push(part(x, y, Math.cos(a) * s, Math.sin(a) * s - 60, color, rand(2, 4.5), rand(0.35, 0.7)));
  }
}
const CONFETTI = ['#ff6b2c', '#ffe14d', '#22c3a6', '#fff8ec', '#e8f25a', '#8f6bd8'];
function confetti(x, y, n) {
  for (let i = 0; i < n; i++) {
    const p = part(x, y, rand(-260, 260), rand(-520, -160), pick(CONFETTI), rand(3, 6), rand(0.9, 1.6), 700);
    p.square = true;
    particles.push(p);
  }
}
function floater(x, y, text) {
  floaters.push({ x, y, text, life: 1 });
}

// ---------- menus ----------
function listMenu(defs, cx, y, w, h, gap) {
  return { items: defs.map((d, i) => ({ ...d, x: cx - w / 2, y: y + i * (h + gap), w, h })), focus: 0 };
}

function firstUnbeaten() {
  for (let i = 0; i < Math.min(save.unlocked, LEVELS.length); i++) if (!save.best[i]) return i;
  return Math.min(save.unlocked, LEVELS.length) - 1;
}

function openTitle() {
  state = 'title';
  menu = listMenu([
    { label: () => Object.keys(save.best).length ? tr('cont') : tr('play'), act: () => startLevel(firstUnbeaten()) },
    { label: () => tr('levels'), act: openSelect },
    { label: () => tr('sound') + ': ' + (save.muted ? tr('off') : tr('on')), act: toggleMute },
    { label: () => tr('langBtn'), act: toggleLang },
  ], W / 2, 248, 250, 42, 10);
}

function openSelect() {
  state = 'select';
  // 5 columns; cards shrink to fit however many levels there are
  const rows = Math.ceil(LEVELS.length / 5);
  const cw = 150, gap = 12, ch = Math.min(112, Math.floor((330 - (rows - 1) * gap) / rows));
  const x0 = (W - (5 * cw + 4 * gap)) / 2, y0 = 108;
  const items = LEVELS.map((L, i) => ({
    card: i,
    x: x0 + (i % 5) * (cw + gap), y: y0 + Math.floor(i / 5) * (ch + gap), w: cw, h: ch,
    act: () => i < save.unlocked ? startLevel(i) : sfx.nope(),
  }));
  items.push({ label: () => tr('back'), x: W / 2 - 110, y: 456, w: 220, h: 40, act: openTitle });
  menu = { items, focus: Math.min(save.unlocked - 1, LEVELS.length - 1), grid: true };
}

function openEnd() {
  state = 'end';
  particles = [];
  menu = listMenu([{ label: () => tr('menu'), act: openTitle }], W / 2, 400, 220, 44, 0);
}

function pause() {
  if (state !== 'play') return;
  state = 'pause';
  for (const k in keys) keys[k] = false;
  menu = listMenu([
    { label: () => tr('resume'), act: resume },
    { label: () => tr('restart'), act: () => startLevel(lvlIndex) },
    { label: () => tr('menu'), act: openTitle },
  ], W / 2, 236, 240, 44, 10);
}
function resume() { state = 'play'; menu = null; }

function toggleMute() { save.muted = !save.muted; persist(); syncMusic(); }
function toggleLang() { save.lang = save.lang === 'pt' ? 'en' : 'pt'; document.documentElement.lang = save.lang; persist(); }

function nav(dx, dy) {
  const n = menu.items.length;
  let f = menu.focus;
  if (menu.grid) {
    const cards = n - 1;
    if (f === n - 1) { if (dy < 0) f = Math.min(cards - 1, Math.floor((cards - 1) / 5) * 5 + 2); }
    else {
      if (dx) f = clamp(f + dx, 0, n - 2);
      if (dy > 0) f = f + 5 < cards ? f + 5 : n - 1;
      if (dy < 0 && f >= 5) f -= 5;
    }
  } else if (dy) f = (f + dy + n) % n;
  if (f !== menu.focus) { menu.focus = f; sfx.click(); }
}

function activate(i) {
  const it = menu && menu.items[i];
  if (!it) return;
  if (state === 'clear' && clearT < 0.35) return;
  sfx.click();
  it.act();
}

function onPress(code) {
  if (code === 'KeyM') { toggleMute(); return; }
  if (state === 'play') {
    if (code === 'KeyX' || code === 'KeyJ' || code === 'KeyK') popSelf();
    else if (code === 'KeyR') startLevel(lvlIndex);
    else if (code === 'Escape' || code === 'KeyP') pause();
    return;
  }
  if (state === 'pause') {
    if (code === 'Escape' || code === 'KeyP') { resume(); return; }
    if (code === 'KeyR') { startLevel(lvlIndex); return; }
  }
  if (state === 'clear' && code === 'KeyR' && clearT > 0.35) { startLevel(lvlIndex); return; }
  if (state === 'select' && code === 'Escape') { openTitle(); return; }
  if (state === 'title' && code === 'KeyL') { toggleLang(); return; }
  if (!menu) return;
  if (code === 'ArrowUp' || code === 'KeyW') nav(0, -1);
  else if (code === 'ArrowDown' || code === 'KeyS') nav(0, 1);
  else if (code === 'ArrowLeft' || code === 'KeyA') nav(-1, 0);
  else if (code === 'ArrowRight' || code === 'KeyD') nav(1, 0);
  else if (code === 'Enter' || code === 'NumpadEnter' || code === 'Space') activate(menu.focus);
}

// ---------- update ----------
function update(dt) {
  time += dt;
  if (state === 'pause') return;

  if (state === 'play') {
    lvlTime += dt;
    if (ball.alive) stepBall(dt);
    else if ((respawnTimer -= dt) <= 0) respawn(false);
    stepPads(dt);
  }
  if (state === 'clear') {
    clearT += dt;
    ball.gone = Math.min(1, ball.gone + dt * 4);
  }

  if (gateOpen) gateAnim = Math.min(1, gateAnim + dt * 2.5);
  for (const m of padMeta.values()) m.squish = Math.max(0, m.squish - dt * 5);

  if (ball) relaxSquash(ball, dt);
  if (ball) {
    ball.blink -= dt;
    if (ball.blink < -3 - Math.random() * 3) ball.blink = 0.12;
  }

  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.vy += p.grav * dt;
    p.vx *= 1 - dt * 1.5;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.rot += p.spin * dt;
    if ((p.life -= dt) <= 0) particles.splice(i, 1);
  }
  for (let i = floaters.length - 1; i >= 0; i--) {
    const f = floaters[i];
    f.y -= 30 * dt;
    if ((f.life -= dt * 0.9) <= 0) floaters.splice(i, 1);
  }
  shake = Math.max(0, shake - dt * 30);

  if (state === 'title') stepTitleBall(dt);
  if (state === 'end' && Math.random() < dt * 14) {
    const p = part(rand(0, W), -10, rand(-40, 40), rand(40, 120), pick(CONFETTI), rand(3, 6), 4, 120);
    p.square = true;
    particles.push(p);
  }
}

function relaxSquash(b, dt) {
  const stretch = 1 + clamp(Math.abs(b.vy) / BOUNCE.pad, 0, 1) * 0.16;
  const k = Math.min(1, dt * 14);
  b.sy += (stretch - b.sy) * k;
  b.sx += (1 / stretch - b.sx) * k;
}

function stepTitleBall(dt) {
  const b = titleBall;
  b.vy += GRAV * dt;
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  const floor = 15 * T;
  if (b.y + R > floor) {
    b.y = floor - R;
    b.vy = -(Math.random() < 0.25 ? BOUNCE.big : BOUNCE.normal);
    b.sx = 1.3; b.sy = 0.64;
  }
  if (b.x > W - 40) { b.x = W - 40; b.vx = -Math.abs(b.vx); }
  if (b.x < 40) { b.x = 40; b.vx = Math.abs(b.vx); }
  relaxSquash(b, dt);
}

// ---------- drawing ----------
// Theme: in this town everybody goes out partying... except you. huss huss huss.
// Every level is a different spot in town; the ball is a basketball, the exit is a hoop.
const THEMES = {
  dusk:   { sky: ['#ffb36b', '#d4637a', '#4a2c63'], stars: 0.1, moon: false, block: 'concrete', scene: 'home' },
  street: { sky: ['#17123a', '#2a1d5c', '#4b2c6e'], stars: 1, moon: true, block: 'asphalt', scene: 'street' },
  court:  { sky: ['#0d1634', '#1b2a55', '#2c3d6e'], stars: 1, moon: true, block: 'court', scene: 'court' },
  main:   { sky: ['#1a1238', '#2b1a52', '#4a2466'], stars: 0.7, moon: true, block: 'brick', scene: 'main' },
  club:   { sky: ['#12092a', '#2a0f45', '#5a1a5e'], stars: 0.5, moon: false, block: 'neon', scene: 'clubOut' },
  door:   { sky: ['#140a2c', '#24103f', '#3d1450'], stars: 0, moon: false, block: 'neon', scene: 'clubDoor' },
  disco:  { sky: ['#06030d', '#120822', '#1d0c31'], stars: 0, moon: false, block: 'neon', scene: 'disco' },
  gym:    { sky: ['#3a3048', '#463a56', '#54465f'], stars: 0, moon: false, block: 'wood', scene: 'gym' },
  roof:   { sky: ['#0b0f2e', '#1b1c4a', '#3b2a66'], stars: 1, moon: true, block: 'roof', scene: 'roof' },
  party:  { sky: ['#1a0b33', '#3a1257', '#6b1f6a'], stars: 0.6, moon: false, block: 'neon', scene: 'party' },
  valley: { sky: ['#06141c', '#0d2a33', '#1c4a4a'], stars: 0.8, moon: true, block: 'grass', scene: 'valley' },
  burger: { sky: ['#f4e6d0', '#f0dcc0', '#e8cfae'], stars: 0, moon: false, block: 'steel', scene: 'burger' },
};
const NEON = ['#ff3ea5', '#3ef2ff', '#ffe14d', '#7dff6a', '#b36bff'];
const BEAT = 0.3196; // the music's beat, so the party lights pulse with it
let curTheme = THEMES.street;
const sceneCache = {};
const sceneFx = {};

function personShape(g, x, baseY, h, color, arms) {
  // a blocky little party person (not anyone in particular)
  const w = h * 0.36, head = h * 0.3;
  g.fillStyle = color;
  g.fillRect(x - w / 2, baseY - h + head, w, h - head);
  g.fillRect(x - head / 2, baseY - h, head, head * 0.92);
  g.fillRect(x - w / 2 - 3, baseY - h + head + (arms ? -h * 0.32 : 2), 3, h * 0.38);
  g.fillRect(x + w / 2, baseY - h + head + (arms ? -h * 0.32 : 2), 3, h * 0.38);
}

function buildScene(name, th) {
  const cv2 = document.createElement('canvas');
  cv2.width = W; cv2.height = H;
  const g = cv2.getContext('2d');
  const fx = { windows: [], people: [], lamps: [] };
  const sky = g.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, th.sky[0]); sky.addColorStop(0.55, th.sky[1]); sky.addColorStop(1, th.sky[2]);
  g.fillStyle = sky;
  g.fillRect(0, 0, W, H);
  for (let i = 0; i < 90 * th.stars; i++) {
    g.fillStyle = `rgba(255,255,240,${0.25 + hash(i, 7) * 0.6})`;
    const s = hash(i, 9) > 0.9 ? 2.2 : 1.3;
    g.fillRect(hash(i, 1) * W, hash(i, 2) * H * 0.6, s, s);
  }
  if (th.moon) {
    g.fillStyle = 'rgba(255,244,214,.12)';
    g.beginPath(); g.arc(800, 92, 44, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#fff4d6';
    g.beginPath(); g.arc(800, 92, 26, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(200,190,170,.5)';
    g.beginPath(); g.arc(792, 86, 6, 0, Math.PI * 2); g.arc(810, 100, 4, 0, Math.PI * 2); g.fill();
  }
  const sil = 'rgba(14,8,30,.55)', sil2 = 'rgba(14,8,30,.8)';
  const house = (x, w, h, roof, partyChance, seed) => {
    const y = H - h;
    g.fillStyle = sil2;
    g.fillRect(x, y, w, h);
    if (roof) { g.beginPath(); g.moveTo(x - 8, y); g.lineTo(x + w / 2, y - roof); g.lineTo(x + w + 8, y); g.fill(); }
    for (let wy = y + 18; wy < H - 50; wy += 34) {
      for (let wx = x + 14; wx < x + w - 24; wx += 30) {
        const hh = hash(wx + seed, wy);
        if (hh < 0.35) continue;
        if (hh > 1 - partyChance) fx.windows.push({ x: wx, y: wy, w: 16, h: 20, i: fx.windows.length });
        else { g.fillStyle = hh > 0.7 ? '#ffd27a' : 'rgba(255,210,122,.25)'; g.fillRect(wx, wy, 16, 20); }
      }
    }
  };
  const label = (text, x, y, size, color) => {
    g.font = `${size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = color; g.fillText(text, x, y);
  };
  const L = save.lang === 'pt';

  if (name === 'home') {
    for (let i = 0; i < 6; i++) { g.fillStyle = sil; g.beginPath(); g.arc(60 + i * 90, H - 120 - hash(i, 3) * 40, 50, 0, Math.PI * 2); g.fill(); }
    house(520, 320, 230, 90, 0, 3);
    g.fillStyle = 'rgba(40,24,60,.9)'; g.fillRect(560, H - 130, 120, 130); // garage
    g.strokeStyle = 'rgba(255,255,255,.08)'; g.lineWidth = 2;
    for (let yy = H - 120; yy < H; yy += 14) { g.beginPath(); g.moveTo(562, yy); g.lineTo(678, yy); g.stroke(); }
    g.fillStyle = '#ffd27a'; g.fillRect(740, H - 170, 40, 46);
    fx.lamps.push({ x: 760, y: H - 147, r: 70, color: 'rgba(255,210,122,.10)' });
  } else if (name === 'street' || name === 'roof') {
    const tall = name === 'roof';
    let x = -20, i = 0;
    while (x < W + 20) {
      const w = 110 + hash(i, 5) * 80, h = (tall ? 220 : 150) + hash(i, 6) * (tall ? 200 : 90);
      house(x, w, h, tall ? 0 : 30 + hash(i, 8) * 30, tall ? 0.18 : 0.3, i * 13);
      x += w + 14; i++;
    }
    if (tall) fx.fireworks = true;
  } else if (name === 'court') {
    let x = -10, i = 0;
    while (x < W) { const w = 120 + hash(i, 4) * 60; house(x, w, 120 + hash(i, 2) * 80, 26, 0.25, i * 7); x += w + 20; i++; }
    g.strokeStyle = 'rgba(190,205,255,.16)'; g.lineWidth = 1.5;
    for (let k = -H; k < W; k += 18) {
      g.beginPath(); g.moveTo(k, H); g.lineTo(k + 240, H - 240); g.stroke();
      g.beginPath(); g.moveTo(k + 240, H); g.lineTo(k, H - 240); g.stroke();
    }
    g.fillStyle = 'rgba(30,30,50,.9)';
    for (let px2 = 0; px2 < W; px2 += 160) g.fillRect(px2, H - 250, 5, 250);
    for (const lx of [200, 740]) {
      g.fillStyle = '#20203a'; g.fillRect(lx - 3, 120, 6, H - 120); g.fillRect(lx - 22, 112, 44, 10);
      fx.lamps.push({ x: lx, y: 124, r: 170, color: 'rgba(255,240,190,.13)', cone: true });
    }
  } else if (name === 'main') {
    let x = 20, i = 0;
    const signs = L ? ['FECHADO', 'FOI PRA FESTA', 'VOLTO NUNCA', 'FECHADO'] : ['CLOSED', 'GONE PARTYING', 'BACK NEVER', 'CLOSED'];
    while (x < W) {
      const w = 180 + hash(i, 4) * 40, h = 230 + hash(i, 5) * 60;
      house(x, w, h, 0, 0.05, i * 31);
      const stripe = ['#c94b4b', '#3e7cc9', '#3fa36b', '#c9a23e'][i % 4];
      for (let s = 0; s < 8; s++) { g.fillStyle = s % 2 ? stripe : '#f4ead8'; g.fillRect(x + 10 + s * (w - 20) / 8, H - 150, (w - 20) / 8, 16); }
      g.fillStyle = '#f4ead8'; g.fillRect(x + w / 2 - 58, H - 118, 116, 24);
      label(signs[i % 4], x + w / 2, H - 105, 14, '#3a2450');
      x += w + 30; i++;
    }
  } else if (name === 'clubOut' || name === 'clubDoor') {
    const near = name === 'clubDoor';
    const bx = near ? 120 : 380, bw = near ? 720 : 460;
    g.fillStyle = 'rgba(10,4,22,.92)'; g.fillRect(bx, near ? 60 : 160, bw, H);
    g.strokeStyle = 'rgba(255,255,255,.04)'; g.lineWidth = 1;
    for (let yy = near ? 70 : 170; yy < H; yy += 14) for (let xx = bx + ((yy / 14) % 2) * 14; xx < bx + bw; xx += 28) g.strokeRect(xx, yy, 28, 14);
    fx.sign = { x: bx + bw / 2, y: near ? 120 : 210, size: near ? 64 : 44, text: L ? 'FESTA' : 'PARTY' };
    for (let k = 0; k < (near ? 5 : 3); k++) fx.windows.push({ x: bx + 40 + k * (bw - 80) / (near ? 5 : 3), y: near ? 190 : 270, w: 60, h: 34, i: k });
    const n = near ? 6 : 9;
    for (let k = 0; k < n; k++) fx.people.push({ x: (near ? 60 : 40) + k * (near ? 150 : 38), base: H - 64, h: 52 + hash(k, 3) * 16, c: k, dance: near ? 0.5 : 0.25 });
  } else if (name === 'disco') {
    fx.disco = true;
    for (let k = 0; k < 16; k++) fx.people.push({ x: 50 + k * 58, base: H - 64, h: 48 + hash(k, 3) * 20, c: k, dance: 1 });
  } else if (name === 'gym') {
    g.fillStyle = '#5b4a66'; g.fillRect(0, 0, W, 300);
    for (let r2 = 0; r2 < 6; r2++) { g.fillStyle = r2 % 2 ? '#3d3148' : '#463956'; g.fillRect(0, 300 + r2 * 34, W, 34); }
    // scoreboard: you vs the party
    g.fillStyle = '#1b1426'; g.fillRect(300, 150, 200, 90);
    g.strokeStyle = '#8a7a98'; g.lineWidth = 4; g.strokeRect(300, 150, 200, 90);
    label(L ? 'VOCÊ' : 'YOU', 350, 174, 16, '#ffe14d'); label(L ? 'FESTA' : 'PARTY', 450, 174, 16, '#ff3ea5');
    label('99', 350, 210, 34, '#ffe14d'); label('0', 450, 210, 34, '#ff3ea5');
    for (const wx of [130, 820]) {
      g.fillStyle = '#c94b4b'; g.fillRect(wx - 70, 232, 140, 50);
      label('HUSS', wx, 258, 30, '#fff8ec');
    }
    // high windows: the party outside, flashing
    for (let k = 0; k < 3; k++) { g.fillStyle = 'rgba(15,10,30,.8)'; g.fillRect(560 + k * 70 - 4, 150, 58, 44); fx.windows.push({ x: 560 + k * 70, y: 154, w: 50, h: 36, i: k }); }
  } else if (name === 'valley') {
    // huss valley: hills at night, and tall things in the dark that hear you hussing
    for (let layer = 0; layer < 3; layer++) {
      g.fillStyle = ['rgba(10,30,36,.7)', 'rgba(8,22,28,.85)', 'rgba(5,14,18,.95)'][layer];
      g.beginPath(); g.moveTo(0, H);
      for (let x = 0; x <= W; x += 16) g.lineTo(x, 300 + layer * 50 - Math.sin(x / (180 - layer * 40) + layer * 2) * (40 - layer * 8));
      g.lineTo(W, H); g.fill();
    }
    for (let k = 0; k < 7; k++) fx.entities = (fx.entities || []).concat([{ x: 80 + k * 135 + hash(k, 2) * 40, base: 330 + (k % 3) * 40, h: 90 + hash(k, 5) * 70, k }]);
    g.fillStyle = 'rgba(180,230,220,.06)';
    for (let k = 0; k < 4; k++) g.fillRect(0, 380 + k * 22, W, 10);
  } else if (name === 'burger') {
    // burger practice: a fast food kitchen after closing
    for (let yy = 0; yy < H; yy += 32) for (let xx = 0; xx < W; xx += 32) {
      g.fillStyle = ((xx + yy) / 32) % 2 ? '#f6efe4' : '#ead9c2'; g.fillRect(xx, yy, 32, 32);
    }
    g.fillStyle = '#c94b4b'; g.fillRect(0, 300, W, 18);
    g.fillStyle = '#2b2233'; g.fillRect(540, 70, 330, 150);
    label(L ? 'CARDÁPIO' : 'MENU', 705, 92, 20, '#ffe14d');
    for (let k = 0; k < 3; k++) {
      const bx = 600 + k * 105, by = 150;
      g.fillStyle = '#e0a050'; g.beginPath(); g.arc(bx, by - 6, 26, Math.PI, 0); g.fill();
      g.fillStyle = '#6fbf4a'; g.fillRect(bx - 28, by - 6, 56, 6);
      g.fillStyle = '#6b3a22'; g.fillRect(bx - 27, by, 54, 10);
      g.fillStyle = '#e0a050'; g.fillRect(bx - 26, by + 10, 52, 9);
      label(['$3', '$5', 'HUSS'][k], bx, by + 40, 16, '#fff8ec');
    }
    g.fillStyle = '#555b6e'; g.fillRect(40, 240, 360, 60);
    g.fillStyle = '#2b2b3b'; for (let k = 0; k < 9; k++) g.fillRect(52 + k * 38, 246, 30, 4);
    fx.grill = { x: 40, y: 240, w: 360 };
  } else if (name === 'party') {
    let x = -20, i = 0;
    while (x < W + 20) { const w = 120 + hash(i, 5) * 60; house(x, w, 160 + hash(i, 6) * 120, 24, 0.6, i * 5); x += w + 10; i++; }
    fx.fireworks = true; fx.bulbs = true;
    for (let k = 0; k < 14; k++) fx.people.push({ x: 40 + k * 66, base: H - 64, h: 46 + hash(k, 3) * 18, c: k, dance: 1 });
  }
  sceneFx[name] = fx;
  return cv2;
}

function drawSky(themeName) {
  const th = THEMES[themeName] || curTheme;
  const key = th.scene + save.lang;
  if (!sceneCache[key]) sceneCache[key] = buildScene(th.scene, th);
  ctx.drawImage(sceneCache[key], 0, 0, W, H);
  drawSceneFx(th.scene);
}

function drawSceneFx(name) {
  const fx = sceneFx[name];
  if (!fx) return;
  const beat = Math.floor(time / BEAT);
  for (const l of fx.lamps) {
    const gr = ctx.createRadialGradient(l.x, l.y, 4, l.x, l.y + (l.cone ? l.r * 0.6 : 0), l.r);
    gr.addColorStop(0, l.color.replace(/[\d.]+\)$/, '.35)')); gr.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gr; ctx.fillRect(l.x - l.r, l.y - l.r, l.r * 2, l.r * 2.2);
  }
  for (const w of fx.windows) {
    const on = (beat + w.i) % 3 !== 0;
    ctx.fillStyle = on ? NEON[(beat + w.i * 2) % NEON.length] : 'rgba(255,255,255,.08)';
    ctx.globalAlpha = on ? 0.85 : 1;
    ctx.fillRect(w.x, w.y, w.w, w.h);
  }
  ctx.globalAlpha = 1;
  if (fx.sign) {
    const flick = Math.sin(time * 23) > -0.92;
    ctx.font = `${fx.sign.size}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.shadowColor = '#ff3ea5'; ctx.shadowBlur = flick ? 18 : 0;
    ctx.fillStyle = flick ? '#ff7ac4' : '#5a2a48';
    ctx.fillText(fx.sign.text, fx.sign.x, fx.sign.y);
    ctx.shadowBlur = 0;
  }
  if (fx.disco) {
    const cx = W / 2, cy = 60;
    for (let k = 0; k < 6; k++) {
      const a = Math.PI / 2 + Math.sin(time * 0.9 + k * 1.3) * 0.9;
      ctx.fillStyle = NEON[k % NEON.length];
      ctx.globalAlpha = 0.09;
      ctx.beginPath(); ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a - 0.08) * 700, cy + Math.sin(a - 0.08) * 700);
      ctx.lineTo(cx + Math.cos(a + 0.08) * 700, cy + Math.sin(a + 0.08) * 700);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (let k = 0; k < 15; k++) {
      ctx.fillStyle = (k + beat) % 4 === 0 ? NEON[(k + beat) % NEON.length] : 'rgba(255,255,255,.06)';
      ctx.fillRect(k * 64 + 4, H - 60, 56, 20);
    }
  }
  if (fx.entities) {
    for (const e of fx.entities) {
      const sway = Math.sin(time * 0.8 + e.k) * 3;
      ctx.fillStyle = 'rgba(2,6,8,.95)';
      ctx.fillRect(e.x + sway - 5, e.base - e.h, 10, e.h);
      ctx.fillRect(e.x + sway - 9, e.base - e.h - 16, 18, 18);
      const blink = (time * 0.7 + e.k * 0.37) % 4 < 0.12;
      if (!blink) {
        ctx.fillStyle = '#d9ff5a';
        ctx.fillRect(e.x + sway - 6, e.base - e.h - 10, 4, 3);
        ctx.fillRect(e.x + sway + 2, e.base - e.h - 10, 4, 3);
      }
    }
  }
  if (fx.grill) {
    for (let k = 0; k < 12; k++) {
      const fh = 8 + Math.abs(Math.sin(time * 9 + k * 1.7)) * 10;
      ctx.fillStyle = k % 2 ? '#ff9a3c' : '#ffd84d';
      ctx.beginPath();
      ctx.moveTo(fx.grill.x + 12 + k * 29, fx.grill.y);
      ctx.lineTo(fx.grill.x + 20 + k * 29, fx.grill.y - fh);
      ctx.lineTo(fx.grill.x + 28 + k * 29, fx.grill.y);
      ctx.fill();
    }
  }
  for (const p of fx.people) {
    const bob = Math.abs(Math.sin((time / BEAT) * Math.PI + p.c)) * 6 * p.dance;
    personShape(ctx, p.x, p.base - bob, p.h, 'rgba(8,4,18,.85)', p.dance > 0.4 && (beat + p.c) % 2 === 0);
  }
  if (fx.bulbs) {
    ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 10) ctx.lineTo(x, 50 + Math.sin(x / W * Math.PI * 3) * 18);
    ctx.stroke();
    for (let k = 0; k < 24; k++) {
      const x = k * 40 + 20, y = 52 + Math.sin(x / W * Math.PI * 3) * 18;
      ctx.fillStyle = (k + beat) % 2 ? NEON[k % NEON.length] : 'rgba(255,255,255,.2)';
      ctx.beginPath(); ctx.arc(x, y + 4, 5, 0, Math.PI * 2); ctx.fill();
    }
  }
  if (fx.fireworks) {
    for (let k = 0; k < 3; k++) {
      const period = 2.6 + k * 0.7, ph = (time + k * 1.1) % period, n = Math.floor((time + k * 1.1) / period);
      const fxx = 150 + hash(n, k) * 660, fy = 70 + hash(k, n) * 120;
      if (ph < 1.2) {
        const rr2 = ph * 60, a = 1 - ph / 1.2;
        ctx.fillStyle = NEON[(n + k) % NEON.length];
        ctx.globalAlpha = a;
        for (let s = 0; s < 14; s++) {
          const an = s / 14 * Math.PI * 2;
          ctx.fillRect(fxx + Math.cos(an) * rr2, fy + Math.sin(an) * rr2 + ph * ph * 20, 3, 3);
        }
        ctx.globalAlpha = 1;
      }
    }
  }
}

const BLOCKS = {
  concrete: { body: '#5f5a70', top: '#9b95ad', speck: '#4f4a60', shade: '#3e3a4c' },
  asphalt:  { body: '#2f2c3d', top: '#55516a', speck: '#3b3850', shade: '#211f2c', line: '#ffd84d' },
  court:    { body: '#23405e', top: '#3e7d6a', speck: '#1d3650', shade: '#172a40', line: '#f4f6ff' },
  brick:    { body: '#7c3a34', top: '#a9574a', speck: '#5d2622', shade: '#4a1d1a', brick: true },
  neon:     { body: '#1c1030', top: '#2c1a48', speck: '#241540', shade: '#120a20', neon: true },
  wood:     { body: '#b77b44', top: '#d9a066', speck: '#9a6233', shade: '#7d4f28', wood: true },
  roof:     { body: '#4a4660', top: '#7a7494', speck: '#3c384f', shade: '#2e2b3e' },
  grass:    { body: '#2a2233', top: '#3f8a4e', speck: '#3a2f45', shade: '#1c1724' },
  steel:    { body: '#8d93a6', top: '#c3c8d6', speck: '#6f7588', shade: '#5c6174' },
};

function drawRock(c, r) {
  const x = c * T, y = r * T;
  const st = BLOCKS[curTheme.block] || BLOCKS.concrete;
  ctx.fillStyle = st.body;
  ctx.fillRect(x - 0.5, y - 0.5, T + 1, T + 1); // overlap a bit so no seams show when scaled
  const h1 = hash(c, r), h2 = hash(c + 91, r * 7);
  if (st.brick) {
    ctx.fillStyle = st.shade;
    for (let k = 0; k < 4; k++) ctx.fillRect(x, y + k * 8 + 7, T, 1.5);
    for (let k = 0; k < 4; k++) ctx.fillRect(x + ((k % 2) ? 8 : 24), y + k * 8, 1.5, 8);
  } else if (curTheme.block === 'steel') {
    ctx.fillStyle = st.shade;
    ctx.fillRect(x + 4, y + 4, 3, 3); ctx.fillRect(x + T - 7, y + 4, 3, 3);
    ctx.fillRect(x + 4, y + T - 7, 3, 3); ctx.fillRect(x + T - 7, y + T - 7, 3, 3);
  } else if (st.wood) {
    ctx.fillStyle = st.speck;
    for (let k = 0; k < 3; k++) ctx.fillRect(x, y + 10 + k * 8, T, 1.2);
    ctx.fillRect(x + Math.floor(h1 * 28), y + 10, 1.2, 8);
  } else {
    ctx.fillStyle = st.speck;
    ctx.fillRect(x + 4 + Math.floor(h1 * 20), y + 9 + Math.floor(h2 * 14), 4, 3);
    ctx.fillRect(x + 6 + Math.floor(h2 * 18), y + 20 + Math.floor(h1 * 8), 3, 2);
  }
  const up = cellAt(c, r - 1), dn = cellAt(c, r + 1);
  if (!isRock(up) && up !== '~') {
    ctx.fillStyle = st.top;
    ctx.fillRect(x - 0.5, y, T + 1, 6);
    if (st.neon) {
      ctx.fillStyle = NEON[(c + Math.floor(time / BEAT)) % 2 ? 0 : 1];
      ctx.fillRect(x - 0.5, y, T + 1, 2.5);
    } else if (curTheme.block === 'grass') {
      ctx.fillStyle = '#5fbf6a';
      for (let k = 0; k < 4; k++) ctx.fillRect(x + 3 + k * 8 + hash(c, k) * 3, y - 3, 2, 4);
    } else if (st.line && (c % 3 === 1)) {
      ctx.fillStyle = st.line;
      ctx.fillRect(x + 6, y + 2, 16, 2);
    } else {
      ctx.fillStyle = 'rgba(255,255,255,.14)';
      ctx.fillRect(x - 0.5, y, T + 1, 2);
    }
  }
  if (!isRock(dn) && dn !== '~' && r < ROWS - 1) {
    ctx.fillStyle = st.shade;
    ctx.fillRect(x, y + T - 4, T, 4);
  }
}

function drawMud(c, r) {
  // spilled party punch: sticky, eats your bounce
  const x = c * T, y = r * T;
  ctx.fillStyle = '#7d2470';
  ctx.fillRect(x - 0.5, y - 0.5, T + 1, T + 1);
  if (cellAt(c, r - 1) !== '~') {
    ctx.fillStyle = '#d24aa6';
    ctx.beginPath();
    ctx.moveTo(x, y + 7);
    for (let i = 0; i <= 8; i++) {
      const xx = x + i * 4;
      ctx.lineTo(xx, y + 5 + Math.sin(xx * 0.25 + time * 2) * 1.6);
    }
    ctx.lineTo(x + T + 0.5, y + 7);
    ctx.lineTo(x + T + 0.5, y);
    ctx.lineTo(x, y);
    ctx.closePath();
    ctx.fill();
    const h = hash(c, r);
    const ph = (time * 0.5 + h * 3) % 1;
    if (h > 0.35) {
      ctx.strokeStyle = '#ffb3e6';
      ctx.globalAlpha = 1 - ph;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(x + 6 + h * 20, y + 3 - ph * 3, 1 + ph * 3, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    if (h > 0.8) { // a dropped red cup
      ctx.fillStyle = '#e8394a';
      ctx.beginPath(); ctx.moveTo(x + 8, y - 6); ctx.lineTo(x + 20, y - 6); ctx.lineTo(x + 18, y + 4); ctx.lineTo(x + 10, y + 4); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.fillRect(x + 8, y - 6, 12, 2);
    }
  }
}

function drawSpikes(c, r, down) {
  // thumbtacks: the natural enemy of a basketball
  const x = c * T, y = r * T;
  const heads = ['#ff4d6d', '#4dabff', '#ffd84d'];
  for (let i = 0; i < 3; i++) {
    const sx = x + 5.5 + i * 10.5;
    const col = heads[Math.floor(hash(c * 3 + i, r) * 3)];
    ctx.strokeStyle = '#e2e5f0';
    ctx.lineWidth = 2;
    ctx.beginPath();
    if (down) { ctx.moveTo(sx, y + 4); ctx.lineTo(sx, y + 19); }
    else { ctx.moveTo(sx, y + T - 5); ctx.lineTo(sx, y + 12); }
    ctx.stroke();
    const hy = down ? y + 4 : y + T - 4;
    ctx.fillStyle = 'rgba(0,0,0,.35)';
    ctx.beginPath(); ctx.ellipse(sx, hy + 1, 5, 2.6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.ellipse(sx, hy, 5, 2.6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(sx, hy + (down ? 1.5 : -1.5), 2.6, 0, Math.PI * 2); ctx.fill();
  }
}

function drawPlate(c, r) {
  // a big red party button
  const x = c * T, y = r * T;
  const pressed = cellAt(c, r - 1) === 'P';
  ctx.fillStyle = '#2b2b3b';
  rr(x + 2, y - 1, T - 4, 9, 3);
  ctx.fill();
  ctx.fillStyle = pressed ? '#7dff6a' : '#ff3b5c';
  if (pressed) {
    rr(x + 4, y - 2, T - 8, 5, 2);
    ctx.fill();
  } else {
    rr(x + 4, y - 7, T - 8, 9, 4);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.4)';
    ctx.fillRect(x + 7, y - 6, T - 14, 2);
  }
}

function drawGates() {
  // roll-up metal shutter in front of the party
  if (!gates.length || gateAnim >= 1) return;
  const pressed = buttons.filter(b => cellAt(b.c, b.r - 1) === 'P').length;
  const top = gates.reduce((a, g) => g.r < a.r ? g : a, gates[0]);
  const k = 1 - gateAnim;
  for (const g of gates) {
    const x = g.c * T, y = g.r * T;
    const h = T * k;
    ctx.fillStyle = '#8a8fa6';
    ctx.fillRect(x + 3, y, T - 6, h);
    ctx.fillStyle = '#5f6379';
    for (let yy = 4; yy < h; yy += 6) ctx.fillRect(x + 3, y + yy, T - 6, 1.5);
  }
  const n = buttons.length;
  for (let i = 0; i < n; i++) {
    const lx = top.c * T + T / 2 + (i - (n - 1) / 2) * 10, ly = top.r * T + 7;
    ctx.fillStyle = '#1b1426';
    ctx.beginPath();
    ctx.arc(lx, ly, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = i < pressed ? '#7dff6a' : '#ff3b5c';
    ctx.beginPath();
    ctx.arc(lx, ly, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawExit() {
  // the hoop. get the ball in, obviously
  const x = exit.c * T, y = exit.r * T;
  const pulse = 0.5 + Math.sin(time * 3) * 0.5;
  ctx.fillStyle = `rgba(255,170,60,${0.16 + pulse * 0.14})`;
  ctx.beginPath();
  ctx.arc(x + T / 2, y + T / 2, 22 + pulse * 4, 0, Math.PI * 2);
  ctx.fill();
  // pole + arm
  ctx.fillStyle = '#3b3f55';
  ctx.fillRect(x + T + 2, y - 22, 4, T + 22);
  ctx.fillRect(x + T - 4, y - 20, 8, 3);
  // backboard (side view)
  ctx.fillStyle = '#f4f6ff';
  ctx.fillRect(x + T - 6, y - 30, 5, 40);
  ctx.fillStyle = '#e8394a';
  ctx.fillRect(x + T - 6, y - 12, 5, 12);
  // net
  const sway = Math.sin(time * 4) * 1.5;
  ctx.strokeStyle = 'rgba(255,255,255,.85)';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  for (let i = 0; i <= 4; i++) {
    const tx = x + 3 + i * 5.5, bx = x + 8 + i * 3 + sway;
    ctx.moveTo(tx, y + 6); ctx.lineTo(bx, y + 22);
  }
  ctx.moveTo(x + 5, y + 12); ctx.lineTo(x + T - 9, y + 12);
  ctx.moveTo(x + 7 + sway * 0.6, y + 17); ctx.lineTo(x + T - 11 + sway * 0.6, y + 17);
  ctx.stroke();
  // rim
  ctx.fillStyle = '#ff6a1a';
  ctx.fillRect(x + 1, y + 4, T - 6, 3.5);
}

function drawSpawn() {
  const x = spawn.c * T + T / 2, y = spawn.r * T + T / 2;
  ctx.strokeStyle = 'rgba(255,248,236,.35)';
  ctx.lineWidth = 2;
  ctx.setLineDash([4, 5]);
  ctx.lineDashOffset = -time * 12;
  ctx.beginPath();
  ctx.arc(x, y, 14, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
}

function seams(rad, rot, lw) {
  ctx.save();
  ctx.rotate(rot);
  ctx.strokeStyle = C.ballDark;
  ctx.lineWidth = lw;
  ctx.beginPath();
  ctx.moveTo(-rad * 1.2, 0); ctx.lineTo(rad * 1.2, 0);
  ctx.moveTo(0, -rad * 1.2); ctx.lineTo(0, rad * 1.2);
  ctx.moveTo(rad * 0.5, -rad); ctx.quadraticCurveTo(rad * 0.05, 0, rad * 0.5, rad);
  ctx.moveTo(-rad * 0.5, -rad); ctx.quadraticCurveTo(-rad * 0.05, 0, -rad * 0.5, rad);
  ctx.stroke();
  ctx.restore();
}

function drawPad(x, y, meta) {
  // an old you: a flat, popped basketball. still useful
  const s = meta ? meta.squish : 0;
  const sq = s * 7;
  ctx.save();
  rr(x + 2 - sq * 0.4, y + 3 + sq, T - 4 + sq * 0.8, T - 3 - sq, 10);
  ctx.fillStyle = C.pad;
  ctx.fill();
  ctx.clip();
  ctx.translate(x + T / 2, y + T / 2 + 2 + sq / 2);
  seams(14, 0.35 + (meta ? meta.n : 0), 1.6);
  ctx.restore();
  rr(x + 2 - sq * 0.4, y + 3 + sq, T - 4 + sq * 0.8, T - 3 - sq, 10);
  ctx.strokeStyle = C.padDark;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.strokeStyle = '#2a140a';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  const ey = y + 14 + sq * 0.6;
  for (const ex of [x + 11, x + 21]) {
    ctx.beginPath();
    ctx.moveTo(ex - 2.5, ey - 2.5); ctx.lineTo(ex + 2.5, ey + 2.5);
    ctx.moveTo(ex + 2.5, ey - 2.5); ctx.lineTo(ex - 2.5, ey + 2.5);
    ctx.stroke();
  }
  ctx.lineCap = 'butt';
  if (meta) {
    ctx.font = `13px ${HAND}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.lineWidth = 3;
    ctx.strokeStyle = C.pad;
    ctx.strokeText(meta.n, x + T / 2, y + T - 3);
    ctx.fillStyle = '#2a140a';
    ctx.fillText(meta.n, x + T / 2, y + T - 3);
  }
}

function drawBall(b, scale = 1) {
  if (scale <= 0) return;
  const rad = 12 * scale;
  const cx = b.x, cy = b.y + rad - rad * b.sy;
  ctx.save();
  ctx.translate(cx, cy);

  ctx.save();
  ctx.beginPath();
  ctx.ellipse(0, 0, rad * b.sx, rad * b.sy, 0, 0, Math.PI * 2);
  ctx.fillStyle = C.ball;
  ctx.fill();
  ctx.clip();
  ctx.scale(b.sx, b.sy);
  seams(rad, b.x / 12, 1.5 * scale); // rolls as it moves
  ctx.restore();
  ctx.strokeStyle = C.ballDark;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, 0, rad * b.sx, rad * b.sy, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = 'rgba(255,255,255,.4)';
  ctx.beginPath();
  ctx.ellipse(-4.5 * b.sx * scale, -5 * b.sy * scale, 3.4 * scale, 2.2 * scale, -0.5, 0, Math.PI * 2);
  ctx.fill();

  const lx = clamp((b.vx || 0) / RUN, -1, 1) * 2.5;
  const ly = clamp((b.vy || 0) / 900, -1, 1) * 1.6;
  const ey = (-1 + ly) * b.sy * scale;
  const effort = b.sx > 1.3; // squashed hard on a landing: HUSS face
  for (const side of [-1, 1]) {
    const ex = (side * 4.2 + lx) * b.sx * scale;
    if (effort) {
      ctx.strokeStyle = C.ink;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(ex - side * 2.5 * scale, ey - 2 * scale);
      ctx.lineTo(ex + side * 1.5 * scale, ey);
      ctx.lineTo(ex - side * 2.5 * scale, ey + 2 * scale);
      ctx.stroke();
    } else if (b.blink > 0) {
      ctx.strokeStyle = C.ink;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(ex - 2.5 * scale, ey);
      ctx.lineTo(ex + 2.5 * scale, ey);
      ctx.stroke();
    } else {
      ctx.fillStyle = C.paper;
      ctx.beginPath();
      ctx.ellipse(ex, ey, 3.1 * scale, 3.6 * scale * b.sy, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = C.ink;
      ctx.beginPath();
      ctx.arc(ex + lx * 0.4 * scale, ey + ly * 0.5 * scale, 1.7 * scale, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawParticles() {
  for (const p of particles) {
    ctx.globalAlpha = clamp(p.life / p.max * 1.4, 0, 1);
    ctx.fillStyle = p.color;
    if (p.square) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillRect(-p.size / 2, -p.size * 0.3, p.size, p.size * 0.6);
      ctx.restore();
    } else {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

function drawFloaters() {
  ctx.font = `20px ${HAND}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const f of floaters) {
    ctx.globalAlpha = clamp(f.life * 2, 0, 1);
    ctx.lineWidth = 4;
    ctx.strokeStyle = C.paper;
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillStyle = C.ink;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

function drawHints() {
  if (!lvl.hints) return;
  ctx.font = `22px ${HAND}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(14,8,30,.75)';
  ctx.fillStyle = 'rgba(255,248,236,.92)';
  for (const h of lvl.hints) { ctx.strokeText(loc(h), h.c * T, h.r * T + 24); ctx.fillText(loc(h), h.c * T, h.r * T + 24); }
}

function drawHud() {
  ctx.fillStyle = 'rgba(14,8,30,.6)';
  ctx.fillRect(0, 0, W, 34);
  ctx.fillRect(0, H - 30, W, 30);
  ctx.textBaseline = 'middle';
  ctx.font = `17px ${FONT}`;
  ctx.fillStyle = C.hud;
  ctx.textAlign = 'left';
  ctx.fillText(`${lvlIndex + 1}  ${loc(lvl.name)}`, 14, 17);

  ctx.textAlign = 'right';
  const over = deaths > lvl.par;
  const right = W - 14;
  ctx.fillText(fmtTime(lvlTime), right, 17);
  const popsText = `${tr('pops')} ${deaths}  /  ${tr('par')} ${lvl.par}`;
  ctx.fillStyle = over ? '#ffb48c' : C.hud;
  ctx.fillText(popsText, right - 70, 17);

  ctx.font = `14px ${FONT}`;
  ctx.fillStyle = 'rgba(217,205,234,.6)';
  ctx.textAlign = 'center';
  ctx.fillText(tr('hudHelp'), W / 2, H - 15);
}

function drawLevel() {
  drawSky();
  drawHints();
  drawSpawn();
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const ch = grid[r][c];
      if (ch === '#' || ch === 'B') drawRock(c, r);
      else if (ch === '~') drawMud(c, r);
      else if (ch === '^') drawSpikes(c, r, false);
      else if (ch === 'v') drawSpikes(c, r, true);
    }
  }
  for (const b of buttons) drawPlate(b.c, b.r);
  drawExit();
  for (const [key, meta] of padMeta) {
    const r = Math.floor(key / COLS), c = key % COLS;
    drawPad(c * T, r * T, meta);
  }
  for (const p of falling) drawPad(p.c * T, p.y, { n: p.n, squish: 0 });
  drawGates();
  if (ball && (ball.alive || state === 'clear')) {
    const s = state === 'clear' ? 1 - ball.gone : Math.min(1, ball.age * 6 + 0.3);
    drawBall(ball, s);
  }
  drawParticles();
  drawFloaters();
  drawHud();
}

function panel(x, y, w, h) {
  ctx.fillStyle = 'rgba(36,24,51,.35)';
  rr(x + 5, y + 8, w, h, 20);
  ctx.fill();
  ctx.fillStyle = C.paper;
  rr(x, y, w, h, 20);
  ctx.fill();
  ctx.strokeStyle = C.rock;
  ctx.lineWidth = 4;
  ctx.stroke();
}

function drawButton(it, focused) {
  const lift = focused ? 3 : 0;
  ctx.fillStyle = C.rock;
  rr(it.x, it.y + 4, it.w, it.h, it.h / 2);
  ctx.fill();
  ctx.fillStyle = focused ? C.ball : C.paper;
  rr(it.x, it.y - lift, it.w, it.h, it.h / 2);
  ctx.fill();
  ctx.strokeStyle = C.rock;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = focused ? C.paper : C.ink;
  ctx.font = `21px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(it.label(), it.x + it.w / 2, it.y + it.h / 2 - lift + 1);
}

function drawStar(cx, cy, r, filled) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5;
    const rad = i % 2 ? r * 0.45 : r;
    ctx.lineTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad);
  }
  ctx.closePath();
  ctx.fillStyle = filled ? C.flag : 'rgba(53,36,74,.15)';
  ctx.fill();
  ctx.lineJoin = 'round';
  ctx.strokeStyle = filled ? C.rock : 'rgba(53,36,74,.3)';
  ctx.lineWidth = 2;
  ctx.stroke();
}

function drawMenuItems() {
  menu.items.forEach((it, i) => { if (it.label) drawButton(it, i === menu.focus); });
}

function drawGround() {
  ctx.fillStyle = '#2f2c3d';
  ctx.fillRect(0, 15 * T, W, 2 * T);
  ctx.fillStyle = '#55516a';
  ctx.fillRect(0, 15 * T, W, 6);
  ctx.fillStyle = '#ffd84d';
  for (let c = 0; c < COLS; c += 3) ctx.fillRect(c * T + 6, 15 * T + 26, 40, 4);
}

function drawTitle() {
  drawSky('street');
  drawGround();

  const text = 'Bounce Back!';
  ctx.font = `96px ${FONT}`;
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  const widths = [...text].map(ch => ctx.measureText(ch).width);
  const total = widths.reduce((a, b) => a + b, 0);
  let x = (W - total) / 2;
  const base = 168;
  [...text].forEach((ch, i) => {
    const ph = time * 3.2 - i * 0.42;
    const hop = Math.abs(Math.sin(ph));
    const sq = hop < 0.18 ? 0.82 + hop : 1;
    const y = base - hop * 26;
    ctx.save();
    ctx.translate(x + widths[i] / 2, y);
    ctx.scale(1 / sq, sq);
    ctx.fillStyle = C.ball;
    ctx.fillText(ch, -widths[i] / 2 + 5, 6);
    ctx.fillStyle = ch === '!' ? C.flag : C.paper;
    ctx.fillText(ch, -widths[i] / 2, 0);
    ctx.lineWidth = 3;
    ctx.strokeStyle = C.rock;
    ctx.strokeText(ch, -widths[i] / 2, 0);
    ctx.restore();
    x += widths[i];
  });

  // "HUSS HUSS HUSS" over the title; the words take turns kicking on the music's beat
  const kick = Math.floor(time / BEAT) % 3;
  ctx.font = `46px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.lineJoin = 'round';
  for (let i = 0; i < 3; i++) {
    const on = i === kick;
    ctx.save();
    ctx.translate(W / 2 + (i - 1) * 150, 62);
    ctx.rotate((i - 1) * 0.06 - 0.03);
    ctx.scale(on ? 1.16 : 1, on ? 1.16 : 1);
    ctx.lineWidth = 8;
    ctx.strokeStyle = C.rock;
    ctx.strokeText('HUSS', 0, 0);
    ctx.fillStyle = on ? C.flag : C.ball;
    ctx.fillText('HUSS', 0, 0);
    ctx.restore();
  }

  ctx.font = `26px ${HAND}`;
  ctx.textAlign = 'center';
  ctx.lineWidth = 5;
  ctx.strokeStyle = 'rgba(14,8,30,.8)';
  ctx.strokeText(tr('tagline'), W / 2, 214);
  ctx.fillStyle = C.paper;
  ctx.fillText(tr('tagline'), W / 2, 214);

  drawMenuItems();

  ctx.font = `15px ${FONT}`;
  ctx.fillStyle = 'rgba(255,248,236,.8)';
  ctx.fillText(tr('controls'), W / 2, 466);

  drawBall({ ...titleBall, blink: Math.sin(time * 1.3) > 0.985 ? 1 : 0 });
}

function drawSelect() {
  drawSky('street');
  drawGround();
  ctx.font = `44px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = C.rock;
  ctx.fillText(tr('pick'), W / 2 + 3, 79);
  ctx.fillStyle = C.paper;
  ctx.fillText(tr('pick'), W / 2, 76);

  menu.items.forEach((it, i) => {
    if (!('card' in it)) return;
    const locked = it.card >= save.unlocked;
    const best = save.best[it.card];
    const focused = i === menu.focus;
    const lift = focused && !locked ? 4 : 0;
    ctx.fillStyle = C.rock;
    rr(it.x, it.y + 5, it.w, it.h, 16);
    ctx.fill();
    ctx.fillStyle = locked ? C.locked : focused ? C.ball : C.paper;
    rr(it.x, it.y - lift, it.w, it.h, 16);
    ctx.fill();
    ctx.strokeStyle = C.rock;
    ctx.lineWidth = 3;
    ctx.stroke();

    const cx = it.x + it.w / 2, top = it.y - lift;
    ctx.textAlign = 'center';
    ctx.fillStyle = focused && !locked ? C.paper : C.ink;
    const k = it.h / 112; // card scale
    if (locked) {
      const ly = top + it.h / 2 - 6;
      ctx.fillStyle = C.rock;
      rr(cx - 11, ly, 22, 18, 4);
      ctx.fill();
      ctx.strokeStyle = C.rock;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(cx, ly, 7, Math.PI, 0);
      ctx.stroke();
      return;
    }
    ctx.font = `${Math.round(38 * Math.max(k, 0.62))}px ${FONT}`;
    ctx.fillText(it.card + 1, cx, top + 48 * k + (k < 1 ? 4 : 0));
    ctx.font = `${k < 1 ? 13 : 17}px ${HAND}`;
    ctx.fillText(loc(LEVELS[it.card].name), cx, top + 72 * k + (k < 1 ? 3 : 0));
    const stars = best ? best.stars : 0;
    for (let s = 0; s < 3; s++) drawStar(cx - 20 + s * 20, top + 93 * k + (k < 1 ? 1 : 0), k < 1 ? 6.5 : 9, s < stars);
  });
  drawMenuItems();
}

function drawPause() {
  ctx.fillStyle = 'rgba(36,24,51,.45)';
  ctx.fillRect(0, 0, W, H);
  panel(W / 2 - 170, 150, 340, 252);
  ctx.font = `38px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = C.rock;
  ctx.fillText(tr('paused'), W / 2, 210);
  drawMenuItems();
}

function drawClear() {
  const k = Math.min(1, clearT * 4);
  const ease = 1 - Math.pow(1 - k, 3);
  ctx.fillStyle = `rgba(36,24,51,${0.4 * ease})`;
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.translate(0, (1 - ease) * 40);
  ctx.globalAlpha = ease;
  panel(W / 2 - 190, 86, 380, 380);

  ctx.font = `42px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = C.rock;
  ctx.fillText(tr('cleared'), W / 2, 142);

  const stars = starsFor(deaths, lvl.par);
  for (let s = 0; s < 3; s++) {
    const pop = clamp((clearT - 0.25 - s * 0.18) * 6, 0, 1);
    const sc = pop < 1 ? pop * 1.25 : 1;
    drawStar(W / 2 - 52 + s * 52, 190, 20 * Math.max(sc, 0.001), s < stars && pop > 0);
  }

  ctx.font = `24px ${HAND}`;
  ctx.fillStyle = C.ink;
  ctx.fillText(`${tr('pops')}: ${deaths}   (${tr('par')} ${lvl.par})`, W / 2, 246);
  ctx.fillText(`${tr('time')}: ${fmtTime(lvlTime)}`, W / 2, 274);
  if (newBest) {
    ctx.fillStyle = C.ball;
    ctx.fillText(tr('newBest'), W / 2 + 120, 156);
  }
  drawMenuItems();
  ctx.restore();
}

function drawEnd() {
  drawSky('party');
  drawGround();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.font = `72px ${FONT}`;
  ctx.fillStyle = C.rock;
  ctx.fillText(tr('endTitle'), W / 2 + 4, 154);
  ctx.fillStyle = C.paper;
  ctx.fillText(tr('endTitle'), W / 2, 150);
  ctx.lineWidth = 3;
  ctx.strokeStyle = C.rock;
  ctx.strokeText(tr('endTitle'), W / 2, 150);

  let pops = 0, stars = 0;
  for (const k in save.best) { pops += save.best[k].pops; stars += save.best[k].stars; }
  ctx.font = `30px ${HAND}`;
  ctx.fillStyle = C.paper;
  ctx.fillText(tr('endLine'), W / 2, 210);

  ctx.font = `46px ${FONT}`;
  ctx.fillStyle = C.ball;
  ctx.fillText(pops, W / 2 - 130, 292);
  ctx.fillStyle = C.flag;
  ctx.fillText(`${stars}/${LEVELS.length * 3}`, W / 2 + 130, 292);
  ctx.font = `22px ${HAND}`;
  ctx.fillStyle = C.paper;
  ctx.fillText(tr('endPops'), W / 2 - 130, 322);
  ctx.fillText(tr('endStars'), W / 2 + 130, 322);

  drawParticles();
  drawMenuItems();
}

function render() {
  ctx.setTransform(px, 0, 0, px, 0, 0);
  ctx.fillStyle = C.rock;
  ctx.fillRect(0, 0, W, H);
  if (shake > 0) ctx.translate(rand(-shake, shake), rand(-shake, shake));

  if (state === 'title') drawTitle();
  else if (state === 'select') drawSelect();
  else if (state === 'end') drawEnd();
  else {
    drawLevel();
    if (state === 'pause') drawPause();
    if (state === 'clear') drawClear();
  }
}

// ---------- loop ----------
const STEP = 1 / 120;
let last = performance.now(), acc = 0;
function frame(now) {
  acc += Math.min((now - last) / 1000, 0.1);
  last = now;
  while (acc >= STEP) { update(STEP); acc -= STEP; }
  render();
  requestAnimationFrame(frame);
}

// test hook for the level solver script (tools/solve.py); only exists with ?solver in the URL
if (/[?&]solver/.test(location.search)) {
  save.muted = true;
  window.__bb = {
    load(i) { startLevel(i); },
    info() { return { state, deaths, nf: falling.length, age: ball.age, alive: ball.alive, x: ball.x, y: ball.y, vx: ball.vx, vy: ball.vy, gate: gateOpen, levels: LEVELS.length, par: lvl.par, exit }; },
    snap() {
      return {
        ball: { ...ball }, falling: falling.map(p => ({ ...p })),
        pads: [...padMeta].map(([k, m]) => [k, { ...m }]), gateOpen, gateAnim, deaths, state, respawnTimer, lvlTime,
      };
    },
    restore(s) {
      // the grid is the level map plus a body ('P') wherever one has settled
      grid = lvl.map.map(row => row.split(''));
      grid[spawn.r][spawn.c] = '.';
      for (const [k] of s.pads) grid[Math.floor(k / COLS)][k % COLS] = 'P';
      ball = { ...s.ball }; falling = s.falling.map(p => ({ ...p }));
      padMeta = new Map(s.pads.map(([k, m]) => [k, { ...m }]));
      gateOpen = s.gateOpen; gateAnim = s.gateAnim; deaths = s.deaths; state = s.state;
      respawnTimer = s.respawnTimer; lvlTime = s.lvlTime; particles = []; floaters = [];
    },
    step(h, v, pop, n) {
      keys.left = h < 0; keys.right = h > 0; keys.up = v < 0; keys.down = v > 0;
      if (pop) popSelf();
      for (let i = 0; i < n && state === 'play'; i++) update(STEP);
      particles = []; floaters = [];
      return state;
    },
  };
}

document.documentElement.lang = save.lang;
openTitle();
requestAnimationFrame(frame);
cv.focus();
})();
