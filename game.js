// ── Theme ──────────────────────────────────────────────
const root = document.documentElement;
const savedTheme = localStorage.getItem('tetris-theme');
if (savedTheme === 'dark' || (!savedTheme && matchMedia('(prefers-color-scheme: dark)').matches))
  root.dataset.theme = 'dark';

document.getElementById('themeToggle').addEventListener('click', () => {
  root.dataset.theme = root.dataset.theme === 'dark' ? '' : 'dark';
  localStorage.setItem('tetris-theme', root.dataset.theme || 'light');
  draw();
});

// ── Music (Web Audio API — Korobeiniki theme) ──────────
const AC = window.AudioContext || window.webkitAudioContext;
let audioCtx      = null;
let musicMuted    = localStorage.getItem('tetris-music') === 'off';
let scheduledNodes = [];
let loopTimer      = null;
let musicStarted   = false;

const musicBtn = document.getElementById('musicBtn');
if (musicMuted) musicBtn.classList.add('music-muted');

const BPM  = 160;
const BEAT = 60 / BPM;

// [freq_hz, beats]  — 0 = rest
const MELODY = [
  // Part A
  [659,1],[494,.5],[523,.5],[587,1],[523,.5],[494,.5],
  [440,1],[440,.5],[523,.5],[659,1],[587,.5],[523,.5],
  [494,1.5],[523,.5],[587,1],[659,1],
  [523,1],[440,1],[440,1],[0,1],
  // Part A (repeat)
  [659,1],[494,.5],[523,.5],[587,1],[523,.5],[494,.5],
  [440,1],[440,.5],[523,.5],[659,1],[587,.5],[523,.5],
  [494,1.5],[523,.5],[587,1],[659,1],
  [523,1],[440,1],[440,2],
  // Part B
  [0,.5],[587,1.5],[698,.5],[880,1],[784,.5],[698,.5],
  [659,1.5],[523,.5],[659,1],[587,.5],[523,.5],
  [494,1],[494,.5],[523,.5],[587,1],[659,1],
  [523,1],[440,1],[440,1],[0,1],
  [0,.5],[587,1.5],[698,.5],[880,1],[784,.5],[698,.5],
  [659,1.5],[523,.5],[659,1],[587,.5],[523,.5],
  [494,1],[494,.5],[523,.5],[587,1],[659,1],
  [523,1],[440,1],[440,2],
];
const TOTAL_BEATS = MELODY.reduce((s,[,b]) => s + b, 0);

function ensureCtx() {
  if (!audioCtx) audioCtx = new AC();
  if (audioCtx.state === 'suspended') audioCtx.resume();
}

function scheduleNote(freq, start, dur) {
  if (freq === 0) return;
  const osc  = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = 'square';
  osc.frequency.setValueAtTime(freq, start);
  gain.gain.setValueAtTime(0.06, start);
  gain.gain.exponentialRampToValueAtTime(0.001, start + dur * 0.92);
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start(start);
  osc.stop(start + dur);
  scheduledNodes.push(osc);
}

function stopMusic() {
  clearTimeout(loopTimer);
  scheduledNodes.forEach(n => { try { n.stop(); } catch(_){} });
  scheduledNodes = [];
}

function playLoop() {
  if (musicMuted || !audioCtx) return;
  stopMusic();
  let t = audioCtx.currentTime + 0.05;
  MELODY.forEach(([freq, beats]) => {
    scheduleNote(freq, t, beats * BEAT * 0.95);
    t += beats * BEAT;
  });
  loopTimer = setTimeout(playLoop, TOTAL_BEATS * BEAT * 1000 - 100);
}

function startMusic() {
  ensureCtx();
  playLoop();
}

musicBtn.addEventListener('click', () => {
  musicMuted = !musicMuted;
  musicBtn.classList.toggle('music-muted', musicMuted);
  localStorage.setItem('tetris-music', musicMuted ? 'off' : 'on');
  if (musicMuted) stopMusic();
  else startMusic();
});

function tryStartMusic() {
  if (!musicStarted && !musicMuted) {
    musicStarted = true;
    startMusic();
  }
}
document.addEventListener('keydown', tryStartMusic);
document.addEventListener('click',   tryStartMusic);

