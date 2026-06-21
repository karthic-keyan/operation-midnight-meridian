/**
 * ═══════════════════════════════════════════════════════════════
 *  OPERATION MIDNIGHT MERIDIAN — Main Game Engine
 *  
 *  A tactical submarine logistics and code-breaking game.
 *  Features a retro-radar map with day/night hemisphere cycle
 *  tied to the June Solstice, and a Turing-inspired cipher panel.
 *
 *  Uses HTML5 Canvas + requestAnimationFrame for rendering.
 * ═══════════════════════════════════════════════════════════════
 */

import { CipherEngine } from './cipher.js';
import { TutorialTour } from './tutorial.js';

// ════════════════════════════════════════════
//  CONFIGURATION
// ════════════════════════════════════════════

const CONFIG = {
  /** How fast game time advances (hours per real second) */
  TIME_SPEED: 0.4,

  /** Radar scan line rotation speed (radians per second) */
  SCAN_SPEED: Math.PI * 0.6,

  /** Radar ring count */
  RING_COUNT: 5,

  /** Grid line count per axis */
  GRID_LINES: 12,

  /** Padding around the radar circle (pixels) */
  RADAR_PADDING: 50,

  /** Number of noise particles on screen */
  MAX_NOISE: 60,

  /** Colors matching CSS variables */
  COLORS: {
    BG:           '#020504',
    GRID:         '#0a2a0a',
    RING:         '#0a4a1a',
    RING_BRIGHT:  '#0a5a2a',
    CROSSHAIR:    '#0a5a1a',
    EQUATOR:      '#ff9f1c',
    SCAN:         '#00ff41',
    SCAN_TRAIL:   '#00ff41',
    BLIP_FRIENDLY:'#00d4ff',
    BLIP_ENEMY:   '#ff3333',
    BLIP_UNKNOWN: '#ff9f1c',
    TEXT:         '#00ff41',
    TEXT_DIM:     '#0a5a1a',
    COMPASS:      '#0a8a2a',
    NIGHT:        '#020810',
    DAY_TINT:     '#0a200a',
  },
};


// ════════════════════════════════════════════
//  DOM REFERENCES
// ════════════════════════════════════════════

const canvas = document.getElementById('radar-canvas');
const ctx = canvas.getContext('2d');

// HUD elements
const timeValueEl       = document.getElementById('time-value');
const scoreValueEl      = document.getElementById('score-value');
const sunIndicatorEl    = document.getElementById('sun-indicator');
const northLightFillEl  = document.getElementById('north-light-fill');
const southLightFillEl  = document.getElementById('south-light-fill');
const northStatusEl     = document.getElementById('north-status');
const southStatusEl     = document.getElementById('south-status');
const subListEl         = document.getElementById('sub-list');

// Cipher panel elements
const encryptedTextEl   = document.getElementById('encrypted-text');
const decodedTextEl     = document.getElementById('decoded-text');
const offsetInputEl     = document.getElementById('offset-input');
const offsetSliderEl    = document.getElementById('offset-slider');
const offsetDecBtn      = document.getElementById('offset-dec');
const offsetIncBtn      = document.getElementById('offset-inc');
const decodeBtnEl       = document.getElementById('decode-btn');
const hintBtnEl         = document.getElementById('hint-btn');
const feedbackEl        = document.getElementById('decode-feedback');
const messageLogEl      = document.getElementById('message-log');
const rotationCountEl   = document.getElementById('rotation-count');
const cipherStatusEl    = document.getElementById('cipher-status');
const alphaOutputEl     = document.getElementById('alpha-output');

// Speed buttons
const speedBtns = document.querySelectorAll('.speed-btn');


// ════════════════════════════════════════════
//  GAME STATE
// ════════════════════════════════════════════

const state = {
  /** Current solar time (0–24 hours, float) */
  time: 6.0,

  /** Game speed multiplier (0 = paused) */
  speed: 1,

  /** Radar scan angle (radians) */
  scanAngle: 0,

  /** Northern hemisphere light level (0–1) */
  northLight: 0.5,

  /** Southern hemisphere light level (0–1) */
  southLight: 0.5,

  /** Array of Submarine entities */
  submarines: [],

  /** Array of noise/static particles */
  noiseParticles: [],

  /** Player score */
  score: 0,

  /** Messages decoded count */
  messagesDecoded: 0,

  /** Track whether we already fired the midnight event this cycle */
  midnightFired: false,

  /** Previous frame timestamp */
  lastTimestamp: 0,

  /** DPI scaling factor for sharp rendering */
  dpr: window.devicePixelRatio || 1,
};


// ════════════════════════════════════════════
//  SUBMARINE CLASS
// ════════════════════════════════════════════

