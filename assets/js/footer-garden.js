(() => {
  const WORDS = [
    {
      id: '01',
      word: 'learner',
      species: 'frangipani',
      visitor: 'butterfly',
      leafType: 'frond',
      accentType: 'bud',
      flower: '#ffd166',
      petalBack: '#f4b942',
      stem: '#2ec486',
      line: '#ff6b6b',
      core: '#07080a',
      accent: '#ffd166',
      label: '01 learner · frangipani · butterfly'
    },
    {
      id: '02',
      word: 'builder',
      species: 'cosmos',
      visitor: 'dragonfly',
      leafType: 'lobed',
      accentType: 'stipule',
      flower: '#57c1ff',
      petalBack: '#3a9cd6',
      stem: '#2fb8a6',
      line: '#dff4ff',
      core: '#0c1d2b',
      accent: '#57c1ff',
      label: '02 builder · cosmos · dragonfly'
    },
    {
      id: '03',
      word: 'contributor',
      species: 'rose',
      visitor: 'bee',
      leafType: 'roseLeaf',
      accentType: 'thorn',
      flower: '#ff5247',
      petalBack: '#ff5247',
      stem: '#3b66ff',
      line: '#ffb4a8',
      core: '#07080a',
      accent: '#ff6161',
      label: '03 contributor · rose · bee'
    }
  ];

  const COLORS = {
    bg: '#07080a',
    text: '#f4f4f6',
    prefix: '#8a8d96'
  };

  class FooterGarden {
    constructor(footer, stage, canvas) {
      this.footer = footer;
      this.stage = stage;
      this.cv = canvas;
      this.g = canvas.getContext('2d');
      this.F = '"Playfair Display", Georgia, serif';
      this.PREFIX = 'forever a';
      this.stageLeft = 0;
      this.stageTop = 0;
      this.stageW = 0;
      this.stageH = 0;

      this.reduced = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
      this.paused = false;
      this.boil = true; // original Type Garden hand-drawn shaking on by default
      this.hasIO = 'IntersectionObserver' in window;
      this.hasStarted = !this.hasIO;
      this.visible = !this.hasIO;

      this.wordIdx = 0;
      this.pendingWordIdx = null;
      this.phase = this.reduced ? 'perched' : 'typing';
      this.phaseStart = performance.now();
      this.charIndex = 0;
      this.lastTypeAt = 0;
      this.typeInterval = 175;
      this.bloomHold = 2600;
      this.perchHold = 7800;

      this.letters = [];
      this.uid = 1;
      this.cache = {};
      this.prefixCache = null;
      this.fa = {};
      this.perch = [];
      this.petals = [];
      this.visitors = [];
      this.flySpawned = false;
      this.nextAmbientAt = performance.now() + 1100;
      this.mx = null;
      this.my = null;
      this.W = 0;
      this.H = 0;
      this.dpr = 1;
      this.S = 112;
      this.wrapped = false;
      this.prefixX = 4;
      this.prefixY = 224;
      this.prefixSize = 112;
      this.wordStartX = 360;
      this.wordY = 224;
      this.ctx_ = 360;
      this.cty = 185;
      this.cx = 360;
      this.cy = 185;
      this.lastKey = 0;
      this.lt = performance.now();
      this.raf = null;

      this.bindEvents();
      this.resize();

      if (document.fonts) {
        Promise.all([
          document.fonts.load(`600 100px ${this.F}`),
          document.fonts.load(`700 100px ${this.F}`)
        ]).then(() => {
          this.cache = {};
          this.prefixCache = null;
          this.resize();
          if (this.reduced && this.hasStarted) this.mountInstantWord(this.wordIdx);
        }).catch(() => {});
      }

      if (!this.hasIO) {
        this.footer.classList.add('is-visible');
        if (this.reduced) {
          this.mountInstantWord(this.wordIdx);
          this.paint(performance.now());
        } else {
          this.startWord(this.wordIdx, performance.now());
        }
      }

      this.startLoop();
    }

    bindEvents() {
      this.footer.addEventListener('pointermove', e => {
        const r = this.cv.getBoundingClientRect();
        this.mx = e.clientX - r.left;
        this.my = e.clientY - r.top;
      });
      this.footer.addEventListener('pointerleave', () => {
        this.mx = null;
      });
      this.stage.addEventListener('click', () => this.triggerNext());

      this.ro = new ResizeObserver(() => this.resize());
      this.ro.observe(this.footer);
      this.ro.observe(this.stage);

      if (this.hasIO) {
        this.io = new IntersectionObserver(entries => {
          const isVis = entries.some(en => en.isIntersecting);
          this.visible = isVis;
          if (isVis) {
            const now = performance.now();
            this.lt = now;
            if (!this.hasStarted) {
              this.hasStarted = true;
              this.footer.classList.add('is-visible');
              if (this.reduced) {
                this.mountInstantWord(this.wordIdx);
                this.paint(now);
              } else {
                this.startWord(this.wordIdx, now);
                this.nextAmbientAt = now + 1100;
              }
            }
          }
        }, { threshold: 0.06 });
        this.io.observe(this.footer);
      }

      document.addEventListener('visibilitychange', () => {
        if (!document.hidden) this.lt = performance.now();
      });

      const btnPause = document.getElementById('btn-pause');
      const btnNext = document.getElementById('btn-next');
      const btnBoil = document.getElementById('btn-boil');

      if (btnPause) {
        btnPause.addEventListener('click', () => {
          this.paused = !this.paused;
          btnPause.setAttribute('aria-pressed', String(this.paused));
          btnPause.textContent = this.paused ? 'Resume' : 'Pause';
          if (!this.paused) this.lt = performance.now();
        });
      }
      if (btnNext) btnNext.addEventListener('click', () => this.triggerNext());
      if (btnBoil) {
        btnBoil.addEventListener('click', () => {
          this.boil = !this.boil;
          btnBoil.setAttribute('aria-pressed', String(this.boil));
          btnBoil.textContent = this.boil ? 'Boil: On' : 'Boil: Off';
        });
      }
    }

    active() { return WORDS[this.wordIdx]; }

    // ---------- math ----------
    h(n) { const x = Math.sin(n) * 43758.5453; return x - Math.floor(x); }
    spr(t, k = 6.2, w = 11.5) { if (t <= 0) return 0; return 1 - Math.exp(-t * k) * Math.cos(t * w); }
    eo(t) { if (t <= 0) return 0; if (t >= 1) return 1; return 1 - Math.pow(1 - t, 3); }
    rng(seed) {
      let s = seed | 0;
      return () => {
        s = (s + 0x6D2B79F5) | 0;
        let t = Math.imul(s ^ (s >>> 15), 1 | s);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    }
    circlePts(cx, cy, r, n = 16) {
      const P = [];
      for (let i = 0; i < n; i++) {
        const th = i / n * Math.PI * 2;
        P.push([cx + Math.cos(th) * r, cy + Math.sin(th) * r]);
      }
      return P;
    }
    bez(a, b, c, d, n) {
      const P = [];
      for (let i = 0; i <= n; i++) {
        const t = i / n, u = 1 - t;
        P.push([
          u*u*u*a[0] + 3*u*u*t*b[0] + 3*u*t*t*c[0] + t*t*t*d[0],
          u*u*u*a[1] + 3*u*u*t*b[1] + 3*u*t*t*c[1] + t*t*t*d[1]
        ]);
      }
      return P;
    }
    at(P, u) {
      const n = P.length;
      const i = Math.min(n - 2, Math.max(1, Math.round(u * (n - 1))));
      return [P[i], Math.atan2(P[i + 1][1] - P[i - 1][1], P[i + 1][0] - P[i - 1][0])];
    }
    jit(id, f, amp) {
      // exact original Type Garden boil jitter
      if (!amp) return [0, 0, 0];
      return [
        (this.h(id * 1.37 + f * 7.13) * 2 - 1) * amp,
        (this.h(id * 2.71 + f * 3.11) * 2 - 1) * amp,
        (this.h(id * 5.3 + f * 1.7) * 2 - 1) * 0.035
      ];
    }
    path(c, p, closed) {
      const n = p.length;
      if (n < 2) return;
      const m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      if (closed) {
        const s = m(p[n - 1], p[0]);
        c.moveTo(s[0], s[1]);
        for (let i = 0; i < n; i++) {
          const q = m(p[i], p[(i + 1) % n]);
          c.quadraticCurveTo(p[i][0], p[i][1], q[0], q[1]);
        }
        c.closePath();
      } else {
        c.moveTo(p[0][0], p[0][1]);
        for (let i = 1; i < n - 1; i++) {
          const q = m(p[i], p[i + 1]);
          c.quadraticCurveTo(p[i][0], p[i][1], q[0], q[1]);
        }
        c.lineTo(p[n - 1][0], p[n - 1][1]);
      }
    }
    vine(base, dir, len, amp, waves, ph, bend, n = 40) {
      const P = [[base[0], base[1]]], step = len / n;
      let x = base[0], y = base[1];
      for (let i = 1; i <= n; i++) {
        const u = i / n;
        const a = dir + bend * u + amp * Math.sin(u * Math.PI * waves + ph) * Math.min(1, u * 3);
        x += Math.cos(a) * step;
        y += Math.sin(a) * step;
        P.push([x, y]);
      }
      return P;
    }
    curl(P, sign, rad) {
      const n = P.length, e = P[n - 1], a = Math.atan2(e[1] - P[n - 2][1], e[0] - P[n - 2][0]);
      const c = [e[0] - Math.sin(a) * sign * rad, e[1] + Math.cos(a) * sign * rad];
      const a0 = Math.atan2(e[1] - c[1], e[0] - c[0]);
      for (let i = 1; i <= 14; i++) {
        const u = i / 14, t = a0 + sign * u * Math.PI * 1.6, rr = rad * (1 - 0.5 * u);
        P.push([c[0] + Math.cos(t) * rr, c[1] + Math.sin(t) * rr]);
      }
      return P;
    }
    weave(r, startLayer) {
      const cuts = [], nc = 1 + Math.floor(r() * 3);
      for (let i = 0; i < nc; i++) cuts.push(0.15 + r() * 0.7);
      cuts.sort((a, b) => a - b);
      const segs = []; let u0 = 0, layer = startLayer;
      for (const c of cuts) {
        if (c <= u0) continue;
        segs.push({ u0, u1: c, layer });
        if (r() < 0.3) { const g = 0.02 + r() * 0.03; u0 = Math.min(0.98, c + g); } else u0 = c;
        layer = 1 - layer;
      }
      segs.push({ u0, u1: 1, layer });
      return segs;
    }
    layerAt(segs, u) {
      for (const s of segs) if (u >= s.u0 && u <= s.u1) return s.layer;
      return segs[segs.length - 1].layer;
    }

    // ---------- layout: inline left-anchored "forever a [word]" ----------
    mw(ch) {
      if (this.cache[ch] != null) return this.cache[ch];
      this.g.font = `700 100px ${this.F}`;
      return (this.cache[ch] = this.g.measureText(ch).width / 100);
    }
    prefixUnit() {
      if (this.prefixCache != null) return this.prefixCache;
      this.g.font = `600 100px ${this.F}`;
      return (this.prefixCache = this.g.measureText(this.PREFIX + ' ').width / 100);
    }
    wordUnit(word) {
      let w = 0;
      for (const ch of word) w += this.mw(ch);
      return w;
    }
    resize() {
      const fr = this.footer.getBoundingClientRect();
      const sr = this.stage.getBoundingClientRect();
      if (!fr.width || !fr.height || !sr.width || !sr.height) return;
      this.W = fr.width;
      this.H = fr.height;
      this.dpr = window.devicePixelRatio || 1;
      this.cv.width = Math.round(this.W * this.dpr);
      this.cv.height = Math.round(this.H * this.dpr);

      this.stageLeft = sr.left - fr.left;
      this.stageTop = sr.top - fr.top;
      this.stageW = sr.width;
      this.stageH = sr.height;

      const pUnit = this.prefixUnit();
      const lUnit = Math.max(...WORDS.map(w => this.wordUnit(w.word)));
      this.wrapped = this.stageW < 620;

      if (!this.wrapped) {
        const yBase = this.stageH * 0.76;
        const maxByWidth = (this.stageW - 56) / (pUnit + lUnit);
        const maxByHeight = (yBase - 16) / 1.48;
        this.S = Math.max(40, Math.min(120, maxByWidth, maxByHeight));
        this.prefixSize = this.S;
        this.prefixX = this.stageLeft + 4;
        this.prefixY = this.stageTop + yBase;
        this.wordStartX = this.prefixX + pUnit * this.S;
        this.wordY = this.stageTop + yBase;
      } else {
        const y1 = this.stageH * 0.25;
        const y2 = this.stageH * 0.78;
        const maxByWidth = (this.stageW - 44) / lUnit;
        const maxByHeight = (y2 - y1 - 16) / 1.48;
        this.S = Math.max(34, Math.min(78, maxByWidth, maxByHeight));
        this.prefixSize = this.S * 0.62;
        this.prefixX = this.stageLeft + 4;
        this.prefixY = this.stageTop + y1;
        this.wordStartX = this.stageLeft + 4;
        this.wordY = this.stageTop + y2;
      }

      this.placeLetters(true);
    }
    placeLetters(snap) {
      let x = this.wordStartX;
      for (const l of this.letters) {
        const w = this.mw(l.ch) * this.S;
        l.tx = x + w / 2;
        l.ty = this.wordY;
        l.x = l.tx;
        l.y = l.ty;
        l.tw = w;
        x += w;
      }
      const alive = this.letters.filter(l => !l.dead);
      const last = alive[alive.length - 1];
      this.ctx_ = last ? last.tx + last.tw / 2 + 0.07 * this.S : this.wordStartX + 4;
      this.cty = this.wordY - 0.33 * this.S;
      if (snap) {
        this.cx = this.ctx_;
        this.cy = this.cty;
      }
    }

    // ---------- growth: lower flower intensity, balanced breathing room ----------
    wordParams(ws) {
      const r = this.rng(ws * 7 + 13);
      return {
        roseP: 0.2 + r() * 0.14,
        leafy: 0.55 + r() * 0.55,
        lean: (r() - 0.5) * 0.55,
        big: 0.9 + r() * 0.38,
        curvy: 0.8 + r() * 0.55,
        bridgeP: 0.34 + r() * 0.2,
        w: 0.5
      };
    }
    grow(r, E, nid, p, o) {
      const tip = o.tip || (r() < p.roseP ? 'rose' : r() < 0.45 ? 'fan' : r() < 0.62 ? 'leaf' : 'curl');
      let P = o.pts || this.vine(o.base, o.dir, o.len, (0.34 + r() * 0.4) * p.curvy, 1 + r() * 1.5, r() * 6.28, (r() - 0.5) * 1.15, 40);
      if (tip === 'curl') P = this.curl(P, r() < 0.5 ? -1 : 1, 0.05 + r() * 0.05);
      const segs = this.weave(r, o.layer0 != null ? o.layer0 : (r() < 0.5 ? 0 : 1));
      const dur = Math.max(520, (o.len || 0.65) * 900);
      const thorns = [], nt = Math.floor(r() * 2.2);
      for (let i = 0; i < nt; i++) thorns.push({ u: 0.18 + r() * 0.62, s: r() < 0.5 ? -1 : 1 });
      E.push({ t: 'stem', id: nid(), pts: P, segs, d0: o.d0, dur, w: o.depth ? 0.82 : 1, thorns });
      const nl = Math.floor(r() * 2.6 * p.leafy);
      let sd = r() < 0.5 ? -1 : 1;
      for (let i = 0; i < nl; i++) {
        const u = 0.25 + r() * 0.6, [q, a] = this.at(P, u); sd = -sd;
        E.push({ t: 'leaf', id: nid(), x: q[0], y: q[1], a: a + sd * (0.55 + r() * 0.5), L: (0.16 + r() * 0.19) * (o.depth ? 0.82 : 1), bend: (r() - 0.5) * 1.2, layer: this.layerAt(segs, u), d0: o.d0 + dur * u });
      }
      const [tp, ta] = this.at(P, 1), td = o.d0 + dur * 0.8, tl = this.layerAt(segs, 1);
      if (tip === 'rose') {
        const R = (0.15 + r() * 0.13) * p.big * (o.depth ? 0.76 : 1);
        const over = tp[1] > -0.78 && tp[1] < 0.05 && Math.abs(tp[0]) < p.w * 0.5;
        const layer = over ? (r() < 0.24 ? 1 : 0) : (r() < 0.65 ? 1 : tl);
        E.push({ t: 'rose', id: nid(), x: tp[0], y: tp[1], R, rot: (r() - 0.5) * 1.0, ph1: r() * 6.28, ph2: r() * 6.28, turns: 1.8 + r() * 0.8, layer, d0: td });
        if (r() < 0.08) {
          const oo = ta + (r() < 0.5 ? 1 : -1) * 1.3;
          E.push({ t: 'rose', id: nid(), x: tp[0] + Math.cos(oo) * R * 1.4, y: tp[1] + Math.sin(oo) * R * 1.4, R: R * (0.6 + r() * 0.26), rot: (r() - 0.5) * 1.2, ph1: r() * 6.28, ph2: r() * 6.28, turns: 1.8 + r() * 0.8, layer, d0: td + 140 });
        }
      } else if (tip === 'fan') {
        const spread = 0.6 + r() * 0.3;
        for (let j = 0; j < 2; j++) {
          E.push({ t: 'leaf', id: nid(), x: tp[0], y: tp[1], a: ta + (j - 0.5) * spread, L: 0.22 + r() * 0.18, bend: (j - 0.5) * 0.8, layer: tl, d0: td + j * 70 });
        }
      } else if (tip === 'leaf') {
        E.push({ t: 'leaf', id: nid(), x: tp[0], y: tp[1], a: ta + (r() - 0.5) * 0.3, L: 0.18 + r() * 0.16, bend: (r() - 0.5), layer: tl, d0: td });
      }
      if (!o.depth && r() < 0.2) {
        const u = 0.35 + r() * 0.35, [q, a] = this.at(P, u);
        this.grow(r, E, nid, p, {
          base: q,
          dir: a + (r() < 0.5 ? -1 : 1) * (0.7 + r() * 0.4),
          len: (o.len || 0.65) * (0.35 + r() * 0.2),
          d0: o.d0 + dur * u,
          depth: 1,
          layer0: this.layerAt(segs, u),
          tip: r() < 0.72 ? (r() < 0.5 ? 'leaf' : 'curl') : 'rose'
        });
      }
      return P;
    }
    gen(l) {
      const r = this.rng((l.ws ^ Math.imul(l.wi + 1, 2654435761)) + l.id * 97);
      const p = this.wordParams(l.ws), E = []; let k0 = 0; const nid = () => l.id * 100 + (k0++);
      const w = this.mw(l.ch), inX = () => (r() - 0.5) * w * 0.7; p.w = w;
      const nUp = 1 + (r() < 0.22 ? 1 : 0);
      for (let i = 0; i < nUp; i++) {
        this.grow(r, E, nid, p, { base: [inX(), -r() * 0.28], dir: -Math.PI / 2 + p.lean * 0.5 + (r() - 0.5) * 0.66, len: 0.44 + r() * 0.34, d0: 40 + i * 130, tip: l.wi === 0 && i === 0 ? 'rose' : null });
      }
      if (r() < 0.3) this.grow(r, E, nid, p, { base: [inX(), -0.08 - r() * 0.24], dir: Math.PI / 2 + (r() - 0.5) * 0.75, len: 0.2 + r() * 0.18, d0: 160 });
      if (l.prev && r() < p.bridgeP) {
        const px = -(this.mw(l.prev.ch) + w) / 2;
        const a = [inX(), -0.05 - r() * 0.52], b = [px + (r() - 0.5) * 0.22, -0.05 - r() * 0.52];
        const bulge = (r() < 0.55 ? -1 : 1) * (0.3 + r() * 0.28), dx = b[0] - a[0];
        let P = this.bez(a, [a[0] + dx * 0.15, a[1] + bulge], [b[0] - dx * 0.15, b[1] + bulge * 0.9], b, 38);
        if (r() < 0.42) P = P.slice(0, Math.floor(P.length * (0.72 + r() * 0.2)));
        this.grow(r, E, nid, p, { pts: P, len: Math.abs(dx) + Math.abs(bulge), d0: 90, tip: r() < 0.55 ? 'curl' : r() < 0.8 ? 'leaf' : 'rose' });
      }
      if (l.wi === 0) {
        this.grow(r, E, nid, p, { base: [-w * 0.3, -0.15 - r() * 0.4], dir: Math.PI + (r() - 0.5) * 1.2, len: 0.32 + r() * 0.22, d0: 120, tip: 'curl' });
      }
      l.els = E; l.endEls = null;
      const T = [], tr = this.rng(l.id * 977 + 19);
      this.grow(tr, T, () => l.id * 100 + 90 + T.length, p, { base: [w * 0.25, -0.1 - tr() * 0.42], dir: (tr() - 0.5) * 1.3, len: 0.36 + tr() * 0.22, d0: 0, tip: 'curl', depth: 1 });
      l.tend = T.filter(e => e.t === 'stem').slice(0, 1);
    }
    genEnd(l, rel) {
      const r = this.rng(l.ws + l.wi * 31 + 13), p = this.wordParams(l.ws), E = [];
      let k0 = 50; const nid = () => l.id * 100 + (k0++);
      const w = this.mw(l.ch); p.w = w;
      const dir = -Math.PI / 2 + 0.65 + (r() - 0.5) * 0.3;
      this.grow(r, E, nid, p, { base: [(r() - 0.15) * w * 0.5, -r() * 0.42], dir, len: 0.36 + r() * 0.28, d0: rel + 40, depth: 1, tip: 'rose' });
      l.endEls = E;
    }

    // ---------- state machine (slow, unhurried coexisting visitors) ----------
    visitorPal(visitor) {
      return WORDS.find(w => w.visitor === visitor) || WORDS[0];
    }
    startWord(idx, now) {
      this.wordIdx = idx % WORDS.length;
      this.pendingWordIdx = null;
      this.letters = [];
      this.perch = [];
      this.fa = {};
      for (const v of this.visitors) {
        if (v.role === 'hero' && v.st !== 'sweep') {
          v.role = 'ambient';
          v.pid = null;
          v.st = 'roam';
          this.planRoam(v, now);
        }
      }
      this.flySpawned = false;
      this.charIndex = 0;
      this.phase = 'typing';
      this.phaseStart = now;
      this.wordStartAt = now;
      this.lastTypeAt = now + 380;
      this.wordSeed = Math.floor(Math.random() * 1e6);
      this.placeLetters(true);
    }
    mountInstantWord(idx) {
      this.wordIdx = idx % WORDS.length;
      this.pendingWordIdx = null;
      this.letters = [];
      this.perch = [];
      this.fa = {};
      this.visitors = [];
      this.flySpawned = false;
      this.wordSeed = 4242 + idx * 97;
      const now = performance.now();
      let prev = null;
      const word = this.active().word;
      for (let i = 0; i < word.length; i++) {
        const l = { ch: word[i], id: this.uid++, birth: now - 4000, tb: now - 4000, ws: this.wordSeed, wi: i, prev };
        this.gen(l);
        this.letters.push(l);
        prev = l;
      }
      if (prev) {
        prev.cut = now - 4000;
        this.genEnd(prev, 0);
      }
      this.placeLetters(true);
      this.phase = 'perched';
      this.phaseStart = now;
    }
    jumpTo(idx) {
      const target = idx % WORDS.length;
      if (this.reduced) {
        this.mountInstantWord(target);
        return;
      }
      if (target === this.wordIdx && this.phase !== 'sweeping') {
        this.triggerSweep(performance.now());
        return;
      }
      this.pendingWordIdx = target;
      if (this.phase !== 'sweeping') this.triggerSweep(performance.now());
    }
    triggerNext() {
      this.jumpTo((this.wordIdx + 1) % WORDS.length);
    }
    visitorSize(visitor) {
      if (visitor === 'dragonfly') return Math.max(11.5, this.S * 0.105);
      if (visitor === 'bee') return Math.max(9.5, this.S * 0.088);
      return Math.max(10.5, this.S * 0.095);
    }
    planRoam(v, now) {
      const W = Math.max(320, this.W || 960);
      const H = Math.max(240, this.H || 420);
      const goingRight = v.x < W * 0.5;
      v.exitX = goingRight ? W + 76 : -76;
      v.wps = [];
      if (v.visitor === 'dragonfly') {
        // Long level horizontal meadow/mist skims with mid-air hover pauses
        const band = Math.random() < 0.72 ? (0.50 + Math.random() * 0.30) : (0.16 + Math.random() * 0.14);
        const yBase = Math.max(34, Math.min(H - 42, H * band));
        const xs = goingRight ? [W * 0.28, W * 0.62, W * 0.82] : [W * 0.74, W * 0.42, W * 0.18];
        for (const wx of xs) {
          v.wps.push({
            x: wx + (Math.random() - 0.5) * W * 0.08,
            y: Math.max(34, Math.min(H - 42, yBase + (Math.random() - 0.5) * 28)),
            hoverMs: 1500 + Math.random() * 1100
          });
        }
      } else if (v.visitor === 'bee') {
        // Curved foraging loops across middle garden & blooms
        const steps = 3;
        const xMin = Math.max(48, this.stageLeft);
        const xSpan = Math.max(220, this.stageW || W * 0.7);
        for (let i = 0; i < steps; i++) {
          let tx, ty;
          if (this.perch.length && Math.random() < 0.65) {
            const p = this.perch[Math.floor(Math.random() * this.perch.length)];
            tx = p.x + (Math.random() - 0.5) * 26;
            ty = Math.max(38, p.y - p.R * 0.75 + (Math.random() - 0.5) * 18);
          } else {
            const u = goingRight ? (0.2 + i * 0.28) : (0.8 - i * 0.28);
            tx = Math.max(40, Math.min(W - 40, xMin + xSpan * u + (Math.random() - 0.5) * 60));
            ty = Math.max(42, Math.min(H - 54, H * (0.28 + Math.random() * 0.42)));
          }
          v.wps.push({ x: tx, y: ty, hoverMs: 1400 + Math.random() * 1100 });
        }
      } else {
        // Butterfly: high slow buoyant S-curve drift across upper sky
        const xs = goingRight ? [W * 0.30, W * 0.68] : [W * 0.70, W * 0.32];
        for (const wx of xs) {
          v.wps.push({
            x: wx + (Math.random() - 0.5) * W * 0.08,
            y: Math.max(34, Math.min(H * 0.58, H * (0.16 + Math.random() * 0.34))),
            hoverMs: 700 + Math.random() * 700
          });
        }
      }
      v.wpIdx = 0;
      v.dwellUntil = 0;
      v.roamStart = now;
    }
    spawnAmbient(now) {
      if (this.reduced || !this.W || !this.H) return;
      const present = new Set(this.visitors.map(v => v.visitor));
      const heroSp = this.active().visitor;
      let pool = WORDS.map(w => w.visitor).filter(sp => !present.has(sp));
      if (!this.flySpawned && pool.some(sp => sp !== heroSp)) {
        pool = pool.filter(sp => sp !== heroSp);
      }
      if (!pool.length) return;
      const visitor = pool[Math.floor(Math.random() * pool.length)];
      const fromLeft = Math.random() < 0.45;
      const startX = fromLeft ? -64 : this.W + 64;
      let startY;
      if (visitor === 'dragonfly') startY = this.H * (0.50 + Math.random() * 0.30);
      else if (visitor === 'bee') startY = this.H * (0.32 + Math.random() * 0.36);
      else startY = this.H * (0.18 + Math.random() * 0.30);
      const v = {
        visitor,
        role: 'ambient',
        st: 'roam',
        pid: null,
        x: startX,
        y: Math.max(34, Math.min(this.H - 42, startY)),
        vx: fromLeft ? 0.05 : -0.05,
        vy: 0,
        dir: fromLeft ? 1 : -1,
        ang: 0,
        open: 0.75,
        t0: now,
        ph: Math.random() * 6,
        seed: Math.random() * 100,
        sz: this.visitorSize(visitor),
        entered: false
      };
      this.planRoam(v, now);
      this.visitors.push(v);
    }
    triggerSweep(now) {
      if (this.phase === 'sweeping') return;
      this.phase = 'sweeping';
      this.phaseStart = now;
      const visitor = this.active().visitor || 'butterfly';
      let hero = this.visitors.find(v => v.role === 'hero' && v.st !== 'sweep')
        || this.visitors.find(v => v.visitor === visitor && v.st !== 'sweep');
      if (!hero) {
        const baseY = Math.max(44, Math.min(this.H - 80, this.wordY - this.S * 0.68));
        hero = {
          visitor,
          role: 'hero',
          x: this.W + 64,
          y: Math.max(36, Math.min(this.H - 80, this.wordY - this.S * 0.82)),
          vx: -0.14,
          vy: 0,
          dir: -1,
          ang: visitor === 'dragonfly' ? -0.06 : visitor === 'bee' ? -0.10 : -0.18,
          open: 0.7,
          st: 'sweep',
          t0: now,
          ph: 0,
          seed: Math.random() * 100,
          sz: this.visitorSize(visitor),
          pid: null,
          sweepBaseY: baseY,
          entered: false
        };
        this.visitors.push(hero);
      } else {
        hero.role = 'hero';
        hero.st = 'sweep';
        hero.pid = null;
        hero.t0 = now;
        hero.dir = -1;
        hero.sweepBaseY = hero.y;
      }
    }
    spawnFly() {
      if (!this.perch.length) return;
      let best = this.perch[0];
      for (const p of this.perch) if (p.y < best.y) best = p;
      const visitor = this.active().visitor || 'butterfly';
      const now = performance.now();
      let v = this.visitors.find(item => item.visitor === visitor && item.st !== 'sweep');
      if (v) {
        v.role = 'hero';
        v.st = 'fly';
        v.pid = best.id;
        v.t0 = now;
        return;
      }
      this.visitors.push({
        visitor,
        role: 'hero',
        x: this.W + 64,
        y: Math.max(36, Math.min(this.H - 80, best.y - 64)),
        vx: -0.08,
        vy: 0,
        dir: -1,
        ang: -0.12,
        open: 0.7,
        st: 'fly',
        pid: best.id,
        t0: now,
        ph: Math.random() * 6,
        seed: Math.random() * 100,
        sz: this.visitorSize(visitor),
        entered: false
      });
    }
    spawnPetals(l, now) {
      if (this.active().species !== 'frangipani') return;
      const blooms = (l.els || []).filter(e => e.t === 'rose');
      for (let i = 0; i < blooms.length; i++) {
        const b = blooms[i];
        const count = 2 + (i % 2);
        for (let k = 0; k < count; k++) {
          this.petals.push({
            x: l.x + b.x * this.S + (Math.random() - 0.5) * this.S * 0.12,
            y: l.y + b.y * this.S + (Math.random() - 0.5) * this.S * 0.12,
            vx: -0.024 - Math.random() * 0.022,
            vy: 0.012 + Math.random() * 0.022,
            rot: Math.random() * Math.PI * 2,
            vr: (Math.random() - 0.5) * 0.0018,
            sz: Math.max(6, this.S * (0.072 + Math.random() * 0.032)),
            ph: Math.random() * 6.28,
            t0: now,
            life: 3000 + Math.random() * 1100
          });
        }
      }
      if (this.petals.length > 42) this.petals.splice(0, this.petals.length - 42);
    }

    // ---------- stem accents per species (bud / stipule / thorn) ----------
    strokeRange(B, P, a, b, col, w) {
      const n = P.length - 1, ia = a * n, ib = b * n;
      const lerp = t => {
        const i = Math.min(n - 1, Math.floor(t)), f = t - i;
        return [P[i][0] + (P[i + 1][0] - P[i][0]) * f, P[i][1] + (P[i + 1][1] - P[i][1]) * f];
      };
      const pts = [lerp(ia)];
      for (let i = Math.floor(ia) + 1; i < ib; i++) pts.push(P[i]);
      pts.push(lerp(ib));
      if (pts.length >= 2) B.stroke(pts, col, w);
    }
    stemAccent(B, P, u, s, S, pal) {
      if (pal.accentType === 'bud') this.bud(B, P, u, s, S, pal);
      else if (pal.accentType === 'stipule') this.stipule(B, P, u, S, pal);
      else this.thorn(B, P, u, s, S, pal);
    }
    thorn(B, P, u, s, S, pal) {
      const [p, a] = this.at(P, u), d = a + s * 2.3, L = S * 0.045;
      B.stroke([p, [p[0] + Math.cos(d) * L, p[1] + Math.sin(d) * L]], pal.stem, S * 0.022);
    }
    bud(B, P, u, s, S, pal) {
      const [p, a] = this.at(P, u), d = a + s * 1.15, L = S * 0.068;
      const ca = Math.cos(d), sa = Math.sin(d), px = -sa, py = ca;
      const tip = [p[0] + ca * L, p[1] + sa * L];
      const mid = [p[0] + ca * L * 0.48, p[1] + sa * L * 0.48];
      const hw = L * 0.26;
      const cup = [p, [p[0] + ca * L * 0.32 + px * hw * 0.72, p[1] + sa * L * 0.32 + py * hw * 0.72], [p[0] + ca * L * 0.32 - px * hw * 0.72, p[1] + sa * L * 0.32 - py * hw * 0.72]];
      const petal = [
        [p[0] + ca * L * 0.22, p[1] + sa * L * 0.22],
        [mid[0] + px * hw, mid[1] + py * hw],
        tip,
        [mid[0] - px * hw, mid[1] - py * hw]
      ];
      B.fill(petal, pal.flower);
      B.fill(cup, pal.stem);
    }
    stipule(B, P, u, S, pal) {
      // small opposite stipule buds along cosmos stems
      const [p, a] = this.at(P, u), L = S * 0.04;
      for (const sd of [-1, 1]) {
        const d = a + sd * 1.15, ca = Math.cos(d), sa = Math.sin(d), px = -sa, py = ca;
        B.fill([
          p,
          [p[0] + ca * L * 0.5 + px * L * 0.26, p[1] + sa * L * 0.5 + py * L * 0.26],
          [p[0] + ca * L, p[1] + sa * L],
          [p[0] + ca * L * 0.5 - px * L * 0.26, p[1] + sa * L * 0.5 - py * L * 0.26]
        ], pal.stem);
      }
    }

    // ---------- 3 illustrated leaf variations (frond / lobed / roseLeaf) ----------
    drawLeaf(B, bx, by, a, L, bend, pal) {
      if (pal.leafType === 'frond') this.frond(B, bx, by, a, L, bend, pal);
      else if (pal.leafType === 'lobed') this.lobedLeaf(B, bx, by, a, L, bend, pal);
      else this.roseLeaf(B, bx, by, a, L, bend, pal);
    }
    frond(B, bx, by, a, L, bend, pal) {
      // exact Sumatra Flora tropical fern frond
      if (L < 2) return;
      const ca = Math.cos(a), sa = Math.sin(a), px = -sa, py = ca;
      const ax = u => {
        const b = Math.sin(Math.PI * u) * bend * 0.16 * L;
        return [bx + ca * u * L + px * b, by + sa * u * L + py * b];
      };
      const spine = [];
      for (let i = 0; i <= 10; i++) spine.push(ax(i / 10));
      B.stroke(spine, pal.stem, Math.max(0.85, L * 0.032));
      const pairs = L > 22 ? 6 : 5;
      for (let i = 1; i <= pairs; i++) {
        const u = 0.16 + (i / (pairs + 0.6)) * 0.78;
        const p = ax(u), p2 = ax(Math.min(1, u + 0.05));
        const tang = Math.atan2(p2[1] - p[1], p2[0] - p[0]);
        const pinnaL = L * (0.31 - u * 0.18);
        if (pinnaL < 2) continue;
        for (const sd of [-1, 1]) {
          const pa = tang + sd * 1.02;
          const pca = Math.cos(pa), psa = Math.sin(pa), ppx = -psa, ppy = pca;
          const pts = [];
          for (let k = 0; k < 8; k++) {
            const th = k / 8 * Math.PI * 2;
            const along = (0.5 + 0.5 * Math.cos(th)) * pinnaL;
            const across = Math.sin(th) * pinnaL * 0.2 * (1 - 0.35 * (along / pinnaL));
            pts.push([p[0] + pca * along + ppx * across, p[1] + psa * along + ppy * across]);
          }
          B.fill(pts, pal.stem);
        }
      }
      const tip = ax(0.95), pPrev = ax(0.88), ta = Math.atan2(tip[1] - pPrev[1], tip[0] - pPrev[0]);
      const tl = L * 0.16, tca = Math.cos(ta), tsa = Math.sin(ta), tpx = -tsa, tpy = tca;
      const tpts = [];
      for (let k = 0; k < 8; k++) {
        const th = k / 8 * Math.PI * 2;
        const along = (0.5 + 0.5 * Math.cos(th)) * tl;
        const across = Math.sin(th) * tl * 0.24;
        tpts.push([tip[0] + tca * along + tpx * across, tip[1] + tsa * along + tpy * across]);
      }
      B.fill(tpts, pal.stem);
    }
    lobedLeaf(B, bx, by, a, L, bend, pal) {
      // sculpted 3-lobed botanical leaf: broad central lobe + two angled side lobes with dark veins
      if (L < 1) return;
      const ca = Math.cos(a), sa = Math.sin(a), px = -sa, py = ca;
      const ax = u => {
        const b = Math.sin(Math.PI * u) * bend * 0.12 * L;
        return [bx + ca * u * L + px * b, by + sa * u * L + py * b];
      };
      const lobe = (u0, dirOff, lenFrac, widFrac) => {
        const base = ax(u0), la = a + dirOff;
        const lca = Math.cos(la), lsa = Math.sin(la), lpx = -lsa, lpy = lca;
        const lL = L * lenFrac, lW = L * widFrac;
        const pts = [];
        for (let k = 0; k < 14; k++) {
          const th = k / 14 * Math.PI * 2;
          const u = 0.5 + 0.5 * Math.cos(th);
          const across = Math.sin(th) * lW * Math.sin(Math.PI * Math.pow(Math.min(1, u * 0.94 + 0.03), 0.78));
          pts.push([base[0] + lca * u * lL + lpx * across, base[1] + lsa * u * lL + lpy * across]);
        }
        B.fill(pts, pal.stem);
        if (lL > 7) {
          B.stroke([base, [base[0] + lca * lL * 0.78, base[1] + lsa * lL * 0.78]], COLORS.bg, Math.max(0.8, L * 0.028));
        }
      };
      lobe(0.16, -0.78, 0.58, 0.21);
      lobe(0.16, 0.78, 0.58, 0.21);
      lobe(0.0, 0, 1.0, 0.24);
    }
    roseLeaf(B, bx, by, a, L, bend, pal) {
      // classic smooth veined Type Garden rose leaf
      if (L < 0.5) return;
      const ca = Math.cos(a), sa = Math.sin(a), px = -sa, py = ca;
      const ax = u => {
        const b = Math.sin(Math.PI * u) * bend * 0.15 * L;
        return [bx + ca * u * L + px * b, by + sa * u * L + py * b];
      };
      const hw = u => L * 0.18 * Math.sin(Math.PI * Math.pow(u, 0.8));
      const N = 12, s1 = [], s2 = [];
      for (let i = 0; i <= N; i++) {
        const u = i / N, c = ax(u), w = hw(u);
        s1.push([c[0] + px * w, c[1] + py * w]);
        s2.push([c[0] - px * w, c[1] - py * w]);
      }
      const tip = ax(1), base = ax(0);
      B.fill([base, ...s1.slice(1, N), tip, tip, ...s2.slice(1, N).reverse(), base], pal.stem);
      if (L > 6) {
        const v = [];
        for (let i = 0; i <= 8; i++) v.push(ax(0.08 + 0.72 * i / 8));
        B.stroke(v, COLORS.bg, Math.max(0.9, L * 0.032));
      }
    }

    // ---------- 3 illustrated flowers (frangipani / cosmos / rose) ----------
    frangipani(B, cx, cy, R, rot, e, a, tl, pal) {
      // exact Sumatra Flora 5-petal spirally-overlapped asymmetric frangipani with coral inner throat
      const tm = tl ? Math.hypot(tl[0], tl[1]) : 0, ux = tm ? tl[0] / tm : 0, uy = tm ? tl[1] / tm : 0, sq = -0.24 * tm;
      const T = (x, y, z = 0) => {
        let dx = x, dy = y;
        if (tm) {
          const k = (dx * ux + dy * uy) * sq;
          dx += k * ux + tl[0] * R * z;
          dy += k * uy + tl[1] * R * z;
        }
        return [cx + dx, cy + dy];
      };
      const st = 95;
      for (let i = 0; i < 5; i++) {
        const s = this.spr((a - i * st) / 1000, 6.2, 11.5);
        if (s <= 0.001) continue;
        const pa = rot + i * (Math.PI * 2 / 5) + (1 - Math.min(1, s)) * 0.35;
        const ca = Math.cos(pa), sa = Math.sin(pa), px = -sa, py = ca;
        const pLen = R * 1.02 * s, pWid = R * 0.39 * s;
        const pts = [];
        for (let k = 0; k < 20; k++) {
          const th = k / 20 * Math.PI * 2;
          const u = 0.5 + 0.5 * Math.cos(th);
          const swirl = Math.sin(u * Math.PI) * R * 0.14 * s;
          const across = Math.sin(th) * pWid * (0.38 + 0.62 * Math.sin(u * Math.PI * 0.92)) + swirl;
          pts.push(T(ca * u * pLen + px * across, sa * u * pLen + py * across, 0.05 + i * 0.02));
        }
        B.fill(pts, pal.flower);

        // coral inner throat petal
        if (R >= 9) {
          const tLen = pLen * 0.44, tWid = pWid * 0.54;
          const tpts = [];
          for (let k = 0; k < 14; k++) {
            const th = k / 14 * Math.PI * 2;
            const u = 0.5 + 0.5 * Math.cos(th);
            const across = Math.sin(th) * tWid * (0.4 + 0.6 * Math.sin(u * Math.PI * 0.9));
            tpts.push(T(ca * u * tLen + px * across, sa * u * tLen + py * across, 0.12));
          }
          B.fill(tpts, pal.line);
        }

        // fine center crease
        if (R >= 12 && s > 0.45) {
          const crease = [];
          for (let k = 0; k <= 6; k++) {
            const u = 0.14 + (k / 6) * 0.6;
            const swirl = Math.sin(u * Math.PI) * R * 0.08 * s;
            crease.push(T(ca * u * pLen + px * swirl, sa * u * pLen + py * swirl, 0.16));
          }
          B.stroke(crease, COLORS.bg, Math.max(0.65, R * 0.025));
        }
      }
      const cs = this.eo((a - 340) / 420);
      if (cs > 0 && R > 4) {
        const cPts = [];
        for (let k = 0; k < 14; k++) {
          const th = k / 14 * Math.PI * 2;
          cPts.push(T(Math.cos(th) * R * 0.12 * cs, Math.sin(th) * R * 0.12 * cs, 0.2));
        }
        B.fill(cPts, COLORS.bg);
      }
    }
    cosmos(B, cx, cy, R, rot, e, a, tl, pal) {
      const tm = tl ? Math.hypot(tl[0], tl[1]) : 0, ux = tm ? tl[0] / tm : 0, uy = tm ? tl[1] / tm : 0, sq = -0.24 * tm;
      const T = (x, y, z = 0) => {
        let dx = x, dy = y;
        if (tm) {
          const k = (dx * ux + dy * uy) * sq;
          dx += k * ux + tl[0] * R * z;
          dy += k * uy + tl[1] * R * z;
        }
        return [cx + dx, cy + dy];
      };
      const lw = Math.max(0.8, R * 0.036);
      for (let i = 0; i < 8; i++) {
        const s = this.spr((a - i * 70) / 1000, 6.2, 11.5);
        if (s <= 0.001) continue;
        const pa = rot + i * (Math.PI * 2 / 8);
        const ca = Math.cos(pa), sa = Math.sin(pa), px = -sa, py = ca;
        const L = R * 1.04 * s, W = R * 0.27 * s;
        const pts = [
          T(ca * R * 0.14, sa * R * 0.14, 0.04),
          T(ca * L * 0.45 + px * W * 0.92, sa * L * 0.45 + py * W * 0.92, 0.06),
          T(ca * L * 0.9 + px * W * 0.88, sa * L * 0.9 + py * W * 0.88, 0.08),
          T(ca * L * 1.02 + px * W * 0.36, sa * L * 1.02 + py * W * 0.36, 0.08),
          T(ca * L * 0.91, sa * L * 0.91, 0.08),
          T(ca * L * 1.02 - px * W * 0.36, sa * L * 1.02 - py * W * 0.36, 0.08),
          T(ca * L * 0.9 - px * W * 0.88, sa * L * 0.9 - py * W * 0.88, 0.08),
          T(ca * L * 0.45 - px * W * 0.92, sa * L * 0.45 - py * W * 0.92, 0.06)
        ];
        B.fill(pts, i % 2 === 0 ? pal.flower : pal.petalBack);
        if (R >= 12 && s > 0.35) {
          const cf = Math.min(1, (s - 0.35) / 0.5);
          for (const ho of [-0.34, 0, 0.34]) {
            const cLine = [
              T(ca * L * 0.26 + px * W * ho * 0.45, sa * L * 0.26 + py * W * ho * 0.45, 0.1),
              T(ca * L * 0.72 + px * W * ho, sa * L * 0.72 + py * W * ho, 0.1)
            ];
            this.strokeRange(B, cLine, 0, cf, pal.line, lw * 0.65);
          }
        }
      }
      const cf = this.eo((a - 300) / 480);
      if (cf > 0 && R > 4) {
        const coreR = R * 0.28 * cf;
        const dPts = [];
        for (let k = 0; k < 18; k++) {
          const th = k / 18 * Math.PI * 2;
          dPts.push(T(Math.cos(th) * coreR, Math.sin(th) * coreR, 0.18));
        }
        B.fill(dPts, pal.core);
        const ring = [...dPts, dPts[0]];
        this.strokeRange(B, ring, 0, cf, pal.line, lw * 0.85);
        const dots = R > 18 ? 14 : 8;
        for (let k = 0; k < dots; k++) {
          const ang = k * 2.39996 + e.ph1;
          const rr = coreR * 0.76 * Math.sqrt((k + 0.5) / dots);
          const p = T(Math.cos(ang) * rr, Math.sin(ang) * rr, 0.22);
          B.fill(this.circlePts(p[0], p[1], Math.max(1.0, R * 0.036), 6), pal.line);
        }
      }
    }
    rose(B, cx, cy, R, rot, e, a, tl, pal) {
      const cr = Math.cos(rot), sr = Math.sin(rot);
      const tm = tl ? Math.hypot(tl[0], tl[1]) : 0, ux = tm ? tl[0] / tm : 0, uy = tm ? tl[1] / tm : 0, sq = -0.28 * tm;
      const T = (x, y, z = 0) => {
        let dx = x * cr - y * sr, dy = x * sr + y * cr;
        if (tm) {
          const k = (dx * ux + dy * uy) * sq;
          dx += k * ux + tl[0] * R * z;
          dy += k * uy + tl[1] * R * z;
        }
        return [cx + dx, cy + dy];
      };
      const P = [
        [0, -0.36, 0.56, 0.54, 0, 0, 0],
        [-0.5, -0.06, 0.6, 0.6, -0.35, 0, 0],
        [0.52, -0.06, 0.6, 0.6, 0.35, 0, 0],
        [-0.42, 0.3, 0.62, 0.48, 0.2, 0.12, 1],
        [0.47, 0.3, 0.62, 0.48, -0.2, 0.12, 1],
        [0.05, 0.42, 0.56, 0.38, 0, 0.14, 0]
      ];
      const ax0 = 0, ay0 = 0.5, lw = Math.max(0.8, R * 0.045), st = 95;
      P.forEach((q, i) => {
        const s = this.spr((a - i * st) / 1000, 6.2, 11.5);
        if (s <= 0.001) return;
        const open = (1 - Math.min(1, s)) * (q[0] < 0 ? 0.5 : -0.5), ang = q[4] + open;
        const ca = Math.cos(ang), sa = Math.sin(ang);
        const pt = th => {
          const rr = 1 + 0.08 * Math.sin(3 * th + e.ph1 + i) + 0.04 * Math.sin(5 * th + e.ph2);
          const lx = Math.cos(th) * q[2] * rr, ly = Math.sin(th) * q[3] * rr;
          const px = q[0] + lx * ca - ly * sa, py = q[1] + lx * sa + ly * ca;
          return T((ax0 + (px - ax0) * s) * R, (ay0 + (py - ay0) * s) * R, q[5]);
        };
        const pts = [];
        for (let k = 0; k < 26; k++) pts.push(pt(k / 26 * Math.PI * 2));
        B.fill(pts, pal.flower);
        if (q[6] && R >= 12 && s > 0.4) {
          const arc = [];
          for (let k = 0; k <= 14; k++) arc.push(pt(Math.PI * (1.18 + 0.64 * k / 14)));
          this.strokeRange(B, arc, 0, Math.min(1, (s - 0.4) / 0.5), pal.line, lw * 0.8);
        }
      });
      const fr = this.eo((a - P.length * st - 100) / 560);
      if (fr > 0 && R > 3) {
        const sp = [], scl = [];
        const turns = R < 20 ? Math.min(e.turns, 1.3) : R < 32 ? e.turns * 0.8 : e.turns;
        for (let i = 0; i <= 70; i++) {
          const u = i / 70, th = e.ph1 + u * turns * Math.PI * 2, rr = R * (0.08 + 0.57 * u);
          sp.push(T(Math.cos(th) * rr * 1.05, Math.sin(th) * rr * 0.72 - 0.12 * R, 0.34 - 0.24 * u));
        }
        this.strokeRange(B, sp, 0, fr, pal.line, lw);
        if (R >= 14) {
          for (let i = 0; i <= 36; i++) {
            const u = i / 36;
            scl.push(T((-0.72 + 1.5 * u) * R, 0.36 * R + 0.16 * R * Math.abs(Math.sin(u * Math.PI * 3)), 0.18));
          }
          this.strokeRange(B, scl, 0, fr, pal.line, lw);
        }
      }
    }
    bloom(B, cx, cy, R, rot, e, a, tl) {
      const pal = this.active();
      if (pal.species === 'cosmos') this.cosmos(B, cx, cy, R, rot, e, a, tl, pal);
      else if (pal.species === 'rose') this.rose(B, cx, cy, R, rot, e, a, tl, pal);
      else this.frangipani(B, cx, cy, R, rot, e, a, tl, pal);
    }
    drawVisitor(B, f) {
      const pal = this.visitorPal(f.visitor);
      if (f.visitor === 'dragonfly') this.drawDragonfly(B, f.x, f.y, f.sz, f.ang, f.open, pal, f.dir);
      else if (f.visitor === 'bee') this.drawBee(B, f.x, f.y, f.sz, f.ang, f.open, pal, f.dir);
      else this.drawButterfly(B, f.x, f.y, f.sz, f.ang, f.open, pal);
    }
    drawButterfly(B, x, y, s, ang, o, pal) {
      const ca = Math.cos(ang), sa = Math.sin(ang);
      const T = (px, py) => [x + (px * ca - py * sa) * s, y + (px * sa + py * ca) * s];
      const wing = (cx, cy, rx, ry, a, side, tail) => {
        const pts = [], c = Math.cos(a), sn = Math.sin(a);
        for (let k = 0; k < 22; k++) {
          const th = k / 22 * Math.PI * 2;
          let r = 1 + 0.08 * Math.sin(th * 3);
          if (tail) {
            const d = Math.abs(Math.sin((th - Math.PI * 0.62) * 0.5));
            if (d < 0.22) r += (1 - d / 0.22) * 0.55;
          }
          const lx = Math.cos(th) * rx * r, ly = Math.sin(th) * ry * r;
          pts.push(T(side * (cx + lx * c - ly * sn) * (0.12 + 0.88 * o), cy + lx * sn + ly * c));
        }
        return pts;
      };
      for (const sd of [-1, 1]) {
        B.fill(wing(0.46, 0.3, 0.37, 0.32, 0.52, sd, true), COLORS.text);
        B.fill(wing(0.56, -0.32, 0.58, 0.38, -0.55, sd, false), COLORS.text);
        if (o > 0.35) {
          B.fill(wing(0.66, -0.4, 0.14, 0.12, 0, sd, false), pal.flower);
          B.fill(wing(0.66, -0.4, 0.065, 0.055, 0, sd, false), pal.line);
        }
      }
      const body = [];
      for (let k = 0; k < 18; k++) {
        const th = k / 18 * Math.PI * 2;
        body.push(T(Math.cos(th) * 0.08, Math.sin(th) * 0.48));
      }
      B.fill(body, pal.stem);
      const lw = Math.max(0.8, s * 0.05);
      B.stroke([T(0, -0.42), T(-0.14, -0.74), T(-0.25, -0.88)], pal.stem, lw);
      B.stroke([T(0, -0.42), T(0.14, -0.74), T(0.25, -0.88)], pal.stem, lw);
    }
    drawDragonfly(B, x, y, s, ang, o, pal, dir = -1) {
      const ca = Math.cos(ang), sa = Math.sin(ang), flip = dir > 0 ? -1 : 1;
      const T = (px, py) => {
        const qx = px * flip;
        return [x + (qx * ca - py * sa) * s, y + (qx * sa + py * ca) * s];
      };
      const spread = 0.32 + 0.68 * o;
      const wingPoly = (ox, oy, len, wid, baseAng) => {
        const a = baseAng * spread, c = Math.cos(a), sn = Math.sin(a), pts = [];
        for (let k = 0; k < 18; k++) {
          const th = k / 18 * Math.PI * 2;
          const u = 0.5 + 0.5 * Math.cos(th);
          const v = Math.sin(th) * wid * Math.pow(Math.sin(Math.PI * Math.min(1, u * 0.94 + 0.03)), 0.72);
          const lx = u * len, ly = v;
          pts.push(T(ox + lx * c - ly * sn, oy + lx * sn + ly * c));
        }
        return pts;
      };
      const lw = Math.max(0.7, s * 0.042);
      // 4 narrow gossamer wings angling up and back
      const wings = [
        [-0.22, -0.06, 1.18, 0.14, -0.78],
        [-0.22, -0.06, 1.08, 0.13, -1.16],
        [-0.08, -0.05, 1.0, 0.125, -0.52],
        [-0.08, -0.05, 0.9, 0.115, -0.92]
      ];
      for (const w of wings) {
        B.fill(wingPoly(w[0], w[1], w[2], w[3], w[4]), 'rgba(223, 244, 255, 0.78)');
        const a = w[4] * spread;
        B.stroke([T(w[0], w[1]), T(w[0] + Math.cos(a) * w[2] * 0.92, w[1] + Math.sin(a) * w[2] * 0.92)], pal.flower, lw * 0.75);
      }
      // slender tapered abdomen extending right (+x)
      const abd = [
        T(-0.1, -0.05), T(0.32, -0.02), T(0.78, 0.06), T(1.25, 0.18),
        T(1.22, 0.23), T(0.74, 0.14), T(0.28, 0.08), T(-0.1, 0.09)
      ];
      B.fill(abd, pal.stem);
      // dorsal segment ticks
      for (const u of [0.18, 0.42, 0.66, 0.9]) {
        const px = -0.1 + u * 1.32, py = 0.01 + u * u * 0.17;
        B.stroke([T(px, py - 0.03), T(px + 0.04, py + 0.05)], pal.flower, lw * 0.9);
      }
      // rounded thorax
      const thorax = [];
      for (let k = 0; k < 14; k++) {
        const th = k / 14 * Math.PI * 2;
        thorax.push(T(-0.22 + Math.cos(th) * 0.19, Math.sin(th) * 0.13));
      }
      B.fill(thorax, pal.stem);
      // head with two compound eyes facing left (-x)
      const head = [];
      for (let k = 0; k < 12; k++) {
        const th = k / 12 * Math.PI * 2;
        head.push(T(-0.48 + Math.cos(th) * 0.11, -0.02 + Math.sin(th) * 0.11));
      }
      B.fill(head, pal.stem);
      for (const ey of [-0.075, 0.035]) {
        const eye = [];
        for (let k = 0; k < 8; k++) {
          const th = k / 8 * Math.PI * 2;
          eye.push(T(-0.51 + Math.cos(th) * 0.045, ey + Math.sin(th) * 0.042));
        }
        B.fill(eye, '#dff4ff');
      }
    }
    drawBee(B, x, y, s, ang, o, pal, dir = -1) {
      const ca = Math.cos(ang), sa = Math.sin(ang), flip = dir > 0 ? -1 : 1;
      const T = (px, py) => {
        const qx = px * flip;
        return [x + (qx * ca - py * sa) * s, y + (qx * sa + py * ca) * s];
      };
      const lw = Math.max(0.75, s * 0.045);
      // pair of small translucent fluttering oval wings above thorax
      const lift = 0.28 + 0.72 * o;
      for (const [wx, wy, rx, ry, wa] of [[-0.08, -0.34, 0.34, 0.18, -0.45], [0.06, -0.32, 0.28, 0.15, -0.82]]) {
        const pts = [], c = Math.cos(wa * lift), sn = Math.sin(wa * lift);
        for (let k = 0; k < 14; k++) {
          const th = k / 14 * Math.PI * 2;
          const lx = Math.cos(th) * rx, ly = Math.sin(th) * ry * (0.35 + 0.65 * o);
          pts.push(T(wx + lx * c - ly * sn, wy + 0.16 * (1 - lift) + lx * sn + ly * c));
        }
        B.fill(pts, 'rgba(244, 244, 246, 0.82)');
        B.stroke([...pts, pts[0]], pal.line, lw * 0.65);
      }
      // tiny tapered stinger tip facing right (+x)
      B.fill([T(0.48, 0.0), T(0.62, 0.05), T(0.48, 0.1)], '#12141a');
      // plump oval furry body in warm pale gold
      const body = [];
      for (let k = 0; k < 20; k++) {
        const th = k / 20 * Math.PI * 2;
        body.push(T(Math.cos(th) * 0.56, Math.sin(th) * 0.36));
      }
      B.fill(body, '#f5cf76');
      // 2 curved dark charcoal stripe bands across abdomen/thorax
      for (const sx of [-0.08, 0.22]) {
        const hh = Math.sqrt(Math.max(0.05, 1 - (sx / 0.56) * (sx / 0.56))) * 0.35;
        B.stroke([
          T(sx + 0.03, -hh),
          T(sx - 0.04, 0),
          T(sx + 0.03, hh)
        ], '#12141a', Math.max(1.4, s * 0.135));
      }
      // subtle pollen dot tucked under thorax
      const pol = [];
      for (let k = 0; k < 8; k++) {
        const th = k / 8 * Math.PI * 2;
        pol.push(T(-0.18 + Math.cos(th) * 0.08, 0.32 + Math.sin(th) * 0.075));
      }
      B.fill(pol, '#ffd166');
      // dark rounded head facing left (-x)
      const head = [];
      for (let k = 0; k < 14; k++) {
        const th = k / 14 * Math.PI * 2;
        head.push(T(-0.48 + Math.cos(th) * 0.2, -0.02 + Math.sin(th) * 0.2));
      }
      B.fill(head, '#12141a');
      // two short curved antennae in soft coral
      B.stroke([T(-0.56, -0.17), T(-0.7, -0.34), T(-0.78, -0.38)], pal.line, lw * 0.85);
      B.stroke([T(-0.52, -0.2), T(-0.62, -0.4), T(-0.7, -0.46)], pal.line, lw * 0.85);
    }

    backendFill(p, col) {
      this.g.beginPath();
      this.path(this.g, p, true);
      this.g.fillStyle = col;
      this.g.fill();
    }
    backendStroke(p, col, w) {
      this.g.beginPath();
      this.path(this.g, p, false);
      this.g.strokeStyle = col;
      this.g.lineWidth = w;
      this.g.lineCap = 'round';
      this.g.lineJoin = 'round';
      this.g.stroke();
    }
    backend() {
      return {
        fill: (p, col) => this.backendFill(p, col),
        stroke: (p, col, w) => this.backendStroke(p, col, w),
        rect: (x, y, w, h, col) => { this.g.fillStyle = col; this.g.fillRect(x, y, w, h); },
        text: (ch, x, y, S, col) => {
          this.g.font = `700 ${S}px ${this.F}`;
          this.g.textAlign = 'center';
          this.g.textBaseline = 'alphabetic';
          this.g.fillStyle = col;
          this.g.fillText(ch, x, y);
        }
      };
    }

    // ---------- animation loop ----------
    startLoop() {
      const tick = () => {
        this.raf = requestAnimationFrame(tick);
        if (this.paused || !this.visible || document.hidden) return;
        const now = performance.now();
        const dt = Math.min(64, now - (this.lt || now));
        this.lt = now;
        this.step(now, dt);
        this.paint(now);
      };
      tick();
    }

    step(now, dt) {
      // smooth exponential caret interpolation matching original Type Garden
      const ck = 1 - Math.exp(-dt / 80);
      this.cx += (this.ctx_ - this.cx) * ck;
      this.cy += (this.cty - this.cy) * ck;

      const word = this.active().word;
      if (!this.reduced) {
        if (this.phase === 'typing') {
          if (now - this.lastTypeAt >= this.typeInterval) {
            this.lastTypeAt = now;
            if (this.charIndex < word.length) {
              const ch = word[this.charIndex];
              const prev = this.letters[this.letters.length - 1] || null;
              const l = { ch, id: this.uid++, birth: now, tb: now, ws: this.wordSeed, wi: this.charIndex, prev };
              this.gen(l);
              this.letters.push(l);
              this.charIndex++;
              this.lastKey = now;
              this.placeLetters(false);
              if (this.charIndex === word.length) {
                l.cut = now;
                this.genEnd(l, 0);
                this.phase = 'blooming';
                this.phaseStart = now;
              }
            }
          }
        } else if (this.phase === 'blooming') {
          const el = now - this.phaseStart;
          if (!this.flySpawned && el > 1050 && this.perch.length > 0) {
            this.flySpawned = true;
            this.spawnFly();
          }
          if (el >= this.bloomHold) {
            this.phase = 'perched';
            this.phaseStart = now;
          }
        } else if (this.phase === 'perched') {
          if (now - this.phaseStart >= this.perchHold) {
            this.triggerSweep(now);
          }
        } else if (this.phase === 'sweeping') {
          const sweeper = this.visitors.find(v => v.st === 'sweep');
          const anyAlive = this.letters.some(l => !l.dead);
          const allGone = this.letters.every(l => l.dead && now - l.dead > 680);
          if ((!anyAlive && !sweeper && allGone) || now - this.phaseStart > 16000) {
            const nextIdx = this.pendingWordIdx != null ? this.pendingWordIdx : (this.wordIdx + 1) % WORDS.length;
            this.startWord(nextIdx, now);
          }
        }

        // Staggered ambient coexistence: invite absent visitors even before their word blooms
        if (now >= this.nextAmbientAt && this.visitors.length < 3) {
          this.spawnAmbient(now);
          this.nextAmbientAt = now + 2600 + Math.random() * 2400;
        }
      }

      // Step all active visitors (hero sweeper/percher + coexisting roamers)
      const byId = {};
      for (const p of this.perch) byId[p.id] = p;

      this.visitors = this.visitors.filter(v => {
        const seed = v.seed || 0;
        const t = (now - v.t0) / 1000;
        if (v.x >= -10 && v.x <= this.W + 10) v.entered = true;

        if (v.st === 'sweep') {
          const rightEdge = this.letters.length ? this.letters[this.letters.length - 1].tx + this.S * 0.5 : this.wordStartX + 240;
          const leftEdge = this.letters.length ? this.letters[0].tx - this.S * 0.5 : this.wordStartX;
          let spd;
          if (v.x > rightEdge + 40) {
            spd = 0.155 * this.eo(t / 0.55);
          } else if (v.x >= leftEdge - 36) {
            const baseSweep = v.visitor === 'dragonfly' ? 0.12 : v.visitor === 'bee' ? 0.108 : 0.098;
            spd = 0.032 + (baseSweep - 0.032) * this.eo(t / 0.6);
          } else {
            spd = 0.145;
          }
          v.x -= spd * dt;
          v.dir = -1;
          const ramp = this.eo(t / 0.7);
          let targetY, targetAng;
          if (v.visitor === 'dragonfly') {
            targetY = v.sweepBaseY + Math.sin(t * 2.2 + seed) * 5 - ramp * 5;
            targetAng = -0.06;
            v.open = 0.45 + 0.55 * Math.abs(Math.cos(t * 17 + seed));
          } else if (v.visitor === 'bee') {
            targetY = v.sweepBaseY + Math.sin(t * 4.2 + seed) * 8 + Math.sin(t * 9 + seed) * 1.2 - ramp * 5;
            targetAng = -0.10;
            v.open = 0.35 + 0.65 * Math.abs(Math.cos(t * 24 + seed));
          } else {
            targetY = v.sweepBaseY + Math.sin(t * 2.6 + seed) * 11 - ramp * 8 + Math.sin(t * 7.5 + seed) * 0.35;
            targetAng = -0.20;
            v.open = 0.28 + 0.72 * Math.abs(Math.cos(t * 7.5 + seed));
          }
          v.y = Math.max(28, Math.min(this.H - 36, targetY));
          v.ang += (targetAng - v.ang) * 0.07;
          for (const l of this.letters) {
            if (!l.dead && v.x <= l.tx + this.S * 0.12) {
              l.dead = now;
              l.gust = now;
              this.spawnPetals(l, now);
            }
          }
          return v.x > -76;
        }

        if (v.st === 'fly' || v.st === 'sit') {
          const target = byId[v.pid];
          if (!target) {
            v.role = 'ambient';
            v.st = 'roam';
            v.pid = null;
            this.planRoam(v, now);
          } else {
            let tx = target.x + target.R * 0.05;
            let ty = target.y - target.R * 0.55;
            if (v.visitor === 'dragonfly') {
              ty = target.y - target.R * 0.58;
            } else if (v.visitor === 'bee') {
              tx = target.x + Math.cos(now * 0.0024 + seed) * 4;
              ty = target.y - target.R * 0.65 + Math.sin(now * 0.0042 + seed) * 4;
            }
            if (v.st === 'sit') {
              v.x += (tx - v.x) * 0.14;
              v.y += (ty - v.y) * 0.14;
              v.ph += dt * 0.0024;
              if (v.visitor === 'dragonfly') {
                v.ang *= 0.88;
                const flick = Math.sin(now * 0.001 + seed) > 0.88;
                v.open = flick ? 0.55 + 0.45 * Math.abs(Math.cos(now * 0.02 + seed)) : 0.78 + 0.08 * Math.sin(v.ph);
              } else if (v.visitor === 'bee') {
                v.ang += (Math.sin(now * 0.003 + seed) * 0.06 - v.ang) * 0.1;
                v.open = 0.35 + 0.65 * Math.abs(Math.cos(now * 0.024 + seed));
              } else {
                v.ang *= 0.88;
                const flutter = Math.sin(now * 0.0007 + seed) > 0.84;
                v.open = flutter ? 0.25 + 0.75 * Math.abs(Math.cos(now * 0.0075 + seed)) : 0.32 + 0.16 * Math.sin(v.ph);
              }
            } else {
              const dx = tx - v.x, dy = ty - v.y, d = Math.hypot(dx, dy) || 1;
              const sp = Math.min(0.14, 0.032 + d * 0.00055);
              const flut = Math.sin(t * 3.8 + seed) * 0.035;
              const wob = Math.cos(t * 2.5 + seed) * 0.028;
              v.vx += ((dx / d * sp + wob) - v.vx) * 0.045 * dt / 16;
              v.vy += ((dy / d * sp + flut) - v.vy) * 0.045 * dt / 16;
              v.x += v.vx * dt;
              const bob = v.visitor === 'bee' ? Math.sin(t * 8.5 + seed) * 0.4 : Math.sin(t * 6.5 + seed) * 0.22;
              v.y += v.vy * dt + bob;
              if (Math.abs(v.vx) > 0.01) v.dir = v.vx > 0 ? 1 : -1;
              if (v.visitor === 'butterfly') {
                v.ang += (Math.max(-0.4, Math.min(0.4, v.vx * 2.2)) - v.ang) * 0.08;
                v.open = 0.28 + 0.72 * Math.abs(Math.cos(t * 7.5 + seed));
              } else {
                const rawAng = v.dir < 0
                  ? -Math.atan2(v.vy, Math.max(0.02, -v.vx)) * 0.65
                  : Math.atan2(v.vy, Math.max(0.02, v.vx)) * 0.65;
                v.ang += (Math.max(-0.34, Math.min(0.34, rawAng)) - v.ang) * 0.1;
                v.open = v.visitor === 'dragonfly'
                  ? 0.45 + 0.55 * Math.abs(Math.cos(t * 17 + seed))
                  : 0.35 + 0.65 * Math.abs(Math.cos(t * 24 + seed));
              }
              if (d < 6) { v.st = 'sit'; v.ph = 0; }
            }
            v.y = Math.max(28, Math.min(this.H - 36, v.y));
          }
          return true;
        }

        // Ambient coexisting paths: distinct slow trajectory per species
        if (v.st === 'roam') {
          const wp = v.wps && v.wps[v.wpIdx];
          if (!wp) {
            v.st = 'leave';
          } else if (v.dwellUntil > 0) {
            // Hovering/foraging dwell at waypoint
            if (v.visitor === 'dragonfly') {
              v.vx *= 0.88; v.vy *= 0.88;
              v.x += v.vx * dt;
              v.y += v.vy * dt + Math.sin(now * 0.003 + seed) * 0.08;
              v.ang *= 0.9;
              v.open = 0.76 + 0.14 * Math.sin(now * 0.014 + seed);
            } else if (v.visitor === 'bee') {
              const ox = wp.x + Math.cos(now * 0.0022 + seed) * 14;
              const oy = wp.y + Math.sin(now * 0.0034 + seed) * 8;
              const dx = ox - v.x, dy = oy - v.y;
              v.vx += (dx * 0.003 - v.vx) * 0.08;
              v.vy += (dy * 0.003 - v.vy) * 0.08;
              v.x += v.vx * dt;
              v.y += v.vy * dt;
              if (Math.abs(v.vx) > 0.008) v.dir = v.vx > 0 ? 1 : -1;
              v.ang += (Math.sin(now * 0.003 + seed) * 0.08 - v.ang) * 0.1;
              v.open = 0.35 + 0.65 * Math.abs(Math.cos(now * 0.025 + seed));
            } else {
              v.vx *= 0.92; v.vy *= 0.92;
              v.x += v.vx * dt;
              v.y += v.vy * dt + Math.sin(now * 0.0025 + seed) * 0.12;
              v.ang *= 0.92;
              v.open = 0.35 + 0.65 * Math.abs(Math.cos(now * 0.0065 + seed));
            }
            if (now >= v.dwellUntil) {
              v.dwellUntil = 0;
              v.wpIdx++;
              if (v.wpIdx >= v.wps.length) v.st = 'leave';
            }
          } else {
            const dx = wp.x - v.x, dy = wp.y - v.y, d = Math.hypot(dx, dy) || 1;
            const nx = dx / d, ny = dy / d;
            let sp, swirlX = 0, swirlY = 0;
            if (v.visitor === 'dragonfly') {
              sp = Math.min(0.095, 0.036 + d * 0.00032);
              swirlY = Math.sin(t * 1.4 + seed) * 0.012;
              v.open = 0.45 + 0.55 * Math.abs(Math.cos(t * 16 + seed));
            } else if (v.visitor === 'bee') {
              sp = Math.min(0.068, 0.028 + d * 0.00028);
              const sw = Math.sin(t * 2.1 + seed) * 0.024;
              swirlX = -ny * sw;
              swirlY = nx * sw + Math.sin(t * 4.5 + seed) * 0.01;
              v.open = 0.35 + 0.65 * Math.abs(Math.cos(t * 23 + seed));
            } else {
              sp = Math.min(0.062, 0.026 + d * 0.00022);
              swirlY = Math.sin(t * 1.35 + seed) * 0.026;
              v.open = 0.28 + 0.72 * Math.abs(Math.cos(t * 4.4 + seed));
            }
            v.vx += ((nx * sp + swirlX) - v.vx) * 0.04 * dt / 16;
            v.vy += ((ny * sp + swirlY) - v.vy) * 0.04 * dt / 16;
            v.x += v.vx * dt;
            v.y += v.vy * dt;
            if (Math.abs(v.vx) > 0.008) v.dir = v.vx > 0 ? 1 : -1;
            if (v.visitor === 'butterfly') {
              v.ang += (Math.max(-0.36, Math.min(0.36, v.vx * 2.4)) - v.ang) * 0.07;
            } else {
              const rawAng = v.dir < 0
                ? -Math.atan2(v.vy, Math.max(0.02, -v.vx)) * 0.65
                : Math.atan2(v.vy, Math.max(0.02, v.vx)) * 0.65;
              v.ang += (Math.max(-0.32, Math.min(0.32, rawAng)) - v.ang) * 0.09;
            }
            if (d < 18) v.dwellUntil = now + (wp.hoverMs || 1200);
          }
          v.y = Math.max(28, Math.min(this.H - 36, v.y));
          return true;
        }

        // Smooth exit glide off-screen after roaming
        const ex = v.exitX != null ? v.exitX : -76;
        const dx = ex - v.x;
        const dirOut = dx >= 0 ? 1 : -1;
        const spOut = v.visitor === 'dragonfly' ? 0.088 : v.visitor === 'bee' ? 0.068 : 0.062;
        const driftY = Math.sin(t * 1.8 + seed) * 0.018;
        v.vx += (dirOut * spOut - v.vx) * 0.04 * dt / 16;
        v.vy += (driftY - v.vy) * 0.04 * dt / 16;
        v.x += v.vx * dt;
        v.y = Math.max(28, Math.min(this.H - 36, v.y + v.vy * dt));
        v.dir = dirOut;
        if (v.visitor === 'butterfly') {
          v.ang += (Math.max(-0.36, Math.min(0.36, v.vx * 2.4)) - v.ang) * 0.07;
          v.open = 0.28 + 0.72 * Math.abs(Math.cos(t * 5.2 + seed));
        } else if (v.visitor === 'dragonfly') {
          v.ang *= 0.9;
          v.open = 0.45 + 0.55 * Math.abs(Math.cos(t * 16 + seed));
        } else {
          v.ang *= 0.9;
          v.open = 0.35 + 0.65 * Math.abs(Math.cos(t * 23 + seed));
        }
        return !v.entered || (v.x > -82 && v.x < this.W + 82);
      });

      this.letters = this.letters.filter(l => !(l.dead && now - l.dead > 700));
    }

    wpt(l, x, y, now) {
      const S = this.S;
      const hh = Math.max(0, (l.y - y) / S);
      // exact original Type Garden birth-settle wiggle
      if (l.birth != null) {
        const t = (now - l.birth) / 1000;
        if (t > 0 && t < 2.5) {
          const dmp = Math.exp(-t * 3.2), dir = (l.id % 2 ? 1 : -1);
          x += S * 0.07 * hh * dmp * Math.sin(t * 11) * dir;
          y += S * 0.035 * hh * dmp * Math.sin(t * 11 + 1.2);
        }
      }
      // calm breathe waving movement (roots anchored to letters, ~4.8s cycle)
      if (!this.reduced) {
        const ph = now * 0.0013;
        x += Math.sin(ph + l.x * 0.004 + hh * 1.1) * S * 0.03 * hh;
        y += Math.cos(ph + x * 0.003) * S * 0.008 * hh;
      }
      // gentle wake-gust ripple as butterfly sweeps past
      if (l.gust != null) {
        const gt = (now - l.gust) / 1000;
        if (gt >= 0 && gt < 1.4) {
          x -= S * 0.12 * hh * Math.exp(-gt * 2.4) * Math.sin(gt * 3.2);
        }
      }
      // original Type Garden quadratic-linear pointer lean
      if (l.lean) {
        const hc = Math.min(2.5, hh), f = hc * hc * 0.5 + hc * 0.5;
        x += l.lean[0] * S * 0.09 * f;
        y += l.lean[1] * S * 0.045 * f;
      }
      return [x, y];
    }

    faceTurn(e, x, y) {
      let wx = 0, wy = 0;
      if (this.mx != null) {
        const dx = this.mx - x, dy = this.my - y, d = Math.hypot(dx, dy), reach = 300;
        if (d < reach && d > 0.001) {
          const w = 1 - d / reach, s = w * w * (3 - 2 * w) * Math.min(1, d / 40);
          wx = dx / d * s;
          wy = dy / d * s;
        }
      }
      const c = this.fa[e.id] || [0, 0];
      c[0] += (wx - c[0]) * 0.09;
      c[1] += (wy - c[1]) * 0.09;
      this.fa[e.id] = c;
      return c;
    }

    paint(now) {
      const g = this.g, d = this.dpr, S = this.S;
      const pal = this.active();
      g.setTransform(d, 0, 0, d, 0, 0);
      g.clearRect(0, 0, this.W, this.H);

      // inline left-anchored static prefix: "forever a"
      g.font = `600 ${this.prefixSize}px ${this.F}`;
      g.textAlign = 'left';
      g.textBaseline = 'alphabetic';
      g.fillStyle = COLORS.prefix;
      g.fillText(this.PREFIX, this.prefixX, this.prefixY);

      const B = this.backend();
      this.perch = [];

      // gentle pointer lean per letter
      for (const l of this.letters) {
        let tx = 0, ty = 0;
        if (!l.dead && this.mx != null) {
          const dx = this.mx - l.x, dy = this.my - (l.y - S * 0.6), d0 = Math.hypot(dx, dy), reach = Math.max(240, S * 3.0);
          if (d0 < reach && d0 > 1) {
            const w = 1 - d0 / reach, s = w * w * (3 - 2 * w);
            tx = dx / d0 * s;
            ty = dy / d0 * s;
          }
        }
        const c = l.lean || (l.lean = [0, 0]);
        c[0] += (tx - c[0]) * 0.07;
        c[1] += (ty - c[1]) * 0.07;
      }

      // exact original Type Garden frame-boil shaking
      const f = this.boil ? Math.floor(now / 120) : 0;
      const amp = this.boil ? Math.max(0.8, S * 0.01) : 0;
      const kd = l => l.dead ? 1 - this.eo((now - l.dead) / 640) : 1;
      const act = this.letters.filter(l => !l.dead);

      const drawLayer = layer => {
        for (const l of this.letters) {
          if (!l.els) continue;
          const age = now - l.birth, kk = kd(l);
          const each = e => {
            if (e.t === 'stem') {
              const fr = this.eo((age - e.d0) / e.dur) * kk;
              if (fr <= 0) return;
              const j = this.jit(e.id, f, amp);
              const P = e.pts.map(p => this.wpt(l, l.x + p[0] * S + j[0], l.y + p[1] * S + j[1], now));
              const lw = S * 0.022 * (e.w || 1);
              for (const sg of e.segs) {
                if (sg.layer !== layer) continue;
                const b = Math.min(sg.u1, fr);
                if (b <= sg.u0) continue;
                this.strokeRange(B, P, sg.u0, b, pal.stem, lw);
              }
              for (const th of e.thorns) if (fr > th.u && this.layerAt(e.segs, th.u) === layer) this.stemAccent(B, P, th.u, th.s, S, pal);
            } else if (e.layer === layer) {
              const j = this.jit(e.id, f, amp);
              const rotw = this.reduced ? 0 : Math.sin(now * 0.0013 + e.id * 0.7) * 0.11;
              if (e.t === 'leaf') {
                const sc = this.spr((age - e.d0) / 1000, 6.2, 11.5) * kk;
                if (sc <= 0) return;
                const p = this.wpt(l, l.x + e.x * S + j[0], l.y + e.y * S + j[1], now);
                this.drawLeaf(B, p[0], p[1], e.a + j[2] + rotw, e.L * S * sc, e.bend, pal);
              } else if (e.t === 'rose') {
                const a = age - e.d0;
                if (a < 0 || kk <= 0.001) return;
                const p = this.wpt(l, l.x + e.x * S + j[0], l.y + e.y * S + j[1], now);
                const tl = this.faceTurn(e, p[0], p[1]);
                if (!l.dead && a > 700) this.perch.push({ id: e.id, x: p[0], y: p[1], R: e.R * S * kk });
                this.bloom(B, p[0], p[1], e.R * S * kk, e.rot + j[2] + rotw + tl[0] * 0.22, e, a, tl);
              }
            }
          };
          l.els.forEach(each);
          if (l.endEls) l.endEls.forEach(each);
          const i = act.indexOf(l), nx = i >= 0 ? act[i + 1] : null;
          if (l.tend && (l.dead || !nx)) {
            let fr = this.eo(((now - l.tb) - 150) / 560);
            if (l.cut != null) fr *= 1 - this.eo((now - l.cut) / 180) * Math.min(0.85, 20 / (0.6 * S));
            fr *= kk;
            for (const e of l.tend) {
              if (fr <= 0) continue;
              const j = this.jit(e.id, f, amp);
              const P = e.pts.map(p => this.wpt(l, l.x + p[0] * S + j[0], l.y + p[1] * S + j[1], now));
              const lw = S * 0.022 * (e.w || 1);
              for (const sg of e.segs) {
                if (sg.layer !== layer) continue;
                const b = Math.min(sg.u1, fr);
                if (b <= sg.u0) continue;
                this.strokeRange(B, P, sg.u0, b, pal.stem, lw);
              }
            }
          }
        }
      };

      // back botanicals
      drawLayer(0);
      // changing word letters
      for (const l of this.letters) {
        if (l.dead) {
          const kk = kd(l);
          if (kk <= 0.02) continue;
          g.globalAlpha = kk;
          B.text(l.ch, l.x, l.y, S, COLORS.text);
          g.globalAlpha = 1;
        } else {
          B.text(l.ch, l.x, l.y, S, COLORS.text);
        }
      }
      // front botanicals
      drawLayer(1);

      // drifting frangipani petals with coral throats during sweep
      if (this.petals.length) {
        const dtP = Math.min(48, now - (this._pf || now));
        this._pf = now;
        this.petals = this.petals.filter(pt => {
          const age = now - pt.t0;
          if (age >= pt.life) return false;
          pt.x += (pt.vx + Math.sin(age * 0.0022 + pt.ph) * 0.022) * dtP;
          pt.y += (pt.vy + Math.cos(age * 0.0018 + pt.ph) * 0.01) * dtP;
          pt.rot += pt.vr * dtP;
          const u = age / pt.life;
          g.globalAlpha = Math.max(0, 1 - Math.pow(u, 1.9));
          const cr = Math.cos(pt.rot), sr = Math.sin(pt.rot), sz = pt.sz;
          const T = (lx, ly) => [pt.x + (lx * cr - ly * sr) * sz, pt.y + (lx * sr + ly * cr) * sz];
          const pts = [];
          for (let k = 0; k < 14; k++) {
            const th = k / 14 * Math.PI * 2;
            const rx = 0.42 * (1 + 0.16 * Math.sin(th));
            pts.push(T(Math.cos(th) * rx, Math.sin(th) * 0.72));
          }
          B.fill(pts, '#ffd166');
          B.fill([T(0, 0.2), T(-0.18, 0.52), T(0, 0.65), T(0.18, 0.52)], '#ff6b6b');
          return true;
        });
        g.globalAlpha = 1;
      }

      // white typing caret matching original Type Garden proportions, fade-in & smooth fade-out
      const caretAlpha = this.phase === 'typing'
        ? 1
        : (this.phase === 'blooming' ? 1 - this.eo((now - this.phaseStart) / 240) : 0);
      if (caretAlpha > 0.01) {
        const on = now - this.lastKey < 500 || Math.floor(now / 530) % 2 === 0;
        const hf = this.eo((now - (this.wordStartAt || this.phaseStart)) / 500);
        if (on && hf > 0) {
          const h = 0.8 * S * hf, w = Math.max(2, S * 0.03);
          this.g.globalAlpha = caretAlpha;
          B.rect(this.cx - w / 2, this.cy - h / 2, w, h, COLORS.text);
          this.g.globalAlpha = 1;
        }
      }

      // Coexisting illustrated garden visitors (butterfly, dragonfly, bee)
      for (const v of this.visitors) {
        this.drawVisitor(B, v);
      }
    }
  }

  const footerEl = document.getElementById('site-footer');
  const stageEl = document.getElementById('fg-stage');
  const fgCanvas = document.getElementById('fg-canvas');
  if (!footerEl || !stageEl || !fgCanvas) return;

  const garden = new FooterGarden(footerEl, stageEl, fgCanvas);

  /* ── Monochrome Ordered-Dither Ridgeline Engine ── */
  const RDF_BAYER = [
    0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26,
    12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22,
    3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25,
    15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21
  ].map(v => (v + 0.5) / 64);

  const rdfHex = hex => {
    const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec((hex || '').trim());
    if (!m) return null;
    const h = m[1].length === 3 ? m[1].split('').map(c => c + c).join('') : m[1];
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  };

  const rdfPack = rgb => ((255 << 24) | (rgb[2] << 16) | (rgb[1] << 8) | rgb[0]) >>> 0;

  const rdfDither = (tone, n, b) => {
    const t = tone < 0 ? 0 : tone > 1 ? 1 : tone;
    const v = Math.floor(t * (n - 1) + b);
    return v > n - 1 ? n - 1 : v;
  };

  const rdfHash = (x, y, seed) => {
    let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(seed | 0, 1442695041);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };

  const rdfNoise = (x, y, seed) => {
    const xi = Math.floor(x), yi = Math.floor(y);
    const xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf);
    const v = yf * yf * (3 - 2 * yf);
    const a = rdfHash(xi, yi, seed);
    const b = rdfHash(xi + 1, yi, seed);
    const c = rdfHash(xi, yi + 1, seed);
    const d = rdfHash(xi + 1, yi + 1, seed);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };

  const rdfFbm = (x, y, seed, octaves) => {
    let sum = 0, amp = 0.5, norm = 0;
    for (let o = 0; o < octaves; o++) {
      sum += rdfNoise(x, y, seed + o * 31) * amp;
      norm += amp;
      x *= 2.03;
      y *= 2.03;
      amp *= 0.5;
    }
    return norm > 0 ? sum / norm : 0;
  };

  const rdfSmooth = (e0, e1, x) => {
    const t = e1 === e0 ? (x < e0 ? 0 : 1) : Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
  };

  const rdfEase = t => {
    const c = t < 0 ? 0 : t > 1 ? 1 : t;
    return 1 - Math.pow(1 - c, 3);
  };

  const rdfRidgeline = (cols, rows, i, layers, seed, margin) => {
    const k = layers > 1 ? i / (layers - 1) : 1;
    const n = cols + margin * 2;
    const out = new Float32Array(n);
    const base = rows * (0.4 + 0.64 * Math.pow(k, 1.4));
    const amp = rows * (0.19 + 0.23 * k);
    const freq = 6 - 3.8 * k;
    const flankL = rows * 0.46 * k * k * k * (0.55 + 0.6 * rdfHash(i, 11, seed));
    const flankR = rows * 0.46 * k * k * k * (0.55 + 0.6 * rdfHash(i, 13, seed));
    const ceil = rows * 0.24;
    const tilt = (rdfHash(i, 7, seed) - 0.5) * rows * 0.32 * (0.4 + k);
    const s = (seed | 0) * 13 + i * 101;
    for (let x = 0; x < n; x++) {
      const u = (x - margin) / cols;
      const r1 = 1 - Math.abs(rdfNoise(u * freq + i * 3.7, 0.5, s) * 2 - 1);
      const r2 = 1 - Math.abs(rdfNoise(u * freq * 2.3, 3.5, s + 1) * 2 - 1);
      const f = rdfFbm(u * freq * 4.1, 9.5, s + 2, 3);
      const h = r1 * r1 * 0.62 + r2 * 0.24 + f * 0.14;
      const e = Math.min(1.2, Math.abs(u * 2 - 1));
      const y = base - h * amp + tilt * (u - 0.5) * 2 - (u < 0.5 ? flankL : flankR) * e * e * Math.sqrt(e);
      out[x] = y < ceil ? ceil - (ceil - y) * 0.25 : y;
    }
    return out;
  };

  class RidgelineScene {
    constructor(sceneEl, canvasEl, rootEl, gardenRef) {
      this.scene = sceneEl;
      this.canvas = canvasEl;
      this.root = rootEl;
      this.garden = gardenRef;
      this.ctx = canvasEl.getContext('2d');
      if (!this.ctx) return;

      this.reduced = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
      this.seed = 7;
      this.layers = 6;
      this.pixel = 2;
      this.mist = 0.78;
      this.drift = 0.85;
      this.radius = 130;

      // Monochrome slate-neutral dither ramp anchored at --canvas (#07080a)
      const tones = ['#07080a', '#0f1114', '#1a1c20', '#272a30', '#3a3e46', '#535862', '#7a7f89'];
      this.pal = new Uint32Array(tones.map(t => rdfPack(rdfHex(t) || [128, 128, 128])));
      this.nTones = this.pal.length;

      this.revealAt = null;
      this.visible = true;
      this.awake = true;
      this.raf = 0;
      this.lastDraw = 0;
      this.lastTick = performance.now();
      this.fogClock = 0;
      this.tx = 0; this.ty = 0;
      this.ex = 0; this.ey = 0;
      this.inside = false;
      this.clear = 0;
      this.pt = 0; this.pe = 0;
      this.windV = 0; this.windX = 0;

      this.cols = 1; this.rows = 1; this.margin = 2;
      this.img = null; this.buf = new Uint32Array(0);
      this.tops = []; this.pools = [];
      this.colTop = new Float32Array(0);
      this.colSlope = new Float32Array(0);
      this.colPool = new Float32Array(0);
      this.fog = new Float32Array(0);
      this.fw = 1; this.fh = 1;
      this.ceil = 0; this.fadeTo = 1;

      this.bind();
      this.layout();
      this.draw(performance.now());
      this.wake();
    }

    bind() {
      const revealIO = new IntersectionObserver(entries => {
        if (!entries.some(e => e.isIntersecting)) return;
        if (this.revealAt === null) this.revealAt = this.reduced ? -Infinity : performance.now();
        this.wake();
        revealIO.disconnect();
      }, { threshold: 0.1 });
      revealIO.observe(this.scene);

      const visIO = new IntersectionObserver(entries => {
        this.visible = entries[0] ? entries[0].isIntersecting : true;
        if (this.visible) {
          this.lastTick = performance.now();
          this.wake();
        }
      });
      visIO.observe(this.root);

      const ro = new ResizeObserver(() => {
        this.layout();
        this.draw(performance.now());
        this.wake();
      });
      ro.observe(this.scene);

      this.root.addEventListener('pointermove', e => {
        if (e.pointerType && e.pointerType !== 'mouse') return;
        const b = this.root.getBoundingClientRect();
        this.pt = b.width > 0 ? ((e.clientX - b.left) / b.width) * 2 - 1 : 0;
        const s = this.scene.getBoundingClientRect();
        const lx = (e.clientX - s.left) / this.pixel;
        const ly = (e.clientY - s.top) / this.pixel;
        const was = this.inside;
        this.inside = lx >= 0 && ly >= 0 && lx < this.cols && ly < this.rows;
        this.tx = lx;
        this.ty = ly;
        if (this.inside && !was) {
          this.ex = this.tx;
          this.ey = this.ty;
        }
        this.wake();
      });

      this.root.addEventListener('pointerleave', () => {
        this.pt = 0;
        this.inside = false;
        this.wake();
      });

      this.scene.addEventListener('pointerdown', e => {
        if (this.reduced || this.garden.paused) return;
        const s = this.scene.getBoundingClientRect();
        const lx = (e.clientX - s.left) / this.pixel;
        this.windV += lx < this.cols / 2 ? 1.4 : -1.4;
        this.wake();
      });

      const pauseBtn = document.getElementById('btn-pause');
      if (pauseBtn) {
        pauseBtn.addEventListener('click', () => {
          this.lastTick = performance.now();
          this.wake();
        });
      }
    }

    layout() {
      const rect = this.scene.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const p = this.pixel;
      this.cols = Math.max(8, Math.ceil(rect.width / p));
      this.rows = Math.max(8, Math.ceil(rect.height / p));
      this.canvas.width = this.cols;
      this.canvas.height = this.rows;
      this.canvas.style.width = this.cols * p + 'px';
      this.canvas.style.height = this.rows * p + 'px';
      this.img = this.ctx.createImageData(this.cols, this.rows);
      this.buf = new Uint32Array(this.img.data.buffer);
      this.margin = Math.ceil(this.cols * 0.045) + 3;
      this.ceil = Math.max(this.rows * 0.24, 72 / p);
      this.fadeTo = Math.max(this.rows * 0.36, 108 / p);

      this.tops = [];
      this.pools = [];
      for (let i = 0; i < this.layers; i++) {
        const t = rdfRidgeline(this.cols, this.rows, i, this.layers, this.seed, this.margin);
        for (let x = 0; x < t.length; x++) {
          if (t[x] < this.ceil) t[x] = this.ceil - (this.ceil - t[x]) * 0.2;
        }
        const pool = new Float32Array(t.length);
        for (let x = 0; x < t.length; x++) {
          pool[x] = 0.45 + 1.1 * rdfFbm(((x - this.margin) / this.cols) * 4, i * 5.3, this.seed + 9, 2);
        }
        this.tops.push(t);
        this.pools.push(pool);
      }
      this.colTop = new Float32Array(this.layers * this.cols);
      this.colSlope = new Float32Array(this.layers * this.cols);
      this.colPool = new Float32Array(this.layers * this.cols);
      this.fw = (this.cols >> 1) + 2;
      this.fh = (this.rows >> 1) + 2;
      this.fog = new Float32Array(this.fw * this.fh);
      this.awake = true;
    }

    draw(now) {
      if (!this.img) return;
      const dt = Math.min(64, Math.max(0, now - this.lastTick));
      this.lastTick = now;
      const frozen = this.garden.paused;
      const live = !this.reduced && !frozen;
      const age = this.revealAt === null ? -1 : now - this.revealAt;

      const ease = 1 - Math.pow(0.82, dt / 16.7);
      const slow = 1 - Math.pow(0.93, dt / 16.7);
      this.ex += (this.tx - this.ex) * ease;
      this.ey += (this.ty - this.ey) * ease;
      this.clear += ((this.inside ? 1 : 0) - this.clear) * slow;
      this.pe += ((live ? this.pt : 0) - this.pe) * slow;
      if (!frozen && !this.reduced) {
        this.windV *= Math.pow(0.965, dt / 16.7);
        this.windX += (this.windV * dt) / 1000;
        this.fogClock += (dt / 1000) * 0.045 * this.drift;
      }
      const fogT = this.fogClock + this.windX;

      const sx = 9 / this.cols;
      const sy = 4.4 / this.rows;
      for (let gy = 0; gy < this.fh; gy++) {
        const ny = gy * sy;
        for (let gx = 0; gx < this.fw; gx++) {
          const nx = gx * sx + fogT;
          const warp = rdfNoise(nx * 0.45 - fogT * 0.6, ny * 0.8, 77) * 0.6;
          const v = rdfFbm(nx + warp, ny + warp * 0.4, 31, 3);
          this.fog[gy * this.fw + gx] = rdfSmooth(0.3, 0.74, v);
        }
      }

      const layers = this.layers, cols = this.cols, rows = this.rows;
      const rev = new Float32Array(layers);
      const k = new Float32Array(layers);
      const toneBase = new Float32Array(layers);
      const fogDepth = new Float32Array(layers);
      for (let i = 0; i < layers; i++) {
        k[i] = i / (layers - 1);
        rev[i] = age < 0 ? 0 : rdfEase((age - 320 - i * 170) / 1300);
        toneBase[i] = 0.16 + 0.76 * Math.pow(k[i], 1.6);
        fogDepth[i] = rows * (0.08 + 0.42 * k[i]);
        const rise = (1 - rev[i]) * rows * 0.09;
        const shift = Math.round(this.pe * (0.25 + k[i]) * 0.75 * (this.margin - 3));
        const t = this.tops[i];
        const last = t.length - 1;
        for (let x = 0; x < cols; x++) {
          const at = Math.max(0, Math.min(last, x + this.margin + shift));
          this.colTop[i * cols + x] = t[at] + rise;
          this.colSlope[i * cols + x] = t[Math.min(last, at + 2)] - t[Math.max(0, at - 2)];
          this.colPool[i * cols + x] = fogDepth[i] * this.pools[i][at];
        }
      }

      const lift = age < 0 ? 1 : 1 - rdfEase((age - 850) / 1800);
      const r = Math.max(1, this.radius / this.pixel);
      const r2 = r * r;

      for (let y = 0; y < rows; y++) {
        const fade = rdfSmooth(0, this.fadeTo, y);
        const frow = (y >> 1) * this.fw;
        const by = (y & 7) * 8;
        const dyc = (y - this.ey) * 1.5;
        for (let x = 0; x < cols; x++) {
          let L = -1;
          for (let i = layers - 1; i >= 0; i--) {
            if (y >= this.colTop[i * cols + x]) {
              L = i;
              break;
            }
          }
          let tone = 0;
          let mk = 0.3;
          if (L >= 0) {
            const kk = k[L];
            const d = y - this.colTop[L * cols + x];
            const depth = this.colPool[L * cols + x];
            const crest = 1 - rdfSmooth(0, depth, d) * (0.88 - 0.45 * kk);
            tone = toneBase[L] * crest;
            const sl = this.colSlope[L * cols + x] * 0.06;
            tone += (sl < -0.2 ? -0.2 : sl > 0.2 ? 0.2 : sl) * (1 - rdfSmooth(0, depth * 0.5, d));
            tone += (rdfHash(x + Math.round(this.colTop[L * cols + x] * 7), d | 0, L) - 0.5) * 0.07 * kk;
            tone *= rev[L];
            mk = 0.95 - 0.5 * kk;
          } else {
            tone = 0.05 * rdfSmooth(rows * 0.15, rows * 0.6, y);
          }

          let m = this.fog[frow + (x >> 1)] * this.mist * mk;
          if (this.clear > 0.01) {
            const dx = x - this.ex;
            const q = (dx * dx + dyc * dyc) / r2;
            if (q < 4) {
              const c = this.clear * Math.exp(-q);
              m *= 1 - c * 0.92;
              if (L >= 0) tone += c * 0.16 * rev[L];
            }
          }
          if (tone > 0.93) tone = 0.93;
          m += lift * 0.55;
          if (m > 1) m = 1;
          tone = (tone * (1 - m) + 0.09 * m * (1 - lift)) * fade;

          this.buf[y * cols + x] = this.pal[rdfDither(tone, this.nTones, RDF_BAYER[by + (x & 7)])];
        }
      }
      this.ctx.putImageData(this.img, 0, 0);

      const settling =
        Math.abs(this.tx - this.ex) + Math.abs(this.ty - this.ey) > 0.05 ||
        Math.abs((this.inside ? 1 : 0) - this.clear) > 0.005 ||
        Math.abs((live ? this.pt : 0) - this.pe) > 0.001 ||
        Math.abs(this.windV) > 0.002;
      const developing = age < 0 || (Number.isFinite(age) && age < 3400);
      this.awake = developing || settling || live;
    }

    busy() {
      const age = this.revealAt === null ? -1 : performance.now() - this.revealAt;
      return (age >= 0 && age < 3400) || this.inside || Math.abs(this.windV) > 0.002 || Math.abs(this.pt - this.pe) > 0.001;
    }

    wake() {
      this.awake = true;
      if (!this.raf && this.visible) {
        const tick = now => {
          this.raf = 0;
          if (!this.visible) return;
          if (this.revealAt === null) {
            this.raf = requestAnimationFrame(tick);
            return;
          }
          if (this.busy() || now - this.lastDraw > 32) {
            this.draw(now);
            this.lastDraw = now;
          }
          if (this.awake) this.raf = requestAnimationFrame(tick);
        };
        this.raf = requestAnimationFrame(tick);
      }
    }
  }

  const rdfSceneEl = document.getElementById('rdf-scene');
  const rdfCanvasEl = document.getElementById('rdf-canvas');
  if (rdfSceneEl && rdfCanvasEl) {
    new RidgelineScene(rdfSceneEl, rdfCanvasEl, footerEl, garden);
  }
})();
