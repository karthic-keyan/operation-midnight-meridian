/**
 * ═══════════════════════════════════════════════════════════════
 *  OPERATION MIDNIGHT MERIDIAN — Interactive Tutorial Tour
 *
 *  A spotlight-based guided walkthrough that teaches new
 *  commanders how to operate their command station.
 *  Auto-launches on first visit; re-accessible via the ? button.
 * ═══════════════════════════════════════════════════════════════
 */

// ──────────────────────────────────────────
// Tour Steps — each step highlights a UI
// element and explains its purpose.
// ──────────────────────────────────────────

const TOUR_STEPS = [
  {
    target: null,
    title: 'WELCOME, COMMANDER',
    content:
      'You have been assigned to <strong>Operation Midnight Meridian</strong> — a tactical submarine tracking and code-breaking mission set during the June Solstice.' +
      '<br><br>Your objective: <strong>intercept encrypted enemy transmissions</strong> and decode them before the cipher key rotates at solar midnight.' +
      '<br><br>Let\u2019s walk through your command station.',
    position: 'center',
    icon: '🎖️',
  },
  {
    target: '#radar-container',
    title: 'THE RADAR MAP',
    content:
      'This is your <strong>primary tactical display</strong>. A rotating scan line sweeps continuously, revealing submarine contacts as glowing blips.' +
      '<br><br>The map is split by the <strong>Equator</strong> (amber line) into Northern and Southern hemispheres. Contacts above the line are in the North; below, in the South.',
    position: 'center',
    icon: '📡',
  },
  {
    target: '.hud-center',
    title: 'SOLAR TIME',
    content:
      'This clock tracks the <strong>24-hour solar cycle</strong>. During the June Solstice, the Northern Hemisphere experiences its longest day while the Southern has its longest night.' +
      '<br><br>The orange dot on the bar shows the sun\u2019s progress through the day. Watch it carefully — <strong>midnight triggers a critical event</strong>.',
    position: 'bottom',
    icon: '☀️',
  },
  {
    target: '.speed-controls',
    title: 'TIME CONTROLS',
    content:
      'Control the flow of time:' +
      '<br><br>⏸ <strong>Pause</strong> — Freeze time to focus on decoding' +
      '<br>1× <strong>Normal</strong> — Standard speed' +
      '<br>2× / 4× <strong>Fast</strong> — Accelerate to reach key events faster' +
      '<br><br><em>Tip: Pause while solving a cipher so you don\u2019t miss midnight!</em>',
    position: 'bottom',
    icon: '⏱️',
  },
  {
    target: '.hemisphere-status',
    title: 'LIGHT CONDITIONS',
    content:
      'These bars show the current <strong>light level</strong> in each hemisphere.' +
      '<br><br>During the June Solstice, when the North has daylight, the South is in darkness — and vice versa.' +
      '<br><br><strong>This directly affects submarine visibility!</strong> Contacts in a dark hemisphere become nearly invisible.',
    position: 'left',
    icon: '🌓',
  },
  {
    target: '#contacts-section',
    title: 'SUBMARINE CONTACTS',
    content:
      'Your contact tracker lists all detected submarines:' +
      '<br><br><span style="color:#00d4ff">●</span> <strong>FRIENDLY</strong> — Allied vessels (cyan)' +
      '<br><span style="color:#ff3333">●</span> <strong>HOSTILE</strong> — Enemy U-boats (red)' +
      '<br><span style="color:#ff9f1c">●</span> <strong>UNKNOWN</strong> — Unidentified contacts (amber)' +
      '<br><br>Visibility status (<strong>CLEAR / FAINT / GHOST</strong>) updates with the light cycle.',
    position: 'left',
    icon: '⚓',
  },
  {
    target: '.intercepted-col',
    title: 'INTERCEPTED TRANSMISSION',
    content:
      'Encrypted enemy messages appear here in <span style="color:#ff3333">red</span>. These are Caesar-cipher encoded — every letter has been shifted by a secret offset.' +
      '<br><br>Below it, a <span style="color:#00d4ff">live decoded preview</span> updates as you adjust the cipher offset.' +
      '<br><br>Your job: <strong>find the correct offset that produces readable English.</strong>',
    position: 'top',
    icon: '📨',
  },
  {
    target: '.offset-control',
    title: 'CIPHER OFFSET DIAL',
    content:
      'This is your <strong>Turing Code-Breaker dial</strong>. Adjust the offset (0–25) using:' +
      '<br><br>◂ ▸ <strong>Buttons</strong> — Step by one' +
      '<br><strong>Number input</strong> — Type a value directly' +
      '<br><strong>Slider</strong> — Drag for quick scanning' +
      '<br><br>The alphabet mapping below shows exactly how each letter is substituted at the current offset.',
    position: 'top',
    icon: '🔐',
  },
  {
    target: '#decode-btn',
    title: 'SUBMIT DECODE',
    content:
      'When the decoded preview looks like proper English, hit <strong>SUBMIT DECODE</strong>!' +
      '<br><br>✓ Correct = <strong>+100 INTEL POINTS</strong> + a new message' +
      '<br>✗ Wrong = try again (no penalty)' +
      '<br><br>You can also press <strong>Enter</strong> while focused on the offset input.',
    position: 'top',
    icon: '⚡',
  },
  {
    target: '#hint-btn',
    title: 'REQUEST HINT',
    content:
      'Stuck on a cipher? Hit <strong>REQUEST HINT</strong> to reveal one letter mapping (e.g. <em>"\'X\' maps to \'A\'"</em>).' +
      '<br><br>From there, you can calculate the correct offset. Use hints wisely — a real Bletchley Park cryptanalyst would be proud if you solve it without one!',
    position: 'top',
    icon: '💡',
  },
  {
    target: '.log-col',
    title: 'INTEL LOG',
    content:
      'All decoded messages, failed attempts, hints, and <strong>system alerts</strong> are logged here.' +
      '<br><br>Keep an eye on this during <strong>key rotation events</strong> — it records exactly when the cipher changed.',
    position: 'top',
    icon: '📋',
  },
  {
    target: '.score-display',
    title: 'INTEL SCORE',
    content:
      'Your running score. Each successful decode earns <strong>100 points</strong>.' +
      '<br><br>Compete for the highest score by decoding messages quickly before the key rotates!',
    position: 'bottom',
    icon: '🏆',
  },
  {
    target: null,
    title: '⚠ SOLAR MIDNIGHT ⚠',
    content:
      '<strong style="color:#ff3333">CRITICAL EVENT</strong>: When the clock strikes <strong>00:00</strong> (solar midnight), the enemy cipher key <strong>automatically rotates</strong>.' +
      '<br><br>You\u2019ll see a red flash and warning banner. The intercepted message will be re-encrypted with the new key — you must find the new offset!' +
      '<br><br>This mirrors the daily Enigma key changes that <strong>Alan Turing\u2019s team at Bletchley Park</strong> had to crack every morning.',
    position: 'center',
    icon: '🔄',
  },
  {
    target: null,
    title: 'MISSION BRIEFING COMPLETE',
    content:
      'You are now ready for duty, Commander.' +
      '<br><br>Remember:' +
      '<br>• Track submarines when their hemisphere is lit' +
      '<br>• Decode transmissions quickly for maximum points' +
      '<br>• Watch for midnight — the cipher key will rotate' +
      '<br>• Use <strong>Pause (⏸)</strong> if you need time to think' +
      '<br><br><em>"Sometimes it is the people no one imagines anything of who do the things that no one can imagine."</em>' +
      '<br>— Alan Turing' +
      '<br><br><strong>Good luck. The Meridian awaits.</strong>',
    position: 'center',
    icon: '🎖️',
  },
];