class Submarine {
  /**
   * @param {string} designation - Sub identifier (e.g. "USS-ALPHA")
   * @param {string} type - 'friendly' | 'enemy' | 'unknown'
   * @param {number} x - Position X (-1 to 1, relative to radar)
   * @param {number} y - Position Y (-1 to 1; negative = north)
   * @param {number} heading - Movement direction (radians)
   * @param {number} speed - Movement speed (units per second)
   */
  constructor(designation, type, x, y, heading, speed) {
    this.designation = designation;
    this.type = type;
    this.x = x;
    this.y = y;
    this.heading = heading;
    this.speed = speed;
    this.pulsePhase = Math.random() * Math.PI * 2;
    this.trailHistory = [];
    this.maxTrailLength = 20;
  }

  /** Update position each frame */
  update(dt) {
    // Store trail point
    this.trailHistory.push({ x: this.x, y: this.y });
    if (this.trailHistory.length > this.maxTrailLength) {
      this.trailHistory.shift();
    }

    // Move along heading
    this.x += Math.cos(this.heading) * this.speed * dt;
    this.y += Math.sin(this.heading) * this.speed * dt;

    // Pulse animation
    this.pulsePhase += dt * 3;

    // Boundary reflection — keep within radar disc
    const dist = Math.sqrt(this.x * this.x + this.y * this.y);
    if (dist > 0.88) {
      // Reflect heading
      const nx = this.x / dist;
      const ny = this.y / dist;
      const dot = Math.cos(this.heading) * nx + Math.sin(this.heading) * ny;
      this.heading = Math.atan2(
        Math.sin(this.heading) - 2 * dot * ny,
        Math.cos(this.heading) - 2 * dot * nx
      );
      // Push back inside
      this.x = nx * 0.87;
      this.y = ny * 0.87;
    }

    // Slight random course deviation (realistic patrol)
    this.heading += (Math.random() - 0.5) * 0.02;
  }

  /** @returns {'north'|'south'} Which hemisphere this sub is in */
  getHemisphere() {
    return this.y < 0 ? 'north' : 'south';
  }

  /** @returns {number} Visibility factor based on hemisphere light (0–1) */
  getVisibility() {
    const light = this.getHemisphere() === 'north' ? state.northLight : state.southLight;
    return 0.12 + 0.88 * light;  // Always at least 12% visible
  }

  /** Get the blip color based on submarine type */
  getColor() {
    switch (this.type) {
      case 'friendly': return CONFIG.COLORS.BLIP_FRIENDLY;
      case 'enemy':    return CONFIG.COLORS.BLIP_ENEMY;
      case 'unknown':  return CONFIG.COLORS.BLIP_UNKNOWN;
      default:         return CONFIG.COLORS.TEXT;
    }
  }
}


// ════════════════════════════════════════════
//  CIPHER ENGINE INSTANCE
// ════════════════════════════════════════════

const cipher = new CipherEngine();


// ════════════════════════════════════════════
//  INITIALIZATION
// ════════════════════════════════════════════

function init() {
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);

  createSubmarines();
  initCipherUI();
  initSpeedControls();
  initTutorial();

  // Display initial intercepted message
  displayInterceptedMessage();

  // Start the game loop
  state.lastTimestamp = performance.now();
  requestAnimationFrame(gameLoop);
}

/** Resize canvas to fill container with DPI awareness */
function resizeCanvas() {
  const container = canvas.parentElement;
  const rect = container.getBoundingClientRect();
  state.dpr = window.devicePixelRatio || 1;

  canvas.width = rect.width * state.dpr;
  canvas.height = rect.height * state.dpr;
  canvas.style.width = rect.width + 'px';
  canvas.style.height = rect.height + 'px';
}

/** Populate the submarine fleet */
function createSubmarines() {
  state.submarines = [
    new Submarine('USS-TRITON',   'friendly', -0.30, -0.40,  0.50, 0.020),
    new Submarine('USS-NAUTILUS', 'friendly',  0.50, -0.20,  2.10, 0.015),
    new Submarine('USS-WAHOO',    'friendly', -0.65,  0.25,  1.80, 0.016),
    new Submarine('U-571',        'enemy',    -0.55, -0.60,  1.20, 0.025),
    new Submarine('U-995',        'enemy',     0.25,  0.35, -0.80, 0.022),
    new Submarine('U-110',        'enemy',     0.60,  0.50,  3.50, 0.018),
    new Submarine('ECHO-1',       'unknown',  -0.40,  0.60, -1.50, 0.012),
    new Submarine('ECHO-2',       'unknown',   0.15, -0.70,  0.30, 0.020),
  ];
}


