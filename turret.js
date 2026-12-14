/**
 * Turret: a desktop optical inspection rig with a linear specimen rail,
 * rear gantry column, and a stepped focus barrel with an expanding iris collar.
 * Scrubbing across the rail glides the carriage on a damped spring while the
 * focus barrel lowers and opens its aperture toward center lock.
 */
const {
  Cam, clamp, circ, facing, fit, hull, mk, open, place, pointer, poly,
  prism, proj, put, rad, reflect, register, ringAt, rings, rrect, run, seg,
  solid, spring, stepS, unproj, disposer,
} = HL;

const X0 = 14, X1 = 94, CX = 54, CY = 34, REST_X = 28;
const RAIL_Z = 4, BAR_Z = 34;

function cyl(P, front, cx, cy, r, b, z0, z1) {
  const outer = circ(r, 14).map((q) => ({ ...q, u: cx + q.u, v: cy + q.v }));
  const inner = circ(r - b, 14).map((q) => ({ ...q, u: cx + q.u, v: cy + q.v }));
  return {
    sil: poly(hull(ringAt(P, outer, z0).concat(ringAt(P, outer, z1)))),
    crease: open(ringAt(P, run(inner, front), z1)),
  };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let throwLen = value;
  const C = Cam(45, 0.5, 1.72);
  fit(C, [[-2, 4, -8], [110, 66, -8], [110, 4, -8], [-2, 66, -8], [40, 10, 62], [68, 44, 62]], 200, 166);

  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // 1. Base plinth + reflection
  const [br, bi] = rings(2, 8, 106, 62, 6, 1.8);
  put(solid(g), prism(P, front, br, bi, -8, 0));
  reflect(svg, g, P, front, br, -8, 14);

  // 2. Rear gantry column
  const [pr, pi] = rings(46, 11, 62, 21, 3, 1.2);
  put(solid(g), prism(P, front, pr, pi, 0, 56));

  // 3. Linear rail + center optical axis mark
  const [rr, ri] = rings(10, 26, 98, 42, 4, 1.4);
  put(solid(g), prism(P, front, rr, ri, 0, RAIL_Z));
  mk("path", { d: seg(P(X0, CY, RAIL_Z + 0.1), P(X1, CY, RAIL_Z + 0.1)), class: "dash lo" }, g);
  const axisTick = mk("path", { d: seg(P(CX, 27, RAIL_Z + 0.1), P(CX, 41, RAIL_Z + 0.1)), class: "nf hi" }, g);

  // 4. Sliding specimen carriage + target block
  const car = solid(g);
  const spec = solid(g);
  const specDot = mk("circle", { r: 1.1, class: "dot off" }, spec.g);

  // 5. Optical cone guides (painted before overhead turret)
  const cone = mk("path", { class: "dash lo" }, g);

  // 6. Cantilever arm + stepped focus barrel + iris blades
  const [ar, ai] = rings(48, 15, 60, 38, 3, 1.1);
  put(solid(g), prism(P, front, ar, ai, 50, 56));
  const barrelTop = solid(g);
  const barrelMid = solid(g);
  const irisRing = mk("path", { class: "nf lo" }, g);
  const blades = Array.from({ length: 6 }, () => mk("path", { class: "nf lo" }, g));

  const sxSp = spring(REST_X, { k: 100, c: 18, m: 1 });
  let drawnX = NaN, drawnThrow = NaN;

  function drawScene(sx) {
    // Carriage + specimen
    const [cr, ci] = rings(sx - 9, CY - 6.5, sx + 9, CY + 6.5, 2.5, 1.1);
    put(car, prism(P, front, cr, ci, RAIL_Z, RAIL_Z + 4.5));
    const [sr, si] = rings(sx - 4.5, CY - 4.5, sx + 4.5, CY + 4.5, 1.6, 0.8);
    put(spec, prism(P, front, sr, si, RAIL_Z + 4.5, RAIL_Z + 11));
    place(specDot, P(sx, CY, RAIL_Z + 11));

    // Focus factor: 1.0 when centered under turret, falls off smoothly toward rail ends
    const dist = Math.abs(sx - CX);
    const focus = Math.exp(-((dist / 20) ** 2));
    const drop = focus * (throwLen * 0.55);
    const bz = BAR_Z - drop;

    put(barrelTop, cyl(P, front, CX, CY, 10.5, 1.5, bz + 8, 50));
    put(barrelMid, cyl(P, front, CX, CY, 8.2, 1.3, bz, bz + 8.5));

    // Iris opening radius expands with focus
    const ir = 2.2 + focus * (2.6 + throwLen * 0.08);
    const iring = circ(ir + 1.4, 14).map((q) => P(CX + q.u, CY + q.v, bz));
    irisRing.setAttribute("d", poly(iring));

    // 6 tangential iris blade creases
    for (let k = 0; k < 6; k++) {
      const a0 = rad(k * 60 + focus * 32);
      const a1 = a0 + rad(46);
      blades[k].setAttribute("d", seg(
        P(CX + Math.cos(a0) * 6.8, CY + Math.sin(a0) * 6.8, bz - 0.1),
        P(CX + Math.cos(a1) * ir, CY + Math.sin(a1) * ir, bz - 0.1)
      ));
    }

    cone.setAttribute("d", [
      seg(P(CX - 5, CY - 3, bz), P(sx - 4, CY - 3, RAIL_Z + 11)),
      seg(P(CX + 5, CY + 3, bz), P(sx + 4, CY + 3, RAIL_Z + 11)),
    ].join(""));
  }

  const loop = register(stage, (dt) => {
    const moving = stepS(sxSp, dt);
    if (sxSp.x !== drawnX || throwLen !== drawnThrow) {
      drawnX = sxSp.x;
      drawnThrow = throwLen;
      drawScene(drawnX);
    }
    return moving;
  });
  bag.add(loop.unregister);
  drawScene(REST_X);

  let active = false;
  function updateTarget(x) {
    if (x === null) {
      active = false;
      sxSp.t = REST_X;
      spec.sil.classList.remove("hi");
      barrelMid.sil.classList.remove("hi");
      axisTick.classList.add("hi");
      specDot.classList.replace("m", "off");
      read.textContent = "rest";
    } else {
      active = true;
      sxSp.t = clamp(x, X0, X1);
      const focus = Math.exp(-((Math.abs(sxSp.t - CX) / 20) ** 2));
      const locked = focus > 0.78;
      spec.sil.classList.toggle("hi", !locked);
      barrelMid.sil.classList.toggle("hi", locked);
      axisTick.classList.remove("hi");
      specDot.classList.toggle("m", locked);
      specDot.classList.toggle("off", !locked);
      read.textContent = "focus " + focus.toFixed(2);
    }
    loop.wake();
  }

  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const [wx, wy] = unproj(C, sx, sy, RAIL_Z);
      if (wx < 6 || wx > 102 || wy < 16 || wy > 54) updateTarget(null);
      else updateTarget(wx);
    },
    leave: () => updateTarget(null),
  }));
  bag.add(() => svg.replaceChildren());

  return {
    set: (v) => { throwLen = v; if (active) drawScene(sxSp.x); loop.wake(); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "turret",
  means: "An optical inspection turret over a sliding rail; hovering scrubs the stage into focus.",
  rules: [1, 3, 4, 5, 6, 8, 9],
  range: [6, 12, 18],
  tour: [[155, 162], [201, 185], [247, 208], null],
  mount,
});
