/* 의성 지오트립 — ‘만들어진 순서’: 땅이 만들어진 순서를 그림으로 넘겨 보기 (v12, 2026-12)
   · 명소마다 4~5장. 같은 자리를 칼로 자른 듯 옆에서 본 단면 그림이라, 넘기면 땅이 바뀌는 모습이 보인다.
   · 글(t 제목, w 때, x 설명)은 data-sites-1.js, data-sites-2.js의 steps에 있다. 그림 수와 steps 수가 같아야 한다.
   · 그림은 D.<명소id>(g, n)가 그린다(n은 1부터). 붓은 scenes.js의 GEO.scene.kit을 함께 쓴다.
   · 그림 속 이름표는 LAB.<명소id>[n-1]에 [가로, 세로, 글, 꼬리]로 적는다. 가로·세로는 그림에 대한 비율(0~1),
     꼬리는 가리키는 쪽: 'd' 아래, 'u' 위, 'l' 왼쪽, 'r' 오른쪽, 없으면 그 자리에 그대로 얹는다. */
(function () {
  'use strict';
  var GEO = window.GEO = window.GEO || {}, K = GEO.scene && GEO.scene.kit; if (!K) return;
  var TAU = Math.PI * 2, tone = K.tone, mix = K.mix, rgba = K.rgba, rng = K.rng, pick = K.pick;
  var D = {}, LAB = {};

  /* ---------- 자리 잡기: 가로 0~1에 대한 높이 0~1의 함수로 땅의 모양을 적는다 ---------- */
  function val(f, x) { return typeof f === 'function' ? f(x) : f; }
  /* 점들을 부드럽게 지나는 곡선 */
  function sp(p) {
    var n = p.length, m = p.map(function (q, i) { var a = p[Math.max(0, i - 1)], b = p[Math.min(n - 1, i + 1)]; return (b[1] - a[1]) / ((b[0] - a[0]) || 1); });
    return function (x) {
      if (x <= p[0][0]) return p[0][1]; if (x >= p[n - 1][0]) return p[n - 1][1];
      var i = 0; while (x > p[i + 1][0]) i++;
      var h = p[i + 1][0] - p[i][0], t = (x - p[i][0]) / h, t2 = t * t, t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * p[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (3 * t2 - 2 * t3) * p[i + 1][1] + (t3 - t2) * h * m[i + 1];
    };
  }
  function dn(f, d) { return function (x) { return val(f, x) + val(d, x); }; }
  function wav(f, a, p, k) { k = k || 9; return function (x) { return val(f, x) + a * (Math.sin(x * k + p) * 0.65 + Math.sin(x * k * 2.3 + p * 1.7) * 0.35); }; }
  function ln(g, f, n, x0, x1) { var a = [], i, x; n = n || 48; x0 = x0 == null ? -0.02 : x0; x1 = x1 == null ? 1.02 : x1; for (i = 0; i <= n; i++) { x = x0 + (x1 - x0) * i / n; a.push([x * g.w, val(f, x) * g.h]); } return a; }
  function px(g, p) { return p.map(function (q) { return [q[0] * g.w, q[1] * g.h]; }); }

  /* ---------- 하늘과 먼 풍경 ---------- */
  var SKY = {
    day: ['#6fb0de', '#b5d8ea', '#e9f1ea'], warm: ['#7fb5dc', '#cbdfe2', '#f6ead0'], rain: ['#566874', '#8696a0', '#b9c4c8'], dry: ['#74b4e2', '#cde1e3', '#fbe3ad'],
    ash: ['#3a3634', '#6d5c52', '#c58c62'], haze: ['#8a9197', '#b5b3ac', '#dccfb9'], now: ['#58a4dd', '#a5d1ee', '#e6f2ef'], cold: ['#8aa6bd', '#c1d2de', '#eaf0f3']
  };
  function heaven(g, m, o) {
    o = o || {}; var c = g.c; K.sky(c, g.w, g.h, SKY[m] || SKY.day, o.y || 0.48);
    if (o.sun) { K.glow(c, o.sun[0] * g.w, o.sun[1] * g.h, g.h * 0.36, '#fff0c0', 0.95, 'screen'); K.ell(c, o.sun[0] * g.w, o.sun[1] * g.h, g.u * 3.1, g.u * 3.1, 0, '#fff7dc'); }
    (o.clouds || []).forEach(function (q, i) { K.cloud(c, q[0] * g.w, q[1] * g.h, q[2] * g.u, rng(40 + i), q[3] || 0.85); });
  }
  function hills(g, y, amp, col, seed, base, o) {
    var R = rng(seed); o = o || {};
    K.mountain(g.c, g.w, K.ridgePts(g.w, y * g.h, amp * g.h, R, o.f || 1, o.r == null ? 1 : o.r, o.dip), base * g.h, col, R, { mist: o.mist || '#d9e6e4', ma: o.ma == null ? 0.45 : o.ma, tex: 0.28, shade: o.shade || 0.9, trees: o.trees ? o.trees * g.u : 0, ta: 0.24 });
  }
  function peak(g, f, base, col, seed, o) { o = o || {}; K.mountain(g.c, g.w, ln(g, f, 60, 0, 1), base * g.h, col, rng(seed), { mist: o.mist || '#cfdcd6', ma: o.ma == null ? 0.3 : o.ma, tex: 0.36, shade: o.shade || 1.2, trees: o.trees ? o.trees * g.u : 0, ta: 0.24 }); }
  function storm(g, x, y, s, seed, col) {
    var R = rng(seed || 5), c = g.c, i; col = col || '#6f7b85';
    for (i = 0; i < 26; i++) { var t = i / 26, r = s * g.u * (0.5 + R() * 0.6); K.pebble(c, (x + (R() - 0.5) * s * 0.055) * g.w, y * g.h - (1 - t) * s * g.u * 0.9 + R() * s * g.u * 0.5, r * 1.25, r * 0.8, 0, tone(col, (R() - 0.5) * 0.16 - t * 0.06), null); }
  }
  function rain(g, x0, x1, y0, y1, n, seed, a) { var R = rng(seed || 6), c = g.c, i; c.save(); c.strokeStyle = 'rgba(222,238,248,' + (a || 0.5) + ')'; c.lineWidth = Math.max(0.6, g.u * 0.24); c.lineCap = 'round'; c.beginPath(); for (i = 0; i < n; i++) { var x = (x0 + R() * (x1 - x0)) * g.w, y = (y0 + R() * (y1 - y0)) * g.h, l = g.u * (2 + R() * 2.4); c.moveTo(x, y); c.lineTo(x - l * 0.22, y + l); } c.stroke(); c.restore(); }

  /* ---------- 땅 위: 지평선(hz)에서 자른 면의 위 가장자리(f)까지 펼쳐진 평지 ---------- */
  function land(g, hz, f, far, near, seed, draw) {
    var c = g.c, a = ln(g, f), y0 = hz * g.h, yb = y0 + 1, i, R = rng(seed || 5); a.forEach(function (p) { yb = Math.max(yb, p[1]); });
    c.save(); c.beginPath(); c.moveTo(-2, y0); c.lineTo(g.w + 2, y0); for (i = a.length - 1; i >= 0; i--) c.lineTo(a[i][0], a[i][1] + 1); c.closePath();
    var q = c.createLinearGradient(0, y0, 0, yb); q.addColorStop(0, far); q.addColorStop(1, near); c.fillStyle = q; c.fill(); c.clip();
    K.tex(c, 'fbm', 0, y0, g.w, yb - y0, 0.55, 'soft-light', 2.6, 0.34, R() * 256, R() * 256);
    K.tex(c, 'fine', 0, y0, g.w, yb - y0, 0.26, 'overlay', 0.9, 0.3, R() * 128, 0);
    if (draw) draw(c, y0, yb);
    c.restore();
  }
  /* 물의 표면(멀리서 가까이로) */
  function sea(g, hz, f, seed, o) {
    o = o || {}; land(g, hz, f, o.far || '#cfe2e4', o.near || '#5c9cab', seed, function (c, y0, yb) {
      var R = rng((seed || 5) + 1), i; c.lineCap = 'round';
      for (i = 0; i < 70; i++) { var t = Math.pow(R(), 0.7), y = y0 + (yb - y0) * t, l = g.w * (0.012 + 0.05 * t) * (0.5 + R()), x = R() * g.w; c.strokeStyle = R() < 0.7 ? 'rgba(255,255,255,' + (0.12 + R() * 0.25) + ')' : 'rgba(16,60,78,.22)'; c.lineWidth = Math.max(0.5, t * g.u * 0.34); c.beginPath(); c.moveTo(x, y); c.lineTo(x + l, y); c.stroke(); }
      if (o.draw) o.draw(c, y0, yb);
    });
  }
  /* 땅 위를 흐르는 물길: p는 먼 곳 → 가까운 곳, w0·w1은 폭(u 단위). 눕혀 본 폭이 되게 세로를 눌러 그린다 */
  function stream(g, p, w0, w1, o) {
    o = o || {}; var c = g.c, ky = o.ky || 2.6, q = K.spline(px(g, p).map(function (t) { return [t[0], t[1] * ky]; }), 12), N = q.length;
    var rib = function (k) { return K.ribbon(q, function (t) { var j = q.indexOf(t) / (N - 1); return (w0 + (w1 - w0) * Math.pow(j, o.pw || 1.5)) * g.u * k; }).map(function (t) { return [t[0], t[1] / ky]; }); };
    K.poly(c, rib(1.28), o.bank || 'rgba(84,62,40,.4)');
    var y0 = p[0][1] * g.h, y1 = p[p.length - 1][1] * g.h, gr = c.createLinearGradient(0, Math.min(y0, y1), 0, Math.max(y0, y1) + 1); gr.addColorStop(0, o.far || '#d6e8ec'); gr.addColorStop(1, o.near || '#5d9db2'); K.poly(c, rib(1), gr);
    c.save(); K.path(c, rib(0.94)); c.clip(); c.strokeStyle = o.hi || 'rgba(255,255,255,.4)'; c.lineCap = 'round';
    [-0.5, 0.05, 0.55].forEach(function (off, k) { c.lineWidth = Math.max(0.5, w1 * g.u * 0.045); c.setLineDash([g.u * (3 + k), g.u * (4 - k * 0.6)]); c.beginPath(); q.forEach(function (t, i) { var j = i / (N - 1), hw = (w0 + (w1 - w0) * Math.pow(j, o.pw || 1.5)) * g.u; var b = q[Math.min(N - 1, i + 1)], a = q[Math.max(0, i - 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, x = t[0] - dy / l * hw * off, y = (t[1] + dx / l * hw * off) / ky; if (i) c.lineTo(x, y); else c.moveTo(x, y); }); c.stroke(); });
    c.restore();
  }

  /* ---------- 자른 면의 층 ---------- */
  var COL = { gravel: '#b89f7e', sand: '#dcbd7c', mud: '#93696c', gray: '#80888b', shale: '#565e64', black: '#40464b', ash: '#c3c0b4', tuff: '#94a391', basalt: '#45474b', rhyo: '#cdb9a6', old: '#a0948a', cover: '#b7a079', cover2: '#9c8a72', soil: '#8a6a47', lime: '#e4dcc6' };
  var GC = ['#a39c92', '#e6e0d3', '#b79f8d', '#8d8078', '#cbb79b', '#9aa0a0'];
  function box(a, b) { var x0 = a[0][0], x1 = a[a.length - 1][0], y0 = Infinity, y1 = -Infinity; a.concat(b).forEach(function (p) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }); return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }; }
  function dots(c, b, R, u, cols, s, k, a) { K.specks(c, b.x, b.y, b.w, b.h, Math.min(1500, Math.round(b.w * b.h / (u * u) * k)), cols, R, u * s, a); }
  var DET = {
    gravel: function (c, b, R, u, o) {
      var s = u * (o.s || 1.35), n = Math.min(900, Math.round(b.w * b.h / (s * s) * (o.d || 0.3))), i; dots(c, b, R, u, ['#8b6b42', '#e7d3a8'], 0.15, 0.9, 0.55);
      for (i = 0; i < n; i++) { var r = s * (0.4 + R() * R() * 1.5); K.pebble(c, b.x + R() * b.w, b.y + R() * b.h, r * 1.32, r * 0.82, -0.34 + (R() - 0.5) * 0.5, pick(R, GC), 'rgba(50,36,22,.42)'); }
    },
    sand: function (c, b, R, u, o, t, m) { dots(c, b, R, u, ['#a67c3a', '#f7e6ba', '#8a6630', '#cda25a'], 0.16, 1.6, 0.6); if (o.lam !== 0) K.lamin(c, t, m, o.lam || 3, 'rgba(122,86,34,.3)', 'rgba(255,246,220,.3)', u * 0.2); },
    mud: function (c, b, R, u, o, t, m) { if (o.lam !== 0) K.lamin(c, t, m, o.lam || Math.max(3, Math.min(14, Math.round(b.h / (u * 2.4)))), 'rgba(42,18,26,.22)', 'rgba(255,232,230,.16)', u * 0.2); },
    gray: function (c, b, R, u, o, t, m) { K.lamin(c, t, m, o.lam || Math.max(3, Math.min(16, Math.round(b.h / (u * 2)))), 'rgba(24,32,38,.28)', 'rgba(240,248,250,.18)', u * 0.2); },
    shale: function (c, b, R, u, o, t, m) { K.lamin(c, t, m, o.lam || Math.max(4, Math.min(24, Math.round(b.h / (u * 1.3)))), 'rgba(12,16,20,.38)', 'rgba(220,232,238,.17)', u * 0.2); },
    black: function (c, b, R, u, o, t, m) { K.lamin(c, t, m, o.lam || Math.max(4, Math.min(26, Math.round(b.h / (u * 1.3)))), 'rgba(0,0,0,.42)', 'rgba(210,222,230,.14)', u * 0.2); },
    ash: function (c, b, R, u) { dots(c, b, R, u, ['#8f8c80', '#ffffff', '#a59f8f'], 0.18, 1.2, 0.6); },
    tuff: function (c, b, R, u, o) {
      dots(c, b, R, u, ['#ffffff', '#6d7c6b', '#e9d9d0', '#56655a'], 0.2, 1.5, 0.55); var n = o.clast == null ? Math.min(60, Math.round(b.w * b.h / (u * u) / 40)) : o.clast, i;
      for (i = 0; i < n; i++) { var x = b.x + R() * b.w, y = b.y + R() * b.h, s = u * (0.8 + R() * 1.3); c.fillStyle = pick(R, ['#7d5570', '#8b6480', '#6b4a60']); c.beginPath(); c.moveTo(x - s, y); c.lineTo(x - s * 0.2, y - s * 0.42); c.lineTo(x + s, y - s * 0.12); c.lineTo(x + s * 0.3, y + s * 0.4); c.closePath(); c.fill(); c.strokeStyle = 'rgba(255,255,255,.25)'; c.lineWidth = u * 0.12; c.stroke(); }
    },
    basalt: function (c, b, R, u) { var n = Math.min(300, Math.round(b.w * b.h / (u * u) * 0.28)), i; for (i = 0; i < n; i++) { var x = b.x + R() * b.w, y = b.y + R() * b.h, r = u * (0.18 + R() * 0.36); K.ell(c, x, y, r * 1.2, r, 0, 'rgba(8,9,11,.75)'); c.strokeStyle = 'rgba(255,255,255,.2)'; c.lineWidth = u * 0.1; c.beginPath(); c.arc(x, y, r, 0.3, 2.2); c.stroke(); } },
    rhyo: function (c, b, R, u, o, t, m) { dots(c, b, R, u, ['#ffffff', '#a88f80', '#8c7466'], 0.16, 1, 0.5); K.lamin(c, t, m, 5, 'rgba(110,80,66,.25)', 'rgba(255,250,244,.3)', u * 0.24); },
    /* 바탕의 오래된 암석(변성암): 물결치는 줄무늬 */
    old: function (c, b, R, u) { c.lineWidth = u * 0.34; for (var k = 0, y = b.y - b.h * 0.3; y < b.y + b.h * 1.2; y += u * 2.1, k++) { c.strokeStyle = k % 3 === 1 ? 'rgba(255,246,236,.3)' : 'rgba(58,44,40,.26)'; c.beginPath(); for (var x = b.x; x <= b.x + b.w; x += u * 3) { var yy = y + Math.sin(x / (u * 11) + k * 0.35) * u * 1.7 + Math.sin(x / (u * 4.3) + k) * u * 0.5 + (x - b.x) * 0.1; if (x === b.x) c.moveTo(x, yy); else c.lineTo(x, yy); } c.stroke(); } },
    cover: function (c, b, R, u, o, t, m) { dots(c, b, R, u, ['#7c6238', '#efdcb0'], 0.17, 0.9, 0.5); K.lamin(c, t, m, o.lam || 3, 'rgba(90,66,30,.3)', 'rgba(255,244,214,.25)', u * 0.22); },
    lime: function (c, b, R, u, o, t, m) { K.lamin(c, t, m, o.lam || 5, 'rgba(96,84,60,.4)', 'rgba(255,255,255,.4)', u * 0.3); }
  };
  DET.cover2 = DET.cover; DET.soil = DET.ash;
  /* 층 하나: 위(t)와 아래(m) 경계 사이를 채운다. o.hard = 굳은 암석(또렷한 경계와 세로 틈), o.col 색, o.x0·x1 범위 */
  function bed(g, t, m, kind, seed, o) {
    o = o || {}; var c = g.c, u = g.u, col = o.col || COL[kind], R = rng(seed || 9), a = ln(g, t, o.n, o.x0, o.x1), b = ln(g, m, o.n, o.x0, o.x1), q = box(a, b), i;
    for (i = 0; i < a.length; i++) if (b[i][1] < a[i][1]) b[i][1] = a[i][1];
    if (o.hard) col = mix(tone(col, -0.07), '#6f6a62', 0.08);
    c.save(); K.bandPath(c, a, b);
    var gr = c.createLinearGradient(0, q.y, 0, q.y + q.h); gr.addColorStop(0, tone(col, 0.1)); gr.addColorStop(1, tone(col, -0.12)); c.fillStyle = gr; c.fill(); c.clip();
    if (DET[kind]) DET[kind](c, q, R, u, o, a, b);
    K.rockTex(c, q.x, q.y, q.w, q.h, R, o.hard ? 0.55 : 0.32, o.hard ? 0.36 : 0.2, o.hard ? 0.3 : 0.12);
    if (o.hard && o.crk !== 0) { c.strokeStyle = 'rgba(22,16,12,.4)'; c.lineWidth = u * 0.2; for (i = 0; i < (o.crk || 14); i++) { var x = q.x + R() * q.w, k = Math.max(0, Math.min(a.length - 1, Math.round((x - q.x) / q.w * (a.length - 1)))), y0 = a[k][1], y1 = b[k][1], s = y0 + (y1 - y0) * R() * 0.4, e = Math.min(y1, s + (y1 - y0) * (0.3 + R() * 0.6)); c.beginPath(); c.moveTo(x, s); c.lineTo(x + (R() - 0.5) * u * 1.4, (s + e) / 2); c.lineTo(x + (R() - 0.5) * u * 1.6, e); c.stroke(); } }
    if (o.draw) o.draw(c, q);
    c.restore();
    if (o.line !== 0) K.bedLine(c, a, Math.max(0.7, u * 0.32), rgba(tone(col, -0.6), o.hard ? 0.75 : 0.45), 'rgba(255,255,255,' + (o.hard ? 0.24 : 0.18) + ')');
  }
  /* 층 여러 겹: [[종류, 위 경계, 옵션], …], 맨 아래 경계 fl */
  function beds(g, L, fl, seed, o) { L.forEach(function (q, i) { var p = {}, k; for (k in o || {}) p[k] = o[k]; for (k in q[2] || {}) p[k] = q[2][k]; bed(g, q[1], i + 1 < L.length ? L[i + 1][1] : fl == null ? 1.05 : fl, q[0], (seed || 60) + i * 7, p); }); }
  /* 땅 모양(f) 아래쪽에만 그리기 */
  function under(g, f, draw, x0, x1) { var c = g.c, a = ln(g, f, 80, x0, x1); c.save(); c.beginPath(); c.moveTo(a[0][0], g.h + 4); a.forEach(function (p) { c.lineTo(p[0], p[1]); }); c.lineTo(a[a.length - 1][0], g.h + 4); c.closePath(); c.clip(); draw(c); c.restore(); }
  /* 자른 면의 위 가장자리: 앞으로 튀어나온 턱처럼 */
  var RIM = { turf: ['#5b7a3a', '#9cc06a'], wet: ['#6b4a4a', '#c9a59b'], sand: ['#a58248', '#f4e2b2'], rock: ['#5a5148', '#e6ddcf'], ash: ['#6f6d66', '#eceae2'], mud: ['#5d4a46', '#c4ada3'], snow: ['#9fb4c2', '#ffffff'] };
  function rim(g, f, kind, seed, x0, x1) {
    var c = g.c, u = g.u, a = ln(g, f, 70, x0, x1), q = RIM[kind] || RIM.turf; c.save(); c.lineJoin = c.lineCap = 'round';
    c.strokeStyle = 'rgba(18,12,8,.34)'; c.lineWidth = u * 1.2; K.path(c, K.shift(a, u * 0.75), true); c.stroke();
    c.strokeStyle = q[0]; c.lineWidth = u * 1.15; K.path(c, a, true); c.stroke();
    c.strokeStyle = q[1]; c.lineWidth = u * 0.42; K.path(c, K.shift(a, -u * 0.42), true); c.stroke(); c.restore();
    if (kind === 'turf') { var R = rng(seed || 4), i; c.save(); c.lineCap = 'round'; for (i = 0; i < 90; i++) { var p = a[Math.floor(R() * a.length)], x = p[0] + (R() - 0.5) * u * 3, l = u * (0.7 + R() * 1.3); c.strokeStyle = pick(R, ['#4f7033', '#7ea24d', '#a9c877']); c.lineWidth = u * 0.2; c.beginPath(); c.moveTo(x, p[1]); c.lineTo(x + (R() - 0.5) * l * 0.7, p[1] - l); c.stroke(); } c.restore(); }
  }
  /* 깎여 나간 땅: 점선과 옅은 빗금 */
  function ghost(g, f0, f1, x0, x1) {
    var c = g.c, u = g.u, a = ln(g, f0, 60, x0, x1), b = ln(g, f1, 60, x0, x1), i; for (i = 0; i < a.length; i++) if (a[i][1] > b[i][1]) a[i][1] = b[i][1];
    c.save(); K.bandPath(c, a, b); c.fillStyle = 'rgba(255,248,232,.3)'; c.fill(); c.clip(); c.strokeStyle = 'rgba(92,74,52,.3)'; c.lineWidth = u * 0.22; c.beginPath(); for (i = -g.h; i < g.w; i += u * 3.2) { c.moveTo(i, g.h); c.lineTo(i + g.h, 0); } c.stroke(); c.restore();
    c.save(); c.setLineDash([u * 2, u * 1.4]); c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = u * 0.95; K.path(c, a, true); c.stroke(); c.strokeStyle = 'rgba(74,54,34,.95)'; c.lineWidth = u * 0.45; c.stroke(); c.restore();
  }
  /* 사층리: 묶음마다 오른쪽으로 내려가는 비스듬한 줄 */
  function xbed(g, t, m, sets, seed, o) {
    o = o || {}; var c = g.c, u = g.u, R = rng(seed || 3), k, x, x0 = o.x0 == null ? -0.02 : o.x0, x1 = o.x1 == null ? 1.02 : o.x1;
    c.save(); K.bandPath(c, ln(g, t, 40, x0, x1), ln(g, m, 40, x0, x1)); c.clip(); c.lineWidth = u * 0.26;
    for (k = 0; k < sets; k++) { var a = k / sets, b = (k + 1) / sets, dx = (o.dx || 0.085) * (0.85 + R() * 0.3);
      for (x = x0 - 0.14; x < x1 + 0.02; x += (o.gap || 0.021) * (0.75 + R() * 0.5)) { var ya = val(t, x) + (val(m, x) - val(t, x)) * a, xe = x + dx, yb = val(t, xe) + (val(m, xe) - val(t, xe)) * b; c.strokeStyle = R() < 0.6 ? 'rgba(112,76,26,.5)' : 'rgba(255,244,212,.5)'; c.beginPath(); c.moveTo(x * g.w, ya * g.h); c.quadraticCurveTo((x + dx * 0.42) * g.w, (yb - (yb - ya) * 0.12) * g.h, xe * g.w, yb * g.h); c.stroke(); }
      if (k) K.bedLine(c, ln(g, function (q) { return val(t, q) + (val(m, q) - val(t, q)) * a; }, 40, x0, x1), u * 0.3, 'rgba(84,54,16,.65)', 'rgba(255,246,218,.35)'); }
    c.restore();
  }
  /* 물속(자른 면): 수면 sf에서 바닥 bf까지 */
  function tank(g, sf, bf, o) {
    o = o || {}; var c = g.c, a = ln(g, sf, 40, o.x0, o.x1), b = ln(g, bf, 40, o.x0, o.x1), q = box(a, b), R = rng(o.seed || 3), i; for (i = 0; i < a.length; i++) if (b[i][1] < a[i][1]) b[i][1] = a[i][1];
    c.save(); K.bandPath(c, a, b); var gr = c.createLinearGradient(0, q.y, 0, q.y + q.h); gr.addColorStop(0, o.top || '#86c3cc'); gr.addColorStop(0.45, o.mid || '#4b93a8'); gr.addColorStop(1, o.bot || '#245a73'); c.fillStyle = gr; c.fill(); c.clip();
    K.tex(c, 'fbm', q.x, q.y, q.w, q.h, 0.4, 'soft-light', 3, 0.5, 31, 77);
    if (o.ray) for (i = 0; i < 7; i++) { var x = q.x + q.w * (0.02 + i * 0.15 + R() * 0.05), wd = g.w * (0.02 + R() * 0.035), rg = c.createLinearGradient(0, q.y, 0, q.y + q.h); rg.addColorStop(0, 'rgba(255,252,224,' + o.ray + ')'); rg.addColorStop(1, 'rgba(255,252,224,0)'); K.poly(c, [[x, q.y], [x + wd, q.y], [x + wd * 2.2 - q.h * 0.4, q.y + q.h], [x - q.h * 0.4, q.y + q.h]], rg); }
    if (o.draw) o.draw(c, q); c.restore();
    c.save(); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = g.u * 0.42; K.path(c, a, true); c.stroke(); c.restore();
  }
  /* 가라앉는 알갱이 */
  function fall(g, x0, x1, y0, y1, n, cols, s, seed) { var R = rng(seed || 8), c = g.c, i; for (i = 0; i < n; i++) { var x = (x0 + R() * (x1 - x0)) * g.w, y = (y0 + R() * (y1 - y0)) * g.h, r = g.u * s * (0.5 + R()); c.strokeStyle = 'rgba(255,255,255,.14)'; c.lineWidth = r * 0.8; c.beginPath(); c.moveTo(x, y - r * 5); c.lineTo(x, y); c.stroke(); K.ell(c, x, y, r, r * 0.8, 0, pick(R, cols)); } }

  /* ---------- 생물과 소품 ---------- */
  /* 백악기의 침엽수. x, y는 밑동(화소), s는 키 */
  function conifer(g, x, y, s, R, col) {
    var c = g.c, k, n = 6; col = col || '#3f6a45'; c.fillStyle = 'rgba(20,26,16,.22)'; c.beginPath(); c.ellipse(x + s * 0.08, y, s * 0.2, s * 0.035, 0, 0, TAU); c.fill(); c.fillStyle = '#54402e'; c.fillRect(x - s * 0.022, y - s * 0.3, s * 0.044, s * 0.3);
    for (k = 0; k < n; k++) { var t = k / (n - 1), yy = y - s * (0.15 + t * 0.62), ww = s * (0.23 - t * 0.17) * (0.9 + R() * 0.2), hh = s * 0.24; K.poly(c, [[x - ww, yy], [x - ww * 0.4, yy - hh * 0.42], [x, yy - hh], [x, yy + s * 0.012]], tone(col, 0.16)); K.poly(c, [[x + ww, yy], [x + ww * 0.4, yy - hh * 0.42], [x, yy - hh], [x, yy + s * 0.012]], tone(col, -0.2)); }
  }
  /* 소철·고사리처럼 둥글게 퍼지는 잎 */
  function cycad(g, x, y, s, R, col) { var c = g.c, k, n = 11; col = col || '#5d8a49'; c.fillStyle = '#6a5238'; c.beginPath(); c.ellipse(x, y - s * 0.14, s * 0.09, s * 0.17, 0, 0, TAU); c.fill(); c.lineCap = 'round'; for (k = 0; k < n; k++) { var a = -Math.PI * (0.06 + 0.88 * k / (n - 1)), l = s * (0.6 + R() * 0.25), ex = x + Math.cos(a) * l, ey = y - s * 0.26 + Math.sin(a) * l * 0.72 + Math.abs(Math.cos(a)) * s * 0.2; c.strokeStyle = k % 3 ? tone(col, k % 2 ? 0.14 : -0.12) : tone(col, 0.3); c.lineWidth = s * 0.07; c.beginPath(); c.moveTo(x, y - s * 0.28); c.quadraticCurveTo(x + Math.cos(a) * l * 0.5, y - s * 0.34 + Math.sin(a) * l * 0.85, ex, ey); c.stroke(); } }
  /* 옛 숲: 지평선 가까이 줄지어 선 침엽수 */
  function grove(g, x0, x1, y, s, n, seed, col) { var R = rng(seed), a = [], i; for (i = 0; i < n; i++) a.push([x0 + R() * (x1 - x0), y + (R() - 0.5) * 0.02, s * (0.7 + R() * 0.6)]); a.sort(function (p, q) { return p[1] - q[1]; }); a.forEach(function (q) { conifer(g, q[0] * g.w, q[1] * g.h, q[2] * g.u, R, col ? mix(col, pick(R, ['#33583b', '#4d7a4c']), 0.35) : pick(R, ['#3f6a45', '#4a7748', '#365f45'])); }); }
  /* 오늘의 나무 */
  function tree(g, x, y, r, R, pal) { var c = g.c; c.strokeStyle = '#5b4632'; c.lineWidth = r * 0.24; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y + r * 0.1); c.lineTo(x + r * 0.06, y - r * 1.1); c.stroke(); K.crown(c, x, y - r * 1.45, r, pal || pick(R, [K.LEAF.sum, K.LEAF.deep, K.LEAF.dry]), R); }
  /* 땅 모양을 따라 선 숲 */
  function woods(g, f, x0, x1, n, r, seed, o) { o = o || {}; var R = rng(seed), a = [], i; for (i = 0; i < n; i++) { var x = x0 + (x1 - x0) * (i + R() * 0.9) / n; a.push([x, val(f, x) + R() * (o.dy || 0.012), r * (0.7 + R() * 0.65), R()]); } a.sort(function (p, q) { return p[1] - q[1]; }); a.forEach(function (q) { if (q[3] < (o.pine == null ? 0.3 : o.pine)) conifer(g, q[0] * g.w, q[1] * g.h, q[2] * g.u * 3.3, R, '#3b6b49'); else tree(g, q[0] * g.w, q[1] * g.h, q[2] * g.u, R, o.pal); }); }
  function car(g, x, y, s, col) { var c = g.c; c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(x, y, s * 1.1, s * 0.13, 0, 0, TAU); c.fill(); c.fillStyle = col; K.rrect(c, x - s, y - s * 0.62, s * 2, s * 0.46, s * 0.14); c.fill(); K.rrect(c, x - s * 0.55, y - s * 1.0, s * 1.15, s * 0.46, s * 0.2); c.fill(); c.fillStyle = '#cfe6f2'; c.fillRect(x - s * 0.42, y - s * 0.92, s * 0.4, s * 0.3); c.fillRect(x + s * 0.06, y - s * 0.92, s * 0.4, s * 0.3); [-0.56, 0.56].forEach(function (k) { K.ell(c, x + s * k, y - s * 0.16, s * 0.21, s * 0.21, 0, '#1f2326'); K.ell(c, x + s * k, y - s * 0.16, s * 0.09, s * 0.09, 0, '#aeb6ba'); }); }
  /* 화살표: 힘·물·모래·솟아오름·찬 바람·따뜻한 바람 */
  var ARR = { force: '#ff7340', water: '#eaf7ff', sand: '#ffe6a3', up: '#ffd24d', cold: '#7ed2ff', warm: '#ff8b5e', dark: '#2f3a3c' };
  function arr(g, x0, y0, x1, y1, k, s) { K.arrow(g.c, x0 * g.w, y0 * g.h, x1 * g.w, y1 * g.h, ARR[k] || k, g.u * (s || 1.1)); }
  /* 휘어지는 화살표 */
  function curl(g, p, k, s) { var c = g.c, q = K.spline(px(g, p), 14), N = q.length, lw = g.u * (s || 1.1), a = q[N - 1], b = q[N - 5]; [['rgba(0,0,0,.3)', 2.4], [ARR[k] || k, 0]].forEach(function (t) { c.save(); c.strokeStyle = t[0]; c.lineCap = c.lineJoin = 'round'; c.lineWidth = lw + t[1]; K.path(c, q.slice(0, N - 3), true); c.stroke(); c.restore(); }); K.arrow(c, b[0], b[1], a[0], a[1], ARR[k] || k, lw); }
  /* 뭉게뭉게 솟는 화산재 구름 */
  function billow(g, x, y, rx, ry, n, r, col, seed) { var R = rng(seed), c = g.c, a = [], i; for (i = 0; i < n; i++) { var t = R() * TAU, d = Math.sqrt(R()); a.push([x + Math.cos(t) * d * rx, y + Math.sin(t) * d * ry, r * (0.55 + R() * 0.8)]); } a.sort(function (p, q) { return p[1] - q[1]; }); a.forEach(function (q) { var s = q[2] * g.u; K.pebble(c, q[0] * g.w, q[1] * g.h, s, s * 0.9, 0, tone(col, (R() - 0.5) * 0.2), 'rgba(24,20,18,.16)'); }); }
  /* 물속의 흙탕물처럼 번지는 구름 */
  function murk(g, x, y, rx, ry, n, r, col, a, seed) { var R = rng(seed), i; for (i = 0; i < n; i++) { var t = R() * TAU, d = Math.sqrt(R()), s = r * g.u * (0.5 + R() * 0.9); K.glow(g.c, (x + Math.cos(t) * d * rx) * g.w, (y + Math.sin(t) * d * ry) * g.h, s, tone(col, (R() - 0.45) * 0.3), a, 'source-over'); } }
  /* 땅속의 마그마 */
  function magma(g, x, y, rx, ry, pal) { var c = g.c; pal = pal || ['#fff0a8', '#ffb347', '#ef5f28', '#8d2a18']; K.glow(c, x * g.w, y * g.h, Math.max(rx * g.w, ry * g.h) * 1.5, pal[2], 0.55, 'source-over'); c.save(); c.translate(x * g.w, y * g.h); c.scale(rx * g.w, ry * g.h); var q = c.createRadialGradient(-0.2, -0.25, 0.05, 0, 0, 1); q.addColorStop(0, pal[0]); q.addColorStop(0.35, pal[1]); q.addColorStop(0.75, pal[2]); q.addColorStop(1, pal[3]); c.fillStyle = q; c.beginPath(); c.arc(0, 0, 1, 0, TAU); c.fill(); c.restore(); }
  function hot(c, y0, y1, pal) { pal = pal || ['#fff0a8', '#ffb347', '#ef5f28']; var q = c.createLinearGradient(0, y0, 0, y1); q.addColorStop(0, pal[2]); q.addColorStop(0.5, pal[1]); q.addColorStop(1, pal[0]); return q; }
  /* 돋보기 그림: 둥근 테 안에 확대해서 그린다 */
  function lens(g, x, y, r, draw, tx, ty) { var c = g.c, X = x * g.w, Y = y * g.h, Q = r * g.h; if (tx != null) { c.save(); c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = g.u * 0.45; c.setLineDash([g.u, g.u * 0.8]); c.beginPath(); c.moveTo(X, Y); c.lineTo(tx * g.w, ty * g.h); c.stroke(); c.restore(); K.ell(c, tx * g.w, ty * g.h, g.u * 1.1, g.u * 1.1, 0, null, '#ffffff'); } c.save(); c.shadowColor = 'rgba(0,0,0,.4)'; c.shadowBlur = g.u * 3; K.ell(c, X, Y, Q, Q, 0, '#dfe9ea'); c.restore(); c.save(); c.beginPath(); c.arc(X, Y, Q, 0, TAU); c.clip(); draw(c, X, Y, Q); c.restore(); c.lineWidth = g.u * 0.9; K.ell(c, X, Y, Q, Q, 0, null, '#ffffff'); c.lineWidth = g.u * 0.25; K.ell(c, X, Y, Q + g.u * 0.5, Q + g.u * 0.5, 0, null, 'rgba(30,40,40,.55)'); }
  function done(g, o) { o = o || {}; K.finish(g.c, g.w, g.h, { warm: o.warm == null ? 0.3 : o.warm, cool: o.cool == null ? 0.2 : o.cool, vig: o.vig == null ? 0.16 : o.vig, grain: 0.05 }); }

  /* ================= ① 쌍호리 퇴적층 ================= */
  D.ssangho = function (g, n) {
    var c = g.c, u = g.u, R = rng(21), i, hz = 0.38;
    var S = [null,
      sp([[0, 0.17], [0.12, 0.22], [0.24, 0.42], [0.36, 0.63], [0.55, 0.73], [1, 0.72]]),
      sp([[0, 0.17], [0.12, 0.22], [0.24, 0.4], [0.33, 0.48], [0.6, 0.57], [1, 0.61]]),
      sp([[0, 0.17], [0.12, 0.22], [0.24, 0.39], [0.34, 0.45], [0.6, 0.48], [1, 0.495]]),
      sp([[0, 0.27], [0.15, 0.32], [0.3, 0.37], [0.5, 0.39], [1, 0.4]]),
      sp([[0, 0.52], [0.13, 0.38], [0.31, 0.27], [0.47, 0.33], [0.66, 0.54], [0.83, 0.65], [1, 0.68]])], f = S[n];
    if (n < 5) {
      heaven(g, n === 2 ? 'rain' : n === 3 ? 'dry' : 'day', { clouds: n === 2 ? [] : [[0.66, 0.12, 4.6], [0.9, 0.2, 3, 0.7]] });
      hills(g, 0.375, 0.07, '#8fb0ad', 3, 0.42);
      peak(g, n < 4 ? sp([[0, 0.05], [0.09, 0.1], [0.19, 0.06], [0.3, 0.17], [0.42, 0.29], [0.56, 0.375], [1, 0.4]]) : sp([[0, 0.18], [0.1, 0.2], [0.22, 0.17], [0.36, 0.27], [0.5, 0.36], [1, 0.4]]), 0.43, '#64866f', 8, { trees: 0.5 });
      if (n === 2) { storm(g, 0.24, 0.07, 6.4, 5); storm(g, 0.6, 0.05, 4.6, 9, '#7d8992'); rain(g, 0.02, 0.62, 0.1, 0.4, 130, 6); }
      land(g, hz, f, n === 3 ? '#c3ad9c' : '#a9c08d', n === 3 ? '#a37c74' : '#86a766', 12, function () {
        if (n === 1) stream(g, [[0.52, 0.4], [0.62, 0.45], [0.58, 0.54], [0.72, 0.62], [0.7, 0.76]], 0.5, 4.2);
        if (n === 2) {
          var fan = px(g, [[0.3, 0.385], [0.42, 0.4], [0.7, 0.45], [1.04, 0.55], [1.04, 0.72], [0.2, 0.72], [0.24, 0.4]]); K.poly(c, fan, '#cbb48c'); K.tex(c, 'fine', 0, 0, g.w, g.h, 0.3, 'overlay', 0.8, 0.3);
          for (i = 0; i < 260; i++) { var t = R(), a = R(), yy = 0.4 + t * 0.2; K.pebble(c, (0.29 + t * 0.1 + a * (0.12 + t * 0.62)) * g.w, yy * g.h, u * (0.3 + t * 1.1) * (0.6 + R() * 0.7) * (1.25 - a * 0.7), u * (0.2 + t * 0.7) * (1.1 - a * 0.6), 0, pick(R, GC), 'rgba(60,44,26,.35)'); }
          [[[0.3, 0.385], [0.36, 0.42], [0.4, 0.47], [0.42, 0.56]], [[0.3, 0.385], [0.42, 0.415], [0.56, 0.46], [0.66, 0.6]], [[0.3, 0.385], [0.48, 0.405], [0.74, 0.45], [0.96, 0.62]]].forEach(function (q, k) { stream(g, q, 0.7, 2.8 - k * 0.5, { near: '#a98d68', far: '#cbb99a', hi: 'rgba(255,250,235,.5)', bank: 'rgba(110,84,50,.35)' }); });
        }
        if (n === 3) { stream(g, [[0.6, 0.39], [0.78, 0.41], [0.74, 0.44], [0.88, 0.5]], 0.5, 3.6); }
        if (n === 4) { stream(g, [[0.56, 0.385], [0.68, 0.39], [0.62, 0.4]], 0.4, 1.4); }
      });
      if (n === 1) { grove(g, 0.62, 0.98, 0.43, 5, 12, 31); grove(g, 0.76, 1, 0.52, 8, 6, 33); }
      if (n === 3) { for (i = 0; i < 5; i++) cycad(g, (0.42 + i * 0.075) * g.w, (0.445 + (i % 2) * 0.012) * g.h, u * 4.6, R); }
      if (n === 4) grove(g, 0.4, 1, 0.392, 6, 13, 35);
    }
    if (n === 1) { beds(g, [['old', f]], 1.05, 60, { hard: 1, crk: 8 }); rim(g, f, 'turf', 4); grove(g, 0.02, 0.24, 0.3, 7, 0, 3); }
    if (n === 2) {
      var b2 = sp([[0.22, 0.4], [0.34, 0.63], [0.5, 0.79], [0.75, 0.88], [1, 0.9]]);
      beds(g, [['old', sp([[0, 0.17], [0.12, 0.22], [0.24, 0.42], [0.34, 0.63], [0.5, 0.79], [0.75, 0.88], [1, 0.9]])]], 1.05, 60, { hard: 1, crk: 8 });
      bed(g, f, b2, 'sand', 71, { x0: 0.235, lam: 5, draw: function () {
        var mg = c.createLinearGradient(0.6 * g.w, 0, g.w, 0); mg.addColorStop(0, 'rgba(147,105,108,0)'); mg.addColorStop(1, 'rgba(147,105,108,.92)'); c.fillStyle = mg; c.fillRect(0, 0, g.w, g.h);
        for (i = 0; i < 900; i++) { var t = Math.pow(R(), 1.35), x = 0.235 + t * 0.62, a = val(f, x), b = val(b2, x), s = u * (2.5 * Math.pow(1 - t, 1.3) + 0.22) * (0.45 + R() * 0.8); K.pebble(c, x * g.w, (a + (b - a) * R()) * g.h, s * 1.3, s * 0.84, -0.34 + (R() - 0.5) * 0.5, pick(R, GC), 'rgba(50,36,22,.4)'); }
      } });
      rim(g, f, 'sand', 4, 0.24); rim(g, f, 'turf', 4, -0.02, 0.24);
      arr(g, 0.33, 0.335, 0.47, 0.375, 'water', 1.2);
    }
    if (n === 3 || n === 4) {
      var top = n === 3 ? f : dn(f, 0.24), th = n === 3 ? [0, 0.095, 0.16, 0.275, 0.345, 0.47, 0.56] : [0, 0.085, 0.14, 0.24, 0.3, 0.42, 0.6], H = n === 4 ? { hard: 1, crk: 9 } : {};
      if (n === 4) beds(g, [['cover', f], ['cover2', wav(dn(f, 0.075), 0.004, 1)], ['cover', wav(dn(f, 0.16), 0.004, 3)]], top, 90);
      beds(g, ['gravel', 'mud', 'gravel', 'mud', 'gravel', 'old'].map(function (k, j) { return [k, wav(dn(top, th[j]), j ? 0.006 : 0, j * 2.1)]; }), 1.05, 60, H);
      /* 왼쪽의 오래된 암석(분지의 가장자리) */
      c.save(); c.beginPath(); K.path(c, px(g, [[-0.02, 0.0], [0.27, n === 3 ? 0.0 : 0.3], [0.31, n === 3 ? 0.44 : 0.4], [0.33, 0.56], [0.38, 0.75], [0.46, 1.04], [-0.02, 1.04]])); c.clip(); beds(g, [['old', n === 3 ? sp([[0, 0.17], [0.12, 0.22], [0.24, 0.39], [0.34, 0.45], [1, 0.45]]) : dn(f, 0.1)]], 1.05, 60, { hard: 1, crk: 8 }); c.restore();
      c.save(); c.strokeStyle = 'rgba(40,28,22,.6)'; c.lineWidth = u * 0.4; K.path(c, K.spline(px(g, n === 3 ? [[0.31, 0.44], [0.33, 0.56], [0.38, 0.75], [0.46, 1.04]] : [[0.32, 0.47], [0.33, 0.56], [0.38, 0.75], [0.46, 1.04]]), 8), true); c.stroke(); c.restore();
      if (n === 4) beds(g, [['cover', f]], dn(f, 0.1), 90, { x1: 0.34 });
      rim(g, f, n === 3 ? 'wet' : 'turf', 4, n === 3 ? 0.3 : -0.02); if (n === 3) rim(g, f, 'turf', 4, -0.02, 0.3);
      if (n === 3) span(g, 0.962, 0.5, 0.96);
      if (n === 4) [0.5, 0.68, 0.86].forEach(function (x) { arr(g, x, 0.44, x, 0.585, 'force', 1.25); });
    }
    if (n === 1) {
      c.save(); c.setLineDash([u * 2, u * 1.5]); c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = u * 0.9; K.path(c, px(g, [[0.3, 0.5], [1.02, 0.5]]), true); c.stroke(); c.strokeStyle = 'rgba(70,50,34,.9)'; c.lineWidth = u * 0.4; c.stroke(); c.restore();
      [0.5, 0.68, 0.86].forEach(function (x) { arr(g, x, 0.525, x, 0.665, 'force', 1.35); });
    }
    if (n === 5) {
      heaven(g, 'now', { clouds: [[0.74, 0.12, 5], [0.95, 0.22, 3, 0.7], [0.1, 0.12, 3.4, 0.7]] }); hills(g, 0.5, 0.12, '#7fa39a', 3, 0.66); hills(g, 0.6, 0.1, '#5f8a62', 14, 0.75, { trees: 0.55 });
      ghost(g, function (x) { return 0.115 + 0.05 * x; }, f);
      under(g, f, function () { beds(g, [['cover', 0.1], ['gravel', 0.22], ['mud', 0.375], ['gravel', 0.435], ['mud', 0.565], ['gravel', 0.62], ['old', 0.78]].map(function (q, j) { return [q[0], wav(function (x) { return q[1] + 0.05 * x; }, 0.006, j * 2.1)]; }), 1.05, 60, { hard: 1, crk: 9 }); });
      rim(g, f, 'turf', 4, -0.02, 0.36); rim(g, f, 'rock', 4, 0.36, 0.78); rim(g, f, 'turf', 6, 0.78);
      woods(g, f, 0.0, 0.3, 9, 2.7, 44); woods(g, f, 0.84, 1.0, 5, 2.6, 46);
      for (i = 0; i < 9; i++) { var fx = 0.4 + i * 0.034, fy = val(f, fx); K.specks(c, fx * g.w - u, fy * g.h - u * 1.5, u * 2, u * 1.2, 7, ['#f6d33c', '#ffe98a', '#6f9a45'], R, u * 0.3); }
      K.person(c, 0.7 * g.w, val(f, 0.7) * g.h, u * 6.6, '#d8543c');
      [0.24, 0.5, 0.76].forEach(function (x) { arr(g, x, 0.975, x, 0.87, 'up', 1.3); });
    }
    done(g);
  };
  LAB.ssangho = [
    [[0.14, 0.5, '오래된 암석'], [0.68, 0.43, '예전 땅 높이'], [0.7, 0.87, '내려앉은 땅 (경상 분지)']],
    [[0.62, 0.36, '선상지 (부채꼴 땅)', 'd'], [0.4, 0.72, '굵은 자갈'], [0.86, 0.74, '고운 흙']],
    [[0.56, 0.535, '자갈·모래'], [0.62, 0.625, '자주색 진흙'], [0.945, 0.75, '약 150m', 'r']],
    [[0.68, 0.36, '위로 덮인 새 흙', 'd'], [0.64, 0.675, '역암·사암'], [0.72, 0.76, '자주색 이암'], [0.64, 0.855, '역암·사암']],
    [[0.58, 0.16, '깎여 나간 암석'], [0.52, 0.52, '드러난 역암', 'u'], [0.76, 0.92, '솟아오름', 'l']]
  ];

  /* 두께를 나타내는 세로 눈금 */
  function span(g, x, y0, y1) { var c = g.c, u = g.u, X = x * g.w, a = y0 * g.h, b = y1 * g.h; [['rgba(0,0,0,.45)', 1.1], ['#ffffff', 0.5]].forEach(function (t) { c.strokeStyle = t[0]; c.lineWidth = u * t[1]; c.lineCap = 'round'; c.beginPath(); c.moveTo(X, a); c.lineTo(X, b); c.moveTo(X - u * 1.3, a); c.lineTo(X + u * 1.3, a); c.moveTo(X - u * 1.3, b); c.lineTo(X + u * 1.3, b); c.stroke(); }); }
  /* 위가 넓고 아래가 뾰족한 틈(건열)의 모양 */
  function wedge(g, x, y0, d, tw, p) { var A = [], B = [], k, N = 12, u = g.u; for (k = 0; k <= N; k++) { var t = k / N, w = tw * u * Math.pow(1 - t, 0.85) + u * 0.07, cx = x * g.w + Math.sin(t * 5 + p) * u * 1.1 * t, cy = (y0 + d * t) * g.h; A.push([cx - w, cy]); B.push([cx + w, cy]); } return A.concat(B.reverse()); }
  /* 말라서 거북 등처럼 갈라진 땅(눕혀 본 모습) */
  function cracked(g, c, y0, y1, seed) {
    var R = rng(seed), rows = 8, V = [], j, i, u = g.u;
    for (j = 0; j <= rows; j++) { var t = Math.pow(j / rows, 1.6), st = g.w * (0.04 + 0.12 * t), row = []; for (i = -1; i * st < g.w + st * 2; i++) row.push([(i + (j % 2) * 0.5 + (R() - 0.5) * 0.36) * st, y0 + (y1 - y0) * (t + (R() - 0.5) * 0.09 * (0.3 + t))]); V.push([row, t]); }
    [['rgba(46,24,26,.75)', 0, 1], ['rgba(255,236,224,.4)', 0.5, 0.5]].forEach(function (q) { V.forEach(function (r, j) { c.strokeStyle = q[0]; c.lineWidth = u * (0.16 + r[1] * 0.75) * q[2]; c.lineCap = 'round'; c.beginPath(); r[0].forEach(function (p, i) { if (i) c.lineTo(p[0], p[1] + q[1] * u * r[1]); else c.moveTo(p[0], p[1] + q[1] * u * r[1]); }); if (V[j + 1]) r[0].forEach(function (p, i) { if (i % 2 === j % 2 && r[0].length > 14) return; var best = V[j + 1][0].reduce(function (a, b) { return Math.abs(b[0] - p[0]) < Math.abs(a[0] - p[0]) ? b : a; }); c.moveTo(p[0], p[1] + q[1] * u * r[1]); c.lineTo(best[0], best[1] + q[1] * u * r[1]); }); c.stroke(); }); });
  }
  /* 물 먹은 모래: 알갱이 사이의 물방울 */
  function wetSand(g, t, m, seed) { bed(g, t, m, 'sand', seed, { col: '#b9a988', draw: function (c, q) { var R = rng(seed + 1), i; for (i = 0; i < 150; i++) { var x = q.x + R() * q.w, y = q.y + R() * q.h, r = g.u * (0.25 + R() * 0.35); K.ell(c, x, y, r, r, 0, 'rgba(96,170,205,.75)'); K.ell(c, x - r * 0.3, y - r * 0.3, r * 0.3, r * 0.3, 0, 'rgba(255,255,255,.85)'); } } }); }

  /* ================= ② 해망산 거대건열구조 ================= */
  D.haemang = function (g, n) {
    var c = g.c, u = g.u, R = rng(31), i, hz = 0.31, M0 = 0.45, M1 = 0.8;
    var xs = [0.06, 0.19, 0.33, 0.47, 0.6, 0.72, 0.93], ds = [0.19, 0.29, 0.17, 0.31, 0.2, 0.25, 0.2], tw = [1.5, 2.1, 1.3, 2.3, 1.6, 1.9, 1.4];
    var fillW = function (col, y0, lit) { xs.forEach(function (x, k) { var W = wedge(g, x, y0, ds[k], tw[k], k * 1.3); K.poly(c, W, col); c.save(); K.path(c, W); c.clip(); if (lit) { dots(c, { x: x * g.w - 9 * u, y: y0 * g.h, w: 18 * u, h: ds[k] * g.h }, R, u, ['#a67c3a', '#f7e6ba', '#8a6630'], 0.16, 2.4, 0.7); } else { c.fillStyle = 'rgba(255,220,210,.1)'; c.fillRect(x * g.w, y0 * g.h, 9 * u, g.h); } c.restore(); c.lineWidth = u * 0.22; K.path(c, W); c.strokeStyle = lit ? 'rgba(96,60,24,.6)' : 'rgba(255,226,216,.35)'; c.stroke(); }); };
    if (n < 5) {
      var f = [0, 0.45, 0.45, 0.37, 0.33][n];
      heaven(g, ['', 'rain', 'dry', 'rain', 'day'][n], { sun: n === 2 ? [0.82, 0.12] : null, clouds: n === 4 ? [[0.3, 0.12, 4], [0.8, 0.15, 3.4]] : [] });
      if (n === 1) { storm(g, 0.3, 0.05, 5.4, 5); storm(g, 0.78, 0.04, 5, 9); }
      if (n === 3) { storm(g, 0.16, 0.04, 5, 5); storm(g, 0.62, 0.03, 5.4, 9); }
      hills(g, 0.31, 0.1, '#86a7a4', 3, 0.36); hills(g, 0.33, 0.05, '#64866a', 6, 0.36, { trees: 0.5 });
      if (n === 3) sea(g, hz, f, 14, { far: '#c9b79d', near: '#a98a64' });
      else land(g, hz, f, n === 4 ? '#b8a98c' : '#b99a92', n === 4 ? '#9d8163' : '#93656a', 14, function (cc, y0, y1) {
        if (n !== 4) stream(g, [[0.98, 0.335], [0.7, 0.345], [0.45, 0.335], [0.1, 0.35], [-0.05, 0.345]], n === 2 ? 0.5 : 1.1, n === 2 ? 0.7 : 1.8, { ky: 3.4 });
        if (n === 1) for (i = 0; i < 16; i++) { var t = R(), x = R() * g.w, y = y0 + (y1 - y0) * (0.35 + t * 0.6), r = u * (2 + t * 5) * (0.6 + R() * 0.6); K.ell(cc, x, y, r, r * 0.22, 0, 'rgba(206,224,232,.75)'); K.ell(cc, x - r * 0.2, y - r * 0.04, r * 0.5, r * 0.07, 0, 'rgba(255,255,255,.7)'); }
        if (n === 2) cracked(g, cc, y0 + (y1 - y0) * 0.2, y1 + u, 17);
        if (n === 4) stream(g, [[0.9, 0.312], [0.6, 0.316], [0.2, 0.32]], 0.4, 0.8, { ky: 3 });
      });
      if (n === 1) { rain(g, 0, 1, 0.05, 0.42, 190, 6, 0.55); for (i = 0; i < 6; i++) cycad(g, (0.05 + i * 0.03 + (i > 2 ? 0.68 : 0)) * g.w, (0.37 + (i % 3) * 0.015) * g.h, u * 4, R); }
      if (n === 4) grove(g, 0.02, 1, 0.325, 5, 16, 35);
      if (n === 4) bed(g, f, 0.4, 'mud', 51, {}); if (n >= 3) bed(g, n === 3 ? f : 0.4, M0, 'sand', 52, { lam: 2, draw: function () { for (i = 0; i < 16; i++) { var x = R() * g.w, y = (0.39 + R() * 0.05) * g.h, s = u * (0.5 + R() * 0.7); K.poly(c, [[x - s, y], [x, y - s * 0.4], [x + s, y], [x + s * 0.2, y + s * 0.4]], '#8b5b60'); } } });
      bed(g, M0, M1, 'mud', 53, { lam: 11 });
      if (n === 2) fillW('#2c1a1e', M0, false); if (n > 2) fillW('#dcbd7c', M0 - 0.004, true);
      wetSand(g, wav(M1, 0.006, 2), 1.05, 54);
      if (n === 4) [[0.27, 0.27, 1.5, 0.4], [0.8, 0.33, 2.2, 2]].forEach(function (q) { /* 아래에서 위로 솟은 모래 */
        var A = [], B = [], k, N = 14; for (k = 0; k <= N; k++) { var t = k / N, w = u * (q[2] * Math.pow(1 - t, 0.7) + 0.12), x = q[0] * g.w + Math.sin(t * 6 + q[3]) * u * 1.6 * t, y = (M1 + 0.02 - q[1] * t) * g.h; A.push([x - w, y]); B.push([x + w, y]); } var W = A.concat(B.reverse()); K.poly(c, W, '#c2ae88', 'rgba(70,46,22,.6)', u * 0.22); c.save(); K.path(c, W); c.clip(); dots(c, { x: q[0] * g.w - 6 * u, y: (M1 - q[1]) * g.h, w: 12 * u, h: q[1] * g.h }, R, u, ['#7fb4cc', '#f7e6ba', '#8a6630'], 0.18, 2.6, 0.8); c.restore();
      });
      rim(g, f, n === 3 ? 'sand' : n === 4 ? 'turf' : 'wet', 4);
      if (n === 2) { for (i = 0; i < 3; i++) curl(g, [[0.3 + i * 0.2, 0.4], [0.31 + i * 0.2, 0.33], [0.295 + i * 0.2, 0.25]], 'rgba(255,255,255,.7)', 0.6); span(g, 0.535, M0, M0 + 0.31); }
      if (n === 3) { arr(g, 0.06, 0.345, 0.26, 0.345, 'water', 1.2); arr(g, 0.6, 0.345, 0.8, 0.345, 'water', 1.2); [0.19, 0.47, 0.72].forEach(function (x) { arr(g, x + 0.045, 0.4, x + 0.045, 0.54, 'sand', 1.1); }); }
      if (n === 4) { arr(g, 0.57, 0.9, 0.73, 0.9, 'force', 1.3); arr(g, 0.99, 0.9, 0.87, 0.9, 'force', 1.3); arr(g, 0.755, 0.8, 0.745, 0.58, 'sand', 1.1); arr(g, 0.32, 0.8, 0.325, 0.62, 'sand', 1); }
    } else {
      var t = sp([[0, 0.24], [0.2, 0.17], [0.5, 0.13], [0.8, 0.17], [1, 0.23]]);
      heaven(g, 'now', { clouds: [[0.2, 0.08, 3.4], [0.72, 0.05, 3]] }); hills(g, 0.3, 0.16, '#6f9a86', 3, 0.5);
      woods(g, t, -0.02, 1.02, 26, 3.1, 44, { dy: 0.02 });
      under(g, t, function () {
        beds(g, [['cover2', t, { crk: 0 }], ['sand', wav(dn(t, 0.05), 0.004, 1), { lam: 4 }], ['mud', wav(0.32, 0.004, 2), { lam: 8 }], ['sand', wav(0.63, 0.005, 4), { lam: 4 }]], 0.86, 50, { hard: 1, crk: 10 });
        fillW('#d3b374', 0.318, true);
        [[0.82, 0.27, 2.1, 2], [0.4, 0.2, 1.4, 1]].forEach(function (q) { var A = [], B = [], k, N = 14; for (k = 0; k <= N; k++) { var s = k / N, w = u * (q[2] * Math.pow(1 - s, 0.7) + 0.12), x = q[0] * g.w + Math.sin(s * 6 + q[3]) * u * 1.5 * s, y = (0.645 - q[1] * s) * g.h; A.push([x - w, y]); B.push([x + w, y]); } K.poly(c, A.concat(B.reverse()), '#d3b374', 'rgba(96,60,24,.6)', u * 0.22); });
        K.streaks(c, 0, 0.2 * g.h, g.w, 0.6 * g.h, 16, '#3a2a24', 0.22, R, u * 0.6);
      });
      land(g, 0.8, 1.04, '#c9b48c', '#b59b74', 15, function () { K.streaks(c, 0, 0, 1, 1, 0, '#000000', 0, R, 1); [0.88, 0.955].forEach(function (y) { c.strokeStyle = 'rgba(110,84,52,.35)'; c.lineWidth = u * 2; c.beginPath(); c.moveTo(-5, y * g.h); c.quadraticCurveTo(0.5 * g.w, (y - 0.02) * g.h, g.w + 5, y * g.h); c.stroke(); }); });
      K.grass(c, 0, g.w, 0.805 * g.h, u * 2.6, 120, ['#5b7f3a', '#8fb357', '#b8c878'], R, u * 0.22);
      K.person(c, 0.105 * g.w, 0.885 * g.h, u * 21, '#2f7bbd');
    }
    done(g);
  };
  LAB.haemang = [
    [[0.6, 0.62, '고운 진흙'], [0.6, 0.91, '물 먹은 모래층'], [0.3, 0.33, '강', 'd']],
    [[0.2, 0.33, '마르고 갈라진 땅'], [0.24, 0.62, '쐐기 모양 틈', 'l'], [0.545, 0.66, '1m가 넘는 것도', 'l']],
    [[0.43, 0.26, '홍수가 실어 온 모래', 'd'], [0.52, 0.64, '모래로 채워진 틈 (건열)', 'u']],
    [[0.5, 0.36, '위에서 채워진 건열', 'd'], [0.77, 0.6, '쇄설성 암맥', 'r'], [0.62, 0.95, '큰 압력']],
    [[0.43, 0.23, '사암'], [0.56, 0.5, '건열', 'r'], [0.795, 0.56, '쇄설성 암맥', 'r'], [0.6, 0.91, '산길']]
  ];

  /* 꺾은선 땅 모양(절벽처럼 가파른 곳) */
  function li(p) { return function (x) { if (x <= p[0][0]) return p[0][1]; for (var i = 1; i < p.length; i++) if (x <= p[i][0]) return p[i - 1][1] + (p[i][1] - p[i - 1][1]) * (x - p[i - 1][0]) / ((p[i][0] - p[i - 1][0]) || 1); return p[p.length - 1][1]; }; }
  /* 기울어진 층: x=0.5에서 높이 y, 오른쪽으로 갈수록 s만큼 내려간다 */
  function til(y, s) { return function (x) { return y + s * (x - 0.5); }; }
  /* 기울기 표시: 수평 점선과 기운 선 사이의 각 */
  function dip(g, x, y, r, deg, dir) { var c = g.c, u = g.u, X = x * g.w, Y = y * g.h, Q = r * g.h, a = deg * Math.PI / 180, s = dir || 1; [['rgba(0,0,0,.5)', 1.15], ['#fff3b8', 0.55]].forEach(function (t) { c.save(); c.strokeStyle = t[0]; c.lineWidth = u * t[1]; c.lineCap = 'round'; c.beginPath(); c.moveTo(X, Y); c.lineTo(X + s * Math.cos(a) * Q * 1.3, Y + Math.sin(a) * Q * 1.3); c.stroke(); c.beginPath(); if (s > 0) c.arc(X, Y, Q, 0, a); else c.arc(X, Y, Q, Math.PI - a, Math.PI); c.stroke(); c.setLineDash([u * 1.5, u * 1.2]); c.beginPath(); c.moveTo(X, Y); c.lineTo(X + s * Q * 1.35, Y); c.stroke(); c.restore(); }); }
  /* 틈(절리) 한 줄: 어두운 선 옆에 밝은 모서리 */
  function crack(g, p, w, a) { var c = g.c, q = px(g, p); c.save(); c.lineCap = c.lineJoin = 'round'; c.strokeStyle = 'rgba(255,246,226,' + (a || 0.35) + ')'; c.lineWidth = g.u * w * 0.8; K.path(c, q.map(function (t) { return [t[0] + g.u * w * 0.75, t[1]]; }), true); c.stroke(); c.strokeStyle = 'rgba(28,18,12,.85)'; c.lineWidth = g.u * w; K.path(c, q, true); c.stroke(); c.restore(); }

  /* ================= ③ 석탑리 누룩바위 ================= */
  D.nuruk = function (g, n) {
    var c = g.c, u = g.u, R = rng(41), i;
    if (n === 1) {
      heaven(g, 'day', { clouds: [[0.2, 0.1, 4.4], [0.72, 0.13, 5]] }); hills(g, 0.33, 0.12, '#8fb0ad', 3, 0.37); hills(g, 0.35, 0.05, '#64866a', 6, 0.38, { trees: 0.5 });
      var ft = sp([[0, 0.485], [0.42, 0.49], [0.53, 0.525], [0.68, 0.66], [0.84, 0.77], [1, 0.8]]), fb = sp([[0, 0.76], [0.4, 0.79], [0.7, 0.82], [1, 0.85]]);
      sea(g, 0.35, 0.49, 14);
      var shr = K.spline(px(g, [[0.3, 0.349], [0.46, 0.362], [0.37, 0.38], [0.6, 0.402], [0.44, 0.43], [0.53, 0.458], [0.46, 0.495]]), 10), del = [[-6, 0.35 * g.h]].concat(shr, [[-6, 0.5 * g.h]]);
      c.save(); K.path(c, del); c.strokeStyle = '#ead6a2'; c.lineWidth = u * 1.6; c.stroke(); c.clip();
      land(g, 0.35, 0.49, '#b3c795', '#86a766', 12, function () {
        stream(g, [[-0.03, 0.385], [0.1, 0.376], [0.22, 0.388], [0.38, 0.392], [0.6, 0.402]], 1.1, 1.9, { ky: 3 });
        stream(g, [[0.2, 0.388], [0.3, 0.41], [0.36, 0.442], [0.53, 0.458]], 0.8, 1.7, { ky: 3 }); stream(g, [[0.2, 0.386], [0.3, 0.371], [0.46, 0.362]], 0.5, 0.8, { ky: 3 });
      });
      c.restore();
      grove(g, 0.0, 0.17, 0.372, 5.5, 7, 31); for (i = 0; i < 4; i++) cycad(g, (0.05 + i * 0.07) * g.w, (0.455 + (i % 2) * 0.012) * g.h, u * 4.4, R);
      K.dinoSil(c, 0.31 * g.w, 0.435 * g.h, u * 2.7, 'sauro', 0.6, '#4b5a48');
      bed(g, ft, fb, 'sand', 71, { lam: 0, draw: function () { for (i = 1; i < 11; i++) K.bedLine(c, ln(g, function (x) { return val(ft, x + i * 0.062) + 0.004; }), u * 0.26, 'rgba(112,76,26,.5)', 'rgba(255,246,218,.35)'); } });
      beds(g, [['gray', fb], ['shale', dn(fb, 0.1)]], 1.05, 80);
      tank(g, 0.485, ft, { x0: 0.44, seed: 3 }); fall(g, 0.55, 0.74, 0.5, 0.6, 34, ['#e8cd8d', '#d2aa62'], 0.36, 8);
      rim(g, ft, 'sand', 4, -0.02, 0.45);
      arr(g, 0.04, 0.33, 0.2, 0.345, 'water', 1.1); arr(g, 0.555, 0.515, 0.68, 0.625, 'sand', 1.2);
    }
    if (n === 2) {
      var P = 0.36, du = function (x) { var t = ((x + 0.13) / P) % 1, k; if (t < 0) t += 1; k = t < 0.72 ? t / 0.72 : 1 - (t - 0.72) / 0.28; k = k * k * (3 - 2 * k); return 0.5 - 0.085 * k; };
      heaven(g, 'day', { y: 0.2, clouds: [[0.3, 0.05, 3]] }); hills(g, 0.1, 0.07, '#8fb0ad', 3, 0.13); hills(g, 0.115, 0.03, '#64866a', 6, 0.13, { trees: 0.5 }); sea(g, 0.12, 0.2, 14, { near: '#6fb0bd' });
      bed(g, du, 0.88, 'sand', 71, { lam: 0 }); xbed(g, du, 0.525, 1, 5, { dx: 0.085, gap: 0.017 }); xbed(g, 0.525, 0.88, 3, 6, { dx: 0.115 }); K.bedLine(c, ln(g, 0.525), u * 0.34, 'rgba(84,54,16,.65)', 'rgba(255,246,218,.35)');
      beds(g, [['gray', 0.88]], 1.05, 80);
      tank(g, 0.2, du, { ray: 0.28, seed: 3, draw: function (cc, q) { cc.lineCap = 'round'; for (i = 0; i < 26; i++) { var x = R() * g.w, y = (0.24 + R() * 0.17) * g.h, l = g.w * (0.04 + R() * 0.09); cc.strokeStyle = 'rgba(255,255,255,' + (0.1 + R() * 0.2) + ')'; cc.lineWidth = u * 0.3; cc.beginPath(); cc.moveTo(x, y); cc.quadraticCurveTo(x + l / 2, y + (R() - 0.5) * u * 1.4, x + l, y); cc.stroke(); } } });
      /* 언덕을 타고 오르는 모래와 내리막으로 굴러 떨어지는 모래 */
      for (i = 0; i < 230; i++) { var gx = R(), t0 = (((gx + 0.13) / P) % 1 + 1) % 1, lf = t0 > 0.5 && t0 < 0.95 ? 0.028 : 0.012; K.ell(c, gx * g.w, (du(gx) - 0.004 - R() * lf) * g.h, u * (0.2 + R() * 0.22), u * (0.18 + R() * 0.18), 0, pick(R, ['#f1dba2', '#d9b368', '#b98b40'])); }
      arr(g, 0.08, 0.29, 0.34, 0.29, 'water', 1.5); arr(g, 0.6, 0.29, 0.86, 0.29, 'water', 1.5); [0.14, 0.5, 0.86].forEach(function (x) { arr(g, x + 0.005, 0.425, x + 0.075, 0.502, 'sand', 1); });
      span(g, 0.955, 0.46, 0.88);
    }
    if (n === 3 || n === 4) {
      var f = sp([[0, 0.31], [0.3, 0.325], [0.6, 0.32], [1, 0.33]]), T = til(0.545, 0.27), B = til(0.765, 0.3);
      heaven(g, 'day', { clouds: [[0.16, 0.08, 4], [0.5, 0.05, 3.2]] }); hills(g, 0.25, 0.1, '#8fb0ad', 3, 0.28); hills(g, 0.265, 0.05, '#64866a', 6, 0.28, { trees: 0.5 });
      land(g, 0.27, f, '#b3c795', '#8dab6b', 12, function () { stream(g, [[1.02, 0.276], [0.7, 0.28], [0.5, 0.29], [0.2, 0.3], [-0.03, 0.31]], 0.4, 1.4, { ky: 3 }); });
      grove(g, 0.02, 0.98, 0.29, 5, 12, 33);
      beds(g, [['cover', f], ['cover2', wav(til(0.385, 0.07), 0.003, 1)], ['cover', wav(til(0.455, 0.15), 0.003, 3)]], T, 90, { hard: 1, crk: 6 });
      bed(g, T, B, 'sand', 71, { lam: 0, hard: 1, crk: 0 }); xbed(g, T, B, 3, 6, { dx: 0.1 }); beds(g, [['gray', B], ['mud', dn(B, 0.13)]], 1.1, 80, { hard: 1, crk: 6 });
      rim(g, f, 'turf', 4);
      if (n === 3) { [0.22, 0.46, 0.7].forEach(function (x) { arr(g, x, 0.35, x, 0.415 + x * 0.16, 'force', 1.25); }); dip(g, 0.62, val(T, 0.62), 0.34, Math.atan(0.27 * 2 / 3) * 180 / Math.PI, 1); }
      if (n === 4) {
        for (i = 0; i < 17; i++) { var jx = 0.02 + i * 0.06 + (R() - 0.5) * 0.018, a = val(T, jx), b = val(B, jx); crack(g, [[jx, a], [jx - 0.004 + R() * 0.008, a + (b - a) * 0.4], [jx - 0.006, b]], 0.42); }
        [0.33, 0.66].forEach(function (k) { crack(g, [0, 0.25, 0.5, 0.75, 1].map(function (x) { return [x, val(T, x) + (val(B, x) - val(T, x)) * k]; }), 0.42); });
        arr(g, 0.2, 0.945, 0.05, 0.93, 'force', 1.4); arr(g, 0.8, 0.945, 0.95, 0.96, 'force', 1.4);
        lens(g, 0.78, 0.245, 0.215, function (cc, X, Y, Q) {
          cc.fillStyle = '#3f3022'; cc.fillRect(X - Q, Y - Q, Q * 2, Q * 2); var j, k;
          for (j = -3; j < 3; j++) for (k = -3; k < 3; k++) K.pillow(cc, X + k * Q * 0.62 + Q * 0.05, Y + j * Q * 0.5 + k * Q * 0.05 + Q * 0.04, Q * 0.56, Q * 0.44, u * 0.5, tone('#cfae72', (R() - 0.5) * 0.14));
          K.rockTex(cc, X - Q, Y - Q, Q * 2, Q * 2, R, 0.4, 0.3, 0.1);
        }, 0.6, 0.63);
      }
    }
    if (n === 5) {
      var s5 = sp([[0, 0.56], [0.12, 0.5], [0.22, 0.4], [0.3, 0.25], [0.4, 0.2], [0.62, 0.21], [0.74, 0.28], [0.82, 0.46], [0.92, 0.56], [1, 0.6]]);
      heaven(g, 'now', { clouds: [[0.12, 0.14, 4], [0.9, 0.16, 4.4]] }); hills(g, 0.42, 0.16, '#7fa39a', 3, 0.6);
      ghost(g, til(0.075, 0.03), s5);
      K.poly(c, ln(g, s5).concat([[g.w + 9, g.h + 9], [-9, g.h + 9]]), '#4c6a3c'); var R2 = rng(77); K.forest(c, -5, 0.27 * g.w, 0.47 * g.h, 0.72 * g.h, u * 3.4, K.LEAF.deep, R2, 1.1); K.forest(c, 0.8 * g.w, g.w + 5, 0.52 * g.h, 0.74 * g.h, u * 3.2, K.LEAF.sum, R2, 1.1);
      /* 둥글게 삭은 사암 덩이 */
      var L5 = [[0.375, 0.685, 0.205], [0.335, 0.73, 0.268], [0.3, 0.765, 0.335], [0.275, 0.79, 0.4], [0.255, 0.81, 0.467], [0.24, 0.83, 0.533]], hh = 0.064;
      K.poly(c, px(g, [[0.38, 0.23], [0.68, 0.25], [0.74, 0.34], [0.8, 0.5], [0.83, 0.62], [0.24, 0.6], [0.28, 0.42], [0.33, 0.3]]), '#33261a');
      L5.forEach(function (q, j) { var x = q[0]; while (x < q[1] - 0.02) { var w = 0.04 + R() * R() * 0.1, y = q[2] + (x - 0.5) * 0.05 + (R() - 0.5) * 0.006, h2 = hh * (0.9 + R() * 0.13); if (R() < 0.12 && j < 5) { h2 += hh * 0.96; } if (x + w > q[1]) w = Math.max(0.03, q[1] - x + R() * 0.02); K.pillow(c, x * g.w, y * g.h, w * g.w - u * (0.35 + R() * 0.5), h2 * g.h - u * 0.35, u * (1.4 + R() * 0.9), tone(pick(R, ['#cdb07b', '#c4a56f', '#d6bd8d', '#b99b6a']), (R() - 0.5) * 0.08 - j * 0.012)); x += w; } });
      c.save(); K.path(c, px(g, [[0.37, 0.19], [0.7, 0.2], [0.78, 0.4], [0.84, 0.62], [0.23, 0.6], [0.29, 0.36]])); c.clip(); K.rockTex(c, 0.2 * g.w, 0.15 * g.h, 0.66 * g.w, 0.48 * g.h, R, 0.5, 0.34, 0.16); K.streaks(c, 0.28 * g.w, 0.22 * g.h, 0.5 * g.w, 0.4 * g.h, 16, '#3c3a2c', 0.24, R, u * 0.6); K.specks(c, 0.3 * g.w, 0.22 * g.h, 0.46 * g.w, 0.32 * g.h, 60, ['#8fa36a', '#d9d6b8', '#6d8450'], R, u * 0.4, 0.55); c.restore();
      /* 아래의 고운 암석과 샘 */
      var g5 = sp([[0, 0.7], [0.22, 0.625], [0.5, 0.615], [0.85, 0.63], [1, 0.68]]), h5 = sp([[0, 0.8], [0.22, 0.755], [0.5, 0.75], [0.85, 0.765], [1, 0.79]]);
      bed(g, g5, h5, 'gray', 81, { x0: 0.2, x1: 0.88, hard: 1, crk: 8 });
      K.poly(c, ln(g, h5).concat([[g.w + 9, g.h + 9], [-9, g.h + 9]]), '#7d9c56'); K.tex(c, 'fbm', 0, 0.74 * g.h, g.w, 0.3 * g.h, 0.5, 'soft-light', 2, 0.6, 3, 9);
      K.grass(c, 0, g.w, 0.78 * g.h, u * 3.4, 170, ['#55783a', '#8fb357', '#b8c878', '#3f6130'], R, u * 0.24);
      [0.2, 0.225, 0.875, 0.845].forEach(function (x, k) { tree(g, x * g.w, (0.7 + (k % 2) * 0.03) * g.h, u * (3.6 - (k % 2)), R); }); [[0.3, 0.775, 3.2], [0.365, 0.79, 2.3], [0.78, 0.785, 2.8], [0.6, 0.775, 1.8]].forEach(function (q) { K.pillow(c, q[0] * g.w, q[1] * g.h - q[2] * u * 0.9, q[2] * u * 1.5, q[2] * u, u * 0.9, '#c4a56f'); }); [0.27, 0.4, 0.66, 0.82].forEach(function (x) { K.crown(c, x * g.w, 0.765 * g.h, u * 1.7, K.LEAF.dry, R); });
      stream(g, [[0.5, 0.735], [0.505, 0.8], [0.47, 0.86], [0.55, 0.93], [0.5, 1.03]], 0.9, 3.6, { ky: 1.4, near: '#79b6c6' });
      c.save(); c.strokeStyle = 'rgba(226,244,250,.9)'; c.lineCap = 'round'; for (i = 0; i < 6; i++) { c.lineWidth = u * (0.25 + R() * 0.3); c.beginPath(); c.moveTo((0.492 + i * 0.004) * g.w, 0.618 * g.h); c.quadraticCurveTo((0.487 + i * 0.006) * g.w, 0.68 * g.h, (0.49 + i * 0.005) * g.w, 0.74 * g.h); c.stroke(); } c.restore();
      K.ell(c, 0.502 * g.w, 0.745 * g.h, u * 3.2, u * 0.9, 0, '#8cc4d2'); K.ell(c, 0.497 * g.w, 0.742 * g.h, u * 1.8, u * 0.35, 0, 'rgba(255,255,255,.7)');
      K.person(c, 0.7 * g.w, 0.87 * g.h, u * 9, '#d8543c'); K.person(c, 0.745 * g.w, 0.875 * g.h, u * 8.4, '#2f7bbd');
    }
    done(g);
  };
  LAB.nuruk = [
    [[0.13, 0.28, '강'], [0.8, 0.43, '호수'], [0.24, 0.62, '강이 부려 놓은 모래'], [0.42, 0.9, '고운 진흙'], [0.62, 0.345, '삼각주', 'l']],
    [[0.47, 0.29, '물살'], [0.41, 0.535, '굴러가는 모래 언덕', 'u'], [0.44, 0.77, '사층리 (비스듬한 줄무늬)'], [0.945, 0.67, '약 5m', 'r']],
    [[0.34, 0.25, '두껍게 덮인 다른 지층', 'd'], [0.27, 0.6, '사암이 된 모래'], [0.05, 0.94, '서'], [0.95, 0.94, '동'], [0.76, 0.745, '동쪽으로 기울어요', 'u']],
    [[0.3, 0.44, '절리 (세로로 난 틈)', 'd'], [0.35, 0.74, '층리 (가로로 난 결)', 'u'], [0.5, 0.945, '땅이 받는 힘']],
    [[0.52, 0.12, '깎여 나간 암석'], [0.52, 0.4, '둥글게 삭은 사암'], [0.33, 0.685, '물을 막는 고운 암석'], [0.53, 0.8, '샘', 'l']]
  ];

  /* ================= ④ 점곡퇴적층 ================= */
  D.jeomgok = function (g, n) {
    var c = g.c, u = g.u, R = rng(51), i, sf = 0.28;
    /* 시루떡 같은 층: y는 맨 위의 높이, s는 기울기 */
    var T = [['shale', 0], ['ash', 0.05], ['black', 0.07], ['sand', 0.115], ['shale', 0.175], ['MIX', 0.225], ['black', 0.385], ['sand', 0.43], ['shale', 0.49], ['ash', 0.55], ['black', 0.572], ['sand', 0.64], ['shale', 0.69]];
    function stack(from, y, s, o) { var L = [], k; for (k = from; k < T.length; k++) L.push([T[k][0] === 'MIX' ? (o.mix ? 'shale' : 'sand') : T[k][0], wav(til(y + T[k][1] - T[from][1], s), 0.0022, k * 1.7), T[k][0] === 'MIX' ? { lam: o.mix ? 0 : 3 } : null]); beds(g, L, 1.25, 50, { hard: o.hard, crk: o.hard ? 7 : 0 }); if (o.mix) slump(y + 0.225 - T[from][1], s, o.hard); }
    /* 끊기고 구불구불 휘어진 모래층 */
    function slump(y, s, hard) {
      var S = [[[-0.04, 0.07], [0.04, 0.075], [0.1, 0.05], [0.16, 0.1], [0.21, 0.085]], [[0.26, 0.128], [0.35, 0.13], [0.43, 0.12], [0.452, 0.09], [0.4, 0.074], [0.335, 0.064], [0.325, 0.034], [0.39, 0.024], [0.49, 0.034]], [[0.56, 0.1], [0.62, 0.04], [0.68, 0.09], [0.735, 0.045], [0.79, 0.09]], [[0.845, 0.05], [0.9, 0.1], [0.955, 0.065], [1.05, 0.08]]];
      var at = function (p) { return [p[0], y + p[1] + s * (p[0] - 0.5)]; };
      c.save(); K.bandPath(c, ln(g, til(y, s)), ln(g, til(y + 0.16, s))); c.clip(); c.lineWidth = u * 0.24;
      for (i = 0; i < 9; i++) { c.strokeStyle = i % 2 ? 'rgba(12,16,20,.42)' : 'rgba(220,232,238,.2)'; K.path(c, ln(g, (function (k) { return function (x) { return y + s * (x - 0.5) + 0.018 * k + 0.02 * Math.sin(x * 17 + k * 0.4) * Math.sin(k / 9 * 3.1) + 0.008 * Math.sin(x * 41 + k); }; })(i), 90), true); c.stroke(); }
      S.forEach(function (p, k) { var q = K.spline(px(g, p.map(at)), 12), N = q.length, W = K.ribbon(q, function (t) { var j = q.indexOf(t) / (N - 1); return u * (1.75 * Math.pow(Math.sin(Math.PI * (0.06 + 0.88 * j)), 0.45)); }); K.poly(c, K.shift(W, u * 0.5), 'rgba(0,0,0,.28)'); K.poly(c, W, hard ? '#cbae74' : '#dcbd7c', 'rgba(84,56,20,.65)', u * 0.26); c.save(); K.path(c, W); c.clip(); K.specks(c, q[0][0] - u * 4, (y - 0.02) * g.h, g.w * 0.3, 0.2 * g.h, 260, ['#a67c3a', '#f7e6ba'], rng(k + 3), u * 0.18, 0.6); c.strokeStyle = 'rgba(122,86,34,.5)'; c.lineWidth = u * 0.22; K.path(c, q, true); c.stroke(); c.restore(); });
      c.restore();
    }
    if (n <= 3) {
      heaven(g, n === 2 ? 'rain' : 'day', { clouds: n === 2 ? [] : [[0.24, 0.07, 4.2], [0.78, 0.09, 4.6]] }); hills(g, 0.2, 0.1, '#8fb0ad', 3, 0.24); hills(g, 0.21, 0.05, '#64866a', 6, 0.24, { trees: 0.5 });
      if (n === 2) { peak(g, sp([[0.6, 0.24], [0.7, 0.18], [0.79, 0.09], [0.83, 0.09], [0.9, 0.17], [1, 0.22]]), 0.24, '#5f6468', 8); billow(g, 0.83, 0.035, 0.09, 0.05, 34, 3, '#7c7672', 12); storm(g, 0.17, 0.03, 5.4, 5); rain(g, 0.02, 0.4, 0.04, 0.22, 90, 6, 0.6); }
      sea(g, 0.22, sf, 14, n === 2 ? { far: '#b8b2a4', near: '#7f9490' } : {});
      if (n === 1) {
        beds(g, [['shale', 0.74], ['black', 0.8], ['shale', 0.88]], 1.05, 50);
        tank(g, sf, 0.74, { ray: 0.3, seed: 3 }); fall(g, 0.02, 0.98, 0.33, 0.72, 120, ['#cbb9a2', '#a8978a', '#e0d3c0'], 0.24, 8); [0.18, 0.86].forEach(function (x) { arr(g, x, 0.42, x, 0.6, 'sand', 1.1); });
      }
      if (n === 2) {
        stack(3, 0.62, 0, {});
        tank(g, sf, 0.62, { top: '#8fb3b0', mid: '#55838d', bot: '#2c5463', seed: 3, draw: function () { fall(g, 0.55, 1.0, 0.28, 0.61, 110, ['#e6e3da', '#b9b5a8', '#ffffff'], 0.26, 8); murk(g, 0.02, 0.4, 0.13, 0.13, 46, 13, '#b7996c', 0.34, 13); murk(g, 0.17, 0.53, 0.2, 0.08, 70, 9, '#c4a572', 0.34, 14); murk(g, 0.36, 0.59, 0.2, 0.03, 80, 5, '#d8bb88', 0.4, 15); fall(g, 0, 0.5, 0.42, 0.6, 90, ['#ecd6a4', '#8f6f3c'], 0.2, 16); } });
        fall(g, 0.68, 1.0, 0.08, 0.27, 50, ['#d9d6cc', '#8f8b80'], 0.24, 9); arr(g, 0.1, 0.47, 0.32, 0.56, 'sand', 1.3); [0.72, 0.9].forEach(function (x) { arr(g, x, 0.35, x, 0.5, '#f1efe8', 1.1); });
      }
      if (n === 3) {
        var s3 = 0.05; stack(0, 0.47, s3, { mix: 1 }); tank(g, sf, wav(til(0.47, s3), 0.0022, 0), { ray: 0.25, seed: 3 });
        arr(g, 0.17, 0.665, 0.33, 0.675, 'force', 1.4); arr(g, 0.5, 0.685, 0.67, 0.695, 'force', 1.4); [0.12, 0.88].forEach(function (x) { arr(g, x, 0.38, x, 0.46 + (x - 0.5) * s3, 'sand', 1.1); });
      }
    }
    if (n === 4) {
      var f4 = sp([[0, 0.29], [0.35, 0.265], [0.7, 0.28], [1, 0.3]]), s4 = 0.131;
      heaven(g, 'day', { clouds: [[0.24, 0.07, 4.2], [0.78, 0.09, 4.6]] }); hills(g, 0.2, 0.12, '#8fb0ad', 3, 0.24); hills(g, 0.22, 0.05, '#64866a', 6, 0.25, { trees: 0.5 }); land(g, 0.22, f4, '#b3c795', '#8dab6b', 12, function () { stream(g, [[0.98, 0.226], [0.74, 0.232], [0.56, 0.245], [0.62, 0.258], [0.4, 0.29]], 0.4, 1.5, { ky: 3 }); }); grove(g, 0.02, 0.98, 0.245, 5.4, 11, 33);
      under(g, f4, function () { stack(0, 0.33, s4, { mix: 1, hard: 1 }); bed(g, 0.1, til(0.332, s4), 'cover', 49, { hard: 1, crk: 5 }); }); rim(g, f4, 'turf', 4);
      [0.24, 0.5, 0.76].forEach(function (x) { arr(g, x, 0.975, x, 0.83, 'up', 1.4); }); dip(g, 0.12, val(til(0.445, s4), 0.12), 0.3, 5, 1);
    }
    if (n === 5) {
      var s5 = 0.131, f = li([[-0.02, 0.19], [0.2, 0.175], [0.42, 0.19], [0.468, 0.205], [0.474, 0.24], [0.478, 0.5], [0.488, 0.7], [0.52, 0.78], [0.58, 0.815], [0.66, 0.79], [0.76, 0.735], [0.88, 0.705], [1.02, 0.69]]);
      heaven(g, 'now', { clouds: [[0.66, 0.12, 4.6], [0.92, 0.2, 3.4]] }); hills(g, 0.4, 0.16, '#7fa39a', 3, 0.5); hills(g, 0.42, 0.08, '#5f8a62', 14, 0.5, { trees: 0.55 });
      land(g, 0.44, f, '#b9cd8c', '#8fb062', 12, function () { K.village(c, 0.82 * g.w, 0.97 * g.w, 0.475 * g.h, 0.5 * g.h, 4, u * 2.2, R, 'house'); stream(g, [[0.7, 0.446], [0.8, 0.462], [0.62, 0.49], [0.72, 0.56], [0.6, 0.64], [0.61, 0.84]], 0.6, 8.4, { ky: 2.2, bank: '#d8c79c' }); });
      /* 안쪽으로 이어지는 절벽 면 */
      var fx = 0.655, sc = function (y) { return 0.445 + (y - 0.735) * 0.32; }, ys = T.map(function (q) { return 0.2 + q[1]; }).concat([0.735]), xe = 0.474, k;
      for (k = 0; k < ys.length - 1; k++) { var ya = k ? Math.max(0.2, ys[k] + s5 * (xe - 0.5)) : 0.2, yb = Math.min(0.735, ys[k + 1] + s5 * (xe - 0.5)); if (yb <= ya) continue; K.poly(c, px(g, [[xe - 0.014, ya], [xe, ya], [fx, sc(ya)], [fx, sc(yb)], [xe + 0.01, yb], [xe - 0.014, yb]]), tone(COL[T[k][0] === 'MIX' ? 'shale' : T[k][0]], 0.16)); K.bedLine(c, px(g, [[xe, ya], [fx, sc(ya)]]), u * 0.26, 'rgba(24,18,14,.55)', 'rgba(255,255,255,.22)'); }
      c.save(); K.path(c, px(g, [[xe, 0.2], [fx, sc(0.2)], [fx, sc(0.735)], [xe, 0.76]])); c.clip(); K.rockTex(c, xe * g.w, 0.2 * g.h, 0.2 * g.w, 0.56 * g.h, R, 0.5, 0.36, 0.3); c.restore();
      woods(g, function (x) { return 0.203 + (x - xe) * (sc(0.203) - 0.203) / (fx - xe); }, xe, fx, 9, 1.7, 48, { dy: 0.004 });
      under(g, f, function () { stack(0, 0.2, s5, { mix: 1, hard: 1 }); bed(g, 0.02, til(0.215, s5), 'cover', 49, { hard: 1, crk: 5 }); });
      bed(g, function (x) { return val(f, x) + (x < 0.66 ? 0.05 * (0.66 - x) / 0.14 : 0); }, sp([[0.6, 0.83], [0.76, 0.84], [1, 0.83]]), 'gravel', 83, { x0: 0.6, s: 1 }); bed(g, f, function (x) { return val(f, x) + Math.max(0, Math.min(0.05, (x - 0.7) * 0.3)); }, 'sand', 84, { x0: 0.7 });
      tank(g, 0.765, f, { x0: 0.496, x1: 0.71, top: '#8cc4cf', mid: '#5aa0b2', bot: '#2f6d84' }); rim(g, f, 'turf', 4, -0.02, 0.45); rim(g, f, 'sand', 4, 0.72);
      woods(g, f, 0.0, 0.42, 13, 2.8, 44, { dy: 0.004 }); arr(g, 0.6, 0.79, 0.5, 0.735, 'water', 1.25); K.person(c, 0.86 * g.w, 0.715 * g.h, u * 5.4, '#d8543c');
    }
    done(g);
  };
  LAB.jeomgok = [
    [[0.5, 0.25, '넓고 잔잔한 호수'], [0.52, 0.52, '천천히 가라앉는 고운 진흙'], [0.5, 0.84, '어두운 진흙층']],
    [[0.36, 0.47, '홍수가 밀어 온 모래', 'l'], [0.83, 0.42, '화산재'], [0.5, 0.79, '밝은 모래층과 어두운 진흙층']],
    [[0.5, 0.42, '아직 말랑말랑한 층', 'd'], [0.42, 0.81, '끊기고 휘어진 모래층', 'u']],
    [[0.5, 0.2, '땅이 되어 솟은 호수 바닥', 'd'], [0.41, 0.42, '약 5°', 'l'], [0.53, 0.92, '솟아오름', 'l']],
    [[0.24, 0.6, '하식애 (강이 깎은 절벽)'], [0.6, 0.71, '미천'], [0.85, 0.79, '쌓이는 모래·자갈']]
  ];

  /* 돌기둥: x, y는 밑동, w 폭, hh 키(비율), lean 기울기(도). 가로 줄은 20도 기운 층리 */
  function pillar(g, x, y, w, hh, lean, seed, col, snow) {
    var c = g.c, u = g.u, R = rng(seed), W = w * g.w, H = hh * g.h, n = Math.max(2, Math.round(H / (u * 4.4))), d = W * 0.42, L = [], Q = [], k; col = col || '#87908f';
    c.save(); c.translate(x * g.w, y * g.h); c.rotate(lean * Math.PI / 180);
    for (k = 0; k <= n; k++) { var yy = -H * k / n; L.push([-W / 2 + (R() - 0.5) * W * 0.16, yy - W * 0.18]); Q.push([W / 2 + (R() - 0.5) * W * 0.16, yy + W * 0.18]); }
    K.poly(c, Q.concat(Q.map(function (p) { return [p[0] + d, p[1] - d * 0.3]; }).reverse()), tone(col, -0.42));
    K.poly(c, [L[n], Q[n], [Q[n][0] + d, Q[n][1] - d * 0.3], [L[n][0] + d, L[n][1] - d * 0.3]], snow ? '#f6fafc' : tone(col, 0.36));
    var gr = c.createLinearGradient(-W / 2, 0, W / 2, 0), F = L.concat(Q.slice().reverse()); gr.addColorStop(0, tone(col, 0.26)); gr.addColorStop(0.6, col); gr.addColorStop(1, tone(col, -0.2)); K.poly(c, F, gr);
    c.save(); K.path(c, F); c.clip(); for (k = 1; k < n; k++) { K.bedLine(c, [L[k], Q[k]], u * 0.4, 'rgba(20,24,26,.75)', 'rgba(255,255,255,.3)'); } K.rockTex(c, -W, -H - W, W * 2, H + W * 2, R, 0.6, 0.4, 0.2); c.restore();
    for (k = 1; k < n; k++) { c.strokeStyle = 'rgba(10,12,14,.6)'; c.lineWidth = u * 0.3; c.beginPath(); c.moveTo(Q[k][0], Q[k][1]); c.lineTo(Q[k][0] + d, Q[k][1] - d * 0.3); c.stroke(); }
    c.restore();
  }

  /* ================= ⑤ 치선리 베틀바위 ================= */
  D.beteul = function (g, n) {
    var c = g.c, u = g.u, R = rng(71), i, S = 0.546;
    var LY = [['gray', 0], ['shale', 0.09], ['gray', 0.16], ['shale', 0.27], ['gray', 0.35], ['shale', 0.46], ['gray', 0.55], ['shale', 0.68], ['gray', 0.8], ['shale', 0.95]];
    function lay(y, s, o, from) { beds(g, LY.slice(from || 0).map(function (q, k) { return [q[0], wav(til(y + q[1], s), 0.0022, k * 1.9), { col: q[0] === 'gray' ? '#8b9596' : '#5f696f' }]; }), 1.6, 70, o); }
    if (n === 1) {
      heaven(g, 'day', { clouds: [[0.3, 0.09, 4.4], [0.74, 0.07, 3.6]] }); hills(g, 0.21, 0.1, '#8fb0ad', 3, 0.25); hills(g, 0.225, 0.05, '#64866a', 6, 0.25, { trees: 0.5 }); sea(g, 0.23, 0.33, 14);
      var sh = K.spline(px(g, [[0.4, 0.229], [0.52, 0.24], [0.36, 0.258], [0.34, 0.28], [0.2, 0.3], [0.16, 0.34]]), 10); c.save(); K.path(c, [[-6, 0.23 * g.h]].concat(sh, [[-6, 0.35 * g.h]])); c.strokeStyle = '#d9c49a'; c.lineWidth = u * 1.4; c.stroke(); c.clip(); land(g, 0.229, 0.345, '#b3c795', '#8dab6b', 12); c.restore();
      grove(g, 0.0, 0.1, 0.255, 6, 5, 31); K.dinoSil(c, 0.27 * g.w, 0.267 * g.h, u * 3.6, 'sauro', 0.6, '#4b5a48'); K.dinoSil(c, 0.12 * g.w, 0.295 * g.h, u * 2.6, 'ornitho', 0.5, '#5a5040');
      lay(0.62, 0, {}); tank(g, 0.335, wav(0.62, 0.0022, 0), { ray: 0.28, seed: 3 }); fall(g, 0.02, 0.98, 0.38, 0.6, 100, ['#cbb9a2', '#b3aea2', '#e0d3c0'], 0.24, 8); [0.16, 0.86].forEach(function (x) { arr(g, x, 0.41, x, 0.54, 'sand', 1.1); });
    }
    if (n === 2) {
      var f = sp([[0, 0.3], [0.4, 0.275], [0.7, 0.285], [1, 0.31]]);
      heaven(g, 'day', { clouds: [[0.3, 0.09, 4.4], [0.74, 0.07, 3.6]] }); hills(g, 0.21, 0.12, '#8fb0ad', 3, 0.25); hills(g, 0.225, 0.05, '#64866a', 6, 0.25, { trees: 0.5 }); land(g, 0.23, f, '#b3c795', '#8dab6b', 12, function () { stream(g, [[1.02, 0.236], [0.8, 0.24], [0.66, 0.252], [0.74, 0.268], [0.6, 0.3]], 0.4, 1.4, { ky: 3 }); }); grove(g, 0.02, 0.98, 0.252, 5.6, 11, 33);
      under(g, f, function () {
        lay(0.4, S, { hard: 1, crk: 0 }); bed(g, -0.4, til(0.4, S), 'cover', 49, { hard: 1, crk: 6, lam: 7 });
        [0.07, 0.17, 0.26, 0.36, 0.45, 0.55, 0.64, 0.74, 0.83, 0.93].forEach(function (x) { var y0 = val(til(0.4, S), x), y1 = Math.min(1.02, y0 + 0.5 + R() * 0.3); if (y0 < 0.98) crack(g, [[x, y0], [x + (R() - 0.5) * 0.012, (y0 + y1) / 2], [x + (R() - 0.5) * 0.014, y1]], 0.5); });
      });
      rim(g, f, 'turf', 4); arr(g, 0.02, 0.86, 0.15, 0.86, 'force', 1.6); arr(g, 0.98, 0.44, 0.85, 0.44, 'force', 1.6); dip(g, 0.31, val(til(0.4, S), 0.31), 0.36, 20, 1);
    }
    if (n >= 3) {
      var F = sp([[0, 0.76], [0.16, 0.69], [0.3, 0.57], [0.4, 0.52], [0.64, 0.54], [0.78, 0.65], [0.9, 0.74], [1, 0.78]]), cold = n === 3;
      heaven(g, cold ? 'cold' : 'now', { clouds: cold ? [] : [[0.16, 0.12, 4.4], [0.86, 0.1, 4]] }); hills(g, 0.52, 0.2, cold ? '#a9bcc6' : '#7fa39a', 3, 0.72); hills(g, 0.6, 0.12, cold ? '#8ea3a9' : '#5f8a62', 14, 0.8, { trees: cold ? 0 : 0.55 });
      if (cold) ghost(g, til(0.09, 0.03), F);
      if (n === 3) [[0.4, 0.285], [0.448, 0.315], [0.497, 0.3], [0.546, 0.322], [0.595, 0.27], [0.64, 0.2]].forEach(function (q, k) { pillar(g, q[0], 0.56, 0.041, q[1], (k - 2.5) * 0.5, 11 + k, tone('#87908f', (k % 3 - 1) * 0.07), true); });
      if (n === 4) [[0.395, 0.285, 1], [0.447, 0.315, 3], [0.502, 0.3, 6.5], [0.562, 0.32, 13]].forEach(function (q, k) { pillar(g, q[0], 0.56, 0.041, q[1], q[2], 11 + k, tone('#87908f', (k % 3 - 1) * 0.07)); });
      if (n === 4) { pillar(g, 0.64, 0.575, 0.041, 0.27, 37, 15, '#7d8687'); }
      if (n === 5) [[0.395, 0.29, 1, 0.046], [0.452, 0.17, -2, 0.03], [0.507, 0.31, 5, 0.044], [0.566, 0.13, 9, 0.034], [0.618, 0.215, 16, 0.036]].forEach(function (q, k) { pillar(g, q[0], 0.565, q[3], q[1], q[2], [11, 12, 13, 14, 15][k], tone('#87908f', (k % 3 - 1) * 0.07)); });
      under(g, F, function () { lay(0.44, S, { hard: 1, crk: 0 }); [0.33, 0.42, 0.468, 0.52, 0.57, 0.62, 0.72].forEach(function (x) { crack(g, [[x, val(F, x)], [x + (R() - 0.5) * 0.004, val(F, x) + 0.14 + R() * 0.1], [x + (R() - 0.5) * 0.004, 1.02]], 0.26, 0.2); }); });
      rim(g, F, cold ? 'snow' : 'turf', 4);
      if (n === 3) { for (i = 0; i < 90; i++) K.ell(c, R() * g.w, R() * 0.7 * g.h, u * (0.16 + R() * 0.24), u * (0.16 + R() * 0.24), 0, 'rgba(255,255,255,.85)'); }
      if (n > 3) { woods(g, F, 0.0, 0.33, 10, 2.7, 44); }
      if (n > 3) { /* 비탈에 떨어진 돌덩이 */
        [[0.7, 3.4], [0.745, 2.3], [0.79, 4.2], [0.835, 2.7], [0.872, 3.5], [0.92, 2.2]].slice(0, n === 4 ? 6 : 6).forEach(function (q, k) { K.rockBlock(c, q[0] * g.w, (val(F, q[0]) + 0.012) * g.h, q[1] * u, R, tone('#7f8889', (k % 3 - 1) * 0.08)); });
      }
      if (n === 4) { curl(g, [[0.57, 0.2], [0.68, 0.2], [0.76, 0.33]], 'force', 1.4); curl(g, [[0.74, 0.5], [0.83, 0.53], [0.9, 0.64]], 'force', 1.3); }
      if (n === 5) { woods(g, F, 0.93, 1.0, 3, 2.5, 46); K.person(c, 0.35 * g.w, val(F, 0.35) * g.h, u * 6.4, '#d8543c'); K.person(c, 0.317 * g.w, val(F, 0.317) * g.h, u * 6, '#2f7bbd'); for (i = 0; i < 5; i++) K.crown(c, (0.42 + i * 0.05) * g.w, (val(F, 0.42 + i * 0.05) + 0.002) * g.h, u * (1 + R() * 0.7), K.LEAF.dry, R); }
      if (n === 3) lens(g, 0.835, 0.27, 0.235, function (cc, X, Y, Q) {
        cc.fillStyle = '#87908f'; cc.fillRect(X - Q, Y - Q, Q * 2, Q * 2); for (i = -3; i < 4; i++) K.bedLine(cc, [[X - Q, Y + i * Q * 0.42 - Q * 0.36], [X + Q, Y + i * Q * 0.42 + Q * 0.36]], u * 0.35, 'rgba(20,24,26,.6)', 'rgba(255,255,255,.25)'); K.rockTex(cc, X - Q, Y - Q, Q * 2, Q * 2, R, 0.6, 0.4, 0.2);
        var W = [[X - Q * 0.34, Y - Q], [X - Q * 0.25, Y - Q * 0.4], [X - Q * 0.13, Y + Q * 0.1], [X - Q * 0.01, Y + Q * 0.66], [X + Q * 0.13, Y + Q * 0.08], [X + Q * 0.27, Y - Q * 0.42], [X + Q * 0.36, Y - Q]]; var gr = cc.createLinearGradient(X - Q * 0.3, 0, X + Q * 0.3, 0); gr.addColorStop(0, '#f7fcff'); gr.addColorStop(0.5, '#bfe2f4'); gr.addColorStop(1, '#8fc4e2'); K.poly(cc, W, gr, 'rgba(24,40,52,.7)', u * 0.4);
        cc.strokeStyle = 'rgba(255,255,255,.85)'; cc.lineWidth = u * 0.3; cc.beginPath(); cc.moveTo(X - Q * 0.2, Y - Q * 0.8); cc.lineTo(X - Q * 0.05, Y - Q * 0.1); cc.moveTo(X + Q * 0.08, Y - Q * 0.7); cc.lineTo(X + Q * 0.02, Y - Q * 0.35); cc.stroke();
        K.arrow(cc, X - Q * 0.34, Y - Q * 0.12, X - Q * 0.82, Y - Q * 0.12, ARR.force, u * 1.3); K.arrow(cc, X + Q * 0.36, Y - Q * 0.12, X + Q * 0.84, Y - Q * 0.12, ARR.force, u * 1.3);
      }, 0.612, 0.42);
    }
    done(g, cold ? { warm: 0.12, cool: 0.3 } : {});
  };
  LAB.beteul = [
    [[0.62, 0.28, '고요한 호수'], [0.5, 0.48, '한 겹씩 가라앉는 진흙과 실트'], [0.5, 0.82, '평평하게 쌓인 층']],
    [[0.6, 0.38, '약 20°', 'l'], [0.24, 0.63, '셰일·실트암'], [0.55, 0.84, '절리 (갈라진 틈)', 'u'], [0.17, 0.93, '땅이 받는 힘']],
    [[0.35, 0.13, '깎여 나간 암석'], [0.8, 0.57, '틈 속의 물이 얼어요', 'u'], [0.35, 0.8, '드러난 바위']],
    [[0.4, 0.21, '기울어지는 돌기둥', 'd'], [0.8, 0.84, '떨어져 쌓인 돌', 'u']],
    [[0.5, 0.13, '베틀의 기둥과 발처럼 남은 바위'], [0.84, 0.86, '떨어진 돌', 'u']]
  ];

  /* ================= ⑥ 의성 구산동응회암 ================= */
  D.gusandong = function (g, n) {
    var c = g.c, u = g.u, R = rng(81), i;
    var cone = sp([[0, 0.29], [0.05, 0.24], [0.115, 0.13], [0.145, 0.115], [0.185, 0.115], [0.215, 0.13], [0.29, 0.245], [0.38, 0.3], [1, 0.33]]);
    /* 사곡층: 위 경계 y에서 아래로 */
    function sagok(y, s, o, seed) { beds(g, [['mud', 0], ['sand', 0.075], ['mud', 0.13], ['sand', 0.25], ['mud', 0.31], ['gray', 0.44], ['mud', 0.55]].map(function (q, k) { return [q[0], k ? wav(dn(til(0, s), dn(y, q[1])), 0.004, k * 2.1) : dn(til(0, s), y)]; }), 1.3, seed || 60, o || {}); }
    if (n === 1) {
      heaven(g, 'day', { clouds: [[0.5, 0.1, 4.4], [0.84, 0.13, 3.8]] }); hills(g, 0.31, 0.1, '#8fb0ad', 3, 0.35); peak(g, cone, 0.35, '#7c8a80', 8, { ma: 0.25 }); K.glow(c, 0.165 * g.w, 0.09 * g.h, u * 6, '#ffffff', 0.45, 'source-over'); hills(g, 0.33, 0.04, '#64866a', 6, 0.36, { trees: 0.5 });
      sea(g, 0.335, 0.5, 14); var sh = K.spline(px(g, [[0.62, 0.334], [0.48, 0.35], [0.62, 0.375], [0.46, 0.41], [0.68, 0.455], [0.6, 0.51]]), 10); c.save(); K.path(c, [[-6, 0.334 * g.h]].concat(sh, [[-6, 0.52 * g.h]])); c.strokeStyle = '#d9c49a'; c.lineWidth = u * 1.5; c.stroke(); c.clip(); land(g, 0.334, 0.505, '#b3c795', '#86a766', 12, function () { stream(g, [[-0.03, 0.37], [0.16, 0.375], [0.28, 0.395], [0.46, 0.41]], 0.7, 1.8, { ky: 3 }); }); c.restore();
      grove(g, 0.02, 0.34, 0.36, 6, 9, 31); K.dinoSil(c, 0.36 * g.w, 0.45 * g.h, u * 4.4, 'sauro', 0.6, '#4b5a48'); K.dinoSil(c, 0.16 * g.w, 0.468 * g.h, u * 2.8, 'ornitho', 0.5, '#5a5040'); for (i = 0; i < 5; i++) cycad(g, (0.04 + i * 0.055 + (i > 2 ? 0.27 : 0)) * g.w, (0.44 + (i % 2) * 0.03) * g.h, u * 4.4, R);
      sagok(0.5, 0, {}); tank(g, 0.5, function (x) { return x < 0.6 ? 0.5 : 0.5 + 0.05 * Math.min(1, (x - 0.6) / 0.16); }, { x0: 0.6 }); bed(g, function (x) { return x < 0.6 ? 0.5 : 0.5 + 0.05 * Math.min(1, (x - 0.6) / 0.16); }, 0.575, 'mud', 60, {}); rim(g, 0.5, 'turf', 4, -0.02, 0.6);
    }
    if (n === 2) {
      heaven(g, 'ash', { y: 0.5 }); K.glow(c, 0.165 * g.w, 0.1 * g.h, g.h * 0.4, '#ff8a3c', 0.75, 'screen'); hills(g, 0.31, 0.1, '#5a5450', 3, 0.36, { mist: '#a9815f' });
      billow(g, 0.17, 0.0, 0.1, 0.09, 60, 5.4, '#6d625b', 12); peak(g, cone, 0.36, '#4c4643', 8, { mist: '#b0764c', ma: 0.25 }); K.glow(c, 0.165 * g.w, 0.115 * g.h, u * 7, '#ffb347', 0.95, 'screen');
      c.save(); c.strokeStyle = 'rgba(255,170,80,.9)'; c.lineCap = 'round'; for (i = 0; i < 16; i++) { var a = -Math.PI * (0.2 + 0.6 * R()), l = u * (6 + R() * 8); c.lineWidth = u * 0.3; c.beginPath(); c.moveTo(0.165 * g.w + Math.cos(a) * l * 0.4, 0.11 * g.h + Math.sin(a) * l * 0.4); c.lineTo(0.165 * g.w + Math.cos(a) * l, 0.11 * g.h + Math.sin(a) * l); c.stroke(); } c.restore();
      land(g, 0.33, 0.5, '#7c6e5a', '#6d5f4c', 12); grove(g, 0.82, 1.02, 0.44, 8, 6, 31, '#3c3a30');
      var gr = wav(0.505, 0.009, 1, 14); sagok(gr, 0, {});
      /* 땅을 휩쓰는 화쇄류 */
      murk(g, 0.3, 0.33, 0.12, 0.05, 40, 12, '#9c8a7a', 0.5, 21); billow(g, 0.3, 0.36, 0.12, 0.05, 60, 4.2, '#8f8076', 14); billow(g, 0.47, 0.38, 0.16, 0.075, 90, 5.4, '#9a8b80', 15); billow(g, 0.66, 0.41, 0.13, 0.085, 90, 6, '#a89a8e', 16); billow(g, 0.2, 0.46, 0.24, 0.03, 60, 4.4, '#83756c', 17); billow(g, 0.76, 0.47, 0.07, 0.03, 34, 3.6, '#b3a598', 18);
      K.glow(c, 0.4 * g.w, 0.47 * g.h, g.h * 0.2, '#ff9a4d', 0.4, 'screen');
      for (i = 0; i < 30; i++) { var x = 0.04 + R() * 0.74, y = 0.5 - R() * 0.075, s = u * (0.9 + R() * 1.3); c.save(); c.translate(x * g.w, y * g.h); c.rotate(R() * 3); K.poly(c, [[-s, -s * 0.3], [s * 0.4, -s * 0.5], [s, s * 0.2], [-s * 0.4, s * 0.45]], '#7d4b52', 'rgba(255,226,216,.4)', u * 0.16); c.restore(); }
      arr(g, 0.36, 0.27, 0.6, 0.29, 'force', 1.7); for (i = 0; i < 70; i++) K.ell(c, R() * g.w, R() * 0.5 * g.h, u * (0.14 + R() * 0.2), u * (0.14 + R() * 0.2), 0, 'rgba(226,216,204,.5)');
    }
    if (n === 3) {
      heaven(g, 'haze', { y: 0.4 }); hills(g, 0.28, 0.08, '#99968e', 3, 0.33, { mist: '#cfc6b8' }); peak(g, dn(cone, 0.03), 0.34, '#6f6963', 8, { mist: '#cfc0ac', ma: 0.35 }); murk(g, 0.2, 0.07, 0.1, 0.05, 40, 8, '#8b827a', 0.3, 12); murk(g, 0.4, 0.035, 0.16, 0.03, 40, 8, '#9a918a', 0.24, 13);
      land(g, 0.31, 0.38, '#c9c5b8', '#b1ada0', 12, function (cc, y0, y1) { K.tex(cc, 'fine', 0, y0, g.w, y1 - y0, 0.5, 'overlay', 1.2, 0.3, 3, 8); });
      c.strokeStyle = '#4a423a'; c.lineCap = 'round'; for (i = 0; i < 9; i++) { var tx = (0.36 + i * 0.075 + R() * 0.03) * g.w, ty = (0.335 + R() * 0.03) * g.h, tl = u * (3.4 + R() * 3.4); c.lineWidth = u * 0.5; c.beginPath(); c.moveTo(tx, ty); c.lineTo(tx + tl * 0.14, ty - tl); c.moveTo(tx + tl * 0.07, ty - tl * 0.55); c.lineTo(tx + tl * 0.34, ty - tl * 0.8); c.stroke(); }
      var b3 = wav(0.6, 0.009, 1, 14); sagok(b3, 0, {}); bed(g, 0.38, b3, 'tuff', 63, { clast: 46 }); rim(g, 0.38, 'ash', 4); span(g, 0.94, 0.385, 0.595);
    }
    if (n === 4) {
      heaven(g, 'day', { clouds: [[0.5, 0.08, 4.4], [0.84, 0.1, 3.8]] }); hills(g, 0.24, 0.1, '#8fb0ad', 3, 0.28); hills(g, 0.25, 0.04, '#64866a', 6, 0.28, { trees: 0.5 }); sea(g, 0.26, 0.35, 14);
      var s4 = K.spline(px(g, [[0.5, 0.259], [0.34, 0.27], [0.46, 0.288], [0.26, 0.31], [0.4, 0.335], [0.34, 0.36]]), 10); c.save(); K.path(c, [[-6, 0.259 * g.h]].concat(s4, [[-6, 0.37 * g.h]])); c.strokeStyle = '#d9c49a'; c.lineWidth = u * 1.4; c.stroke(); c.clip(); land(g, 0.259, 0.355, '#b3c795', '#86a766', 12); c.restore(); grove(g, 0.02, 0.3, 0.285, 5.6, 8, 31);
      var b4 = wav(0.71, 0.009, 1, 14), t4 = wav(0.555, 0.004, 3); var bf = function (x) { return x < 0.35 ? 0.35 : 0.35 + 0.045 * Math.min(1, (x - 0.35) / 0.2); };
      sagok(b4, 0, {}); bed(g, t4, b4, 'tuff', 63, { clast: 46 }); beds(g, [['mud', bf], ['sand', wav(0.43, 0.004, 1)], ['gray', wav(0.475, 0.004, 2)]], t4, 95); tank(g, 0.35, bf, { x0: 0.35 }); rim(g, 0.35, 'turf', 4, -0.02, 0.35);
      [0.55, 0.75].forEach(function (x) { arr(g, x, 0.3, x, 0.415, 'sand', 1.2); });
    }
    if (n === 5) {
      var s5 = 0.17, tt = til(0.46, s5), tb = wav(til(0.63, s5), 0.007, 1, 14), f5 = li([[-0.02, 0.9], [0.12, 0.88], [0.24, 0.81], [0.33, 0.7], [0.372, 0.625], [0.376, 0.6], [0.38, 0.452], [0.39, 0.44], [0.5, 0.452], [0.56, 0.4], [0.66, 0.28], [0.78, 0.2], [0.9, 0.165], [1.02, 0.155]]);
      heaven(g, 'now', { clouds: [[0.2, 0.12, 5], [0.5, 0.2, 3.4]] }); hills(g, 0.5, 0.16, '#7fa39a', 3, 0.7); hills(g, 0.62, 0.1, '#5f8a62', 14, 0.9, { trees: 0.55 });
      ghost(g, til(0.075, 0.03), f5);
      under(g, f5, function () { sagok(til(0.63, s5), 0, { hard: 1, crk: 8 }, 60); bed(g, tt, tb, 'tuff', 63, { hard: 1, clast: 50, crk: 12 }); beds(g, [['mud', til(-0.1, s5)], ['sand', til(0.12, s5)], ['gray', til(0.2, s5)], ['mud', til(0.27, s5)], ['sand', til(0.35, s5)], ['gray', til(0.4, s5)]], tt, 95, { hard: 1, crk: 7 }); });
      /* 응회암 턱 아래의 그늘과 볕 받는 면 */
      c.save(); var sg = c.createLinearGradient(0, 0.61 * g.h, 0, 0.72 * g.h); sg.addColorStop(0, 'rgba(10,8,8,.5)'); sg.addColorStop(1, 'rgba(10,8,8,0)'); under(g, f5, function () { c.fillStyle = sg; c.fillRect(0.3 * g.w, 0.61 * g.h, 0.1 * g.w, 0.12 * g.h); }); c.strokeStyle = 'rgba(255,255,240,.8)'; c.lineWidth = u * 0.7; K.path(c, px(g, [[0.3785, 0.6], [0.382, 0.452], [0.392, 0.442], [0.5, 0.455]]), true); c.stroke(); c.restore();
      rim(g, f5, 'turf', 4, -0.02, 0.35); rim(g, f5, 'turf', 5, 0.52); woods(g, f5, 0.56, 1.0, 15, 2.8, 44, { dy: 0.006 }); woods(g, f5, 0.0, 0.1, 3, 2.6, 46);
      K.person(c, 0.2 * g.w, val(f5, 0.2) * g.h, u * 7, '#d8543c'); arr(g, 0.8, 0.6, 0.95, 0.635, 'up', 1.6);
    }
    done(g, n === 2 ? { warm: 0.15, vig: 0.26 } : {});
  };
  LAB.gusandong = [
    [[0.17, 0.09, '잠잠한 화산'], [0.8, 0.42, '호수'], [0.4, 0.7, '진흙과 모래 (사곡층)']],
    [[0.32, 0.06, '화산 폭발', 'l'], [0.72, 0.29, '화쇄류', 'l'], [0.4, 0.6, '뜯겨 나온 진흙 조각', 'u']],
    [[0.4, 0.49, '응회암 (줄무늬가 거의 없어요)'], [0.925, 0.49, '보통 1~4m', 'r'], [0.4, 0.74, '사곡층']],
    [[0.66, 0.31, '호수'], [0.32, 0.45, '새로 쌓인 흙 (춘산층)'], [0.5, 0.635, '응회암'], [0.4, 0.83, '사곡층']],
    [[0.62, 0.1, '깎여 나간 암석'], [0.365, 0.52, '튀어나온 응회암', 'r'], [0.75, 0.4, '춘산층'], [0.46, 0.83, '사곡층'], [0.7, 0.68, '200km 넘게 이어져요', 'u']]
  ];

  /* 발자국 하나를 눕혀서(원근) 찍는다: 밝은 테두리와 어두운 바닥 */
  function print1(c, kind, x, y, s, rot, fl) { [['rgba(255,240,226,.55)', 0.12], ['rgba(46,26,24,.78)', 0]].forEach(function (q) { c.save(); c.translate(x + s * q[1], y + s * q[1] * 1.4); c.scale(1, fl || 0.42); K.foot(c, kind, 0, 0, s, rot, q[0]); c.restore(); }); }
  /* 발자국 줄: 왼발·오른발이 엇갈린다. s0→s1은 멀리서 가까이로 커지는 크기(u) */
  function walk(g, c, kind, x0, y0, x1, y1, n, s0, s1, off, both) { var a = Math.atan2((y1 - y0) * g.h * 2.4, (x1 - x0) * g.w), i; for (i = 0; i < n; i++) { var t = i / Math.max(1, n - 1), s = g.u * (s0 + (s1 - s0) * t), sd = i % 2 ? 1 : -1, x = (x0 + (x1 - x0) * t) * g.w, y = (y0 + (y1 - y0) * t) * g.h; (both ? [1, -1] : [sd]).forEach(function (k) { print1(c, kind, x - Math.sin(a) * s * off * k, y + Math.cos(a) * s * off * k * 0.42, s, a + Math.PI / 2); }); } }
  /* 자른 면에서 본 발자국: 층의 윗면이 움푹 들어간 자리 */
  function dents(xs, d, w) { return function (x) { var y = 0, i; for (i = 0; i < xs.length; i++) { var q = (x - xs[i]) / (w || 0.016); y += d * Math.exp(-q * q * q * q); } return y; }; }
  /* 평행사변형 면(기운 층면) 위에 그리기: A 왼쪽 위, B 앞 모서리 끝, C 뒤로 가는 방향 */
  function plane(g, A, B, C, draw) { var c = g.c, p = px(g, [A, B, C]), u = [p[1][0] - p[0][0], p[1][1] - p[0][1]], v = [p[2][0] - p[0][0], p[2][1] - p[0][1]], L = Math.hypot(u[0], u[1]), M = Math.hypot(v[0], v[1]); c.save(); K.path(c, [p[0], p[1], [p[1][0] + v[0], p[1][1] + v[1]], p[2]]); c.clip(); c.transform(u[0] / L, u[1] / L, v[0] / M, v[1] / M, p[0][0], p[0][1]); draw(c, L, M); c.restore(); }

  /* ================= ⑦ 제오리 공룡발자국 ================= */
  D.jeori = function (g, n) {
    var c = g.c, u = g.u, R = rng(91), i, dx = [0.08, 0.17, 0.29, 0.38, 0.5, 0.6, 0.73, 0.83, 0.95], dt = dents(dx, 0.024, 0.017);
    /* 발자국 층(tr) 아래의 층들 */
    function low(tr, bs, o) { beds(g, [['mud', tr], ['sand', 0.1], ['mud', 0.165], ['gray', 0.27], ['mud', 0.35], ['sand', 0.47], ['mud', 0.54], ['gray', 0.68], ['mud', 0.78], ['sand', 0.92], ['mud', 1.0]].map(function (q, k) { return [q[0], k ? wav(dn(bs, q[1]), 0.003, k) : tr]; }), 2.4, 60, o); }
    if (n <= 2) {
      heaven(g, n === 1 ? 'day' : 'dry', { sun: n === 2 ? [0.84, 0.1] : null, clouds: n === 1 ? [[0.24, 0.1, 4.6], [0.7, 0.07, 3.8]] : [] }); hills(g, 0.28, 0.11, '#8fb0ad', 3, 0.33); hills(g, 0.3, 0.05, '#64866a', 6, 0.33, { trees: 0.5 });
      var b = 0.62, tr = n === 1 ? dn(b, dt) : dn(b + 0.06, dt);
      sea(g, 0.31, 0.42, 14);
      var sh = K.spline(px(g, [[-0.02, 0.35], [0.24, 0.345], [0.44, 0.358], [0.7, 0.352], [1.02, 0.372]]), 10); c.save(); K.path(c, sh.concat([[g.w + 9, b * g.h + 22], [-9, b * g.h + 22]])); c.strokeStyle = 'rgba(236,224,206,.8)'; c.lineWidth = u * 0.9; c.stroke(); c.clip();
      land(g, 0.34, tr, n === 1 ? '#a58d84' : '#c2a498', n === 1 ? '#86605f' : '#a27f78', 12, function (cc, y0, y1) {
        if (n === 1) for (i = 0; i < 14; i++) { var t = R(), x = R() * g.w, y = y0 + (y1 - y0) * (0.08 + t * 0.85), r = u * (1.6 + t * 4) * (0.6 + R() * 0.6); K.ell(cc, x, y, r, r * 0.2, 0, 'rgba(196,216,226,.5)'); }
        if (n === 2) cracked(g, cc, y0 + (y1 - y0) * 0.1, y1 + u, 23);
        walk(g, cc, 'sauro', 0.02, 0.585, 0.44, 0.445, 9, 2.7, 1.4, 1.0); walk(g, cc, 'ornitho', 0.3, 0.6, 0.76, 0.47, 10, 1.8, 1.0, 0.7); walk(g, cc, 'thero', 0.98, 0.585, 0.62, 0.42, 9, 1.9, 0.9, 0.35);
      }); c.restore();
      if (n === 1) { grove(g, 0.0, 0.14, 0.352, 6, 6, 31); K.dinoSil(c, 0.55 * g.w, 0.435 * g.h, u * 8.4, 'sauro', 0.7, '#4f5b4a'); K.dinoSil(c, 0.845 * g.w, 0.47 * g.h, u * 5.6, 'ornitho', 0.6, '#6a5a44'); c.save(); c.translate(0.2 * g.w, 0.41 * g.h); K.dinoSil(c, 0, 0, u * 4.2, 'ornitho', 0.9, '#5b3f38'); c.restore(); low(tr, b, {}); rim(g, tr, 'wet', 4); }
      if (n === 2) {
        low(tr, b + 0.06, {}); var cov = function (x) { return b + 0.052 * Math.min(1, Math.max(0, (x - 0.56) / 0.3)) + (x > 0.8 ? 0.008 : 0); };
        bed(g, cov, function (x) { return val(tr, x) + 0.002; }, 'sand', 52, { lam: 0 });
        /* 밀려오는 흙탕물 */
        c.save(); K.path(c, K.spline(px(g, [[-0.02, 0.4], [0.2, 0.41], [0.42, 0.45], [0.55, 0.5], [0.6, 0.56], [0.72, 0.622], [0.3, 0.63], [-0.02, 0.63]]), 8)); c.clip(); land(g, 0.38, 0.63, '#cdb58c', '#d6b878', 13, function (cc) { for (i = 0; i < 40; i++) { var x = R() * 0.7 * g.w, y = (0.41 + R() * 0.2) * g.h, l = u * (3 + R() * 7); cc.strokeStyle = R() < 0.6 ? 'rgba(255,250,232,.5)' : 'rgba(120,84,36,.3)'; cc.lineWidth = u * 0.3; cc.beginPath(); cc.moveTo(x, y); cc.quadraticCurveTo(x + l / 2, y - u * 0.5, x + l, y + u * 0.6); cc.stroke(); } }); c.restore();
        rim(g, cov, 'sand', 4, -0.02, 0.72); arr(g, 0.08, 0.5, 0.34, 0.53, 'water', 1.5);
      }
    }
    if (n === 3) {
      var f = sp([[0, 0.31], [0.4, 0.3], [0.7, 0.31], [1, 0.32]]), t3 = dn(0.7, dt);
      heaven(g, 'day', { clouds: [[0.24, 0.08, 4.6], [0.7, 0.06, 3.8]] }); hills(g, 0.24, 0.1, '#8fb0ad', 3, 0.28); hills(g, 0.255, 0.05, '#64866a', 6, 0.28, { trees: 0.5 }); land(g, 0.262, f, '#b3c795', '#8dab6b', 12, function () { stream(g, [[1.02, 0.268], [0.74, 0.272], [0.5, 0.284], [0.2, 0.292], [-0.03, 0.305]], 0.4, 1.5, { ky: 3 }); }); grove(g, 0.02, 0.98, 0.28, 5.4, 12, 33);
      beds(g, [['mud', f], ['sand', wav(0.38, 0.003, 1)], ['gray', wav(0.43, 0.003, 5)], ['mud', wav(0.5, 0.003, 2)], ['gray', wav(0.57, 0.003, 4)]], 0.645, 95, { hard: 1, crk: 6 });
      low(t3, 0.7, { hard: 1, crk: 6 }); bed(g, 0.64, function (x) { return val(t3, x) + 0.002; }, 'sand', 52, { hard: 1, lam: 0, crk: 0 }); rim(g, f, 'turf', 4); [0.22, 0.5, 0.78].forEach(function (x) { arr(g, x, 0.36, x, 0.52, 'force', 1.4); });
    }
    if (n === 4) {
      var F4 = sp([[0, 0.37], [0.22, 0.36], [0.4, 0.375], [0.56, 0.42], [0.66, 0.47], [0.8, 0.475], [1, 0.46]]);
      var S4 = function (x) { var z = (x - 0.4) / 0.13; return 0.545 + 1.26 * 0.13 * 0.5 * (z + Math.sqrt(z * z + 1)); }, T4 = dn(S4, dt);
      heaven(g, 'ash', { y: 0.5 }); hills(g, 0.32, 0.1, '#6a625c', 3, 0.42, { mist: '#a9815f' }); billow(g, 0.84, 0.05, 0.13, 0.1, 70, 5.6, '#6d625b', 12); billow(g, 0.85, 0.25, 0.05, 0.12, 50, 4, '#7d7068', 13); billow(g, 0.84, 0.4, 0.12, 0.03, 44, 3.4, '#8a7d73', 14);
      land(g, 0.36, F4, '#7c7a5c', '#6e7550', 12); grove(g, 0.0, 0.42, 0.375, 6, 9, 31, '#4a5a3c');
      under(g, F4, function () {
        low(T4, S4, { hard: 1, crk: 6 }); beds(g, [['mud', dn(S4, -0.5)], ['gray', dn(S4, -0.29)], ['mud', dn(S4, -0.2)], ['gray', dn(S4, -0.11)], ['sand', dn(S4, -0.05)]], dn(T4, 0.002), 95, { hard: 1, crk: 5 });
        /* 꺼져 내린 쪽: 고리 모양 단층 안쪽을 화산재가 채운다 */
        c.save(); K.path(c, px(g, [[0.66, 0.3], [0.7, 0.62], [0.755, 1.05], [1.05, 1.05], [1.05, 0.3]])); c.clip(); bed(g, 0.4, 0.74, 'tuff', 63, { hard: 1, clast: 60 }); beds(g, [['mud', til(0.74, 0.1)], ['sand', til(0.8, 0.1)], ['gray', til(0.86, 0.1)]], 1.2, 64, { hard: 1 }); c.restore();
        crack(g, [[0.655, 0.45], [0.7, 0.62], [0.757, 1.03]], 1.1, 0.5);
      });
      magma(g, 0.92, 1.03, 0.2, 0.13); K.poly(c, px(g, [[0.728, 0.86], [0.7, 0.66], [0.683, 0.5], [0.695, 0.5], [0.716, 0.66], [0.76, 0.9]]), hot(c, 0.5 * g.h, 0.9 * g.h));
      /* 밝은 암맥 */
      K.poly(c, px(g, [[0.105, 1.02], [0.098, 0.7], [0.103, 0.47], [0.113, 0.44], [0.122, 0.47], [0.121, 0.7], [0.133, 1.02]]), '#eadfcf', 'rgba(70,50,40,.7)', u * 0.3);
      rim(g, F4, 'ash', 4, 0.5); rim(g, F4, 'turf', 4, -0.02, 0.5); curl(g, [[0.4, 0.47], [0.53, 0.54], [0.6, 0.72]], 'force', 1.6); arr(g, 0.85, 0.55, 0.85, 0.72, 'force', 1.6);
    }
    if (n === 5) {
      var A = [0.24, 0.2], B = [0.66, 0.728], C = [0.5, 0.11], F5 = li([[-0.02, 0.27], [0.1, 0.2], [0.2, 0.17], [0.24, 0.2], [0.66, 0.728], [0.68, 0.74], [1.02, 0.75]]);
      heaven(g, 'now', { clouds: [[0.72, 0.1, 4.6], [0.94, 0.2, 3.2]] }); hills(g, 0.4, 0.2, '#7fa39a', 3, 0.7); hills(g, 0.56, 0.12, '#5f8a62', 14, 0.78, { trees: 0.55 });
      /* 층면 뒤쪽 산비탈 */
      K.poly(c, px(g, [[0.2, 0.17], [0.34, 0.1], [0.52, 0.06], [0.7, 0.16], [0.86, 0.42], [1.02, 0.62], [1.02, 0.76], [0.6, 0.76]]), '#64894c'); K.tex(c, 'fbm', 0.2 * g.w, 0.05 * g.h, 0.8 * g.w, 0.7 * g.h, 0.5, 'soft-light', 1.6, 0.8, 3, 9); var R2 = rng(5); K.forest(c, 0.5 * g.w, 0.8 * g.w, 0.08 * g.h, 0.2 * g.h, u * 3, K.LEAF.deep, R2, 0.7); K.forest(c, 0.8 * g.w, 1.02 * g.w, 0.4 * g.h, 0.62 * g.h, u * 3, K.LEAF.sum, R2, 0.9);
      /* 길 */
      K.poly(c, px(g, [[0.66, 0.728], [0.9, 0.62], [1.02, 0.625], [1.02, 0.77], [0.68, 0.76]]), '#6b7075'); c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = u * 0.5; c.setLineDash([u * 3, u * 2.4]); c.beginPath(); c.moveTo(0.74 * g.w, 0.73 * g.h); c.lineTo(0.98 * g.w, 0.668 * g.h); c.stroke(); c.setLineDash([]);
      /* 드러난 층면과 발자국 */
      plane(g, A, B, C, function (cc, L, M) {
        var q = cc.createLinearGradient(0, 0, L, M); q.addColorStop(0, '#c9a7a0'); q.addColorStop(1, '#a98078'); cc.fillStyle = q; cc.fillRect(0, 0, L, M); K.rockTex(cc, 0, 0, L, M, R, 0.6, 0.4, 0.3);
        cc.strokeStyle = 'rgba(50,28,24,.4)'; cc.lineWidth = u * 0.3; for (i = 0; i < 7; i++) { cc.beginPath(); cc.moveTo(L * (0.1 + i * 0.14), 0); cc.lineTo(L * (0.07 + i * 0.14 + R() * 0.06), M); cc.stroke(); }
        [['sauro', 0.06, 0.24, 0.96, 0.36, 11, 0.075, 0.075], ['ornitho', 0.1, 0.76, 0.94, 0.56, 13, 0.052, 0.04], ['thero', 0.92, 0.86, 0.3, 0.92, 8, 0.05, 0.02]].forEach(function (t) { for (i = 0; i < t[5]; i++) { var k = i / (t[5] - 1), sd = i % 2 ? 1 : -1, x = (t[1] + (t[3] - t[1]) * k) * L, y = (t[2] + (t[4] - t[2]) * k + sd * t[7]) * M, s = t[6] * M * 0.95; [['rgba(255,236,224,.6)', s * 0.14], ['rgba(52,26,24,.75)', 0]].forEach(function (z) { K.foot(cc, t[0], x + z[1], y + z[1], s, (t[3] > t[1] ? 1 : -1) * Math.PI / 2, z[0]); }); } });
      });
      var s5 = (B[1] - A[1]) / (B[0] - A[0]), base = function (x) { return A[1] + (x - A[0]) * s5; };
      under(g, F5, function () { low(base, base, { hard: 1, crk: 6 }); bed(g, function (x) { return base(x) - 0.9; }, function (x) { return x < A[0] ? base(x) + 0.001 : base(x) - 0.001; }, 'cover', 49, { hard: 1, lam: 12, crk: 4 }); bed(g, function (x) { return x < 0.64 ? 1.3 : 0.76; }, 1.05, 'soil', 48, { x0: 0.64 }); });
      ghost(g, function (x) { return Math.max(0.03, base(x) - 0.34); }, function (x) { return x < 0.24 ? 0 : Math.min(0.7, base(x) - 0.02 - 0.18 * Math.max(0, Math.min(1, (x - 0.24) / 0.1))); }, 0.24, 0.66);
      K.bedLine(c, px(g, [A, B]), u * 0.7, 'rgba(60,34,30,.9)', 'rgba(255,240,230,.5)'); rim(g, F5, 'turf', 4, -0.02, 0.235); woods(g, F5, 0.0, 0.2, 6, 2.8, 44); car(g, 0.9 * g.w, 0.715 * g.h, u * 3.2, '#d8543c'); K.person(c, 0.735 * g.w, 0.755 * g.h, u * 6.4, '#2f7bbd'); dip(g, B[0], B[1], 0.2, 40, -1);
    }
    done(g, n === 4 ? { warm: 0.15, vig: 0.24 } : {});
  };
  LAB.jeori = [
    [[0.42, 0.2, '목 긴 용각류', 'd'], [0.87, 0.3, '조각류', 'd'], [0.17, 0.27, '수각류', 'd'], [0.5, 0.71, '발자국이 찍힌 젖은 진흙', 'u']],
    [[0.24, 0.42, '새 모래와 진흙'], [0.74, 0.45, '마른 땅', 'd'], [0.45, 0.76, '흙에 덮인 발자국', 'u']],
    [[0.36, 0.48, '두껍게 쌓인 흙'], [0.5, 0.785, '발자국을 품은 암석', 'u']],
    [[0.85, 0.5, '꺼져 내린 땅'], [0.33, 0.66, '함께 끌려 기운 발자국 층', 'u'], [0.14, 0.86, '암맥', 'l'], [0.88, 0.93, '마그마']],
    [[0.55, 0.36, '드러난 발자국 층면', 'l'], [0.42, 0.78, '약 40°', 'u'], [0.82, 0.85, '1988년 도로 공사']]
  ];

  /* ================= ⑧ 만천리 아기공룡발자국 ================= */
  D.mancheon = function (g, n) {
    var c = g.c, u = g.u, R = rng(101), i, k;
    var th = [0, 0.062, 0.122, 0.186, 0.246, 0.308, 0.37], DX = [[0.1, 0.24, 0.4, 0.55, 0.72, 0.88], [0.16, 0.34, 0.5, 0.67, 0.8], [0.08, 0.22, 0.45, 0.62, 0.9], [0.14, 0.3, 0.52, 0.7, 0.84], [0.06, 0.26, 0.42, 0.6, 0.77, 0.94], [0.18, 0.36, 0.56, 0.74], [0.1, 0.32, 0.48, 0.68, 0.86]];
    /* 발자국이 찍힌 층면이 있는 층들: from번째 층면부터, 맨 위 높이 y(함수) */
    function layers(from, y, o) { var L = []; for (k = from; k < 7; k++) L.push([k % 2 ? 'gray' : 'mud', dn(dn(y, th[k] - th[from]), dents(DX[k], 0.013, 0.012))]); L.push(['sand', wav(dn(y, 0.45 - th[from]), 0.003, 1)]); L.push(['mud', wav(dn(y, 0.52 - th[from]), 0.003, 2)]); beds(g, L, 1.8, 60, o); }
    if (n <= 3) {
      var b = [0, 0.7, 0.64, 0.46][n], top = [0, 6, 5, 0][n];
      heaven(g, 'day', { clouds: [[0.2, 0.08, 4.4], [0.66, 0.1, 4]], y: 0.4 }); hills(g, 0.24, 0.1, '#8fb0ad', 3, 0.29); hills(g, 0.255, 0.05, '#64866a', 6, 0.29, { trees: 0.5 }); sea(g, 0.265, 0.36, 14);
      var ys = n === 3 ? 0.31 : 0.33, sh = K.spline(px(g, [[-0.02, ys - 0.02], [0.24, ys], [0.44, ys - 0.012], [0.7, ys - 0.004], [1.02, ys - 0.025]]), 10); c.save(); K.path(c, sh.concat([[g.w + 9, b * g.h + 9], [-9, b * g.h + 9]])); c.strokeStyle = 'rgba(236,224,206,.8)'; c.lineWidth = u * 0.9; c.stroke(); c.clip();
      land(g, ys - 0.03, b, n === 2 ? '#d2bd94' : '#a58d84', n === 2 ? '#c4a566' : '#86605f', 12, function (cc) {
        if (n === 1) {
          for (i = 0; i < 12; i++) { var t = R(), r = u * (2 + t * 5); K.ell(cc, R() * g.w, (0.36 + t * 0.32) * g.h, r, r * 0.18, 0, 'rgba(196,216,226,.4)'); }
          walk(g, cc, 'ornitho', 0.03, 0.625, 0.35, 0.6, 5, 3, 2.8, 0.62); walk(g, cc, 'ornitho', 0.465, 0.59, 0.466, 0.59, 1, 2.8, 2.8, 0.95, true); walk(g, cc, 'ornitho', 0.6, 0.6, 0.97, 0.63, 6, 2.8, 3, 0.62);
          for (i = 0; i < 6; i++) { var x = 0.64 + i * 0.066; print1(cc, 'sauro', x * g.w, (0.602 + i * 0.006 + (i % 2 ? 0.022 : -0.02)) * g.h, u * 0.95, Math.PI / 2); }
        }
        if (n === 2) { for (i = 0; i < 60; i++) { var x2 = R() * g.w, y2 = (0.36 + R() * 0.27) * g.h, l = u * (3 + R() * 8); cc.strokeStyle = R() < 0.6 ? 'rgba(255,250,232,.45)' : 'rgba(120,84,36,.28)'; cc.lineWidth = u * 0.3; cc.beginPath(); cc.moveTo(x2, y2); cc.quadraticCurveTo(x2 + l / 2, y2 - u * 0.6, x2 + l, y2); cc.stroke(); } }
        if (n === 3) { walk(g, cc, 'ornitho', 0.1, 0.44, 0.52, 0.37, 8, 1.6, 1, 0.62); walk(g, cc, 'ornitho', 0.92, 0.43, 0.62, 0.37, 7, 1.6, 1, 0.62); }
      }); c.restore();
      grove(g, 0.0, 0.2, 0.305, 6, 6, 31);
      if (n === 1) { K.dinoSil(c, 0.17 * g.w, 0.575 * g.h, u * 8.6, 'ornitho', 0.9, '#465338'); K.dinoSil(c, 0.47 * g.w, 0.56 * g.h, u * 8.6, 'ornitho', 0, '#465338'); K.dinoSil(c, 0.79 * g.w, 0.572 * g.h, u * 8.6, 'ornithoQ', 0.8, '#465338'); [[0.29, 0.35], [0.6, 0.66]].forEach(function (q) { arr(g, q[0], 0.41, q[1], 0.41, '#ffffff', 1.1); }); }
      if (n === 3) { K.dinoSil(c, 0.58 * g.w, 0.385 * g.h, u * 4, 'ornitho', 0.8, '#7a6142'); c.save(); c.translate(0.56 * g.w * 2, 0); c.scale(-1, 1); K.dinoSil(c, 0.42 * g.w, 0.372 * g.h, u * 3.4, 'ornitho', 0.6, '#6a5238'); c.restore(); }
      if (n === 2) { layers(6, 0.7, {}); bed(g, b, function (x) { return 0.7 + dents(DX[6], 0.013, 0.012)(x) + 0.002; }, 'sand', 52, { lam: 2 }); rim(g, b, 'sand', 4); arr(g, 0.06, 0.5, 0.3, 0.5, 'water', 1.5); arr(g, 0.66, 0.5, 0.9, 0.5, 'water', 1.5); }
      else { layers(n === 1 ? 6 : 0, b, {}); rim(g, dn(b, dents(DX[n === 1 ? 6 : 0], 0.013, 0.012)), 'wet', 4); }
      if (n === 3) for (k = 0; k < 7; k++) { var yy = (b + th[k] + 0.006) * g.h; K.ell(c, 0.945 * g.w, yy, u * 1.9, u * 1.9, 0, '#fff3d6'); c.fillStyle = '#4a2f2a'; c.font = '700 ' + (u * 2.7).toFixed(1) + 'px "IBM Plex Sans KR","Malgun Gothic",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(7 - k), 0.945 * g.w, yy + u * 0.15); }
    }
    if (n === 4) {
      var S = 0.46, f4 = sp([[0, 0.3], [0.3, 0.3], [0.6, 0.33], [1, 0.39]]);
      heaven(g, 'haze', { y: 0.4 }); hills(g, 0.25, 0.1, '#93968f', 3, 0.33, { mist: '#d0c6b6' }); peak(g, sp([[0, 0.4], [0.62, 0.33], [0.74, 0.24], [0.81, 0.13], [0.84, 0.145], [0.87, 0.14], [0.9, 0.125], [0.97, 0.22], [1, 0.26]]), 0.4, '#5f5a56', 8, { mist: '#bfae9b' }); billow(g, 0.86, 0.045, 0.1, 0.05, 46, 4, '#7d736b', 12); K.glow(c, 0.855 * g.w, 0.135 * g.h, u * 6, '#ff9a4d', 0.8, 'screen');
      land(g, 0.29, f4, '#a9a583', '#8c9468', 12); grove(g, 0.02, 0.6, 0.305, 5.6, 10, 33, '#5a6b46');
      under(g, f4, function () { layers(0, til(0.5, S), { hard: 1, crk: 6 }); beds(g, [['mud', til(0.0, S)], ['gray', til(0.2, S)], ['mud', til(0.3, S)], ['sand', til(0.4, S)]], til(0.5, S), 95, { hard: 1, crk: 5 }); }); rim(g, f4, 'turf', 4);
      c.save(); c.setLineDash([u * 2, u * 1.4]); [0.41, 0.41 + 0.37].forEach(function (y) { c.strokeStyle = 'rgba(20,10,8,.55)'; c.lineWidth = u * 1.1; K.path(c, px(g, [[0.31, y], [0.985, y]]), true); c.stroke(); c.strokeStyle = '#fff6d8'; c.lineWidth = u * 0.6; c.stroke(); }); c.restore(); curl(g, [[0.9, 0.43], [0.955, 0.52], [0.93, 0.66]], 'force', 1.6);
    }
    if (n === 5) {
      var S5 = 0.2, st = [], X0 = 0.16, W = 0.107, p = [[-0.02, 0.24], [0.08, 0.215], [X0, 0.23]];
      for (k = 0; k < 7; k++) { var xa = X0 + k * W, ya = 0.25 + th[k] * 0.98 + (xa - 0.16) * S5; st.push([xa, ya, xa + W, ya + W * S5]); p.push([xa + 0.001, ya], [xa + W, ya + W * S5]); }
      p.push([X0 + 7 * W + 0.004, 0.84], [1.02, 0.85]); var F5 = li(p);
      heaven(g, 'now', { clouds: [[0.62, 0.1, 5], [0.9, 0.2, 3.4]] }); hills(g, 0.42, 0.2, '#7fa39a', 3, 0.72); hills(g, 0.55, 0.12, '#5f8a62', 14, 0.86, { trees: 0.55 });
      ghost(g, til(0.075, 0.04), F5);
      /* 계단마다 뒤로 이어지는 층면 */
      var ox = 0.115, oy = -0.085; K.poly(c, px(g, [[0.08, 0.215], [0.2, 0.1], [0.36, 0.12], [0.62, 0.36], [0.92, 0.62], [1.02, 0.7], [1.02, 0.86], [0.9, 0.86]]), '#5d8347'); K.forest(c, 0.24 * g.w, 0.4 * g.w, 0.13 * g.h, 0.2 * g.h, u * 2.4, K.LEAF.deep, rng(6), 0.8);
      st.forEach(function (q, j) {
        var nx = st[j + 1]; if (nx) K.poly(c, px(g, [[q[2], q[3]], [q[2] + ox, q[3] + oy], [nx[0] + ox, nx[1] + oy], [nx[0], nx[1]]]), tone(COL[j % 2 ? 'gray' : 'mud'], -0.36));
        plane(g, [q[0], q[1]], [q[2], q[3]], [q[0] + ox, q[1] + oy], function (cc, L, M) { var col = tone(COL[j % 2 ? 'gray' : 'mud'], 0.24), z = cc.createLinearGradient(0, 0, 0, M); z.addColorStop(0, tone(col, 0.12)); z.addColorStop(1, tone(col, -0.1)); cc.fillStyle = z; cc.fillRect(0, 0, L, M); K.rockTex(cc, 0, 0, L, M, rng(j + 3), 0.6, 0.4, 0.3); [[0.3, 0.22], [0.66, 0.42], [0.34, 0.62], [0.7, 0.84]].forEach(function (t) { var s = M * 0.105; [['rgba(255,240,230,.6)', s * 0.16], ['rgba(44,22,22,.78)', 0]].forEach(function (w) { K.foot(cc, 'ornitho', t[0] * L + w[1], t[1] * M + w[1], s, (j % 3 - 1) * 0.4, w[0]); }); }); });
      });
      under(g, F5, function () { layers(0, function (x) { return 0.25 + (x - 0.16) * S5; }, { hard: 1, crk: 6 }); bed(g, -0.1, function (x) { return 0.252 + (x - 0.16) * S5; }, 'cover', 49, { hard: 1, crk: 3, x1: X0 }); bed(g, function (x) { return x > X0 + 7 * W ? 0.84 : 2; }, 1.05, 'soil', 48, { x0: X0 + 7 * W }); });
      rim(g, F5, 'turf', 4, -0.02, X0); rim(g, F5, 'turf', 5, X0 + 7 * W + 0.006); woods(g, F5, 0.0, 0.13, 5, 2.7, 44);
      /* 3차원으로 재는 조사 */
      var tx = 0.955 * g.w, ty = 0.845 * g.h; c.strokeStyle = '#2b3338'; c.lineWidth = u * 0.5; c.lineCap = 'round'; [-1.6, 0, 1.6].forEach(function (d) { c.beginPath(); c.moveTo(tx, ty - u * 5); c.lineTo(tx + d * u, ty); c.stroke(); }); c.fillStyle = '#f2c230'; K.rrect(c, tx - u * 1.2, ty - u * 7, u * 2.4, u * 2.2, u * 0.4); c.fill();
      c.save(); c.globalAlpha = 0.5; K.poly(c, [[tx - u * 1.2, ty - u * 6], px(g, [[0.5, 0.42]])[0], px(g, [[0.86, 0.76]])[0]], 'rgba(120,220,255,.35)', 'rgba(170,236,255,.9)', u * 0.25); c.restore(); K.person(c, 0.905 * g.w + u * 9, ty, u * 7.4, '#d8543c');
    }
    done(g);
  };
  LAB.mancheon = [
    [[0.16, 0.41, '두 발로'], [0.475, 0.41, '차렷!'], [0.8, 0.41, '네 발로'], [0.5, 0.83, '젖은 뻘밭', 'u']],
    [[0.48, 0.5, '밀려온 새 흙'], [0.5, 0.82, '흙이 채운 발자국', 'u']],
    [[0.5, 0.66, '발자국이 찍힌 층면 7개', 'r'], [0.46, 0.94, '쌓이고, 찍히고, 또 쌓이고']],
    [[0.73, 0.13, '금성산 일대의 화산', 'r'], [0.55, 0.41, '처음 자리'], [0.4, 0.66, '함께 기운 층'], [0.86, 0.72, '기울어짐', 'u']],
    [[0.62, 0.13, '깎여 나간 암석'], [0.42, 0.75, '계단처럼 드러난 층면', 'u'], [0.88, 0.66, '3차원 조사', 'd']]
  ];

  /* ================= ⑨ 의성 스트로마톨라이트 ================= */
  D.stromat = function (g, n) {
    var c = g.c, u = g.u, R = rng(111), i, k, DM = [[0.17, 0.125, 0.3], [0.44, 0.165, 0.4], [0.74, 0.135, 0.32], [0.945, 0.09, 0.2]];
    /* 줄무늬 지붕: 가운데 cx, 밑 by, 반지름 rx, 높이 ry, 겹 수 m */
    function dome(cx, by, rx, ry, m, seed, green, dull) {
      var Q = rng(seed), P = [], a, j; for (a = 0; a < 4; a++) P.push(Q() * 6);
      for (j = m; j >= 1; j--) { var t = Math.pow(j / m, 0.92), p = []; for (a = 0; a <= 40; a++) { var h = Math.PI * a / 40, e = 1 + 0.035 * Math.sin(h * 5 + P[0] + j * 0.22) + 0.02 * Math.sin(h * 11 + P[1]); p.push([(cx - rx * t * e * Math.cos(h) * (1 - 0.06 * Math.sin(h))) * g.w, (by - ry * t * e * Math.pow(Math.sin(h), 0.72)) * g.h]); } var col = j % 2 ? '#e9e0c8' : '#77705c'; if (dull) col = mix(col, '#5b5a55', 0.2); col = tone(col, (Q() - 0.5) * 0.12); K.poly(c, p, col); c.strokeStyle = 'rgba(50,44,32,.35)'; c.lineWidth = u * 0.18; K.path(c, p, true); c.stroke(); if (j === m) var outer = p; }
      c.save(); K.path(c, outer); c.clip(); K.rockTex(c, (cx - rx) * g.w, (by - ry) * g.h, rx * 2 * g.w, ry * g.h, Q, 0.4, 0.3, 0.1); var sg = c.createLinearGradient((cx - rx) * g.w, 0, (cx + rx) * g.w, 0); sg.addColorStop(0, 'rgba(255,255,240,.22)'); sg.addColorStop(0.6, 'rgba(0,0,0,0)'); sg.addColorStop(1, 'rgba(10,16,20,.4)'); c.fillStyle = sg; c.fillRect((cx - rx) * g.w, (by - ry * 1.1) * g.h, rx * 2 * g.w, ry * 1.2 * g.h); c.restore();
      if (green) { c.save(); c.lineCap = 'round'; c.strokeStyle = '#4f7f3a'; c.lineWidth = u * 1.5; K.path(c, outer, true); c.stroke(); c.strokeStyle = '#8fc457'; c.lineWidth = u * 0.6; c.stroke(); c.restore(); }
    }
    function water(bf, o) { heaven(g, 'day', { y: 0.2, sun: o.sun, clouds: [[0.24, 0.05, 3]] }); hills(g, 0.1, 0.06, '#8fb0ad', 3, 0.14); hills(g, 0.115, 0.03, '#64866a', 6, 0.14, { trees: 0.4 }); sea(g, 0.125, 0.2, 14, { near: '#7cbcc4' }); tank(g, 0.2, bf, { ray: o.ray || 0.36, seed: 3, top: '#9ad3d2', mid: '#5fa9b2', bot: '#33707f' }); }
    function bubbles(xs, y0, y1, m) { for (i = 0; i < m; i++) { var x = xs[i % xs.length] + (R() - 0.5) * 0.06, y = y1 + R() * (y0 - y1), r = u * (0.35 + R() * 0.55); c.lineWidth = u * 0.18; K.ell(c, x * g.w, y * g.h, r, r, 0, 'rgba(255,255,255,.2)', 'rgba(255,255,255,.85)'); K.ell(c, x * g.w - r * 0.35, y * g.h - r * 0.35, r * 0.25, r * 0.25, 0, '#ffffff'); } }
    /* 끈끈한 막: 짧은 실이 엉킨 초록 띠 */
    function mat(f, h, m, x0, x1) { c.save(); c.lineCap = 'round'; c.strokeStyle = '#3f6b31'; c.lineWidth = u * h; K.path(c, ln(g, f, 80, x0, x1), true); c.stroke(); for (i = 0; i < m; i++) { var x = (x0 == null ? 0 : x0) + R() * ((x1 == null ? 1 : x1) - (x0 == null ? 0 : x0)), y = val(f, x), l = u * h * (0.6 + R() * 0.9); c.strokeStyle = pick(R, ['#7fb24a', '#a9d468', '#568a3b', '#c9e58c']); c.lineWidth = u * 0.24; c.beginPath(); c.moveTo(x * g.w, y * g.h + u * h * 0.3); c.quadraticCurveTo(x * g.w + (R() - 0.5) * l * 1.4, y * g.h - l * 0.4, x * g.w + (R() - 0.5) * l * 1.6, y * g.h - l * 0.9); c.stroke(); } c.restore(); }
    if (n === 1 || n === 2) {
      var fl = wav(n === 1 ? 0.78 : 0.7, 0.012, 1, 8);
      water(fl, { sun: [0.72, 0.07] }); beds(g, [['sand', fl], ['shale', wav(0.88, 0.004, 2)]], 1.05, 60, { lam: 3 });
      if (n === 1) {
        mat(fl, 1.5, 420); bubbles([0.14, 0.3, 0.86], 0.74, 0.24, 26);
        lens(g, 0.56, 0.49, 0.235, function (cc, X, Y, Q) { var z = cc.createLinearGradient(0, Y - Q, 0, Y + Q); z.addColorStop(0, '#8fd0c6'); z.addColorStop(1, '#2f6b5c'); cc.fillStyle = z; cc.fillRect(X - Q, Y - Q, Q * 2, Q * 2); cc.lineCap = 'round'; for (i = 0; i < 26; i++) { var p = [], x = X - Q * 1.1 + R() * Q * 2.2, y = Y + Q * (0.95 - R() * 0.9), a = -1.2 + R() * 0.7, j; for (j = 0; j < 9; j++) { p.push([x, y]); a += (R() - 0.5) * 0.7; x += Math.cos(a) * Q * 0.12; y += Math.sin(a) * Q * 0.12; } p = K.spline(p, 5); cc.strokeStyle = '#24502c'; cc.lineWidth = u * 1.15; K.path(cc, p, true); cc.stroke(); cc.strokeStyle = pick(R, ['#8cc152', '#6fae44', '#b4dc6e']); cc.lineWidth = u * 0.78; cc.stroke(); cc.strokeStyle = 'rgba(30,66,34,.6)'; cc.setLineDash([u * 0.16, u * 0.9]); cc.lineWidth = u * 0.78; cc.lineCap = 'butt'; cc.stroke(); cc.setLineDash([]); cc.lineCap = 'round'; } }, 0.6, 0.785);
      } else {
        /* 막에 달라붙은 알갱이가 한 겹, 그 위로 다시 자란 막 */
        var f2 = wav(0.655, 0.014, 1, 8); bed(g, f2, fl, 'lime', 61, { lam: 0, col: '#d9cfae' }); mat(wav(0.7, 0.012, 1, 8), 0.9, 120); mat(f2, 1.9, 520); fall(g, 0.02, 0.98, 0.26, 0.64, 170, ['#f3e4b8', '#d9b368', '#c9c2b0', '#a8886a'], 0.36, 8);
        for (i = 0; i < 90; i++) K.ell(c, R() * g.w, (val(f2, R()) - 0.012 + R() * 0.02) * g.h, u * 0.42, u * 0.36, 0, pick(R, ['#f3e4b8', '#d9b368', '#c9c2b0'])); bubbles([0.2, 0.7], 0.6, 0.26, 12); [0.14, 0.5, 0.86].forEach(function (x) { arr(g, x, 0.34, x, 0.55, 'sand', 1.3); });
      }
    }
    if (n === 3) {
      var b3 = wav(0.86, 0.006, 1, 8); water(b3, { sun: [0.72, 0.07] }); beds(g, [['sand', b3], ['shale', 0.95]], 1.05, 60, { lam: 2 }); DM.forEach(function (d, j) { dome(d[0], 0.872, d[1], d[2], 13 + j % 2 * 2, 20 + j, true); }); bubbles([0.17, 0.44, 0.74], 0.5, 0.24, 20); fall(g, 0.02, 0.98, 0.26, 0.5, 50, ['#f3e4b8', '#d9b368'], 0.3, 8); mat(b3, 1.1, 160);
    }
    if (n === 4) {
      heaven(g, 'day', { y: 0.2, clouds: [[0.24, 0.05, 3], [0.7, 0.06, 3.4]] }); hills(g, 0.1, 0.06, '#8fb0ad', 3, 0.14); hills(g, 0.115, 0.03, '#64866a', 6, 0.14, { trees: 0.4 }); sea(g, 0.125, 0.2, 14, { near: '#7cbcc4' }); tank(g, 0.2, 0.31, { ray: 0.2, seed: 3 }); fall(g, 0.02, 0.98, 0.22, 0.3, 70, ['#4a5056', '#2f353a', '#6a7076'], 0.3, 8);
      var bump = function (a) { return function (x) { var y = 0; DM.forEach(function (d) { var q = (x - d[0]) / (d[1] * 1.15); if (Math.abs(q) < 1) y = Math.max(y, d[2] * Math.pow(1 - q * q, 0.6)); }); return y * a; }; };
      beds(g, [['black', wav(0.31, 0.003, 1)], ['shale', function (x) { return 0.42 - bump(0.14)(x) * 0.4; }], ['black', function (x) { return 0.55 - bump(0.4)(x) * 0.8; }]], 1.05, 95, { hard: 1, crk: 6 }); beds(g, [['sand', wav(0.86, 0.006, 1, 8)], ['shale', 0.95]], 1.05, 60, { lam: 2, hard: 1 }); DM.forEach(function (d, j) { dome(d[0], 0.872, d[1], d[2], 13 + j % 2 * 2, 20 + j, false, true); }); [0.3, 0.6, 0.87].forEach(function (x) { arr(g, x, 0.35, x, 0.5, 'force', 1.5); });
    }
    if (n === 5) {
      var f = sp([[0, 0.3], [0.16, 0.24], [0.4, 0.22], [0.54, 0.27], [0.64, 0.42], [0.72, 0.62], [0.8, 0.8], [1, 0.87]]);
      heaven(g, 'now', { clouds: [[0.2, 0.08, 4], [0.8, 0.07, 3.6]] }); hills(g, 0.44, 0.2, '#7fa39a', 3, 0.8); hills(g, 0.62, 0.12, '#5f8a62', 14, 0.9, { trees: 0.55 });
      under(g, f, function () { beds(g, [['cover', -0.1], ['black', wav(til(0.33, 0.06), 0.004, 1)], ['shale', wav(til(0.45, 0.06), 0.004, 3)], ['black', wav(til(0.56, 0.06), 0.004, 5)]], 1.05, 95, { hard: 1, crk: 9 }); [[0.15, 0.75, 0.11, 0.24], [0.38, 0.77, 0.145, 0.32], [0.6, 0.79, 0.1, 0.22]].forEach(function (d, j) { dome(d[0], d[1], d[2], d[3], 13, 20 + j, false, true); }); bed(g, wav(til(0.765, 0.06), 0.005, 1), til(0.84, 0.06), 'sand', 62, { hard: 1 }); bed(g, til(0.84, 0.06), 1.1, 'shale', 63, { hard: 1 }); });
      rim(g, f, 'turf', 4); woods(g, f, 0.0, 0.52, 13, 2.7, 44); [0.16, 0.4].forEach(function (x) { arr(g, x, 0.985, x, 0.87, 'up', 1.4); });
      lens(g, 0.8, 0.44, 0.3, function (cc, X, Y, Q) { /* 박물관 전시대 */
        var z = cc.createLinearGradient(0, Y - Q, 0, Y + Q); z.addColorStop(0, '#f1e9dc'); z.addColorStop(1, '#c9b79f'); cc.fillStyle = z; cc.fillRect(X - Q, Y - Q, Q * 2, Q * 2); K.glow(cc, X, Y - Q * 0.7, Q * 1.3, '#fff6dc', 0.9, 'source-over'); cc.fillStyle = '#6a5442'; cc.fillRect(X - Q * 0.62, Y + Q * 0.48, Q * 1.24, Q * 0.6); cc.fillStyle = '#8a705a'; cc.fillRect(X - Q * 0.7, Y + Q * 0.4, Q * 1.4, Q * 0.1);
        var gx = X / g.w, gy = (Y + Q * 0.4) / g.h; K.ell(cc, X, Y + Q * 0.4, Q * 0.5, Q * 0.06, 0, 'rgba(0,0,0,.3)'); dome(gx, gy, Q * 0.46 / g.w, Q * 0.72 / g.h, 13, 21, false, false); cc.fillStyle = 'rgba(190,226,240,.16)'; cc.fillRect(X - Q * 0.6, Y - Q * 0.56, Q * 1.2, Q * 0.96); cc.strokeStyle = 'rgba(255,255,255,.9)'; cc.lineWidth = u * 0.4; cc.strokeRect(X - Q * 0.6, Y - Q * 0.56, Q * 1.2, Q * 0.96); cc.strokeStyle = 'rgba(255,255,255,.6)'; cc.lineWidth = u * 0.6; cc.beginPath(); cc.moveTo(X - Q * 0.46, Y - Q * 0.1); cc.lineTo(X - Q * 0.18, Y - Q * 0.46); cc.stroke();
      });
    }
    done(g);
  };
  LAB.stromat = [
    [[0.8, 0.06, '햇빛', 'l'], [0.24, 0.64, '산소 방울', 'l'], [0.32, 0.88, '끈끈한 막 (생물막)', 'u'], [0.56, 0.69, '크게 본 남세균']],
    [[0.32, 0.43, '떠다니던 모래와 점토'], [0.66, 0.77, '달라붙어 쌓인 한 겹', 'u']],
    [[0.27, 0.29, '밝은 줄: 물이 많을 때'], [0.74, 0.29, '어두운 줄: 가물 때'], [0.44, 0.45, '둥근 지붕 모양', 'd']],
    [[0.45, 0.25, '호수'], [0.45, 0.415, '검은 진흙'], [0.44, 0.72, '돌이 된 줄무늬']],
    [[0.38, 0.37, '검은 셰일'], [0.38, 0.62, '줄무늬 돌'], [0.8, 0.83, '박물관 표본', 'u']]
  ];

  /* ================= ⑩ 금성산 ================= */
  D.geumseong = function (g, n) {
    var c = g.c, u = g.u, R = rng(121), i, XL = 0.25, XR = 0.79;
    var ST = [['mud', 0], ['sand', 0.08], ['gray', 0.13], ['mud', 0.21], ['sand', 0.32], ['mud', 0.38], ['gray', 0.5], ['mud', 0.6]];
    function strata(top, o) { beds(g, ST.map(function (q, k) { return [q[0], k ? wav(dn(top, q[1]), 0.004, k * 1.7) : top]; }), 1.9, 60, o); }
    function tube(y0, y1, w0, w1, pal) { K.poly(c, px(g, [[0.52 - w0, y0], [0.52 + w0, y0], [0.52 + w1 * 0.8, (y0 + y1) / 2], [0.52 + w1, y1], [0.52 - w1, y1], [0.52 - w1 * 0.8, (y0 + y1) / 2]]), hot(c, y0 * g.h, y1 * g.h, pal), 'rgba(70,16,8,.7)', u * 0.35); }
    if (n === 1) {
      var f1 = sp([[0, 0.475], [0.24, 0.45], [0.42, 0.385], [0.5, 0.36], [0.54, 0.36], [0.62, 0.385], [0.8, 0.45], [1, 0.475]]), b1 = sp([[0, 0.49], [0.12, 0.5], [0.52, 0.5], [0.9, 0.5], [1, 0.49]]);
      heaven(g, 'day', { clouds: [[0.18, 0.1, 4.6], [0.84, 0.13, 4]] }); hills(g, 0.33, 0.12, '#8fb0ad', 3, 0.38); hills(g, 0.35, 0.05, '#64866a', 6, 0.39, { trees: 0.5 });
      land(g, 0.36, f1, '#a9c08d', '#86a766', 12);
      var sh = ln(g, f1, 60, 0.1, 0.94); c.save(); K.path(c, K.spline(px(g, [[0.08, 0.475], [0.2, 0.415], [0.38, 0.372], [0.52, 0.333], [0.66, 0.372], [0.84, 0.415], [0.96, 0.475], [0.52, 0.52]]), 8)); c.clip(); land(g, 0.3, f1, '#54545a', '#3b3b40', 13); c.restore();
      grove(g, 0.0, 0.14, 0.395, 6, 5, 31); grove(g, 0.9, 1.02, 0.4, 6, 4, 33); K.dinoSil(c, 0.1 * g.w, 0.452 * g.h, u * 3.4, 'sauro', 0.6, '#4b5a48');
      strata(b1, {}); bed(g, f1, b1, 'basalt', 71, {}); rim(g, f1, 'rock', 4, 0.12, 0.92); rim(g, f1, 'turf', 5, -0.02, 0.12); rim(g, f1, 'turf', 6, 0.92);
      magma(g, 0.52, 0.99, 0.27, 0.17, ['#fff0a0', '#ffb23a', '#e2501c', '#6a1c10']); tube(0.355, 0.86, 0.012, 0.026);
      K.glow(c, 0.52 * g.w, 0.345 * g.h, u * 9, '#ffb347', 0.9, 'screen'); c.save(); c.lineCap = 'round'; for (i = 0; i < 26; i++) { var a = -Math.PI * (0.28 + 0.44 * R()), l = u * (3 + R() * 6); c.strokeStyle = pick(R, ['#ffd45e', '#ff9a2e', '#ff6a1e']); c.lineWidth = u * (0.3 + R() * 0.4); c.beginPath(); c.moveTo(0.52 * g.w, 0.355 * g.h); c.quadraticCurveTo(0.52 * g.w + Math.cos(a) * l * 0.7, 0.355 * g.h + Math.sin(a) * l * 1.1, 0.52 * g.w + Math.cos(a) * l * 1.5, 0.355 * g.h + Math.sin(a) * l * 0.55); c.stroke(); } c.restore();
      [[[0.505, 0.357], [0.44, 0.372], [0.36, 0.398], [0.3, 0.425], [0.2, 0.446]], [[0.535, 0.357], [0.6, 0.374], [0.7, 0.408], [0.78, 0.438], [0.86, 0.452]], [[0.515, 0.36], [0.5, 0.385], [0.53, 0.4]]].slice(0, 2).forEach(function (q) { stream(g, q, 1.0, 1.6, { ky: 2, near: '#ff7a22', far: '#ffd76a', bank: '#1f1d1f', hi: '#fff2b8' }); });
      arr(g, 0.62, 0.7, 0.62, 0.56, 'up', 1.3);
    }
    if (n === 2) {
      var f2 = sp([[0, 0.46], [0.22, 0.44], [0.38, 0.35], [0.455, 0.285], [0.49, 0.3], [0.55, 0.3], [0.585, 0.285], [0.66, 0.35], [0.82, 0.44], [1, 0.46]]), m2 = sp([[0, 0.53], [0.3, 0.505], [0.52, 0.475], [0.74, 0.505], [1, 0.53]]), b2 = sp([[0, 0.56], [0.3, 0.57], [0.52, 0.575], [0.74, 0.57], [1, 0.56]]);
      heaven(g, 'ash', { y: 0.5 }); K.glow(c, 0.52 * g.w, 0.24 * g.h, g.h * 0.5, '#ff8a3c', 0.7, 'screen'); hills(g, 0.36, 0.1, '#5a5450', 3, 0.46, { mist: '#a9815f' });
      billow(g, 0.52, 0.02, 0.36, 0.07, 170, 7, '#6d625b', 12); billow(g, 0.52, 0.15, 0.06, 0.1, 80, 5.2, '#84766c', 13); K.glow(c, 0.52 * g.w, 0.26 * g.h, u * 11, '#ffb347', 0.85, 'screen');
      land(g, 0.4, f2, '#7c6e5a', '#6d5f4c', 12); strata(b2, {}); bed(g, m2, b2, 'basalt', 71, {}); bed(g, f2, m2, 'tuff', 63, { clast: 60 });
      billow(g, 0.24, 0.42, 0.13, 0.024, 60, 3.8, '#a39488', 14); billow(g, 0.8, 0.42, 0.13, 0.024, 60, 3.8, '#a39488', 15); rim(g, f2, 'ash', 4, 0.34, 0.7);
      magma(g, 0.52, 0.97, 0.36, 0.2, ['#fff6d2', '#ffd08e', '#f58a58', '#9a3a2a']); tube(0.285, 0.82, 0.03, 0.04, ['#fff6d2', '#ffd08e', '#f58a58']); for (i = 0; i < 60; i++) { var t = R(), bx = 0.52 + (R() - 0.5) * (t < 0.5 ? 0.05 : 0.5), by = t < 0.5 ? 0.32 + R() * 0.45 : 0.84 + R() * 0.14, br = u * (0.25 + R() * 0.6); c.lineWidth = u * 0.2; K.ell(c, bx * g.w, by * g.h, br, br, 0, 'rgba(255,255,255,.45)', 'rgba(150,60,30,.6)'); }
      for (i = 0; i < 26; i++) { var an = -Math.PI * (0.12 + 0.76 * R()), d = 0.1 + R() * 0.2; K.shard(c, (0.52 + Math.cos(an) * d) * g.w, (0.3 + Math.sin(an) * d * 1.2) * g.h, u * (0.6 + R() * 0.9), R, '#5b4f49'); }
      for (i = 0; i < 90; i++) K.ell(c, R() * g.w, R() * 0.45 * g.h, u * (0.14 + R() * 0.22), u * (0.14 + R() * 0.22), 0, 'rgba(226,216,204,.6)');
    }
    if (n === 3) {
      var bend = function (x) { return 0.17 * Math.exp(Math.min(0, x < 0.52 ? x - XL : XR - x) / 0.085); }, f3 = li([[-0.02, 0.39], [0.12, 0.37], [0.2, 0.345], [XL - 0.004, 0.335], [XL + 0.012, 0.45], [0.33, 0.485], [0.52, 0.5], [0.71, 0.485], [XR - 0.012, 0.45], [XR + 0.004, 0.335], [0.85, 0.345], [0.92, 0.37], [1.02, 0.39]]);
      heaven(g, 'haze', { y: 0.45 }); hills(g, 0.32, 0.1, '#93968f', 3, 0.42, { mist: '#d0c6b6' });
      /* 칼데라 안쪽의 뒤쪽 벽 */
      K.poly(c, px(g, [[XL - 0.01, 0.335], [0.33, 0.29], [0.52, 0.275], [0.71, 0.29], [XR + 0.01, 0.335], [XR, 0.48], [0.52, 0.52], [XL, 0.48]]), '#7b827a'); K.tex(c, 'ridge', XL * g.w, 0.27 * g.h, (XR - XL) * g.w, 0.24 * g.h, 0.6, 'overlay', 0.7, 1.4, 3, 9); murk(g, 0.52, 0.36, 0.22, 0.05, 60, 9, '#cfc8bc', 0.24, 12);
      [[-0.02, XL], [XR, 1.02]].forEach(function (q) { c.save(); c.beginPath(); c.rect(q[0] * g.w, 0, (q[1] - q[0]) * g.w, g.h); c.clip(); land(g, 0.33, f3, '#b1ada0', '#9d998b', 12); c.restore(); }); c.save(); K.path(c, px(g, [[XL, 0.44], [0.33, 0.425], [0.52, 0.42], [0.71, 0.425], [XR, 0.44], [XR, 0.6], [XL, 0.6]])); c.clip(); land(g, 0.41, 0.52, '#c4c0b3', '#a5a193', 13); c.restore();
      under(g, f3, function () {
        strata(dn(0.56, bend), { hard: 1, crk: 6 }); bed(g, dn(0.5, bend), dn(0.562, bend), 'basalt', 71, { hard: 1, crk: 6 }); bed(g, 0.2, dn(0.5, bend), 'tuff', 63, { hard: 1, clast: 40 });
        c.save(); K.path(c, px(g, [[XL, 0.2], [XR, 0.2], [XR - 0.045, 1.05], [XL + 0.045, 1.05]])); c.clip(); strata(0.755, { hard: 1, crk: 6 }); bed(g, 0.695, 0.757, 'basalt', 71, { hard: 1, crk: 6 }); bed(g, 0.3, 0.695, 'tuff', 63, { hard: 1, clast: 70 }); c.restore();
        crack(g, [[XL, 0.33], [XL + 0.022, 0.68], [XL + 0.047, 1.04]], 1.1, 0.5); crack(g, [[XR, 0.33], [XR - 0.022, 0.68], [XR - 0.047, 1.04]], 1.1, 0.5);
      });
      magma(g, 0.52, 1.06, 0.25, 0.1); rim(g, f3, 'ash', 4); [0.4, 0.52, 0.64].forEach(function (x) { arr(g, x, 0.53, x, 0.655, 'force', 1.7); }); curl(g, [[0.06, 0.55], [0.15, 0.58], [0.21, 0.68]], 'force', 1.3); curl(g, [[0.98, 0.55], [0.89, 0.58], [0.83, 0.68]], 'force', 1.3);
      arr(g, 0.45, 0.225, XL + 0.01, 0.225, '#ffffff', 1.1); arr(g, 0.59, 0.225, XR - 0.01, 0.225, '#ffffff', 1.1);
    }
    if (n === 4) {
      var be = function (x) { return 0.17 * Math.exp(Math.min(0, x < 0.52 ? x - XL : XR - x) / 0.085); }, f4 = sp([[0, 0.66], [0.13, 0.62], [0.24, 0.5], [0.33, 0.33], [0.39, 0.27], [0.45, 0.36], [0.51, 0.45], [0.57, 0.38], [0.64, 0.22], [0.69, 0.18], [0.76, 0.32], [0.85, 0.53], [1, 0.64]]);
      heaven(g, 'now', { clouds: [[0.16, 0.2, 4.6], [0.92, 0.24, 3.6]] }); hills(g, 0.54, 0.14, '#7fa39a', 3, 0.76); hills(g, 0.62, 0.08, '#5f8a62', 14, 0.8, { trees: 0.55 });
      ghost(g, sp([[0, 0.29], [0.18, 0.13], [XL, 0.085], [0.31, 0.2], [0.52, 0.235], [0.73, 0.2], [XR, 0.085], [0.86, 0.13], [1, 0.29]]), f4);
      under(g, f4, function () {
        strata(dn(0.56, be), { hard: 1, crk: 6 }); bed(g, dn(0.5, be), dn(0.562, be), 'basalt', 71, { hard: 1, crk: 6 }); bed(g, 0.1, dn(0.5, be), 'tuff', 63, { hard: 1, clast: 40 });
        c.save(); K.path(c, px(g, [[XL, 0.1], [XR, 0.1], [XR - 0.045, 1.05], [XL + 0.045, 1.05]])); c.clip(); strata(0.87, { hard: 1, crk: 6 }); bed(g, 0.8, 0.872, 'basalt', 71, { hard: 1, crk: 6 }); bed(g, 0.1, 0.8, 'tuff', 63, { hard: 1, clast: 90, crk: 18 }); c.restore();
        crack(g, [[XL, 0.33], [XL + 0.022, 0.68], [XL + 0.047, 1.04]], 0.9, 0.5); crack(g, [[XR, 0.33], [XR - 0.022, 0.68], [XR - 0.047, 1.04]], 0.9, 0.5);
      });
      rim(g, f4, 'turf', 4); woods(g, f4, 0.17, 0.95, 46, 2.3, 44, { dy: 0.012 }); K.village(c, 0.01 * g.w, 0.13 * g.w, 0.632 * g.h, 0.65 * g.h, 5, u * 2.5, R, 'mix');
    }
    done(g, n === 2 ? { warm: 0.15, vig: 0.26 } : {});
  };
  LAB.geumseong = [
    [[0.7, 0.3, '조용히 흘러나오는 용암', 'd'], [0.24, 0.475, '검은 현무암'], [0.2, 0.7, '공룡 시대의 퇴적암'], [0.52, 0.93, '묽은 마그마']],
    [[0.78, 0.2, '화산재와 돌조각'], [0.21, 0.49, '쌓인 화산재 (응회암)'], [0.52, 0.93, '끈적한 마그마와 갇힌 가스']],
    [[0.52, 0.225, '칼데라 (긴 쪽 10km)'], [0.52, 0.745, '꺼져 내린 땅'], [0.15, 0.81, '끌려 기운 지층', 'u']],
    [[0.52, 0.12, '깎여 나간 옛 화산'], [0.36, 0.25, '금성산', 'r'], [0.735, 0.21, '비봉산', 'l'], [0.51, 0.66, '칼데라를 채운 화산암'], [0.12, 0.86, '퇴적암']]
  ];

  /* ================= ⑪ 빙계군립공원 ================= */
  D.binggye = function (g, n) {
    var c = g.c, u = g.u, R = rng(131), i, FX = function (y) { return 0.5 + (y - 0.3) * 0.1; };
    /* 응회암과 현무암: 위 y에서 아래로 */
    function rocks(y, o) { beds(g, [['tuff', typeof y === 'function' ? y : wav(y, 0, 0), { clast: 60 }], ['basalt', wav(dn(y, 0.3), 0.012, 1, 7)], ['tuff', wav(dn(y, 0.39), 0.01, 3, 7), { clast: 30, col: '#8b998a' }], ['mud', wav(dn(y, 0.6), 0.006, 2)]], 1.6, 60, o); }
    /* 모난 돌무더기: 위(a)와 아래(b) 사이를 채운다 */
    function scree(a, b, x0, x1, m, s, seed, col) { var Q = rng(seed), L = []; for (i = 0; i < m; i++) { var x = x0 + Q() * (x1 - x0), ya = val(a, x), yb = val(b, x); if (yb - ya < 0.012) continue; L.push([x, ya + 0.01 + Q() * (yb - ya - 0.012), s * (0.55 + Q() * 0.8)]); } L.sort(function (p, q) { return p[1] - q[1]; }); c.save(); K.bandPath(c, K.shift(ln(g, a, 40, x0, x1), -u * 1.2), ln(g, b, 40, x0, x1)); c.fillStyle = '#23282a'; c.fill(); c.restore(); L.forEach(function (q) { K.shard(c, q[0] * g.w, q[1] * g.h, q[2] * u, Q, pick(Q, col || ['#7f8a86', '#6f7a78', '#8f9a92', '#5e6668', '#99a39a'])); }); }
    if (n === 1) {
      heaven(g, 'ash', { y: 0.5 }); K.glow(c, 0.28 * g.w, 0.12 * g.h, g.h * 0.42, '#ff8a3c', 0.7, 'screen'); hills(g, 0.33, 0.1, '#5a5450', 3, 0.42, { mist: '#a9815f' }); billow(g, 0.29, 0.0, 0.16, 0.07, 90, 6, '#6d625b', 12); billow(g, 0.28, 0.1, 0.03, 0.05, 40, 3.6, '#84766c', 13);
      peak(g, sp([[0, 0.38], [0.1, 0.33], [0.2, 0.2], [0.245, 0.15], [0.31, 0.15], [0.355, 0.2], [0.46, 0.34], [0.6, 0.39], [1, 0.41]]), 0.44, '#4c4643', 8, { mist: '#b0764c', ma: 0.25 }); K.glow(c, 0.278 * g.w, 0.15 * g.h, u * 7, '#ffb347', 0.95, 'screen');
      land(g, 0.38, 0.45, '#8a8171', '#7a7263', 12); stream(g, [[0.3, 0.2], [0.33, 0.27], [0.4, 0.35], [0.5, 0.4], [0.74, 0.425], [1.03, 0.43]], 0.5, 1.7, { ky: 1.6, near: '#ff7a22', far: '#ffd76a', bank: '#1f1d1f', hi: '#fff2b8' });
      rocks(0.45, {}); rim(g, 0.45, 'ash', 4); for (i = 0; i < 130; i++) K.ell(c, R() * g.w, R() * 0.44 * g.h, u * (0.14 + R() * 0.24), u * (0.14 + R() * 0.24), 0, 'rgba(226,216,204,.65)'); [0.62, 0.8, 0.94].forEach(function (x) { arr(g, x, 0.17, x, 0.32, '#e9e4d8', 1.2); });
    }
    if (n === 2) {
      var up = 0.055, fl = sp([[0, 0.29], [0.3, 0.28], [0.475, 0.285]]), fr = sp([[0.5, 0.385], [0.7, 0.37], [1, 0.36]]), f2 = function (x) { return x < 0.497 ? val(fl, x) : x < 0.511 ? 0.285 + (x - 0.497) / 0.014 * 0.1 : val(fr, x); };
      heaven(g, 'day', { clouds: [[0.22, 0.09, 4.4], [0.78, 0.11, 4]] }); hills(g, 0.23, 0.12, '#8fb0ad', 3, 0.3); hills(g, 0.25, 0.05, '#64866a', 6, 0.36, { trees: 0.5 }); land(g, 0.255, f2, '#b3c795', '#8dab6b', 12); grove(g, 0.02, 0.44, 0.27, 5.6, 7, 33); grove(g, 0.6, 1, 0.3, 6.2, 7, 35);
      under(g, f2, function () {
        c.save(); K.path(c, px(g, [[-0.05, 0], [FX(0), 0], [FX(1.05), 1.05], [-0.05, 1.05]])); c.clip(); rocks(0.33 - up, { hard: 1, crk: 8 }); bed(g, 0.1, 0.33 - up + 0.05, 'cover', 49, { hard: 1 }); c.restore();
        c.save(); K.path(c, px(g, [[1.05, 0], [FX(0), 0], [FX(1.05), 1.05], [1.05, 1.05]])); c.clip(); rocks(0.33 + up, { hard: 1, crk: 8 }); bed(g, 0.1, 0.33 + up + 0.05, 'cover', 49, { hard: 1 }); c.restore();
        /* 단층 가까이일수록 촘촘한 틈 */
        for (i = 0; i < 30; i++) { var d = (R() - 0.5) * 0.7, y = 0.4 + R() * 0.55, x = FX(y) + d * Math.abs(d) * 1.9, a = (R() < 0.5 ? 1 : -1) * (0.7 + R() * 0.8), l = 0.03 + R() * 0.05; crack(g, [[x - Math.cos(a) * l, y - Math.sin(a) * l * 1.5], [x, y], [x + Math.cos(a) * l, y + Math.sin(a) * l * 1.5]], 0.28, 0.2); }
        crack(g, [[FX(0.27), 0.27], [FX(0.6), 0.6], [FX(1.04), 1.04]], 1.3, 0.55);
      });
      rim(g, f2, 'turf', 4); arr(g, 0.455, 0.83, 0.43, 0.58, 'force', 1.7); arr(g, 0.64, 0.55, 0.665, 0.8, 'force', 1.7);
    }
    if (n === 3 || n === 4) {
      var V = n === 3 ? [[-0.02, 0.28], [0.26, 0.27], [0.35, 0.285], [0.395, 0.4], [0.435, 0.62], [0.485, 0.79], [0.52, 0.83], [0.58, 0.83], [0.615, 0.77], [0.655, 0.58], [0.695, 0.42], [0.735, 0.35], [0.82, 0.335], [1.02, 0.33]] : [[-0.02, 0.28], [0.2, 0.27], [0.275, 0.285], [0.3, 0.36], [0.325, 0.55], [0.37, 0.72], [0.46, 0.83], [0.52, 0.845], [0.6, 0.845], [0.65, 0.78], [0.69, 0.58], [0.725, 0.42], [0.77, 0.35], [0.84, 0.335], [1.02, 0.33]], fv = li(V), cold = n === 4;
      heaven(g, cold ? 'cold' : 'day', { sun: cold ? [0.9, 0.09] : null, clouds: cold ? [] : [[0.22, 0.09, 4.4], [0.8, 0.11, 4]] }); hills(g, 0.4, 0.14, cold ? '#a9bcc6' : '#8fb0ad', 3, 0.56);
      /* 뒤로 이어지는 골짜기 벽 */
      var L0 = V[2], L1 = V[n === 3 ? 5 : 6], Q0 = V[n === 3 ? 11 : 12], Q1 = V[n === 3 ? 8 : 9], vx = 0.545, vy = 0.5;
      [[L0, L1, 0.08], [Q0, Q1, -0.22]].forEach(function (q) { var A = q[0], B = q[1], m = 0.62, A2 = [A[0] + (vx - A[0]) * m, A[1] + (vy - 0.06 - A[1]) * m], B2 = [B[0] + (vx - B[0]) * m, B[1] + (vy + 0.06 - B[1]) * m], P = px(g, [A, A2, B2, B]); K.poly(c, P, tone(cold ? '#8f9a98' : '#87957f', q[2])); c.save(); K.path(c, P); c.clip(); K.rockTex(c, 0.2 * g.w, 0.25 * g.h, 0.65 * g.w, 0.62 * g.h, R, 0.6, 0.4, 0.4); K.streaks(c, 0.25 * g.w, 0.28 * g.h, 0.55 * g.w, 0.5 * g.h, 20, '#2f3834', 0.3, R, u * 0.6); c.restore(); });
      K.poly(c, px(g, [[L1[0], L1[1]], [0.5, 0.6], [0.575, 0.6], [Q1[0], Q1[1]], [0.55, 0.86]]), cold ? '#a7b0a8' : '#8ea874'); stream(g, [[0.54, 0.6], [0.55, 0.65], [0.53, 0.72], [0.55, 0.85]], 0.8, 5.4, { ky: 1.7, bank: '#cfc4a4' });
      if (n === 3) ghost(g, function (x) { return x < 0.5 ? 0.265 : 0.265 + Math.min(0.07, (x - 0.5) * 0.4); }, fv, 0.35, 0.74);
      under(g, fv, function () {
        c.save(); K.path(c, px(g, [[-0.05, 0], [FX(0), 0], [FX(1.05), 1.05], [-0.05, 1.05]])); c.clip(); rocks(0.275, { hard: 1, crk: 12 }); c.restore();
        c.save(); K.path(c, px(g, [[1.05, 0], [FX(0), 0], [FX(1.05), 1.05], [1.05, 1.05]])); c.clip(); rocks(0.385, { hard: 1, crk: 12 }); bed(g, 0.2, 0.386, 'cover', 49, { hard: 1 }); c.restore();
        for (i = 0; i < 26; i++) { var d = (R() - 0.5) * 0.9, y = 0.36 + R() * 0.6, x = FX(y) + d * Math.abs(d) * 1.7, a = (R() < 0.5 ? 1 : -1) * (0.7 + R() * 0.8), l = 0.03 + R() * 0.05; crack(g, [[x - Math.cos(a) * l, y - Math.sin(a) * l * 1.5], [x, y], [x + Math.cos(a) * l, y + Math.sin(a) * l * 1.5]], 0.27, 0.2); }
        crack(g, [[FX(0.8), 0.8], [FX(1.04), 1.04]], 1.2, 0.5);
      });
      tank(g, n === 3 ? 0.795 : 0.815, fv, { x0: n === 3 ? 0.487 : 0.45, x1: n === 3 ? 0.605 : 0.627, top: '#8cc4cf', mid: '#5aa0b2', bot: '#2f6d84' });
      if (n === 4) {
        var ta = li([[0.3, 0.42], [0.33, 0.47], [0.465, 0.79], [0.485, 0.83]]); scree(ta, fv, 0.302, 0.482, 300, 1.5, 7); scree(li([[0.632, 0.82], [0.715, 0.56], [0.735, 0.44]]), fv, 0.632, 0.735, 130, 1.3, 9);
        [[0.335, 0.31, 2.4], [0.375, 0.41, 2], [0.42, 0.56, 2.6], [0.355, 0.36, 1.4], [0.455, 0.68, 1.9]].forEach(function (q) { K.shard(c, q[0] * g.w, q[1] * g.h, q[2] * u, R, '#8f9a92'); }); curl(g, [[0.32, 0.24], [0.39, 0.29], [0.425, 0.44]], 'force', 1.5); for (i = 0; i < 80; i++) K.ell(c, R() * g.w, R() * 0.6 * g.h, u * (0.16 + R() * 0.24), u * (0.16 + R() * 0.24), 0, 'rgba(255,255,255,.85)');
      }
      rim(g, fv, cold ? 'snow' : 'turf', 4, -0.02, n === 3 ? 0.35 : 0.275); rim(g, fv, cold ? 'snow' : 'turf', 5, n === 3 ? 0.735 : 0.77); rim(g, fv, 'rock', 6, n === 3 ? 0.35 : 0.275, n === 3 ? 0.485 : 0.31); rim(g, fv, 'rock', 7, n === 3 ? 0.61 : 0.735, n === 3 ? 0.735 : 0.77);
      if (n === 3) { grove(g, 0.0, 0.33, 0.275, 7, 8, 33); grove(g, 0.76, 1.0, 0.335, 7, 6, 35); arr(g, 0.545, 0.845, 0.552, 0.95, 'water', 1.4); }
      else { grove(g, 0.0, 0.25, 0.275, 6.4, 7, 33, '#55705f'); grove(g, 0.8, 1.0, 0.335, 6.4, 5, 35, '#55705f'); }
    }
    if (n === 5) {
      [0, 1].forEach(function (w) {
        var X = function (p) { return w * 0.5 + p * 0.5; }, f = li([[0, 0.2], [0.17, 0.21], [0.2, 0.25], [0.235, 0.42], [0.26, 0.52], [0.9, 0.93], [1, 0.94]].map(function (q) { return [X(q[0]), q[1]]; })), t = li([[0.2, 0.3], [0.3, 0.335], [0.62, 0.57], [0.9, 0.82], [0.96, 0.93]].map(function (q) { return [X(q[0]), q[1]]; }));
        c.save(); c.beginPath(); c.rect(X(0) * g.w, 0, g.w * 0.5, g.h); c.clip();
        heaven(g, w ? 'cold' : 'now', { sun: w ? null : [0.38, 0.1], clouds: w ? [] : [[0.24, 0.2, 3]] }); hills(g, 0.5, 0.2, w ? '#a9bcc6' : '#7fa39a', 3, 0.75); hills(g, 0.68, 0.12, w ? '#8ea3a9' : '#5f8a62', 14, 0.95, { trees: w ? 0 : 0.55 });
        under(g, f, function () { rocks(0.2, { hard: 1, crk: 14 }); }, X(0), X(1)); scree(t, f, X(0.2), X(0.96), 620, 1.8, 11 + w);
        if (w) { for (i = 0; i < 46; i++) { var sx = 0.24 + R() * 0.66, sr = u * (0.7 + R() * 1.1); K.pebble(c, X(sx) * g.w, val(t, X(sx)) * g.h - u * 0.5 + (R() - 0.5) * u * 1.2, sr * 1.5, sr * 0.62, 0.5, '#f4f9fc', null); } rim(g, f, 'snow', 4, X(0), X(0.19)); for (i = 0; i < 70; i++) K.ell(c, (0.5 + R() * 0.5) * g.w, R() * 0.8 * g.h, u * (0.16 + R() * 0.24), u * (0.16 + R() * 0.24), 0, 'rgba(255,255,255,.9)'); }
        else { rim(g, f, 'turf', 4, X(0), X(0.19)); }
        for (i = 0; i < 3; i++) (w ? conifer : function (gg, x, y, s, RR) { tree(gg, x, y, s * 0.36, RR); })(g, X(0.03 + i * 0.055) * g.w, 0.212 * g.h, u * 7.5, R, '#5f7a6c');
        /* 돌 틈을 지나는 공기 */
        var a1 = [[X(0.31), 0.44], [X(0.42), 0.53], [X(0.56), 0.63], [X(0.74), 0.78]];
        if (!w) { curl(g, a1, 'cold', 1.3); curl(g, [[X(0.56), 0.29], [X(0.44), 0.3], [X(0.33), 0.385]], 'warm', 1.5); curl(g, [[X(0.8), 0.84], [X(0.88), 0.8], [X(0.95), 0.71]], 'cold', 1.7); }
        else { curl(g, a1.slice().reverse(), 'warm', 1.3); curl(g, [[X(0.96), 0.69], [X(0.9), 0.79], [X(0.8), 0.835]], 'cold', 1.6); curl(g, [[X(0.33), 0.38], [X(0.4), 0.28], [X(0.53), 0.24]], 'warm', 1.7); }
        c.restore();
      });
      c.fillStyle = '#ffffff'; c.fillRect(0.5 * g.w - u * 0.45, 0, u * 0.9, g.h);
    }
    done(g, n === 1 ? { warm: 0.15, vig: 0.26 } : {});
  };
  LAB.binggye = [
    [[0.34, 0.11, '금성산의 분화', 'l'], [0.5, 0.6, '두껍게 쌓인 화산재 (응회암)'], [0.5, 0.79, '검은 현무암']],
    [[0.525, 0.43, '단층 (어긋난 틈)', 'l'], [0.24, 0.5, '응회암'], [0.24, 0.62, '현무암'], [0.78, 0.9, '여러 방향의 틈']],
    [[0.545, 0.2, '깎여 나간 골짜기', 'd'], [0.36, 0.52, '가파른 절벽', 'r'], [0.62, 0.815, '쌍계천', 'l']],
    [[0.43, 0.27, '깨져 떨어지는 바위', 'l'], [0.375, 0.79, '너덜 (돌무더기)', 'u'], [0.63, 0.84, '쌍계천', 'l']],
    [[0.09, 0.07, '여름'], [0.59, 0.07, '겨울'], [0.29, 0.25, '더운 공기', 'd'], [0.415, 0.65, '찬 바람', 'd'], [0.79, 0.2, '따뜻한 바람', 'd'], [0.91, 0.63, '찬 공기', 'd']]
  ];

  /* ================= ⑫ 안계분지 ================= */
  D.angye = function (g, n) {
    var c = g.c, u = g.u, R = rng(141), i, S = 0.1;
    var ST = [['mud', 0], ['sand', 0.07], ['mud', 0.115], ['gravel', 0.2, { s: 0.9 }], ['mud', 0.26], ['sand', 0.36], ['gray', 0.41], ['mud', 0.48], ['sand', 0.6], ['mud', 0.66]];
    function strata(y, o) { beds(g, ST.map(function (q, k) { return [q[0], wav(til(y + q[1], S), 0.004, k * 1.7), q[2]]; }), 1.6, 60, o); }
    /* 깊이 삭은 곳: 가운데가 가장 깊다 */
    function rot(f, o) { var d = function (x) { var q = (x - 0.54) / 0.3; return val(f, x) + (o || 0.34) * Math.exp(-q * q * q * q) * (0.9 + 0.1 * Math.sin(x * 40)) + 0.02; }; c.save(); K.bandPath(c, ln(g, f, 80), ln(g, d, 80)); c.clip(); var z = c.createLinearGradient(0, 0.25 * g.h, 0, 0.72 * g.h); z.addColorStop(0, 'rgba(196,132,72,.9)'); z.addColorStop(0.7, 'rgba(178,120,74,.66)'); z.addColorStop(1, 'rgba(160,110,76,.3)'); c.fillStyle = z; c.fillRect(0, 0, g.w, g.h); K.specks(c, 0, 0.2 * g.h, g.w, 0.55 * g.h, 1300, ['#e8c08a', '#8a5a30', '#c98f52', '#f3dcb0'], R, u * 0.22, 0.6); for (i = 0; i < 26; i++) { var x = 0.28 + R() * 0.52, y = val(f, x) + 0.05 + R() * 0.26; K.pebble(c, x * g.w, y * g.h, u * (1.1 + R() * 1.8), u * (0.8 + R() * 1.2), 0, pick(R, ['#a98378', '#b79a6e', '#8f8580']), 'rgba(60,34,16,.4)'); } c.restore(); }
    if (n === 1) {
      heaven(g, 'day', { clouds: [[0.2, 0.09, 4.6], [0.76, 0.07, 4]] }); hills(g, 0.29, 0.11, '#8fb0ad', 3, 0.34); hills(g, 0.31, 0.05, '#64866a', 6, 0.34, { trees: 0.5 }); sea(g, 0.325, 0.5, 14);
      var sh = K.spline(px(g, [[0.5, 0.324], [0.62, 0.34], [0.5, 0.365], [0.7, 0.395], [0.56, 0.44], [0.66, 0.5]]), 10); c.save(); K.path(c, [[-6, 0.324 * g.h]].concat(sh, [[-6, 0.52 * g.h]])); c.strokeStyle = '#ead6a2'; c.lineWidth = u * 1.5; c.stroke(); c.clip(); land(g, 0.324, 0.505, '#b3c795', '#86a766', 12, function () { stream(g, [[-0.03, 0.35], [0.14, 0.355], [0.26, 0.375], [0.4, 0.38], [0.7, 0.395]], 0.7, 2.2, { ky: 3 }); }); c.restore();
      grove(g, 0.0, 0.3, 0.345, 6, 9, 31); K.dinoSil(c, 0.3 * g.w, 0.45 * g.h, u * 5, 'sauro', 0.6, '#4b5a48'); K.dinoSil(c, 0.12 * g.w, 0.472 * g.h, u * 3.4, 'ornitho', 0.5, '#5a5040');
      S = 0; strata(0.5, {}); tank(g, 0.5, function (x) { return x < 0.63 ? 0.5 : 0.5 + 0.045 * Math.min(1, (x - 0.63) / 0.14); }, { x0: 0.63 }); bed(g, function (x) { return x < 0.63 ? 0.5 : 0.5 + 0.045 * Math.min(1, (x - 0.63) / 0.14); }, 0.575, 'mud', 60, {}); rim(g, 0.5, 'turf', 4, -0.02, 0.63);
    }
    if (n === 2 || n === 3) {
      var f = sp([[0, 0.27], [0.2, 0.25], [0.44, 0.265], [0.66, 0.25], [0.84, 0.26], [1, 0.275]]);
      heaven(g, n === 2 ? 'day' : 'rain', { clouds: n === 2 ? [[0.2, 0.07, 4.6], [0.76, 0.06, 4]] : [] }); hills(g, 0.2, 0.1, n === 2 ? '#8fb0ad' : '#7f959a', 3, 0.25); hills(g, 0.215, 0.04, '#64866a', 6, 0.25, { trees: 0.5 }); land(g, 0.225, f, '#b3c795', '#8dab6b', 12, function () { stream(g, [[0.98, 0.228], [0.72, 0.232], [0.56, 0.242], [0.62, 0.25], [0.5, 0.268]], 0.4, 1.3, { ky: 3 }); }); grove(g, 0.02, 0.98, 0.24, 5.6, 13, 33);
      if (n === 3) { storm(g, 0.3, 0.03, 5.4, 5); storm(g, 0.76, 0.03, 5.2, 9); rain(g, 0.02, 0.98, 0.05, 0.25, 200, 6, 0.6); }
      under(g, f, function () {
        strata(0.3, { hard: 1, crk: 5 }); bed(g, 0.1, til(0.302, S), 'cover', 49, { hard: 1, crk: 4 });
        /* 서북쪽 땅속의 낙동단층: 왼쪽은 오래된 암석 */
        c.save(); K.path(c, px(g, [[-0.05, 0.1], [0.075, 0.1], [0.09, 0.4], [0.15, 1.05], [-0.05, 1.05]])); c.clip(); bed(g, 0.1, 1.1, 'old', 44, { hard: 1 }); c.restore(); crack(g, [[0.079, 0.26], [0.09, 0.42], [0.118, 0.72], [0.15, 1.04]], 1.2, 0.5);
        if (n === 3) rot(f);
        for (i = 0; i < 34; i++) { var q = (R() + R() + R()) / 3, x = 0.54 + (q - 0.5) * 1.15, y0 = val(f, x) + 0.05 + R() * 0.2, y1 = y0 + 0.1 + R() * 0.2; if (x > 0.14) crack(g, [[x, y0], [x + (R() - 0.5) * 0.012, y0 + (y1 - y0) * 0.35], [x + (R() - 0.5) * 0.02, y0 + (y1 - y0) * 0.7], [x + (R() - 0.5) * 0.03, y1]], 0.27, 0.22); }
      });
      rim(g, f, 'turf', 4);
      if (n === 2) [0.24, 0.52, 0.8].forEach(function (x) { arr(g, x, 0.975, x, 0.81, 'up', 1.6); }); else [0.4, 0.54, 0.68].forEach(function (x) { arr(g, x, 0.29, x, 0.44, 'water', 1.3); });
    }
    if (n >= 4) {
      var bs = sp([[0, 0.25], [0.07, 0.2], [0.14, 0.23], [0.22, 0.37], [0.31, 0.56], [0.42, 0.67], [0.56, 0.69], [0.7, 0.62], [0.79, 0.43], [0.86, 0.27], [0.92, 0.215], [1, 0.25]]), top5 = function (x) { return Math.min(val(bs, x), 0.51 + 0.006 * Math.sin(x * 12)); }, F = n === 4 ? bs : top5;
      heaven(g, n === 4 ? 'rain' : 'now', { clouds: n === 5 ? [[0.34, 0.1, 5], [0.68, 0.17, 3.8]] : [] }); if (n === 4) { storm(g, 0.2, 0.02, 5, 5); storm(g, 0.76, 0.02, 5.4, 9); }
      hills(g, 0.36, 0.17, n === 5 ? '#7fa39a' : '#7f959a', 3, 0.47); hills(g, 0.385, 0.08, '#5f8a62', 14, 0.47, { trees: 0.55 });
      if (n === 4) { rain(g, 0.02, 0.98, 0.08, 0.5, 170, 6, 0.42); land(g, 0.41, bs, '#a9a06a', '#a2834e', 12, function () { stream(g, [[0.5, 0.415], [0.62, 0.445], [0.48, 0.49], [0.61, 0.56], [0.53, 0.7]], 0.6, 5, { ky: 2.2, near: '#a98f68', far: '#cdbb98', bank: '#8a6a3e', hi: 'rgba(255,250,232,.5)' }); }); ghost(g, til(0.13, 0.01), bs); }
      else land(g, 0.4, top5, '#c9d489', '#9dbb58', 12, function (cc, y0, y1) {
        var yy = [0, 0.1, 0.24, 0.44, 0.7, 1.02], j, k, col = ['#a8c65a', '#c9cf5e', '#8fb84c', '#dcc85a', '#7fae4a', '#b8d06a']; for (j = 0; j < 5; j++) for (k = -9; k < 9; k++) { var a = yy[j], b = yy[j + 1], X = function (q, t) { return (0.5 + q * (0.035 + 0.085 * t)) * g.w; }; K.poly(cc, [[X(k, a), y0 + (y1 - y0) * a], [X(k + 1, a), y0 + (y1 - y0) * a], [X(k + 1, b), y0 + (y1 - y0) * b], [X(k, b), y0 + (y1 - y0) * b]], pick(R, col), 'rgba(236,232,190,.75)', u * (0.16 + 0.26 * b)); }
        stream(g, [[0.64, 0.402], [0.73, 0.414], [0.59, 0.434], [0.7, 0.465], [0.61, 0.515]], 0.6, 4.2, { ky: 2.8, bank: '#d8c79c' });
      });
      under(g, F, function () {
        strata(0.3, { hard: 1, crk: 6 }); bed(g, 0.05, til(0.302, S), 'cover', 49, { hard: 1, crk: 4 }); c.save(); K.path(c, px(g, [[-0.05, 0.1], [0.075, 0.1], [0.09, 0.4], [0.15, 1.05], [-0.05, 1.05]])); c.clip(); bed(g, 0.1, 1.1, 'old', 44, { hard: 1 }); c.restore(); crack(g, [[0.079, 0.2], [0.09, 0.42], [0.118, 0.72], [0.15, 1.04]], 1.1, 0.5);
        if (n === 4) rot(bs, 0.07); else { bed(g, 0.612, 1.05, 'gravel', 83, { x0: 0.2, x1: 0.85, s: 1 }); bed(g, 0.557, 0.614, 'sand', 84, { x0: 0.2, x1: 0.85, lam: 2 }); bed(g, 0.45, 0.559, 'soil', 85, { x0: 0.2, x1: 0.85, col: '#9a7a52' }); }
      });
      if (n === 5) { under(g, bs, function () { strata(0.3, { hard: 1, crk: 6 }); bed(g, 0.05, til(0.302, S), 'cover', 49, { hard: 1, crk: 4 }); c.save(); K.path(c, px(g, [[-0.05, 0.1], [0.075, 0.1], [0.09, 0.4], [0.15, 1.05], [-0.05, 1.05]])); c.clip(); bed(g, 0.1, 1.1, 'old', 44, { hard: 1 }); c.restore(); crack(g, [[0.079, 0.2], [0.09, 0.42], [0.118, 0.72], [0.15, 1.04]], 1.1, 0.5); }); K.bedLine(c, ln(g, function (x) { return Math.max(val(bs, x), 0.512); }, 60, 0.28, 0.765), u * 0.4, 'rgba(40,26,18,.8)', 'rgba(255,240,216,.3)'); }
      rim(g, F, 'turf', 4); woods(g, bs, 0.0, 0.27, 12, 2.7, 44, { dy: 0.01 }); woods(g, bs, 0.78, 1.0, 10, 2.7, 46, { dy: 0.01 });
      if (n === 4) { curl(g, [[0.24, 0.35], [0.31, 0.46], [0.39, 0.555]], 'water', 1.4); curl(g, [[0.82, 0.32], [0.755, 0.45], [0.685, 0.54]], 'water', 1.4); }
      else K.village(c, 0.34 * g.w, 0.46 * g.w, 0.418 * g.h, 0.436 * g.h, 6, u * 2.1, R, 'mix');
    }
    done(g);
  };
  LAB.angye = [
    [[0.13, 0.34, '강', 'd'], [0.8, 0.42, '호수'], [0.42, 0.68, '자갈, 모래, 진흙'], [0.42, 0.88, '굳으면 퇴적암']],
    [[0.17, 0.74, '낙동단층', 'l'], [0.54, 0.47, '틈이 촘촘한 곳'], [0.55, 0.93, '솟아오름', 'l']],
    [[0.54, 0.2, '스며드는 빗물', 'd'], [0.54, 0.56, '깊이 삭은 암석'], [0.85, 0.72, '단단한 암석']],
    [[0.5, 0.2, '깎여 나간 땅'], [0.54, 0.76, '빨리 낮아진 가운데', 'u'], [0.15, 0.42, '단단한 둘레', 'u']],
    [[0.41, 0.35, '안계평야', 'd'], [0.68, 0.36, '위천', 'd'], [0.54, 0.685, '고운 흙·모래·자갈 (충적층)', 'u'], [0.6, 0.9, '퇴적암']]
  ];

  /* ---------- 등록 ---------- */
  var PIC = GEO.steps = { count: function (id) { return (LAB[id] || []).length; }, labels: LAB, draw: D };
  Object.keys(D).forEach(function (id) { for (var n = 1; n <= LAB[id].length; n++) (function (n) { GEO.scene.add('st-' + id + '-' + n, function (c, w, h, R, u) { D[id]({ c: c, w: w, h: h, u: u }, n); }, 7); })(n); });
  PIC.has = function (id) { return !!D[id]; };

  /* ---------- 명소 화면의 ‘만들어진 순서’ 묶음 ----------
     한 장씩 넘겨 보기(숫자, 화살표, 그림을 옆으로 밀기)와 모두 펼쳐 보기.
     views-a.js가 section(s)를 화면에 넣고 init(el)을 부른다. 그림은 이 묶음이 화면 가까이 왔을 때 그린다. */
  var NOW = {}, ALL = false, seen = null, V = GEO.V;
  function sqEl() { return document.getElementById('sq'); }
  function arrowBtn(d, off, ic) { return '<button class="sq-ar' + (d > 0 ? ' next' : '') + '" data-act="sq-step" data-d="' + d + '" aria-label="' + (d > 0 ? '다음 그림' : '이전 그림') + '" aria-disabled="' + off + '">' + ic + '</button>'; }
  PIC.section = function (s) {
    var A = GEO.app, N = PIC.count(s.id), T = s.steps || []; if (!A || !V || !N || T.length !== N) return '';
    var esc = A.esc, k = NOW[s.id] = Math.min(NOW[s.id] || 1, N);
    var items = T.map(function (q, i) {
      var n = i + 1, L = LAB[s.id][i];
      return '<div class="sq-it' + (n === k ? ' on' : '') + '" data-n="' + n + '"><figure class="sq-fr">' +
        '<canvas data-sq="st-' + s.id + '-' + n + '" role="img" aria-label="' + esc(n + '번 그림: ' + q.t + '. 이름표: ' + L.map(function (l) { return l[2]; }).join(', ')) + '"></canvas>' +
        L.map(function (l) { return '<span class="sq-lb' + (l[3] ? ' ' + l[3] : '') + '" style="left:' + (l[0] * 100).toFixed(1) + '%;top:' + (l[1] * 100).toFixed(1) + '%" aria-hidden="true">' + esc(l[2]) + '</span>'; }).join('') + '</figure>' +
        '<div class="sq-tx"><p class="sq-w"><span class="sq-no">' + n + '</span>' + esc(q.w) + '</p><h3>' + esc(q.t) + '</h3><p>' + esc(q.x) + '</p></div></div>';
    }).join('');
    var nav = '<div class="sq-nav">' + arrowBtn(-1, k === 1, A.ic('back')) + '<div class="sq-dots" role="group" aria-label="그림 번호">' + T.map(function (q, i) {
      return '<button data-act="sq-go" data-n="' + (i + 1) + '" class="' + (i + 1 < k ? 'past' : '') + '" aria-pressed="' + (i + 1 === k) + '" aria-label="' + esc((i + 1) + '번: ' + q.t) + '"><i>' + (i + 1) + '</i></button>';
    }).join('') + '</div>' + arrowBtn(1, k === N, A.ic('back')) + '</div>';
    return V.ui.sec('만들어진 순서',
      '<p class="small muted">이곳의 땅이 어떤 차례로 만들어졌는지 그림으로 넘겨 보세요. 같은 자리를 칼로 자른 듯 옆에서 본 모습이에요. 알아보기 쉽게 그려서 실제 크기나 두께의 비율과는 다릅니다.</p>' +
      '<div class="card sq' + (ALL ? ' all' : '') + '" id="sq" data-id="' + s.id + '">' + items + nav + '<p class="sr-only" id="sq-live" aria-live="polite"></p></div>',
      '<button class="link-btn" data-act="sq-all" aria-pressed="' + ALL + '">' + (ALL ? '한 장씩 보기' : '모두 펼쳐 보기') + '</button>');
  };
  /* 지금 보고 있는 그림부터 차례로 그린다(이미 그려 둔 크기는 보관함에서 바로 붙는다) */
  function pics(b, now) {
    if (!b) return; var n = NOW[b.dataset.id], L = [].slice.call(b.querySelectorAll('canvas[data-sq]'));
    L.sort(function (p, q) { var a = Math.abs(p.closest('.sq-it').dataset.n - n), c = Math.abs(q.closest('.sq-it').dataset.n - n); return a - c; });
    L.forEach(function (c) { try { GEO.scene.paint(c, c.dataset.sq, now ? null : { lazy: true }); } catch (e) { } }); b.dataset.done = '1';
  }
  function show(n) {
    var b = sqEl(); if (!b) return; var id = b.dataset.id, N = PIC.count(id), t; n = Math.max(1, Math.min(N, n)); if (n === NOW[id]) return; NOW[id] = n;
    [].forEach.call(b.querySelectorAll('.sq-it'), function (e) { e.classList.toggle('on', +e.dataset.n === n); });
    [].forEach.call(b.querySelectorAll('.sq-dots button'), function (e, i) { e.setAttribute('aria-pressed', i + 1 === n); e.classList.toggle('past', i + 1 < n); });
    var ar = b.querySelectorAll('.sq-ar'); ar[0].setAttribute('aria-disabled', n === 1); ar[1].setAttribute('aria-disabled', n === N);
    t = b.querySelector('.sq-it.on h3'); document.getElementById('sq-live').textContent = N + '장 가운데 ' + n + '번째, ' + (t ? t.textContent : '');
  }
  PIC.init = function () {
    if (seen) { seen.disconnect(); seen = null; }
    var b = sqEl(), x0 = null, y0 = 0; if (!b) return;
    b.addEventListener('touchstart', function (e) { var t = e.touches[0]; x0 = !ALL && e.touches.length === 1 && e.target.closest('.sq-fr') ? t.clientX : null; y0 = t.clientY; }, { passive: true });
    b.addEventListener('touchend', function (e) { if (x0 == null) return; var t = e.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0; x0 = null; if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy) * 1.4) show(NOW[b.dataset.id] + (dx < 0 ? 1 : -1)); }, { passive: true });
    b.addEventListener('touchcancel', function () { x0 = null; }, { passive: true });
    b.addEventListener('keydown', function (e) { if (!e.target.closest('.sq-nav')) return; var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d) { e.preventDefault(); show(NOW[b.dataset.id] + d); } });
    if (!window.IntersectionObserver) { pics(b); return; }
    seen = new IntersectionObserver(function (es) { if (es.some(function (x) { return x.isIntersecting; })) { seen.disconnect(); seen = null; pics(b); } }, { rootMargin: '500px 0px' });
    seen.observe(b);
  };
  if (V) {
    V.acts['sq-go'] = function (t) { show(+t.dataset.n); };
    V.acts['sq-step'] = function (t) { var b = sqEl(); if (b) show(NOW[b.dataset.id] + +t.dataset.d); };
    V.acts['sq-all'] = function (t) {
      var b = sqEl(); if (!b) return; ALL = !ALL; b.classList.toggle('all', ALL); t.textContent = ALL ? '한 장씩 보기' : '모두 펼쳐 보기'; t.setAttribute('aria-pressed', ALL); pics(b);
      if (!ALL) { var y = b.closest('.sec').getBoundingClientRect().top; if (y < 60) window.scrollBy(0, y - 70); }
    };
    var tm; window.addEventListener('resize', function () { clearTimeout(tm); tm = setTimeout(function () { var b = sqEl(); if (b && b.dataset.done) pics(b); }, 260); });
    window.addEventListener('beforeprint', function () { pics(sqEl(), true); });
  }
})();