// ── Constants ──────────────────────────────────────────
const COLS = 10, ROWS = 20, CELL = 30;
const NEXT_CELL = 28;

const SHAPES = [
  [[1,1,1,1]],
  [[1,1],[1,1]],
  [[0,1,0],[1,1,1]],
  [[0,1,1],[1,1,0]],
  [[1,1,0],[0,1,1]],
  [[1,0,0],[1,1,1]],
  [[0,0,1],[1,1,1]],
];
const COLORS       = ['#00BCD4','#FFEB3B','#9C27B0','#4CAF50','#F44336','#2196F3','#FF9800'];
const SCORE_TABLE  = [0, 100, 300, 500, 800];
const DROP_INTERVALS = [800,700,600,500,400,300,200,150,100,80];

// ── Canvas ─────────────────────────────────────────────
const boardCanvas = document.getElementById('board');
const ctx         = boardCanvas.getContext('2d');
const nextCanvas  = document.getElementById('next');
const nctx        = nextCanvas.getContext('2d');

// ── State ──────────────────────────────────────────────
let board, current, next, score, level, lines, gameOver, lastDrop, rafId;

function init() {
  board    = Array.from({length: ROWS}, () => Array(COLS).fill(0));
  score    = 0; level = 1; lines = 0;
  gameOver = false; lastDrop = null;
  updateHUD();
  document.getElementById('overlay').classList.remove('active');
  next = randomPiece();
  spawnPiece();
  cancelAnimationFrame(rafId);
  rafId = requestAnimationFrame(gameLoop);
}

function randomPiece() {
  const idx = Math.floor(Math.random() * SHAPES.length);
  return { shape: SHAPES[idx], color: COLORS[idx], x: 3, y: 0 };
}

function spawnPiece() {
  current = { ...next, x: Math.floor((COLS - next.shape[0].length) / 2), y: 0 };
  next    = randomPiece();
  if (!isValid(current, 0, 0)) {
    gameOver = true;
    document.getElementById('finalScore').textContent = score;
    document.getElementById('overlay').classList.add('active');
  }
}

function rotate(shape) {
  const rows = shape.length, cols = shape[0].length;
  return Array.from({length: cols}, (_, c) =>
    Array.from({length: rows}, (_, r) => shape[rows - 1 - r][c])
  );
}

function isValid(piece, dx, dy, shape) {
  const s = shape || piece.shape;
  for (let r = 0; r < s.length; r++) {
    for (let c = 0; c < s[r].length; c++) {
      if (!s[r][c]) continue;
      const nx = piece.x + c + dx;
      const ny = piece.y + r + dy;
      if (nx < 0 || nx >= COLS || ny >= ROWS) return false;
      if (ny >= 0 && board[ny][nx]) return false;
    }
  }
  return true;
}

function lockPiece() {
  for (let r = 0; r < current.shape.length; r++)
    for (let c = 0; c < current.shape[r].length; c++)
      if (current.shape[r][c]) {
        const ny = current.y + r;
        if (ny >= 0) board[ny][current.x + c] = current.color;
      }
  clearLines();
  spawnPiece();
}

function clearLines() {
  let cleared = 0;
  for (let r = ROWS - 1; r >= 0; r--) {
    if (board[r].every(c => c !== 0)) {
      board.splice(r, 1);
      board.unshift(Array(COLS).fill(0));
      cleared++; r++;
    }
  }
  if (cleared) {
    lines += cleared;
    score += SCORE_TABLE[cleared] * level;
    level = Math.min(10, Math.floor(lines / 10) + 1);
    updateHUD();
  }
}

function updateHUD() {
  document.getElementById('scoreVal').textContent = score;
  document.getElementById('levelVal').textContent = level;
  document.getElementById('linesVal').textContent = lines;
}

// ── Draw helpers ───────────────────────────────────────
function cssProp(name) {
  return getComputedStyle(root).getPropertyValue(name).trim();
}

function drawCell(c, x, y, color) {
  c.fillStyle = color;
  c.fillRect(x * CELL + 1, y * CELL + 1, CELL - 2, CELL - 2);
  c.fillStyle = 'rgba(255,255,255,.25)';
  c.fillRect(x * CELL + 1, y * CELL + 1, CELL - 2, 5);
}