// ════════════════════════════════════════════
//  GAME LOOP
// ════════════════════════════════════════════

function gameLoop(timestamp) {
  // Calculate delta time in seconds
  const dt = Math.min((timestamp - state.lastTimestamp) / 1000, 0.1);
  state.lastTimestamp = timestamp;

  update(dt);
  render();

  requestAnimationFrame(gameLoop);
}


// ════════════════════════════════════════════
//  UPDATE LOGIC
// ════════════════════════════════════════════

function update(dt) {
  if (state.speed === 0) return;

  const effectiveDt = dt * state.speed;

  // ── Advance solar time ──
  state.time += CONFIG.TIME_SPEED * effectiveDt;

  // ── Check for solar midnight crossing ──
  if (state.time >= 24) {
    state.time -= 24;
    if (!state.midnightFired) {
      onSolarMidnight();
      state.midnightFired = true;
    }
  }
  // Reset midnight flag after we've passed midnight
  if (state.time > 1) {
    state.midnightFired = false;
  }

  // ── Calculate hemisphere light levels ──
  // June Solstice: North has long daylight, South has long night.
  // North light peaks at 12:00, minimum at 00:00.
  // cosine gives us a smooth cycle: cos(0)=1 at noon (t=12), cos(π)=-1 at midnight (t=0).
  state.northLight = 0.5 + 0.5 * Math.cos((state.time - 12) * Math.PI / 12);
  state.southLight = 1.0 - state.northLight;

  // ── Update radar scan line ──
  state.scanAngle += CONFIG.SCAN_SPEED * effectiveDt;
  if (state.scanAngle >= Math.PI * 2) {
    state.scanAngle -= Math.PI * 2;
  }

  // ── Update submarines ──
  state.submarines.forEach(sub => sub.update(effectiveDt));

  // ── Update noise/static particles ──
  updateNoise(effectiveDt);

  // ── Update HUD elements ──
  updateHUD();
}


// ════════════════════════════════════════════
//  RENDERING
// ════════════════════════════════════════════

function render() {
  const w = canvas.width;
  const h = canvas.height;
  const cx = w / 2;
  const cy = h / 2;
  const radius = Math.min(cx, cy) - CONFIG.RADAR_PADDING * state.dpr;

  // ── Clear entire canvas ──
  ctx.fillStyle = CONFIG.COLORS.BG;
  ctx.fillRect(0, 0, w, h);

  ctx.save();

  // ── Clip to radar circle ──
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.clip();

  // ── 1. Radar background ──
  drawRadarBackground(cx, cy, radius);

  // ── 2. Grid lines ──
  drawGrid(cx, cy, radius);

  // ── 3. Concentric rings ──
  drawRings(cx, cy, radius);

  // ── 4. Hemisphere day/night overlay ──
  drawHemisphereOverlay(cx, cy, radius);

  // ── 5. Crosshairs & equator ──
  drawCrosshairs(cx, cy, radius);

  // ── 6. Noise/static ──
  drawNoise(cx, cy, radius);

  // ── 7. Submarine trails ──
  drawSubmarineTrails(cx, cy, radius);

  // ── 8. Scan line with trail ──
  drawScanLine(cx, cy, radius);

  // ── 9. Submarine blips ──
  drawSubmarineBlips(cx, cy, radius);

  ctx.restore();

  // ── 10. Radar border ring ──
  drawRadarBorder(cx, cy, radius);

  // ── 11. Compass labels ──
  drawCompass(cx, cy, radius);

  // ── 12. Center dot ──
  drawCenterDot(cx, cy);

  // ── 13. Time-of-day arc ──
  drawTimeArc(cx, cy, radius);
}


// ────────────────────────────────────────────
//  Individual Render Functions
// ────────────────────────────────────────────

function drawRadarBackground(cx, cy, radius) {
  const gradient = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
  gradient.addColorStop(0, '#081008');
  gradient.addColorStop(0.7, '#050a05');
  gradient.addColorStop(1, '#030603');
  ctx.fillStyle = gradient;
  ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
}

function drawGrid(cx, cy, radius) {
  ctx.strokeStyle = CONFIG.COLORS.GRID;
  ctx.lineWidth = 0.5 * state.dpr;

  const step = (radius * 2) / CONFIG.GRID_LINES;
  for (let i = 1; i < CONFIG.GRID_LINES; i++) {
    const offset = -radius + step * i;

    // Vertical lines
    ctx.beginPath();
    ctx.moveTo(cx + offset, cy - radius);
    ctx.lineTo(cx + offset, cy + radius);
    ctx.stroke();

    // Horizontal lines
    ctx.beginPath();
    ctx.moveTo(cx - radius, cy + offset);
    ctx.lineTo(cx + radius, cy + offset);
    ctx.stroke();
  }
}

