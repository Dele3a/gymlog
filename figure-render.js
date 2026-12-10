/* GYMLOG figure renderer.
 * Draws an exercise figure as flat SVG (a female or male build, equipment, the target muscle)
 * from a pose file in the open-exercise-figures format: angles per body segment, key poses,
 * an anchor joint and the equipment around the body. Pose data: github.com/AbanoubAmir/open-exercise-figures
 * (CC0) plus GYMLOG's own poses. This drawing code is GYMLOG's own.
 *
 *   GymlogFigure.svg(fig, {build:'female', pose:0})   -> '<svg …>' of one key pose
 *   GymlogFigure.play(element, fig, {build:'female'}) -> draws into element and loops the poses; returns {stop}
 */
(function (root) {
  'use strict';
  var LEN = {torso: 0.52, neck: 0.10, upperArm: 0.30, forearm: 0.25, hand: 0.09, thigh: 0.44, shin: 0.43, foot: 0.17};
  var HEAD_R = 0.112, SHOULDER_HALF = 0.17, HIP_HALF = 0.09;
  var MOVE_S = 0.95, HOLD_S = 0.32;
  var Q = 1; // outline detail: 1 for the animated figure, lower for small tiles

  // Body outlines: half-widths [t along the segment, front side, back side] in metres.
  var BUILDS = {
    female: {
      torso: [[-0.15, 0.075, 0.1], [-0.03, 0.1, 0.138], [0.12, 0.098, 0.104], [0.33, 0.083, 0.074], [0.52, 0.092, 0.079],
        [0.67, 0.128, 0.088], [0.8, 0.12, 0.094], [0.92, 0.094, 0.094], [1.02, 0.06, 0.074]],
      frontTorso: [[-0.13, 0.13, 0.13], [-0.03, 0.168, 0.168], [0.1, 0.158, 0.158], [0.32, 0.118, 0.118], [0.55, 0.128, 0.128],
        [0.74, 0.148, 0.148], [0.9, 0.156, 0.156], [0.99, 0.136, 0.136], [1.05, 0.066, 0.066]],
      neck: [[-0.1, 0.042, 0.042], [1.0, 0.037, 0.037]],
      upperArm: [[-0.05, 0.054, 0.054], [0.15, 0.057, 0.055], [0.5, 0.046, 0.046], [0.85, 0.036, 0.037], [1.02, 0.033, 0.034]],
      forearm: [[-0.02, 0.035, 0.035], [0.22, 0.042, 0.041], [0.6, 0.033, 0.032], [1.0, 0.024, 0.024]],
      hand: [[-0.05, 0.024, 0.024], [0.4, 0.03, 0.026], [0.85, 0.023, 0.019], [1.0, 0.015, 0.013]],
      thigh: [[-0.1, 0.098, 0.11], [0.22, 0.092, 0.086], [0.7, 0.07, 0.062], [1.0, 0.052, 0.052]],
      shin: [[-0.02, 0.047, 0.051], [0.28, 0.045, 0.063], [0.62, 0.035, 0.042], [1.0, 0.027, 0.029]],
      foot: [[-0.42, 0.027, 0.054], [-0.2, 0.039, 0.076], [0.15, 0.035, 0.068], [0.6, 0.026, 0.058], [1.05, 0.017, 0.05]],
      head: {rx: 0.098, ry: 0.09, jaw: 0.052, nose: 0.018},
      hair: true
    },
    male: {
      torso: [[-0.14, 0.085, 0.1], [-0.02, 0.11, 0.128], [0.12, 0.105, 0.11], [0.3, 0.098, 0.088], [0.5, 0.108, 0.09],
        [0.72, 0.13, 0.1], [0.9, 0.118, 0.1], [1.02, 0.07, 0.085]],
      frontTorso: [[-0.13, 0.12, 0.12], [-0.04, 0.152, 0.152], [0.08, 0.155, 0.155], [0.3, 0.135, 0.135], [0.55, 0.15, 0.15],
        [0.82, 0.19, 0.19], [0.97, 0.172, 0.172], [1.05, 0.08, 0.08]],
      neck: [[-0.1, 0.05, 0.05], [1.0, 0.046, 0.046]],
      upperArm: [[-0.05, 0.062, 0.062], [0.15, 0.066, 0.063], [0.5, 0.056, 0.055], [0.85, 0.042, 0.044], [1.02, 0.039, 0.04]],
      forearm: [[-0.02, 0.04, 0.04], [0.22, 0.05, 0.048], [0.6, 0.038, 0.037], [1.0, 0.028, 0.028]],
      hand: [[-0.05, 0.028, 0.028], [0.4, 0.036, 0.03], [0.85, 0.028, 0.022], [1.0, 0.018, 0.016]],
      thigh: [[-0.08, 0.09, 0.097], [0.25, 0.092, 0.08], [0.7, 0.074, 0.064], [1.0, 0.055, 0.056]],
      shin: [[-0.02, 0.05, 0.056], [0.28, 0.05, 0.07], [0.62, 0.04, 0.048], [1.0, 0.032, 0.034]],
      foot: [[-0.42, 0.03, 0.06], [-0.2, 0.045, 0.085], [0.15, 0.04, 0.078], [0.6, 0.03, 0.068], [1.05, 0.02, 0.058]],
      head: {rx: 0.108, ry: 0.1, jaw: 0.06, nose: 0.022},
      hair: false
    }
  };

  // ------------------------------------------------------------------ geometry
  function dir(angle) { var a = angle * Math.PI / 180; return [Math.sin(a), Math.cos(a)]; }
  function step(p, angle, length) { var d = dir(angle); return [p[0] + d[0] * length, p[1] + d[1] * length]; }
  function pair(v) { return v && !Array.isArray(v) && typeof v === 'object' ? [v.near, v.far || v.near] : [v, v]; }
  function num(v) { return Math.round(v * 1000) / 1000; }
  function pt(p) { return num(p[0]) + ' ' + num(-p[1]); }
  // Every outline is wound the same way, so overlapping parts of one shape never cancel into a hole.
  function path(points) {
    if (!points.length) return '';
    var area = 0;
    for (var i = 0, n = points.length; i < n; i++) { var a = points[i], b = points[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1]; }
    return 'M' + (area < 0 ? points.slice().reverse() : points).map(pt).join('L') + 'Z';
  }

  function solve(pose, view) {
    var torso = pose.torso, head = pose.head, neck = pose.neck;
    var arms = pair(pose.arms), legs = pair(pose.legs), short = pose.shorten || {};
    var seg = {};
    Object.keys(LEN).forEach(function (k) { seg[k] = LEN[k] * (short[k] == null ? 1 : short[k]); });
    var j = {hip: [0, 0]};
    j.shoulder = step(j.hip, torso, seg.torso);
    j.neckTop = step(j.shoulder, neck, seg.neck);
    j.head = step(j.neckTop, head, HEAD_R * 0.8);
    var t = dir(torso);
    ['near', 'far'].forEach(function (side, i) {
      var arm = arms[i], leg = legs[i], sign = side === 'near' ? 1 : -1, front = view === 'front';
      var flip = function (a) { return front && side === 'far' ? -a : a; };
      var off = front ? [t[1] * SHOULDER_HALF * sign, -t[0] * SHOULDER_HALF * sign] : [0, 0];
      var hoff = front ? [t[1] * HIP_HALF * sign, -t[0] * HIP_HALF * sign] : [0, 0];
      var s = [j.shoulder[0] + off[0], j.shoulder[1] + off[1]];
      j[side + 'Shoulder'] = s;
      j[side + 'Elbow'] = step(s, flip(arm[0]), seg.upperArm);
      j[side + 'Wrist'] = step(j[side + 'Elbow'], flip(arm[1]), seg.forearm);
      j[side + 'Hand'] = step(j[side + 'Wrist'], flip(arm.length > 2 ? arm[2] : arm[1]), seg.hand);
      var h = hoff;
      j[side + 'Hip'] = h;
      j[side + 'Knee'] = step(h, flip(leg[0]), seg.thigh);
      j[side + 'Ankle'] = step(j[side + 'Knee'], flip(leg[1]), seg.shin);
      j[side + 'Toe'] = step(j[side + 'Ankle'], flip(leg.length > 2 ? leg[2] : 95), seg.foot * (front ? 0.45 : 1));
    });
    return j;
  }

  function moveAll(j, fn) { var out = {}; Object.keys(j).forEach(function (k) { out[k] = fn(j[k]); }); return out; }

  function placed(fig, pose) {
    var view = fig.view || 'side', anchor = fig.anchor || ['nearAnkle', [0, 0.09]];
    var raw = solve(pose, view), a = raw[anchor[0]] || raw.nearAnkle, at = anchor[1];
    var j = moveAll(raw, function (p) { return [p[0] - a[0] + at[0], p[1] - a[1] + at[1]]; });
    if (fig.contact) {
      var name = fig.contact[0], height = fig.contact[1], best = 0, err = Infinity;
      var rot = function (deg) {
        var r = deg * Math.PI / 180, c = Math.cos(r), s = Math.sin(r);
        return function (p) { var dx = p[0] - at[0], dy = p[1] - at[1]; return [at[0] + dx * c - dy * s, at[1] + dx * s + dy * c]; };
      };
      for (var d = -90; d <= 90; d += 0.25) {
        var e = Math.abs(rot(d)(j[name])[1] - height);
        if (e < err - 1e-9) { err = e; best = d; }
      }
      j = moveAll(j, rot(best));
    }
    if (pose.lift) { var lift = pose.lift; j = moveAll(j, function (p) { return [p[0], p[1] + lift]; }); }
    return j;
  }

  // ------------------------------------------------------------------ poses over time
  function filled(pose, fig) {
    var torso = pose.torso == null ? 0 : pose.torso, head = pose.head == null ? torso : pose.head;
    var items = fig.equipment || [], moved = items.map(function () { return {}; });
    (fig.poses || []).forEach(function (p) {
      (p.props || []).forEach(function (o, i) { if (moved[i]) Object.keys(o || {}).forEach(function (k) { moved[i][k] = 1; }); });
    });
    var own = pose.props || [];
    var props = items.map(function (item, i) {
      var out = {};
      Object.keys(moved[i]).forEach(function (k) { if (k in item) out[k] = item[k]; });
      return Object.assign(out, own[i] || {});
    });
    return {torso: torso, head: head, neck: pose.neck == null ? head : pose.neck, arms: pose.arms || [180, 180],
      legs: pose.legs || [180, 180, 95], lift: pose.lift || 0, shorten: pose.shorten || {}, props: props};
  }
  function lerpAngle(a, b, t) { var d = ((b - a + 180) % 360 + 360) % 360 - 180; return a + d * t; }
  function lerpLimb(a, b, t) {
    var objA = !Array.isArray(a), objB = !Array.isArray(b);
    if (objA || objB) {
      var pa = pair(a), pb = pair(b);
      return {near: lerpLimb(pa[0], pb[0], t), far: lerpLimb(pa[1], pb[1], t)};
    }
    var n = Math.max(a.length, b.length), out = [];
    for (var i = 0; i < n; i++) {
      var x = a[i] == null ? (i === 2 ? a[1] : 0) : a[i], y = b[i] == null ? (i === 2 ? b[1] : 0) : b[i];
      out.push(lerpAngle(x, y, t));
    }
    return out;
  }
  function lerpPlain(a, b, t) {
    var out = {};
    Object.keys(Object.assign({}, a, b)).forEach(function (k) {
      var x = a[k], y = b[k];
      if (x == null || y == null) out[k] = x == null ? y : x;
      else if (typeof x === 'number' && typeof y === 'number') out[k] = x + (y - x) * t;
      else if (Array.isArray(x) && Array.isArray(y)) out[k] = x.map(function (v, i) { return v + ((y[i] == null ? v : y[i]) - v) * t; });
      else out[k] = t < 0.5 ? x : y;
    });
    return out;
  }
  function blend(p, q, t) {
    var sa = Object.assign({}, p.shorten), sb = Object.assign({}, q.shorten);
    Object.keys(sa).forEach(function (k) { if (!(k in sb)) sb[k] = 1; });
    Object.keys(sb).forEach(function (k) { if (!(k in sa)) sa[k] = 1; });
    return {torso: lerpAngle(p.torso, q.torso, t), head: lerpAngle(p.head, q.head, t), neck: lerpAngle(p.neck, q.neck, t),
      arms: lerpLimb(p.arms, q.arms, t), legs: lerpLimb(p.legs, q.legs, t), lift: p.lift + (q.lift - p.lift) * t,
      shorten: lerpPlain(sa, sb, t), props: p.props.map(function (o, i) { return lerpPlain(o, q.props[i] || {}, t); })};
  }
  function keys(fig) { return (fig.poses || [{}]).map(function (p) { return filled(p, fig); }); }
  function cycle(fig) { var n = keys(fig).length; return n > 1 ? n * (MOVE_S + HOLD_S) : 1; }
  function poseAt(fig, ks, seconds) {
    if (ks.length < 2) return ks[0];
    var per = MOVE_S + HOLD_S, total = ks.length * per, s = ((seconds % total) + total) % total;
    var i = Math.floor(s / per), local = s - i * per;
    if (local < HOLD_S) return ks[i];
    var t = (local - HOLD_S) / MOVE_S, e = (1 - Math.cos(Math.PI * t)) / 2;
    return blend(ks[i], ks[(i + 1) % ks.length], e);
  }
  function gear(fig, pose) {
    return (fig.equipment || []).map(function (item, i) { return Object.assign({}, item, (pose.props || [])[i] || {}); });
  }

  // ------------------------------------------------------------------ shapes
  function smooth(prof, n) {
    n = Math.max(6, Math.round(n * Q));
    var out = [], t0 = prof[0][0], t1 = prof[prof.length - 1][0];
    for (var i = 0; i <= n; i++) {
      var t = t0 + (t1 - t0) * i / n, k = 0;
      while (k < prof.length - 2 && prof[k + 1][0] < t) k++;
      var a = prof[k], b = prof[k + 1], s = b[0] === a[0] ? 0 : (t - a[0]) / (b[0] - a[0]);
      s = Math.max(0, Math.min(1, s)); s = s * s * (3 - 2 * s);
      out.push([t, a[1] + (b[1] - a[1]) * s, a[2] + (b[2] - a[2]) * s]);
    }
    return out;
  }
  function frame(a, b, torso) {
    var vx = b[0] - a[0], vy = b[1] - a[1], L = Math.hypot(vx, vy) || 1e-6, ux = vx / L, uy = vy / L;
    return {ux: ux, uy: uy, L: L, nx: torso ? uy : -uy, ny: torso ? -ux : ux};
  }
  function limb(a, b, prof, opts) {
    opts = opts || {};
    var f = frame(a, b, opts.torso), pts = smooth(prof, 18), front = [], back = [];
    pts.forEach(function (p) {
      var fw = opts.sym ? (p[1] + p[2]) / 2 : p[1], bw = opts.sym ? (p[1] + p[2]) / 2 : p[2];
      var cx = a[0] + f.ux * f.L * p[0], cy = a[1] + f.uy * f.L * p[0];
      front.push([cx + f.nx * fw, cy + f.ny * fw]); back.push([cx - f.nx * bw, cy - f.ny * bw]);
    });
    function cap(p, sgn) {
      var fw = opts.sym ? (p[1] + p[2]) / 2 : p[1], bw = opts.sym ? (p[1] + p[2]) / 2 : p[2];
      var r = (fw + bw) / 2, mid = (fw - bw) / 2, cx = a[0] + f.ux * f.L * p[0] + f.nx * mid, cy = a[1] + f.uy * f.L * p[0] + f.ny * mid, out = [];
      for (var i = 1; i < 8; i++) {
        var th = Math.PI * i / 8, c = Math.cos(th), s = Math.sin(th);
        out.push([cx + f.nx * r * c + sgn * f.ux * r * s * 0.8, cy + f.ny * r * c + sgn * f.uy * r * s * 0.8]);
      }
      return out;
    }
    return front.concat(cap(pts[pts.length - 1], 1), back.reverse(), cap(pts[0], -1).reverse());
  }
  function ellipse(c, rx, ry, angle, n) {
    n = Math.max(10, Math.round((n || 32) * Q)); var r = (angle || 0) * Math.PI / 180, ca = Math.cos(r), sa = Math.sin(r), out = [];
    for (var i = 0; i < n; i++) {
      var th = 2 * Math.PI * i / n, x = rx * Math.cos(th), y = ry * Math.sin(th);
      out.push([c[0] + x * ca - y * sa, c[1] + x * sa + y * ca]);
    }
    return out;
  }
  function rrect(c, w, h, angle, r) {
    var d = dir(angle == null ? 90 : angle), nx = d[1], ny = -d[0], out = [];
    r = Math.min(r == null ? h * 0.3 : r, w / 2, h / 2);
    [[1, 1, 0], [-1, 1, 90], [-1, -1, 180], [1, -1, 270]].forEach(function (q) {
      var cx = q[0] * (w / 2 - r), cy = q[1] * (h / 2 - r);
      for (var i = 0; i <= 4; i++) {
        var th = (q[2] + 90 * i / 4) * Math.PI / 180, lx = cx + r * Math.cos(th), ly = cy + r * Math.sin(th);
        out.push([c[0] + d[0] * lx + nx * ly, c[1] + d[1] * lx + ny * ly]);
      }
    });
    return out;
  }
  function bar(a, b, w) {
    var f = frame(a, b), h = w / 2;
    return [[a[0] + f.nx * h, a[1] + f.ny * h], [b[0] + f.nx * h, b[1] + f.ny * h], [b[0] - f.nx * h, b[1] - f.ny * h], [a[0] - f.nx * h, a[1] - f.ny * h]];
  }
  function line(a, b, w) { return bar(a, b, w); }

  // A muscle as a lens along one face of a segment (face 1 front, -1 back, 0 centred).
  function lens(a, b, prof, t0, t1, face, opts) {
    opts = opts || {};
    var f = frame(a, b, opts.torso), sm = smooth(prof, 40), outer = [], inner = [];
    function width(t, which) {
      var best = sm[0];
      sm.forEach(function (p) { if (Math.abs(p[0] - t) < Math.abs(best[0] - t)) best = p; });
      return opts.sym ? (best[1] + best[2]) / 2 : (which > 0 ? best[1] : best[2]);
    }
    for (var i = 0; i <= 14; i++) {
      var s = i / 14, t = t0 + (t1 - t0) * s, bulge = Math.pow(Math.sin(Math.PI * s), 0.7);
      var px = a[0] + f.ux * f.L * t, py = a[1] + f.uy * f.L * t;
      if (!face) {
        var r = (opts.width || width(t, 1) * 0.75) * bulge, cx = px + f.nx * (opts.offset || 0), cy = py + f.ny * (opts.offset || 0);
        outer.push([cx + f.nx * r, cy + f.ny * r]); inner.push([cx - f.nx * r, cy - f.ny * r]);
      } else {
        var w = width(t, face) * 0.97, ri = w * (1 - (opts.depth || 0.8) * bulge);
        outer.push([px + f.nx * face * w, py + f.ny * face * w]); inner.push([px + f.nx * face * ri, py + f.ny * face * ri]);
      }
    }
    return outer.concat(inner.reverse());
  }

  var MUSCLE_ALIAS = {shoulders: 'delts', deltoids: 'delts', 'rear deltoids': 'delts', 'front deltoid': 'delts', 'anterior deltoid': 'delts',
    'rear deltoid': 'delts', quadriceps: 'quads', chest: 'pectorals', 'upper chest': 'pectorals', core: 'abs', abdominals: 'abs',
    obliques: 'abs', 'lower back': 'spine', 'erector spinae': 'spine', rhomboids: 'upper back', trapezius: 'traps', 'middle back': 'upper back',
    'latissimus dorsi': 'lats', brachialis: 'biceps', soleus: 'calves', wrists: 'forearms', 'gluteus medius': 'abductors', glute: 'glutes',
    hamstring: 'hamstrings', back: 'upper back', adductor: 'adductors', abductor: 'abductors', calf: 'calves', 'hip flexors': 'quads'};
  function muscleName(m) { m = String(m || '').toLowerCase(); return MUSCLE_ALIAS[m] || m; }
  var LEG_M = {glutes: 1, quads: 1, hamstrings: 1, adductors: 1, abductors: 1, calves: 1}, ARM_M = {biceps: 1, triceps: 1, forearms: 1, delts: 1};

  function limbMuscle(name, j, side, view, B) {
    var front = view === 'front', s = function (a, b) { return [j[side + a], j[side + b]]; };
    var sym = front, o = {sym: sym};
    switch (name) {
      case 'biceps': return lens.apply(null, s('Shoulder', 'Elbow').concat([B.upperArm, 0.25, 0.92, front ? 0 : 1, Object.assign({width: front ? 0.032 : null}, o)]));
      case 'triceps': return lens.apply(null, s('Shoulder', 'Elbow').concat([B.upperArm, 0.15, 0.9, front ? 0 : -1, Object.assign({width: front ? 0.028 : null, offset: front ? -0.018 : 0}, o)]));
      case 'forearms': return lens.apply(null, s('Elbow', 'Wrist').concat([B.forearm, 0.0, 0.75, 0, Object.assign({width: 0.034}, o)]));
      case 'delts': return lens.apply(null, s('Shoulder', 'Elbow').concat([B.upperArm, -0.12, 0.42, 0, Object.assign({width: 0.054}, o)]));
      case 'quads': return lens.apply(null, s('Hip', 'Knee').concat([B.thigh, 0.08, 0.95, front ? 0 : 1, Object.assign({width: front ? 0.066 : null, depth: 0.85}, o)]));
      case 'hamstrings': return lens.apply(null, s('Hip', 'Knee').concat([B.thigh, 0.1, 0.95, front ? 0 : -1, Object.assign({width: front ? 0.048 : null}, o)]));
      case 'adductors': return lens.apply(null, s('Hip', 'Knee').concat([B.thigh, 0.0, 0.6, 0, Object.assign({width: 0.042, offset: front ? -0.045 : 0}, o)]));
      case 'abductors': return lens.apply(null, s('Hip', 'Knee').concat([B.thigh, -0.1, 0.45, 0, Object.assign({width: 0.048, offset: front ? 0.04 : 0}, o)]));
      case 'glutes': return front ? null : lens.apply(null, s('Hip', 'Knee').concat([B.thigh, -0.12, 0.3, -1, Object.assign({depth: 0.85}, o)]));
      case 'calves': return lens.apply(null, s('Knee', 'Ankle').concat([B.shin, 0.05, 0.7, front ? 0 : -1, Object.assign({width: front ? 0.042 : null}, o)]));
    }
    return null;
  }
  function torsoMuscles(name, j, view, B) {
    var hip = j.hip, sh = j.shoulder, T = view === 'front' ? B.frontTorso : B.torso, o = {torso: true};
    if (view === 'front') {
      var two = function (a, b, off, w) { return [-off, off].map(function (x) { return lens(hip, sh, T, a, b, 0, {torso: true, offset: x, width: w, sym: true}); }); };
      switch (name) {
        case 'pectorals': return two(0.66, 0.95, 0.072, 0.066);
        case 'abs': return [lens(hip, sh, T, 0.12, 0.62, 0, {torso: true, width: 0.06, sym: true})];
        case 'lats': return two(0.45, 0.88, 0.13, 0.032);
        case 'serratus anterior': return two(0.5, 0.72, 0.13, 0.03);
        case 'traps': case 'levator scapulae': return [lens(hip, sh, T, 0.9, 1.1, 0, {torso: true, width: 0.11, sym: true})];
        case 'glutes': return two(-0.12, 0.12, 0.12, 0.038);
        case 'upper back': case 'spine': return two(0.5, 0.92, 0.14, 0.028);
      }
      return [];
    }
    var table = {pectorals: [0.6, 0.95, 1], 'serratus anterior': [0.5, 0.72, 1], abs: [0.06, 0.6, 1], lats: [0.42, 0.9, -1],
      'upper back': [0.65, 1.0, -1], traps: [0.85, 1.07, -1], spine: [0.0, 0.5, -1], glutes: [-0.16, 0.16, -1], 'levator scapulae': [0.92, 1.08, -1]};
    var r = table[name];
    return r ? [lens(hip, sh, T, r[0], r[1], r[2], Object.assign({depth: 0.75}, o))] : [];
  }

  function headShapes(j, view, B) {
    var c = j.head, H = B.head, out = {hairBack: [], skin: []};
    if (view === 'front') {
      // Hair frames the top and sides of the face; a bun sits on top.
      if (B.hair) {
        out.hairBack.push(ellipse([c[0], c[1] + 0.022], H.rx * 0.98, H.ry * 1.12, 0, 40));
        out.hairBack.push(ellipse([c[0], c[1] + H.ry * 1.18], H.rx * 0.42, H.ry * 0.36, 0, 24));
      }
      out.skin.push(ellipse([c[0], c[1] - 0.012], H.rx * 0.8, H.ry * 1.02, 0, 36));
      return out;
    }
    var nt = j.neckTop, angle = Math.atan2(c[0] - nt[0], c[1] - nt[1]) * 180 / Math.PI;
    var f = dir(angle + 90), u = dir(angle);
    out.skin.push(ellipse([c[0] - f[0] * 0.006, c[1] - f[1] * 0.006], H.rx, H.ry, -angle, 36));
    out.skin.push(ellipse([c[0] + f[0] * 0.044 - u[0] * 0.044, c[1] + f[1] * 0.044 - u[1] * 0.044], H.jaw, H.jaw * 0.9, -angle, 24));
    out.skin.push(ellipse([c[0] + f[0] * 0.096, c[1] + f[1] * 0.096], H.nose, H.nose * 1.35, -angle, 14));
    if (B.hair) {
      // Hair over the back and top of the skull, then a ponytail that falls back and down.
      // The hairline runs from the forehead down to behind the ear, leaving the face clear.
      out.hair = ellipse([c[0] - f[0] * 0.012 + u[0] * 0.008, c[1] - f[1] * 0.012 + u[1] * 0.008], H.rx * 1.05, H.ry * 1.07, -angle, 48)
        .filter(function (p) { var dx = p[0] - c[0], dy = p[1] - c[1], fw = dx * f[0] + dy * f[1], up = dx * u[0] + dy * u[1]; return fw < -0.012 + 0.75 * Math.max(0, up); });
      var root = [c[0] - f[0] * 0.088 + u[0] * 0.045, c[1] - f[1] * 0.088 + u[1] * 0.045];
      var back = [-f[0] * 0.55 - u[0] * 0.45, -f[1] * 0.55 - u[1] * 0.45], g = [back[0] * 0.7, back[1] * 0.7 - 0.45], gl = Math.hypot(g[0], g[1]) || 1;
      var tip = [root[0] + g[0] / gl * 0.19, root[1] + g[1] / gl * 0.19];
      out.hairBack.push(tail(root, tip, 0.038));
    }
    return out;
  }
  function tail(a, b, w) {
    var f = frame(a, b), out = [];
    for (var i = 0; i <= 12; i++) {
      var s = i / 12, r = w * Math.sin(Math.PI * Math.min(1, s * 1.15 + 0.05)) * (1 - s * 0.55), cx = a[0] + (b[0] - a[0]) * s, cy = a[1] + (b[1] - a[1]) * s;
      out.push([cx + f.nx * r, cy + f.ny * r]);
    }
    for (i = 12; i >= 0; i--) {
      s = i / 12; r = w * Math.sin(Math.PI * Math.min(1, s * 1.15 + 0.05)) * (1 - s * 0.55); cx = a[0] + (b[0] - a[0]) * s; cy = a[1] + (b[1] - a[1]) * s;
      out.push([cx - f.nx * r * 0.8, cy - f.ny * r * 0.8]);
    }
    return out;
  }

  // ------------------------------------------------------------------ equipment
  var HELD_ONE = {barbell: 1, bar: 1, medicineBall: 1, plate: 1, trapBar: 1, keg: 1, sledgehammer: 1};
  var FIXED = {bench: 1, box: 1, ball: 1, bosu: 1, roller: 1, pullupBar: 1, parallelBars: 1, rails: 1, pad: 1, wall: 1, sled: 1, rower: 1, tire: 1, pushSled: 1};
  var LINKS = {cable: 1, band: 1, lever: 1, rope: 1, rings: 1, landmine: 1, pullRope: 1};
  function at(j, v) { return typeof v === 'string' ? (j[v] || [0, 0]) : v; }

  function plateFace(out, c, r) {
    out.iron.push(ellipse(c, r, r, 0, 40));
    out.rim.push(ellipse(c, r * 0.7, r * 0.7, 0, 36));
    out.steel.push(ellipse(c, Math.max(0.022, r * 0.22), Math.max(0.022, r * 0.22), 0, 18));
  }
  function fixed(out, j, item) {
    var k = item.type, p = item.at ? at(j, item.at) : [0, 0], x = p[0], y = p[1];
    if (k === 'bench') {
      var L = item.length || 1.2, ang = item.angle == null ? 90 : item.angle, d = dir(ang);
      [-0.36, 0.36].forEach(function (t) {
        var px = x + d[0] * L * t, py = y + d[1] * L * t;
        if (py > 0.05) { out.frame.push(bar([px, py], [px, 0.02], 0.045)); out.frame.push(rrect([px, 0.014], 0.2, 0.028, 90, 0.012)); }
      });
      out.pad.push(rrect([x, y], L, 0.095, ang, 0.035));
    } else if (k === 'box' || k === 'sled') {
      var w = item.w || 0.5, h = item.h || 0.45;
      (k === 'box' ? out.wood : out.frame).push(rrect([x, y + h / 2], w, h, 90, 0.02));
    } else if (k === 'ball') { var r = item.r || 0.33; out.ball.push(ellipse(p, r, r, 0, 48)); }
    else if (k === 'bosu') {
      var rb = item.r || 0.3, dome = [];
      for (var i = 0; i <= 24; i++) dome.push([x + rb * Math.cos(Math.PI * i / 24), y + rb * 0.85 * Math.sin(Math.PI * i / 24)]);
      out.ball.push(dome); out.iron.push(rrect([x, y + 0.01], 2 * rb, 0.03, 90, 0.01));
    } else if (k === 'roller') { var rr = item.r || 0.08; out.band.push(ellipse(p, rr, rr, 0, 24)); }
    else if (k === 'pullupBar') {
      out.steel.push(bar([x - 0.5, y], [x + 0.5, y], 0.04));
      out.frame.push(bar([x - 0.5, y - 0.03], [x - 0.5, y + 0.4], 0.05)); out.frame.push(bar([x + 0.5, y - 0.03], [x + 0.5, y + 0.4], 0.05));
    } else if (k === 'parallelBars') {
      out.frame.push(bar([x - 0.25, y], [x - 0.25, 0], 0.045)); out.frame.push(bar([x + 0.25, y], [x + 0.25, 0], 0.045));
      out.steel.push(rrect([x, y], 0.65, 0.05, 90, 0.022));
    } else if (k === 'rails') { out.frame.push(bar([x, 0], [x, item.h || 2.2], 0.045)); }
    else if (k === 'wall') {
      var wh = item.h || 2.3; out.wall.push([[x - 0.04, 0], [x + 0.04, 0], [x + 0.04, wh], [x - 0.04, wh]]);
      if (item.target != null) out.band.push(rrect([x - 0.13, item.target], 0.2, 0.045, 90, 0.02));
    } else if (k === 'pad') { out.pad.push(rrect(p, item.w || 0.35, item.h || 0.12, item.angle == null ? 90 : item.angle)); }
    else if (k === 'tire') { out.iron.push(rrect(p, item.w || 1.25, item.h || 0.22, item.angle == null ? 90 : item.angle, (item.h || 0.22) * 0.45)); }
    else if (k === 'pushSled') {
      var len = item.length || 1, hh = item.h || 1.05;
      out.frame.push(bar([x + 0.1, 0.1], [x - 0.04, hh], 0.055)); out.iron.push(bar([x - 0.04, hh], [x - 0.17, hh + 0.02], 0.05));
      out.steel.push(bar([x + len / 2, 0.1], [x + len / 2, 0.62], 0.045));
      for (var n = 0; n < (item.plates || 4); n++) out.iron.push(rrect([x + len / 2, 0.18 + n * 0.085], 0.5, 0.072, 90, 0.022));
      out.frame.push(rrect([x + len / 2, 0.06], len, 0.075, 90, 0.03));
    } else if (k === 'rower') {
      var rl = item.length || 1.6, rail = item.rail || 0.27, fx = x + 0.36, fy = 0.42;
      out.frame.push(bar([x + 0.5, 0.02], [fx, fy], 0.055)); out.frame.push(bar([x - rl + 0.08, 0.02], [x - rl + 0.08, rail], 0.045));
      out.steel.push(rrect([x - rl / 2 + 0.2, rail], rl + 0.3, 0.045, 90, 0.02));
      out.frame.push(ellipse([fx, fy], 0.23, 0.23, 0, 36)); out.iron.push(ellipse([fx, fy], 0.07, 0.07, 0, 16));
      out.pad.push(rrect([x + 0.07, y + 0.16], 0.32, 0.045, 25, 0.02)); out.pad.push(rrect([j.hip[0], rail + 0.06], 0.32, 0.065, 90, 0.03));
    }
  }
  function linked(out, j, item) {
    var k = item.type, s = at(j, item.from || [0, 0]);
    if (k === 'pullRope') {
      var hands = (item.on || ['nearHand', 'farHand']).map(function (n) { return j[n]; }).sort(function (a, b) { return Math.abs(a[0] - s[0]) - Math.abs(b[0] - s[0]); });
      var last = hands[hands.length - 1], pts = [s].concat(hands, [[last[0] - 0.3, 0.03], [last[0] - 0.8, 0.03]]);
      for (var i = 0; i < pts.length - 1; i++) out.rope.push(line(pts[i], pts[i + 1], 0.028));
      return;
    }
    (item.on || ['nearHand']).forEach(function (name) {
      var e = j[name]; if (!e) return;
      if (k === 'lever') { out.frame.push(bar(s, e, 0.055)); out.iron.push(ellipse(e, 0.045, 0.045, 0, 18)); }
      else if (k === 'band') out.band.push(line(s, e, 0.022));
      else if (k === 'rings') {
        var top = [e[0], e[1] + 0.09]; out.cable.push(line(s, top, 0.018));
        out.wood.push(ellipse([e[0], e[1] + 0.02], 0.085, 0.085, 0, 24)); out.cut.push(ellipse([e[0], e[1] + 0.02], 0.062, 0.062, 0, 24));
      } else if (k === 'landmine') {
        var f = frame(s, e), tip = [e[0] + f.ux * 0.22, e[1] + f.uy * 0.22];
        out.iron.push(rrect([s[0], 0.04], 0.2, 0.08, 90, 0.02)); out.steel.push(bar(s, tip, 0.03));
        plateFace(out, [e[0] + f.ux * 0.14, e[1] + f.uy * 0.14], item.r || 0.16);
      } else {
        (k === 'rope' ? out.rope : out.cable).push(line(s, e, k === 'rope' ? 0.022 : 0.01));
        out.iron.push(rrect(e, 0.1, 0.032, 90, 0.014));
      }
    });
    if (k === 'cable' || k === 'rope') { out.frame.push(ellipse(s, 0.06, 0.06, 0, 20)); out.iron.push(ellipse(s, 0.022, 0.022, 0, 12)); }
    if (k === 'lever') out.iron.push(ellipse(s, 0.055, 0.055, 0, 20));
  }
  function held(out, j, item, name, view) {
    var k = item.type, off = item.offset || [0, 0], w = [j[name][0] + off[0], j[name][1] + off[1]];
    var mid = function () { return [(j.nearHand[0] + j.farHand[0]) / 2, (j.nearHand[1] + j.farHand[1]) / 2]; };
    if ((k === 'barbell' || k === 'bar') && view === 'front') {
      var m = mid(), half = item.half || (k === 'barbell' ? 0.75 : 0.6);
      out.steel.push(rrect(m, 2 * half, 0.03, 90, 0.015));
      if (k === 'barbell') [-1, 1].forEach(function (sx) {
        [[0.1, 0.42], [0.15, 0.34], [0.19, 0.24]].forEach(function (q) { out.iron.push(rrect([m[0] + sx * (half - q[0]), m[1]], 0.042, q[1], 90, 0.014)); });
      });
    } else if (k === 'barbell' || k === 'plate') plateFace(out, w, item.r || (k === 'plate' ? 0.16 : 0.21));
    else if (k === 'bar') out.steel.push(ellipse(w, 0.035, 0.035, 0, 16));
    else if (k === 'trapBar') {
      if (view === 'front') { var tm = mid(); out.steel.push(rrect(tm, 1.3, 0.03, 90, 0.015)); [-1, 1].forEach(function (sx) { out.iron.push(rrect([tm[0] + sx * 0.52, tm[1]], 0.05, 0.38, 90, 0.015)); }); }
      else { out.frame.push(rrect([w[0], w[1] + 0.01], 0.62, 0.032, 90, 0.014)); plateFace(out, w, item.r || 0.2); }
    } else if (k === 'dumbbell') {
      if (view === 'front' && item.axis != null) {
        var d = dir(item.axis); out.steel.push(rrect(w, 0.16, 0.03, item.axis, 0.013));
        [-1, 1].forEach(function (sg) { out.iron.push(rrect([w[0] + d[0] * sg * 0.1, w[1] + d[1] * sg * 0.1], 0.065, 0.12, item.axis, 0.02)); });
      } else {
        var hex = []; for (var i = 0; i < 6; i++) { var a = (30 + 60 * i) * Math.PI / 180; hex.push([w[0] + 0.08 * Math.cos(a), w[1] + 0.08 * Math.sin(a)]); }
        out.iron.push(hex); out.steel.push(ellipse(w, 0.03, 0.03, 0, 14));
      }
    } else if (k === 'kettlebell') {
      out.iron.push(bar([w[0] - 0.048, w[1] - 0.06], [w[0] - 0.048, w[1] + 0.012], 0.028)); out.iron.push(bar([w[0] + 0.048, w[1] - 0.06], [w[0] + 0.048, w[1] + 0.012], 0.028));
      out.iron.push(rrect([w[0], w[1] + 0.012], 0.125, 0.028, 90, 0.013)); out.iron.push(ellipse([w[0], w[1] - 0.15], 0.105, 0.1, 0, 32));
    } else if (k === 'medicineBall') out.ball.push(ellipse(w, 0.125, 0.125, 0, 36));
    else if (k === 'handle') out.iron.push(rrect(w, 0.1, 0.032, 90, 0.014));
    else if (k === 'hanging') { var low = [w[0], w[1] - (item.chain || 0.3)]; out.cable.push(line(w, low, 0.012)); plateFace(out, low, item.r || 0.1); }
    else if (k === 'keg') out.steel.push(rrect([w[0], w[1] - 0.04], 0.4, 0.3, 0, 0.1));
    else if (k === 'sandbag') out.wood.push(rrect(w, 0.3, 0.24, 90 + (item.angle || 0), 0.1));
    else if (k === 'sledgehammer') {
      var wr = j[name.replace('Hand', 'Wrist')] || w, f = frame(wr, w), L = item.length || 0.75, head = [w[0] + f.ux * L, w[1] + f.uy * L];
      out.wood.push(bar([w[0] - f.ux * 0.08, w[1] - f.uy * 0.08], head, 0.032)); out.iron.push(rrect(head, 0.24, 0.1, Math.atan2(-f.uy, f.ux) * 180 / Math.PI, 0.02));
    }
  }
  function layerOut() { return {frame: [], pad: [], wood: [], ball: [], wall: [], steel: [], iron: [], rim: [], band: [], cable: [], rope: [], cut: []}; }
  function equipmentLayers(fig, items, j) {
    var view = fig.view || 'side', back = layerOut(), far = layerOut(), front = layerOut();
    items.forEach(function (item) {
      var k = item.type;
      if (FIXED[k]) { fixed(back, j, item); return; }
      if (LINKS[k]) { linked(item.front ? front : back, j, item); return; }
      (item.on || (HELD_ONE[k] ? ['nearHand'] : ['nearHand', 'farHand'])).forEach(function (name) {
        if (!j[name]) return;
        held(name.indexOf('far') === 0 ? far : front, j, item, name, view);
      });
    });
    return {back: back, far: far, front: front};
  }
  var GEAR_ORDER = [['wall', 'fig-wall'], ['frame', 'fig-frame'], ['pad', 'fig-pad'], ['wood', 'fig-wood'], ['ball', 'fig-ball'], ['cable', 'fig-cable'],
    ['rope', 'fig-rope'], ['band', 'fig-band'], ['steel', 'fig-steel'], ['iron', 'fig-iron'], ['rim', 'fig-rim'], ['cut', 'fig-cut']];
  function gearSvg(layer) {
    return GEAR_ORDER.map(function (g) { var list = layer[g[0]]; return list.length ? '<path class="' + g[1] + '" d="' + list.map(path).join('') + '"/>' : ''; }).join('');
  }

  // ------------------------------------------------------------------ one frame
  function drawPose(fig, pose, B, muscles) {
    var view = fig.view || 'side', front = view === 'front', j = placed(fig, pose), items = gear(fig, pose);
    var eq = equipmentLayers(fig, items, j), parts = [];
    // Soft contact shadow under whatever touches the floor.
    var low = Object.keys(j).map(function (k) { return j[k]; }).filter(function (p) { return p[1] < 0.3; });
    items.forEach(function (it) {
      if (it.at && /bench|box|sled|ball|bosu|parallelBars|rails|wall|pushSled/.test(it.type)) { var p = at(j, it.at); low.push([p[0], 0]); }
    });
    if (low.length) parts.push('<path class="fig-shadow" d="' + low.map(function (p) { var h = Math.max(0, p[1]); return path(ellipse([p[0], 0], 0.08 + h * 0.35, 0.018 + h * 0.03, 0, 18)); }).join('') + '"/>');
    parts.push(gearSvg(eq.back));
    var limbs = function (side) {
      var P = B, sym = front, foot = front ? limb(j[side + 'Ankle'], j[side + 'Toe'], [[-0.1, 0.036, 0.036], [1.1, 0.045, 0.045]]) : limb(j[side + 'Ankle'], j[side + 'Toe'], P.foot);
      return {
        leg: [limb(j[side + 'Hip'], j[side + 'Knee'], P.thigh, {sym: sym}), limb(j[side + 'Knee'], j[side + 'Ankle'], P.shin, {sym: sym}), foot],
        arm: [limb(j[side + 'Shoulder'], j[side + 'Elbow'], P.upperArm, {sym: sym}), limb(j[side + 'Elbow'], j[side + 'Wrist'], P.forearm, {sym: sym}),
          limb(j[side + 'Wrist'], j[side + 'Hand'], P.hand, {sym: sym})]
      };
    };
    var nearL = limbs('near'), farL = limbs('far');
    var mus = function (side, set) {
      var list = [];
      muscles.forEach(function (m) { if (set[m]) { var s = limbMuscle(m, j, side, view, B); if (s) list.push(s); } });
      return list.length ? '<path class="fig-muscle" d="' + list.map(path).join('') + '"/>' : '';
    };
    var draw = function (cls, shapes) { return '<path class="' + cls + '" d="' + shapes.map(path).join('') + '"/>'; };
    var farCls = front ? 'fig-body' : 'fig-far';
    var seated = (pose.shorten && pose.shorten.thigh < 0.8) && front;
    var farLeg = draw(farCls, farL.leg) + (front ? mus('far', LEG_M) : ''), farArm = draw(farCls, farL.arm) + (front ? mus('far', ARM_M) : '');
    var nearLeg = draw('fig-body', nearL.leg) + mus('near', LEG_M), nearArm = draw('fig-body', nearL.arm) + mus('near', ARM_M);
    var head = headShapes(j, view, B);
    var torso = [limb(j.hip, j.shoulder, front ? B.frontTorso : B.torso, {torso: true}), limb(j.shoulder, j.neckTop, B.neck)];
    var tm = []; muscles.forEach(function (m) { tm = tm.concat(torsoMuscles(m, j, view, B)); });
    var torsoSvg = (head.hairBack.length ? draw('fig-hair', head.hairBack) : '') + draw('fig-body', torso) + (tm.length ? '<path class="fig-muscle" d="' + tm.map(path).join('') + '"/>' : '') +
      draw('fig-body', head.skin) + (head.hair && head.hair.length ? draw('fig-hair', [head.hair]) : '') + (head.fringe ? draw('fig-hair', [head.fringe]) : '');
    if (front) {
      if (!seated) parts.push(farLeg, nearLeg);
      parts.push(gearSvg(eq.far), torsoSvg);
      if (seated) parts.push(farLeg, nearLeg);
      parts.push(farArm, nearArm);
    } else {
      parts.push(farLeg, farArm, gearSvg(eq.far), torsoSvg, nearLeg, nearArm);
    }
    parts.push(gearSvg(eq.front));
    return parts.join('');
  }

  // ------------------------------------------------------------------ framing
  function bounds(fig) {
    var ks = keys(fig), xs = [], ys = [], n = Math.max(1, ks.length), samples = [];
    ks.forEach(function (k, i) { samples.push(k); for (var s = 1; s < 4; s++) samples.push(blend(k, ks[(i + 1) % n], s / 4)); });
    samples.forEach(function (pose) {
      var j = placed(fig, pose);
      Object.keys(j).forEach(function (k) { xs.push(j[k][0]); ys.push(j[k][1]); });
      ys.push(j.head[1] + 0.13); xs.push(j.head[0] - 0.12, j.head[0] + 0.12);
      gear(fig, pose).forEach(function (item) {
        ['at', 'from'].forEach(function (key) { if (item[key] != null) { var p = at(j, item[key]); xs.push(p[0]); ys.push(p[1]); } });
        if ((item.type === 'tire' || item.type === 'pad') && item.at) { var p = at(j, item.at), d = dir(item.angle == null ? 90 : item.angle), h = (item.w || 0.35) / 2; xs.push(p[0] - d[0] * h, p[0] + d[0] * h); ys.push(p[1] - d[1] * h, p[1] + d[1] * h); }
        if (item.type === 'bench' && item.at) { var b = at(j, item.at), bd = dir(item.angle == null ? 90 : item.angle), L = (item.length || 1.2) / 2; xs.push(b[0] - bd[0] * L, b[0] + bd[0] * L); ys.push(b[1] - bd[1] * L, b[1] + bd[1] * L); }
        if (item.type === 'pushSled' && item.at) xs.push(at(j, item.at)[0] + (item.length || 1));
        if (item.type === 'pullRope') xs.push(Math.min(j.nearHand[0], j.farHand[0]) - 0.85);
        if (item.type === 'wall' && item.target != null) ys.push(item.target + 0.1);
        if (item.type === 'barbell' && (fig.view || 'side') !== 'front') { var r = item.r || 0.21; xs.push(j.nearHand[0] - r, j.nearHand[0] + r); ys.push(j.nearHand[1] - r, j.nearHand[1] + r); }
        if (item.type === 'kettlebell') ys.push(Math.min(j.nearHand[1], j.farHand[1]) - 0.26);
        if (item.type === 'hanging') (item.on || ['nearHand']).forEach(function (nm) { if (j[nm]) ys.push(j[nm][1] - (item.chain || 0.3) - (item.r || 0.1)); });
        if (item.offset) (item.on || (HELD_ONE[item.type] ? ['nearHand'] : ['nearHand', 'farHand'])).forEach(function (nm) { if (j[nm]) { xs.push(j[nm][0] + item.offset[0]); ys.push(j[nm][1] + item.offset[1] + 0.15); } });
        if ((fig.view || 'side') === 'front' && (item.type === 'barbell' || item.type === 'bar' || item.type === 'trapBar')) { var m = (j.nearHand[0] + j.farHand[0]) / 2, half = item.type === 'trapBar' ? 0.65 : item.half || (item.type === 'barbell' ? 0.75 : 0.6); xs.push(m - half, m + half); }
      });
    });
    var pad = 0.12, x0 = Math.min.apply(null, xs) - pad, x1 = Math.max.apply(null, xs) + pad;
    var y0 = Math.min(Math.min.apply(null, ys) - pad, -0.1), y1 = Math.max.apply(null, ys) + pad;
    var span = Math.max(x1 - x0, y1 - y0) * 1.04, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    return {x: cx - span / 2, y: cy - span / 2, s: span};
  }
  function viewBox(b) { return num(b.x) + ' ' + num(-(b.y + b.s)) + ' ' + num(b.s) + ' ' + num(b.s); }
  function floorLine(b) { return '<path class="fig-floor" d="M' + num(b.x) + ' 0H' + num(b.x + b.s) + '"/>'; }

  function muscleList(fig, opts) {
    var src = (opts && opts.muscles) || fig.mu || [];
    var out = [];
    (Array.isArray(src) ? src : [src]).forEach(function (m) { m = muscleName(m); if (m && out.indexOf(m) < 0) out.push(m); });
    return out;
  }

  var boxCache = typeof WeakMap === 'function' ? new WeakMap() : null;
  function boxFor(fig) {
    if (boxCache && boxCache.has(fig)) return boxCache.get(fig);
    var b = bounds(fig); if (boxCache) boxCache.set(fig, b); return b;
  }

  function svg(fig, opts) {
    opts = opts || {};
    var B = BUILDS[opts.build] || BUILDS.female, ks = keys(fig), b = boxFor(fig);
    var pose = ks[Math.max(0, Math.min(ks.length - 1, opts.pose || 0))];
    Q = opts.lite ? 0.5 : 1;
    try {
      return '<svg class="fig-svg" viewBox="' + viewBox(b) + '" ' + (opts.label === '' ? 'aria-hidden="true"' : 'role="img" aria-label="' + String(opts.label || 'Exercise figure').replace(/"/g, '&quot;') + '"') + '>' +
        floorLine(b) + '<g class="fig-pose">' + drawPose(fig, pose, B, muscleList(fig, opts)) + '</g></svg>';
    } finally { Q = 1; }
  }

  function play(el, fig, opts) {
    opts = opts || {};
    var B = BUILDS[opts.build] || BUILDS.female, ks = keys(fig), muscles = muscleList(fig, opts);
    el.innerHTML = svg(fig, opts);
    var g = el.querySelector('.fig-pose'), raf = 0, stopped = false, start = 0, last = -1;
    var reduce = root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (ks.length < 2 || reduce || !g || !root.requestAnimationFrame) {
      var at = 0;
      if (ks.length > 1 && g) {
        el.classList.add('fig-steppable');
        el.onclick = function () { at = (at + 1) % ks.length; g.innerHTML = drawPose(fig, ks[at], B, muscles); };
      }
      return {stop: function () { el.onclick = null; }};
    }
    function tick(now) {
      if (stopped) return;
      if (!el.isConnected) { stopped = true; return; }
      if (!start) start = now;
      var s = (now - start) / 1000;
      if (s - last >= 1 / 30) { last = s; g.innerHTML = drawPose(fig, poseAt(fig, ks, s), B, muscles); }
      raf = root.requestAnimationFrame(tick);
    }
    raf = root.requestAnimationFrame(tick);
    return {stop: function () { stopped = true; if (raf) root.cancelAnimationFrame(raf); }};
  }

  root.GymlogFigure = {svg: svg, play: play, cycle: cycle, builds: Object.keys(BUILDS), _placed: placed, _keys: keys};
})(typeof window !== 'undefined' ? window : globalThis);
