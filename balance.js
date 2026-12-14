/**
 * Balance: a precision mechanical beam scale with four graduated calibration
 * weights resting in a stepped front tray. Hovering a weight lifts it from
 * its bay and tips the beam proportionally on a 700ms ease-out curve.
 */
const {
  Cam, facing, fit, hull, mk, open, place, pointer, poly,
  prism, proj, put, rad, reflect, register, ringAt, rings, rrect, run, seg,
  solid, tdone, tset, tween, tval, unproj, disposer,
} = HL;

const WXS = [22, 43, 64, 85], WH = [10, 13, 17, 21];
const VALS = ["w1 +0.18", "w2 +0.34", "w3 +0.58", "w4 +0.86"];
const BIAS = [-0.45, 0.25, 0.65, 1.0], REST_TILT = -6;
const FUL_X = 54, FUL_Y = 22, FUL_H = 52, BEAM_Z = 56, PAN_Z = 18;
const PAN_L = 16, PAN_R = 92, TRAY_Y0 = 40, TRAY_Y1 = 58, TRAY_Z = 4;

function makeWeight(P, front, cx, cy, z0, h) {
  const foot = rrect(cx - 6, cy - 6, cx + 6, cy + 6, 2.2, 5);
  const top = rrect(cx - 4.4, cy - 4.4, cx + 4.4, cy + 4.4, 1.8, 5);
  const inner = rrect(cx - 3.0, cy - 3.0, cx + 3.0, cy + 3.0, 1.1, 5);
  return {
    sil: poly(hull(ringAt(P, foot, z0).concat(ringAt(P, top, z0 + h)))),
    crease: open(ringAt(P, run(inner, front), z0 + h)),
    collar: open(ringAt(P, run(top, front), z0 + h - 2.6)),
    topZ: z0 + h,
  };
}