function drawRings(cx, cy, radius) {
  for (let i = 1; i <= CONFIG.RING_COUNT; i++) {
    const r = (radius / CONFIG.RING_COUNT) * i;
    const isOuter = i === CONFIG.RING_COUNT;

    ctx.strokeStyle = isOuter ? CONFIG.COLORS.RING_BRIGHT : CONFIG.COLORS.RING;
    ctx.lineWidth = (isOuter ? 1.5 : 0.8) * state.dpr;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    // Ring distance label
    if (i < CONFIG.RING_COUNT) {
      const label = `${i * 100}nm`;
      ctx.fillStyle = CONFIG.COLORS.TEXT_DIM;
      ctx.font = `${9 * state.dpr}px 'Share Tech Mono', monospace`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';
      ctx.fillText(label, cx + r + 4 * state.dpr, cy - 3 * state.dpr);
    }
  }
}

function drawHemisphereOverlay(cx, cy, radius) {
  // Northern hemisphere darkness overlay
  const northDarkness = (1 - state.northLight) * 0.65;
  if (northDarkness > 0.01) {
    const ngradient = ctx.createLinearGradient(cx, cy - radius, cx, cy);
    ngradient.addColorStop(0, `rgba(2, 8, 16, ${northDarkness})`);
    ngradient.addColorStop(1, `rgba(2, 8, 16, ${northDarkness * 0.3})`);
    ctx.fillStyle = ngradient;
    ctx.fillRect(cx - radius, cy - radius, radius * 2, radius);
  }

  // Southern hemisphere darkness overlay
  const southDarkness = (1 - state.southLight) * 0.65;
  if (southDarkness > 0.01) {
    const sgradient = ctx.createLinearGradient(cx, cy, cx, cy + radius);
    sgradient.addColorStop(0, `rgba(2, 8, 16, ${southDarkness * 0.3})`);
    sgradient.addColorStop(1, `rgba(2, 8, 16, ${southDarkness})`);
    ctx.fillStyle = sgradient;
    ctx.fillRect(cx - radius, cy, radius * 2, radius);
  }

  // Subtle daylight tint for the lit hemisphere
  const northBright = state.northLight * 0.08;
  if (northBright > 0.01) {
    ctx.fillStyle = `rgba(10, 40, 10, ${northBright})`;
    ctx.fillRect(cx - radius, cy - radius, radius * 2, radius);
  }

  const southBright = state.southLight * 0.08;
  if (southBright > 0.01) {
    ctx.fillStyle = `rgba(10, 40, 10, ${southBright})`;
    ctx.fillRect(cx - radius, cy, radius * 2, radius);
  }
}

function drawCrosshairs(cx, cy, radius) {
  // Vertical crosshair
  ctx.strokeStyle = CONFIG.COLORS.CROSSHAIR;
  ctx.lineWidth = 0.8 * state.dpr;
  ctx.setLineDash([6 * state.dpr, 4 * state.dpr]);

  ctx.beginPath();
  ctx.moveTo(cx, cy - radius);
  ctx.lineTo(cx, cy + radius);
  ctx.stroke();

  ctx.setLineDash([]);

  // Equator — solid, distinctive amber line
  ctx.strokeStyle = CONFIG.COLORS.EQUATOR;
  ctx.lineWidth = 1.5 * state.dpr;
  ctx.globalAlpha = 0.5;
  ctx.beginPath();
  ctx.moveTo(cx - radius, cy);
  ctx.lineTo(cx + radius, cy);
  ctx.stroke();
  ctx.globalAlpha = 1.0;

  // Equator label
  ctx.fillStyle = CONFIG.COLORS.EQUATOR;
  ctx.globalAlpha = 0.6;
  ctx.font = `bold ${10 * state.dpr}px 'Share Tech Mono', monospace`;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'top';
  ctx.fillText('EQUATOR — 0°', cx + radius - 8 * state.dpr, cy + 4 * state.dpr);
  ctx.globalAlpha = 1.0;
}