// ──────────────────────────────────────────
// TutorialTour Class
// ──────────────────────────────────────────

export class TutorialTour {
  constructor() {
    this.steps = TOUR_STEPS;
    this.currentStep = 0;
    this.isActive = false;

    // DOM elements (created dynamically)
    this.overlay = null;
    this.spotlight = null;
    this.tooltip = null;

    this._createElements();
    this._bindKeyboard();
  }

  // ────────────────────────────
  //  PUBLIC API
  // ────────────────────────────

  /** Launch the tutorial from step 0 */
  start() {
    this.currentStep = 0;
    this.isActive = true;

    this.overlay.style.display = 'block';
    this.spotlight.style.display = 'block';
    this.tooltip.style.display = 'block';

    // Notify game to pause
    document.dispatchEvent(new CustomEvent('tutorial:start'));

    // Small delay for CSS transition
    requestAnimationFrame(() => this._showStep());
  }

  /** Advance to the next step, or finish the tour */
  next() {
    if (this.currentStep < this.steps.length - 1) {
      this.currentStep++;
      this._showStep();
    } else {
      this.end();
    }
  }

  /** Go back one step */
  prev() {
    if (this.currentStep > 0) {
      this.currentStep--;
      this._showStep();
    }
  }

  /** End the tour and clean up */
  end() {
    this.isActive = false;

    this.overlay.style.display = 'none';
    this.spotlight.style.display = 'none';
    this.tooltip.style.display = 'none';

    // Remember that the user has seen the tutorial
    try {
      localStorage.setItem('omm-tutorial-seen', 'true');
    } catch (_) { /* localStorage may be unavailable */ }

    // Notify game to resume
    document.dispatchEvent(new CustomEvent('tutorial:end'));
  }