function beamPaths(P, deg) {
  const s = Math.sin(rad(deg)), c = Math.cos(rad(deg));
  const pt = (dx, dy, dz) => P(FUL_X + dx * c - dz * s, FUL_Y + dy, BEAM_Z + dx * s + dz * c);
  const hw = 39, ht = 2.2;
  return {
    bar: poly([pt(-hw, -2.2, ht), pt(hw, -2.2, ht), pt(hw, 2.2, ht), pt(hw, 2.2, -ht), pt(-hw, 2.2, -ht), pt(-hw, -2.2, -ht)]),
    needle: seg(pt(0, 0, -ht), pt(0, 0, -18)),
    pivot: poly(ringAt(P, rrect(FUL_X - 3.2, FUL_Y - 1.5, FUL_X + 3.2, FUL_Y + 1.5, 1.2, 5), BEAM_Z)),
    lx: FUL_X + (PAN_L - FUL_X) * c, lz: BEAM_Z + (PAN_L - FUL_X) * s,
    rx: FUL_X + (PAN_R - FUL_X) * c, rz: BEAM_Z + (PAN_R - FUL_X) * s,
  };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let maxTilt = value;
  const C = Cam(45, 0.5, 1.72);
  fit(C, [[-2, 4, -8], [110, 66, -8], [110, 4, -8], [-2, 66, -8], [8, 14, BEAM_Z + 20], [100, 30, BEAM_Z + 20]], 200, 166);

  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  const [br, bi] = rings(2, 8, 106, 62, 6, 1.8);
  put(solid(g), prism(P, front, br, bi, -8, 0));
  reflect(svg, g, P, front, br, -8, 14);

  const lCables = mk("path", { class: "dash lo" }, g), lPan = solid(g), lSpec = solid(g);
  const [lpr, lpi] = rings(PAN_L - 9, FUL_Y - 9, PAN_L + 9, FUL_Y + 9, 4, 1.3);
  const [lsr, lsi] = rings(PAN_L - 4.5, FUL_Y - 4.5, PAN_L + 4.5, FUL_Y + 4.5, 1.8, 0.7);

  const ful = solid(g);
  const ff = rrect(FUL_X - 10, FUL_Y - 8, FUL_X + 10, FUL_Y + 8, 3, 5);
  const fm = rrect(FUL_X - 4.5, FUL_Y - 4.5, FUL_X + 4.5, FUL_Y + 4.5, 1.8, 5);
  const fc = rrect(FUL_X - 3, FUL_Y - 3, FUL_X + 3, FUL_Y + 3, 1.2, 5);
  put(ful, { sil: poly(hull(ringAt(P, ff, 0).concat(ringAt(P, fm, FUL_H)))), crease: open(ringAt(P, run(fc, front), FUL_H)) });
  const indexMark = mk("path", { d: seg(P(FUL_X - 4, FUL_Y + 4, 16), P(FUL_X + 4, FUL_Y + 4, 16)), class: "nf hi" }, g);

  const rCables = mk("path", { class: "dash lo" }, g), rPan = solid(g);
  const [rpr, rpi] = rings(PAN_R - 9, FUL_Y - 9, PAN_R + 9, FUL_Y + 9, 4, 1.3);

  const beamGrp = mk("g", {}, g);
  const beamBar = mk("path", { class: "sil" }, beamGrp);
  const beamNeedle = mk("path", { class: "nf" }, beamGrp);
  const beamPivot = mk("path", {}, beamGrp);

  const [tr, ti] = rings(10, TRAY_Y0, 98, TRAY_Y1, 4.5, 1.5);
  put(solid(g), prism(P, front, tr, ti, 0, TRAY_Z));

  const weights = WXS.map((wx, i) => {
    mk("path", { d: poly(ringAt(P, rrect(wx - 7, 43, wx + 7, 55, 2.4, 4), TRAY_Z + 0.1)), class: "dash lo" }, g);
    const s = solid(g), collar = mk("path", { class: "nf lo" }, s.g);
    const dots = Array.from({ length: i + 1 }, () => mk("circle", { r: 0.95, class: "dot off" }, s.g));
    return { wx, h: WH[i], s, collar, dots, lift: tween(0), drawn: NaN };
  });

  const tiltTw = tween(REST_TILT);
  let lastTilt = NaN;

  function drawScene(now) {
    let moving = false;
    const deg = tval(tiltTw, now);
    if (!tdone(tiltTw, now)) moving = true;
    if (deg !== lastTilt) {
      lastTilt = deg;
      const b = beamPaths(P, deg);
      beamBar.setAttribute("d", b.bar);
      beamNeedle.setAttribute("d", b.needle);
      beamPivot.setAttribute("d", b.pivot);
      const lpz = PAN_Z + (b.lz - BEAM_Z), rpz = PAN_Z + (b.rz - BEAM_Z);
      put(lPan, prism(P, front, lpr, lpi, lpz - 2.5, lpz));
      put(lSpec, prism(P, front, lsr, lsi, lpz, lpz + 6));
      lCables.setAttribute("d", seg(P(b.lx, FUL_Y, b.lz), P(PAN_L - 6, FUL_Y - 5, lpz)) + seg(P(b.lx, FUL_Y, b.lz), P(PAN_L + 6, FUL_Y + 5, lpz)));
      put(rPan, prism(P, front, rpr, rpi, rpz - 2.5, rpz));
      rCables.setAttribute("d", seg(P(b.rx, FUL_Y, b.rz), P(PAN_R - 6, FUL_Y - 5, rpz)) + seg(P(b.rx, FUL_Y, b.rz), P(PAN_R + 6, FUL_Y + 5, rpz)));
    }
    weights.forEach((w, i) => {
      const z = tval(w.lift, now);
      if (!tdone(w.lift, now)) moving = true;
      if (z === w.drawn) return;
      w.drawn = z;
      const q = makeWeight(P, front, w.wx, 49, TRAY_Z + z, w.h);
      w.s.sil.setAttribute("d", q.sil);
      w.s.cr.setAttribute("d", q.crease);
      w.collar.setAttribute("d", q.collar);
      w.dots.forEach((dEl, k) => place(dEl, P(w.wx + (k - i / 2) * 2.1, 49, q.topZ)));
    });
    return moving;
  }

  const loop = register(stage, (_dt, now) => drawScene(now));
  bag.add(loop.unregister);
  drawScene(performance.now());

  let act = -1;
  function hit([sx, sy]) {
    const [wx, wy] = unproj(C, sx, sy, TRAY_Z);
    if (wx < 10 || wx > 98 || wy < TRAY_Y0 - 4 || wy > TRAY_Y1 + 4) return -1;
    let best = -1, bestD = 14;
    WXS.forEach((x, i) => { const d = Math.hypot(wx - x, wy - 49); if (d < bestD) { bestD = d; best = i; } });
    return best;
  }

  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    tset(tiltTw, a < 0 ? REST_TILT : BIAS[a] * maxTilt, now, 0);
    weights.forEach((w, i) => {
      tset(w.lift, i === a ? 9 : 0, now, Math.abs(i - from) * 45);
      w.s.sil.classList.toggle("hi", i === a);
      w.dots.forEach((dEl) => { dEl.classList.toggle("m", i === a); dEl.classList.toggle("off", i !== a); });
    });
    rPan.sil.classList.toggle("hi", a >= 0);
    indexMark.classList.toggle("hi", a < 0);
    read.textContent = a < 0 ? "rest" : VALS[a];
    loop.wake();
  }

  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return {
    set: (v) => { maxTilt = v; if (act >= 0) { tset(tiltTw, BIAS[act] * maxTilt, performance.now(), 0); loop.wake(); } },
    destroy: bag.dispose,
  };
}

hairline({
  name: "balance",
  means: "Four graduated weights in a stepped tray; hovering one lifts it and tips the scale.",
  rules: [1, 2, 4, 5, 8, 9],
  range: [8, 14, 22],
  tour: [[144, 194], [195, 219], [221, 232], null],
  mount,
});
