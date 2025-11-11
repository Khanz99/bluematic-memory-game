(() => {
  const qs  = (sel, el=document) => el.querySelector(sel);
  const qsa = (sel, el=document) => Array.from(el.querySelectorAll(sel));
  const now = () => performance.now();

  const sizes = {
    "300x250": { cols: 4, rows: 3, pairs: 6 },
    "300x600": { cols: 4, rows: 6, pairs: 12 },
    "320x480": { cols: 4, rows: 5, pairs: 10 },
  };

  const randShuffle = (arr) => {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  };

  function createSymbols(n) {
    return Array.from({ length: n }, (_, i) => (i + 1).toString());
  }

  function dispatch(name, detail) {
    try { window.dispatchEvent(new CustomEvent(name, { detail })); } catch(e) {}
  }

  function formatMs(ms) {
    const total = Math.floor(ms / 1000);
    const m = Math.floor(total / 60).toString().padStart(2, '0');
    const s = (total % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  }

  function MemoryGame(root) {
    this.root = root;
    this.sizeKey = root.getAttribute('data-size');
    this.cfg = sizes[this.sizeKey];

    // Cache elements
    this.boardEl    = qs('.board', root);
    this.timerEl    = qs('.timer .value', root);
    this.attemptsEl = qs('.attempts .value', root);
    this.feedbackEl = qs('.feedback', root);
    this.overlay    = qs('.overlay', root);
    this.statsTime  = qs('.stats .time', this.overlay);
    this.statsTries = qs('.stats .tries', this.overlay);

    // ⬇️ bind BOTH footer + overlay buttons (arrays), once
    this.btnReplay = qsa('.btn-replay', root);
    this.btnCta    = qsa('.btn-cta', root);

    this.btnReplay.forEach(btn => btn.addEventListener('click', () => this.reset()));
    this.btnCta.forEach(btn => btn.addEventListener('click', () => {
      dispatch('bm_exit_click', {});
      const url = window.clickTag || window.clickTAG || this.root.getAttribute('data-clickthrough') || '#';
      if (url && url !== '#') window.open(url, '_blank');
    }));

    // Initial state + deck
    this.symbols = randShuffle(createSymbols(this.cfg.pairs).flatMap(x => [x, x]));
    this.state = {
      started: false,
      startTime: 0,
      elapsed: 0,
      attempts: 0,
      pairsFound: 0,
      flipped: [],
      lock: false
    };

    // Timer loop (once per instance)
    const updateTimer = () => {
      if (this.state.started && this.state.pairsFound < this.cfg.pairs) {
        const ms = now() - this.state.startTime;
        this.state.elapsed = ms;
        if (this.timerEl) this.timerEl.textContent = formatMs(ms);
      }
      this._raf = requestAnimationFrame(updateTimer);
    };
    this._raf = requestAnimationFrame(updateTimer);

    this.init();
  }

  MemoryGame.prototype.init = function() {
    // Build grid
    this.boardEl.style.gridTemplateColumns = `repeat(${this.cfg.cols}, var(--tile-size))`;
    this.boardEl.style.gridTemplateRows    = `repeat(${this.cfg.rows}, var(--tile-size))`;

    // Clear & populate tiles
    this.boardEl.innerHTML = '';
    this.symbols.forEach((sym, idx) => {
      const btn = document.createElement('button');
      btn.className = 'tile';
      btn.setAttribute('data-sym', sym);
      btn.setAttribute('aria-label', 'Flip tile');
      btn.setAttribute('aria-pressed', 'false');
      btn.setAttribute('tabindex', '0');

      // Keyboard support
      btn.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          this.flip(btn);
        }
        const cols = this.cfg.cols;
        const index = Array.prototype.indexOf.call(this.boardEl.children, btn);
        let targetIndex = null;
        if (e.key === 'ArrowRight') targetIndex = index + 1;
        if (e.key === 'ArrowLeft')  targetIndex = index - 1;
        if (e.key === 'ArrowDown')  targetIndex = index + cols;
        if (e.key === 'ArrowUp')    targetIndex = index - cols;
        if (targetIndex !== null) {
          const tiles = qsa('.tile', this.boardEl);
          if (tiles[targetIndex]) tiles[targetIndex].focus();
        }
      });

      btn.addEventListener('click', () => this.flip(btn));

      const front = document.createElement('div');
      front.className = 'face front';
      front.innerHTML = `
        <svg width="100%" height="100%" viewBox="0 0 100 100" aria-hidden="true">
          <defs>
            <linearGradient id="g${idx}" x1="0" x2="1" y1="0" y2="1">
              <stop offset="0%" stop-color="#0ea5e9"/>
              <stop offset="100%" stop-color="#a78bfa"/>
            </linearGradient>
          </defs>
          <rect x="10" y="10" width="80" height="80" rx="14" fill="url(#g${idx})" opacity="0.18"/>
          <circle cx="24" cy="24" r="6" fill="#22d3ee" opacity=".6"/>
          <circle cx="76" cy="76" r="6" fill="#a78bfa" opacity=".6"/>
        </svg>
      `;

      const back = document.createElement('div');
      back.className = 'face back';
      back.textContent = sym;

      btn.appendChild(front);
      btn.appendChild(back);
      this.boardEl.appendChild(btn);
    });

    // Preloader off next frame
    requestAnimationFrame(() => {
      qs('.preloader', this.root)?.remove();
    });
  };

  MemoryGame.prototype.flip = function(btn) {
    if (this.state.lock || btn.classList.contains('matched') || btn.classList.contains('flipped')) return;

    if (!this.state.started) {
      this.state.started = true;
      this.state.startTime = now();
      dispatch('bm_game_start', {});
    }

    btn.classList.add('flipped');
    btn.setAttribute('aria-pressed', 'true');
    this.state.flipped.push(btn);

    if (this.state.flipped.length === 2) {
      this.state.lock = true;
      this.state.attempts += 1;
      if (this.attemptsEl) this.attemptsEl.textContent = this.state.attempts;
      const [a, b] = this.state.flipped;
      const match = a.getAttribute('data-sym') === b.getAttribute('data-sym');

      if (match) {
        a.classList.add('matched');
        b.classList.add('matched');
        this.state.pairsFound += 1;
        this.feedback('Match! ✨', true);
        dispatch('bm_pair_match', { pairsFound: this.state.pairsFound, attempts: this.state.attempts });
        this.state.flipped = [];
        this.state.lock = false;
        if (this.state.pairsFound === this.cfg.pairs) {
          this.complete();
        }
      } else {
        this.feedback('Try again', false);
        setTimeout(() => {
          a.classList.remove('flipped');
          b.classList.remove('flipped');
          a.setAttribute('aria-pressed', 'false');
          b.setAttribute('aria-pressed', 'false');
          this.state.flipped = [];
          this.state.lock = false;
        }, 650);
      }
    }
  };

  MemoryGame.prototype.feedback = function(text, ok) {
    if (!this.feedbackEl) return;
    this.feedbackEl.textContent = text;
    this.feedbackEl.style.color = ok ? 'var(--success)' : 'var(--muted)';
  };

  MemoryGame.prototype.complete = function() {
    const ms = this.state.elapsed;
    if (this.statsTime)  this.statsTime.textContent  = formatMs(ms);
    if (this.statsTries) this.statsTries.textContent = this.state.attempts;
    this.overlay?.classList.add('show');
    dispatch('bm_game_complete', { attempts: this.state.attempts, timeMs: Math.round(ms) });
  };

  MemoryGame.prototype.reset = function() {
    // close overlay, reset UI
    this.overlay?.classList.remove('show');
    this.boardEl.innerHTML = '';
    if (this.timerEl)    this.timerEl.textContent = '00:00';
    if (this.attemptsEl) this.attemptsEl.textContent = '0';
    this.feedback('Ready', true);

    // new deck + state, then rebuild tiles
    this.symbols = randShuffle(createSymbols(this.cfg.pairs).flatMap(x => [x, x]));
    this.state = { started:false, startTime:0, elapsed:0, attempts:0, pairsFound:0, flipped:[], lock:false };
    this.init();
  };

  // Bootstrap
  window.addEventListener('DOMContentLoaded', () => {
    qsa('#ad').forEach(root => new MemoryGame(root));
  });
})();