  /** Check if this is the user's first visit */
  isFirstVisit() {
    try {
      return !localStorage.getItem('omm-tutorial-seen');
    } catch (_) {
      return true;
    }
  }

  // ────────────────────────────
  //  PRIVATE — DOM Setup
  // ────────────────────────────

  _createElements() {
    // ── Click-blocking overlay ──
    this.overlay = document.createElement('div');
    this.overlay.className = 'tour-overlay';
    this.overlay.style.display = 'none';

    // ── Spotlight "hole" ──
    this.spotlight = document.createElement('div');
    this.spotlight.className = 'tour-spotlight';
    this.spotlight.style.display = 'none';

    // ── Tooltip card ──
    this.tooltip = document.createElement('div');
    this.tooltip.className = 'tour-tooltip';
    this.tooltip.style.display = 'none';
    this.tooltip.innerHTML = `
      <div class="tour-step-counter"></div>
      <div class="tour-icon"></div>
      <h3 class="tour-title"></h3>
      <div class="tour-body"></div>
      <div class="tour-progress">
        <div class="tour-progress-fill"></div>
      </div>
      <div class="tour-actions">
        <button class="tour-btn tour-btn-prev" id="tour-prev">◂ PREV</button>
        <button class="tour-btn tour-btn-next" id="tour-next">NEXT ▸</button>
        <button class="tour-btn tour-btn-skip" id="tour-skip">SKIP TOUR</button>
      </div>
    `;

    // Append to body
    document.body.appendChild(this.overlay);
    document.body.appendChild(this.spotlight);
    document.body.appendChild(this.tooltip);

    // Bind button clicks
    this.tooltip.querySelector('#tour-prev').addEventListener('click', () => this.prev());
    this.tooltip.querySelector('#tour-next').addEventListener('click', () => this.next());
    this.tooltip.querySelector('#tour-skip').addEventListener('click', () => this.end());

    // Block clicks on overlay from reaching the game
    this.overlay.addEventListener('click', (e) => e.stopPropagation());
  }

  _bindKeyboard() {
    document.addEventListener('keydown', (e) => {
      if (!this.isActive) return;

      switch (e.key) {
        case 'ArrowRight':
        case 'Enter':
        case ' ':
          e.preventDefault();
          this.next();
          break;
        case 'ArrowLeft':
          e.preventDefault();
          this.prev();
          break;
        case 'Escape':
          e.preventDefault();
          this.end();
          break;
      }
    });
  }

  // ────────────────────────────
  //  PRIVATE — Step Rendering
  // ────────────────────────────