function drawScanLine(cx, cy, radius) {
  ctx.save();

  // ── Trailing glow arc ──
  const trailAngle = Math.PI / 3; // 60° trail
  const trailSteps = 50;

  for (let i = 0; i < trailSteps; i++) {
    const t = i / trailSteps;
    const angle = state.scanAngle - trailAngle * (1 - t);
    const alpha = t * t * 0.25; // Quadratic fade

    ctx.strokeStyle = `rgba(0, 255, 65, ${alpha})`;
    ctx.lineWidth = 1.5 * state.dpr;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(
      cx + Math.cos(angle) * radius,
      cy + Math.sin(angle) * radius
    );
    ctx.stroke();
  }

  // ── Main sweep line ──
  ctx.strokeStyle = CONFIG.COLORS.SCAN;
  ctx.lineWidth = 2 * state.dpr;
  ctx.shadowColor = CONFIG.COLORS.SCAN;
  ctx.shadowBlur = 12 * state.dpr;

  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(
    cx + Math.cos(state.scanAngle) * radius,
    cy + Math.sin(state.scanAngle) * radius
  );
  ctx.stroke();

  ctx.shadowBlur = 0;
  ctx.restore();
}

function drawSubmarineTrails(cx, cy, radius) {
  state.submarines.forEach(sub => {
    if (sub.trailHistory.length < 2) return;

    const visibility = sub.getVisibility();
    const color = sub.getColor();

    ctx.strokeStyle = color;
    ctx.lineWidth = 1 * state.dpr;

    for (let i = 1; i < sub.trailHistory.length; i++) {
      const prev = sub.trailHistory[i - 1];
      const curr = sub.trailHistory[i];
      const trailAlpha = (i / sub.trailHistory.length) * visibility * 0.3;

      ctx.globalAlpha = trailAlpha;
      ctx.beginPath();
      ctx.moveTo(cx + prev.x * radius, cy + prev.y * radius);
      ctx.lineTo(cx + curr.x * radius, cy + curr.y * radius);
      ctx.stroke();
    }

    ctx.globalAlpha = 1.0;
  });
}

function drawSubmarineBlips(cx, cy, radius) {
  state.submarines.forEach(sub => {
    const sx = cx + sub.x * radius;
    const sy = cy + sub.y * radius;
    const visibility = sub.getVisibility();
    const color = sub.getColor();
    const blipSize = 5 * state.dpr;

    ctx.globalAlpha = visibility;

    // ── Pulse ring ──
    const pulseSize = blipSize + Math.sin(sub.pulsePhase) * 4 * state.dpr;
    ctx.strokeStyle = color;
    ctx.lineWidth = 1 * state.dpr;
    ctx.globalAlpha = visibility * (0.3 + Math.sin(sub.pulsePhase) * 0.15);

    ctx.beginPath();
    ctx.arc(sx, sy, pulseSize + 4 * state.dpr, 0, Math.PI * 2);
    ctx.stroke();

    ctx.globalAlpha = visibility;

    // ── Blip shape (diamond) ──
    ctx.fillStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 8 * state.dpr;

    ctx.beginPath();
    ctx.moveTo(sx, sy - blipSize);
    ctx.lineTo(sx + blipSize * 0.7, sy);
    ctx.lineTo(sx, sy + blipSize);
    ctx.lineTo(sx - blipSize * 0.7, sy);
    ctx.closePath();
    ctx.fill();

    ctx.shadowBlur = 0;

    // ── Designation label ──
    if (visibility > 0.3) {
      ctx.fillStyle = color;
      ctx.globalAlpha = visibility * 0.8;
      ctx.font = `${8 * state.dpr}px 'Share Tech Mono', monospace`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(sub.designation, sx + blipSize + 6 * state.dpr, sy);
    }

    ctx.globalAlpha = 1.0;
  });
}

function drawNoise(cx, cy, radius) {
  state.noiseParticles.forEach(p => {
    const sx = cx + p.x * radius;
    const sy = cy + p.y * radius;

    // Only draw if within the radar disc
    const dist = Math.sqrt(p.x * p.x + p.y * p.y);
    if (dist > 1) return;

    ctx.fillStyle = `rgba(0, 255, 65, ${p.life * 0.4})`;
    ctx.fillRect(sx, sy, p.size * state.dpr, p.size * state.dpr);
  });
}

function drawRadarBorder(cx, cy, radius) {
  // Outer ring
  ctx.strokeStyle = '#0a6a2a';
  ctx.lineWidth = 3 * state.dpr;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.stroke();

  // Glowing outer ring
  ctx.strokeStyle = '#00ff4122';
  ctx.lineWidth = 6 * state.dpr;
  ctx.beginPath();
  ctx.arc(cx, cy, radius + 2 * state.dpr, 0, Math.PI * 2);
  ctx.stroke();

  // Tick marks around the edge (every 15 degrees)
  for (let deg = 0; deg < 360; deg += 15) {
    const angle = (deg * Math.PI) / 180;
    const isMajor = deg % 90 === 0;
    const tickLen = (isMajor ? 12 : deg % 30 === 0 ? 8 : 5) * state.dpr;

    ctx.strokeStyle = isMajor ? '#0a8a2a' : '#0a5a1a';
    ctx.lineWidth = (isMajor ? 2 : 1) * state.dpr;

    ctx.beginPath();
    ctx.moveTo(
      cx + Math.cos(angle) * radius,
      cy + Math.sin(angle) * radius
    );
    ctx.lineTo(
      cx + Math.cos(angle) * (radius + tickLen),
      cy + Math.sin(angle) * (radius + tickLen)
    );
    ctx.stroke();
  }
}

