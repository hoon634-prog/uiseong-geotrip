/* 의성 지오트립 — 장면 그리기(노두 일러스트)와 ‘시간 여행’ 애니메이션
   사진 대신 쓰는 그림입니다. img/sites/<id>.jpg 파일을 넣으면 명소 화면에서는 사진이 대신 보입니다.
   v6(2026-12): 왼쪽 위에서 비치는 햇빛의 밝은 면과 그늘, 암석의 질감, 먼 곳일수록 흐려지는 공기 원근을 넣어 다시 그렸습니다.
   · AR 연습 장면의 관찰 포인트(data-sites의 look[].p, 화면에 대한 비율 좌표)가 가리키는 자리에 그 특징이 오도록 배치했습니다.
     장면을 고칠 때는 그 좌표도 함께 확인하세요.
   · 한 번 그린 그림은 크기별로 보관했다가 다시 쓰고, 목록 화면의 그림은 화면이 먼저 뜨도록 한 장씩 나눠 그립니다(lazy). */
(function () {
  'use strict';
  var GEO = window.GEO = window.GEO || {};
  function rng(seed) { var a = seed >>> 0; return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  var TAU = Math.PI * 2, D = 1; /* D: 지금 그리는 캔버스의 화소 배율(레티나 화면은 2) */

  /* ---------- 색 ---------- */
  var CC = {};
  function rgb(h) { var v = CC[h]; if (v) return v; var n = parseInt(h.slice(1), 16); return (CC[h] = [n >> 16 & 255, n >> 8 & 255, n & 255]); }
  function hx(r, g, b) { return '#' + (16777216 + (r << 16) + (g << 8) + b).toString(16).slice(1); }
  function mix(a, b, t) { t = t < 0 ? 0 : t > 1 ? 1 : t; var x = rgb(a), y = rgb(b); return hx(Math.round(x[0] + (y[0] - x[0]) * t), Math.round(x[1] + (y[1] - x[1]) * t), Math.round(x[2] + (y[2] - x[2]) * t)); }
  function tone(h, t) { return t >= 0 ? mix(h, '#ffffff', t) : mix(h, '#000000', -t); }
  function rgba(h, a) { var x = rgb(h); return 'rgba(' + x[0] + ',' + x[1] + ',' + x[2] + ',' + a + ')'; }
  function pick(R, a) { return a[Math.floor(R() * a.length)]; }

  /* ---------- 질감: 처음 한 번 만들어 두고 무늬처럼 깔아 쓴다 ---------- */
  function noiseTex(size, period, oct, seed, ridged) {
    var R = rng(seed), cv = document.createElement('canvas'); cv.width = cv.height = size;
    var x2 = cv.getContext('2d'), img = x2.createImageData(size, size), d = img.data, acc = new Float32Array(size * size), amp = 1, o, i, x, y;
    for (o = 0; o < oct; o++) {
      /* 층마다 격자를 조금씩 밀어 두어, 격자선이 겹쳐 생기는 세로·가로 줄무늬를 없앤다 */
      var p = period << o, lat = new Float32Array(p * p), cell = size / p, sx0 = Math.floor(R() * size), sy0 = Math.floor(R() * size);
      for (i = 0; i < p * p; i++) lat[i] = R();
      for (y = 0; y < size; y++) {
        var fy = ((y + sy0) % size) / cell, y0 = Math.floor(fy), ty = fy - y0, r0 = (y0 % p) * p, r1 = ((y0 + 1) % p) * p; ty = ty * ty * (3 - 2 * ty);
        for (x = 0; x < size; x++) {
          var fx = ((x + sx0) % size) / cell, x0 = Math.floor(fx), tx = fx - x0, c0 = x0 % p, c1 = (x0 + 1) % p; tx = tx * tx * (3 - 2 * tx);
          var a = lat[r0 + c0] + (lat[r0 + c1] - lat[r0 + c0]) * tx, b = lat[r1 + c0] + (lat[r1 + c1] - lat[r1 + c0]) * tx, v = a + (b - a) * ty;
          if (ridged) v = 1 - Math.abs(v * 2 - 1);
          acc[y * size + x] += v * amp;
        }
      }
      amp *= 0.5;
    }
    var mn = Infinity, mx = -Infinity; for (i = 0; i < acc.length; i++) { if (acc[i] < mn) mn = acc[i]; if (acc[i] > mx) mx = acc[i]; }
    for (i = 0; i < acc.length; i++) { var g = Math.round((acc[i] - mn) / ((mx - mn) || 1) * 255); d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = g; d[i * 4 + 3] = 255; }
    x2.putImageData(img, 0, 0); return cv;
  }
  function grainTex(size, seed) { var R = rng(seed), cv = document.createElement('canvas'); cv.width = cv.height = size; var x2 = cv.getContext('2d'), img = x2.createImageData(size, size), d = img.data; for (var i = 0; i < size * size; i++) { var g = 128 + Math.round((R() - 0.5) * 130); d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = g; d[i * 4 + 3] = 255; } x2.putImageData(img, 0, 0); return cv; }
  var TX = null;
  function TEX() { return TX || (TX = { fbm: noiseTex(256, 4, 5, 7, false), ridge: noiseTex(256, 3, 4, 19, true), fine: noiseTex(128, 8, 3, 5, false), grain: grainTex(128, 3) }); }
  /* 무늬 깔기: k 질감 이름, a 진하기, mode 섞는 방식, sx·sy 늘이기, ox·oy 밀기 */
  function tex(c, k, x, y, w, h, a, mode, sx, sy, ox, oy) {
    var p = c.createPattern(TEX()[k], 'repeat'); if (!p) return;
    if (p.setTransform && typeof DOMMatrix === 'function') { try { p.setTransform(new DOMMatrix([sx || 1, 0, 0, sy || sx || 1, ox || 0, oy || 0])); } catch (e) { } }
    c.save(); c.globalAlpha = a; c.globalCompositeOperation = mode || 'overlay'; c.fillStyle = p; c.fillRect(x, y, w, h); c.restore();
  }
  /* 암석 질감: 굵은 얼룩 + 고운 알갱이 + (선택) 층과 나란한 결 */
  function rockTex(c, x, y, w, h, R, a, f, str) {
    tex(c, 'fbm', x, y, w, h, a == null ? 0.5 : a, 'overlay', 1.3, 0.85, R() * 256, R() * 256);
    tex(c, 'fine', x, y, w, h, f == null ? 0.3 : f, 'overlay', 0.5, 0.5, R() * 128, R() * 128);
    if (str) tex(c, 'fbm', x, y, w, h, str, 'soft-light', 5, 0.14, R() * 256, R() * 256);
  }

  /* ---------- 기본 붓 ---------- */
  function path(c, pts, open) { c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (var i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]); if (!open) c.closePath(); }
  function poly(c, pts, fill, stroke, lw) { path(c, pts); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw || 1; c.stroke(); } }
  function ell(c, x, y, rx, ry, rot, fill, stroke) { c.beginPath(); c.ellipse(x, y, Math.max(rx, 0.1), Math.max(ry, 0.1), rot || 0, 0, TAU); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.stroke(); } }
  /* 경로에 타원을 더한다(앞 점과 선으로 이어지지 않게 시작점으로 옮긴 뒤) */
  function eAdd(c, x, y, rx, ry, rot) { rx = Math.max(rx, 0.1); ry = Math.max(ry, 0.1); c.moveTo(x + rx * Math.cos(rot || 0), y + rx * Math.sin(rot || 0)); c.ellipse(x, y, rx, ry, rot || 0, 0, TAU); }
  function rrect(c, x, y, w, h, r) { r = Math.max(0, Math.min(r, w / 2, h / 2)); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  /* 흔들리는 가로 경계선 */
  function edge(x0, x1, y, amp, R, n, f) { var pts = [], p1 = R() * 10, p2 = R() * 10; n = n || 24; f = f || 7; for (var i = 0; i <= n; i++) { var t = i / n; pts.push([x0 + (x1 - x0) * t, y + amp * (Math.sin(t * f + p1) * 0.6 + Math.sin(t * f * 2.7 + p2) * 0.3 + (R() - 0.5) * 0.45)]); } return pts; }
  function bandPath(c, top, bot) { c.beginPath(); c.moveTo(top[0][0], top[0][1]); for (var i = 1; i < top.length; i++) c.lineTo(top[i][0], top[i][1]); for (i = bot.length - 1; i >= 0; i--) c.lineTo(bot[i][0], bot[i][1]); c.closePath(); }
  function shift(pts, dy) { return pts.map(function (p) { return [p[0], p[1] + dy]; }); }
  /* 위아래 경계 사이를 나누는 가는 층(엽층) */
  function lamin(c, top, bot, n, a, b, lw) { c.save(); c.lineWidth = lw; for (var k = 1; k < n; k++) { var t = k / n; c.strokeStyle = k % 2 ? a : b; c.beginPath(); for (var i = 0; i < top.length; i++) { var bb = bot[Math.min(i, bot.length - 1)], y = top[i][1] + (bb[1] - top[i][1]) * t; if (i) c.lineTo(top[i][0], y); else c.moveTo(top[i][0], y); } c.stroke(); } c.restore(); }
  /* 층의 경계: 움푹한 틈(어두운 선) 아래에 볕 받는 턱(밝은 선) */
  function bedLine(c, pts, lw, dark, light) { c.save(); c.lineJoin = c.lineCap = 'round'; c.strokeStyle = dark; c.lineWidth = lw; path(c, pts, true); c.stroke(); if (light) { c.strokeStyle = light; c.lineWidth = lw * 0.7; path(c, shift(pts, lw * 1.1), true); c.stroke(); } c.restore(); }
  function spline(pts, n) { var out = []; for (var i = 0; i < pts.length - 1; i++) { var p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)]; for (var k = 0; k < n; k++) { var t = k / n, t2 = t * t, t3 = t2 * t; out.push([0.5 * (2 * p1[0] + (p2[0] - p0[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (3 * p1[0] - p0[0] - 3 * p2[0] + p3[0]) * t3), 0.5 * (2 * p1[1] + (p2[1] - p0[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (3 * p1[1] - p0[1] - 3 * p2[1] + p3[1]) * t3)]); } } out.push(pts[pts.length - 1]); return out; }
  /* 가운데 선을 따라 폭이 바뀌는 띠(강, 길) */
  function ribbon(pts, wf) { var A = [], B = []; for (var i = 0; i < pts.length; i++) { var a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, hw = wf(pts[i]); A.push([pts[i][0] + nx * hw, pts[i][1] + ny * hw]); B.push([pts[i][0] - nx * hw, pts[i][1] - ny * hw]); } return A.concat(B.reverse()); }

  /* ---------- 하늘·빛·안개 ---------- */
  function sky(c, w, h, stops, y1) { var g = c.createLinearGradient(0, 0, 0, h * (y1 || 0.6)); stops.forEach(function (s, i) { g.addColorStop(i / (stops.length - 1), s); }); c.fillStyle = g; c.fillRect(0, 0, w, h); }
  function glow(c, x, y, r, col, a, mode) { var g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, rgba(col, a)); g.addColorStop(0.3, rgba(col, a * 0.4)); g.addColorStop(1, rgba(col, 0)); c.save(); c.globalCompositeOperation = mode || 'screen'; c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.restore(); }
  function haze(c, w, y0, y1, col, a0, a1) { var g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, rgba(col, a0)); g.addColorStop(1, rgba(col, a1 || 0)); c.fillStyle = g; c.fillRect(0, Math.min(y0, y1), w, Math.abs(y1 - y0)); }
  /* 뭉게구름: 위는 햇빛에 하얗고 아래는 푸르스름한 그늘, 바닥은 평평하게 */
  function cloud(c, x, y, s, R, a) {
    var n = 6 + Math.floor(R() * 4), parts = [], i;
    for (i = 0; i < n; i++) { var t = i / (n - 1), bump = Math.sin(t * Math.PI); parts.push([x + (t - 0.5) * s * 2.4 + (R() - 0.5) * s * 0.25, y - bump * s * (0.3 + R() * 0.35), s * (0.26 + bump * 0.36 + R() * 0.12)]); }
    var g = c.createLinearGradient(0, y - s * 1.1, 0, y + s * 0.2); g.addColorStop(0, '#ffffff'); g.addColorStop(0.62, '#f2f6f9'); g.addColorStop(1, '#c3d2df');
    c.save(); c.beginPath(); c.rect(x - s * 2.2, y - s * 2, s * 4.4, s * 2.18); c.clip();
    c.globalAlpha = a * 0.3; c.fillStyle = '#ffffff'; c.beginPath(); parts.forEach(function (p) { c.moveTo(p[0] + p[2] * 1.22, p[1]); c.arc(p[0], p[1], p[2] * 1.22, 0, TAU); }); c.fill();
    c.globalAlpha = a; c.fillStyle = g; c.beginPath(); parts.forEach(function (p) { c.moveTo(p[0] + p[2], p[1]); c.arc(p[0], p[1], p[2], 0, TAU); }); c.fill();
    c.restore();
  }
  function birds(c, x, y, n, s, R) { c.save(); c.strokeStyle = 'rgba(38,48,52,.7)'; c.lineWidth = Math.max(0.8, s * 0.14); c.lineCap = 'round'; for (var i = 0; i < n; i++) { var bx = x + (R() - 0.3) * s * 9, by = y + (R() - 0.5) * s * 3, bs = s * (0.6 + R() * 0.5); c.beginPath(); c.moveTo(bx - bs, by - bs * 0.2); c.quadraticCurveTo(bx - bs * 0.45, by - bs * 0.6, bx, by); c.quadraticCurveTo(bx + bs * 0.45, by - bs * 0.6, bx + bs, by - bs * 0.2); c.stroke(); } c.restore(); }

  /* ---------- 산과 숲 ---------- */
  function ridgePts(w, y, amp, R, f, rough, dip) {
    var pts = [], n = 56, p1 = R() * 9, p2 = R() * 9, p3 = R() * 9; f = f || 1; rough = rough == null ? 1 : rough;
    for (var i = 0; i <= n; i++) { var t = i / n, v = 0.55 + 0.3 * Math.sin(t * 5.2 * f + p1) + 0.16 * rough * Math.sin(t * 11.7 * f + p2) + 0.07 * rough * Math.sin(t * 26 * f + p3);
      if (dip) v *= 1 - dip[2] * Math.exp(-Math.pow((t - dip[0]) / dip[1], 2));
      pts.push([t * w, y - amp * v]); }
    return pts;
  }
  /* 산: 해를 향한 비탈은 밝게, 반대쪽은 어둡게. trees를 주면 작은 나무 점으로 숲의 결을 낸다 */
  function mountain(c, w, pts, base, col, R, o) {
    o = o || {}; var top = Infinity, i; for (i = 0; i < pts.length; i++) top = Math.min(top, pts[i][1]);
    var hh = base - top; c.save(); c.beginPath(); c.moveTo(pts[0][0], base); for (i = 0; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]); c.lineTo(pts[pts.length - 1][0], base); c.closePath();
    var g = c.createLinearGradient(0, top, 0, base); g.addColorStop(0, tone(col, o.lt == null ? 0.06 : o.lt)); g.addColorStop(1, o.mist ? mix(col, o.mist, o.ma == null ? 0.5 : o.ma) : tone(col, -0.08)); c.fillStyle = g; c.fill(); c.clip();
    if (o.shade !== false) for (i = 1; i < pts.length; i++) { var a = pts[i - 1], b = pts[i], s = (a[1] - b[1]) / ((b[0] - a[0]) || 1), al = Math.min(0.3, Math.abs(s) * 0.55) * (o.shade || 1); if (al < 0.02) continue; var my = Math.min(a[1], b[1]), sg = c.createLinearGradient(0, my, 0, my + hh * 0.8); sg.addColorStop(0, s > 0 ? 'rgba(255,248,228,' + al + ')' : 'rgba(8,22,18,' + al + ')'); sg.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = sg; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0] + 0.5, b[1]); c.lineTo(b[0] + 0.5, b[1] + hh); c.lineTo(a[0], a[1] + hh); c.closePath(); c.fill(); }
    if (o.tex) tex(c, 'fbm', 0, top, w, hh, o.tex, 'soft-light', 1.5, 0.7, R() * 256, 0);
    if (o.trees) {
      var n = Math.min(5000, Math.round(w * hh / (o.trees * o.trees) * 0.9)), dk = rgba(tone(col, -0.3), o.ta || 0.3), lt = rgba(tone(col, 0.18), (o.ta || 0.3) * 0.8);
      for (i = 0; i < n; i++) { var tx = R() * w, ty = top + R() * hh, r = o.trees * (0.45 + R() * 0.55); c.fillStyle = R() < 0.55 ? dk : lt; c.beginPath(); c.arc(tx, ty, r, 0, TAU); c.fill(); }
      tex(c, 'fine', 0, top, w, hh, 0.35, 'soft-light', o.trees * 0.08, o.trees * 0.08, R() * 128, 0);
    }
    if (o.mist) haze(c, w, base - hh * 0.5, base, o.mist, 0, o.mb == null ? 0.45 : o.mb);
    c.restore();
  }
  /* 나무 한 그루의 수관: 그늘진 덩어리 → 중간 → 볕 받는 왼쪽 위 */
  function blob(c, x, y, r, R, col) { c.fillStyle = col; c.beginPath(); for (var i = 0; i < 8; i++) { var a = i / 8 * TAU + R() * 0.5, d = r * (0.42 + R() * 0.2), rr = r * (0.33 + R() * 0.16), px = x + Math.cos(a) * d, py = y + Math.sin(a) * d * 0.84; c.moveTo(px + rr, py); c.arc(px, py, rr, 0, TAU); } c.moveTo(x + r * 0.66, y); c.arc(x, y, r * 0.66, 0, TAU); c.fill(); }
  function crown(c, x, y, r, pal, R) {
    blob(c, x + r * 0.06, y + r * 0.08, r, R, pal[0]); blob(c, x - r * 0.1, y - r * 0.1, r * 0.78, R, pal[1]); blob(c, x - r * 0.28, y - r * 0.3, r * 0.42, R, pal[2]);
    if (r > 5) { c.fillStyle = pal[2]; c.beginPath(); for (var i = 0; i < 6; i++) { var a = -2.5 + R() * 1.8, d = r * (0.45 + R() * 0.35), q = r * (0.05 + R() * 0.06), px = x - r * 0.1 + Math.cos(a) * d, py = y - r * 0.1 + Math.sin(a) * d; c.moveTo(px + q, py); c.arc(px, py, q, 0, TAU); } c.fill(); }
  }
  /* 숲 띠: 뒤(위)부터 앞(아래)으로. fog=[색, 진하기]면 먼 나무일수록 흐리게 */
  function forest(c, x0, x1, y0, y1, s, pal, R, dens, fog) {
    var n = Math.min(900, Math.max(3, Math.round((x1 - x0) * (y1 - y0 + s) / (s * s) * (dens || 1)))), t = [], i;
    for (i = 0; i < n; i++) t.push([x0 + R() * (x1 - x0), y0 + R() * (y1 - y0), s * (0.65 + R() * 0.6), R() < 0.12]);
    t.sort(function (a, b) { return a[1] - b[1]; });
    var pals = [pal]; if (fog) for (i = 1; i <= 3; i++) pals.push(pal.map(function (x) { return mix(x, fog[0], fog[1] * i / 3); }));
    t.forEach(function (q) { var k = fog ? Math.min(3, Math.floor((1 - (q[1] - y0) / ((y1 - y0) || 1)) * 4)) : 0, p = pals[k]; if (q[3] && LEAF.alt) p = k ? pals[k] : LEAF.alt; crown(c, q[0], q[1], q[2], p, R); });
  }
  function grass(c, x0, x1, y, hh, n, cols, R, lw) { c.save(); c.lineCap = 'round'; for (var i = 0; i < n; i++) { var x = x0 + R() * (x1 - x0), yy = y + R() * hh * 0.35, l = hh * (0.4 + R() * 0.8), lean = (R() - 0.5) * l * 0.7; c.strokeStyle = cols[i % cols.length]; c.lineWidth = lw * (0.6 + R() * 0.8); c.beginPath(); c.moveTo(x, yy); c.quadraticCurveTo(x + lean * 0.2, yy - l * 0.6, x + lean, yy - l); c.stroke(); } c.restore(); }
  var LEAF = {
    sum: ['#2b5734', '#467c43', '#83ae5c'], deep: ['#1e3f29', '#30603a', '#5b8b4b'],
    aut: ['#6d4a20', '#ab752e', '#dca44c'], dry: ['#4b5a2d', '#778642', '#b1b661'], alt: null
  };

  /* ---------- 암석 ---------- */
  /* 빗물 자국: 위에서 아래로 흐려지는 부드러운 얼룩 줄 */
  function streaks(c, x, y, w, h, n, col, a, R, lw) {
    c.save(); c.lineCap = 'round';
    for (var i = 0; i < n; i++) {
      var sx = x + R() * w, len = h * (0.12 + R() * 0.6), sy = y + R() * h * 0.35, ww = lw * (0.35 + R() * 0.9), g = c.createLinearGradient(0, sy, 0, sy + len), k1 = (R() - 0.5) * ww * 2, k2 = (R() - 0.5) * ww * 2, k3 = (R() - 0.5) * ww * 1.5;
      g.addColorStop(0, rgba(col, 0)); g.addColorStop(0.18, rgba(col, a * 0.6)); g.addColorStop(1, rgba(col, 0)); c.strokeStyle = g;
      /* 넓고 옅은 번짐 위에 가는 줄을 한 번 더: 선이 아니라 얼룩처럼 보이게 */
      for (var ps = 0; ps < 2; ps++) { c.globalAlpha = ps ? 0.5 : 0.4; c.lineWidth = ps ? ww : ww * 3.4; c.beginPath(); c.moveTo(sx, sy); c.bezierCurveTo(sx + k1, sy + len * 0.35, sx + k2, sy + len * 0.7, sx + k3, sy + len); c.stroke(); }
    }
    c.restore();
  }
  function specks(c, x, y, w, h, n, cols, R, s, a) { c.save(); if (a) c.globalAlpha = a; for (var i = 0; i < n; i++) { c.fillStyle = cols[i % cols.length]; c.beginPath(); c.arc(x + R() * w, y + R() * h, s * (0.4 + R() * 0.9), 0, TAU); c.fill(); } c.restore(); }
  /* 바위에 붙은 지의류: 작은 점이 동그랗게 모인 얼룩 */
  function lichen(c, x, y, r, cols, R) { specks(c, x - r, y - r * 0.6, r * 2, r * 1.2, Math.max(5, Math.round(r * 2)), cols, R, Math.max(0.35, r * 0.1), 0.5); }
  /* 둥근 자갈: 왼쪽 위가 밝고 오른쪽 아래가 어두우며, 오른쪽 아래로 그림자가 진다 */
  function pebble(c, x, y, rx, ry, rot, col, sh) {
    if (sh) { c.fillStyle = sh; c.beginPath(); c.ellipse(x + rx * 0.18, y + ry * 0.24, rx * 1.02, ry, rot, 0, TAU); c.fill(); }
    var r = Math.max(rx, ry, 0.3), g = c.createRadialGradient(x - rx * 0.35, y - ry * 0.4, r * 0.06, x, y, r * 1.08);
    g.addColorStop(0, tone(col, 0.2)); g.addColorStop(0.5, col); g.addColorStop(1, tone(col, -0.3));
    c.fillStyle = g; c.beginPath(); c.ellipse(x, y, Math.max(rx, 0.2), Math.max(ry, 0.2), rot, 0, TAU); c.fill();
  }
  /* 둥글게 닳은 돌덩이(베개 모양) */
  function pillow(c, x, y, w, h, r, col) { if (w < 0.6 || h < 0.6) return; rrect(c, x, y, w, h, r); var g = c.createRadialGradient(x + w * 0.3, y + h * 0.28, Math.min(w, h) * 0.08, x + w * 0.5, y + h * 0.55, Math.max(w, h) * 0.8); g.addColorStop(0, tone(col, 0.24)); g.addColorStop(0.55, col); g.addColorStop(1, tone(col, -0.32)); c.fillStyle = g; c.fill(); }
  /* 모난 돌덩이(앞·위·옆 세 면) */
  function rockBlock(c, x, y, s, R, col) {
    var sx = s * (0.8 + R() * 0.5), sy = s * (0.55 + R() * 0.3), k = s * 0.35, j = function () { return (R() - 0.5) * k * 0.4; };
    var a = [x - sx / 2, y - sy + j()], b = [x + sx / 2, y - sy + j()], cc = [x + sx / 2 + j(), y], d = [x - sx / 2 + j(), y], o = [k * 0.9, -k * 0.6];
    c.fillStyle = 'rgba(18,22,18,.35)'; c.beginPath(); c.ellipse(x + k * 0.7, y + s * 0.03, sx * 0.78, s * 0.14, 0, 0, TAU); c.fill();
    poly(c, [a, b, [b[0] + o[0], b[1] + o[1]], [a[0] + o[0], a[1] + o[1]]], tone(col, 0.24));
    poly(c, [b, cc, [cc[0] + o[0], cc[1] + o[1]], [b[0] + o[0], b[1] + o[1]]], tone(col, -0.32));
    var g = c.createLinearGradient(a[0], a[1], cc[0], cc[1]); g.addColorStop(0, tone(col, 0.08)); g.addColorStop(1, tone(col, -0.12)); poly(c, [a, b, cc, d], g);
  }
  /* 모난 돌(너덜): 여러 각 돌을 밝은 쪽에서 어두운 쪽으로 */
  function shard(c, x, y, s, R, col) {
    var n = 5 + Math.floor(R() * 2), pts = [], a0 = R() * TAU; for (var i = 0; i < n; i++) { var a = a0 + i / n * TAU + (R() - 0.5) * 0.5, r = s * (0.65 + R() * 0.45); pts.push([x + Math.cos(a) * r, y + Math.sin(a) * r * 0.72]); }
    poly(c, pts.map(function (p) { return [p[0] + s * 0.28, p[1] + s * 0.24]; }), 'rgba(12,14,16,.35)');
    var g = c.createLinearGradient(x - s, y - s, x + s, y + s); g.addColorStop(0, tone(col, 0.3)); g.addColorStop(0.55, col); g.addColorStop(1, tone(col, -0.35)); poly(c, pts, g);
    c.strokeStyle = 'rgba(255,255,255,.18)'; c.lineWidth = Math.max(0.5, s * 0.08); c.beginPath(); c.moveTo(pts[n - 1][0], pts[n - 1][1]); c.lineTo(pts[0][0], pts[0][1]); c.lineTo(pts[1][0], pts[1][1]); c.stroke();
  }

  /* ---------- 돋을새김·오목새김 ----------
     draw(m)로 모양(검정)을 그리면, 그 모양이 움푹 파인 것(발자국·틈)이나 도드라진 것(자갈·물결자국)처럼 보이게
     가장자리에 빛과 그늘을 넣는다. 빛은 왼쪽 위에서 온다. */
  var SC = [];
  function scr(i, c) { var W = c.canvas.width, H = c.canvas.height, cv = SC[i] || (SC[i] = document.createElement('canvas')); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; } var x = cv.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, W, H); return x; }
  function relief(c, draw, o) {
    var m = scr(0, c), W = m.canvas.width, H = m.canvas.height, L = scr(1, c), d = o.d || 2;
    m.setTransform(D, 0, 0, D, 0, 0); m.fillStyle = '#000'; m.strokeStyle = '#000'; draw(m); m.setTransform(1, 0, 0, 1, 0, 0);
    function put(a) { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = a; c.drawImage(L.canvas, 0, 0); c.restore(); }
    function region(ax, ay, bx, by, col) { L.globalCompositeOperation = 'source-over'; L.clearRect(0, 0, W, H); L.drawImage(m.canvas, ax * D, ay * D); if (bx != null) { L.globalCompositeOperation = 'destination-out'; L.drawImage(m.canvas, bx * D, by * D); } L.globalCompositeOperation = 'source-in'; L.fillStyle = col; L.fillRect(0, 0, W, H); }
    if (o.cast) { region(o.cast, o.cast * 1.2, 0, 0, o.cc || '#1a120c'); put(o.ca || 0.3); }
    if (o.fill) {
      region(0, 0, null, null, o.fill);
      if (o.ftex) { /* 채운 면에도 암석 질감(모양 밖으로는 번지지 않게 다시 오려 낸다) */
        tex(L, 'fbm', 0, 0, W, H, o.ftex, 'overlay', 1.3 * D, 0.85 * D, 37, 91); tex(L, 'fine', 0, 0, W, H, o.ftex * 0.8, 'overlay', 0.5 * D, 0.5 * D, 11, 53);
        L.globalCompositeOperation = 'destination-in'; L.drawImage(m.canvas, 0, 0); L.globalCompositeOperation = 'source-over';
      }
      put(o.fa == null ? 1 : o.fa);
    }
    if (o.after) o.after();
    var n = o.soft ? 2 : 1;
    for (var k = 1; k <= n; k++) { var dd = d * k / n, a = 1 / n;
      region(0, 0, dd, dd, o.raise ? o.lit : o.dark); put((o.raise ? (o.la || 0.5) : (o.da || 0.6)) * a);
      region(0, 0, -dd, -dd, o.raise ? o.dark : o.lit); put((o.raise ? (o.da || 0.6) : (o.la || 0.45)) * a); }
  }

  /* ---------- 물: 위쪽 경치를 뒤집어 비추고 물결로 흔든다 ---------- */
  function lake(c, w, y0, y1, o) {
    o = o || {}; var cv = c.canvas, L = scr(1, c), span = y1 - y0, n = Math.max(10, Math.round(span / 2.5)), R = rng(o.seed || 9), i;
    L.drawImage(cv, 0, 0);
    c.save(); c.beginPath(); c.rect(0, y0, w, span + 1); c.clip();
    c.fillStyle = o.deep || '#2c5566'; c.fillRect(0, y0, w, span + 1);
    c.globalAlpha = o.ref == null ? 0.6 : o.ref;
    for (i = 0; i < n; i++) { var dy = span * i / n, sh = span / n, sy = y0 - dy - sh; if (sy < 0) break; var off = Math.sin(i * 1.7 + (o.ph || 0)) * (o.wob == null ? 1 : o.wob) * (0.5 + i / n * 2.5); c.drawImage(L.canvas, 0, sy * D, cv.width, (sh + 0.6) * D, off, y0 + dy, w, sh + 0.6); }
    c.globalAlpha = 1;
    var g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, rgba(o.tint || '#5a8aa0', o.ta == null ? 0.3 : o.ta)); g.addColorStop(1, rgba(o.deep || '#2c5566', 0.82)); c.fillStyle = g; c.fillRect(0, y0, w, span + 1);
    c.lineCap = 'round';
    for (i = 0; i < (o.rip || 46); i++) { var ry = y0 + span * Math.pow(R(), 0.85), q = (ry - y0) / span, rx = R() * w, rl = w * (0.015 + R() * 0.05) * (0.4 + q); c.strokeStyle = R() < 0.65 ? 'rgba(255,255,255,' + (0.1 + R() * 0.22) + ')' : 'rgba(8,24,30,.28)'; c.lineWidth = Math.max(0.6, q * 1.6 + 0.3); c.beginPath(); c.moveTo(rx, ry); c.lineTo(rx + rl, ry); c.stroke(); }
    c.fillStyle = 'rgba(8,16,16,.4)'; c.fillRect(0, y0, w, Math.max(1, span * 0.012));
    c.restore();
  }

  /* ---------- 마무리: 볕의 색, 가장자리 어둡게, 고운 입자 ---------- */
  function finish(c, w, h, o) {
    o = o || {};
    var g = c.createLinearGradient(0, 0, w * 0.6, h); g.addColorStop(0, 'rgba(255,236,200,' + (o.warm == null ? 0.38 : o.warm) + ')'); g.addColorStop(0.55, 'rgba(128,128,128,0)'); g.addColorStop(1, 'rgba(30,50,80,' + (o.cool == null ? 0.28 : o.cool) + ')');
    c.save(); c.globalCompositeOperation = 'soft-light'; c.fillStyle = g; c.fillRect(0, 0, w, h); c.restore();
    var v = c.createRadialGradient(w * 0.5, h * 0.45, Math.min(w, h) * 0.3, w * 0.5, h * 0.5, Math.hypot(w, h) * 0.6); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(8,14,12,' + (o.vig == null ? 0.24 : o.vig) + ')'); c.fillStyle = v; c.fillRect(0, 0, w, h);
    tex(c, 'grain', 0, 0, w, h, o.grain == null ? 0.07 : o.grain, 'overlay', 1 / D, 1 / D);
  }

  /* ---------- 발자국: kind = sauro(용각류) | ornitho(조각류) | thero(수각류) ---------- */
  function foot(c, kind, x, y, s, rot, fill) {
    c.save(); c.translate(x, y); c.rotate(rot || 0); c.fillStyle = fill || 'rgba(60,40,30,.55)'; c.beginPath();
    if (kind === 'sauro') {
      eAdd(c, 0, 0, s * 0.78, s, 0);                                          /* 뒷발: 둥글고 큰 자국 */
      c.moveTo(-s * 0.55, -s * 1.3); c.quadraticCurveTo(s * 0.15, -s * 1.95, s * 0.75, -s * 1.38); c.quadraticCurveTo(s * 0.15, -s * 1.62, -s * 0.55, -s * 1.3); c.closePath(); /* 앞발: 초승달 */
    } else if (kind === 'ornitho') {
      eAdd(c, 0, s * 0.35, s * 0.5, s * 0.48, 0);                             /* 뭉툭한 세 발가락 */
      [-0.6, 0, 0.6].forEach(function (a) { eAdd(c, Math.sin(a) * s * 0.45, -Math.cos(a) * s * 0.45, s * 0.3, s * 0.62, a); });
    } else {
      eAdd(c, 0, s * 0.3, s * 0.2, s * 0.24, 0);                              /* 가늘고 뾰족한 세 발가락 */
      [-0.5, 0, 0.5].forEach(function (a, i) { var L = s * (i === 1 ? 1.25 : 0.95), ca = Math.cos(a), sa = Math.sin(a), P = function (px, py) { return [px * ca - py * sa, px * sa + py * ca]; }; var p1 = P(-s * 0.17, s * 0.45), p2 = P(0, -L), p3 = P(s * 0.17, s * 0.45), m1 = P(-s * 0.12, -L * 0.35), m2 = P(s * 0.12, -L * 0.35); c.moveTo(p1[0], p1[1]); c.quadraticCurveTo(m1[0], m1[1], p2[0], p2[1]); c.quadraticCurveTo(m2[0], m2[1], p3[0], p3[1]); c.closePath(); });
    }
    c.fill(); c.restore();
  }
  function steps(x0, y0, x1, y1, n, off) { var ang = Math.atan2(y1 - y0, x1 - x0), out = []; for (var i = 0; i < n; i++) { var t = i / (n - 1 || 1), side = i % 2 ? 1 : -1; out.push([x0 + (x1 - x0) * t - Math.sin(ang) * off * side, y0 + (y1 - y0) * t + Math.cos(ang) * off * side, ang + Math.PI / 2]); } return out; }
  function trackway(c, kind, x0, y0, x1, y1, n, s, off, fill) { steps(x0, y0, x1, y1, n, off).forEach(function (p) { foot(c, kind, p[0], p[1], s, p[2], fill); }); }
  GEO.foot = foot;

  /* ---------- 작은 소품 ---------- */
  function star(c, x, y, r, col, mid) { c.fillStyle = col; c.beginPath(); for (var k = 0; k < 10; k++) { var a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? r * 0.45 : r; if (k) c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); else c.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.closePath(); c.fill(); if (mid) { c.fillStyle = mid; c.beginPath(); c.arc(x, y, r * 0.28, 0, TAU); c.fill(); } }
  function person(c, x, y, s, shirt) { /* y = 발밑 */
    c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(x + s * 0.16, y, s * 0.32, s * 0.06, 0, 0, TAU); c.fill();
    c.fillStyle = '#2b3445'; c.fillRect(x - s * 0.11, y - s * 0.48, s * 0.09, s * 0.48); c.fillRect(x + s * 0.02, y - s * 0.48, s * 0.09, s * 0.48);
    c.fillStyle = shirt; rrect(c, x - s * 0.16, y - s * 0.88, s * 0.32, s * 0.44, s * 0.07); c.fill();
    c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(x - s * 0.16, y - s * 0.86, s * 0.1, s * 0.4);
    c.fillStyle = '#f0c7a0'; c.beginPath(); c.arc(x, y - s * 0.98, s * 0.1, 0, TAU); c.fill();
    c.fillStyle = '#f2d24b'; c.beginPath(); c.arc(x, y - s * 1.01, s * 0.115, Math.PI, 0); c.fill();
  }
  function house(c, x, y, s, roof, R) {
    var bw = s * (1.1 + R() * 0.5), bh = s * 0.55, rh = s * 0.42;
    c.fillStyle = 'rgba(30,30,20,.22)'; c.fillRect(x - bw / 2 + s * 0.15, y - s * 0.04, bw, s * 0.12);
    c.fillStyle = '#eee8da'; c.fillRect(x - bw / 2, y - bh, bw, bh); c.fillStyle = '#c8bfad'; c.fillRect(x + bw * 0.2, y - bh, bw * 0.3, bh);
    c.fillStyle = roof; c.beginPath(); c.moveTo(x - bw / 2 - s * 0.12, y - bh); c.lineTo(x - bw / 2 + s * 0.2, y - bh - rh); c.lineTo(x + bw / 2 - s * 0.2, y - bh - rh); c.lineTo(x + bw / 2 + s * 0.12, y - bh); c.closePath(); c.fill();
    c.fillStyle = 'rgba(255,255,255,.22)'; c.beginPath(); c.moveTo(x - bw / 2 - s * 0.12, y - bh); c.lineTo(x - bw / 2 + s * 0.2, y - bh - rh); c.lineTo(x - bw * 0.05, y - bh - rh); c.lineTo(x - bw * 0.2, y - bh); c.closePath(); c.fill();
  }
  function hanok(c, x, y, s) {
    var bw = s * 1.6, bh = s * 0.42, rw = bw * 1.3, rh = s * 0.5, ry = y - bh;
    c.fillStyle = 'rgba(30,30,20,.25)'; c.fillRect(x - bw / 2 + s * 0.18, y - s * 0.04, bw, s * 0.12);
    c.fillStyle = '#efe6d3'; c.fillRect(x - bw / 2, y - bh, bw, bh); c.fillStyle = '#7b5a3e'; for (var k = 0; k <= 4; k++) c.fillRect(x - bw / 2 + bw * k / 4 - s * 0.03, y - bh, s * 0.06, bh);
    c.fillStyle = '#3d434a'; c.beginPath(); c.moveTo(x - rw / 2, ry - rh * 0.28); c.quadraticCurveTo(x - rw * 0.34, ry - rh * 0.1, x - rw * 0.26, ry - rh * 0.62); c.lineTo(x + rw * 0.26, ry - rh * 0.62); c.quadraticCurveTo(x + rw * 0.34, ry - rh * 0.1, x + rw / 2, ry - rh * 0.28); c.quadraticCurveTo(x, ry + rh * 0.16, x - rw / 2, ry - rh * 0.28); c.closePath(); c.fill();
    c.fillStyle = 'rgba(255,255,255,.16)'; c.fillRect(x - rw * 0.26, ry - rh * 0.64, rw * 0.52, rh * 0.12);
  }
  function village(c, x0, x1, y0, y1, n, s, R, kind) { var hs = []; for (var i = 0; i < n; i++) hs.push([x0 + R() * (x1 - x0), y0 + R() * (y1 - y0)]); hs.sort(function (a, b) { return a[1] - b[1]; }); hs.forEach(function (p) { var sc = s * (0.85 + 0.3 * (p[1] - y0) / ((y1 - y0) || 1)); if (kind === 'hanok' || (kind === 'mix' && R() < 0.4)) hanok(c, p[0], p[1], sc); else house(c, p[0], p[1], sc, pick(R, ['#3e6f9e', '#b04a3c', '#5b6670', '#2f7b6c', '#8a5a3c', '#4d7fae']), R); }); }

  /* ---------- 12개 장면 ----------
     각 함수의 u는 그림 크기의 단위(가로·세로 곱의 제곱근 / 100). 나무·자갈 같은 물체 크기에 쓴다. */
  var P = {};

  /* 1. 안계분지: 산이 둘러싼 들판. 강(위천), 낮은 언덕, 바둑판 논 */
  P.basin = function (c, w, h, R, u) {
    var i, t;
    sky(c, w, h, ['#7fb6df', '#b1d5ea', '#e0ece8', '#f3eedb'], 0.34);
    glow(c, w * 0.14, h * 0.02, h * 0.6, '#fff3d2', 0.55);
    cloud(c, w * 0.22, h * 0.1, u * 5.5, R, 0.9); cloud(c, w * 0.58, h * 0.065, u * 4, R, 0.75); cloud(c, w * 0.9, h * 0.12, u * 3.2, R, 0.65);
    birds(c, w * 0.72, h * 0.13, 4, u * 0.9, R);
    /* 분지를 두른 산줄기: 멀수록 푸르고 흐리다. 강이 빠져나가는 곳은 낮다 */
    mountain(c, w, ridgePts(w, h * 0.215, h * 0.075, R, 1.1, 0.9, [0.6, 0.06, 0.45]), h * 0.35, '#93afbf', R, { mist: '#e8eee9', ma: 0.6, tex: 0.25, shade: 0.7 });
    mountain(c, w, ridgePts(w, h * 0.27, h * 0.06, R, 1.6, 1, [0.6, 0.05, 0.8]), h * 0.36, '#729886', R, { mist: '#e3ebe2', ma: 0.45, trees: u * 0.3, ta: 0.2, tex: 0.3 });
    var lft = [], rgt = [];
    for (i = 0; i <= 24; i++) { t = i / 24; lft.push([t * w * 0.34, h * (0.2 + 0.15 * Math.pow(t, 1.3)) + Math.sin(t * 17) * h * 0.006]); rgt.push([w * (0.7 + t * 0.32), h * (0.335 - 0.16 * Math.pow(t, 0.9)) + Math.sin(t * 13) * h * 0.006]); }
    mountain(c, w, lft, h * 0.37, '#5a845c', R, { trees: u * 0.42, ta: 0.26, tex: 0.3, mist: '#dfe8dc', ma: 0.25 });
    mountain(c, w, rgt, h * 0.37, '#547f59', R, { trees: u * 0.42, ta: 0.26, tex: 0.3, mist: '#dfe8dc', ma: 0.25 });
    /* 들판: 원근에 맞춰 멀수록 좁아지는 논. 논마다 소실점으로 모이는 벼 줄 */
    var hz = h * 0.345, vx = w * 0.52, vy = -h * 0.05, rows = 12, M = 26, cw = w * 3.4 / M, F = ['#b3cb70', '#a0bf62', '#c5cf77', '#d4c56a', '#93b65b', '#bdd27f', '#cdbf78', '#a8c46e'];
    function X(xb, y) { return vx + (xb - vx) * (y - vy) / (h - vy); }
    function K(y) { return (y - vy) / (h - vy); }
    c.fillStyle = '#a7c06c'; c.fillRect(0, hz - 1, w, h - hz + 1);
    var ys = []; for (i = 0; i <= rows; i++) ys.push(hz + (h - hz) * Math.pow(i / rows, 1.65));
    for (var r = 0; r < rows; r++) {
      var y0 = ys[r], y1 = ys[r + 1], sh = (R() - 0.5) * cw * 0.7, fogA = Math.pow(1 - r / rows, 2) * 0.55;
      for (var j = 0; j < M; j++) {
        var xa = -w * 1.2 + j * cw + sh, xb = xa + cw, p = [[X(xa, y0), y0], [X(xb, y0), y0], [X(xb, y1), y1], [X(xa, y1), y1]];
        if (p[1][0] < -2 || p[0][0] > w + 2) continue;
        var wet = R() < 0.06, col = wet ? '#9cc3d2' : pick(R, F);
        path(c, p);
        if (wet) { var wg = c.createLinearGradient(p[0][0], y0, p[2][0], y1); wg.addColorStop(0, mix('#d9ebf1', '#e9eee2', fogA)); wg.addColorStop(1, mix(col, '#e9eee2', fogA)); c.fillStyle = wg; } else c.fillStyle = mix(col, '#e9eee2', fogA);
        c.fill();
        if (r >= 3 && !wet) { var nl = r > 8 ? 6 : r > 5 ? 4 : 2; c.strokeStyle = rgba(tone(col, -0.3), 0.18 + r * 0.012); c.lineWidth = Math.max(0.4, u * 0.13 * K(y1)); c.beginPath(); for (var q = 1; q <= nl; q++) { var xq = xa + (xb - xa) * q / (nl + 1); c.moveTo(X(xq, y0), y0 + 1); c.lineTo(X(xq, y1), y1 - 1); } c.stroke(); }
        path(c, p); c.strokeStyle = rgba('#f1ead0', 0.65 - fogA * 0.45); c.lineWidth = Math.max(0.5, u * 0.38 * K(y1)); c.stroke();
      }
    }
    tex(c, 'fbm', 0, hz, w, h - hz, 0.28, 'soft-light', 2.2, 0.6, R() * 256, R() * 256);
    /* 농로 */
    [[w * 0.3, 0.012], [w * 0.92, 0.01]].forEach(function (rd) { path(c, [[X(rd[0] - w * rd[1], hz), hz], [X(rd[0] + w * rd[1], hz), hz], [X(rd[0] + w * rd[1], h), h], [X(rd[0] - w * rd[1], h), h]]); c.fillStyle = 'rgba(232,226,200,.9)'; c.fill(); });
    /* 비닐하우스: 소실점 쪽으로 길게 뻗은 반원통 */
    function tunnel(xc, hw, ya, yb) {
      var k1 = K(ya), k2 = K(yb), hg = hw * 1.15, L0 = X(xc - hw, ya), R0 = X(xc + hw, ya), L1 = X(xc - hw, yb), R1 = X(xc + hw, yb), C0 = X(xc, ya), C1 = X(xc, yb);
      c.fillStyle = 'rgba(40,60,30,.25)'; path(c, [[R0, ya], [R0 + hw * k1 * 0.5, ya], [R1 + hw * k2 * 0.6, yb], [R1, yb]]); c.fill();
      var g = c.createLinearGradient(L1, 0, R1, 0); g.addColorStop(0, '#f6f8f6'); g.addColorStop(0.4, '#e4ebe9'); g.addColorStop(1, '#a9b6b4');
      path(c, [[L0, ya], [C0, ya - hg * k1], [R0, ya], [R1, yb], [C1, yb - hg * k2], [L1, yb]]); c.fillStyle = g; c.fill();
      c.strokeStyle = 'rgba(120,135,135,.35)'; c.lineWidth = Math.max(0.4, u * 0.08); for (var q = 1; q < 6; q++) { var yq = ya + (yb - ya) * q / 6, kq = K(yq); c.beginPath(); c.moveTo(X(xc - hw, yq), yq); c.quadraticCurveTo(X(xc, yq), yq - hg * kq * 2, X(xc + hw, yq), yq); c.stroke(); }
      c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = Math.max(0.5, u * 0.18 * k2); c.beginPath(); c.moveTo(X(xc - hw * 0.35, ya), ya - hg * k1 * 0.85); c.lineTo(X(xc - hw * 0.35, yb), yb - hg * k2 * 0.85); c.stroke();
      c.fillStyle = '#c3cecc'; c.beginPath(); c.moveTo(L1, yb); c.quadraticCurveTo(C1, yb - hg * k2 * 2, R1, yb); c.closePath(); c.fill();
      c.fillStyle = 'rgba(70,85,85,.35)'; c.beginPath(); c.moveTo(C1 - hw * k2 * 0.3, yb); c.lineTo(C1 - hw * k2 * 0.3, yb - hg * k2 * 0.6); c.lineTo(C1 + hw * k2 * 0.3, yb - hg * k2 * 0.6); c.lineTo(C1 + hw * k2 * 0.3, yb); c.fill();
    }
    [[0.14, 7], [0.46, 6], [0.62, 9], [0.83, 5]].forEach(function (gh) { var gr = gh[1], n = 3 + Math.floor(R() * 3), hw = w * 0.011; for (var k = 0; k < n; k++) tunnel(w * gh[0] + k * hw * 2.7, hw, ys[gr] + (ys[gr + 1] - ys[gr]) * 0.12, ys[gr + 1] - (ys[gr + 1] - ys[gr]) * 0.08); });
    /* 위천: 굽이치며 흐르고, 굽은 안쪽에는 모래톱, 둑에는 나무 */
    var riv = spline([[-w * 0.04, h * 0.7], [w * 0.06, h * 0.64], [w * 0.15, h * 0.6], [w * 0.2, h * 0.548], [w * 0.28, h * 0.52], [w * 0.34, h * 0.482], [w * 0.42, h * 0.455], [w * 0.47, h * 0.42], [w * 0.53, h * 0.4], [w * 0.58, h * 0.372], [w * 0.62, h * 0.352]], 10);
    var pw = function (k0, k1) { return function (q) { var idx = riv.indexOf(q); return (u * k0 + u * k1 * Math.max(0, q[1] - hz) / (h - hz)) * (1 + 0.22 * Math.sin(idx * 0.33)); }; };
    path(c, ribbon(riv, pw(0.9, 6))); c.fillStyle = '#5f8a4c'; c.fill();
    path(c, ribbon(riv, pw(0.6, 4.3))); c.fillStyle = '#d8cfae'; c.fill();
    var rp = ribbon(riv, pw(0.34, 3)); path(c, rp); var gW = c.createLinearGradient(0, hz, 0, h * 0.72); gW.addColorStop(0, '#cfe2e8'); gW.addColorStop(0.5, '#86b3c8'); gW.addColorStop(1, '#4d87a6'); c.fillStyle = gW; c.fill();
    c.save(); path(c, rp); c.clip();
    for (i = 0; i < 5; i++) { var bi = 8 + Math.floor(R() * (riv.length - 20)), bq = riv[bi], bs = pw(0.34, 3)(bq); c.fillStyle = 'rgba(226,214,178,.95)'; c.beginPath(); c.ellipse(bq[0] + (R() < 0.5 ? -1 : 1) * bs * 0.6, bq[1], bs * 2.2, bs * 0.45, -0.45, 0, TAU); c.fill(); }
    c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = Math.max(0.6, u * 0.3); path(c, riv.map(function (q) { return [q[0] + u * 0.4, q[1] - u * 0.3]; }), true); c.stroke();
    c.strokeStyle = 'rgba(20,60,80,.25)'; c.lineWidth = Math.max(0.6, u * 0.5); path(c, riv.map(function (q) { return [q[0] - u * 0.5, q[1] + u * 0.5]; }), true); c.stroke();
    c.restore();
    riv.forEach(function (q, idx) { if (idx % 2 || R() < 0.3) return; var dd = Math.max(0, q[1] - hz) / (h - hz), s = u * (0.55 + 1.5 * dd), sd = R() < 0.5 ? -1 : 1, wd = pw(0.9, 6)(q); crown(c, q[0] + sd * wd * 0.9, q[1] - s * 0.6 + sd * wd * 0.3, s, R() < 0.3 ? LEAF.deep : LEAF.sum, R); });
    /* 평야 속 낮은 언덕: 북북동으로 늘어선 숲 언덕 */
    function hill(cx, cy, rw, rh) {
      c.fillStyle = 'rgba(30,50,30,.22)'; c.beginPath(); c.ellipse(cx + rw * 0.2, cy, rw * 1.08, rh * 0.22, 0, 0, TAU); c.fill();
      c.save(); c.beginPath(); c.moveTo(cx - rw, cy); c.bezierCurveTo(cx - rw * 0.65, cy - rh * 1.2, cx + rw * 0.35, cy - rh * 1.3, cx + rw, cy); c.closePath();
      var g = c.createLinearGradient(cx - rw, cy - rh, cx + rw, cy); g.addColorStop(0, '#76a35f'); g.addColorStop(1, '#335c39'); c.fillStyle = g; c.fill(); c.clip();
      forest(c, cx - rw * 1.1, cx + rw * 1.1, cy - rh * 1.15, cy + rh * 0.3, u * 1.5, LEAF.sum, R, 1.6); c.restore();
    }
    hill(w * 0.645, h * 0.444, w * 0.075, h * 0.05); hill(w * 0.74, h * 0.458, w * 0.09, h * 0.066); hill(w * 0.855, h * 0.472, w * 0.065, h * 0.046);
    village(c, w * 0.25, w * 0.4, h * 0.358, h * 0.38, 7, u * 0.75, R); village(c, w * 0.575, w * 0.67, h * 0.466, h * 0.482, 5, u * 0.95, R); village(c, w * 0.88, w * 0.99, h * 0.505, h * 0.535, 6, u * 1.15, R);
    var hg2 = c.createLinearGradient(0, h * 0.24, 0, h * 0.58); hg2.addColorStop(0, rgba('#eef0e2', 0)); hg2.addColorStop(0.36, rgba('#eef0e2', 0.5)); hg2.addColorStop(1, rgba('#eef0e2', 0)); c.fillStyle = hg2; c.fillRect(0, h * 0.24, w, h * 0.34);
    finish(c, w, h, { warm: 0.3 });
  };

  /* 2. 쌍호리 퇴적층: 자갈이 박힌 역암과 자주색 실트암이 번갈아 쌓인 노두 */
  P.conglo = function (c, w, h, R, u) {
    var i, k;
    sky(c, w, h, ['#9fcbe8', '#d8eaef'], 0.12);
    forest(c, -u * 6, w + u * 6, -u * 4, h * 0.1, u * 5.5, LEAF.sum, R, 1.1, ['#cfe1e3', 0.35]);
    forest(c, -u * 6, w + u * 6, h * 0.06, h * 0.2, u * 4.2, LEAF.deep, R, 1.15);
    function bd(y, amp) { var e = edge(-4, w + 4, h * y, h * (amp || 0.006), R, 36, 11); e.forEach(function (p) { p[1] += h * 0.012 * (p[0] / w - 0.5); }); return e; }
    var B = [bd(0.218, 0.012), bd(0.475), bd(0.497), bd(0.606), bd(0.716), bd(0.882, 0.01)], kinds = ['g', 's', 'g', 'm', 'g'], base = { g: '#b6a284', s: '#cbb693', m: '#7d5268' };
    for (i = 0; i < 5; i++) { bandPath(c, B[i], B[i + 1]); c.fillStyle = base[kinds[i]]; c.fill(); }
    c.save(); bandPath(c, B[0], B[5]); c.clip();
    rockTex(c, 0, h * 0.18, w, h * 0.72, R, 0.55, 0.35, 0.25);
    lamin(c, B[1], B[2], 4, 'rgba(255,250,235,.25)', 'rgba(90,60,30,.2)', Math.max(0.5, u * 0.15));
    lamin(c, B[3], B[4], 8, 'rgba(255,235,250,.12)', 'rgba(40,10,30,.22)', Math.max(0.5, u * 0.18));
    for (i = 0; i < Math.round(w / u * 0.25); i++) ell(c, R() * w, h * (0.62 + R() * 0.085), u * (0.4 + R() * 0.9), u * (0.25 + R() * 0.4), (R() - 0.5) * 0.4, 'rgba(170,184,150,.55)');
    /* 자갈: 작은 것이 많고 큰 것은 드물다 */
    var PC = ['#9b9a93', '#e8e2d4', '#6a6661', '#c7a291', '#8d9884', '#a88d72', '#bdb6a8', '#5c6570', '#d6cbb5'];
    function gravel(bi, ya, yb, dens, big) {
      c.save(); bandPath(c, B[bi], B[bi + 1]); c.clip();
      var n = Math.min(1400, Math.round(w * h * (yb - ya) / (u * u) * dens)), ps = [];
      for (var q = 0; q < n; q++) ps.push([R() * w, h * (ya + R() * (yb - ya)), u * (0.35 + Math.pow(R(), 2.6) * big), R()]);
      ps.sort(function (a, b) { return a[1] - b[1]; });
      ps.forEach(function (p) { pebble(c, p[0], p[1], p[2], p[2] * (0.62 + p[3] * 0.4), (p[3] - 0.5) * 1.4, PC[Math.floor(p[3] * 977) % PC.length], 'rgba(45,30,18,.34)'); });
      /* 자갈 겉면의 잔 알갱이와 얼룩, 자갈 사이를 메운 모래 */
      var by = h * ya, bh = h * (yb - ya);
      tex(c, 'fine', 0, by, w, bh, 0.42, 'overlay', 0.35, 0.35, R() * 128, R() * 128);
      tex(c, 'fbm', 0, by, w, bh, 0.3, 'soft-light', 1.6, 1.6, R() * 256, R() * 256);
      specks(c, 0, by, w, bh, Math.min(2500, Math.round(n * 1.2)), [base.g, '#a8946f', '#c9b796'], R, Math.max(0.35, u * 0.2), 0.6);
      c.restore();
    }
    gravel(0, 0.21, 0.485, 0.13, 3.1); gravel(2, 0.49, 0.615, 0.12, 2.4); gravel(4, 0.71, 0.89, 0.12, 2.8);
    /* 빠져나간 자갈 자리(구멍) */
    relief(c, function (m) { m.beginPath(); for (var q = 0; q < 9; q++) { var y = h * (R() < 0.6 ? 0.24 + R() * 0.22 : 0.73 + R() * 0.14), r = u * (0.8 + R() * 1.4); eAdd(m, R() * w, y, r, r * 0.7, (R() - 0.5)); } m.fill(); }, { fill: '#5a4636', fa: 0.7, d: u * 0.5, dark: '#1b120b', lit: '#e9dcc4', da: 0.6, la: 0.45 });
    /* 포개진 자갈: 납작한 자갈이 한쪽으로 비스듬히 기대어 있다 */
    var irx = u * 2.6, ix0 = w * 0.58 - irx * 0.95 * 2.5;
    for (k = 5; k >= 0; k--) { var rx0 = irx * (0.9 + R() * 0.2), px = ix0 + k * irx * 0.95, py = h * 0.4 + (R() - 0.5) * u * 0.6, col0 = pick(R, ['#8f8e88', '#a9a49a', '#7d7a74', '#b8ad9d', '#9c8f80']);
      pebble(c, px, py, rx0, rx0 * 0.36, -0.6, col0, 'rgba(45,30,18,.45)');
      c.strokeStyle = 'rgba(40,28,18,.4)'; c.lineWidth = Math.max(0.5, u * 0.12); c.beginPath(); c.ellipse(px, py, rx0, rx0 * 0.36, -0.6, 0, TAU); c.stroke(); }
    /* 둥글게 닳은 큰 자갈 */
    pebble(c, w * 0.7, h * 0.553, u * 3.6, u * 3.0, -0.15, '#d1ccc2', 'rgba(40,28,18,.45)');
    /* 자주색 층 위의 그늘(단단한 역암이 처마처럼 튀어나옴) */
    bandPath(c, B[3], shift(B[3], h * 0.03)); var og = c.createLinearGradient(0, h * 0.6, 0, h * 0.635); og.addColorStop(0, 'rgba(20,8,16,.45)'); og.addColorStop(1, 'rgba(20,8,16,0)'); c.fillStyle = og; c.fill();
    bedLine(c, B[3], Math.max(0.8, u * 0.3), 'rgba(30,15,20,.55)'); bedLine(c, B[4], Math.max(0.8, u * 0.3), 'rgba(30,15,20,.45)', 'rgba(255,240,220,.25)');
    streaks(c, 0, h * 0.22, w, h * 0.66, Math.round(w / u * 0.5), '#2e241c', 0.16, R, u * 0.6);
    for (i = 0; i < 5; i++) lichen(c, R() * w, h * (0.25 + R() * 0.55), u * (0.8 + R() * 1.2), ['#c9d3a8', '#e6e3d0', '#d8b966'], R);
    c.restore();
    /* 노두 위 가장자리의 흙과 풀 */
    bedLine(c, B[0], Math.max(1, u * 0.6), 'rgba(52,62,30,.75)');
    grass(c, -u, w + u, h * 0.215, u * 2.2, Math.round(w / u * 2.2), ['#4f7a35', '#6d9a45', '#8db25a'], R, Math.max(0.5, u * 0.18));
    /* 기린초와 붉은점모시나비 */
    var sx = w * 0.19, sy = h * 0.305, ss = u * 3.4;
    c.fillStyle = 'rgba(40,30,15,.3)'; c.beginPath(); c.ellipse(sx + ss * 0.2, sy + ss * 0.35, ss * 1.1, ss * 0.3, 0, 0, TAU); c.fill();
    for (k = 0; k < 22; k++) { var a = R() * TAU, dd = R() * ss * 0.9; ell(c, sx + Math.cos(a) * dd, sy + Math.sin(a) * dd * 0.45, ss * 0.2, ss * 0.1, a, pick(R, ['#5d8c34', '#7aa947', '#93bf57'])); }
    for (k = 0; k < 11; k++) star(c, sx + (R() - 0.5) * ss * 1.6, sy - ss * 0.2 + (R() - 0.5) * ss * 0.55, ss * (0.13 + R() * 0.06), pick(R, ['#f5cb2a', '#f0bd18', '#f8d64a']), '#d08e10');
    /* 붉은점모시나비: 반투명한 흰 날개, 앞날개의 검은 무늬, 뒷날개의 붉은 점 */
    c.save(); c.translate(w * 0.245, h * 0.262); c.rotate(-0.35); var bs = u * 2.3;
    c.fillStyle = 'rgba(30,25,15,.18)'; c.beginPath(); c.ellipse(bs * 0.3, bs * 0.5, bs * 1.2, bs * 0.4, 0, 0, TAU); c.fill();
    [-1, 1].forEach(function (sd) {
      c.fillStyle = 'rgba(250,250,244,.95)'; c.beginPath(); c.moveTo(0, -bs * 0.12); c.quadraticCurveTo(sd * bs * 0.55, -bs * 0.95, sd * bs * 1.25, -bs * 0.66); c.quadraticCurveTo(sd * bs * 1.22, -bs * 0.08, sd * bs * 0.08, bs * 0.06); c.closePath(); c.fill();
      c.fillStyle = 'rgba(160,165,170,.45)'; c.beginPath(); c.moveTo(sd * bs * 1.25, -bs * 0.66); c.quadraticCurveTo(sd * bs * 1.23, -bs * 0.3, sd * bs * 0.95, -bs * 0.2); c.quadraticCurveTo(sd * bs * 1.02, -bs * 0.5, sd * bs * 0.98, -bs * 0.74); c.closePath(); c.fill();
      c.fillStyle = 'rgba(248,248,242,.95)'; c.beginPath(); c.moveTo(0, bs * 0.04); c.quadraticCurveTo(sd * bs * 1.02, -bs * 0.02, sd * bs * 0.84, bs * 0.52); c.quadraticCurveTo(sd * bs * 0.42, bs * 0.95, 0, bs * 0.42); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(70,70,70,.35)'; c.lineWidth = Math.max(0.4, bs * 0.025); c.beginPath(); c.moveTo(0, -bs * 0.05); c.lineTo(sd * bs * 1.1, -bs * 0.6); c.moveTo(0, 0); c.lineTo(sd * bs * 1.05, -bs * 0.3); c.moveTo(0, bs * 0.1); c.lineTo(sd * bs * 0.75, bs * 0.5); c.stroke();
      ell(c, sd * bs * 0.62, -bs * 0.52, bs * 0.08, bs * 0.06, 0, '#2a2a2a'); ell(c, sd * bs * 0.82, -bs * 0.34, bs * 0.06, bs * 0.05, 0, '#2a2a2a');
      ell(c, sd * bs * 0.5, bs * 0.32, bs * 0.15, bs * 0.15, 0, '#1f1f1f'); ell(c, sd * bs * 0.5, bs * 0.32, bs * 0.1, bs * 0.1, 0, '#e0313a'); ell(c, sd * bs * 0.3, bs * 0.56, bs * 0.1, bs * 0.1, 0, '#1f1f1f'); ell(c, sd * bs * 0.3, bs * 0.56, bs * 0.065, bs * 0.065, 0, '#e0313a');
    });
    c.fillStyle = '#2b2b2b'; c.beginPath(); c.ellipse(0, bs * 0.05, bs * 0.08, bs * 0.45, 0, 0, TAU); c.fill(); ell(c, 0, -bs * 0.42, bs * 0.08, bs * 0.08, 0, '#2b2b2b');
    c.strokeStyle = '#2b2b2b'; c.lineWidth = Math.max(0.4, bs * 0.035); c.beginPath(); c.moveTo(0, -bs * 0.45); c.quadraticCurveTo(-bs * 0.12, -bs * 0.7, -bs * 0.24, -bs * 0.85); c.moveTo(0, -bs * 0.45); c.quadraticCurveTo(bs * 0.12, -bs * 0.7, bs * 0.24, -bs * 0.85); c.stroke();
    ell(c, -bs * 0.24, -bs * 0.86, bs * 0.04, bs * 0.04, 0, '#2b2b2b'); ell(c, bs * 0.24, -bs * 0.86, bs * 0.04, bs * 0.04, 0, '#2b2b2b');
    c.restore();
    /* 발치: 떨어진 자갈과 풀 */
    bandPath(c, B[5], [[-4, h + 2], [w + 4, h + 2]]); var bg = c.createLinearGradient(0, h * 0.88, 0, h); bg.addColorStop(0, '#6f6d4f'); bg.addColorStop(1, '#7f8a58'); c.fillStyle = bg; c.fill();
    for (i = 0; i < Math.round(w / u * 0.6); i++) pebble(c, R() * w, h * (0.9 + R() * 0.09), u * (0.4 + R() * 0.9), u * (0.3 + R() * 0.5), R(), pick(R, PC), 'rgba(30,25,15,.3)');
    grass(c, 0, w, h * 0.96, u * 3, Math.round(w / u * 2.5), ['#4f7a35', '#6d9a45', '#a3b866'], R, Math.max(0.5, u * 0.2));
    finish(c, w, h);
  };

  /* 3. 해망산 거대건열: 자주색 이암을 쐐기 모양으로 가른 틈, 위의 모래가 흘러들어 채웠다 */
  P.cracks = function (c, w, h, R, u) {
    var i;
    sky(c, w, h, ['#a6d0ea', '#dcebef'], 0.1);
    forest(c, -u * 6, w + u * 6, -u * 4, h * 0.12, u * 5, LEAF.sum, R, 1.2, ['#d3e4e4', 0.3]);
    var s1 = edge(-4, w + 4, h * 0.125, h * 0.008, R, 40, 8), m1 = edge(-4, w + 4, h * 0.29, h * 0.004, R, 40, 6), m2 = edge(-4, w + 4, h * 0.75, h * 0.005, R, 40, 6), g1 = edge(-4, w + 4, h * 0.862, h * 0.01, R, 40, 5);
    var SAND = '#d8c7a0';
    bandPath(c, s1, m1); c.fillStyle = SAND; c.fill();
    bandPath(c, m1, m2); var mg = c.createLinearGradient(0, h * 0.29, 0, h * 0.75); mg.addColorStop(0, '#83495f'); mg.addColorStop(1, '#6e3d55'); c.fillStyle = mg; c.fill();
    bandPath(c, m2, g1); c.fillStyle = '#cfbd96'; c.fill();
    c.save(); bandPath(c, s1, g1); c.clip();
    rockTex(c, 0, h * 0.1, w, h * 0.8, R, 0.34, 0.3, 0.3);
    lamin(c, s1, m1, 7, 'rgba(255,250,235,.22)', 'rgba(120,95,60,.18)', Math.max(0.5, u * 0.15));
    lamin(c, m1, m2, 22, 'rgba(255,225,240,.09)', 'rgba(35,8,22,.2)', Math.max(0.5, u * 0.16));
    lamin(c, m2, g1, 5, 'rgba(255,250,235,.22)', 'rgba(110,85,50,.2)', Math.max(0.5, u * 0.15));
    /* 녹색 탈색 반점(산소가 부족한 곳에서 철이 환원된 자국): 가장자리가 번진 연한 점 */
    for (i = 0; i < Math.round(w / u * 0.45); i++) { var gx = R() * w, gy = h * (0.31 + R() * 0.42), gr = u * (0.35 + R() * 0.9), sg = c.createRadialGradient(gx, gy, 0, gx, gy, gr); sg.addColorStop(0, 'rgba(184,196,166,.7)'); sg.addColorStop(0.6, 'rgba(176,190,160,.45)'); sg.addColorStop(1, 'rgba(176,190,160,0)'); c.fillStyle = sg; c.beginPath(); c.ellipse(gx, gy, gr, gr * 0.8, 0, 0, TAU); c.fill(); }
    /* 뜯긴 진흙 조각: 모래층 속의 납작한 자주색 조각 */
    relief(c, function (m) { m.beginPath(); for (var q = 0; q < 9; q++) eAdd(m, w * (0.55 + R() * 0.22), h * (0.205 + R() * 0.06), u * (0.9 + R() * 1.4), u * (0.3 + R() * 0.35), (R() - 0.5) * 0.5); m.fill(); }, { fill: '#8b4f66', raise: true, d: u * 0.3, lit: '#d9a7b8', dark: '#2f1220', la: 0.5, da: 0.5 });
    /* 쐐기 모양 틈: 위가 넓고 아래로 좁아진다 */
    var xs = [0.08, 0.2, 0.31, 0.42, 0.53, 0.66, 0.8, 0.92], ds = [0.2, 0.3, 0.16, 0.37, 0.24, 0.43, 0.32, 0.18], tws = xs.map(function () { return w * (0.011 + R() * 0.012); }), ph = xs.map(function () { return R() * 6; });
    function wedge(m, x, y0, d, tw, ang, p) { var A = [], Bp = [], n = 10, ca = Math.cos(ang), sa = Math.sin(ang); for (var k = 0; k <= n; k++) { var t = k / n, wd = tw * Math.pow(1 - t, 0.85) + 0.3, cx = x + Math.sin(t * 5 + p) * tw * 0.3 + sa * d * t, cy = y0 + ca * d * t; A.push([cx - wd + Math.sin(k * 2.3 + p) * tw * 0.1, cy]); Bp.push([cx + wd + Math.sin(k * 1.7 + p) * tw * 0.1, cy]); } path(m, A.concat(Bp.reverse())); m.fill(); }
    function cracks(m) { xs.forEach(function (x, k) { wedge(m, w * x, h * 0.28, h * ds[k], tws[k], 0, ph[k]); if (k === 6) wedge(m, w * x + tws[k] * 0.2, h * 0.28 + h * ds[k] * 0.42, h * ds[k] * 0.5, tws[k] * 0.45, -0.45, 2); }); }
    relief(c, cracks, { fill: SAND, ftex: 0.55, cast: u * 0.45, ca: 0.35, cc: '#200a16', raise: true, d: u * 0.35, lit: '#fff3d8', dark: '#3b1f2c', la: 0.45, da: 0.55 });
    bedLine(c, m1, Math.max(0.6, u * 0.18), 'rgba(60,30,40,.25)');
    bedLine(c, m2, Math.max(0.8, u * 0.3), 'rgba(40,15,25,.45)', 'rgba(255,245,225,.3)');
    streaks(c, 0, h * 0.13, w, h * 0.7, Math.round(w / u * 0.5), '#2a1520', 0.16, R, u * 0.7);
    for (i = 0; i < 4; i++) lichen(c, R() * w, h * (0.14 + R() * 0.12), u * (0.8 + R()), ['#cdd5ad', '#ece8d6'], R);
    c.restore();
    /* 줄자: 가장 깊은 틈의 깊이를 잰다 */
    c.save(); c.translate(w * 0.395, h * 0.292); c.rotate(0.025); var tl = h * 0.36, tw = Math.max(2.5, u * 0.85);
    c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(u * 0.35, u * 0.35, tw, tl); c.fillStyle = '#f2c84b'; c.fillRect(0, 0, tw, tl); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(0, 0, tw * 0.3, tl);
    c.fillStyle = '#3a2e12'; for (i = 0; i <= 20; i++) c.fillRect(0, tl * i / 20, tw * (i % 5 ? 0.35 : 0.75), Math.max(0.5, u * 0.12)); c.restore();
    /* 발치 */
    bandPath(c, g1, [[-4, h + 2], [w + 4, h + 2]]); var bg = c.createLinearGradient(0, h * 0.86, 0, h); bg.addColorStop(0, '#8d8572'); bg.addColorStop(1, '#a29b86'); c.fillStyle = bg; c.fill(); tex(c, 'fine', 0, h * 0.85, w, h * 0.15, 0.4, 'overlay', 0.4, 0.4);
    for (i = 0; i < Math.round(w / u * 0.5); i++) shard(c, R() * w, h * (0.89 + R() * 0.09), u * (0.5 + R() * 0.9), R, pick(R, ['#7d4560', '#cdbb95', '#9a8f7a']));
    /* 지질 망치 */
    c.save(); c.translate(w * 0.6, h * 0.935); c.rotate(-0.2); c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(u * 0.3, u * 0.5, u * 7, u * 0.9); c.fillStyle = '#9b6b3e'; rrect(c, 0, 0, u * 7, u * 0.8, u * 0.3); c.fill(); c.fillStyle = '#5d6670'; rrect(c, u * 6.2, -u * 1.2, u * 1.1, u * 3.2, u * 0.25); c.fill(); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(u * 6.3, -u * 1.1, u * 0.3, u * 3); c.restore();
    finish(c, w, h);
  };

  /* 4. 석탑리 누룩바위: 층리와 절리로 나뉜 누룩 덩이 같은 사암, 그 아래 샘 */
  P.nuruk = function (c, w, h, R, u) {
    var i, k;
    sky(c, w, h, ['#8fc2e6', '#c4e0ee', '#eef4e6'], 0.32); glow(c, w * 0.12, h * 0.02, h * 0.6, '#fff1cc', 0.55);
    cloud(c, w * 0.7, h * 0.08, u * 4.5, R, 0.85); cloud(c, w * 0.25, h * 0.05, u * 3, R, 0.6);
    mountain(c, w, ridgePts(w, h * 0.23, h * 0.09, R, 1.2, 1), h * 0.82, '#6b9563', R, { trees: u * 0.45, ta: 0.26, tex: 0.3, mist: '#e2ebdf', ma: 0.3 });
    forest(c, -u * 5, w + u * 5, h * 0.17, h * 0.3, u * 4.2, LEAF.sum, R, 1.1, ['#d5e4dc', 0.3]);
    /* 바위 덩어리: 위가 둥근 언덕 모양. 층리(가로)와 절리(세로)로 누룩 덩이처럼 나뉜다 */
    var xL = w * 0.02, xR = w * 0.98, yB = h * 0.81, out = [[xL - w * 0.03, yB]];
    function topY(x) { var t = (x - xL) / (xR - xL) * 2 - 1; return h * (0.285 + 0.075 * Math.pow(Math.abs(t), 3)) + Math.sin(x / w * 23) * h * 0.004; }
    for (k = 0; k <= 48; k++) { var ox = xL + (xR - xL) * k / 48; out.push([ox, topY(ox)]); }
    out.push([xR + w * 0.03, yB]);
    poly(c, out, '#6e5230');
    var rows = 7, hs = [], tot = 0; for (k = 0; k < rows; k++) { hs.push(0.7 + R() * 0.6); tot += hs[k]; }
    var yTop = h * 0.282, span = yB - yTop, BC = ['#d0ac6a', '#c6a061', '#d8b97c', '#bf9655', '#cfae70', '#c9a466'], master = [0.11, 0.26, 0.4, 0.545, 0.69, 0.835], blocks = [], yy = yTop;
    /* 절리로 나뉜 덩이 기둥마다 조금씩 내려앉아 층의 경계가 절리에서 살짝 어긋나고, 풍화된 정도(색)도 다르다 */
    var colOff = [], colTone = []; for (k = 0; k <= master.length; k++) { colOff.push((R() - 0.5) * span * 0.03); colTone.push((R() - 0.5) * 0.12); }
    for (var r = 0; r < rows; r++) {
      /* 큰 절리는 여러 층을 위아래로 꿰뚫는다(벽돌처럼 엇갈리지 않는다). 한 층에만 있는 작은 절리는 드물다 */
      var rh = span * hs[r] / tot, js = master.map(function (m) { return w * (m + (R() - 0.5) * 0.016); }), kept;
      if (R() < 0.5) js.push(w * (0.05 + R() * 0.9));
      if (R() < 0.3) js.splice(1 + Math.floor(R() * 4), 1);
      js.push(-w * 0.05, w * 1.05); js.sort(function (a, b) { return a - b; });
      kept = [js[0]]; for (k = 1; k < js.length - 1; k++) if (js[k] - kept[kept.length - 1] >= w * 0.045 && js[js.length - 1] - js[k] >= w * 0.045) kept.push(js[k]); kept.push(js[js.length - 1]);
      for (k = 0; k < kept.length - 1; k++) { var cx0 = (kept[k] + kept[k + 1]) / 2, jy = (R() - 0.5) * rh * 0.06, ci = 0; while (ci < master.length && master[ci] * w < cx0) ci++; blocks.push([kept[k], yy + jy + colOff[ci], kept[k + 1] - kept[k], rh * (0.97 + R() * 0.05) - jy, rh * (cx0 > w * 0.62 ? 0.3 + R() * 0.12 : 0.12 + R() * 0.08), tone(pick(R, BC), colTone[ci]), r]); }
      yy += rh;
    }
    c.save(); path(c, out); c.clip();
    var gap = Math.max(0.8, u * 0.4);
    /* 틈은 깊숙이 들어가 있다: 틈 안쪽의 얼룩, 그리고 덩이가 오른쪽 아래로 드리운 그늘 */
    tex(c, 'fbm', 0, yTop - h * 0.02, w, span + h * 0.04, 0.5, 'multiply', 1.2, 1.2, R() * 256, R() * 256);
    /* 덩이 윤곽: 모서리가 둥근 네모(초타원)에 잔물결을 더해, 자로 그은 듯한 곧은 선을 없앤다 */
    blocks.forEach(function (b) {
      var bx = b[0] + gap, by = b[1] + gap, bw = b[2] - gap * 2, bh = b[3] - gap * 2, cx1 = bx + bw / 2, cy1 = by + bh / 2, p = 2 + 7 * (1 - Math.min(1, b[4] / (Math.min(bw, bh) * 0.5))), ph = R() * 6, ph2 = R() * 6, pts = [];
      for (var q = 0; q < 48; q++) { var a = q / 48 * TAU, ca = Math.cos(a), sa = Math.sin(a), j = 1 + (Math.sin(a * 5 + ph) + Math.sin(a * 11 + ph2) * 0.5) * 0.018; pts.push([cx1 + (ca < 0 ? -1 : 1) * Math.pow(Math.abs(ca), 2 / p) * bw / 2 * j, cy1 + (sa < 0 ? -1 : 1) * Math.pow(Math.abs(sa), 2 / p) * bh / 2 * j]); }
      b.push(pts);
    });
    c.fillStyle = 'rgba(28,16,4,.55)'; blocks.forEach(function (b) { path(c, b[7].map(function (p) { return [p[0] + u * 0.45, p[1] + u * 0.6]; })); c.fill(); });
    blocks.forEach(function (b) { var bx = b[0] + gap, by = b[1] + gap, bw = b[2] - gap * 2, bh = b[3] - gap * 2, g = c.createRadialGradient(bx + bw * 0.3, by + bh * 0.28, Math.min(bw, bh) * 0.08, bx + bw * 0.5, by + bh * 0.55, Math.max(bw, bh) * 0.8); g.addColorStop(0, tone(b[5], 0.22)); g.addColorStop(0.55, b[5]); g.addColorStop(1, tone(b[5], -0.3)); path(c, b[7]); c.fillStyle = g; c.fill(); });
    rockTex(c, 0, yTop - h * 0.02, w, span + h * 0.04, R, 0.36, 0.4, 0.2);
    /* 사층리: 층 안에서 비스듬히 휘어 내려 아래 경계에 접하는 가는 줄 */
    blocks.forEach(function (b) {
      var cx0 = b[0] + b[2] / 2; if (b[6] < 1 || b[6] > 4 || cx0 < w * 0.22 || cx0 > w * 0.6) return;
      c.save(); path(c, b[7]); c.clip(); c.strokeStyle = 'rgba(105,68,24,.32)'; c.lineWidth = Math.max(0.5, u * 0.14);
      var sp = Math.max(3, u * 1.5); for (var q = -3; q < b[2] / sp + 1; q++) { var sx0 = b[0] + q * sp; c.beginPath(); c.moveTo(sx0, b[1]); c.bezierCurveTo(sx0 + b[3] * 0.35, b[1] + b[3] * 0.5, sx0 + b[3] * 0.6, b[1] + b[3] * 0.95, sx0 + b[3] * 1.3, b[1] + b[3]); c.stroke(); }
      c.restore();
    });
    /* 벌집처럼 파인 풍화 구멍(타포니) */
    relief(c, function (m) { m.beginPath(); for (var q = 0; q < 6; q++) { var tx = w * (0.08 + R() * 0.84), ty = yTop + span * (0.15 + R() * 0.75); for (var z = 0; z < 7; z++) { var rr = u * (0.35 + R() * 0.5); eAdd(m, tx + (R() - 0.5) * u * 5, ty + (R() - 0.5) * u * 3, rr, rr * 0.75, 0); } } m.fill(); }, { fill: '#6a4a26', fa: 0.7, d: u * 0.3, dark: '#2a1a08', lit: '#f6e2b8', da: 0.55, la: 0.45 });
    /* 모래 알갱이, 철분 얼룩, 틈의 이끼와 풀 */
    specks(c, 0, yTop, w, span, Math.min(2200, Math.round(w * span / (u * u) * 0.3)), ['rgba(255,248,225,.5)', 'rgba(95,60,20,.35)', 'rgba(255,255,255,.35)'], R, Math.max(0.35, u * 0.11));
    streaks(c, 0, yTop, w, span, Math.round(w / u * 0.45), '#7a4a16', 0.22, R, u * 0.8);
    blocks.forEach(function (b) { if (R() < 0.3) grass(c, b[0] + b[2] * 0.2, b[0] + b[2] * 0.5, b[1] + b[3] - gap * 0.5, u * 1.4, 6, ['#567a34', '#7a9c48'], R, Math.max(0.4, u * 0.14)); });
    var lg = c.createLinearGradient(0, yTop, w, yB); lg.addColorStop(0, 'rgba(255,246,220,.4)'); lg.addColorStop(0.5, 'rgba(128,128,128,0)'); lg.addColorStop(1, 'rgba(40,20,0,.42)'); c.save(); c.globalCompositeOperation = 'soft-light'; c.fillStyle = lg; c.fillRect(0, yTop - h * 0.05, w, span + h * 0.06); c.restore();
    var sg2 = c.createLinearGradient(0, yB - h * 0.08, 0, yB); sg2.addColorStop(0, 'rgba(30,18,6,0)'); sg2.addColorStop(1, 'rgba(30,18,6,.35)'); c.fillStyle = sg2; c.fillRect(0, yB - h * 0.08, w, h * 0.08);
    c.restore();
    c.strokeStyle = 'rgba(255,245,215,.45)'; c.lineWidth = Math.max(0.8, u * 0.3); path(c, out.slice(1, out.length - 1).map(function (p) { return [p[0], p[1] + u * 0.2]; }), true); c.stroke();
    grass(c, w * 0.05, w * 0.95, h * 0.3, u * 1.6, Math.round(w / u * 1.2), ['#567a34', '#7a9c48', '#99b45c'], R, Math.max(0.4, u * 0.15));
    /* 아래의 검은 셰일과 땅 */
    var sh0 = edge(-4, w + 4, yB - h * 0.004, h * 0.003, R, 30, 7), sh1 = edge(-4, w + 4, h * 0.85, h * 0.004, R, 30, 5);
    bandPath(c, sh0, sh1); c.fillStyle = '#4b4740'; c.fill(); c.save(); bandPath(c, sh0, sh1); c.clip(); tex(c, 'fbm', 0, yB - h * 0.01, w, h * 0.06, 0.4, 'soft-light', 5, 0.15); lamin(c, sh0, sh1, 5, 'rgba(255,255,255,.12)', 'rgba(0,0,0,.25)', Math.max(0.5, u * 0.12)); c.restore();
    var gg = c.createLinearGradient(0, h * 0.85, 0, h); gg.addColorStop(0, '#7f9160'); gg.addColorStop(1, '#94a56c'); bandPath(c, sh1, [[-4, h + 2], [w + 4, h + 2]]); c.fillStyle = gg; c.fill(); tex(c, 'fbm', 0, h * 0.85, w, h * 0.15, 0.35, 'overlay', 0.8, 0.5);
    forest(c, -u * 4, w * 0.07, h * 0.68, h * 0.86, u * 2.8, LEAF.sum, R, 0.9); forest(c, w * 0.93, w + u * 4, h * 0.66, h * 0.86, u * 2.8, LEAF.deep, R, 0.9);
    grass(c, 0, w, h * 0.87, u * 2.2, Math.round(w / u * 3), ['#55773a', '#79994b', '#a5b96a'], R, Math.max(0.5, u * 0.18));
    /* 바위 밑 샘: 이끼 낀 돌이 둘러싼 작은 웅덩이 */
    var sx = w * 0.3, sy = h * 0.835, srx = w * 0.075, sry = h * 0.026, ring = [];
    for (k = 0; k < 14; k++) { if (R() < 0.25) continue; var a = k / 14 * TAU + (R() - 0.5) * 0.3; ring.push([sx + Math.cos(a) * srx * 1.12, sy + Math.sin(a) * sry * 1.3, Math.sin(a), u * (0.8 + R() * 1.1)]); }
    function stone(q) { pebble(c, q[0], q[1], q[3], q[3] * 0.68, (R() - 0.5) * 0.6, pick(R, ['#8a8778', '#9c998a', '#76766c']), 'rgba(0,0,0,.3)'); c.fillStyle = 'rgba(96,130,58,.55)'; c.beginPath(); c.ellipse(q[0] - q[3] * 0.15, q[1] - q[3] * 0.4, q[3] * 0.6, q[3] * 0.22, 0, 0, TAU); c.fill(); }
    ring.filter(function (q) { return q[2] < 0; }).forEach(stone);
    var gw = c.createRadialGradient(sx - srx * 0.3, sy - sry * 0.4, 1, sx, sy, srx); gw.addColorStop(0, '#d6ebf0'); gw.addColorStop(0.45, '#7fb0c4'); gw.addColorStop(1, '#2a5263'); ell(c, sx, sy, srx, sry, 0, gw);
    c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = Math.max(0.5, u * 0.2); c.beginPath(); c.ellipse(sx - srx * 0.2, sy - sry * 0.2, srx * 0.5, sry * 0.35, 0, Math.PI * 1.1, Math.PI * 1.6); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.ellipse(sx + srx * 0.25, sy + sry * 0.15, srx * 0.22, sry * 0.25, 0, 0, TAU); c.stroke();
    ring.filter(function (q) { return q[2] >= 0; }).forEach(stone);
    grass(c, sx - srx * 1.4, sx - srx * 0.9, sy + sry, u * 3, 9, ['#4f7434', '#77984a'], R, Math.max(0.5, u * 0.2));
    /* 안내판 */
    c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(w * 0.88 + u * 0.5, h * 0.92, u * 5, u * 0.8);
    c.fillStyle = '#6b4b30'; c.fillRect(w * 0.88 + u * 0.6, h * 0.83, u * 0.6, h * 0.09); c.fillRect(w * 0.88 + u * 3.8, h * 0.83, u * 0.6, h * 0.09);
    c.fillStyle = '#8a6440'; rrect(c, w * 0.88, h * 0.8, u * 5, h * 0.05, u * 0.3); c.fill(); c.fillStyle = '#efe6cf'; rrect(c, w * 0.88 + u * 0.4, h * 0.8 + u * 0.4, u * 4.2, h * 0.05 - u * 0.8, u * 0.2); c.fill();
    finish(c, w, h);
  };

  /* 5. 치선리 베틀바위: 숲 위로 솟은 검은 돌기둥(층리와 절리) */
  function pillar(c, bx, by, pw, ph, rot, R, u) {
    c.save(); c.translate(bx, by); c.rotate(rot);
    var sd = pw * 0.3, n = 14, L = [], Rr = [], k;
    for (k = 0; k <= n; k++) { var t = k / n; L.push([-pw / 2 + (R() - 0.5) * pw * 0.08, -ph * t]); Rr.push([pw / 2 - sd + (R() - 0.5) * pw * 0.06, -ph * t]); }
    var tp = []; for (k = 1; k < 5; k++) tp.push([L[n][0] + (Rr[n][0] - L[n][0]) * k / 5, -ph * (1 + (R() - 0.3) * 0.06)]);
    var front = L.concat(tp, Rr.slice().reverse());
    var side = Rr.concat(Rr.slice().reverse().map(function (p, i) { return [p[0] + sd * (0.88 + (i % 3) * 0.05), p[1] - sd * 0.35]; }));
    /* 층리: 두께가 고르지 않은 층 */
    var beds = [], yb = 0; for (;;) { yb += ph * (0.035 + R() * 0.065) * (R() < 0.15 ? 1.8 : 1); if (yb > ph * 0.96) break; beds.push(-yb); }
    c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(pw * 0.15, 0, pw * 0.9, pw * 0.16, 0, 0, TAU); c.fill();
    var sg = c.createLinearGradient(0, -ph, 0, 0); sg.addColorStop(0, '#2c3034'); sg.addColorStop(1, '#1c1f22'); poly(c, side, sg);
    var fg = c.createLinearGradient(-pw / 2, 0, pw / 2 - sd, 0); fg.addColorStop(0, '#60656b'); fg.addColorStop(0.45, '#4d5258'); fg.addColorStop(1, '#3b3f44'); poly(c, front, fg);
    c.save(); path(c, front); c.clip(); rockTex(c, -pw, -ph * 1.1, pw * 2, ph * 1.2, R, 0.3, 0.35, 0.35);
    var vg = c.createLinearGradient(0, -ph, 0, 0); vg.addColorStop(0, 'rgba(255,250,235,.1)'); vg.addColorStop(1, 'rgba(0,0,0,.18)'); c.fillStyle = vg; c.fillRect(-pw, -ph * 1.1, pw * 2, ph * 1.1);
    beds.forEach(function (yy, i) { var tl = (R() - 0.5) * pw * 0.05, pts = []; for (var q = 0; q <= 6; q++) pts.push([-pw * 0.6 + pw * 1.2 * q / 6, yy + tl * (q / 3 - 1) + (R() - 0.5) * pw * 0.012]); bedLine(c, pts, Math.max(0.6, u * (i % 3 ? 0.15 : 0.26)), 'rgba(10,12,14,.55)', 'rgba(255,255,255,.12)'); });
    c.strokeStyle = 'rgba(8,10,12,.6)'; c.lineWidth = Math.max(0.8, u * 0.3); c.beginPath(); var jx = -pw * 0.1 + R() * pw * 0.3; c.moveTo(jx, -ph * 1.05); for (k = 1; k <= 8; k++) c.lineTo(jx + (R() - 0.5) * pw * 0.1, -ph + ph * k / 8); c.stroke();
    for (k = 0; k < 2; k++) lichen(c, (R() - 0.5) * pw * 0.5, -ph * (0.3 + R() * 0.6), u * (0.5 + R() * 0.6), ['#b7c0a4', '#d4d8c2'], R);
    streaks(c, -pw / 2, -ph, pw, ph, 5, '#e1e4e6', 0.1, R, u * 0.6);
    c.restore();
    c.save(); path(c, side); c.clip(); beds.forEach(function (yy) { c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = Math.max(0.5, u * 0.14); c.beginPath(); c.moveTo(pw / 2 - sd, yy); c.lineTo(pw / 2 + sd, yy - sd * 0.35); c.stroke(); }); c.restore();
    c.strokeStyle = 'rgba(255,255,255,.22)'; c.lineWidth = Math.max(0.6, u * 0.22); path(c, L, true); c.stroke();
    for (k = 0; k < 2; k++) { var yl = beds[Math.floor(R() * beds.length)]; if (yl != null) grass(c, -pw * 0.45, -pw * 0.05, yl + u * 0.3, u * 1.5, 6, ['#4f7434', '#77984a'], R, Math.max(0.4, u * 0.15)); }
    c.restore();
  }
  P.pillars = function (c, w, h, R, u) {
    var i;
    sky(c, w, h, ['#9ccbe8', '#cfe5ef', '#eef3e6'], 0.45); glow(c, w * 0.15, h * 0.05, h * 0.6, '#fff4d6', 0.5);
    cloud(c, w * 0.78, h * 0.1, u * 4, R, 0.8); cloud(c, w * 0.12, h * 0.16, u * 3, R, 0.6);
    mountain(c, w, ridgePts(w, h * 0.3, h * 0.09, R, 1, 0.8), h * 0.45, '#9db6c3', R, { mist: '#e6eee9', ma: 0.6, tex: 0.25 });
    mountain(c, w, ridgePts(w, h * 0.37, h * 0.08, R, 1.4, 1), h * 0.5, '#759a86', R, { mist: '#e2eae1', ma: 0.5, trees: u * 0.32, ta: 0.2 });
    mountain(c, w, ridgePts(w, h * 0.46, h * 0.12, R, 0.9, 1), h * 0.9, '#4a7a4b', R, { trees: u * 0.6, ta: 0.28, tex: 0.35, mist: '#dbe6d6', ma: 0.15, mb: 0.2 });
    forest(c, -u * 4, w + u * 4, h * 0.44, h * 0.62, u * 3.3, LEAF.sum, R, 1.3, ['#d8e5da', 0.35]);
    /* 관찰 포인트에 맞춘 배치: x 0.47 근처는 기둥 사이의 세로 틈, (0.62, 0.4)는 기울어진 기둥. 기울기는 화면 비율에 맞춰 정한다 */
    var tilt = Math.min(0.2, Math.atan(0.1 * w / (0.5 * h))), p3w = w * 0.09;
    pillar(c, w * 0.3, h * 0.7, w * 0.06, h * 0.36, 0, R, u);
    pillar(c, w * 0.395, h * 0.7, w * 0.1, h * 0.5, 0.02, R, u);
    pillar(c, w * 0.52, h * 0.7, w * 0.065, h * 0.46, -0.03, R, u);
    pillar(c, w * 0.63 + p3w * 0.16 - h * 0.28 * Math.tan(tilt), h * 0.68, p3w, h * 0.5, tilt, R, u);
    forest(c, -u * 4, w + u * 4, h * 0.64, h * 0.8, u * 3.9, LEAF.deep, R, 1.2);
    /* 떨어진 돌덩이: 기둥에서 떨어져 나온 모난 바위 */
    var bl = []; for (i = 0; i < 9; i++) bl.push([w * (0.42 + R() * 0.28), h * (0.78 + R() * 0.09), u * (1.8 + R() * 2.4)]);
    bl.sort(function (a, b) { return a[1] - b[1]; }).forEach(function (b) { shard(c, b[0], b[1], b[2], R, pick(R, ['#4b5057', '#555b62', '#41464c', '#5c6066'])); grass(c, b[0] - b[2], b[0] + b[2], b[1] + b[2] * 0.6, u * 1.6, 6, ['#4e7434', '#6f9445'], R, Math.max(0.4, u * 0.15)); });
    var gg = c.createLinearGradient(0, h * 0.88, 0, h); gg.addColorStop(0, '#6f8f52'); gg.addColorStop(1, '#86a066'); c.fillStyle = gg; c.fillRect(0, h * 0.885, w, h * 0.12);
    grass(c, 0, w, h * 0.9, u * 2.6, Math.round(w / u * 3), ['#4e7434', '#6f9445', '#9db766'], R, Math.max(0.5, u * 0.18));
    finish(c, w, h);
  };

  /* 6. 점곡퇴적층: 강이 깎은 검은 셰일 절벽. 평평한 층, 휘고 끊긴 모래층, 물가의 굴 */
  P.cliff = function (c, w, h, R, u) {
    var i;
    sky(c, w, h, ['#98c6e5', '#d6e9ee'], 0.22);
    cloud(c, w * 0.85, h * 0.06, u * 3.4, R, 0.75);
    var wl = h * 0.745, topE = edge(-4, w + 4, h * 0.19, h * 0.01, R, 30, 8), bnds = [topE], cols = [], y = h * 0.19;
    while (y < wl) { y += h * (0.007 + R() * 0.014) * (R() < 0.15 ? 2.4 : 1); bnds.push(edge(-4, w + 4, Math.min(y, wl + h * 0.01), h * 0.0025, R, 30, 5)); cols.push(R() < 0.17 ? pick(R, ['#8a8574', '#9a9381', '#7d7969']) : pick(R, ['#3a3f46', '#444950', '#30353b', '#4d5259', '#383c42'])); }
    for (i = 0; i < cols.length; i++) { bandPath(c, bnds[i], bnds[i + 1]); c.fillStyle = cols[i]; c.fill(); }
    c.save(); bandPath(c, topE, [[-4, wl + 2], [w + 4, wl + 2]]); c.clip();
    rockTex(c, 0, h * 0.18, w, h * 0.58, R, 0.45, 0.35, 0.4);
    for (i = 0; i < cols.length; i++) if (cols[i].charAt(1) > '6') bedLine(c, bnds[i], Math.max(0.5, u * 0.16), 'rgba(255,250,235,.28)');
    var lg = c.createLinearGradient(0, h * 0.19, w, wl); lg.addColorStop(0, 'rgba(255,245,225,.28)'); lg.addColorStop(1, 'rgba(0,0,0,.3)'); c.save(); c.globalCompositeOperation = 'soft-light'; c.fillStyle = lg; c.fillRect(0, h * 0.18, w, wl); c.restore();
    /* 휘고 끊긴 모래층: 무른 진흙 위에서 미끄러지며 구불구불해지고 렌즈처럼 끊어졌다 */
    /* 한 장의 모래층이 늘어나며 굵은 마디(렌즈)와 가늘게 조여진 목으로 나뉘고, 한 곳은 아예 끊어졌다 */
    var bud = [[0.488, 0.05], [0.6, 0.055], [0.716, 0.05], [0.8, 0.032]];
    [[0.43, 0.655], [0.668, 0.835]].forEach(function (sg) {
      var A = [], B = [], k, n = 60;
      for (k = 0; k <= n; k++) {
        var x = w * (sg[0] + (sg[1] - sg[0]) * k / n), fx = x / w, th = 0.0018, edgeF = Math.min(1, (fx - sg[0]) / 0.012, (sg[1] - fx) / 0.012);
        bud.forEach(function (b) { var d = (fx - b[0]) / b[1]; if (Math.abs(d) < 1) th = Math.max(th, 0.022 * Math.pow(1 - d * d, 0.8)); });
        var yy = h * (0.478 + Math.sin(fx * 18) * 0.004 + Math.sin(fx * 55) * 0.0012); th = h * th * Math.max(0.15, edgeF);
        A.push([x, yy - th / 2]); B.push([x, yy + th / 2]);
      }
      bedLine(c, shift(A, -u * 0.6), Math.max(0.5, u * 0.14), 'rgba(10,12,14,.4)'); bedLine(c, shift(B, u * 0.6), Math.max(0.5, u * 0.14), 'rgba(10,12,14,.4)');
      bandPath(c, A, B); c.fillStyle = '#9d9580'; c.fill();
      c.save(); bandPath(c, A, B); c.clip(); rockTex(c, w * sg[0], h * 0.44, w * (sg[1] - sg[0]), h * 0.08, R, 0.4, 0.45); lamin(c, A, B, 4, 'rgba(255,250,235,.2)', 'rgba(60,50,30,.25)', Math.max(0.4, u * 0.1)); c.restore();
      bedLine(c, A, Math.max(0.5, u * 0.15), 'rgba(255,250,230,.45)'); bedLine(c, B, Math.max(0.5, u * 0.18), 'rgba(10,10,10,.5)');
    });
    streaks(c, 0, h * 0.19, w, h * 0.55, Math.round(w / u * 0.45), '#111417', 0.2, R, u * 0.7);
    streaks(c, 0, h * 0.25, w, h * 0.45, Math.round(w / u * 0.2), '#e8e6dc', 0.1, R, u * 0.6);
    for (i = 0; i < 9; i++) { var my = bnds[1 + Math.floor(R() * (bnds.length - 3))][0][1], gx0 = R() * w; grass(c, gx0, gx0 + u * 3, my + u * 0.3, u * 1.5, 7, ['#4f7a39', '#6f9a49', '#89a95a'], R, Math.max(0.4, u * 0.14)); }
    /* 물가의 굴 */
    var caveP = function (m) { m.beginPath(); m.moveTo(w * 0.226, wl + 2); m.bezierCurveTo(w * 0.232, h * 0.7, w * 0.246, h * 0.672, w * 0.276, h * 0.664); m.lineTo(w * 0.29, h * 0.667); m.bezierCurveTo(w * 0.318, h * 0.657, w * 0.352, h * 0.668, w * 0.36, h * 0.69); m.lineTo(w * 0.368, h * 0.708); m.quadraticCurveTo(w * 0.374, h * 0.73, w * 0.382, wl + 2); m.closePath(); };
    relief(c, function (m) { caveP(m); m.fill(); }, { fill: '#15191d', d: u * 0.9, dark: '#000000', lit: '#7c838b', da: 0.5, la: 0.4, soft: true });
    c.save(); caveP(c); c.clip(); var cvg = c.createRadialGradient(w * 0.3, wl, 0, w * 0.3, wl, w * 0.07); cvg.addColorStop(0, 'rgba(0,0,0,.85)'); cvg.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = cvg; c.fillRect(w * 0.2, h * 0.64, w * 0.2, h * 0.12); c.restore();
    c.restore();
    /* 절벽 위의 숲(오른쪽은 하늘이 트여 왜가리가 보인다) */
    forest(c, -u * 5, w * 0.64, -u * 4, h * 0.185, u * 5.2, LEAF.sum, R, 1.2, ['#d5e6e4', 0.25]);
    forest(c, w * 0.58, w + u * 5, h * 0.16, h * 0.205, u * 3.2, LEAF.deep, R, 1);
    for (i = 0; i < 5; i++) { var hx0 = R() * w, hy0 = h * 0.195; crown(c, hx0, hy0, u * 1.3, LEAF.sum, R); crown(c, hx0 + u * 1.6, hy0 + u * 0.5, u * 1, LEAF.sum, R); grass(c, hx0 - u * 2, hx0 + u * 3, hy0 + u * 1.2, u * 1.6, 8, ['#4f7a39', '#6f9a49'], R, Math.max(0.4, u * 0.14)); }
    /* 날아가는 왜가리: 목을 S자로 접고 다리는 뒤로 뻗는다 */
    c.save(); c.translate(w * 0.8, h * 0.15); var s = u * 4.3; c.lineCap = c.lineJoin = 'round';
    c.fillStyle = '#6f7d88'; c.beginPath(); c.moveTo(-s * 0.2, -s * 0.05); c.quadraticCurveTo(-s * 0.55, -s * 0.85, -s * 1.25, -s * 0.72); c.quadraticCurveTo(-s * 0.7, -s * 0.38, -s * 0.05, s * 0.06); c.closePath(); c.fill();
    c.fillStyle = '#9aa7b1'; c.beginPath(); c.moveTo(-s * 0.1, 0); c.quadraticCurveTo(s * 0.18, -s * 0.95, s * 0.92, -s * 0.84); c.quadraticCurveTo(s * 0.42, -s * 0.36, s * 0.26, s * 0.05); c.closePath(); c.fill();
    c.fillStyle = '#3e4750'; c.beginPath(); c.moveTo(s * 0.55, -s * 0.88); c.quadraticCurveTo(s * 0.78, -s * 0.9, s * 0.92, -s * 0.84); c.quadraticCurveTo(s * 0.7, -s * 0.7, s * 0.5, -s * 0.62); c.closePath(); c.fill();
    c.fillStyle = '#c3cbd1'; c.beginPath(); c.ellipse(0, s * 0.05, s * 0.46, s * 0.16, -0.08, 0, TAU); c.fill();
    c.strokeStyle = '#dde2e6'; c.lineWidth = s * 0.12; c.beginPath(); c.moveTo(s * 0.35, 0); c.quadraticCurveTo(s * 0.64, -s * 0.06, s * 0.56, s * 0.12); c.quadraticCurveTo(s * 0.5, s * 0.22, s * 0.72, s * 0.18); c.stroke();
    ell(c, s * 0.78, s * 0.17, s * 0.09, s * 0.07, 0, '#e6eaed'); c.strokeStyle = '#e2b13c'; c.lineWidth = s * 0.05; c.beginPath(); c.moveTo(s * 0.84, s * 0.18); c.lineTo(s * 1.08, s * 0.22); c.stroke();
    c.strokeStyle = '#1f2326'; c.lineWidth = s * 0.03; c.beginPath(); c.moveTo(s * 0.74, s * 0.13); c.lineTo(s * 0.6, s * 0.1); c.stroke();
    c.strokeStyle = '#6b5a3a'; c.lineWidth = s * 0.05; c.beginPath(); c.moveTo(-s * 0.4, s * 0.08); c.lineTo(-s * 1.0, s * 0.17); c.stroke(); c.restore();
    /* 강: 절벽이 비치고 물결에 흔들린다 */
    lake(c, w, wl, h, { tint: '#5d8fa3', deep: '#244b5c', ref: 0.62, wob: u * 0.4, seed: 21 });
    /* 물 위로 드러난 둥근 바위: 물에 잠긴 아랫부분은 보이지 않고, 둘레에 물살이 인다 */
    for (i = 0; i < 6; i++) { var rx = w * (0.06 + R() * 0.88), ry = wl + h * (0.025 + R() * 0.16), rr = u * (1.2 + R() * 1.8) * (0.7 + (ry - wl) / (h - wl)), col = pick(R, ['#4a4f55', '#565b60', '#3f4449']);
      c.fillStyle = 'rgba(8,24,32,.4)'; c.beginPath(); c.ellipse(rx + rr * 0.1, ry + rr * 0.12, rr * 1.05, rr * 0.3, 0, 0, Math.PI); c.fill();
      var bg2 = c.createRadialGradient(rx - rr * 0.35, ry - rr * 0.55, rr * 0.08, rx, ry - rr * 0.2, rr * 1.15); bg2.addColorStop(0, tone(col, 0.32)); bg2.addColorStop(0.6, col); bg2.addColorStop(1, tone(col, -0.4)); c.fillStyle = bg2; c.beginPath(); c.ellipse(rx, ry, rr, rr * 0.62, 0, Math.PI, TAU); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = Math.max(0.5, u * 0.18); c.beginPath(); c.ellipse(rx, ry, rr * 1.15, rr * 0.2, 0, 0.1, Math.PI - 0.1); c.stroke(); }
    finish(c, w, h, { warm: 0.3 });
  };

  /* 7. 제오리 공룡발자국: 기울어진 붉은 암반 위의 보행렬, 물결자국, 밝은 암맥 */
  P.slab = function (c, w, h, R, u) {
    var i;
    sky(c, w, h, ['#8fc1e4', '#c4dfee', '#eef3e8'], 0.36); glow(c, w * 0.08, 0, h * 0.75, '#fff2cf', 0.55);
    cloud(c, w * 0.2, h * 0.1, u * 4.2, R, 0.85); cloud(c, w * 0.48, h * 0.05, u * 2.6, R, 0.6);
    mountain(c, w, ridgePts(w, h * 0.27, h * 0.09, R, 1.1, 0.8), h * 0.4, '#8fb0b9', R, { mist: '#e6eee9', ma: 0.5, tex: 0.25 });
    forest(c, w * 0.42, w + u * 5, -u * 4, h * 0.24, u * 5, LEAF.sum, R, 1.1, ['#d7e6e4', 0.25]);
    var A = [0, h * 0.34], B = [w, h * 0.16], C = [w, h * 0.86], Dd = [0, h * 0.86], slab = [A, B, C, Dd];
    path(c, [[0, h * 0.3], [w, h * 0.12], [w, h * 0.19], [0, h * 0.37]]); c.fillStyle = '#5f5136'; c.fill();
    var g = c.createLinearGradient(0, h * 0.2, w * 0.35, h * 0.95); g.addColorStop(0, '#d6aa84'); g.addColorStop(0.5, '#c39370'); g.addColorStop(1, '#a57a5c'); path(c, slab); c.fillStyle = g; c.fill();
    c.save(); path(c, slab); c.clip();
    rockTex(c, 0, h * 0.1, w, h * 0.8, R, 0.3, 0.38);
    tex(c, 'fbm', 0, h * 0.1, w, h * 0.8, 0.1, 'multiply', 3, 3, R() * 256, R() * 256);
    /* 층면의 얕은 계단 */
    for (i = 1; i < 7; i++) { var ya = h * (0.34 + i * 0.075), yb = h * (0.16 + i * 0.085), pts = []; for (var s2 = 0; s2 <= 20; s2++) { var t = s2 / 20; pts.push([w * t, ya + (yb - ya) * t + Math.sin(t * 9 + i) * h * 0.004]); } bedLine(c, pts, Math.max(0.6, u * 0.2), 'rgba(80,45,30,.32)', 'rgba(255,236,212,.28)'); }
    /* 가는 금 */
    relief(c, function (m) { m.lineWidth = Math.max(0.6, u * 0.16); m.lineCap = 'round'; for (var q = 0; q < 16; q++) { var x = R() * w, y = h * (0.25 + R() * 0.6); m.beginPath(); m.moveTo(x, y); for (var k = 0; k < 6; k++) { x += (R() - 0.3) * u * 4; y += (R() - 0.5) * u * 3; m.lineTo(x, y); } m.stroke(); } }, { fill: '#5a3a2a', fa: 0.55, d: u * 0.22, dark: '#2a160d', lit: '#f6dcc0', da: 0.4, la: 0.3 });
    /* 밝은 띠(암맥): 마그마가 틈을 따라 들어와 굳었다 */
    var dk = [[w * 0.76, h * 0.86], [w * 0.8, h * 0.86], [w * 0.9, h * 0.16], [w * 0.86, h * 0.16]];
    relief(c, function (m) { path(m, dk); m.fill(); }, { fill: '#e4d9c7', cast: u * 0.5, ca: 0.3, after: function () { c.save(); path(c, dk); c.clip(); rockTex(c, w * 0.74, h * 0.14, w * 0.18, h * 0.74, R, 0.35, 0.4); c.restore(); }, raise: true, d: u * 0.45, lit: '#fffaf0', dark: '#5a4636', la: 0.6, da: 0.5 });
    /* 물결자국:얕은 물이 남긴 나란한 잔물결 마루(가장자리는 점점 흐려진다) */
    relief(c, function (m) { m.lineCap = 'round'; m.lineWidth = Math.max(1, u * 0.7); for (var q = 0; q < 12; q++) { var e0 = 0.05 + R() * 0.15, e1 = 0.8 + R() * 0.2; if (q === 0 || q === 11) { e0 += 0.2; e1 -= 0.2; } m.beginPath(); for (var k = 0; k <= 28; k++) { var t = e0 + (e1 - e0) * k / 28, x = w * (0.1 + t * 0.28), y = h * (0.688 + q * 0.0115) - t * h * 0.045 + Math.sin(t * 16 + q * 0.7) * h * 0.003; if (k) m.lineTo(x, y); else m.moveTo(x, y); } m.stroke(); } }, { raise: true, soft: true, d: u * 0.4, lit: '#fbe3c6', dark: '#5b3622', la: 0.6, da: 0.55, fill: '#c99a76', fa: 0.35 });
    /* 보행렬: 용각류 둘, 조각류 하나, 수각류 하나 */
    var tw = [['sauro', 0.14, 0.62, 0.5, 0.44, 7, 2.2, 2.3], ['sauro', 0.2, 0.52, 0.46, 0.36, 6, 1.85, 2], ['ornitho', 0.5, 0.56, 0.7, 0.38, 7, 1.6, 1.05], ['thero', 0.38, 0.78, 0.64, 0.6, 8, 1.8, 0.95]];
    relief(c, function (m) { tw.forEach(function (t) { trackway(m, t[0], w * t[1], h * t[2], w * t[3], h * t[4], t[5], u * t[6], u * t[7], '#000'); }); }, { fill: '#6b4230', fa: 0.6, d: u * 0.55, dark: '#2a1509', lit: '#f7dcc0', da: 0.6, la: 0.5, soft: true });
    /* 빗물이 고인 발자국 두 개 */
    var st = steps(w * 0.14, h * 0.62, w * 0.5, h * 0.44, 7, u * 2.3);
    [2, 5].forEach(function (k) { var p = st[k], s = u * 2.2, wg = c.createLinearGradient(p[0] - s, p[1] - s, p[0] + s, p[1] + s); wg.addColorStop(0, '#cfe1e8'); wg.addColorStop(0.5, '#8fb2c4'); wg.addColorStop(1, '#5a8094'); c.save(); c.globalAlpha = 0.75; foot(c, 'sauro', p[0] + s * 0.06, p[1] + s * 0.08, s * 0.78, p[2], wg); c.restore(); c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = Math.max(0.5, u * 0.15); c.beginPath(); c.ellipse(p[0] - s * 0.15, p[1] - s * 0.2, s * 0.3, s * 0.12, p[2], 0, Math.PI); c.stroke(); });
    for (i = 0; i < 6; i++) lichen(c, R() * w * 0.75, h * (0.3 + R() * 0.5), u * (0.6 + R() * 1.1), ['#d9dcc0', '#c4ccaa', '#e9e1cc', '#d2a660'], R);
    streaks(c, 0, h * 0.15, w, h * 0.7, Math.round(w / u * 0.4), '#3a2114', 0.15, R, u * 0.6);
    c.restore();
    c.strokeStyle = 'rgba(255,240,220,.5)'; c.lineWidth = Math.max(0.6, u * 0.25); c.beginPath(); c.moveTo(A[0], A[1]); c.lineTo(B[0], B[1]); c.stroke();
    for (i = 0; i < 12; i++) { var gx = R() * w, gy = h * (0.34 - gx / w * 0.18); grass(c, gx - u * 3, gx + u * 3, gy, u * 2, 10, ['#4d7a36', '#6d9a45', '#99b55c'], R, Math.max(0.5, u * 0.16)); }
    /* 보호 구조물(철골) */
    c.save(); c.globalAlpha = 0.8; c.lineCap = 'round';
    for (i = 0; i < 5; i++) { var tx = w * (0.08 + i * 0.21), ty = h * (0.3 - (tx / w) * 0.2); c.strokeStyle = 'rgba(0,0,0,.22)'; c.lineWidth = Math.max(1.5, u * 0.5); c.beginPath(); c.moveTo(tx + u * 0.6, ty); c.lineTo(tx + w * 0.02 + u * 0.6, h * 0.88); c.stroke(); var pg = c.createLinearGradient(tx - u, 0, tx + u, 0); pg.addColorStop(0, '#c1cad2'); pg.addColorStop(1, '#6f7a84'); c.strokeStyle = pg; c.lineWidth = Math.max(1.2, u * 0.4); c.beginPath(); c.moveTo(tx, ty); c.lineTo(tx + w * 0.02, h * 0.88); c.stroke(); }
    c.strokeStyle = '#8b97a3'; c.lineWidth = Math.max(2, u * 0.6); c.beginPath(); c.moveTo(0, h * 0.3); c.lineTo(w, h * 0.1); c.stroke(); c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = Math.max(0.6, u * 0.18); c.beginPath(); c.moveTo(0, h * 0.297); c.lineTo(w, h * 0.097); c.stroke(); c.restore();
    /* 울타리와 도로 */
    c.fillStyle = '#4a5157'; c.fillRect(0, h * 0.838, w, Math.max(1.5, u * 0.45)); c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(0, h * 0.838, w, Math.max(0.5, u * 0.12));
    for (i = 0; i <= 40; i++) { c.fillStyle = '#3c4349'; c.fillRect(w * i / 40, h * 0.838, Math.max(1, u * 0.25), h * 0.045); }
    var rg = c.createLinearGradient(0, h * 0.88, 0, h); rg.addColorStop(0, '#6a7076'); rg.addColorStop(1, '#4a4f55'); c.fillStyle = rg; c.fillRect(0, h * 0.88, w, h * 0.12); tex(c, 'grain', 0, h * 0.88, w, h * 0.12, 0.25, 'overlay', 1 / D, 1 / D);
    c.fillStyle = '#c9c4b6'; c.fillRect(0, h * 0.88, w, Math.max(1, h * 0.008)); c.fillStyle = '#e6c84f'; for (i = 0; i < 6; i++) c.fillRect(w * (0.05 + i * 0.18), h * 0.94, w * 0.08, Math.max(1, h * 0.008));
    finish(c, w, h);
  };

  /* 8. 만천리 아기공룡발자국: 계단 같은 회색 층면에 두 발 → 멈춤 → 네 발로 걸은 아기 공룡 */
  P.slab2 = function (c, w, h, R, u) {
    var i;
    c.fillStyle = '#5f7d4e'; c.fillRect(0, 0, w, h);
    forest(c, -u * 5, w + u * 5, -u * 4, h * 0.17, u * 4.8, LEAF.sum, R, 1.3, ['#c9dccf', 0.3]);
    var Ls = [[[0.02, 0.2], [0.6, 0.14], [0.98, 0.24], [0.98, 0.46], [0.5, 0.4], [0.02, 0.44]], [[0.02, 0.44], [0.5, 0.4], [0.98, 0.46], [0.98, 0.66], [0.56, 0.62], [0.02, 0.7]], [[0.02, 0.7], [0.56, 0.62], [0.98, 0.66], [0.98, 0.96], [0.02, 0.96]]].map(function (pl) { return pl.map(function (p) { return [p[0] * w, p[1] * h]; }); });
    var cols = ['#8c918a', '#7e847c', '#93988e'];
    Ls.forEach(function (pl, k) { var g = c.createLinearGradient(0, pl[0][1], w * 0.3, pl[pl.length - 2][1]); g.addColorStop(0, tone(cols[k], 0.1)); g.addColorStop(1, tone(cols[k], -0.08)); poly(c, pl, g); });
    c.save(); c.beginPath(); Ls.forEach(function (pl) { c.moveTo(pl[0][0], pl[0][1]); for (var k = 1; k < pl.length; k++) c.lineTo(pl[k][0], pl[k][1]); c.closePath(); }); c.clip();
    rockTex(c, 0, h * 0.12, w, h * 0.86, R, 0.16, 0.26, 0.16);
    /* 마른 진흙의 희미한 갈라진 틈 */
    relief(c, function (m) { m.lineWidth = Math.max(0.5, u * 0.14); var gs = u * 6; for (var gy = h * 0.14; gy < h * 0.98; gy += gs) for (var gx = 0; gx < w; gx += gs) { if (R() < 0.45) continue; var x0 = gx + (R() - 0.5) * gs * 0.6, y0 = gy + (R() - 0.5) * gs * 0.6; m.beginPath(); m.moveTo(x0, y0); m.lineTo(x0 + gs * (0.6 + R() * 0.5), y0 + (R() - 0.5) * gs * 0.5); m.moveTo(x0, y0); m.lineTo(x0 + (R() - 0.5) * gs * 0.5, y0 + gs * (0.6 + R() * 0.5)); m.stroke(); } }, { fill: '#4b555c', fa: 0.35, d: u * 0.18, dark: '#1d2328', lit: '#e3e8ec', da: 0.3, la: 0.25 });
    /* 작은 굴의 흔적: 위층이 벗겨져 드러난 붉은 층과 그 위의 구멍들 */
    var bp = [], ph0 = R() * 6, ph1 = R() * 6;
    for (i = 0; i < 40; i++) { var a = i / 40 * TAU, rr = 0.86 + Math.sin(a * 3 + ph0) * 0.08 + Math.sin(a * 7 + ph1) * 0.04 + (R() - 0.5) * 0.05; bp.push([w * 0.64 + Math.cos(a) * w * 0.135 * rr, h * 0.82 + Math.sin(a) * h * 0.09 * rr]); }
    relief(c, function (m) { path(m, bp); m.fill(); }, { fill: '#85615a', ftex: 0.45, d: u * 0.4, dark: '#2a1a18', lit: '#d9c4bd', da: 0.5, la: 0.35, soft: true });
    relief(c, function (m) { m.beginPath(); for (var q = 0; q < 46; q++) { var a2 = R() * TAU, r2 = Math.sqrt(R()) * 0.78; eAdd(m, w * 0.64 + Math.cos(a2) * w * 0.135 * r2, h * 0.82 + Math.sin(a2) * h * 0.09 * r2, u * (0.28 + R() * 0.3), u * (0.24 + R() * 0.24), 0); } m.fill(); }, { fill: '#3e2320', fa: 0.85, d: u * 0.28, dark: '#120807', lit: '#f0c9bd', da: 0.55, la: 0.5 });
    /* 보행렬 */
    var fc = '#000', bs = u * 1.25;
    relief(c, function (m) {
      for (var q = 0; q < 6; q++) { var t = q / 9; foot(m, 'ornitho', w * (0.14 + t * 0.36), h * (0.62 - t * 0.1) + (q % 2 ? 1 : -1) * h * 0.012, bs, 1.2, fc); }
      foot(m, 'ornitho', w * 0.385, h * 0.546, bs, 1.2, fc); foot(m, 'ornitho', w * 0.385, h * 0.574, bs, 1.2, fc);
      for (var j = 0; j < 10; j++) { var v = j / 9, sd = (j % 2 ? 1 : -1) * h * 0.014; foot(m, 'ornitho', w * (0.42 + v * 0.36), h * (0.545 - v * 0.06) + sd, bs, 1.25, fc); m.beginPath(); eAdd(m, w * (0.445 + v * 0.36), h * (0.537 - v * 0.06) + sd * 1.6, bs * 0.5, bs * 0.38, 0); m.fill(); }
      trackway(m, 'sauro', w * 0.6, h * 0.36, w * 0.92, h * 0.28, 5, u * 2.4, u * 2.4, fc); trackway(m, 'thero', w * 0.22, h * 0.82, w * 0.5, h * 0.68, 6, u * 2, u * 1.2, fc);
    }, { fill: '#30373c', fa: 0.65, d: u * 0.45, dark: '#0f1316', lit: '#eef2f4', da: 0.6, la: 0.5, soft: true });
    for (i = 0; i < 6; i++) lichen(c, R() * w, h * (0.18 + R() * 0.75), u * (0.6 + R()), ['#d8dcc8', '#c0c9ad', '#e9e5d6'], R);
    c.restore();
    /* 계단의 턱: 위 층면의 앞쪽 단면과 아래 층면에 드리운 그늘 */
    [[Ls[0][5], Ls[0][4], Ls[0][3]], [Ls[1][5], Ls[1][4], Ls[1][3]]].forEach(function (e) { var e2 = shift(e, Math.max(2, u * 1.4)), e3 = shift(e2, u * 2); bandPath(c, e2, e3); var sg = c.createLinearGradient(0, e2[1][1], 0, e3[1][1]); sg.addColorStop(0, 'rgba(10,14,16,.3)'); sg.addColorStop(1, 'rgba(10,14,16,0)'); c.fillStyle = sg; c.fill(); bandPath(c, e, e2); var rg = c.createLinearGradient(0, e[1][1], 0, e2[1][1]); rg.addColorStop(0, '#6d746d'); rg.addColorStop(1, '#4a514b'); c.fillStyle = rg; c.fill(); c.save(); bandPath(c, e, e2); c.clip(); tex(c, 'fine', 0, e[2][1] - u * 6, w, u * 12, 0.45, 'overlay', 0.4, 0.4); c.restore(); bedLine(c, e, Math.max(0.6, u * 0.2), 'rgba(255,255,255,.45)'); bedLine(c, e2, Math.max(0.5, u * 0.15), 'rgba(20,24,22,.5)'); });
    Ls.forEach(function (pl) { c.strokeStyle = 'rgba(25,30,35,.35)'; c.lineWidth = Math.max(0.6, u * 0.2); path(c, pl); c.stroke(); });
    /* 가장자리의 풀과 덤불 */
    forest(c, -u * 3, w * 0.06, h * 0.25, h * 0.98, u * 2.6, LEAF.sum, R, 0.8);
    forest(c, w * 0.96, w + u * 4, h * 0.3, h * 0.98, u * 2.6, LEAF.dry, R, 0.8);
    c.fillStyle = '#5f7d4e'; c.fillRect(0, h * 0.962, w, h * 0.04);
    grass(c, 0, w, h * 0.975, u * 2.6, Math.round(w / u * 3), ['#4e7434', '#6f9445', '#a5b45f', '#c09a4a'], R, Math.max(0.5, u * 0.18));
    finish(c, w, h);
  };

  /* 9. 의성 구산동응회암: 줄무늬 없는 두꺼운 화산재 덩어리(30m), 아래 지층과의 경계 */
  P.tuff = function (c, w, h, R, u) {
    var i;
    sky(c, w, h, ['#a3cee9', '#dbebee'], 0.1);
    forest(c, -u * 5, w + u * 5, -u * 4, h * 0.1, u * 4.8, LEAF.sum, R, 1.2, ['#d5e5e2', 0.3]);
    var e0 = edge(-4, w + 4, h * 0.1, h * 0.008, R, 30, 7), e1 = edge(-4, w + 4, h * 0.2, h * 0.006, R, 30, 6), e2 = edge(-4, w + 4, h * 0.755, h * 0.012, R, 30, 9), e3 = edge(-4, w + 4, h * 0.9, h * 0.008, R, 30, 6);
    /* 위의 얇은 층들 */
    var ub = [e0]; for (i = 1; i < 7; i++) ub.push(edge(-4, w + 4, h * (0.1 + i * 0.1 / 7), h * 0.003, R, 30, 5)); ub.push(e1);
    for (i = 0; i < ub.length - 1; i++) { bandPath(c, ub[i], ub[i + 1]); c.fillStyle = pick(R, ['#6d6258', '#7c7064', '#5e554c', '#86796a']); c.fill(); }
    /* 응회암 */
    bandPath(c, e1, e2); var tg = c.createLinearGradient(0, h * 0.2, w * 0.3, h * 0.75); tg.addColorStop(0, '#99a395'); tg.addColorStop(1, '#727e75'); c.fillStyle = tg; c.fill();
    bandPath(c, e2, e3); c.fillStyle = '#6d4763'; c.fill();
    c.save(); bandPath(c, e0, e3); c.clip();
    rockTex(c, 0, h * 0.08, w, h * 0.84, R, 0.2, 0.34);
    c.save(); bandPath(c, e1, e2); c.clip();
    tex(c, 'fbm', 0, h * 0.2, w, h * 0.55, 0.14, 'soft-light', 2.2, 2.2, R() * 256, R() * 256);
    /* 결정(흰·분홍)과 암편(검은), 보라색 진흙 조각(모난 조각이 흩어져 있다) */
    var area = w * h * 0.54 / (u * u);
    specks(c, 0, h * 0.2, w, h * 0.55, Math.min(2500, Math.round(area * 0.45)), ['#eeebe2', '#e2c6be', '#cfd4d6', '#565d57'], R, Math.max(0.35, u * 0.14), 0.75);
    relief(c, function (m) {
      for (var q = 0; q < Math.min(30, Math.round(area * 0.012) + 10); q++) {
        var px = R() * w, py = h * (0.24 + R() * 0.46), sz = u * (0.6 + Math.pow(R(), 2) * 2.4), rot = (R() - 0.5) * 0.8, nv = 5 + Math.floor(R() * 3), pts = [];
        if (q < 6) { px = w * (0.59 + R() * 0.1); py = h * (0.525 + R() * 0.07); sz = u * (1.1 + R() * 1.2); }
        for (var z = 0; z < nv; z++) { var a = z / nv * TAU + (R() - 0.5) * 0.6, rr = sz * (0.6 + R() * 0.5), lx = Math.cos(a) * rr * 1.5, ly = Math.sin(a) * rr * 0.6; pts.push([px + lx * Math.cos(rot) - ly * Math.sin(rot), py + lx * Math.sin(rot) + ly * Math.cos(rot)]); }
        path(m, pts); m.fill();
      }
    }, { fill: '#7a4d70', ftex: 0.4, raise: true, d: u * 0.25, lit: '#c9a6bf', dark: '#26121f', la: 0.45, da: 0.5, cast: u * 0.25, ca: 0.25 });
    /* 반짝이는 알갱이(햇빛에 빛나는 결정) */
    c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = 'rgba(255,255,240,.75)'; c.lineWidth = Math.max(0.4, u * 0.09);
    for (i = 0; i < 9; i++) { var gx = w * (0.27 + R() * 0.1), gy = h * (0.46 + R() * 0.08), gl = u * (0.4 + R() * 0.7); c.beginPath(); c.moveTo(gx - gl, gy); c.lineTo(gx + gl, gy); c.moveTo(gx, gy - gl); c.lineTo(gx, gy + gl); c.stroke(); glow(c, gx, gy, gl * 1.1, '#ffffff', 0.45, 'lighter'); }
    c.restore();
    /* 세로 절리 */
    /* 세로 절리: 들쭉날쭉하고 군데군데 끊긴 가는 틈 */
    for (i = 0; i < 5; i++) { var jx = w * (0.1 + R() * 0.8), jy = h * 0.2, seg = []; c.lineCap = 'round';
      while (jy < h * 0.76) { var ny = jy + h * (0.012 + R() * 0.02), nx = jx + (R() - 0.5) * u * 0.9; if (R() > 0.12) seg.push([jx, jy, nx, ny]); jx = nx; jy = ny; }
      seg.forEach(function (s) { c.strokeStyle = 'rgba(20,26,22,.55)'; c.lineWidth = Math.max(0.6, u * 0.22); c.beginPath(); c.moveTo(s[0], s[1]); c.lineTo(s[2], s[3]); c.stroke(); c.strokeStyle = 'rgba(255,255,255,.12)'; c.lineWidth = Math.max(0.4, u * 0.12); c.beginPath(); c.moveTo(s[0] - u * 0.3, s[1]); c.lineTo(s[2] - u * 0.3, s[3]); c.stroke(); }); }
    streaks(c, 0, h * 0.2, w, h * 0.54, Math.round(w / u * 0.45), '#2d332e', 0.18, R, u * 0.8);
    for (i = 0; i < 6; i++) lichen(c, R() * w, h * (0.22 + R() * 0.5), u * (0.7 + R() * 1.2), ['#cad49c', '#e7e5d2', '#b9c48e'], R);
    var lg = c.createLinearGradient(0, h * 0.2, w, h * 0.75); lg.addColorStop(0, 'rgba(255,248,230,.3)'); lg.addColorStop(1, 'rgba(0,0,0,.25)'); c.save(); c.globalCompositeOperation = 'soft-light'; c.fillStyle = lg; c.fillRect(0, h * 0.2, w, h * 0.55); c.restore();
    c.restore();
    /* 아래 지층(자주색 이암)과 경계 */
    lamin(c, e2, e3, 9, 'rgba(255,230,245,.12)', 'rgba(30,8,25,.22)', Math.max(0.5, u * 0.18));
    bandPath(c, e2, shift(e2, h * 0.025)); var og = c.createLinearGradient(0, h * 0.735, 0, h * 0.77); og.addColorStop(0, 'rgba(15,5,12,.5)'); og.addColorStop(1, 'rgba(15,5,12,0)'); c.fillStyle = og; c.fill();
    bedLine(c, e2, Math.max(0.8, u * 0.32), 'rgba(15,10,15,.6)', 'rgba(255,240,245,.2)');
    c.restore();
    var gg = c.createLinearGradient(0, h * 0.9, 0, h); gg.addColorStop(0, '#7f9161'); gg.addColorStop(1, '#93a56f'); bandPath(c, e3, [[-4, h + 2], [w + 4, h + 2]]); c.fillStyle = gg; c.fill();
    grass(c, 0, w, h * 0.93, u * 2.4, Math.round(w / u * 3), ['#55773a', '#79994b', '#a5b96a'], R, Math.max(0.5, u * 0.18));
    /* 두께 30m: 치수선과 사람 */
    var dx = w * 0.865, ya = h * 0.205, yb = h * 0.75, ah = Math.max(3, u * 1.1);
    c.save(); c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = Math.max(2, u * 0.6); c.beginPath(); c.moveTo(dx, ya); c.lineTo(dx, yb); c.stroke();
    c.strokeStyle = '#ffffff'; c.fillStyle = '#ffffff'; c.lineWidth = Math.max(1, u * 0.3); c.beginPath(); c.moveTo(dx, ya + ah); c.lineTo(dx, yb - ah); c.moveTo(dx - ah, ya); c.lineTo(dx + ah, ya); c.moveTo(dx - ah, yb); c.lineTo(dx + ah, yb); c.stroke();
    path(c, [[dx, ya], [dx - ah * 0.6, ya + ah * 1.2], [dx + ah * 0.6, ya + ah * 1.2]]); c.fill(); path(c, [[dx, yb], [dx - ah * 0.6, yb - ah * 1.2], [dx + ah * 0.6, yb - ah * 1.2]]); c.fill();
    var fs = Math.max(9, Math.round(u * 3.2)); c.font = '700 ' + fs + 'px "IBM Plex Sans KR", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = Math.max(2, fs * 0.28); c.strokeStyle = 'rgba(20,28,24,.75)'; c.strokeText('30m', dx, h * 0.47); c.fillText('30m', dx, h * 0.47); c.restore();
    person(c, w * 0.82, h * 0.915, u * 3.4, '#d9534f');
    finish(c, w, h);
  };

  /* 10. 의성 스트로마톨라이트: 남세균이 쌓은 둥근 지붕 모양의 가는 줄무늬(잘라서 닦은 단면) */
  P.stromat = function (c, w, h, R, u) {
    var i;
    c.fillStyle = '#2d3136'; c.fillRect(0, 0, w, h); rockTex(c, 0, 0, w, h, R, 0.35, 0.22);
    /* 아래의 진흙 암석 */
    var bg = c.createLinearGradient(0, h * 0.68, 0, h); bg.addColorStop(0, '#3c3f43'); bg.addColorStop(1, '#2a2d31'); c.fillStyle = bg; c.fillRect(0, h * 0.7, w, h * 0.3);
    c.save(); c.lineWidth = Math.max(0.5, u * 0.14); for (i = 0; i < 16; i++) { c.strokeStyle = i % 2 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.25)'; var yy = h * (0.72 + i * 0.018); c.beginPath(); for (var k = 0; k <= 30; k++) { var x = w * k / 30, y = yy + Math.sin(k * 0.9 + i) * h * 0.002; if (k) c.lineTo(x, y); else c.moveTo(x, y); } c.stroke(); } c.restore();
    /* 엽층: 밝은 층(비 오는 철)과 어두운 층(가문 철)이 번갈아 돔을 이룬다 */
    var domes = [[0.28, 0.34], [0.58, 0.28], [0.84, 0.2]], NL = 34, N = 80;
    function ly(x, t) { var y = 0.7 - t * 0.38; domes.forEach(function (d) { y -= t * d[1] * Math.exp(-Math.pow((x - d[0]) / 0.13, 2)); }); return y; }
    var ts = [0]; for (i = 1; i <= NL; i++) ts.push(ts[i - 1] + (0.6 + R() * 0.8)); ts = ts.map(function (v) { return v / ts[NL]; });
    var wig = []; for (i = 0; i <= NL; i++) wig.push([R() * 9, R() * 9]);
    function line(k) { var pts = []; for (var j = 0; j <= N; j++) { var x = j / N, y = ly(x, ts[k]) + Math.sin(x * 47 + wig[k][0]) * 0.0025 + Math.sin(x * 113 + wig[k][1]) * 0.0012; pts.push([x * w, y * h]); } return pts; }
    var Ls = []; for (i = 0; i <= NL; i++) Ls.push(line(i));
    for (i = 0; i < NL; i++) { bandPath(c, Ls[i + 1], Ls[i]); c.fillStyle = i % 2 ? pick(R, ['#5d584d', '#4c473f', '#656055']) : pick(R, ['#d8cdb3', '#cfc3a6', '#e3d9c2', '#c9bc9c']); c.fill(); }
    c.save(); bandPath(c, Ls[NL], Ls[0]); c.clip(); tex(c, 'fine', 0, 0, w, h, 0.45, 'overlay', 0.35, 0.35, R() * 100, 0); tex(c, 'fbm', 0, 0, w, h, 0.35, 'soft-light', 1, 1);
    for (i = 0; i < NL; i += 2) bedLine(c, Ls[i + 1], Math.max(0.4, u * 0.12), 'rgba(255,250,235,.35)'); c.restore();
    /* 위를 덮은 어두운 퇴적물 */
    bandPath(c, [[-2, -2], [w + 2, -2]], Ls[NL]); var tg = c.createLinearGradient(0, 0, 0, h * 0.4); tg.addColorStop(0, '#26292d'); tg.addColorStop(1, '#3a3b3a'); c.fillStyle = tg; c.fill();
    c.save(); bandPath(c, [[-2, -2], [w + 2, -2]], Ls[NL]); c.clip(); rockTex(c, 0, 0, w, h * 0.5, R, 0.35, 0.25); c.restore();
    /* 하얀 방해석 맥 */
    c.save(); c.lineCap = c.lineJoin = 'round';
    for (i = 0; i < 3; i++) { var vw = Math.max(0.6, u * (0.25 + R() * 0.3)), vx = R() * w, vy = h * (0.08 + R() * 0.3), vp = [[vx, vy]], nq = 3 + Math.floor(R() * 3); for (var q = 0; q < nq; q++) { vx += (R() - 0.45) * u * 4; vy += u * (3 + R() * 4); vp.push([vx, vy]); }
      [[vw * 3, 'rgba(240,236,226,.12)'], [vw, 'rgba(244,240,230,.6)']].forEach(function (s) { c.strokeStyle = s[1]; c.lineWidth = s[0]; path(c, vp, true); c.stroke(); }); }
    c.restore();
    /* 닦은 면의 윤기 */
    var sh = c.createLinearGradient(0, 0, w, h); sh.addColorStop(0, 'rgba(255,255,255,.14)'); sh.addColorStop(0.4, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(0,0,0,.2)'); c.fillStyle = sh; c.fillRect(0, 0, w, h);
    /* 크기 비교용 100원 동전 */
    var cx = w * 0.82, cy = h * 0.16, cr = u * 4.2;
    c.fillStyle = 'rgba(0,0,0,.4)'; c.beginPath(); c.ellipse(cx + cr * 0.12, cy + cr * 0.16, cr * 1.03, cr, 0, 0, TAU); c.fill();
    var cg = c.createRadialGradient(cx - cr * 0.35, cy - cr * 0.4, cr * 0.1, cx, cy, cr); cg.addColorStop(0, '#f5f6f7'); cg.addColorStop(0.6, '#c3c8cd'); cg.addColorStop(1, '#8b9096'); c.fillStyle = cg; c.beginPath(); c.arc(cx, cy, cr, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(80,85,90,.55)'; c.lineWidth = Math.max(0.5, cr * 0.05); c.beginPath(); c.arc(cx, cy, cr * 0.86, 0, TAU); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.arc(cx, cy, cr * 0.95, Math.PI * 0.95, Math.PI * 1.6); c.stroke();
    c.strokeStyle = 'rgba(90,95,100,.4)'; c.lineWidth = Math.max(0.3, cr * 0.025); for (i = 0; i < 48; i++) { var a = i / 48 * TAU; c.beginPath(); c.moveTo(cx + Math.cos(a) * cr * 0.92, cy + Math.sin(a) * cr * 0.92); c.lineTo(cx + Math.cos(a) * cr, cy + Math.sin(a) * cr); c.stroke(); }
    c.font = '700 ' + Math.max(6, Math.round(cr * 0.62)) + 'px "IBM Plex Sans KR", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = 'rgba(255,255,255,.75)'; c.fillText('100', cx - cr * 0.03, cy - cr * 0.03); c.fillStyle = 'rgba(70,75,82,.8)'; c.fillText('100', cx + cr * 0.02, cy + cr * 0.02);
    finish(c, w, h, { warm: 0.25, vig: 0.35 });
  };

  /* ⑪ 빙계군립공원(빙계계곡): 세로·가로로 갈라진 화산암 절벽, 너덜(돌무더기), 빙혈과 온혈, 계곡과 오층석탑 */
  function pagoda(c, x, y, s) {
    var col = '#b9b3a6', bw = s * 0.42, yy = y, k;
    function blk(y0, y1, x0, x1) { var g = c.createLinearGradient(x0, 0, x1, 0); g.addColorStop(0, tone(col, 0.2)); g.addColorStop(0.6, col); g.addColorStop(1, tone(col, -0.3)); c.fillStyle = g; c.fillRect(x0, y0, x1 - x0, y1 - y0); }
    c.fillStyle = 'rgba(20,25,20,.3)'; c.beginPath(); c.ellipse(x + s * 0.12, y, bw * 0.95, s * 0.035, 0, 0, TAU); c.fill();
    blk(yy - s * 0.07, yy, x - bw / 2, x + bw / 2); yy -= s * 0.07;
    blk(yy - s * 0.1, yy, x - bw * 0.4, x + bw * 0.4); c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(x - bw * 0.4, yy - s * 0.1, bw * 0.8, Math.max(0.5, s * 0.01)); yy -= s * 0.1;
    for (k = 0; k < 5; k++) {
      var sw = bw * (0.5 - k * 0.06), sh = s * (k ? 0.065 : 0.11), rw = sw * 1.9, rh = s * 0.035;
      blk(yy - sh, yy, x - sw / 2, x + sw / 2); c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(x - sw * 0.06, yy - sh, Math.max(0.5, s * 0.008), sh); yy -= sh;
      c.fillStyle = tone(col, -0.14); c.beginPath(); c.moveTo(x - rw / 2, yy - rh * 0.25); c.quadraticCurveTo(x - rw * 0.45, yy, x - rw * 0.35, yy + rh * 0.12); c.lineTo(x + rw * 0.35, yy + rh * 0.12); c.quadraticCurveTo(x + rw * 0.45, yy, x + rw / 2, yy - rh * 0.25); c.lineTo(x + rw * 0.3, yy - rh); c.lineTo(x - rw * 0.3, yy - rh); c.closePath(); c.fill();
      c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(x - rw * 0.3, yy - rh, rw * 0.32, rh * 0.35); yy -= rh;
    }
    c.fillStyle = tone(col, -0.25); c.fillRect(x - s * 0.012, yy - s * 0.06, s * 0.024, s * 0.06);
  }
  P.talus = function (c, w, h, R, u) {
    var i;
    sky(c, w, h, ['#93c4e6', '#c6e1ee', '#edf3e6'], 0.36); glow(c, w * 0.8, h * 0.02, h * 0.5, '#fff3d2', 0.5);
    cloud(c, w * 0.72, h * 0.09, u * 3.6, R, 0.8);
    mountain(c, w, ridgePts(w, h * 0.22, h * 0.1, R, 1, 1), h * 0.82, '#5a8a58', R, { trees: u * 0.55, ta: 0.28, tex: 0.3, mist: '#dce7d8', ma: 0.2 });
    /* 오른쪽: 탑이 선 절터의 풀밭과 그 뒤의 숲 */
    var mg0 = c.createLinearGradient(0, h * 0.58, 0, h * 0.82); mg0.addColorStop(0, '#7b9a5b'); mg0.addColorStop(1, '#8aa568'); c.fillStyle = mg0; c.fillRect(w * 0.5, h * 0.58, w * 0.5, h * 0.25); tex(c, 'fbm', w * 0.5, h * 0.58, w * 0.5, h * 0.25, 0.3, 'overlay', 0.8, 0.5);
    forest(c, w * 0.5, w + u * 5, h * 0.2, h * 0.6, u * 3.6, LEAF.sum, R, 1.2, ['#d6e5dc', 0.3]);
    /* 절벽: 세로 틈과 그 사이의 가로 금, 곧 여러 방향으로 갈라진 틈(절리) */
    var cl = [[0, h * 0.12], [w * 0.5, h * 0.08], [w * 0.56, h * 0.42], [0, h * 0.5]];
    var cg = c.createLinearGradient(0, h * 0.08, w * 0.4, h * 0.5); cg.addColorStop(0, '#4a5057'); cg.addColorStop(1, '#2e3237'); poly(c, cl, cg);
    c.save(); path(c, cl); c.clip();
    /* 기둥마다 색과 굵기가 조금씩 다르고, 기둥 안에는 가로로 끊어진 금이 있다 */
    var x = -u; while (x < w * 0.6) {
      var cw2 = u * (1.6 + Math.pow(R(), 1.5) * 4.4), sk = (R() - 0.5) * u * 1.2, base = tone('#474d54', (R() - 0.5) * 0.28), sg = c.createLinearGradient(x, 0, x + cw2, 0);
      sg.addColorStop(0, tone(base, 0.1)); sg.addColorStop(0.35, base); sg.addColorStop(1, tone(base, -0.25)); poly(c, [[x, 0], [x + cw2, 0], [x + cw2 + sk, h * 0.55], [x + sk, h * 0.55]], sg);
      var nf = 2 + Math.floor(R() * 4); for (var q = 0; q < nf; q++) { var fy = h * (0.1 + R() * 0.38), fx = x + sk * fy / (h * 0.55); c.strokeStyle = 'rgba(8,10,12,.5)'; c.lineWidth = Math.max(0.5, u * 0.15); c.beginPath(); c.moveTo(fx, fy); c.lineTo(fx + cw2 * (0.5 + R() * 0.5), fy + (R() - 0.5) * u * 0.7); c.stroke(); c.strokeStyle = 'rgba(255,255,255,.1)'; c.beginPath(); c.moveTo(fx, fy + u * 0.28); c.lineTo(fx + cw2 * 0.6, fy + u * 0.28); c.stroke(); }
      c.strokeStyle = 'rgba(8,10,12,.65)'; c.lineWidth = Math.max(0.6, u * 0.22); c.beginPath(); c.moveTo(x + cw2, 0); c.lineTo(x + cw2 + sk, h * 0.55); c.stroke(); x += cw2;
    }
    rockTex(c, 0, h * 0.06, w * 0.6, h * 0.46, R, 0.3, 0.35);
    for (i = 0; i < 8; i++) { var gx1 = R() * w * 0.5, gy1 = h * (0.14 + R() * 0.3); grass(c, gx1, gx1 + u * 3, gy1, u * 1.6, 7, ['#4f7a39', '#6f9a49', '#8fb05a'], R, Math.max(0.4, u * 0.15)); }
    streaks(c, 0, h * 0.1, w * 0.56, h * 0.38, Math.round(w / u * 0.3), '#0d0f11', 0.22, R, u * 0.6);
    c.restore();
    forest(c, -u * 4, w * 0.52, h * 0.04, h * 0.12, u * 3.2, LEAF.deep, R, 1);
    /* 위쪽 구멍(온혈): 겨울에 따뜻한 김이 나오는 틈 */
    relief(c, function (m) { m.beginPath(); eAdd(m, w * 0.4, h * 0.36, u * 2.4, u * 1.5, -0.2); m.fill(); }, { fill: '#0b0d0f', d: u * 0.5, dark: '#000', lit: '#8a9097', da: 0.5, la: 0.4 });
    c.save(); c.strokeStyle = 'rgba(255,240,225,.35)'; c.lineWidth = Math.max(0.6, u * 0.3); c.lineCap = 'round'; for (i = 0; i < 3; i++) { c.beginPath(); var sx = w * 0.4 + (i - 1) * u * 1.1; c.moveTo(sx, h * 0.35); c.bezierCurveTo(sx - u * 1.2, h * 0.33, sx + u * 1.2, h * 0.31, sx, h * 0.29); c.stroke(); } c.restore();
    /* 너덜: 절벽에서 떨어진 모난 돌. 아래로 갈수록 크다 */
    var tp = [[0, h * 0.46], [w * 0.56, h * 0.36], [w * 0.92, h * 0.8], [0, h * 0.84]];
    var tg = c.createLinearGradient(0, h * 0.36, 0, h * 0.84); tg.addColorStop(0, '#6d737a'); tg.addColorStop(1, '#4f555b'); poly(c, tp, tg);
    c.save(); path(c, tp); c.clip(); tex(c, 'fine', 0, h * 0.35, w, h * 0.5, 0.5, 'overlay', 0.4, 0.4);
    var bl = []; for (i = 0; i < Math.min(900, Math.round(w * h * 0.2 / (u * u) * 0.2)); i++) { var v = R(), yy = 0.37 + v * 0.46, xr = 0.56 + (yy - 0.36) / 0.44 * 0.36, xx = R() * xr; if (yy < 0.455 - xx * 0.179) continue; bl.push([w * xx, h * yy, u * (0.6 + R() * 1.3) * (0.6 + v * 1.1)]); }
    bl.sort(function (a, b) { return a[1] - b[1]; }).forEach(function (b) { shard(c, b[0], b[1], b[2], R, pick(R, ['#6b7178', '#5c6168', '#7d838a', '#4f545a', '#8a8f95'])); });
    for (i = 0; i < 10; i++) lichen(c, R() * w * 0.8, h * (0.45 + R() * 0.35), u * (0.6 + R()), ['#c5cfa4', '#e4e2d0'], R);
    c.restore();
    /* 빙혈: 돌로 쌓은 입구와 쇠창살, 흘러나오는 찬 김 */
    var ix = w * 0.7, iy = h * 0.735, iw = w * 0.12, ih = h * 0.13;
    c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(ix + iw * 0.1, iy, iw * 0.62, h * 0.012, 0, 0, TAU); c.fill();
    c.fillStyle = '#6f6a60'; c.fillRect(ix - iw / 2, iy - ih, iw, ih);
    for (var sy = iy - ih; sy < iy - 0.5; sy += ih / 6) { var sx2 = ix - iw / 2 - R() * iw * 0.1; while (sx2 < ix + iw / 2) { var swd = iw * (0.14 + R() * 0.12); pillow(c, Math.max(sx2, ix - iw / 2) + 0.4, sy + 0.4, Math.min(swd, ix + iw / 2 - Math.max(sx2, ix - iw / 2)) - 0.8, ih / 6 - 0.8, ih * 0.04, pick(R, ['#9b958a', '#8a857b', '#aaa497', '#7f7a70'])); sx2 += swd; } }
    var dw = iw * 0.46, dh = ih * 0.66, dg = c.createLinearGradient(0, iy - dh, 0, iy); dg.addColorStop(0, '#07090b'); dg.addColorStop(1, '#1d2328'); c.fillStyle = dg; c.beginPath(); c.moveTo(ix - dw / 2, iy); c.lineTo(ix - dw / 2, iy - dh * 0.6); c.quadraticCurveTo(ix, iy - dh * 1.15, ix + dw / 2, iy - dh * 0.6); c.lineTo(ix + dw / 2, iy); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(150,160,170,.7)'; c.lineWidth = Math.max(0.5, u * 0.18); for (i = 1; i < 6; i++) { var gx = ix - dw / 2 + dw * i / 6; c.beginPath(); c.moveTo(gx, iy); c.lineTo(gx, iy - dh * (0.62 + 0.25 * Math.sin(i / 6 * Math.PI))); c.stroke(); }
    c.fillStyle = '#5f5a51'; rrect(c, ix - iw * 0.58, iy - ih - u * 1.2, iw * 1.16, u * 1.4, u * 0.4); c.fill();
    for (i = 0; i < 7; i++) { var mx = ix + u * (1 + i * 1.8), my = iy - u * (0.6 + R()), mr = u * (1.6 + i * 0.5), mg = c.createRadialGradient(mx, my, 0, mx, my, mr); mg.addColorStop(0, 'rgba(235,245,252,' + (0.5 - i * 0.05) + ')'); mg.addColorStop(1, 'rgba(235,245,252,0)'); c.fillStyle = mg; c.beginPath(); c.ellipse(mx, my, mr * 1.5, mr * 0.6, 0.1, 0, TAU); c.fill(); }
    /* 골짜기 바닥과 계곡 물 */
    var fg = c.createLinearGradient(0, h * 0.78, 0, h); fg.addColorStop(0, '#7f9561'); fg.addColorStop(1, '#8ea36c'); path(c, [[0, h * 0.84], [w * 0.92, h * 0.8], [w, h * 0.78], [w, h], [0, h]]); c.fillStyle = fg; c.fill(); tex(c, 'fbm', 0, h * 0.78, w, h * 0.22, 0.32, 'overlay', 0.8, 0.5);
    /* 계곡 물과 소(물이 깊게 고인 곳) */
    var riv = spline([[-w * 0.05, h * 0.92], [w * 0.15, h * 0.88], [w * 0.3, h * 0.865], [w * 0.45, h * 0.9], [w * 0.58, h * 0.97], [w * 0.66, h * 1.06]], 10);
    var pool = function (k0) { return function (q) { var d = (q[0] - w * 0.3) / (w * 0.09); return u * k0 * (1 + 1.1 * Math.exp(-d * d)); }; };
    path(c, ribbon(riv, pool(3.6))); c.fillStyle = '#a19d88'; c.fill(); c.save(); path(c, ribbon(riv, pool(3.6))); c.clip(); tex(c, 'fine', 0, h * 0.8, w, h * 0.2, 0.5, 'overlay', 0.3, 0.3); c.restore();
    var rp = ribbon(riv, pool(2.5)); path(c, rp); var wg = c.createLinearGradient(0, h * 0.85, 0, h); wg.addColorStop(0, '#a3cde0'); wg.addColorStop(1, '#4e86a2'); c.fillStyle = wg; c.fill();
    c.save(); path(c, rp); c.clip();
    var pgr = c.createRadialGradient(w * 0.3, h * 0.868, 0, w * 0.3, h * 0.868, u * 6); pgr.addColorStop(0, 'rgba(24,72,96,.7)'); pgr.addColorStop(1, 'rgba(24,72,96,0)'); c.fillStyle = pgr; c.fillRect(w * 0.3 - u * 7, h * 0.868 - u * 7, u * 14, u * 14);
    c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = Math.max(0.5, u * 0.2); for (i = 0; i < 14; i++) { var q = riv[Math.floor(R() * riv.length)]; c.beginPath(); c.moveTo(q[0] - u, q[1] + (R() - 0.5) * u * 1.5); c.lineTo(q[0] + u * 1.5, q[1] + (R() - 0.5) * u * 1.5); c.stroke(); }
    c.restore();
    for (i = 0; i < 11; i++) { var q2 = riv[Math.floor(R() * riv.length)]; pebble(c, q2[0] + (R() - 0.5) * u * 8, q2[1] + (R() - 0.5) * u * 5, u * (0.8 + R() * 1.3), u * (0.6 + R() * 0.6), R(), pick(R, ['#8d9196', '#a4a7a5', '#6f7378']), 'rgba(0,0,0,.3)'); }
    grass(c, w * 0.5, w, h * 0.8, u * 2.4, Math.round(w / u * 1.2), ['#55773a', '#79994b', '#a5b96a'], R, Math.max(0.5, u * 0.18));
    grass(c, 0, w * 0.6, h * 0.93, u * 2.6, Math.round(w / u * 1.2), ['#55773a', '#79994b', '#a5b96a'], R, Math.max(0.5, u * 0.18));
    pagoda(c, w * 0.86, h * 0.75, Math.min(h * 0.3, w * 0.4));
    finish(c, w, h);
  };

  /* 12. 금성산: 칼데라 화산의 흔적. 두 산(금성산·비봉산), 밝은 절벽, 현무암, 산 쪽으로 기운 지층, 못과 마을 */
  P.caldera = function (c, w, h, R, u) {
    var i;
    sky(c, w, h, ['#88bee6', '#bcdcef', '#eef3ea'], 0.5); glow(c, w * 0.16, h * 0.08, h * 0.6, '#fff3d0', 0.55);
    cloud(c, w * 0.12, h * 0.12, u * 4, R, 0.85); cloud(c, w * 0.45, h * 0.07, u * 3, R, 0.7); cloud(c, w * 0.86, h * 0.1, u * 4.4, R, 0.85);
    mountain(c, w, ridgePts(w, h * 0.43, h * 0.06, R, 1.3, 0.8), h * 0.56, '#9fb9c8', R, { mist: '#e8efea', ma: 0.6, tex: 0.2 });
    function peak(cx, top, half, base, col) { var pts = [], n = 44; for (var k = 0; k <= n; k++) { var t = k / n * 2 - 1, pr = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t), 1.5)), 1.25), y = base - (base - top) * pr - Math.sin(t * 9 + cx * 20) * (base - top) * 0.03 * pr; pts.push([w * (cx + t * half), y]); } mountain(c, w, pts, base, col, R, { trees: u * 0.5, ta: 0.22, tex: 0.3, shade: 1.1, mist: '#dce8e2', ma: 0.28 }); }
    peak(0.68, h * 0.2, 0.36, h * 0.6, '#4c7a52'); peak(0.3, h * 0.26, 0.32, h * 0.6, '#57855b');
    /* 숲 위로 드러난 바위: 윗면은 들쭉날쭉하고, 아래는 나무에 묻힌다 */
    function crag(x0, y0, cw, ch, o) {
      /* 윗면은 계단처럼 층층이 끊기고, 양옆은 가파르다 */
      var top = [], k, n = 18, lvl = 0.2;
      for (k = 0; k <= n; k++) { var t = k / n, env = Math.min(1, Math.sin(t * Math.PI) * 2.4); if (k % 3 === 0) lvl = 0.04 + R() * 0.36; top.push([x0 + cw * t, y0 + ch * (1 - env * (1 - lvl)) + (R() - 0.5) * ch * 0.05]); }
      for (k = n; k >= 0; k--) top.push([x0 + cw * k / n, y0 + ch * (0.95 + R() * 0.12)]);
      relief(c, function (m) { path(m, top); m.fill(); }, { fill: o.fill, ftex: 0.45, raise: true, d: u * 0.22, lit: o.lit, dark: o.dark, la: 0.32, da: 0.42, cast: u * 0.25, ca: 0.2 });
      c.save(); path(c, top); c.clip();
      var sg = c.createLinearGradient(x0, 0, x0 + cw, 0); sg.addColorStop(0, 'rgba(255,250,235,.22)'); sg.addColorStop(0.5, 'rgba(255,250,235,0)'); sg.addColorStop(1, 'rgba(30,25,20,.4)'); c.fillStyle = sg; c.fillRect(x0, y0 - ch * 0.1, cw, ch * 1.3);
      if (o.cols) { var xx = x0; while (xx < x0 + cw) { var cwd = u * (0.8 + R() * 0.6), ln = (R() - 0.5) * u * 0.3, cg2 = c.createLinearGradient(xx, 0, xx + cwd, 0); cg2.addColorStop(0, 'rgba(200,210,220,.2)'); cg2.addColorStop(0.4, 'rgba(200,210,220,0)'); cg2.addColorStop(1, 'rgba(0,0,0,.35)'); poly(c, [[xx, y0 - ch * 0.1], [xx + cwd, y0 - ch * 0.1], [xx + cwd + ln, y0 + ch * 1.1], [xx + ln, y0 + ch * 1.1]], cg2); c.strokeStyle = 'rgba(5,6,8,.55)'; c.lineWidth = Math.max(0.5, u * 0.12); c.beginPath(); c.moveTo(xx + cwd, y0 - ch * 0.1); c.lineTo(xx + cwd + ln, y0 + ch * 1.1); c.stroke(); xx += cwd; }
        for (k = 0; k < cw / u * 0.8; k++) { var jx = x0 + R() * cw, jy = y0 + ch * (0.2 + R() * 0.7); c.strokeStyle = 'rgba(5,6,8,.4)'; c.beginPath(); c.moveTo(jx, jy); c.lineTo(jx + u * (0.5 + R() * 0.8), jy + (R() - 0.5) * u * 0.3); c.stroke(); } }
      else { c.strokeStyle = 'rgba(90,80,60,.38)'; c.lineWidth = Math.max(0.5, u * 0.13); for (k = 1; k < 7; k++) { var lx = x0 + cw * (k / 7 + (R() - 0.5) * 0.06); c.beginPath(); c.moveTo(lx, y0); c.lineTo(lx + (R() - 0.5) * u * 0.8, y0 + ch * 1.1); c.stroke(); } }
      streaks(c, x0, y0, cw, ch, Math.round(cw / u * 0.6), o.dark, 0.16, R, u * 0.5);
      if (o.mist) { c.globalAlpha = o.mist; c.fillStyle = '#dce8e2'; c.fillRect(x0 - u, y0 - ch, cw + u * 2, ch * 2.4); c.globalAlpha = 1; }
      c.restore();
      /* 바위 밑동은 산비탈의 나무들 속에 묻힌다 */
      specks(c, x0 - u, y0 + ch * 0.84, cw + u * 2, ch * 0.32, Math.round(cw / u * 3.2), ['#3f6b45', '#4c7a52', '#5d8a5f', '#36603d'], R, Math.max(0.5, u * 0.42));
    }
    /* 위쪽의 밝은 절벽(화산재가 굳은 유문암질 응회암) */
    var pale = { fill: '#cbc2ac', lit: '#f6f1e4', dark: '#5d5647', mist: 0.22 };
    crag(w * 0.355, h * 0.368, w * 0.1, h * 0.052, pale); crag(w * 0.25, h * 0.284, w * 0.07, h * 0.032, pale); crag(w * 0.62, h * 0.232, w * 0.08, h * 0.038, pale); crag(w * 0.72, h * 0.268, w * 0.06, h * 0.032, pale);
    /* 아래쪽의 검은 현무암: 식으면서 갈라진 기둥 모양 틈(주상절리) */
    crag(w * 0.45, h * 0.47, w * 0.14, h * 0.07, { fill: '#3d4146', lit: '#9aa0a7', dark: '#0c0e10', cols: true });
    for (i = 0; i < 9; i++) shard(c, w * (0.46 + R() * 0.12), h * (0.542 + R() * 0.01), u * (0.4 + R() * 0.5), R, pick(R, ['#3d4146', '#4a4e53', '#2f3236']));
    /* 산 쪽으로 기운 지층(길가 절개면): 윗면은 풀과 나무에 덮여 있다 */
    var cut = [], n2 = 18;
    for (i = 0; i <= n2; i++) { var t = i / n2; cut.push([w * (0.672 + t * 0.142), h * (0.47 - t * 0.012) - Math.sin(t * Math.PI) * h * 0.01 + (R() - 0.5) * h * 0.008]); }
    cut.push([w * 0.832, h * 0.515], [w * 0.842, h * 0.55], [w * 0.652, h * 0.554], [w * 0.66, h * 0.51]);
    relief(c, function (m) { path(m, cut); m.fill(); }, { fill: '#9a8b72', ftex: 0.45, d: u * 0.3, lit: '#fff4e0', dark: '#3a2e20', la: 0.4, da: 0.5 });
    c.save(); path(c, cut); c.clip();
    var yy = h * 0.4; while (yy < h * 0.6) { var th = h * (0.004 + R() * 0.009), dip = h * 0.055; c.fillStyle = pick(R, ['rgba(80,60,45,.4)', 'rgba(255,240,215,.22)', 'rgba(120,95,70,.3)', 'rgba(60,45,35,.35)']); c.beginPath(); c.moveTo(w * 0.65, yy + dip); c.lineTo(w * 0.84, yy - dip * 0.15); c.lineTo(w * 0.84, yy - dip * 0.15 + th); c.lineTo(w * 0.65, yy + dip + th); c.closePath(); c.fill(); yy += th; }
    var tg2 = c.createLinearGradient(0, h * 0.455, 0, h * 0.485); tg2.addColorStop(0, 'rgba(30,25,15,.5)'); tg2.addColorStop(1, 'rgba(30,25,15,0)'); c.fillStyle = tg2; c.fillRect(w * 0.65, h * 0.44, w * 0.2, h * 0.05);
    streaks(c, w * 0.66, h * 0.47, w * 0.16, h * 0.07, Math.round(w / u * 0.08), '#3a2e20', 0.15, R, u * 0.5);
    c.restore();
    for (i = 0; i < n2; i++) grass(c, cut[i][0], cut[i + 1][0], cut[i][1] + u * 0.2, u * 1.3, 5, ['#4d7a36', '#6d9a45', '#89a95a'], R, Math.max(0.4, u * 0.13));
    for (i = 0; i < 5; i++) crown(c, w * (0.67 + R() * 0.15), h * (0.458 - R() * 0.008), u * (0.6 + R() * 0.4), LEAF.sum, R);
    /* 산자락의 숲(현무암 앞은 나무가 낮아 바위가 드러난다) */
    forest(c, -u * 4, w * 0.45, h * 0.53, h * 0.61, u * 2.4, LEAF.sum, R, 1.2, ['#dfe9e0', 0.3]);
    forest(c, w * 0.59, w + u * 4, h * 0.53, h * 0.61, u * 2.4, LEAF.sum, R, 1.2, ['#dfe9e0', 0.3]);
    forest(c, w * 0.44, w * 0.6, h * 0.565, h * 0.61, u * 1.9, LEAF.sum, R, 1.2, ['#dfe9e0', 0.3]);
    /* 들판: 마늘밭 줄무늬와 논 */
    var hz = h * 0.6, rows = 9, ys = []; for (i = 0; i <= rows; i++) ys.push(hz + (h - hz) * Math.pow(i / rows, 1.5));
    c.fillStyle = '#a9c26f'; c.fillRect(0, hz, w, h - hz);
    for (var r = 0; r < rows; r++) { var x = -R() * w * 0.1; while (x < w) { var fw = w * (0.08 + R() * 0.12) * (0.5 + r / rows), fy0 = ys[r], fy1 = ys[r + 1], col = pick(R, ['#a9c66d', '#c8cf78', '#93b85c', '#bccd7a', '#b49a6c', '#d2c46e']); c.fillStyle = mix(col, '#e8eee2', Math.pow(1 - r / rows, 2) * 0.4); c.fillRect(x, fy0, fw, fy1 - fy0); if (col === '#b49a6c') { c.strokeStyle = 'rgba(70,120,50,.7)'; c.lineWidth = Math.max(0.5, (fy1 - fy0) * 0.12); for (var q = 1; q < 5; q++) { c.beginPath(); c.moveTo(x, fy0 + (fy1 - fy0) * q / 5); c.lineTo(x + fw, fy0 + (fy1 - fy0) * q / 5); c.stroke(); } } c.strokeStyle = 'rgba(245,238,205,.6)'; c.lineWidth = Math.max(0.5, u * 0.3 * (r + 1) / rows); c.strokeRect(x, fy0, fw, fy1 - fy0); x += fw; } }
    /* 못(저수지) */
    var px = w * 0.24, py = h * 0.74, prx = w * 0.12, pry = h * 0.045;
    ell(c, px + prx * 0.04, py + pry * 0.1, prx * 1.08, pry * 1.25, 0, '#7f9a5c');
    var pg = c.createLinearGradient(0, py - pry, 0, py + pry); pg.addColorStop(0, '#5d8fa8'); pg.addColorStop(0.5, '#8fbfd6'); pg.addColorStop(1, '#cde6ef'); ell(c, px, py, prx, pry, 0, pg);
    c.save(); c.beginPath(); c.ellipse(px, py, prx, pry, 0, 0, TAU); c.clip(); c.fillStyle = 'rgba(52,95,62,.45)'; c.beginPath(); c.ellipse(px - prx * 0.1, py - pry * 0.55, prx * 0.9, pry * 0.35, 0, 0, TAU); c.fill(); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = Math.max(0.5, u * 0.2); for (i = 0; i < 6; i++) { var wy = py - pry * 0.2 + i * pry * 0.15; c.beginPath(); c.moveTo(px - prx * 0.6 + R() * prx * 0.4, wy); c.lineTo(px + prx * 0.1 + R() * prx * 0.4, wy); c.stroke(); } c.restore();
    c.strokeStyle = 'rgba(60,80,40,.5)'; c.lineWidth = Math.max(0.6, u * 0.25); c.beginPath(); c.ellipse(px, py, prx, pry, 0, Math.PI * 0.05, Math.PI * 0.95); c.stroke();
    /* 마을: 기와집과 새 집 */
    forest(c, w * 0.53, w * 0.97, h * 0.755, h * 0.8, u * 2.3, LEAF.sum, R, 0.9);
    village(c, w * 0.58, w * 0.93, h * 0.8, h * 0.88, 8, u * 2.4, R, 'mix');
    forest(c, w * 0.5, w * 0.57, h * 0.79, h * 0.87, u * 2.2, LEAF.sum, R, 0.8);
    haze(c, w, h * 0.5, h * 0.68, '#eef2e6', 0, 0.35);
    finish(c, w, h, { warm: 0.32 });
  };
  P.fallback = function (c, w, h, R, u) { sky(c, w, h, ['#cfe5f2', '#edf4e4'], 0.5); mountain(c, w, ridgePts(w, h * 0.5, h * 0.12, R), h, '#6f9a6a', R, { trees: u * 0.8 }); finish(c, w, h); };

  /* ---------- 그리기 · 보관 · 나눠 그리기 ---------- */
  var SEED = { basin: 11, conglo: 23, cracks: 37, nuruk: 41, pillars: 53, cliff: 67, slab: 71, slab2: 83, tuff: 97, stromat: 101, talus: 113, caldera: 127 };
  var CACHE = {}, KEYS = [], PIX = 0, MAXPIX = 9e6;
  function store(key, canvas) {
    if (canvas.width * canvas.height > 2.5e6) return;
    var cc = document.createElement('canvas'); cc.width = canvas.width; cc.height = canvas.height; cc.getContext('2d').drawImage(canvas, 0, 0);
    CACHE[key] = cc; KEYS.push(key); PIX += cc.width * cc.height;
    while (PIX > MAXPIX && KEYS.length > 1) { var k = KEYS.shift(), o = CACHE[k]; if (o) { PIX -= o.width * o.height; o.width = o.height = 0; delete CACHE[k]; } }
  }
  function draw(canvas, id, opt) {
    opt = opt || {}; var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var cw = opt.w || canvas.clientWidth || canvas.width || 320, ch = opt.h || canvas.clientHeight || canvas.height || 180;
    var W = Math.max(1, Math.round(cw * dpr)), H = Math.max(1, Math.round(ch * dpr)), key = id + '|' + W + 'x' + H;
    canvas.width = W; canvas.height = H;
    var c = canvas.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0);
    if (CACHE[key]) { c.drawImage(CACHE[key], 0, 0); c.setTransform(W / cw, 0, 0, H / ch, 0, 0); return { w: cw, h: ch }; }
    D = W / cw; c.setTransform(D, 0, 0, D, 0, 0); c.clearRect(0, 0, cw, ch);
    try { c.save(); (P[id] || P.fallback)(c, cw, ch, rng(SEED[id] || 7), Math.sqrt(cw * ch) / 100); c.restore(); store(key, canvas); }
    catch (e) { if (window.console) console.warn('scene', id, e); canvas.width = W; c = canvas.getContext('2d'); c.setTransform(D, 0, 0, D, 0, 0); c.fillStyle = '#9fb8a8'; c.fillRect(0, 0, cw, ch); }
    return { w: cw, h: ch };
  }
  var Q = [], busy = false;
  function pump() {
    if (busy) return; busy = true;
    var run = function () { var t0 = Date.now(); while (Q.length && Date.now() - t0 < 12) { var q = Q.shift(); if (q[0].isConnected) draw(q[0], q[1]); } if (Q.length) requestAnimationFrame(run); else busy = false; };
    requestAnimationFrame(run);
  }
  /* opt.lazy: 목록의 그림처럼 많을 때는 화면을 먼저 띄우고 한 장씩 그린다(이미 그려 둔 크기는 바로 붙인다) */
  function paint(canvas, id, opt) {
    if (opt && opt.lazy) {
      var dpr = Math.min(window.devicePixelRatio || 1, 2), cw = canvas.clientWidth || canvas.width, ch = canvas.clientHeight || canvas.height;
      if (CACHE[id + '|' + Math.max(1, Math.round(cw * dpr)) + 'x' + Math.max(1, Math.round(ch * dpr))]) return draw(canvas, id);
      for (var i = 0; i < Q.length; i++) if (Q[i][0] === canvas) { Q[i][1] = id; return; }
      Q.push([canvas, id]); pump(); return;
    }
    return draw(canvas, id, opt);
  }

  /* ---------- 시간 여행(과거 환경 겹쳐 보기) ---------- */
  function label(c, w, h, txt) {
    c.save(); var F = function (s) { return '600 ' + s + 'px "IBM Plex Sans KR", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif'; }, fs = Math.max(13, Math.round(w * 0.036)); c.font = F(fs);
    while (fs > 10 && c.measureText(txt).width + 30 > w - 104) { fs--; c.font = F(fs); }
    c.textAlign = 'center'; c.textBaseline = 'middle';
    var tw = c.measureText(txt).width + 30, cx = (w - 58) / 2, y = Math.min(h * 0.44, 246), bh = fs + 20;
    c.shadowColor = 'rgba(0,0,0,.45)'; c.shadowBlur = 14; c.shadowOffsetY = 3;
    var g = c.createLinearGradient(0, y - bh / 2, 0, y + bh / 2); g.addColorStop(0, 'rgba(24,36,31,.88)'); g.addColorStop(1, 'rgba(8,14,12,.88)'); c.fillStyle = g;
    rrect(c, cx - tw / 2, y - bh / 2, tw, bh, bh / 2); c.fill(); c.shadowColor = 'transparent'; c.shadowBlur = 0; c.shadowOffsetY = 0;
    c.strokeStyle = 'rgba(255,211,107,.5)'; c.lineWidth = 1; c.stroke();
    c.fillStyle = '#ffd36b'; c.fillText(txt, cx, y + 1); c.restore();
  }
  function water(c, w, h, top, a, tm, col) {
    var g = c.createLinearGradient(0, top, 0, h); g.addColorStop(0, col || 'rgba(120,190,225,' + a + ')'); g.addColorStop(1, col || 'rgba(30,90,140,' + Math.min(1, a + 0.18) + ')');
    var wave = function (x) { return top + Math.sin(x / w * 14 + tm * 2) * h * 0.008; };
    c.fillStyle = g; c.beginPath(); c.moveTo(0, h); c.lineTo(0, top); for (var x = 0; x <= w; x += w / 30) c.lineTo(x, wave(x)); c.lineTo(w, h); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(255,255,255,' + Math.min(0.7, a + 0.15) + ')'; c.lineWidth = 1.5; c.beginPath(); for (x = 0; x <= w; x += w / 30) { if (x) c.lineTo(x, wave(x)); else c.moveTo(x, wave(x)); } c.stroke();
  }
  function arrow(c, x0, y0, x1, y1, col, lw) {
    var a = Math.atan2(y1 - y0, x1 - x0), s = (lw || 3) * 3.2;
    function draw1(cl, ex) { c.strokeStyle = cl; c.fillStyle = cl; c.lineWidth = (lw || 3) + ex; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1 - Math.cos(a) * s * 0.5, y1 - Math.sin(a) * s * 0.5); c.stroke(); c.beginPath(); c.moveTo(x1, y1); c.lineTo(x1 - s * Math.cos(a - 0.45), y1 - s * Math.sin(a - 0.45)); c.lineTo(x1 - s * Math.cos(a + 0.45), y1 - s * Math.sin(a + 0.45)); c.closePath(); if (ex) c.stroke(); c.fill(); }
    draw1('rgba(0,0,0,.3)', 2.5); draw1(col, 0);
  }
  function puff(c, x, y, r, col) { for (var i = 0; i < 5; i++) ell(c, x + Math.cos(i * 1.3) * r * 0.6, y + Math.sin(i * 1.7) * r * 0.4, r * 0.7, r * 0.6, 0, col); for (i = 0; i < 3; i++) ell(c, x + Math.cos(i * 1.3) * r * 0.6 - r * 0.15, y + Math.sin(i * 1.7) * r * 0.4 - r * 0.2, r * 0.42, r * 0.34, 0, 'rgba(255,255,255,.16)'); }
  function dinoSil(c, x, y, s, kind, ph, col) {
    c.save(); c.translate(x, y); var leg = Math.sin(ph) * s * 0.12, base = col || 'rgba(20,35,28,.86)';
    c.fillStyle = 'rgba(0,0,0,.2)'; c.beginPath(); c.ellipse(0, s * 0.02, s * (kind === 'sauro' ? 0.95 : 0.5), s * 0.06, 0, 0, TAU); c.fill();
    c.fillStyle = base;
    if (kind === 'sauro') {
      c.beginPath(); c.moveTo(-s * 1.55, -s * 0.3); c.bezierCurveTo(-s * 1.0, -s * 0.5, -s * 0.7, -s * 0.86, -s * 0.05, -s * 0.86); c.bezierCurveTo(s * 0.35, -s * 0.86, s * 0.55, -s * 0.8, s * 0.75, -s * 1.1); c.bezierCurveTo(s * 0.92, -s * 1.38, s * 1.05, -s * 1.55, s * 1.22, -s * 1.56); c.bezierCurveTo(s * 1.36, -s * 1.57, s * 1.42, -s * 1.5, s * 1.34, -s * 1.44); c.bezierCurveTo(s * 1.18, -s * 1.38, s * 1.02, -s * 1.15, s * 0.84, -s * 0.78); c.bezierCurveTo(s * 0.66, -s * 0.46, s * 0.4, -s * 0.36, s * 0.1, -s * 0.34); c.lineTo(-s * 0.5, -s * 0.36); c.bezierCurveTo(-s * 0.9, -s * 0.36, -s * 1.2, -s * 0.31, -s * 1.55, -s * 0.3); c.closePath(); c.fill();
      [-0.42, -0.24, 0.2, 0.38].forEach(function (lx, i) { var o = i % 2 ? leg : -leg; rrect(c, lx * s + o - s * 0.07, -s * 0.46, s * 0.15, s * 0.47, s * 0.05); c.fill(); });
    } else {
      var q = kind === 'ornithoQ';
      c.save(); c.rotate(q ? 0.25 : 0);
      c.beginPath(); c.moveTo(-s * 1.25, -s * 0.52); c.bezierCurveTo(-s * 0.8, -s * 0.62, -s * 0.45, -s * 0.9, -s * 0.05, -s * 0.9); c.bezierCurveTo(s * 0.28, -s * 0.9, s * 0.42, -s * 0.86, s * 0.52, -s * 1.02); c.bezierCurveTo(s * 0.6, -s * 1.14, s * 0.76, -s * 1.16, s * 0.88, -s * 1.08); c.lineTo(s * 0.9, -s * 1.0); c.bezierCurveTo(s * 0.74, -s * 0.98, s * 0.62, -s * 0.9, s * 0.5, -s * 0.72); c.bezierCurveTo(s * 0.36, -s * 0.56, s * 0.1, -s * 0.5, -s * 0.2, -s * 0.52); c.bezierCurveTo(-s * 0.6, -s * 0.5, -s * 0.9, -s * 0.5, -s * 1.25, -s * 0.52); c.closePath(); c.fill();
      c.restore();
      rrect(c, -s * 0.1 + leg, -s * 0.6, s * 0.11, s * 0.61, s * 0.04); c.fill(); rrect(c, s * 0.05 - leg, -s * 0.6, s * 0.11, s * 0.61, s * 0.04); c.fill();
      if (q) { rrect(c, s * 0.42 + leg, -s * 0.5, s * 0.08, s * 0.51, s * 0.03); c.fill(); } else { c.fillRect(s * 0.3, -s * 0.74, s * 0.2, s * 0.06); }
    }
    c.restore();
  }
  var FX = {};
  FX.dino = function (c, w, h, t, tm, baby) {
    if (t > 0.72) { water(c, w, h, h * 0.62, 0.42, tm); c.fillStyle = 'rgba(200,170,120,.3)'; c.fillRect(0, 0, w, h * 0.62);
      if (baby) { var cyc = (tm * 0.12) % 1, x = w * (0.1 + cyc * 0.8), kind = cyc < 0.42 ? 'ornitho' : (cyc < 0.52 ? 'ornitho' : 'ornithoQ'); var ph = cyc >= 0.42 && cyc < 0.52 ? 0 : tm * 6; for (var i = 0; i < 18; i++) { var cx = 0.1 + i / 18 * 0.8; if (cx < 0.1 + cyc * 0.8) foot(c, 'ornitho', w * cx, h * 0.7 + (i % 2 ? 6 : -6), 5, Math.PI / 2, 'rgba(40,30,20,.5)'); } dinoSil(c, x, h * 0.68, w * 0.09, kind, ph); dinoSil(c, x - w * 0.16, h * 0.62, w * 0.08, kind, ph + 1); label(c, w, h, cyc < 0.42 ? '두 발로 걷는 중' : (cyc < 0.52 ? '차렷! 잠깐 멈춤' : '네 발로 천천히')); }
      else { for (var k = 0; k < 3; k++) { var xx = ((tm * 0.03 + k * 0.33) % 1.3 - 0.15) * w; dinoSil(c, xx, h * (0.62 + k * 0.06), w * (0.13 - k * 0.015), 'sauro', tm * 3 + k); } dinoSil(c, ((tm * 0.06 + 0.5) % 1.3 - 0.15) * w, h * 0.86, w * 0.07, 'ornitho', tm * 7); } }
    else if (t > 0.45) { var n = Math.floor(((tm * 0.35) % 1) * 6) + 1; for (var j = 0; j < n; j++) { c.fillStyle = j % 2 ? 'rgba(150,110,70,.55)' : 'rgba(180,140,95,.55)'; c.fillRect(0, h * (0.86 - j * 0.09), w, h * 0.09); c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(0, h * (0.86 - j * 0.09), w, 1.5); } label(c, w, h, '새 퇴적물이 발자국을 덮는다'); }
    else if (t > 0.18) { var a = (0.5 + 0.5 * Math.sin(tm * 1.2)) * 0.7; c.save(); c.translate(w * 0.5, h * 0.55); c.rotate(-a * 0.7); c.fillStyle = 'rgba(190,150,110,.6)'; c.fillRect(-w * 0.4, -h * 0.03, w * 0.8, h * 0.06); c.strokeStyle = '#fff'; c.lineWidth = 2; c.strokeRect(-w * 0.4, -h * 0.03, w * 0.8, h * 0.06); c.restore(); arrow(c, w * 0.78, h * 0.42, w * 0.86, h * 0.72, '#ff7a59', 4); label(c, w, h, '칼데라 쪽이 꺼지며 지층이 기운다 (' + Math.round(a * 57) + '°)'); }
  };
  FX.baby = function (c, w, h, t, tm) { FX.dino(c, w, h, t, tm, true); };
  FX.lake = function (c, w, h, t, tm) {
    if (t > 0.72) { water(c, w, h, h * 0.16, 0.5, tm); for (var i = 0; i < 60; i++) { var x = (i * 73 % 100) / 100 * w, y = ((i * 37 % 100) / 100 + tm * 0.03 * (1 + i % 3)) % 1; ell(c, x, h * (0.18 + y * 0.8), 1.6, 1.6, 0, 'rgba(60,50,40,.7)'); } }
    else if (t > 0.45) { water(c, w, h, h * 0.3, 0.4, tm); var n = Math.floor(((tm * 0.3) % 1) * 8) + 1; for (var j = 0; j < n; j++) { c.fillStyle = j % 2 ? 'rgba(50,55,60,.8)' : 'rgba(80,84,88,.8)'; c.fillRect(0, h * (0.96 - j * 0.035), w, h * 0.035); } label(c, w, h, '고운 진흙이 한 겹씩 가라앉는다'); }
    else if (t > 0.18) { water(c, w, h, h * (0.5 + 0.3 * ((tm * 0.1) % 1)), 0.35, tm); arrow(c, w * 0.2, h * 0.84, w * 0.5, h * 0.84, '#bfe6ff', 4); label(c, w, h, '호수가 사라지고 강이 절벽을 깎는다'); }
  };
  FX.sandwave = function (c, w, h, t, tm) {
    if (t <= 0.18) return; water(c, w, h, h * 0.3, t > 0.72 ? 0.45 : 0.3, tm);
    for (var d = 0; d < 4; d++) { var x = ((tm * 0.05 + d * 0.3) % 1.2 - 0.1) * w, y = h * 0.82; c.fillStyle = 'rgba(214,176,90,.88)'; c.beginPath(); c.moveTo(x - w * 0.16, y); c.quadraticCurveTo(x - w * 0.02, y - h * 0.13, x + w * 0.03, y - h * 0.12); c.lineTo(x + w * 0.09, y); c.closePath(); c.fill(); c.fillStyle = 'rgba(255,240,200,.3)'; c.beginPath(); c.moveTo(x - w * 0.16, y); c.quadraticCurveTo(x - w * 0.02, y - h * 0.13, x + w * 0.03, y - h * 0.12); c.quadraticCurveTo(x - w * 0.04, y - h * 0.08, x - w * 0.16, y); c.fill(); c.strokeStyle = 'rgba(120,85,30,.7)'; c.lineWidth = 1.5; for (var k = 0; k < 4; k++) { c.beginPath(); c.moveTo(x - w * 0.02 + k * w * 0.014, y - h * 0.12 + k * h * 0.01); c.lineTo(x + w * 0.035 + k * w * 0.014, y); c.stroke(); } }
    for (var a = 0; a < 3; a++) arrow(c, w * (0.12 + a * 0.3), h * (0.45 + a * 0.06), w * (0.3 + a * 0.3), h * (0.45 + a * 0.06), 'rgba(255,255,255,.9)', 3);
    c.fillStyle = 'rgba(214,176,90,.88)'; c.fillRect(0, h * 0.82, w, h * 0.18); if (t <= 0.72) label(c, w, h, t > 0.45 ? '모래 언덕의 내리막에 사층리가 생긴다' : '모래가 굳어 사암이 된다');
  };
  FX.flood = function (c, w, h, t, tm) {
    if (t <= 0.18) return; if (t > 0.45) { c.fillStyle = 'rgba(150,110,70,' + (t > 0.72 ? 0.55 : 0.4) + ')'; c.fillRect(0, h * 0.25, w, h * 0.75); for (var i = 0; i < 26; i++) { var x = ((i * 0.137 + tm * (0.05 + (i % 4) * 0.02)) % 1.1 - 0.05) * w, y = h * (0.35 + (i * 0.618 % 1) * 0.55), s = 5 + (i % 5) * 4; c.save(); c.translate(x, y); c.rotate(tm * 2 + i); pebble(c, 0, 0, s * 1.3, s, 0, ['#9c9a94', '#e8e3d8', '#b7a59a'][i % 3], 'rgba(40,30,20,.35)'); c.restore(); } for (var a = 0; a < 3; a++) arrow(c, w * 0.12, h * (0.4 + a * 0.18), w * 0.34, h * (0.44 + a * 0.18), 'rgba(255,255,255,.85)', 3); label(c, w, h, t > 0.72 ? '산에서 평지로: 부채꼴로 퍼지는 자갈 하천' : '홍수가 자갈과 바위를 굴린다'); }
    else { c.fillStyle = 'rgba(120,150,180,.25)'; c.fillRect(0, h * 0.7, w, h * 0.3); label(c, w, h, '물이 빠지고 자갈이 포개져 남는다'); }
  };
  FX.crack = function (c, w, h, t, tm) {
    if (t > 0.72) { water(c, w, h, h * 0.5, 0.35, tm); c.fillStyle = 'rgba(90,55,70,.5)'; c.fillRect(0, h * 0.5, w, h * 0.5); for (var i = 0; i < 40; i++) { var x = (i * 61 % 100) / 100 * w, y = ((i * 29 % 100) / 100 + tm * 0.5) % 1; c.strokeStyle = 'rgba(190,225,255,.8)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x, y * h * 0.5); c.lineTo(x - 3, y * h * 0.5 + 12); c.stroke(); } }
    else if (t > 0.45) { var g = (tm * 0.25) % 1; glow(c, w * 0.82, h * 0.14, h * 0.16, '#fff0b0', 0.7, 'source-over'); ell(c, w * 0.82, h * 0.14, h * 0.05, h * 0.05, 0, '#ffd36b'); for (var r = 0; r < 8; r++) arrow(c, w * 0.82 + Math.cos(r * 0.785) * h * 0.07, h * 0.14 + Math.sin(r * 0.785) * h * 0.07, w * 0.82 + Math.cos(r * 0.785) * h * 0.1, h * 0.14 + Math.sin(r * 0.785) * h * 0.1, '#ffd36b', 2); c.strokeStyle = '#1a1014'; c.lineWidth = 3; for (var k = 0; k < 8; k++) { var cx = w * (0.08 + k * 0.12); c.beginPath(); c.moveTo(cx, h * 0.3); c.lineTo(cx + Math.sin(k) * 6, h * (0.3 + g * (0.2 + (k % 3) * 0.08))); c.stroke(); } label(c, w, h, '건기: 진흙이 마르며 갈라진다'); }
    else if (t > 0.18) { for (var p = 0; p < 50; p++) { var px = w * (0.08 + (p % 8) * 0.12) + ((p * 7) % 9 - 4), py = ((p * 0.21 + tm * 0.4) % 1); ell(c, px, h * (0.12 + py * 0.4), 2.2, 2.2, 0, '#ecd9a6'); } arrow(c, w * 0.1, h * 0.22, w * 0.36, h * 0.22, '#ecd9a6', 4); label(c, w, h, '홍수: 모래가 틈으로 쏟아져 들어간다'); }
  };
  FX.topple = function (c, w, h, t, tm) {
    if (t <= 0.18) return; var bx = w * 0.3, by = h * 0.24, bw = w * 0.4, bh = h * 0.5;
    if (t > 0.72) { c.fillStyle = 'rgba(60,66,72,.85)'; c.fillRect(bx, by, bw, bh); c.strokeStyle = 'rgba(255,255,255,.25)'; for (var k = 1; k < 10; k++) { c.beginPath(); c.moveTo(bx, by + bh * k / 10); c.lineTo(bx + bw, by + bh * k / 10); c.stroke(); } }
    else if (t > 0.45) { c.fillStyle = 'rgba(60,66,72,.8)'; c.fillRect(bx, by, bw, bh); c.strokeStyle = '#ffd36b'; c.lineWidth = 3; var n = Math.floor(((tm * 0.3) % 1) * 4) + 1; for (var j = 1; j <= n; j++) { c.beginPath(); c.moveTo(bx + bw * j / 5, by); c.lineTo(bx + bw * j / 5, by + bh); c.stroke(); } label(c, w, h, '수직 절리가 암반을 기둥으로 나눈다'); }
    else { var a = (0.5 + 0.5 * Math.sin(tm)) * 0.5; for (var p = 0; p < 4; p++) { c.save(); c.translate(bx + bw * (p + 0.5) / 4 + p * 8, by + bh); c.rotate(a * (p / 3)); c.fillStyle = 'rgba(60,66,72,.8)'; c.fillRect(-bw / 9, -bh * (1 - p * 0.08), bw / 4.6, bh * (1 - p * 0.08)); c.restore(); } arrow(c, w * 0.7, h * 0.3, w * 0.84, h * 0.5, '#ff7a59', 4); label(c, w, h, '기둥이 비탈 쪽으로 기울어 넘어진다'); }
  };
  FX.pyro = function (c, w, h, t, tm) {
    if (t > 0.72) { c.fillStyle = 'rgba(120,180,120,.3)'; c.fillRect(0, h * 0.5, w, h * 0.5); water(c, w, h, h * 0.72, 0.5, tm); glow(c, w * 0.8, h * 0.14, h * 0.14, '#fff2b0', 0.7, 'source-over'); ell(c, w * 0.8, h * 0.14, h * 0.045, h * 0.045, 0, '#ffe08a'); dinoSil(c, w * 0.3, h * 0.72, w * 0.1, 'sauro', tm * 2); }
    else if (t > 0.45) { var f = (tm * 0.12) % 1; for (var i = 0; i < 9; i++) puff(c, w * (f * 1.3 - 0.2 - i * 0.07), h * (0.5 + (i % 3) * 0.12), h * (0.16 - (i % 3) * 0.02), 'rgba(120,120,118,.82)'); c.save(); c.globalCompositeOperation = 'lighter'; for (var s = 0; s < 14; s++) { var ex = w * (f * 1.3 - 0.1 - (s * 0.05)), ey = h * (0.4 + (s * 0.31 % 0.5)); glow(c, ex, ey, 7, '#ff9a4d', 0.9, 'lighter'); ell(c, ex, ey, 2.5, 2.5, 0, '#ffcf8a'); } c.restore(); label(c, w, h, '화쇄류: 뜨거운 화산재 구름이 덮친다'); }
    else if (t > 0.18) { var th = h * 0.5 * ((tm * 0.15) % 1); c.fillStyle = 'rgba(130,140,130,.75)'; c.fillRect(0, h * 0.8 - th, w, th); c.fillStyle = 'rgba(255,255,255,.15)'; c.fillRect(0, h * 0.8 - th, w, 2); label(c, w, h, '화산재가 두껍게 쌓여 굳는다'); }
  };
  FX.grow = function (c, w, h, t, tm) {
    if (t <= 0.18) return; var wet = t > 0.45 && t <= 0.72 ? true : (t > 0.72 ? Math.sin(tm * 0.8) > 0 : false);
    water(c, w, h, h * (wet ? 0.12 : 0.36), 0.36, tm); for (var r = 0; r < 5; r++) { var rg = c.createLinearGradient(0, 0, 0, h * 0.7); rg.addColorStop(0, 'rgba(255,235,150,.4)'); rg.addColorStop(1, 'rgba(255,235,150,0)'); c.strokeStyle = rg; c.lineWidth = 8; c.beginPath(); c.moveTo(w * (0.2 + r * 0.15), 0); c.lineTo(w * (0.1 + r * 0.15), h * 0.7); c.stroke(); }
    var n = Math.floor(((tm * 0.2) % 1) * 6); for (var L = 0; L < n; L++) { c.strokeStyle = wet ? '#f2ead6' : '#5c574c'; c.lineWidth = 4; c.beginPath(); for (var x = 0; x <= 40; x++) { var u = x / 40, y = 0.32 - L * 0.02 - 0.12 * Math.exp(-Math.pow((u - 0.3) / 0.14, 2)) - 0.1 * Math.exp(-Math.pow((u - 0.6) / 0.13, 2)); if (x) c.lineTo(u * w, y * h); else c.moveTo(u * w, y * h); } c.stroke(); }
    for (var b = 0; b < 12; b++) { var bx = w * ((b * 0.083 + 0.04)), by = h * (0.6 - ((tm * 0.15 + b * 0.37) % 1) * 0.4); ell(c, bx, by, 3, 3, 0, 'rgba(255,255,255,.55)'); ell(c, bx - 1, by - 1, 1, 1, 0, 'rgba(255,255,255,.95)'); }
    label(c, w, h, t > 0.72 ? '남세균이 광합성하며 산소 방울을 낸다' : (wet ? '우기: 물이 불고 밝은 층이 자란다' : '건기: 물이 줄고 어두운 층이 생긴다'));
  };
  FX.air = function (c, w, h, t, tm) {
    var season = Math.min(3, Math.floor(t * 4)); var ph = (tm * 0.6) % 1; var cold = 'rgba(120,200,255,.95)', warm = 'rgba(255,140,90,.95)';
    function flow(x0, y0, x1, y1, col, n) { for (var i = 0; i < n; i++) { var p = (ph + i / n) % 1; var x = x0 + (x1 - x0) * p, y = y0 + (y1 - y0) * p; arrow(c, x, y, x + (x1 - x0) * 0.12, y + (y1 - y0) * 0.12, col, 4); } }
    /* 「얼음의 땅 빙계계곡」(2026)의 계절별 공기 흐름 그림을 따름: 여름과 겨울은 흐름이 서로 반대 */
    if (season === 0) { flow(w * 0.5, h * 0.6, w * 0.82, h * 0.74, cold, 3); flow(w * 0.3, h * 0.26, w * 0.42, h * 0.42, warm, 2); c.fillStyle = 'rgba(255,200,120,.12)'; c.fillRect(0, 0, w, h); }
    else if (season === 1) { flow(w * 0.54, h * 0.63, w * 0.74, h * 0.7, cold, 1); for (var i = 0; i < 8; i++) ell(c, w * (0.36 + i * 0.04), h * (0.56 + (i % 3) * 0.03), 5, 5, 0, 'rgba(220,245,255,.9)'); }
    else if (season === 2) { flow(w * 0.84, h * 0.77, w * 0.56, h * 0.63, cold, 3); flow(w * 0.44, h * 0.42, w * 0.34, h * 0.24, warm, 2); c.fillStyle = 'rgba(200,225,255,.22)'; c.fillRect(0, 0, w, h); for (var s = 0; s < 40; s++) ell(c, (s * 61 % 100) / 100 * w, ((s * 29 % 100) / 100 + tm * 0.08) % 1 * h, 2, 2, 0, '#fff'); }
    else { flow(w * 0.44, h * 0.42, w * 0.32, h * 0.24, warm, 3); flow(w * 0.52, h * 0.52, w * 0.46, h * 0.34, warm, 2); c.fillStyle = 'rgba(220,150,70,.12)'; c.fillRect(0, 0, w, h); }
    label(c, w, h, ['여름: 위로 더운 공기가 들고, 아래로 냉기가 나온다(빙혈)', '봄: 아래에 남은 냉기가 약하게 나오기 시작한다', '겨울: 아래로 찬 공기가 들고, 위로 따뜻한 공기가 나온다(온혈)', '가을: 너덜 속에 남은 열로 위쪽의 따뜻한 바람이 세진다'][season]);
  };
  FX.collapse = function (c, w, h, t, tm) {
    if (t > 0.72) { c.fillStyle = 'rgba(40,36,34,.5)'; c.fillRect(0, h * 0.42, w, h * 0.2); for (var i = 0; i < 5; i++) { c.lineCap = 'round'; var x0 = w * 0.5, y0 = h * 0.38, p = (tm * 0.2 + i * 0.2) % 1; c.strokeStyle = 'rgba(255,190,90,.35)'; c.lineWidth = 12; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(x0 + (i - 2) * w * 0.1, y0 + h * 0.06, x0 + (i - 2) * w * 0.2 * p, y0 + h * 0.2 * p); c.stroke(); c.strokeStyle = 'rgba(255,110,50,.95)'; c.lineWidth = 5; c.stroke(); } label(c, w, h, '현무암 용암이 조용히 흘러내린다'); }
    else if (t > 0.45) { var g = (tm * 0.5) % 1; for (var k = 0; k < 8; k++) puff(c, w * 0.5 + Math.sin(k * 2.1 + tm) * w * 0.05 * k * 0.3, h * (0.36 - k * 0.045 * (0.6 + g * 0.6)), h * (0.05 + k * 0.012), 'rgba(110,108,106,.85)'); for (var s = 0; s < 6; s++) puff(c, w * (0.5 + (s % 2 ? 1 : -1) * (0.08 + g * 0.3) * (1 + s * 0.1)), h * 0.44, h * 0.06, 'rgba(140,138,134,.8)'); c.save(); c.globalCompositeOperation = 'lighter'; for (var b = 0; b < 10; b++) { var bx = w * 0.5 + Math.cos(b) * w * 0.2 * g, by = h * 0.3 - Math.abs(Math.sin(b * 1.7)) * h * 0.2 * g + h * 0.2 * g * g; glow(c, bx, by, 9, '#ff9a4d', 0.9, 'lighter'); ell(c, bx, by, 3, 3, 0, '#ffd08a'); } c.restore(); label(c, w, h, '유문암질 마그마 대폭발! 화산재가 솟는다'); }
    else if (t > 0.18) { var d = (0.5 + 0.5 * Math.sin(tm * 0.9)) * h * 0.09; c.strokeStyle = '#ffd36b'; c.lineWidth = 4; for (var L = 0; L < 3; L++) { c.beginPath(); c.moveTo(w * 0.04, h * (0.5 + L * 0.05)); c.quadraticCurveTo(w * 0.5, h * (0.5 + L * 0.05) + d * 2, w * 0.96, h * (0.5 + L * 0.05)); c.stroke(); } arrow(c, w * 0.5, h * 0.3, w * 0.5, h * 0.3 + d + h * 0.06, '#ff7a59', 5); label(c, w, h, '마그마 방이 비어 가운데가 가라앉는다'); }
  };
  FX.erode = function (c, w, h, t, tm) {
    if (t <= 0.18) return; var up = h * (0.36 - 0.14 * Math.min(1, (t - 0.18) / 0.82));
    c.strokeStyle = '#ffd36b'; c.setLineDash([8, 6]); c.lineWidth = 3; c.beginPath(); c.moveTo(0, up); for (var x = 0; x <= w; x += w / 20) c.lineTo(x, up + Math.sin(x / w * 9) * h * 0.02); c.stroke(); c.setLineDash([]);
    c.fillStyle = 'rgba(150,120,90,.25)'; c.fillRect(0, up, w, h * 0.38 - up + h * 0.02);
    if (t > 0.45 && t <= 0.72) { for (var i = 0; i < 50; i++) { var rx = (i * 61 % 100) / 100 * w, ry = ((i * 29 % 100) / 100 + tm * 0.6) % 1; c.strokeStyle = 'rgba(190,225,255,.85)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(rx, ry * h * 0.4); c.lineTo(rx - 3, ry * h * 0.4 + 12); c.stroke(); } for (var a = 0; a < 3; a++) arrow(c, w * (0.3 + a * 0.2), h * 0.5, w * (0.22 + a * 0.2), h * 0.6, '#bfe6ff', 3); }
    label(c, w, h, t > 0.72 ? '과거의 땅은 이 점선만큼 높았다' : (t > 0.45 ? '빗물이 풍화된 부스러기를 씻어 낸다' : '틈이 많은 약한 곳이 깊이 풍화된다'));
  };
  function fx(c, w, h, id, t, tm) { c.clearRect(0, 0, w, h); if (FX[id]) FX[id](c, w, h, t, tm); }

  GEO.scene = { paint: paint, fx: fx };
  /* ‘만들어진 순서’ 그림(steps.js)이 같은 붓과 보관함을 쓰도록 내보낸다. add로 넣은 그림도 paint(canvas, id)로 그린다. */
  GEO.scene.add = function (id, fn, seed) { P[id] = fn; SEED[id] = seed || 7; };
  GEO.scene.kit = {
    rng: rng, mix: mix, tone: tone, rgba: rgba, pick: pick, tex: tex, rockTex: rockTex,
    path: path, poly: poly, ell: ell, rrect: rrect, edge: edge, bandPath: bandPath, shift: shift, lamin: lamin, bedLine: bedLine, spline: spline, ribbon: ribbon,
    sky: sky, glow: glow, haze: haze, cloud: cloud, birds: birds, ridgePts: ridgePts, mountain: mountain, crown: crown, forest: forest, grass: grass, LEAF: LEAF,
    streaks: streaks, specks: specks, pebble: pebble, pillow: pillow, rockBlock: rockBlock, shard: shard, relief: relief, finish: finish,
    foot: foot, person: person, house: house, village: village, arrow: arrow, dinoSil: dinoSil
  };
})();