function drawGhost() {
  let dy = 0;
  while (isValid(current, 0, dy + 1)) dy++;
  if (dy === 0) return;
  ctx.globalAlpha = 0.22;
  for (let r = 0; r < current.shape.length; r++)
    for (let c = 0; c < current.shape[r].length; c++)
      if (current.shape[r][c]) {
        ctx.fillStyle = current.color;
        ctx.fillRect((current.x+c)*CELL+1, (current.y+r+dy)*CELL+1, CELL-2, CELL-2);
      }
  ctx.globalAlpha = 1;
}

function draw() {
  const bg   = cssProp('--surface');
  const grid = cssProp('--outline-v') || cssProp('--divider');

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, boardCanvas.width, boardCanvas.height);

  ctx.strokeStyle = grid;
  ctx.lineWidth = .5;
  for (let r = 0; r <= ROWS; r++) {
    ctx.beginPath(); ctx.moveTo(0, r*CELL); ctx.lineTo(COLS*CELL, r*CELL); ctx.stroke();
  }
  for (let c = 0; c <= COLS; c++) {
    ctx.beginPath(); ctx.moveTo(c*CELL, 0); ctx.lineTo(c*CELL, ROWS*CELL); ctx.stroke();
  }

  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++)
      if (board[r][c]) drawCell(ctx, c, r, board[r][c]);

  if (!gameOver && current) {
    drawGhost();
    for (let r = 0; r < current.shape.length; r++)
      for (let c = 0; c < current.shape[r].length; c++)
        if (current.shape[r][c]) drawCell(ctx, current.x+c, current.y+r, current.color);
  }

  // Next piece
  nctx.fillStyle = bg;
  nctx.fillRect(0, 0, nextCanvas.width, nextCanvas.height);
  if (next) {
    const offX = Math.floor((4 - next.shape[0].length) / 2);
    const offY = Math.floor((4 - next.shape.length)    / 2);
    for (let r = 0; r < next.shape.length; r++)
      for (let c = 0; c < next.shape[r].length; c++)
        if (next.shape[r][c]) {
          nctx.fillStyle = next.color;
          nctx.fillRect((offX+c)*NEXT_CELL+1, (offY+r)*NEXT_CELL+1, NEXT_CELL-2, NEXT_CELL-2);
          nctx.fillStyle = 'rgba(255,255,255,.25)';
          nctx.fillRect((offX+c)*NEXT_CELL+1, (offY+r)*NEXT_CELL+1, NEXT_CELL-2, 4);
        }
  }
}

// ── Game loop ──────────────────────────────────────────
function gameLoop(ts) {
  if (gameOver) { draw(); return; }
  if (lastDrop === null) lastDrop = ts;
  if (ts - lastDrop >= DROP_INTERVALS[level - 1]) {
    if (isValid(current, 0, 1)) current.y++;
    else lockPiece();
    lastDrop = ts;
  }
  draw();
  rafId = requestAnimationFrame(gameLoop);
}

// ── Input ──────────────────────────────────────────────
function handleKey(e) {
  if (gameOver) return;
  switch (e.code) {
    case 'ArrowLeft':  if (isValid(current,-1,0)) current.x--; break;
    case 'ArrowRight': if (isValid(current, 1,0)) current.x++; break;
    case 'ArrowDown':
      if (isValid(current,0,1)) { current.y++; score++; updateHUD(); }
      break;
    case 'ArrowUp': {
      const rotated = rotate(current.shape);
      for (const dx of [0, 1, -1, 2, -2]) {
        if (isValid(current, dx, 0, rotated)) { current.shape = rotated; current.x += dx; break; }
      }
      break;
    }
    case 'Space':
      e.preventDefault();
      while (isValid(current,0,1)) { current.y++; score += 2; }
      lockPiece(); updateHUD(); lastDrop = null;
      break;
    default: return;
  }
  e.preventDefault();
  draw();
}

document.addEventListener('keydown', handleKey);
document.getElementById('restartBtn').addEventListener('click', init);
document.getElementById('overlayRestartBtn').addEventListener('click', init);

// ── Start ──────────────────────────────────────────────
init();