function drawCompass(cx, cy, radius) {
  const offset = (CONFIG.RADAR_PADDING - 12) * state.dpr;

  ctx.font = `bold ${12 * state.dpr}px 'Orbitron', sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const labels = [
    { text: 'N', x: cx, y: cy - radius - offset, color: CONFIG.COLORS.EQUATOR },
    { text: 'S', x: cx, y: cy + radius + offset, color: CONFIG.COLORS.EQUATOR },
    { text: 'E', x: cx + radius + offset, y: cy, color: CONFIG.COLORS.COMPASS },
    { text: 'W', x: cx - radius - offset, y: cy, color: CONFIG.COLORS.COMPASS },
  ];

  labels.forEach(({ text, x, y, color }) => {
    ctx.fillStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 6 * state.dpr;
    ctx.fillText(text, x, y);
    ctx.shadowBlur = 0;
  });
}

function drawCenterDot(cx, cy) {
  // Center crosshair dot
  ctx.fillStyle = CONFIG.COLORS.SCAN;
  ctx.shadowColor = CONFIG.COLORS.SCAN;
  ctx.shadowBlur = 8 * state.dpr;

  ctx.beginPath();
  ctx.arc(cx, cy, 3 * state.dpr, 0, Math.PI * 2);
  ctx.fill();

  ctx.shadowBlur = 0;
}

function drawTimeArc(cx, cy, radius) {
  // Draw a thin arc around the border showing current time position
  const timeAngle = ((state.time / 24) * Math.PI * 2) - Math.PI / 2;
  const arcRadius = radius + 16 * state.dpr;

  // Background arc
  ctx.strokeStyle = '#0a2a0a';
  ctx.lineWidth = 3 * state.dpr;
  ctx.beginPath();
  ctx.arc(cx, cy, arcRadius, 0, Math.PI * 2);
  ctx.stroke();

  // Time progress arc
  ctx.strokeStyle = CONFIG.COLORS.EQUATOR;
  ctx.lineWidth = 3 * state.dpr;
  ctx.shadowColor = CONFIG.COLORS.EQUATOR;
  ctx.shadowBlur = 6 * state.dpr;
  ctx.beginPath();
  ctx.arc(cx, cy, arcRadius, -Math.PI / 2, timeAngle);
  ctx.stroke();

  // Current time marker dot
  ctx.fillStyle = CONFIG.COLORS.EQUATOR;
  ctx.beginPath();
  ctx.arc(
    cx + Math.cos(timeAngle) * arcRadius,
    cy + Math.sin(timeAngle) * arcRadius,
    4 * state.dpr,
    0,
    Math.PI * 2
  );
  ctx.fill();

  ctx.shadowBlur = 0;
}


// ════════════════════════════════════════════
//  NOISE / STATIC PARTICLES
// ════════════════════════════════════════════

function updateNoise(dt) {
  // Spawn new particles
  const spawnRate = 8; // particles per second
  const spawnCount = Math.floor(spawnRate * dt + Math.random());
  for (let i = 0; i < spawnCount && state.noiseParticles.length < CONFIG.MAX_NOISE; i++) {
    // Spawn within the unit disc
    const angle = Math.random() * Math.PI * 2;
    const dist = Math.random() * 0.95;
    state.noiseParticles.push({
      x: Math.cos(angle) * dist,
      y: Math.sin(angle) * dist,
      life: 0.5 + Math.random() * 0.5,
      size: 1 + Math.random() * 2,
    });
  }

  // Decay existing particles
  state.noiseParticles = state.noiseParticles.filter(p => {
    p.life -= dt * 1.5;
    return p.life > 0;
  });
}


// ════════════════════════════════════════════
//  HUD UPDATES
// ════════════════════════════════════════════

function updateHUD() {
  // ── Solar time display ──
  const hours = Math.floor(state.time) % 24;
  const minutes = Math.floor((state.time % 1) * 60);
  const seconds = Math.floor(((state.time % 1) * 60 % 1) * 60);
  timeValueEl.textContent =
    `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;

  // ── Sun position on solstice bar ──
  const sunPercent = (state.time / 24) * 100;
  sunIndicatorEl.style.left = `${sunPercent}%`;

  // ── Hemisphere light bars ──
  northLightFillEl.style.width = `${state.northLight * 100}%`;
  southLightFillEl.style.width = `${state.southLight * 100}%`;

  // ── Hemisphere status text ──
  northStatusEl.textContent = state.northLight > 0.6 ? 'DAYLIGHT' :
                              state.northLight > 0.3 ? 'TWILIGHT' : 'NIGHT';
  northStatusEl.style.color = state.northLight > 0.5 ? '#00ff41' : '#0a5a1a';

  southStatusEl.textContent = state.southLight > 0.6 ? 'DAYLIGHT' :
                              state.southLight > 0.3 ? 'TWILIGHT' : 'NIGHT';
  southStatusEl.style.color = state.southLight > 0.5 ? '#00d4ff' : '#006a80';

  // ── Score ──
  scoreValueEl.textContent = String(state.score).padStart(4, '0');

  // ── Submarine contacts list ──
  updateSubList();
}

