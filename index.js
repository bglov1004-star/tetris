// ── Theme ──────────────────────────────────────────────
const root = document.documentElement;
const savedTheme = localStorage.getItem('tetris-theme');
if (savedTheme === 'dark' || (!savedTheme && matchMedia('(prefers-color-scheme: dark)').matches))
  root.dataset.theme = 'dark';

document.getElementById('themeToggle').addEventListener('click', () => {
  root.dataset.theme = root.dataset.theme === 'dark' ? '' : 'dark';
  localStorage.setItem('tetris-theme', root.dataset.theme || 'light');
  drawPreview();
});

// ── Mini board preview animation ──────────────────────
const canvas = document.getElementById('preview');
const ctx    = canvas.getContext('2d');
const PC = 15;          // cell size (px)
const PC_COLS = 10, PC_ROWS = 20;

const SHAPES = [
  [[1,1,1,1]], [[1,1],[1,1]], [[0,1,0],[1,1,1]],
  [[0,1,1],[1,1,0]], [[1,1,0],[0,1,1]],
  [[1,0,0],[1,1,1]], [[0,0,1],[1,1,1]],
];
const COLORS = ['#00BCD4','#FFEB3B','#9C27B0','#4CAF50','#F44336','#2196F3','#FF9800'];

// Static decorative locked blocks at the bottom
const previewBoard = Array.from({length: PC_ROWS}, () => Array(PC_COLS).fill(0));
[
  {r:17, cols:[0,1,2,3,4,5,6,8,9], c:'#2196F3'},
  {r:18, cols:[0,1,2,3,4,5,6,7,8,9], c:'#4CAF50'},
  {r:19, cols:[0,1,2,3,5,6,7,8,9], c:'#FF9800'},
].forEach(({r,cols,c}) => cols.forEach(col => previewBoard[r][col] = c));

// Slowly falling demo pieces
const demoPieces = [
  {shape: SHAPES[0], color: COLORS[0], x: 3, y: -1},
  {shape: SHAPES[2], color: COLORS[2], x: 6, y: -4},
  {shape: SHAPES[6], color: COLORS[6], x: 1, y: -7},
];
let tick = 0;

function drawPCell(x, y, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x * PC + 1, y * PC + 1, PC - 2, PC - 2);
  ctx.fillStyle = 'rgba(255,255,255,.25)';
  ctx.fillRect(x * PC + 1, y * PC + 1, PC - 2, 3);
}

function drawPreview() {
  const cs = getComputedStyle(root);
  const bg   = cs.getPropertyValue('--surface').trim();
  const grid = cs.getPropertyValue('--outline-v').trim() || cs.getPropertyValue('--divider').trim();

  ctx.fillStyle = bg || '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = grid || '#e0e0e0';
  ctx.lineWidth = .5;
  for (let r = 0; r <= PC_ROWS; r++) {
    ctx.beginPath(); ctx.moveTo(0, r*PC); ctx.lineTo(PC_COLS*PC, r*PC); ctx.stroke();
  }
  for (let c = 0; c <= PC_COLS; c++) {
    ctx.beginPath(); ctx.moveTo(c*PC, 0); ctx.lineTo(c*PC, PC_ROWS*PC); ctx.stroke();
  }

  for (let r = 0; r < PC_ROWS; r++)
    for (let c = 0; c < PC_COLS; c++)
      if (previewBoard[r][c]) drawPCell(c, r, previewBoard[r][c]);

  demoPieces.forEach(p => {
    for (let r = 0; r < p.shape.length; r++)
      for (let c = 0; c < p.shape[r].length; c++)
        if (p.shape[r][c] && p.y + r >= 0 && p.y + r < PC_ROWS)
          drawPCell(p.x + c, p.y + r, p.color);
  });
}

function animatePreview() {
  tick++;
  if (tick % 20 === 0) {
    demoPieces.forEach(p => {
      p.y++;
      if (p.y > 16) p.y = -Math.floor(Math.random() * 6) - 2;
    });
  }
  drawPreview();
  requestAnimationFrame(animatePreview);
}

animatePreview();
