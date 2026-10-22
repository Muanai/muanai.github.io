/**
 * ReactionFront — full-bleed ASCII hero background driven by a live Gray-Scott
 * reaction-diffusion simulation in pure plain vanilla JavaScript.
 *
 * Each character cell corresponds directly to one cell of the chemical solver.
 * Sparsity & line structure is achieved via non-maximum suppression (ridge filtering)
 * over the gradient magnitude of concentration V (|dV/dx| + |dV/dy|).
 *
 * Mouse/touch movement over the hero acts as a pipette injecting reaction seeds.
 */
(function initReactionFront() {
  const RAMP = " .:-=+*#%@";
  const ALPHA_BUCKETS = 6;

  // Gray-Scott worm/front regime parameters
  const DU = 1.0;
  const DV = 0.5;
  const FEED = 0.018;
  const KILL = 0.051;
  const DT = 1.0;
  const SUBSTEPS = 4; // sim substeps per animation frame
  const WARMUP = 600; // substeps before first paint
  const REDUCED_EXTRA = 400; // extra substeps for reduced-motion static frame

  const SEED_COUNT = 7;
  const SEED_RADIUS = 4;

  // Sparsity: ridge filtering parameters
  const GRAD_SCALE = 0.14;
  const GRAD_POW = 1.0;
  const INK_FLOOR = 0.08;

  // 9-point Laplacian weights
  const W_DIAG = 0.05;
  const W_ORTHO_TOTAL = 0.8;

  // Pipette injection dynamics
  const INJECT_TAU = 0.4; // s
  const INJECT_RADIUS = 3.5; // cells
  const INJECT_V = 0.42;
  const INJECT_U = 0.2;

  const DT_MAX = 0.05;
  const getCellSize = () => (window.innerWidth < 768 ? 9 : 12);

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function start() {
    const canvas = document.getElementById("hero-reaction-canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const heroSection = document.getElementById("home") || canvas.closest(".hero") || canvas;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let fg = "#e4e4e7";
    let cellW = getCellSize();
    let cellH = getCellSize();
    let cols = 0;
    let rows = 0;
    let dpr = 1;
    let sized = false;
    let ready = false;
    let disposed = false;

    // Ping-pong concentration fields
    let U = new Float32Array(0);
    let V = new Float32Array(0);
    let Un = new Float32Array(0);
    let Vn = new Float32Array(0);

    // Toroidal neighbor lookups
    let lf = new Int32Array(0);
    let rt = new Int32Array(0);
    let up = new Int32Array(0);
    let dn = new Int32Array(0);

    let charBuf = new Uint8Array(0);
    let gradBuf = new Float32Array(0);

    let wx = W_ORTHO_TOTAL / 4;
    let wy = W_ORTHO_TOTAL / 4;

    const bucketLists = Array.from({ length: ALPHA_BUCKETS }, () => []);

    const readTokens = () => {
      const style = getComputedStyle(canvas);
      fg = style.color || "#e4e4e7";
    };

    const measureCell = (fontFamily) => {
      const off = document.createElement("canvas");
      const octx = off.getContext("2d");
      if (!octx) return;
      const size = getCellSize();
      octx.font = `${size}px ${fontFamily}`;
      cellW = Math.max(3, octx.measureText("MMMMMMMMMM").width / 10);
      cellH = size;
    };

    const seed = () => {
      U.fill(1);
      V.fill(0);
      const rnd = mulberry32(0x5eed1);
      for (let s = 0; s < SEED_COUNT; s++) {
        const cx = Math.floor(rnd() * cols);
        const cy = Math.floor(rnd() * rows);
        for (let dy = -SEED_RADIUS; dy <= SEED_RADIUS; dy++) {
          for (let dx = -SEED_RADIUS; dx <= SEED_RADIUS; dx++) {
            if (dx * dx + dy * dy > SEED_RADIUS * SEED_RADIUS) continue;
            const x = (((cx + dx) % cols) + cols) % cols;
            const y = (((cy + dy) % rows) + rows) % rows;
            const i = y * cols + x;
            V[i] = 0.5;
            U[i] = 0.25;
          }
        }
      }
    };

    // One Gray-Scott substep with 9-point Laplacian and toroidal wrap
    const step = () => {
      for (let y = 0; y < rows; y++) {
        const yc = y * cols;
        const ym = up[y] * cols;
        const yp = dn[y] * cols;
        for (let x = 0; x < cols; x++) {
          const xm = lf[x];
          const xp = rt[x];
          const i = yc + x;
          const u = U[i];
          const v = V[i];
          const lapU =
            -u +
            wx * (U[yc + xm] + U[yc + xp]) +
            wy * (U[ym + x] + U[yp + x]) +
            W_DIAG * (U[ym + xm] + U[ym + xp] + U[yp + xm] + U[yp + xp]);
          const lapV =
            -v +
            wx * (V[yc + xm] + V[yc + xp]) +
            wy * (V[ym + x] + V[yp + x]) +
            W_DIAG * (V[ym + xm] + V[ym + xp] + V[yp + xm] + V[yp + xp]);
          const uvv = u * v * v;
          Un[i] = u + (DU * lapU - uvv + FEED * (1 - u)) * DT;
          Vn[i] = v + (DV * lapV + uvv - (FEED + KILL) * v) * DT;
        }
      }
      const tu = U;
      U = Un;
      Un = tu;
      const tv = V;
      V = Vn;
      Vn = tv;
    };

    const inject = (gx, gy, strength) => {
      if (strength < 0.01) return;
      const r = Math.ceil(INJECT_RADIUS);
      const cx = Math.round(gx);
      const cy = Math.round(gy);
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          const d2 = dx * dx + dy * dy;
          if (d2 > INJECT_RADIUS * INJECT_RADIUS) continue;
          const x = (((cx + dx) % cols) + cols) % cols;
          const y = (((cy + dy) % rows) + rows) % rows;
          const i = y * cols + x;
          const g = Math.exp(-d2 / 6);
          V[i] = Math.min(1, V[i] + INJECT_V * strength * g);
          U[i] = Math.max(0, U[i] - INJECT_U * strength * g);
        }
      }
    };

    const draw = () => {
      if (!sized) return;
      const w = cols * cellW;
      const h = rows * cellH;
      ctx.clearRect(0, 0, w, h);
      for (let b = 0; b < ALPHA_BUCKETS; b++) bucketLists[b].length = 0;

      // Pass 1A: gradient magnitude of V
      for (let y = 0; y < rows; y++) {
        const yc = y * cols;
        const ym = up[y] * cols;
        const yp = dn[y] * cols;
        for (let x = 0; x < cols; x++) {
          const gx = (V[yc + rt[x]] - V[yc + lf[x]]) * 0.5;
          const gy = (V[yp + x] - V[ym + x]) * 0.5;
          gradBuf[yc + x] = Math.abs(gx) + Math.abs(gy);
        }
      }

      // Pass 1B: non-maximum suppression ridge filter & alpha bucketing
      for (let y = 0; y < rows; y++) {
        const yc = y * cols;
        const ym = up[y] * cols;
        const yp = dn[y] * cols;
        for (let x = 0; x < cols; x++) {
          const i = yc + x;
          charBuf[i] = 0;
          const g = gradBuf[i];

          // Cell survives only if it is a local maximum along either axis
          const onRidge =
            (g >= gradBuf[yc + rt[x]] && g >= gradBuf[yc + lf[x]]) ||
            (g >= gradBuf[yp + x] && g >= gradBuf[ym + x]);
          if (!onRidge) continue;

          let lum = g / GRAD_SCALE;
          lum = lum < 0 ? 0 : lum > 1 ? 1 : lum;
          lum = Math.pow(lum, GRAD_POW);
          if (lum < INK_FLOOR) continue;

          const ci = Math.floor(lum * (RAMP.length - 1));
          charBuf[i] = ci;
          if (ci === 0) continue;

          const b = Math.min(ALPHA_BUCKETS - 1, Math.floor(lum * ALPHA_BUCKETS));
          bucketLists[b].push(i);
        }
      }

      // Pass 2: batch render per alpha bucket for optimal draw call efficiency
      ctx.fillStyle = fg;
      for (let b = 0; b < ALPHA_BUCKETS; b++) {
        const list = bucketLists[b];
        if (list.length === 0) continue;
        ctx.globalAlpha = 0.1 + (b / (ALPHA_BUCKETS - 1)) * 0.9;
        for (let k = 0; k < list.length; k++) {
          const idx = list[k];
          const x = idx % cols;
          const y = (idx - x) / cols;
          ctx.fillText(
            RAMP[charBuf[idx]],
            x * cellW + cellW / 2,
            y * cellH + cellH / 2
          );
        }
      }
      ctx.globalAlpha = 1;
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const width = rect.width;
      const height = rect.height;

      if (width < 2 || height < 2) {
        sized = false;
        return;
      }

      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const currentCellSize = getCellSize();
      const computedFont = getComputedStyle(canvas).fontFamily || "'JetBrains Mono', monospace";
      measureCell(computedFont);
      ctx.font = `${currentCellSize}px ${computedFont}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      cols = Math.max(8, Math.ceil(width / cellW));
      rows = Math.max(8, Math.ceil(height / cellH));

      // Split orthogonal Laplacian budget by 1/dx^2 : 1/dy^2 to preserve screen isotropy
      const aspect2 = (cellH / cellW) * (cellH / cellW);
      wx = (W_ORTHO_TOTAL / 2) * (aspect2 / (1 + aspect2));
      wy = (W_ORTHO_TOTAL / 2) * (1 / (1 + aspect2));

      const n = cols * rows;
      U = new Float32Array(n);
      V = new Float32Array(n);
      Un = new Float32Array(n);
      Vn = new Float32Array(n);
      charBuf = new Uint8Array(n);
      gradBuf = new Float32Array(n);
      lf = new Int32Array(cols);
      rt = new Int32Array(cols);
      up = new Int32Array(rows);
      dn = new Int32Array(rows);

      for (let x = 0; x < cols; x++) {
        lf[x] = (x - 1 + cols) % cols;
        rt[x] = (x + 1) % cols;
      }
      for (let y = 0; y < rows; y++) {
        up[y] = (y - 1 + rows) % rows;
        dn[y] = (y + 1) % rows;
      }
      sized = true;

      // Warmup solver state
      seed();
      const warm = reduced ? WARMUP + REDUCED_EXTRA : WARMUP;
      for (let s = 0; s < warm; s++) step();
    };

    let resizeTimer = null;
    const onResize = () => {
      if (resizeTimer) clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        resizeTimer = null;
        resize();
        draw();
      }, 200);
    };

    // Hot-path animation state
    let raf = 0;
    let last = 0;
    const ptr = { gx: -1e5, gy: -1e5, has: false, strength: 0 };

    const loop = (now) => {
      const dt = last ? Math.min(DT_MAX, (now - last) / 1000) : 1 / 60;
      last = now;
      const target = ptr.has ? 1 : 0;
      ptr.strength += (target - ptr.strength) * Math.min(1, dt / INJECT_TAU);

      if (sized) {
        if (ptr.strength > 0.01 && ptr.gx > -1e4) {
          inject(ptr.gx, ptr.gy, ptr.strength);
        }
        for (let s = 0; s < SUBSTEPS; s++) step();
        draw();
      }
      if (!document.hidden) raf = requestAnimationFrame(loop);
    };

    const onPointerMove = (e) => {
      const rect = canvas.getBoundingClientRect();
      ptr.gx = (e.clientX - rect.left) / cellW;
      ptr.gy = (e.clientY - rect.top) / cellH;
      ptr.has = true;
    };

    const onPointerLeave = () => {
      ptr.has = false;
    };

    const onVis = () => {
      if (!document.hidden && !reduced && ready) {
        last = 0;
        raf = requestAnimationFrame(loop);
      }
    };

    // Handle initial font load and readiness
    const initEngine = () => {
      if (disposed) return;
      readTokens();
      resize();
      ready = true;
      if (reduced) {
        draw();
      } else {
        raf = requestAnimationFrame(loop);
      }
    };

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(initEngine);
    } else {
      setTimeout(initEngine, 50);
    }

    const onTouch = (e) => {
      if (e.touches && e.touches.length > 0) {
        const t = e.touches[0];
        const rect = canvas.getBoundingClientRect();
        ptr.gx = (t.clientX - rect.left) / cellW;
        ptr.gy = (t.clientY - rect.top) / cellH;
        ptr.has = true;
      }
    };

    const onTouchEnd = () => {
      ptr.has = false;
    };

    // Attach listeners
    window.addEventListener("resize", onResize);
    if (!reduced) {
      heroSection.addEventListener("pointermove", onPointerMove);
      heroSection.addEventListener("pointerleave", onPointerLeave);
      heroSection.addEventListener("touchstart", onTouch, { passive: true });
      heroSection.addEventListener("touchmove", onTouch, { passive: true });
      heroSection.addEventListener("touchend", onTouchEnd, { passive: true });
      heroSection.addEventListener("touchcancel", onTouchEnd, { passive: true });
      window.addEventListener("blur", onPointerLeave);
    }
    document.addEventListener("visibilitychange", onVis);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