function updateSubList() {
  // Only update every ~10 frames to reduce DOM thrashing
  if (Math.random() > 0.1) return;

  let html = '';
  state.submarines.forEach(sub => {
    const vis = sub.getVisibility();
    const visLabel = vis > 0.7 ? 'CLEAR' : vis > 0.4 ? 'FAINT' : 'GHOST';
    const visColor = vis > 0.7 ? '#00ff41' : vis > 0.4 ? '#ff9f1c' : '#0a5a1a';

    html += `
      <div class="sub-entry">
        <span class="sub-dot ${sub.type}"></span>
        <span class="sub-name">${sub.designation}</span>
        <span class="sub-visibility" style="color:${visColor}">${visLabel}</span>
      </div>
    `;
  });
  subListEl.innerHTML = html;
}


// ════════════════════════════════════════════
//  CIPHER PANEL UI
// ════════════════════════════════════════════

function initCipherUI() {
  // Offset input & slider synchronization
  offsetInputEl.addEventListener('input', onOffsetChange);
  offsetSliderEl.addEventListener('input', () => {
    offsetInputEl.value = offsetSliderEl.value;
    onOffsetChange();
  });

  // Offset increment/decrement buttons
  offsetDecBtn.addEventListener('click', () => {
    const val = Math.max(0, parseInt(offsetInputEl.value, 10) - 1);
    offsetInputEl.value = val;
    offsetSliderEl.value = val;
    onOffsetChange();
  });

  offsetIncBtn.addEventListener('click', () => {
    const val = Math.min(25, parseInt(offsetInputEl.value, 10) + 1);
    offsetInputEl.value = val;
    offsetSliderEl.value = val;
    onOffsetChange();
  });

  // Decode button
  decodeBtnEl.addEventListener('click', onDecode);

  // Hint button
  hintBtnEl.addEventListener('click', onHint);

  // Keyboard shortcut: Enter to decode
  offsetInputEl.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') onDecode();
  });
}

function onOffsetChange() {
  const offset = parseInt(offsetInputEl.value, 10) || 0;
  offsetSliderEl.value = offset;

  // Update decoded preview
  const preview = cipher.preview(offset);
  decodedTextEl.textContent = preview || 'ADJUST OFFSET TO DECODE...';

  // Update alphabet mapping display
  updateAlphabetMapping(offset);

  // Clear previous feedback
  feedbackEl.textContent = '';
  feedbackEl.className = 'feedback';
}

function updateAlphabetMapping(offset) {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const mapped = alphabet.split('').map((_, i) => {
    const shifted = (i + offset) % 26;
    return alphabet[shifted];
  }).join(' ');
  alphaOutputEl.textContent = mapped;
}

function onDecode() {
  const offset = parseInt(offsetInputEl.value, 10) || 0;
  const result = cipher.validate(offset);

  if (result.success) {
    // ── Correct decode ──
    state.score += 100;
    state.messagesDecoded++;

    feedbackEl.textContent = '✓ DECODE SUCCESSFUL — INTEL ACQUIRED';
    feedbackEl.className = 'feedback success';

    // Add to message log
    addLogEntry(`[${getTimeString()}] DECODED: "${result.decoded}"`, 'success');

    // Load next message after a short delay
    setTimeout(() => {
      cipher.nextMessage();
      displayInterceptedMessage();
      feedbackEl.textContent = '';
      feedbackEl.className = 'feedback';
    }, 1500);
  } else {
    // ── Wrong decode ──
    feedbackEl.textContent = `✗ INCORRECT OFFSET — ATTEMPT ${cipher.attempts}`;
    feedbackEl.className = 'feedback error';

    addLogEntry(`[${getTimeString()}] Failed decode attempt (offset ${offset})`, 'warning');
  }
}

