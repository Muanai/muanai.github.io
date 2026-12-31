(() => {
  let W = 390;
  let H = 492;
  const HIDDEN = 'polygon(0px 0px, 0px 0px, 0px 0px)';
  const OPEN_THRESHOLD = 0.5;
  let HINT = [W - 64, H - 44];

  /* ── Sheet Content (Cover + 3 Spreads = 5 About Pages) ── */
  const FRONT_COVER_HTML = `
    <div class="sheet-face">
      <div class="cover-wash" aria-hidden="true"></div>
      <div class="cover-glow" aria-hidden="true"></div>
      <div class="cover-vignette" aria-hidden="true"></div>
      <div class="cover-spine" aria-hidden="true"></div>
      <span class="cover-eyebrow">Behind the work</span>
      <span class="cover-pill">About · 5 pages</span>
      <div class="cover-bottom">
        <div class="accent-rule" aria-hidden="true"></div>
        <p class="cover-title">Curious about data,<br><span>pragmatic about impact.</span></p>
        <p class="cover-credit">Muanai Khalifah Revindo</p>
      </div>
    </div>
  `;

  const CASSETTE_CONFIG = {
    audioSrc: '', // leave empty for built-in 80s synth loop, or set e.g. 'assets/audio/tape.mp3'
    archiveLabel: 'Archive 87',
    trackTitle: 'Personal Voice Note',
    trackUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    sideLabel: 'Type A',
    catalogueNumber: '270787',
    initialVolume: 0.78,
    loop: true
  };

  function makeReelSvg() {
    const spokes = [0, 60, 120, 180, 240, 300]
      .map(deg => `<path class="cassette-reel-tooth" d="M46 3h8v9a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2z" transform="rotate(${deg} 50 50)"/>`)
      .join('');
    return `<svg viewBox="0 0 100 100" aria-hidden="true"><circle class="cassette-reel-hub" cx="50" cy="50" r="48"/>${spokes}<circle class="cassette-reel-ring" cx="50" cy="50" r="48"/></svg>`;
  }

  const ICON_PLAY = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.14v13.72a1 1 0 0 0 1.52.85l10.86-6.86a1 1 0 0 0 0-1.7L9.52 4.29A1 1 0 0 0 8 5.14z"/></svg>';
  const ICON_PAUSE = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="4" width="4.5" height="16" rx="1.2"/><rect x="13.5" y="4" width="4.5" height="16" rx="1.2"/></svg>';
  const ICON_REWIND = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>';
  const ICON_VOL_ON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5L6 9H3v6h3l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.8 5.6a9 9 0 0 1 0 12.8"/></svg>';
  const ICON_VOL_OFF = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5L6 9H3v6h3l5 4V5z"/><line x1="22" y1="9" x2="16" y2="15"/><line x1="16" y1="9" x2="22" y2="15"/></svg>';

  const INSIDE_COVER_HTML = `
    <div class="inside-cover inside-cassette">
      <div class="popup-paper-bg" aria-hidden="true">
        <div class="inside-wash"></div>
        <div class="gutter-right"></div>
      </div>

      <div class="cassette-popup-stage is-folded" data-cassette-stage>
        <div class="cassette-floor-shadow" aria-hidden="true"></div>
        <div class="cassette-struts" aria-hidden="true">
          <span class="cassette-strut"></span>
          <span class="cassette-strut"></span>
        </div>
        <div class="cassette-popup-lift">
          <div class="cassette-box">
            <div class="cassette-back" aria-hidden="true"></div>
            <div class="cassette-wall-top" aria-hidden="true"></div>
            <div class="cassette-wall-bottom" aria-hidden="true"></div>
            <div class="cassette-wall-left" aria-hidden="true"></div>
            <div class="cassette-wall-right" aria-hidden="true"></div>
            <div class="cassette-shell" data-cassette-shell data-cassette-interactive role="region" aria-label="${CASSETTE_CONFIG.trackTitle} audio player">
            <div class="cassette-rim" aria-hidden="true"></div>
            <div class="cassette-grain" aria-hidden="true"></div>
            <span class="cassette-screw tl" aria-hidden="true"></span>
            <span class="cassette-screw tr" aria-hidden="true"></span>
            <span class="cassette-screw bl" aria-hidden="true"></span>
            <span class="cassette-screw br" aria-hidden="true"></span>

            <div class="cassette-label">
              <div class="cassette-label-top">
                <div class="cassette-title-group">
                  <span class="cassette-archive">${CASSETTE_CONFIG.archiveLabel}</span>
                  <span class="cassette-title"><a class="cassette-title-link" href="${CASSETTE_CONFIG.trackUrl}" target="_blank" rel="noopener noreferrer"><span class="cassette-title-text">${CASSETTE_CONFIG.trackTitle}</span><span class="cassette-title-arrow" aria-hidden="true">↗</span></a></span>
                </div>
                <div class="cassette-side-group">
                  <span class="cassette-side-pill">${CASSETTE_CONFIG.sideLabel}</span>
                  <span class="cassette-cat">${CASSETTE_CONFIG.catalogueNumber}</span>
                </div>
              </div>

              <div class="cassette-mid">
                <div class="cassette-stripes" aria-hidden="true"><span></span><span></span><span></span></div>
                <div class="cassette-window">
                  <div class="cassette-window-grain" aria-hidden="true"></div>
                  <div class="cassette-track-slot" aria-hidden="true">
                    <span class="cassette-spool left"></span>
                    <span class="cassette-spool right"></span>
                    <span class="cassette-divider"></span>
                    <span class="cassette-divider"></span>
                    <span class="cassette-divider"></span>
                    <span class="cassette-divider"></span>
                    <span class="cassette-divider"></span>
                  </div>
                  <div class="cassette-reel left">${makeReelSvg()}</div>
                  <div class="cassette-reel right">${makeReelSvg()}</div>
                </div>
              </div>

              <div class="cassette-scrubber">
                <input type="range" class="cassette-range" data-cassette-seek min="0" max="1" step="0.001" value="0" aria-label="Seek through ${CASSETTE_CONFIG.trackTitle}">
                <div class="cassette-times">
                  <time data-cassette-elapsed>0:00</time>
                  <time data-cassette-duration>0:18</time>
                </div>
              </div>
            </div>

            <div class="cassette-deck">
              <button type="button" class="cassette-btn" data-cassette-action="rewind" aria-label="Restart track" disabled>${ICON_REWIND}</button>
              <button type="button" class="cassette-btn is-primary" data-cassette-action="play" aria-label="Play ${CASSETTE_CONFIG.trackTitle}">${ICON_PLAY}</button>
              <button type="button" class="cassette-btn" data-cassette-action="mute" aria-label="Mute">${ICON_VOL_ON}</button>
            </div>
            </div>
          </div>
        </div>
      </div>

      <span class="cassette-error" data-cassette-error role="alert"></span>
    </div>
  `;

  const lp = (text, file, alt = text) =>
    `<span class="lp-trigger" tabindex="0" data-preview="assets/about/${file}" data-preview-alt="${alt}">${text}</span>`;

  const PAGE_1_HTML = `
    <div class="sheet-face">
      <div class="gutter-left" aria-hidden="true"></div>
      <div class="page-body">
        <h2 class="page-h3">Where I am now.</h2>
        <p class="page-p">
          I study Informatics Engineering at ${lp('Universitas Sriwijaya', 'unsri.webp', 'Universitas Sriwijaya')}. On campus, I started as Arts
          and Culture staff at BEM KM Fasilkom, became Head of the Event Organizer department at
          FASCO Unsri, and later became Head of Academic Affairs at NAC Unsri.
        </p>
        <p class="page-p">
          Aside from student organizations, I published a paper and peer reviewed 3 papers for JSI:
          Jurnal Sistem Informasi. Next, I am joining ${lp('Apple Developer Academy @ Infinite Learning', 'appledeveloperacademy.webp', 'Apple Developer Academy at Infinite Learning')}
          for Cohort 2027.
        </p>
      </div>
      <div class="page-foot">
        <span>1</span>
      </div>
    </div>
  `;

  const PAGE_2_HTML = `
    <div class="sheet-face">
      <div class="gutter-right" aria-hidden="true"></div>
      <div class="page-body">
        <h2 class="page-h3">Where it started.</h2>
        <p class="page-p">
          I grew up in ${lp('Indonesia', 'indonesia.webp', 'Indonesia')} drawing, building with ${lp('Lego', 'lego.webp', 'Lego')} and ${lp('Minecraft', 'minecraft.webp', 'Minecraft')}, and learning guitar and
          piano on the side. Since 17, I have also been learning how to invest, which shaped how
          I think about pattern recognition and systems thinking.
        </p>
        <p class="page-p">
          In my early semesters, I got interested in UI/UX too. Whatever the medium happens to be, I
          just enjoy building things.
        </p>
      </div>
      <div class="page-foot">
        <span>2</span>
      </div>
    </div>
  `;

  const PAGE_3_HTML = `
    <div class="sheet-face">
      <div class="gutter-left" aria-hidden="true"></div>
      <div class="page-body">
        <h2 class="page-h3">Industry work.</h2>
        <p class="page-p">
          I completed three internships: Machine Learning Engineer at ${lp('Telkomsel', 'telkomsel.webp', 'Telkomsel Smart Office')} building a YOLOv8
          geospatial pipeline, Business Intelligence Analyst at ${lp('Perum BULOG', 'bulog.webp', 'Perum BULOG Headquarters')} automating warehouse
          reconciliation and RKAP reports, and Backend AI Engineer at ${lp('FlyRank AI', 'flyrank.webp', 'FlyRank AI')} where I built an
          LLM usage metering and billing engine as my capstone project.
        </p>
        <p class="page-p">
          Alongside those internships, I joined the 10th ${lp('IndonesiaNEXT', 'indonesianext.webp', 'IndonesiaNEXT by Telkomsel')} apprenticeship by Telkomsel,
          building Calmora with my team and finishing Runner Up for Best Hacker.
        </p>
      </div>
      <div class="page-foot">
        <span>3</span>
      </div>
    </div>
  `;

  const PAGE_4_HTML = `
    <div class="sheet-face">
      <div class="gutter-right" aria-hidden="true"></div>
      <div class="page-body">
        <h2 class="page-h3">What I want to build.</h2>
        <p class="page-p">
          Going forward, I want to build scoring tools and practical decision systems for settings
          where data is messy and every output needs to be explainable, especially across Indonesia
          and similar growing markets.
        </p>
        <p class="page-p">
          That focus on local context started with BASA, a lightweight Python package I maintain
          for Indonesian and regional language NLP, now past <span class="basa-dl-count">10K</span>
          downloads on PyPI.
        </p>
      </div>
      <div class="page-foot">
        <span>4</span>
      </div>
    </div>
  `;

  function createStampClipPath({ depth = 2.4, horizontalCount = 12, verticalCount = 15 } = {}) {
    const clamp = (v, min, max) => Math.min(Math.max(v, min), max);
    const resolvedDepth = clamp(depth, 0, 10);
    const hCount = clamp(Math.round(horizontalCount), 4, 32);
    const vCount = clamp(Math.round(verticalCount), 4, 40);
    const hStep = 100 / hCount;
    const vStep = 100 / vCount;
    const points = [[0, 0]];

    for (let i = 0; i < hCount; i++) {
      const s = i * hStep;
      points.push([s + hStep * 0.25, 0], [s + hStep * 0.5, resolvedDepth], [s + hStep * 0.75, 0], [s + hStep, 0]);
    }
    for (let i = 0; i < vCount; i++) {
      const s = i * vStep;
      points.push([100, s + vStep * 0.25], [100 - resolvedDepth, s + vStep * 0.5], [100, s + vStep * 0.75], [100, s + vStep]);
    }
    for (let i = 0; i < hCount; i++) {
      const s = 100 - i * hStep;
      points.push([s - hStep * 0.25, 100], [s - hStep * 0.5, 100 - resolvedDepth], [s - hStep * 0.75, 100], [s - hStep, 100]);
    }
    for (let i = 0; i < vCount; i++) {
      const s = 100 - i * vStep;
      points.push([0, s - vStep * 0.25], [resolvedDepth, s - vStep * 0.5], [0, s - vStep * 0.75], [0, s - vStep]);
    }
    return `polygon(${points.map(([x, y]) => `${x.toFixed(3)}% ${y.toFixed(3)}%`).join(', ')})`;
  }

  const STAMP_CLIP_PORTRAIT = createStampClipPath({ depth: 2.4, horizontalCount: 12, verticalCount: 15 });
  const STAMP_CLIP_LANDSCAPE = createStampClipPath({ depth: 2.2, horizontalCount: 18, verticalCount: 11 });

  const PAGE_STAMPS_HTML = `
    <div class="sheet-face">
      <div class="gutter-left" aria-hidden="true"></div>
      <div class="stamps-stage">
        <div class="stamp-wrap is-top" tabindex="0" aria-label="The Old Guitarist stamp" style="--stamp-paper:#f8f5ee;">
          <article class="stamp-card" style="clip-path:${STAMP_CLIP_PORTRAIT};">
            <div class="stamp-frame">
              <img class="stamp-photo" src="assets/stamps/stamp-art-1.jpg" alt="The Old Guitarist painting" draggable="false" style="object-position:50% 25%;">
            </div>
          </article>
        </div>

        <div class="stamp-wrap is-bottom" tabindex="0" aria-label="Barge Haulers on the Volga stamp" style="--stamp-paper:#f4f0e6;">
          <article class="stamp-card" style="clip-path:${STAMP_CLIP_LANDSCAPE};">
            <div class="stamp-frame">
              <img class="stamp-photo" src="assets/stamps/stamp-art-2.jpg" alt="Barge Haulers on the Volga painting" draggable="false" style="object-position:50% 50%;">
            </div>
          </article>
        </div>
      </div>
      <div class="page-foot">
        <span>5</span>
      </div>
    </div>
  `;

  function buildTicket({ roleClass, paper, ink, kickerLeft, kickerRight, subTag, titleHtml, rows, footLeft, footRight, label }) {
    const metaHtml = rows
      .map(([k, v]) => `<div class="ticket-meta-item"><span>${k}</span><span>${v}</span></div>`)
      .join('');
    return `
      <div class="ticket-wrap ${roleClass}" data-ticket-wrap style="--ticket-paper:${paper}; --ticket-ink:${ink};">
        <div class="ticket-tilt" data-ticket-tilt>
          <article class="ticket-card" aria-label="${label}">
            <div class="ticket-body">
              <div class="ticket-kicker-row">
                <span>${kickerLeft}</span>
                <span>${kickerRight}</span>
              </div>
              <div class="ticket-headline">
                <span class="ticket-sub-tag">${subTag}</span>
                <div class="ticket-title">${titleHtml}</div>
              </div>
              <div class="ticket-meta-list">${metaHtml}</div>
            </div>
            <div class="ticket-stub-part">
              <div class="ticket-barcode" aria-hidden="true"></div>
              <div class="ticket-stub-foot">
                <span>${footLeft}</span>
                <span>${footRight}</span>
              </div>
            </div>
          </article>
        </div>
      </div>
    `;
  }

  const PAGE_TICKET_HTML = `
    <div class="ticket-face">
      <div class="popup-paper-bg is-card-face" aria-hidden="true">
        <div class="gutter-right"></div>
      </div>
      <div class="ticket-stage">
        <div class="ticket-deck">
          ${buildTicket({
            roleClass: 'is-left',
            paper: '#ebe4d5',
            ink: '#171714',
            kickerLeft: 'Ticket 01',
            kickerRight: '2018–24',
            subTag: 'Interactive',
            titleHtml: 'Story<br>Games',
            rows: [['Top 01', 'RDR 2 (2018)'], ['Top 02', 'Tsushima'], ['Top 03', 'SH2 Remake']],
            footLeft: 'Save 01',
            footRight: 'Play',
            label: 'Video games ticket'
          })}
          ${buildTicket({
            roleClass: 'is-right',
            paper: '#3155e6',
            ink: '#f7f7f5',
            kickerLeft: 'Ticket 02',
            kickerRight: '35MM',
            subTag: 'Feature Film',
            titleHtml: 'Late<br>Cinema',
            rows: [['Top 01', 'Prestige'], ['Top 02', 'Zodiac'], ['Top 03', 'Whiplash']],
            footLeft: 'Reel 02',
            footRight: 'Screen',
            label: 'Cinema ticket'
          })}
          ${buildTicket({
            roleClass: 'is-front',
            paper: '#ff633f',
            ink: '#171714',
            kickerLeft: 'Admit One',
            kickerRight: 'No. 07',
            subTag: 'Late Screening',
            titleHtml: 'After<br>Hours',
            rows: [['Program', 'Games & Film'], ['Lineup', 'Top 03 Each'], ['Mood', 'Story · Noir']],
            footLeft: 'Row A · 06',
            footRight: 'Off Clock',
            label: 'After Hours admit one ticket'
          })}
        </div>
      </div>
      <div class="page-foot">
        <span>6</span>
      </div>
    </div>
  `;

  const PAGE_5_HTML = `
    <div class="sheet-face">
      <div class="gutter-left" aria-hidden="true"></div>
      <div class="page-body">
        <h2 class="page-h3">Off the clock.</h2>
        <p class="page-p">
          Away from work, most of my free time goes to games and films.
        </p>
        <p class="page-p">
          My top three video games, from favorite down, are ${lp('Red Dead Redemption 2 (2018)', 'rdr.webp', 'Red Dead Redemption 2 (2018)')}, ${lp('Ghost of Tsushima (2020)', 'tsushima.webp', 'Ghost of Tsushima (2020)')}, and ${lp('Silent Hill 2 Remake (2024)', 'silenthill2.webp', 'Silent Hill 2 Remake (2024)')}.
        </p>
        <p class="page-p">
          For movies, my top three in the same order are ${lp('The Prestige (2006)', 'prestige.webp', 'The Prestige (2006)')}, ${lp('Zodiac (2007)', 'zodiac.webp', 'Zodiac (2007)')}, and
          ${lp('Whiplash (2014)', 'whiplash.webp', 'Whiplash (2014)')}.
        </p>
      </div>
      <div class="page-foot">
        <span>7</span>
      </div>
    </div>
  `;

  // Sheets turning between Spread i (right) and Spread i+1 (left)
  const SHEETS = [
    { front: FRONT_COVER_HTML, back: INSIDE_COVER_HTML, isCover: true },
    { front: PAGE_1_HTML, back: PAGE_2_HTML, isCover: false },
    { front: PAGE_3_HTML, back: PAGE_4_HTML, isCover: false },
    { front: PAGE_STAMPS_HTML, back: PAGE_TICKET_HTML, isCover: false },
    { front: PAGE_5_HTML, back: '', isCover: false }
  ];
  const MAX_SPREAD = SHEETS.length - 1; // 4 open spreads

  /* ── Fold Geometry (exact 2D curl physics) ── */
  const CLOSED = {
    coverClip: 'none',
    flapClip: HIDDEN,
    flapTransform: 'none',
    underShade: 'none',
    flapShade: 'none'
  };

  function constrain(rawX, rawY) {
    let x = rawX;
    let y = Math.min(rawY, H);
    let d = Math.hypot(x, y - H);
    if (d > W) {
      x = (x / d) * W;
      y = H + ((y - H) / d) * W;
    }
    const diagonal = Math.hypot(W, H);
    d = Math.hypot(x, y);
    if (d > diagonal) {
      x = (x / d) * diagonal;
      y = (y / d) * diagonal;
    }
    return [x, y];
  }

  function clipHalf(polygon, nx, ny, k, keepCorner) {
    const side = ([x, y]) => x * nx + y * ny - k;
    const inside = value => (keepCorner ? value > 0 : value <= 0);
    const out = [];
    for (let i = 0; i < polygon.length; i++) {
      const a = polygon[i];
      const b = polygon[(i + 1) % polygon.length];
      const sa = side(a);
      const sb = side(b);
      if (inside(sa)) out.push(a);
      if (inside(sa) !== inside(sb)) {
        const t = sa / (sa - sb);
        out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
      }
    }
    return out;
  }

  function toPolygon(points) {
    if (points.length < 3) return HIDDEN;
    return `polygon(${points.map(([x, y]) => `${x.toFixed(2)}px ${y.toFixed(2)}px`).join(', ')})`;
  }

  function computeFold(rawX, rawY) {
    const [x, y] = constrain(rawX, rawY);
    const vx = W - x;
    const vy = H - y;
    const distance = Math.hypot(vx, vy);
    if (distance < 0.5) return CLOSED;

    const nx = vx / distance;
    const ny = vy / distance;
    const k = ((W + x) / 2) * nx + ((H + y) / 2) * ny;

    const page = [[0, 0], [W, 0], [W, H], [0, H]];
    const cover = clipHalf(page, nx, ny, k, false);
    const corner = clipHalf(page, nx, ny, k, true);
    const flap = corner.map(([px, py]) => {
      const s = px * nx + py * ny - k;
      return [px - 2 * s * nx, py - 2 * s * ny];
    });

    const a = 2 * nx * nx - 1;
    const b = 2 * nx * ny;
    const c = -2 * nx * ny;
    const d = 1 - 2 * ny * ny;
    const e = W * (1 - 2 * nx * nx) + 2 * k * nx;
    const f = -2 * nx * ny * W + 2 * k * ny;

    const angle = (Math.atan2(nx, -ny) * 180) / Math.PI;
    const depth = Math.min(1, distance / 80);
    const underLength = W * Math.abs(nx) + H * Math.abs(ny);
    const underStop = k - ((W / 2) * nx + (H / 2) * ny) + underLength / 2;
    const flapLength = 2 * W * Math.abs(nx) + H * Math.abs(ny);
    const flapStop = -(k - (H / 2) * ny) + flapLength / 2;

    return {
      coverClip: toPolygon(cover),
      flapClip: toPolygon(flap),
      flapTransform: `matrix(${a}, ${b}, ${c}, ${d}, ${e}, ${f})`,
      underShade: `linear-gradient(${angle}deg, rgba(0,0,0,${0.56 * depth}) ${underStop}px, rgba(0,0,0,${0.18 * depth}) ${underStop + 16}px, rgba(0,0,0,0) ${underStop + 44}px)`,
      flapShade: `linear-gradient(${angle + 180}deg, rgba(0,0,0,${0.5 * depth}) ${flapStop}px, rgba(255,255,255,${0.085 * depth}) ${flapStop + 4}px, rgba(0,0,0,${0.14 * depth}) ${flapStop + 18}px, rgba(0,0,0,0) ${flapStop + 76}px)`
    };
  }

  /* ── Easing & Springs ── */
  function cubicBezier(x1, y1, x2, y2) {
    const ax = 3 * x1 - 3 * x2 + 1, bx = 3 * x2 - 6 * x1, cx = 3 * x1;
    const ay = 3 * y1 - 3 * y2 + 1, by = 3 * y2 - 6 * y1, cy = 3 * y1;
    const sampleX = t => ((ax * t + bx) * t + cx) * t;
    const sampleDX = t => (3 * ax * t + 2 * bx) * t + cx;
    const sampleY = t => ((ay * t + by) * t + cy) * t;
    return x => {
      if (x <= 0) return 0;
      if (x >= 1) return 1;
      let t = x;
      for (let i = 0; i < 6; i++) {
        const err = sampleX(t) - x, dx = sampleDX(t);
        if (Math.abs(err) < 1e-6 || Math.abs(dx) < 1e-6) break;
        t -= err / dx;
      }
      if (t < 0 || t > 1) {
        let lo = 0, hi = 1;
        t = x;
        for (let i = 0; i < 16; i++) {
          const v = sampleX(t);
          if (Math.abs(v - x) < 1e-6) break;
          if (x > v) lo = t; else hi = t;
          t = (lo + hi) * 0.5;
        }
      }
      return sampleY(t);
    };
  }

  const EASE_TURN = cubicBezier(0.3, 0.1, 0.2, 1);
  const EASE_OUT = cubicBezier(0, 0, 0.58, 1);
  const EASE_IN_OUT = cubicBezier(0.42, 0, 0.58, 1);

  class MotionVal {
    constructor(initial, onChange) {
      this.value = initial;
      this.velocity = 0;
      this.anim = null;
      this.onChange = onChange;
    }
    get() { return this.value; }
    set(v) { this.value = v; this.onChange(v); }
    stop() { this.anim = null; this.velocity = 0; }
    animateTo(keyframes, opts) {
      const kf = Array.isArray(keyframes) ? keyframes : [this.value, keyframes];
      if (opts.type === 'spring') {
        this.anim = {
          kind: 'spring',
          target: kf[kf.length - 1],
          stiffness: opts.stiffness,
          damping: opts.damping,
          mass: opts.mass || 1,
          lastTime: performance.now()
        };
      } else {
        const n = kf.length;
        const times = opts.times || kf.map((_, i) => i / Math.max(1, n - 1));
        this.anim = {
          kind: 'tween',
          kf,
          times,
          duration: (opts.duration || 0.3) * 1000,
          ease: opts.ease || EASE_OUT,
          startTime: performance.now()
        };
      }
      scheduleFrame();
    }
    step(now) {
      const a = this.anim;
      if (!a) return false;
      if (a.kind === 'spring') {
        const dtMs = Math.min(48, Math.max(0.5, now - a.lastTime));
        a.lastTime = now;
        let rem = dtMs / 1000;
        while (rem > 0) {
          const dt = Math.min(rem, 0.004);
          const force = -a.stiffness * (this.value - a.target) - a.damping * this.velocity;
          this.velocity += (force / a.mass) * dt;
          this.value += this.velocity * dt;
          rem -= dt;
        }
        if (Math.abs(a.target - this.value) < 0.05 && Math.abs(this.velocity) < 0.25) {
          this.value = a.target;
          this.velocity = 0;
          this.anim = null;
          return false;
        }
        return true;
      }
      const p = Math.min(1, Math.max(0, (now - a.startTime) / a.duration));
      if (p >= 1) {
        this.value = a.kf[a.kf.length - 1];
        this.velocity = 0;
        this.anim = null;
        return false;
      }
      let seg = a.times.length - 2;
      for (let i = 0; i < a.times.length - 1; i++) {
        if (p <= a.times[i + 1]) { seg = i; break; }
      }
      const t0 = a.times[seg], t1 = a.times[seg + 1];
      const localP = t1 > t0 ? (p - t0) / (t1 - t0) : 1;
      const eased = a.ease(localP);
      const prev = this.value;
      this.value = a.kf[seg] + (a.kf[seg + 1] - a.kf[seg]) * eased;
      this.velocity = (this.value - prev) * 60;
      return true;
    }
  }

  /* ── DOM Elements & Multi-Page State ── */
  const wrapEl = document.getElementById('about-book-wrap');
  const slotEl = document.getElementById('book-stage-slot');
  const stage = document.getElementById('book-stage');
  const tiltEl = document.getElementById('book-tilt');
  const shiftEl = document.getElementById('book-shift');
  const spineBridgeEl = document.getElementById('spine-bridge');
  const shadowLeftEl = document.getElementById('desk-shadow-left');
  const boardLeftEl = document.getElementById('board-left');
  const blockEdgeLeftEl = document.getElementById('block-edge-left');
  const blockBottomLeftEl = document.getElementById('block-edge-bottom-l');
  const closedSpineEl = document.getElementById('closed-spine');
  const staticLeftEl = document.getElementById('static-left');
  const underPageEl = document.getElementById('under-page');
  const underShadeEl = document.getElementById('under-shade');
  const turningFrontEl = document.getElementById('turning-front');
  const flapClipEl = document.getElementById('flap-clip');
  const flapInnerEl = document.getElementById('flap-inner');
  const flapShadeEl = document.getElementById('flap-shade');
  const captionEl = document.getElementById('hint-caption');
  const btnPrev = document.getElementById('btn-prev');
  const btnNext = document.getElementById('btn-next');
  const pillEls = Array.from(document.querySelectorAll('.spread-pill'));
  if (!stage || !slotEl) return;

  const reduce = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  let settledSpread = 0;
  let activeBase = 0; // sheet index currently bound to turningFront / flapInner
  let pendingSettle = null;
  let interacted = false;
  let drag = null;
  let rafId = 0;

  const turnOpts = () => (reduce ? { duration: 0.2, ease: EASE_OUT } : { duration: 0.7, ease: EASE_TURN });
  const hintOpts = () => (reduce ? { duration: 0.2, ease: EASE_OUT } : { type: 'spring', stiffness: 260, damping: 22 });
  const shiftOpts = () => (reduce ? { duration: 0.2, ease: EASE_OUT } : { type: 'spring', stiffness: 140, damping: 22 });
  const tiltOpts = () => (reduce ? { duration: 0.2, ease: EASE_OUT } : { type: 'spring', stiffness: 110, damping: 18 });
  const popOpts = () => (reduce ? { duration: 0.01, ease: EASE_OUT } : { type: 'spring', stiffness: 165, damping: 16 });

  let STACK_RIGHT = [20, 16, 12, 8, 4];
  let STACK_LEFT = [0, 0, 6, 11, 16];

  function syncBookMetrics(resetIdle = true) {
    const mobile = window.innerWidth < 640;
    const prevW = W;
    W = mobile ? 248 : 390;
    H = mobile ? 352 : 492;
    HINT = mobile ? [W - 44, H - 30] : [W - 64, H - 44];
    STACK_RIGHT = mobile ? [16, 13, 9, 6, 3] : [20, 16, 12, 8, 4];
    STACK_LEFT = mobile ? [0, 0, 5, 9, 13] : [0, 0, 6, 11, 16];

    stage.style.setProperty('--bw', W + 'px');
    stage.style.setProperty('--bh', H + 'px');

    const padX = mobile ? 24 : 64;
    const availW = Math.max(260, (wrapEl ? wrapEl.clientWidth : window.innerWidth) - padX);
    const scale = Math.min(1, availW / (W * 2));
    slotEl.style.width = Math.round(W * 2 * scale) + 'px';
    slotEl.style.height = Math.round(H * scale) + 'px';
    stage.style.transform = `scale(${scale.toFixed(4)})`;

    if (resetIdle && !drag && !pendingSettle) {
      const targetSpread = settledSpread;
      px.stop();
      py.stop();
      shift.stop();
      px.set(W);
      py.set(H);
      shift.set(targetSpread > 0 ? 0 : -W / 2);
      updateStackDepth(targetSpread);
      renderFold();
      renderShift(shift.get());
    } else if (prevW !== W && !drag && pendingSettle) {
      const fwd = pendingSettle.targetSpread > activeBase;
      px.set(fwd ? -W : W);
      py.set(H);
      shift.set(pendingSettle.targetSpread > 0 ? 0 : -W / 2);
    }
  }

  function updateStackDepth(spread) {
    const r = STACK_RIGHT[Math.min(MAX_SPREAD, Math.max(0, spread))];
    const l = STACK_LEFT[Math.min(MAX_SPREAD, Math.max(0, spread))];
    stage.style.setProperty('--stack-r', r + 'px');
    stage.style.setProperty('--stack-l', l + 'px');
    const isOpen = spread >= 1;
    boardLeftEl.classList.toggle('visible', isOpen);
    shadowLeftEl.classList.toggle('visible', isOpen);
    spineBridgeEl.classList.toggle('visible', isOpen);
    blockEdgeLeftEl.classList.toggle('visible', l > 0);
    blockBottomLeftEl.classList.toggle('visible', l > 0);
  }

  function baseTiltFor(spread) {
    if (reduce) return [0, 0];
    return spread === 0 ? [10, -11] : [8, 0];
  }

  function updateTiltTarget(nx = 0, ny = 0) {
    if (reduce) return;
    const targetSpread = pendingSettle ? pendingSettle.targetSpread : settledSpread;
    const [bx, by] = baseTiltFor(targetSpread);
    if (drag) {
      tiltX.animateTo(6, tiltOpts());
      tiltY.animateTo(targetSpread === 0 ? -4 : 0, tiltOpts());
    } else {
      tiltX.animateTo(bx - ny * 4.5, tiltOpts());
      tiltY.animateTo(by + nx * 6.5, tiltOpts());
    }
  }

  const hoverTiltMq = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');

  function bindTicketTilt(root) {
    if (!hoverTiltMq || !hoverTiltMq.matches) return;
    root.querySelectorAll('[data-ticket-wrap]').forEach(wrap => {
      const tilt = wrap.querySelector('[data-ticket-tilt]');
      if (!tilt) return;

      wrap.addEventListener('pointermove', e => {
        if (e.pointerType !== 'mouse' || drag) return;
        const r = wrap.getBoundingClientRect();
        if (!r.width || !r.height) return;
        const pxRatio = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
        const pyRatio = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height));
        const rotX = (0.5 - pyRatio) * 12;
        const rotY = (pxRatio - 0.5) * 12;
        tilt.style.transform = `perspective(1100px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg)`;
      });

      wrap.addEventListener('pointerleave', () => {
        tilt.style.transform = '';
      });
    });
  }

  function mountSheet(base) {
    const prevBase = activeBase;
    activeBase = Math.max(0, Math.min(MAX_SPREAD, base));
    const sheet = SHEETS[activeBase];
    const nextSheet = SHEETS[activeBase + 1];

    if (activeBase >= 1) {
      staticLeftEl.hidden = false;
      staticLeftEl.innerHTML = SHEETS[activeBase - 1].back;
      staticLeftEl.classList.toggle('is-cover', SHEETS[activeBase - 1].isCover);
      staticLeftEl.classList.toggle('is-popup', activeBase === 1 || activeBase === 4);
      bindTicketTilt(staticLeftEl);
    } else {
      staticLeftEl.hidden = true;
      staticLeftEl.innerHTML = '';
      staticLeftEl.classList.remove('is-popup');
    }

    turningFrontEl.innerHTML = sheet.front;
    turningFrontEl.classList.toggle('is-cover', sheet.isCover);

    if (nextSheet) {
      underPageEl.innerHTML = nextSheet.front;
      flapInnerEl.innerHTML = sheet.back;
      flapInnerEl.classList.toggle('is-cover', sheet.isCover);
    } else {
      underPageEl.innerHTML = '';
      flapInnerEl.innerHTML = '';
      flapInnerEl.classList.remove('is-cover');
    }

    if (activeBase === 1) {
      cassette.bind(staticLeftEl);
      if (settledSpread === 2) {
        popVal.stop();
        popVal.set(1);
      } else if (prevBase === 1 && popVal.get() > 0.5) {
        popVal.stop();
        popVal.set(1);
      } else if (prevBase === 0) {
        popVal.stop();
        popVal.set(reduce ? 1 : 0.93);
        popVal.animateTo(1, popOpts());
        scheduleFrame();
      } else {
        popVal.stop();
        popVal.set(0);
        popVal.animateTo(1, popOpts());
        scheduleFrame();
      }
      renderPop();
    } else {
      cassette.unbind();
      popVal.stop();
      popVal.set(0);
      if (activeBase === 0) renderPop();
    }

    updateStackDepth(activeBase === 0 && (pendingSettle ? pendingSettle.targetSpread : settledSpread) === 0 ? 0 : Math.max(settledSpread, activeBase));
  }

  function renderPop() {
    if (activeBase === 0) {
      const flapPopup = flapInnerEl.querySelector('[data-cassette-stage]');
      if (!flapPopup) return;
      const turnProgress = Math.max(0, Math.min(1, (W - px.get()) / (2 * W)));
      const raw = Math.max(0, Math.min(1, (turnProgress - 0.22) / 0.74));
      const flapPop = 1 - Math.pow(1 - raw, 2);
      flapPopup.style.setProperty('--pop', flapPop.toFixed(4));
      return;
    }
    if (activeBase !== 1) return;
    const popupEl = staticLeftEl.querySelector('[data-cassette-stage]');
    if (!popupEl) return;
    const turnProgress = Math.max(0, Math.min(1, (W - px.get()) / (2 * W)));
    const foldAllow = turnProgress <= 0.09 ? 1 : Math.max(0, 1 - (turnProgress - 0.09) / 0.27);
    const effectivePop = Math.max(0, Math.min(1.08, popVal.get() * foldAllow));
    popupEl.style.setProperty('--pop', effectivePop.toFixed(4));
    popupEl.classList.toggle('is-folded', effectivePop < 0.25);
  }

  function renderFold() {
    const fold = computeFold(px.get(), py.get());
    turningFrontEl.style.clipPath = fold.coverClip;
    flapClipEl.style.clipPath = fold.flapClip;
    flapInnerEl.style.transform = fold.flapTransform;
    underShadeEl.style.backgroundImage = fold.underShade;
    flapShadeEl.style.backgroundImage = fold.flapShade;
    const hideSpine = activeBase > 0 || px.get() < W - 2;
    closedSpineEl.classList.toggle('hidden', hideSpine);
    renderPop();
  }

  function renderShift(val) {
    shiftEl.style.transform = `translate3d(${val.toFixed(2)}px, 0, 0)`;
  }

  function renderTilt() {
    tiltEl.style.transform = `perspective(1400px) rotateX(${tiltX.get().toFixed(2)}deg) rotateY(${tiltY.get().toFixed(2)}deg)`;
  }

  const px = new MotionVal(W, () => {});
  const py = new MotionVal(H, () => {});
  const shift = new MotionVal(-W / 2, renderShift);
  const [initTx, initTy] = reduce ? [0, 0] : [10, -11];
  const tiltX = new MotionVal(initTx, () => {});
  const tiltY = new MotionVal(initTy, () => {});
  const popVal = new MotionVal(0, () => {});

  function frame(now) {
    rafId = 0;
    const ax = px.step(now);
    const ay = py.step(now);
    const as = shift.step(now);
    const atx = tiltX.step(now);
    const aty = tiltY.step(now);
    const ap = popVal.step(now);
    renderFold();
    renderShift(shift.get());
    renderTilt();

    if (ax || ay || as || atx || aty || ap) {
      rafId = requestAnimationFrame(frame);
    } else if (pendingSettle) {
      settledSpread = pendingSettle.targetSpread;
      pendingSettle = null;
      mountSheet(settledSpread);
      updateStackDepth(settledSpread);
      px.set(W);
      py.set(H);
      renderFold();
      syncUI();
    }
  }

  function scheduleFrame() {
    if (!rafId) rafId = requestAnimationFrame(frame);
  }

  function syncUI(displaySpread = settledSpread) {
    if (btnPrev) btnPrev.disabled = displaySpread === 0;
    if (btnNext) btnNext.disabled = displaySpread >= MAX_SPREAD;
    pillEls.forEach(btn => {
      const idx = Number(btn.dataset.spread);
      btn.setAttribute('aria-current', String(idx === displaySpread));
    });
    if (captionEl) {
      if (displaySpread === 0) {
        captionEl.textContent = 'Drag the corner or click to open · Cover';
      } else if (displaySpread >= MAX_SPREAD) {
        captionEl.textContent = `Drag left page to turn back · Spread ${MAX_SPREAD} of ${MAX_SPREAD}`;
      } else {
        captionEl.textContent = `Drag either edge or click to flip · Spread ${displaySpread} of ${MAX_SPREAD}`;
      }
    }
  }

  function moveCorner(target, opts, liftY) {
    const [x, y] = constrain(px.get(), py.get());
    px.set(x);
    py.set(y);
    px.animateTo(target[0], opts);
    py.animateTo(liftY === undefined ? [y, target[1]] : [y, liftY, target[1]], opts);
    scheduleFrame();
  }

  function settleSheet(openForward, lift = false) {
    const targetSpread = openForward ? activeBase + 1 : activeBase;
    pendingSettle = { targetSpread };
    updateStackDepth(targetSpread);
    syncUI(targetSpread);
    moveCorner(
      openForward ? [-W, H] : [W, H],
      turnOpts(),
      lift && !reduce ? H * 0.72 : undefined
    );
    shift.animateTo(targetSpread > 0 ? 0 : -W / 2, shiftOpts());
    updateTiltTarget(0, 0);
    scheduleFrame();
  }

  function goToSpread(target) {
    target = Math.max(0, Math.min(MAX_SPREAD, target));
    const current = pendingSettle ? pendingSettle.targetSpread : settledSpread;
    if (target === current && !pendingSettle) return;

    if (typeof hideLinkPreview === 'function') hideLinkPreview(true);
    interacted = true;
    px.stop();
    py.stop();
    shift.stop();
    pendingSettle = null;

    if (target > current) {
      // Curl forward from current spread (or jump cleanly if multi-step)
      if (target - current > 1) {
        settledSpread = target - 1;
        mountSheet(settledSpread);
        shift.set(settledSpread > 0 ? 0 : -W / 2);
      } else {
        settledSpread = current;
        mountSheet(settledSpread);
      }
      px.set(W);
      py.set(H);
      renderFold();
      settleSheet(true, true);
    } else {
      // Curl backward from target+1 to target
      settledSpread = target + 1;
      mountSheet(target);
      shift.set(-W / 2 * (settledSpread === 0 ? 1 : 0));
      px.set(-W);
      py.set(H);
      renderFold();
      settleSheet(false, true);
    }
  }

  /* ── Auto Corner-Peek Hint when scrolled into view ── */
  if (!reduce && 'IntersectionObserver' in window) {
    let peekDone = false;
    const peekObserver = new IntersectionObserver(entries => {
      if (peekDone || !entries.some(e => e.isIntersecting)) return;
      peekDone = true;
      peekObserver.disconnect();
      setTimeout(() => {
        if (interacted || settledSpread !== 0) return;
        px.animateTo([W, HINT[0], HINT[0], W], { duration: 1.6, times: [0, 0.3, 0.6, 1], ease: EASE_IN_OUT });
        py.animateTo([H, HINT[1], HINT[1], H], { duration: 1.6, times: [0, 0.3, 0.6, 1], ease: EASE_IN_OUT });
        scheduleFrame();
      }, 450);
    }, { threshold: 0.35 });
    peekObserver.observe(slotEl);
  }

  /* ── Pointer & Keyboard Interactions ── */
  function localStageX(clientX) {
    const r = stage.getBoundingClientRect();
    const scale = r.width / (W * 2);
    return { x: (clientX - r.left) / scale - W, scale }; // relative to spine (0 = center spine)
  }

  stage.addEventListener('pointerdown', event => {
    if (event.target && event.target.closest && event.target.closest('[data-cassette-interactive]')) return;
    if (typeof hideLinkPreview === 'function') hideLinkPreview(true);
    interacted = true;
    const { x: spineX, scale } = localStageX(event.clientX);

    if (pendingSettle) {
      // Catch mid-flight turn seamlessly on the same sheet
      const wasOpen = settledSpread > activeBase;
      pendingSettle = null;
      const [x, y] = constrain(px.get(), py.get());
      px.stop();
      py.stop();
      px.set(x);
      py.set(y);
      renderFold();
      stage.setPointerCapture(event.pointerId);
      drag = {
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        origin: [x, y],
        scale,
        startOpen: wasOpen,
        moved: true
      };
      updateTiltTarget();
      return;
    }

    if (settledSpread === 0) {
      // Closed cover sits centered on stage (-W/2 .. +W/2)
      if (Math.abs(spineX) > W / 2 + 12) return;
      mountSheet(0);
      const [x, y] = constrain(px.get(), py.get());
      px.stop();
      py.stop();
      px.set(x);
      py.set(y);
      renderFold();
      stage.setPointerCapture(event.pointerId);
      drag = {
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        origin: [x, y],
        scale,
        startOpen: false,
        moved: false
      };
      updateTiltTarget();
      return;
    }

    // Open spread: left half turns previous sheet back; right half turns current sheet forward
    if (spineX < 0) {
      const prevBase = settledSpread - 1;
      mountSheet(prevBase);
      px.stop();
      py.stop();
      px.set(-W);
      py.set(H);
      renderFold();
      stage.setPointerCapture(event.pointerId);
      drag = {
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        origin: [-W, H],
        scale,
        startOpen: true,
        moved: false
      };
      updateTiltTarget();
    } else if (settledSpread < MAX_SPREAD) {
      mountSheet(settledSpread);
      const [x, y] = constrain(px.get(), py.get());
      px.stop();
      py.stop();
      px.set(x);
      py.set(y);
      renderFold();
      stage.setPointerCapture(event.pointerId);
      drag = {
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        origin: [x, y],
        scale,
        startOpen: false,
        moved: false
      };
      updateTiltTarget();
    }
  });

  stage.addEventListener('pointermove', event => {
    if (!drag) {
      if (event.pointerType === 'mouse' && !pendingSettle) {
        const r = stage.getBoundingClientRect();
        const nx = Math.max(-1, Math.min(1, ((event.clientX - r.left) / r.width) * 2 - 1));
        const ny = Math.max(-1, Math.min(1, ((event.clientY - r.top) / r.height) * 2 - 1));
        updateTiltTarget(nx, ny);

        if (settledSpread < MAX_SPREAD) {
          const { x: spineX } = localStageX(event.clientX);
          const overRightTarget = settledSpread === 0
            ? Math.abs(spineX) <= W / 2
            : spineX >= 0;
          if (overRightTarget) {
            if (Math.hypot(px.get() - HINT[0], py.get() - HINT[1]) > 2) {
              moveCorner(HINT, hintOpts());
            }
          } else if (Math.hypot(px.get() - W, py.get() - H) > 2) {
            moveCorner([W, H], hintOpts());
          }
        }
      }
      return;
    }
    if (drag.pointerId !== event.pointerId) return;
    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    if (!drag.moved && Math.hypot(dx, dy) >= 6) drag.moved = true;
    px.set(drag.origin[0] + dx / drag.scale);
    py.set(drag.origin[1] + dy / drag.scale);
    renderFold();
  });

  const handlePointerUp = event => {
    if (!drag || drag.pointerId !== event.pointerId) return;
    const state = drag;
    drag = null;

    // Clean click/tap (< 6px drag) flips the tapped side cleanly with a lifted curl arc
    if (!state.moved) {
      settleSheet(!state.startOpen, true);
      return;
    }

    const [x] = constrain(px.get(), py.get());
    const openForward = state.startOpen
      ? x < -W * OPEN_THRESHOLD
      : x < W * OPEN_THRESHOLD;
    settleSheet(openForward, false);
  };

  stage.addEventListener('pointerup', handlePointerUp);
  stage.addEventListener('pointercancel', handlePointerUp);

  stage.addEventListener('pointerleave', event => {
    if (event.pointerType !== 'mouse' || drag || pendingSettle) return;
    updateTiltTarget(0, 0);
    if (settledSpread < MAX_SPREAD) moveCorner([W, H], hintOpts());
  });

  stage.addEventListener('keydown', event => {
    if (event.target && event.target.closest && event.target.closest('[data-cassette-interactive]')) return;
    if (event.key === 'ArrowLeft' || event.key === 'Enter' || event.key === ' ') {
      const cur = pendingSettle ? pendingSettle.targetSpread : settledSpread;
      if (event.key === 'ArrowLeft') {
        if (cur < MAX_SPREAD) goToSpread(cur + 1);
      } else {
        goToSpread(cur < MAX_SPREAD ? cur + 1 : 0);
      }
    } else if (event.key === 'ArrowRight') {
      const cur = pendingSettle ? pendingSettle.targetSpread : settledSpread;
      if (cur > 0) goToSpread(cur - 1);
    } else {
      return;
    }
    interacted = true;
    event.preventDefault();
  });

  if (btnPrev) btnPrev.addEventListener('click', () => {
    const cur = pendingSettle ? pendingSettle.targetSpread : settledSpread;
    if (cur > 0) goToSpread(cur - 1);
  });
  if (btnNext) btnNext.addEventListener('click', () => {
    const cur = pendingSettle ? pendingSettle.targetSpread : settledSpread;
    if (cur < MAX_SPREAD) goToSpread(cur + 1);
  });
  pillEls.forEach(btn => {
    btn.addEventListener('click', () => goToSpread(Number(btn.dataset.spread)));
  });

  /* ── Persistent Cassette Audio Controller + Iconic 80s Intro Loop ── */
  function createTapeWavUrl() {
    const sampleRate = 22050;
    const beat = 60 / 113; // ~113 BPM
    const N = {
      F4: 349.23, G4: 392.00, A4: 440.00, Bb4: 466.16, C5: 523.25, D5: 587.33,
      C4: 261.63, D4: 293.66, E4: 329.63,
      Bb2: 116.54, C3: 130.81, A2: 110.00, D3: 146.83, F2: 87.31
    };
    // 2-beat LinnDrum fill -> 16-beat iconic synth-brass intro -> 16-beat chorus hook
    const score = [
      // Beats 0..2: drum roll pickup (no pitched lead, handled in drum pass)
      [0.0, 2.0, 0, 0],
      // Intro Phrase 1 (beats 2..10): Bbmaj7 -> C -> Am7 -> Dm7
      [2.0, 0.25, N.F4, N.Bb2], [2.25, 0.25, N.G4, N.Bb2], [2.5, 0.25, N.Bb4, N.Bb2], [2.75, 0.25, N.G4, N.Bb2],
      [3.0, 0.75, N.D5, N.Bb2], [3.75, 0.75, N.D5, N.C3], [4.5, 1.5, N.C5, N.C3],
      [6.0, 0.25, N.F4, N.C3], [6.25, 0.25, N.G4, N.C3], [6.5, 0.25, N.Bb4, N.C3], [6.75, 0.25, N.G4, N.C3],
      [7.0, 0.75, N.C5, N.A2], [7.75, 0.75, N.C5, N.A2], [8.5, 0.75, N.Bb4, N.D3], [9.25, 0.25, N.A4, N.D3], [9.5, 0.5, N.G4, N.D3],
      // Intro Phrase 2 (beats 10..18)
      [10.0, 0.25, N.F4, N.Bb2], [10.25, 0.25, N.G4, N.Bb2], [10.5, 0.25, N.Bb4, N.Bb2], [10.75, 0.25, N.G4, N.Bb2],
      [11.0, 1.0, N.Bb4, N.Bb2], [12.0, 0.5, N.C5, N.C3], [12.5, 0.75, N.A4, N.C3], [13.25, 0.25, N.G4, N.C3], [13.5, 0.5, N.F4, N.C3],
      [14.0, 0.5, N.F4, N.F2], [14.5, 0.75, N.C5, N.C3], [15.25, 2.75, N.Bb4, N.D3],
      // Chorus hook (beats 18..34)
      [18.0, 0.25, N.C4, N.Bb2], [18.25, 0.25, N.D4, N.Bb2], [18.5, 0.25, N.F4, N.Bb2], [18.75, 0.25, N.D4, N.Bb2],
      [19.0, 0.75, N.A4, N.Bb2], [19.75, 0.75, N.A4, N.C3], [20.5, 1.5, N.G4, N.C3],
      [22.0, 0.25, N.C4, N.C3], [22.25, 0.25, N.D4, N.C3], [22.5, 0.25, N.F4, N.C3], [22.75, 0.25, N.D4, N.C3],
      [23.0, 0.75, N.G4, N.A2], [23.75, 0.75, N.G4, N.A2], [24.5, 0.75, N.F4, N.D3], [25.25, 0.25, N.E4, N.D3], [25.5, 0.5, N.D4, N.D3],
      [26.0, 0.25, N.C4, N.Bb2], [26.25, 0.25, N.D4, N.Bb2], [26.5, 0.25, N.F4, N.Bb2], [26.75, 0.25, N.D4, N.Bb2],
      [27.0, 1.0, N.F4, N.Bb2], [28.0, 0.5, N.G4, N.C3], [28.5, 0.75, N.E4, N.C3], [29.25, 0.25, N.D4, N.C3], [29.5, 0.5, N.C4, N.C3],
      [30.0, 0.5, N.C4, N.F2], [30.5, 0.75, N.G4, N.C3], [31.25, 2.75, N.F4, N.D3]
    ];
    const totalBeats = 34;
    const durationSec = totalBeats * beat;
    const totalSamples = Math.round(sampleRate * durationSec);
    const buffer = new ArrayBuffer(44 + totalSamples * 2);
    const view = new DataView(buffer);
    const writeStr = (offset, str) => {
      for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
    };
    writeStr(0, 'RIFF');
    view.setUint32(4, 36 + totalSamples * 2, true);
    writeStr(8, 'WAVE');
    writeStr(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    writeStr(36, 'data');
    view.setUint32(40, totalSamples * 2, true);

    let noise = 0.0;
    let seed = 1987;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    let noteIdx = 0;
    for (let i = 0; i < totalSamples; i++) {
      const t = i / sampleRate;
      const b = t / beat;
      while (noteIdx + 1 < score.length && b >= score[noteIdx + 1][0]) noteIdx++;
      const [startB, durB, melF, bassF] = score[noteIdx];
      const localB = b - startB;
      const white = rand() * 2 - 1;

      let sample = 0;
      if (b < 2.0) {
        // Iconic 80s gated tom/snare roll pickup (16th-note cascade into beat 2)
        const hitIdx = Math.floor(b * 4);
        const hitT = ((b * 4) % 1) * (beat / 4);
        const tomFreq = 190 - hitIdx * 14;
        const tom = Math.sin(2 * Math.PI * tomFreq * hitT * Math.exp(-hitT * 8)) * Math.exp(-hitT * 24);
        const snare = white * Math.exp(-hitT * 32) * 0.45;
        sample = (tom * 0.45 + snare) * 0.65;
      } else if (melF > 0 && localB >= 0 && localB < durB) {
        const localT = localB * beat;
        const env = Math.min(1, localT / 0.016) * Math.exp(-localT * 2.1) * Math.min(1, (durB * beat - localT) / 0.025);
        // Bright 80s synth-brass lead
        const ph = 2 * Math.PI * melF * t;
        const lead = Math.sin(ph + Math.sin(ph * 2) * 0.5) * 0.68 + Math.sin(ph * 3) * 0.16;
        // 8th-note bass pulse + subtle backbeat snare
        const eighth = (b * 2) % 1;
        const bassEnv = Math.exp(-eighth * 3.8);
        const bph = 2 * Math.PI * bassF * t;
        const bass = (Math.sin(bph) * 0.72 + Math.sin(bph * 2) * 0.28) * bassEnv;
        const beatMod = (b - 2) % 2;
        const snare = beatMod >= 1 && beatMod < 1.15 ? white * Math.exp(-(beatMod - 1) * 18) * 0.14 : 0;
        sample = lead * env * 0.34 + bass * 0.22 + snare;
      }

      // Subtle analog tape hiss
      noise = noise * 0.9 + white * 0.1;
      sample += noise * 0.014;

      const loopFade = Math.min(1, t / 0.06, (durationSec - t) / 0.08);
      sample = Math.max(-0.95, Math.min(0.95, sample * loopFade));
      view.setInt16(44 + i * 2, Math.round(sample * 32767), true);
    }

    return URL.createObjectURL(new Blob([buffer], { type: 'audio/wav' }));
  }

  const cassette = (() => {
    const audio = new Audio();
    audio.preload = 'metadata';
    audio.loop = CASSETTE_CONFIG.loop;
    const defaultVol = Number.isFinite(CASSETTE_CONFIG.initialVolume)
      ? Math.min(Math.max(CASSETTE_CONFIG.initialVolume, 0), 1)
      : 0.78;
    audio.volume = defaultVol;
    let prevVol = defaultVol || 0.78;
    let duration = 24;
    let uiTime = 0;
    let isPlaying = false;
    let rewindRaf = 0;
    let playRaf = 0;
    let resumeAfterRewind = false;
    let resumeAfterScrub = false;
    let lastError = '';
    let lastRenderedPlaying = null;
    let lastRenderedMuted = null;
    let els = null;
    let objectUrl = null;

    if (CASSETTE_CONFIG.audioSrc) {
      audio.src = CASSETTE_CONFIG.audioSrc;
    } else {
      objectUrl = createTapeWavUrl();
      audio.src = objectUrl;
    }

    const fmt = secs => {
      if (!Number.isFinite(secs) || secs < 0) return '0:00';
      const m = Math.floor(secs / 60);
      const s = Math.floor(secs % 60);
      return `${m}:${String(s).padStart(2, '0')}`;
    };

    const easeInOutCubic = p => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);

    function paint() {
      if (!els) return;
      const d = duration > 0 ? duration : 0;
      const t = Math.min(Math.max(uiTime, 0), d || uiTime);
      const progress = d > 0 ? t / d : 0;
      els.shell.style.setProperty('--reel-rotation', `${(t * 300) % 360}deg`);
      els.shell.style.setProperty('--left-tape-scale', `${(1 - progress * 0.4).toFixed(4)}`);
      els.shell.style.setProperty('--right-tape-scale', `${(0.6 + progress * 0.4).toFixed(4)}`);
      els.shell.style.setProperty('--seek-pct', `${(progress * 100).toFixed(2)}%`);
      if (els.seek) {
        els.seek.disabled = d <= 0;
        els.seek.value = String(progress);
        els.seek.setAttribute('aria-valuetext', `${fmt(t)} of ${fmt(d)}`);
      }
      if (els.elapsed) els.elapsed.textContent = fmt(t);
      if (els.duration) els.duration.textContent = fmt(d);
      if (els.playBtn && lastRenderedPlaying !== isPlaying) {
        lastRenderedPlaying = isPlaying;
        els.playBtn.innerHTML = isPlaying ? ICON_PAUSE : ICON_PLAY;
        els.playBtn.setAttribute('aria-label', isPlaying ? `Pause ${CASSETTE_CONFIG.trackTitle}` : `Play ${CASSETTE_CONFIG.trackTitle}`);
      }
      if (els.rewindBtn) els.rewindBtn.disabled = t <= 0;
      if (els.muteBtn) {
        const muted = audio.volume === 0;
        if (lastRenderedMuted !== muted) {
          lastRenderedMuted = muted;
          els.muteBtn.innerHTML = muted ? ICON_VOL_OFF : ICON_VOL_ON;
          els.muteBtn.setAttribute('aria-label', muted ? 'Unmute' : 'Mute');
        }
      }
      if (els.error) els.error.textContent = lastError;
    }

    function stopPlayLoop() {
      if (playRaf) {
        cancelAnimationFrame(playRaf);
        playRaf = 0;
      }
    }

    function startPlayLoop() {
      stopPlayLoop();
      const tick = () => {
        if (!isPlaying || audio.paused) {
          playRaf = 0;
          return;
        }
        uiTime = audio.currentTime;
        paint();
        playRaf = requestAnimationFrame(tick);
      };
      playRaf = requestAnimationFrame(tick);
    }

    function cancelRewind() {
      if (!rewindRaf) return;
      cancelAnimationFrame(rewindRaf);
      rewindRaf = 0;
      resumeAfterRewind = false;
      audio.currentTime = uiTime;
      paint();
    }

    async function togglePlay() {
      cancelRewind();
      if (audio.paused) {
        try {
          lastError = '';
          await audio.play();
        } catch {
          isPlaying = false;
          lastError = 'Playback could not start. Check audio source.';
          paint();
        }
      } else {
        audio.pause();
      }
    }

    function restart() {
      if (rewindRaf) {
        cancelAnimationFrame(rewindRaf);
        rewindRaf = 0;
      }
      resumeAfterRewind = resumeAfterRewind || !audio.paused;
      if (!audio.paused) audio.pause();
      const from = uiTime;
      const finish = () => {
        rewindRaf = 0;
        audio.currentTime = 0;
        uiTime = 0;
        paint();
        const shouldResume = resumeAfterRewind;
        resumeAfterRewind = false;
        if (shouldResume) {
          audio.play().catch(() => {
            isPlaying = false;
            lastError = 'Could not resume after restart.';
            paint();
          });
        }
      };
      if (from <= 0 || reduce) {
        finish();
        return;
      }
      const dist = duration > 0 ? Math.min(Math.max(from / duration, 0), 1) : 1;
      const ms = 220 + (1000 - 220) * dist;
      const t0 = performance.now();
      const step = now => {
        const p = Math.min((now - t0) / ms, 1);
        uiTime = from * (1 - easeInOutCubic(p));
        paint();
        if (p < 1) {
          rewindRaf = requestAnimationFrame(step);
        } else {
          finish();
        }
      };
      rewindRaf = requestAnimationFrame(step);
    }

    function toggleMute() {
      if (audio.volume === 0) {
        audio.volume = prevVol || 0.78;
      } else {
        prevVol = audio.volume;
        audio.volume = 0;
      }
      paint();
    }

    function handleSeekStart() {
      cancelRewind();
      resumeAfterScrub = !audio.paused;
      if (!audio.paused) audio.pause();
    }

    function handleSeekInput(e) {
      cancelRewind();
      const pct = Number(e.target.value);
      const next = Math.min(Math.max(pct, 0), 1) * duration;
      audio.currentTime = next;
      uiTime = next;
      paint();
    }

    async function handleSeekEnd() {
      const shouldResume = resumeAfterScrub;
      resumeAfterScrub = false;
      if (!shouldResume) return;
      try {
        await audio.play();
      } catch {
        isPlaying = false;
        lastError = 'Playback could not resume after seeking.';
        paint();
      }
    }

    audio.addEventListener('loadedmetadata', () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) duration = audio.duration;
      lastError = '';
      paint();
    });
    audio.addEventListener('durationchange', () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) duration = audio.duration;
      paint();
    });
    audio.addEventListener('play', () => {
      isPlaying = true;
      lastError = '';
      paint();
      startPlayLoop();
    });
    audio.addEventListener('pause', () => {
      isPlaying = false;
      stopPlayLoop();
      paint();
    });
    audio.addEventListener('ended', () => {
      isPlaying = false;
      stopPlayLoop();
      paint();
    });
    audio.addEventListener('timeupdate', () => {
      if (!rewindRaf) {
        uiTime = audio.currentTime;
        paint();
      }
    });
    audio.addEventListener('error', () => {
      isPlaying = false;
      stopPlayLoop();
      lastError = 'This audio track could not be loaded.';
      paint();
    });

    window.addEventListener('beforeunload', () => {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    });

    return {
      bind(root) {
        const shell = root.querySelector('[data-cassette-shell]');
        if (!shell) {
          els = null;
          return;
        }
        lastRenderedPlaying = null;
        lastRenderedMuted = null;
        els = {
          shell,
          seek: root.querySelector('[data-cassette-seek]'),
          elapsed: root.querySelector('[data-cassette-elapsed]'),
          duration: root.querySelector('[data-cassette-duration]'),
          playBtn: root.querySelector('[data-cassette-action="play"]'),
          rewindBtn: root.querySelector('[data-cassette-action="rewind"]'),
          muteBtn: root.querySelector('[data-cassette-action="mute"]'),
          error: root.querySelector('[data-cassette-error]')
        };
        if (els.playBtn) els.playBtn.addEventListener('click', togglePlay);
        if (els.rewindBtn) els.rewindBtn.addEventListener('click', restart);
        if (els.muteBtn) els.muteBtn.addEventListener('click', toggleMute);
        if (els.seek) {
          els.seek.addEventListener('pointerdown', handleSeekStart);
          els.seek.addEventListener('input', handleSeekInput);
          els.seek.addEventListener('pointerup', handleSeekEnd);
          els.seek.addEventListener('pointercancel', handleSeekEnd);
          els.seek.addEventListener('change', handleSeekEnd);
        }
        paint();
      },
      unbind() {
        els = null;
      }
    };
  })();

  /* Initial closed paint & responsive metrics */
  syncBookMetrics(false);
  mountSheet(0);
  updateStackDepth(0);
  px.set(W);
  py.set(H);
  shift.set(-W / 2);
  renderShift(shift.get());
  renderTilt();
  renderFold();
  syncUI(0);
  async function syncBasaDownloads() {
    try {
      const res = await fetch('https://img.shields.io/pepy/dt/basa.json', { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      const raw = (data && (data.value || data.message)) ? String(data.value || data.message).trim() : '';
      if (!raw) return;
      const formatted = raw.replace(/([a-z])$/i, m => m.toUpperCase());
      SHEETS.forEach(sheet => {
        if (sheet.back) {
          sheet.back = sheet.back.replace(/(<span class="basa-dl-count">)[^<]*(<\/span>)/g, (_, open, close) => open + formatted + close);
        }
        if (sheet.front) {
          sheet.front = sheet.front.replace(/(<span class="basa-dl-count">)[^<]*(<\/span>)/g, (_, open, close) => open + formatted + close);
        }
      });
      document.querySelectorAll('.basa-dl-count').forEach(el => {
        el.textContent = formatted;
      });
    } catch {
    }
  }
  syncBasaDownloads();

  /* ── Hover Image Preview Portal (LinkPreview spring physics) ── */
  const lpPortal = document.createElement('div');
  lpPortal.className = 'lp-portal';
  lpPortal.setAttribute('aria-hidden', 'true');
  lpPortal.innerHTML = '<div class="lp-card"><img class="lp-img" alt=""></div>';
  document.body.appendChild(lpPortal);
  const lpImgEl = lpPortal.querySelector('.lp-img');

  const lpProgress = new MotionVal(0, () => {});
  const lpOffsetX = new MotionVal(0, () => {});
  const lpPopOpts = () => (reduce ? { duration: 0.01, ease: EASE_OUT } : { type: 'spring', stiffness: 260, damping: 20 });
  const lpFollowOpts = () => (reduce ? { duration: 0.01, ease: EASE_OUT } : { type: 'spring', stiffness: 100, damping: 15 });

  let lpActiveTrigger = null;
  let lpOpenTimer = 0;
  let lpCloseTimer = 0;
  let lpRaf = 0;
  let lpAnchorX = 0;
  let lpAnchorY = 0;

  function renderLinkPreview() {
    const p = Math.max(0, Math.min(1, lpProgress.get()));
    const scale = 0.6 + 0.4 * p;
    const yOff = (1 - p) * 16;
    const xShift = lpOffsetX.get();
    lpPortal.classList.toggle('is-visible', p > 0.01 || lpActiveTrigger !== null);
    lpPortal.style.opacity = p.toFixed(3);
    lpPortal.style.transform = `translate3d(${(lpAnchorX + xShift).toFixed(2)}px, ${(lpAnchorY + yOff).toFixed(2)}px, 0) translate(-50%, -100%) scale(${scale.toFixed(4)})`;
  }

  function stepLinkPreview(now) {
    lpRaf = 0;
    const a = lpProgress.step(now);
    const b = lpOffsetX.step(now);
    renderLinkPreview();
    if (a || b) lpRaf = requestAnimationFrame(stepLinkPreview);
  }

  function scheduleLinkPreview() {
    if (!lpRaf) lpRaf = requestAnimationFrame(stepLinkPreview);
  }

  function updateLinkAnchor(trigger) {
    const r = trigger.getBoundingClientRect();
    lpAnchorX = Math.max(152, Math.min(window.innerWidth - 152, r.left + r.width / 2));
    lpAnchorY = Math.max(238, r.top - 10);
  }

  function showLinkPreview(trigger) {
    clearTimeout(lpCloseTimer);
    lpActiveTrigger = trigger;
    const src = trigger.dataset.preview;
    if (!src) return;
    if (lpImgEl.getAttribute('src') !== src) {
      lpImgEl.src = src;
      lpImgEl.alt = trigger.dataset.previewAlt || '';
    }
    updateLinkAnchor(trigger);
    lpOffsetX.animateTo(0, lpFollowOpts());
    lpProgress.animateTo(1, lpPopOpts());
    scheduleLinkPreview();
  }

  function hideLinkPreview(immediate = false) {
    clearTimeout(lpOpenTimer);
    clearTimeout(lpCloseTimer);
    lpActiveTrigger = null;
    if (immediate || reduce) {
      lpProgress.stop();
      lpOffsetX.stop();
      lpProgress.set(0);
      lpOffsetX.set(0);
      renderLinkPreview();
      return;
    }
    lpProgress.animateTo(0, { duration: 0.16, ease: EASE_OUT });
    lpOffsetX.animateTo(0, lpFollowOpts());
    scheduleLinkPreview();
  }

  stage.addEventListener('mouseover', e => {
    if (drag) return;
    const trigger = e.target && e.target.closest && e.target.closest('.lp-trigger');
    if (!trigger) return;
    clearTimeout(lpCloseTimer);
    if (lpActiveTrigger === trigger) return;
    clearTimeout(lpOpenTimer);
    if (lpActiveTrigger) {
      showLinkPreview(trigger);
    } else {
      lpOpenTimer = setTimeout(() => showLinkPreview(trigger), 50);
    }
  });

  stage.addEventListener('mousemove', e => {
    if (!lpActiveTrigger || drag) return;
    const r = lpActiveTrigger.getBoundingClientRect();
    const offsetFromCenter = Math.max(-42, Math.min(42, (e.clientX - r.left - r.width / 2) / 2));
    lpOffsetX.animateTo(offsetFromCenter, lpFollowOpts());
    scheduleLinkPreview();
  });

  stage.addEventListener('mouseout', e => {
    const trigger = e.target && e.target.closest && e.target.closest('.lp-trigger');
    if (!trigger) return;
    const nextTrigger = e.relatedTarget && e.relatedTarget.closest && e.relatedTarget.closest('.lp-trigger');
    if (nextTrigger === trigger) return;
    clearTimeout(lpOpenTimer);
    clearTimeout(lpCloseTimer);
    lpCloseTimer = setTimeout(() => hideLinkPreview(false), 100);
  });

  stage.addEventListener('focusin', e => {
    const trigger = e.target && e.target.closest && e.target.closest('.lp-trigger');
    if (trigger) showLinkPreview(trigger);
  });

  stage.addEventListener('focusout', e => {
    const trigger = e.target && e.target.closest && e.target.closest('.lp-trigger');
    if (trigger) {
      clearTimeout(lpCloseTimer);
      lpCloseTimer = setTimeout(() => hideLinkPreview(false), 100);
    }
  });

  window.addEventListener('scroll', () => {
    if (lpActiveTrigger) {
      updateLinkAnchor(lpActiveTrigger);
      renderLinkPreview();
    }
  }, { passive: true });

  // Preload all WebP preview images quietly so hover reveals are instant
  setTimeout(() => {
    [
      'unsri.webp', 'appledeveloperacademy.webp', 'indonesia.webp', 'lego.webp', 'minecraft.webp',
      'telkomsel.webp', 'bulog.webp', 'flyrank.webp', 'indonesianext.webp',
      'rdr.webp', 'tsushima.webp', 'silenthill2.webp', 'prestige.webp', 'zodiac.webp', 'whiplash.webp'
    ].forEach(name => {
      const img = new Image();
      img.src = `assets/about/${name}`;
    });
  }, 400);

  window.addEventListener('resize', () => syncBookMetrics(true));
})();