  _showStep() {
    const step = this.steps[this.currentStep];
    const isFirst = this.currentStep === 0;
    const isLast = this.currentStep === this.steps.length - 1;
    const total = this.steps.length;

    // ── Update tooltip content ──
    this.tooltip.querySelector('.tour-step-counter').textContent =
      `STEP ${this.currentStep + 1} OF ${total}`;
    this.tooltip.querySelector('.tour-icon').textContent = step.icon || '';
    this.tooltip.querySelector('.tour-title').textContent = step.title;
    this.tooltip.querySelector('.tour-body').innerHTML = step.content;

    // ── Update progress bar ──
    const pct = ((this.currentStep + 1) / total) * 100;
    this.tooltip.querySelector('.tour-progress-fill').style.width = `${pct}%`;

    // ── Update button states ──
    const prevBtn = this.tooltip.querySelector('#tour-prev');
    const nextBtn = this.tooltip.querySelector('#tour-next');
    prevBtn.style.visibility = isFirst ? 'hidden' : 'visible';
    nextBtn.textContent = isLast ? 'FINISH ✓' : 'NEXT ▸';

    // ── Position spotlight & tooltip ──
    if (step.target) {
      const targetEl = document.querySelector(step.target);
      if (targetEl) {
        const rect = targetEl.getBoundingClientRect();
        const pad = 10;

        // Spotlight over the target element
        Object.assign(this.spotlight.style, {
          top: `${rect.top - pad}px`,
          left: `${rect.left - pad}px`,
          width: `${rect.width + pad * 2}px`,
          height: `${rect.height + pad * 2}px`,
          opacity: '1',
          borderRadius: '8px',
        });

        this._positionTooltip(rect, step.position);
      } else {
        // Fallback: center if target not found
        this.spotlight.style.opacity = '0';
        this._centerTooltip();
      }
    } else {
      // No target — center the tooltip
      this.spotlight.style.opacity = '0';
      this._centerTooltip();
    }

    // ── Entrance animation ──
    this.tooltip.classList.remove('tour-enter');
    void this.tooltip.offsetWidth; // force reflow
    this.tooltip.classList.add('tour-enter');
  }

  _positionTooltip(targetRect, preferredPos) {
    const tt = this.tooltip;
    const gap = 20;
    const tooltipW = 400;
    const tooltipH = 380; // estimated max height
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const margin = 16;

    // Reset inline positioning
    Object.assign(tt.style, {
      top: '', left: '', right: '', bottom: '', transform: '',
    });

    switch (preferredPos) {
      case 'bottom': {
        tt.style.top = `${targetRect.bottom + gap}px`;
        const centeredLeft = targetRect.left + targetRect.width / 2 - tooltipW / 2;
        tt.style.left = `${Math.max(margin, Math.min(vw - tooltipW - margin, centeredLeft))}px`;
        break;
      }
      case 'top': {
        tt.style.bottom = `${vh - targetRect.top + gap}px`;
        const centeredLeft = targetRect.left + targetRect.width / 2 - tooltipW / 2;
        tt.style.left = `${Math.max(margin, Math.min(vw - tooltipW - margin, centeredLeft))}px`;
        break;
      }
      case 'left': {
        // Check if there's enough room to the left
        const leftSpace = targetRect.left - gap;
        if (leftSpace < tooltipW + margin) {
          // Not enough room — center instead
          this._centerTooltip();
          return;
        }
        tt.style.top = `${Math.max(margin, Math.min(vh - tooltipH - margin, targetRect.top))}px`;
        tt.style.right = `${vw - targetRect.left + gap}px`;
        break;
      }
      case 'right': {
        // Check if there's enough room to the right
        const rightSpace = vw - targetRect.right - gap;
        if (rightSpace < tooltipW + margin) {
          // Not enough room — center instead
          this._centerTooltip();
          return;
        }
        tt.style.top = `${Math.max(margin, Math.min(vh - tooltipH - margin, targetRect.top))}px`;
        tt.style.left = `${targetRect.right + gap}px`;
        break;
      }
      default:
        this._centerTooltip();
    }
  }

  _centerTooltip() {
    Object.assign(this.tooltip.style, {
      top: '50%',
      left: '50%',
      right: '',
      bottom: '',
      transform: 'translate(-50%, -50%)',
    });
  }
}