function onHint() {
  const hint = cipher.getHint();
  if (hint) {
    feedbackEl.textContent = hint;
    feedbackEl.className = 'feedback info';
    addLogEntry(`[${getTimeString()}] ${hint}`, 'system');
  }
}

function displayInterceptedMessage() {
  encryptedTextEl.textContent = cipher.currentCiphertext;
  decodedTextEl.textContent = 'ADJUST OFFSET TO DECODE...';
  offsetInputEl.value = 0;
  offsetSliderEl.value = 0;
  updateAlphabetMapping(0);
  rotationCountEl.textContent = cipher.rotationCount;
}


// ════════════════════════════════════════════
//  SOLAR MIDNIGHT EVENT
// ════════════════════════════════════════════

function onSolarMidnight() {
  // Rotate the cipher key
  const { oldShift, newShift } = cipher.rotateKey();

  // Update display
  displayInterceptedMessage();
  cipherStatusEl.textContent = 'KEY ROTATED';
  cipherStatusEl.className = 'status-value';
  cipherStatusEl.style.color = '#ff3333';

  // Restore status after a few seconds
  setTimeout(() => {
    cipherStatusEl.textContent = 'ACTIVE';
    cipherStatusEl.className = 'status-active';
    cipherStatusEl.style.color = '';
  }, 5000);

  // Log the event
  addLogEntry(
    `[${getTimeString()}] ⚠ SOLAR MIDNIGHT — CIPHER KEY ROTATED (Rotation #${cipher.rotationCount})`,
    'alert'
  );

  // ── Visual effects ──
  // Flash overlay
  const flash = document.createElement('div');
  flash.className = 'midnight-flash';
  document.body.appendChild(flash);
  setTimeout(() => flash.remove(), 2500);

  // Warning banner
  const banner = document.createElement('div');
  banner.className = 'key-rotation-banner';
  banner.innerHTML = `
    <h3>⚠ SOLAR MIDNIGHT ⚠</h3>
    <p>CIPHER KEY HAS ROTATED — RECOMPUTE OFFSET</p>
  `;
  document.body.appendChild(banner);
  setTimeout(() => banner.remove(), 3500);
}


// ════════════════════════════════════════════
//  SPEED CONTROLS
// ════════════════════════════════════════════

function initSpeedControls() {
  speedBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const speed = parseInt(btn.dataset.speed, 10);
      state.speed = speed;

      // Update active button styling
      speedBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
    });
  });
}


// ════════════════════════════════════════════
//  UTILITY FUNCTIONS
// ════════════════════════════════════════════

function getTimeString() {
  const h = Math.floor(state.time) % 24;
  const m = Math.floor((state.time % 1) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function addLogEntry(text, type = 'system') {
  const entry = document.createElement('div');
  entry.className = `log-entry ${type}`;
  entry.textContent = text;
  messageLogEl.appendChild(entry);

  // Auto-scroll to bottom
  messageLogEl.scrollTop = messageLogEl.scrollHeight;

  // Limit log entries
  while (messageLogEl.children.length > 50) {
    messageLogEl.removeChild(messageLogEl.firstChild);
  }
}


// ════════════════════════════════════════════
//  TUTORIAL TOUR
// ════════════════════════════════════════════

/** @type {TutorialTour|null} */
let tutorial = null;
let savedSpeed = 1;

function initTutorial() {
  tutorial = new TutorialTour();

  // Pause game while tutorial is active
  document.addEventListener('tutorial:start', () => {
    savedSpeed = state.speed;
    state.speed = 0;
    // Visually mark pause button as active
    speedBtns.forEach(b => b.classList.remove('active'));
    document.getElementById('speed-pause')?.classList.add('active');
  });

  // Resume game when tutorial ends
  document.addEventListener('tutorial:end', () => {
    state.speed = savedSpeed || 1;
    speedBtns.forEach(b => b.classList.remove('active'));
    document.querySelector(`.speed-btn[data-speed="${state.speed}"]`)?.classList.add('active');
  });

  // Help button re-launches the tour
  const helpBtn = document.getElementById('help-btn');
  if (helpBtn) {
    helpBtn.addEventListener('click', () => {
      if (!tutorial.isActive) {
        tutorial.start();
      }
    });
  }

  // Auto-launch on first visit after a brief delay
  if (tutorial.isFirstVisit()) {
    setTimeout(() => tutorial.start(), 1200);
  }
}


// ════════════════════════════════════════════
//  BOOT SEQUENCE
// ════════════════════════════════════════════

document.addEventListener('DOMContentLoaded', init);
