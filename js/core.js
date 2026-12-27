/* 의성 지오트립 — 공통 기능: 저장, 아이콘, 알림, 위치(GPS), 오디오 가이드(TTS), 스탬프 */
(function () {
  'use strict';
  var GEO = window.GEO = window.GEO || {};
  GEO.env = { artifact: !!window.GEOTRIP_ARTIFACT, ios: /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) };

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (m) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]; }); }

  /* ---------- 아이콘 ---------- */
  var IC = {
    home: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/>', map: '<path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2-6-2z"/><path d="M9 4v14M15 6v14"/>',
    lens: '<circle cx="12" cy="12" r="3.2"/><path d="M4 8V6a2 2 0 012-2h2M16 4h2a2 2 0 012 2v2M20 16v2a2 2 0 01-2 2h-2M8 20H6a2 2 0 01-2-2v-2"/>',
    book: '<path d="M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2V5z"/><path d="M19 19v2H6"/>', pass: '<path d="M3 8a2 2 0 012-2h14a2 2 0 012 2v2a2 2 0 000 4v2a2 2 0 01-2 2H5a2 2 0 01-2-2v-2a2 2 0 000-4V8z"/><path d="M14 6v12" stroke-dasharray="2 3"/>',
    play: '<path d="M7 4l13 8-13 8V4z" fill="currentColor"/>', pause: '<path d="M7 4h3v16H7zM14 4h3v16h-3z" fill="currentColor"/>', next: '<path d="M5 4l10 8-10 8V4z" fill="currentColor"/><path d="M19 5v14"/>', prev: '<path d="M19 4L9 12l10 8V4z" fill="currentColor"/><path d="M5 5v14"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>', back: '<path d="M15 5l-7 7 7 7"/>', pin: '<path d="M12 21s7-6.2 7-11.5A7 7 0 005 9.5C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
    nav: '<path d="M3 11l18-8-8 18-2-8-8-2z"/>', check: '<path d="M5 12l5 5 9-10"/>', bulb: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 00-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0012 3z"/>',
    tools: '<path d="M14.5 6.5a4 4 0 005 5L10 21a2.1 2.1 0 01-3-3l9.5-9.5"/><path d="M14.5 6.5L17 4l3 3-2.5 2.5"/>', angle: '<path d="M4 20h16M4 20L18 6"/><path d="M11 20a7 7 0 00-2.1-5"/>',
    speed: '<path d="M5 18a8 8 0 1114 0"/><path d="M12 14l4-5"/>', note: '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>', cam: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>', gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>',
    search: '<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/>', sound: '<path d="M4 10v4h4l5 4V6l-5 4H4z"/><path d="M17 9a4 4 0 010 6M19.5 6.5a8 8 0 010 11"/>', time: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    route: '<circle cx="6" cy="18" r="2.2"/><circle cx="18" cy="6" r="2.2"/><path d="M8 18c9 0 1-12 8-12"/>', quiz: '<circle cx="12" cy="12" r="9.5"/><path d="M9.5 9.5a2.6 2.6 0 114.3 2c-.9.8-1.8 1.3-1.8 2.7M12 17.3v.2"/>',
    az: '<path d="M3 18l4-12 4 12M4.5 14h5M14 8h6l-6 10h6"/>', shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3z"/>', layers: '<path d="M12 3l9 5-9 5-9-5 9-5z"/><path d="M3 13l9 5 9-5M3 17l9 5 9-5"/>',
    foot: '<path d="M12 9c3 0 5 2.5 5 6s-2 6-5 6-5-2.5-5-6 2-6 5-6z"/><ellipse cx="9.3" cy="5.5" rx="1.5" ry="2"/><ellipse cx="14.7" cy="5.5" rx="1.5" ry="2"/>',
    compass: '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5 5-2z"/>', list: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>', photo: '<path d="M4 5h16v14H4z"/><path d="M4 16l5-5 4 4 3-3 4 4"/><circle cx="9" cy="9" r="1.5"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>', copy: '<path d="M9 9h10v11H9z"/><path d="M5 15V4h10"/>', plus: '<path d="M12 5v14M5 12h14"/>', star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9L12 3z"/>',
    story: '<path d="M5 4h11a3 3 0 013 3v13H8a3 3 0 01-3-3V4z"/><path d="M9 8h6M9 12h6"/>', bag: '<path d="M6 8h12l1 12H5L6 8z"/><path d="M9 8V6a3 3 0 016 0v2"/>'
  };
  function ic(n) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (IC[n] || '') + '</svg>'; }

  /* ---------- 저장 ---------- */
  var KEY = 'geotrip.v1';
  var def = { profile: { name: '', cls: '' }, stamps: {}, quiz: {}, looks: {}, pack: {}, read: {}, notes: [], prefs: { font: 'm', theme: 'auto', rate: 1, loc: false, decl: true, mode: 'std', words: true, voice: '' } };
  var state = def;
  try { var raw = JSON.parse(localStorage.getItem(KEY) || '{}'); state = Object.assign({}, def, raw); state.prefs = Object.assign({}, def.prefs, raw.prefs || {}); state.profile = Object.assign({}, def.profile, raw.profile || {}); if (!state.read || typeof state.read !== 'object') state.read = {}; } catch (e) { state = def; }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); return true; } catch (e) { return false; } }
  var themed = false;
  function applyPrefs() { var r = document.documentElement; if (state.prefs.theme !== 'auto') { r.setAttribute('data-theme', state.prefs.theme); themed = true; } else if (themed || !GEO.env.artifact) { r.removeAttribute('data-theme'); themed = false; } if (state.prefs.font === 'm') r.removeAttribute('data-font'); else r.setAttribute('data-font', state.prefs.font); }

  /* ---------- 알림 ---------- */
  var toastT;
  function toast(msg, ms) { var t = $('.toast'); if (!t) { t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); } t.textContent = msg; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(function () { t.hidden = true; }, ms || 2600); }
  function sheet(html) { closeSheet(); var bg = document.createElement('div'); bg.className = 'sheet-bg'; bg.innerHTML = '<div class="sheet" role="dialog" aria-modal="true"><div class="grab"></div>' + html + '</div>'; bg.addEventListener('click', function (e) { if (e.target === bg) closeSheet(); }); document.body.appendChild(bg); return bg.firstChild; }
  function closeSheet() { var s = $('.sheet-bg'); if (s) s.remove(); }

  /* ---------- 위치 ---------- */
  function dist(aLat, aLon, bLat, bLon) { var R = 6371000, r = Math.PI / 180, dLat = (bLat - aLat) * r, dLon = (bLon - aLon) * r; var x = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(aLat * r) * Math.cos(bLat * r) * Math.sin(dLon / 2) * Math.sin(dLon / 2); return 2 * R * Math.asin(Math.sqrt(x)); }
  function bearing(aLat, aLon, bLat, bLon) { var r = Math.PI / 180, y = Math.sin((bLon - aLon) * r) * Math.cos(bLat * r), x = Math.cos(aLat * r) * Math.sin(bLat * r) - Math.sin(aLat * r) * Math.cos(bLat * r) * Math.cos((bLon - aLon) * r); return (Math.atan2(y, x) / r + 360) % 360; }
  function fmtDist(m) { return m < 1000 ? Math.round(m / 10) * 10 + 'm' : (m / 1000).toFixed(m < 10000 ? 1 : 0) + 'km'; }
  var geo = {
    pos: null, err: null, id: null, subs: [],
    ok: 'geolocation' in navigator,
    start: function (cb) {
      if (cb) geo.subs.push(cb);
      if (!geo.ok) { geo.err = 'unsupported'; geo.emit(); return; }
      if (geo.id != null) { if (geo.pos && cb) cb(geo); return; }
      geo.id = navigator.geolocation.watchPosition(function (p) { geo.pos = { lat: p.coords.latitude, lon: p.coords.longitude, acc: p.coords.accuracy, alt: p.coords.altitude, t: Date.now() }; geo.err = null; geo.emit(); },
        function (e) { geo.err = e.code === 1 ? 'denied' : 'unavailable'; geo.emit(); if (e.code === 1) geo.stop(); }, { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 });
    },
    stop: function () { if (geo.id != null) { navigator.geolocation.clearWatch(geo.id); geo.id = null; } },
    emit: function () { geo.subs = geo.subs.filter(function (f) { try { return f(geo) !== false; } catch (e) { return false; } }); },
    toSite: function (s) { if (!geo.pos) return null; var d = dist(geo.pos.lat, geo.pos.lon, s.lat, s.lon); if (s.alt) d = Math.min(d, dist(geo.pos.lat, geo.pos.lon, s.alt.lat, s.alt.lon)); return d; },
    nearest: function () { if (!geo.pos) return null; var best = null; GEO.sites.forEach(function (s) { var d = geo.toSite(s); if (!best || d < best.d) best = { s: s, d: d }; }); return best; },
    inside: function (s) { var d = geo.toSite(s); return d != null && d <= s.radius + Math.min(geo.pos.acc || 0, 150); }
  };
  function site(id) { return GEO.sites.filter(function (s) { return s.id === id; })[0]; }

  /* ---------- 스탬프 ---------- */
  function stamp(id, how) { if (state.stamps[id]) return false; state.stamps[id] = { t: Date.now(), how: how }; save(); return true; }
  function stampCount() { return GEO.sites.filter(function (s) { return state.stamps[s.id]; }).length; }
  function quizPerfect(s) { return s.quiz.every(function (q, i) { return state.quiz[s.id + '-' + i] === true; }); }

  /* ---------- 오디오 가이드(기기 음성 + 선생님 목소리 파일) ---------- */
  var synth = window.speechSynthesis;
  /* 괄호 뒤 조사를 괄호 속 말에 맞춘다: 틈(절리)이 → 틈, 절리가 / 사암(모래가 굳은 암석)과 → 사암, 모래가 굳은 암석과 */
  var PAIR = { '이': ['이', '가'], '가': ['이', '가'], '은': ['은', '는'], '는': ['은', '는'], '을': ['을', '를'], '를': ['을', '를'], '과': ['과', '와'], '와': ['과', '와'],
    '이나': ['이나', '나'], '나': ['이나', '나'], '이며': ['이며', '며'], '며': ['이며', '며'], '이라고': ['이라고', '라고'], '라고': ['이라고', '라고'], '이라는': ['이라는', '라는'], '라는': ['이라는', '라는'] };
  function josa(word, tail) {
    var c = word.charCodeAt(word.length - 1) - 0xAC00, j = c >= 0 && c < 11172 ? c % 28 : -1;   /* 받침 번호: 0 없음, 8 ㄹ, -1 한글 아님 */
    if (j < 0) return tail;
    var m = tail.match(/^(?:으로|로)(.*)$/); if (m) return (j === 0 || j === 8 ? '로' : '으로') + m[1];
    return PAIR[tail] ? PAIR[tail][j ? 0 : 1] : tail;
  }
  /* 소리 내어 읽기 좋게 기호와 단위를 말로 바꾼다. 기기 음성과 녹음 대본이 같은 글을 쓴다 */
  function say(x) {
    return String(x == null ? '' : x)
      /* 괄호 속 말은 쉼표로 끊어 읽는다. 바로 뒤에 조사가 붙으면 조사는 괄호 속 말에 붙인다: 줄무늬(층리)와 → 줄무늬, 층리와 */
      .replace(/\s*\(([^()]*)\)([가-힣]+)/g, function (m, a, t) { a = a.trim(); return a ? ', ' + a + josa(a, t) : t; }).replace(/\s*\(([^()]*)\)/g, ', $1, ')
      .replace(/\s*[=+]\s*/g, ', ').replace(/\s*→\s*/g, ', ').replace(/[·…]/g, ', ').replace(/\s*:\s*(?!\d)/g, ', ')
      .replace(/(\d)\s*~\s*(\d)/g, '$1에서 $2').replace(/~/g, ' ')
      .replace(/(\d)\s*km\b/g, '$1킬로미터').replace(/(\d)\s*cm\b/g, '$1센티미터').replace(/(\d)\s*mm\b/g, '$1밀리미터').replace(/(\d)\s*m\b/g, '$1미터')
      .replace(/(\d)\s*(?:°C|℃)/g, '$1도').replace(/(\d)\s*°/g, '$1도').replace(/(\d)\s*%/g, '$1퍼센트')
      .replace(/\bAR\b/g, '에이알').replace(/[‘’“”"「」『』]/g, '')
      .replace(/,(\s*,)+/g, ',').replace(/\s+,/g, ',').replace(/,\s*([.!?])/g, '$1').replace(/^[\s,]+|[\s,]+$/g, '')
      .replace(/\s{2,}/g, ' ').trim();
  }
  /* 짧은 문장은 이어서 한 번에 읽는다(문장마다 따로 읽으면 뚝뚝 끊겨 기계처럼 들림).
     한 번에 너무 길게 읽히면 일부 브라우저가 중간에 멈추므로 80자 안팎으로 묶고, 아주 긴 문장은 가운데 쉼표에서 나눈다 */
  function chunks(txt) {
    var out = [], cur = '';
    function add(x) { if (cur && cur.length + x.length + 1 > 80) { out.push(cur); cur = x; } else cur = cur ? cur + ' ' + x : x; }
    guide.split(String(txt == null ? '' : txt)).forEach(function (x) {
      x = say(x); if (!x) return;
      if (x.length > 90) { var mid = x.length / 2, best = -1; x.replace(/, /g, function (m, at) { if (best < 0 || Math.abs(at - mid) < Math.abs(best - mid)) best = at; return m; });
        if (best > 20 && best < x.length - 20) { add(x.slice(0, best + 1)); add(x.slice(best + 2)); return; } }
      add(x);
    });
    if (cur) out.push(cur);
    return out;
  }
  /* 목소리 이름으로 짐작한 자연스러움(높을수록 사람 목소리에 가깝다). 엣지의 Natural, 애플의 프리미엄·향상된 음질이 가장 자연스럽다 */
  function vscore(v) {
    var n = ((v.name || '') + ' ' + (v.voiceURI || '')).toLowerCase(), s = 20;
    if (/natural|neural/.test(n)) s = 100;
    else if (/premium|프리미엄/.test(n)) s = 95;
    else if (/enhanced|향상|고품질/.test(n)) s = 85;
    else if (/siri/.test(n)) s = 85;
    else if (/google/.test(n)) s = 60;
    else if (/samsung|smt|삼성/.test(n)) s = 50;
    else if (/yuna|유나|sora|minsu|jian|suhyun|narae/.test(n)) s = 35;
    if (/eloquence|eddy|\bflo\b|grandma|grandpa|\breed\b|rocko|sandy|shelley|bubbles|jester|superstar|trinoids|whisper|wobble|zarvox|bad news/.test(n)) s = 0;
    else if (/heami|해미/.test(n) && s < 100) s = 10;
    if (/compact/.test(n)) s -= 5;
    return s;
  }
  /* 3: 사람 같은 목소리, 2: 자연스러운 편, 1: 보통(이름으로 알 수 없음), 0: 기계음에 가까움 */
  function vgrade(v) { var s = v ? vscore(v) : 0; return s >= 80 ? 3 : s >= 45 ? 2 : s >= 20 ? 1 : 0; }
  function utter(x, v) { var u = new SpeechSynthesisUtterance(x); u.lang = 'ko-KR'; try { if (v) u.voice = v; } catch (e) { } u.rate = state.prefs.rate || 1; u.pitch = 1; return u; }
  /* 선생님 목소리 파일: audio/<f>.mp3. 있으면 그 파일을 틀고, 없으면 기기 음성으로 읽는다. f(파일 이름)는 guide.units()가 정한다 */
  var voice = {
    st: {}, urls: {}, pend: {}, order: [], any: false,
    path: function (f) { return 'audio/' + f + '.mp3'; },
    load: function (f) {
      if (GEO.env.artifact || !window.fetch) { voice.st[f] = 'miss'; return Promise.resolve(null); }
      return fetch(voice.path(f)).then(function (r) { if (!r.ok || /text\/html/i.test(r.headers.get('content-type') || '')) throw 0; voice.st[f] = 'ok'; voice.any = true; return r; })
        .catch(function () { voice.st[f] = 'miss'; return null; });
    },
    get: function (f) {
      if (voice.urls[f]) return Promise.resolve(voice.urls[f]);
      if (voice.st[f] === 'miss') return Promise.resolve(null);
      if (!voice.pend[f]) voice.pend[f] = voice.load(f).then(function (r) { return r ? r.blob() : null; }).then(function (b) {
        delete voice.pend[f];
        if (!b || !b.size) { voice.st[f] = 'miss'; return null; }
        voice.urls[f] = URL.createObjectURL(b); voice.order.push(f); voice.trim(); return voice.urls[f];
      }, function () { delete voice.pend[f]; voice.st[f] = 'miss'; return null; });
      return voice.pend[f];
    },
    /* 메모리를 아끼려고 최근 파일 12개만 붙잡아 둔다(다시 필요하면 기기에 저장된 파일에서 금방 읽는다) */
    trim: function () { var keep = 12; while (voice.order.length > keep) { var old = voice.order.shift(); if (old === guide.cur) { voice.order.push(old); keep++; continue; } try { URL.revokeObjectURL(voice.urls[old]); } catch (e) { } delete voice.urls[old]; } },
    /* 선생님용 확인: 파일이 올라가 있는지만 본다(내려받지 않음) */
    head: function (f) {
      if (GEO.env.artifact || !window.fetch) return Promise.resolve(false);
      return fetch(voice.path(f), { method: 'HEAD', cache: 'no-store' }).then(function (r) {
        if (r.status === 404) return false;
        if (r.ok) return !/text\/html/i.test(r.headers.get('content-type') || '');
        return voice.load(f).then(function (x) { return !!x; });
      }).catch(function () { return false; });
    },
    /* 받은 파일을 이 기기에 저장해 주는 서비스 워커가 켜져 있는지: 'ok' 켜짐, 'wait' 아직(앱을 다시 열면 켜짐), 'none' 저장할 수 없는 화면(다른 앱 안에서 연 화면 등).
       앱을 처음 연 직후에는 켜지는 데 몇 초 걸려서 잠깐 기다린다 */
    keeper: function () {
      var sw = null; try { sw = navigator.serviceWorker; } catch (e) { }
      if (!sw || !window.caches) return Promise.resolve('none');
      if (sw.controller) return Promise.resolve('ok');
      return sw.getRegistration().then(function (r) {
        if (!r) return 'none';
        return new Promise(function (done) {
          var t = setTimeout(function () { done(sw.controller ? 'ok' : 'wait'); }, 15000);
          sw.addEventListener('controllerchange', function () { clearTimeout(t); done('ok'); });
        });
      }).catch(function () { return 'none'; });
    },
    /* 이 기기에 정말로 저장된 해설 파일 수(sw.js의 목소리 보관함을 센다) */
    saved: function () {
      if (!window.caches) return Promise.resolve(0);
      return caches.keys().then(function (ks) {
        return Promise.all(ks.filter(function (k) { return /^geotrip-voice-/.test(k); }).map(function (k) { return caches.open(k).then(function (c) { return c.keys(); }); }));
      }).then(function (ls) {
        var has = {};
        ls.forEach(function (l) { l.forEach(function (q) { var m = /\/audio\/([^\/?]+)\.mp3(?:\?|$)/.exec(q.url); if (m) has[m[1]] = 1; }); });
        return guide.units().filter(function (u) { return has[u.f]; }).length;
      }).catch(function () { return 0; });
    },
    /* 서비스 워커는 받은 파일을 조금 뒤에 저장하므로, want개가 될 때까지 4초 안에서 기다리며 센다 */
    settle: function (want) {
      var k = 0;
      return new Promise(function (done) { (function look() { voice.saved().then(function (n) { if (n >= want || ++k > 10) done(n); else setTimeout(look, 400); }); })(); });
    },
    /* 답사 전에: 목소리 파일을 모두 받아 둔다(서비스 워커가 기기에 저장). prog(끝난 수, 전체, 찾은 수). 결과의 found는 받은 수, saved는 저장된 것을 확인한 수 */
    scan: function (prog) {
      var list = guide.units(), i = 0, run = 0, found = 0, bytes = 0, fin = false;
      try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () { }); } catch (e) { }
      return new Promise(function (done) {
        function next() {
          if (i >= list.length) { if (!run && !fin) { fin = true; voice.settle(found).then(function (n) { done({ total: list.length, found: found, bytes: bytes, saved: n }); }); } return; }
          var u = list[i++]; run++;
          voice.load(u.f).then(function (r) { return r ? r.arrayBuffer().then(function (b) { found++; bytes += b.byteLength; }) : null; })
            .catch(function () { }).then(function () { run--; if (prog) prog(i - run, list.length, found); next(); });
        }
        for (var k = 0; k < 4; k++) next();
      });
    }
  };
  /* 아이폰은 사용자가 누른 순간에 한 번 소리를 내 둬야 뒤이어 파일을 틀 수 있어, 아주 짧은 무음을 만든다 */
  var SILENT = null;
  function silent() {
    if (SILENT) return SILENT;
    var n = 400, b = new ArrayBuffer(44 + n), v = new DataView(b), w = function (o, s) { for (var k = 0; k < s.length; k++) v.setUint8(o + k, s.charCodeAt(k)); };
    w(0, 'RIFF'); v.setUint32(4, 36 + n, true); w(8, 'WAVE'); w(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); w(36, 'data'); v.setUint32(40, n, true);
    for (var k = 0; k < n; k++) v.setUint8(44 + k, 128);
    return (SILENT = URL.createObjectURL(new Blob([b], { type: 'audio/wav' })));
  }
  var guide = {
    ok: !!(synth && window.SpeechSynthesisUtterance), q: [], i: -1, site: null, mode: 'std', playing: false, paused: false, onchange: null, onprogress: null, voice: null,
    audio: null, fileAt: -1, cur: null, played: false, unlocked: false, offline: false, onvoices: null,
    /* 이 기기의 한국어 목소리를 자연스러운 순서로 */
    voices: function () {
      var vs = [];
      try { vs = guide.ok ? synth.getVoices().filter(function (v) { return /^ko/i.test(v.lang || '') || /korean|한국/i.test(v.name || ''); }) : []; } catch (e) { }
      return vs.map(function (v, k) { return { v: v, s: vscore(v), k: k }; }).sort(function (a, b) { return b.s - a.s || a.k - b.k; }).map(function (o) { return o.v; });
    },
    score: vscore, grade: vgrade,
    /* 인터넷으로 읽는 목소리(엣지 Natural, 크롬 Google)를 지금 쓸 수 있는지 */
    netOk: function () { return !guide.offline && navigator.onLine !== false; },
    /* 고른 목소리(설정의 voice) → 없으면 가장 자연스러운 목소리. 인터넷이 없으면 기기 안의 목소리만 */
    pickVoice: function () {
      try {
        var vs = guide.voices(), net = guide.netOk(), use = function (v) { return net || v.localService !== false; }, want = state.prefs.voice;
        guide.voice = (want && vs.filter(function (v) { return v.voiceURI === want && use(v); })[0]) || vs.filter(use)[0] || null;
      } catch (e) { guide.voice = null; }
      return guide.voice;
    },
    goLocal: function () { guide.offline = true; return guide.pickVoice(); },
    /* 한 부분을 읽은 뒤 쉬는 시간(ms). 제목 뒤, 낱말 사이, 꼭지가 바뀔 때 사람이 숨 쉬듯 잠깐 쉰다 */
    gapAfter: function (k) { var a = guide.q[k], b = guide.q[k + 1]; if (!a || !b) return 0; var g = a.p || 0; if (a.seg !== b.seg || a.f !== b.f) g = Math.max(g, 700); return Math.round(g / (state.prefs.rate || 1)); },
    /* 해설 대기열과 따로 한 번만 읽기(AR 설명, 목소리 들어 보기). v를 주면 그 목소리로 */
    once: function (txt, v) {
      if (!guide.ok) { toast('이 기기(브라우저)는 음성 읽기를 지원하지 않아요.'); return false; }
      if (guide.playing) guide.stop();
      var parts = chunks(txt), k = 0, my = guide.token = Math.random();
      v = v || guide.voice || guide.pickVoice();
      function next() {
        if (guide.token !== my || k >= parts.length) return;
        var u = utter(parts[k], v);
        u.onend = function () { if (guide.token === my) { k++; next(); } };
        u.onerror = function (e) { if (guide.token !== my || e.error === 'interrupted' || e.error === 'canceled') return; if (v && v.localService === false && guide.netOk()) v = guide.goLocal(); else k++; next(); };
        guide.u = u; try { synth.speak(u); } catch (e) { }
      }
      try { synth.cancel(); } catch (e) { }
      next(); return true;
    },
    /* 문장 단위로 나눈다. 4.25미터처럼 숫자 사이의 점에서는 끊지 않는다 */
    split: function (txt) { return txt.match(/(?:[^.!?]|\.(?=\d))+(?:[.!?]+[”’"')\]]*\s*|$)/g) || [txt]; },
    /* 명소 해설 대기열. f는 그 부분의 목소리 파일 이름: 명소id-0 첫 인사, -w 먼저 알아두기, -1·-2… 해설, -s 30초 요약 */
    build: function (s, mode, opt) { var q = [], id = s.id, words = opt && opt.words != null ? opt.words : state.prefs.words !== false;
      /* p: 그 부분을 읽고 쉬는 시간(ms) */
      if (mode === 'exp') chunks(s.quick).forEach(function (x) { q.push({ seg: -1, t: '30초 요약', x: x, f: id + '-s' }); });
      else {
        q.push({ seg: -1, t: s.name, x: say(s.name + '. ' + s.tag + '.'), f: id + '-0', skip: true, p: 600 });
        /* 처음 듣는 사람을 위해, 해설에 나오는 낱말의 뜻을 먼저 읽어 준다(설정에서 끌 수 있음) */
        if (words && s.words && s.words.length) { q.push({ seg: -1, t: '먼저 알아두기', x: '먼저 알아 둘 낱말입니다.', f: id + '-w', p: 300 }); s.words.forEach(function (w) { q.push({ seg: -1, t: '먼저 알아두기', x: say(w[0] + '. ' + w[1] + '.'), f: id + '-w', p: 350 }); }); }
        s.narr.forEach(function (n, k) { var f = id + '-' + (k + 1); q.push({ seg: k, t: n.t, x: say(n.t + '.'), f: f, p: 350 }); chunks(n.x).forEach(function (x) { q.push({ seg: k, t: n.t, x: x, f: f }); }); });
      }
      return q; },
    /* 개념 카드 읽기: 카드 한 장이 목소리 파일 하나(concept-카드id) */
    concept: function (c, seg) {
      var f = 'concept-' + c.id, q = [{ seg: seg, t: c.t, x: say((c.lv === 'base' ? '기초 ' + c.n + '단계. ' : '') + c.t + '.'), f: f, p: 450 }];
      c.easy.forEach(function (para) { var cs = chunks(para); cs.forEach(function (x, j) { q.push({ seg: seg, t: c.t, x: x, f: f, p: j === cs.length - 1 ? 450 : 0 }); }); });
      q.push({ seg: seg, t: c.t, x: '한 줄 정리.', f: f, p: 250 }); q.push({ seg: seg, t: c.t, x: say(c.tip), f: f }); return q; },
    /* 녹음 대본: 목소리 파일 하나마다 { f, group, label, opt(없어도 되는 파일), text } */
    units: function () {
      var out = [], idx = {};
      function take(q, group, label, opt) { q.forEach(function (it) { var u = idx[it.f]; if (!u) { u = idx[it.f] = { f: it.f, group: group, label: label(it), opt: !!(opt || it.skip), x: [] }; out.push(u); } u.x.push(it.x); }); }
      GEO.sites.forEach(function (s) { var g = s.no + '. ' + s.name;
        take(guide.build(s, 'std', { words: true }), g, function (it) { return it.skip ? '첫 인사' : it.seg < 0 ? '먼저 알아두기' : '해설 ' + (it.seg + 1) + '. ' + it.t; });
        take(guide.build(s, 'exp'), g, function () { return '30초 요약 (핵심만 듣기)'; }, true); });
      GEO.concepts.filter(function (c) { return c.lv === 'base'; }).sort(function (a, b) { return a.n - b.n; }).forEach(function (c) { take(guide.concept(c, 0), '기초 단계 (학습 탭)', function () { return c.n + '단계. ' + c.t; }); });
      GEO.concepts.filter(function (c) { return c.lv !== 'base'; }).forEach(function (c) { take(guide.concept(c, 0), '더 알아보기 카드', function () { return c.t; }, true); });
      out.forEach(function (u) { u.text = u.x.join(' '); delete u.x; });
      return out; },
    unitEnd: function (i) { var f = guide.q[i] && guide.q[i].f, k = i + 1; while (f && k < guide.q.length && guide.q[k].f === f) k++; return k; },
    unlock: function () {
      /* 아이폰은 누른 순간에 음성 읽기도 한 번 깨워 둬야, 소리 파일 다음에 이어지는 기기 음성이 막히지 않는다 */
      if (GEO.env.ios && guide.ok && !guide.ttsOn) { guide.ttsOn = true; try { var z = utter(' ', null); z.volume = 0; synth.speak(z); } catch (e) { } }
      try { var a = guide.audio || (guide.audio = new Audio()); if (guide.unlocked) return; guide.unlocked = true; a.src = silent(); var p = a.play(); if (p && p.catch) p.catch(function () { }); } catch (e) { } },
    /* 명소가 아닌 것(개념 카드 등)을 읽어 줄 때: meta = { id, name, href }, q = [{ seg, t, x, f }] */
    playList: function (meta, q) {
      guide.stop(true); guide.unlock(); guide.site = meta; guide.mode = 'list'; guide.q = q; guide.i = 0; guide.playing = true; guide.paused = false; guide.played = false; guide.speak();
    },
    play: function (s, mode, fromSeg) {
      guide.stop(true); guide.unlock(); guide.site = s; guide.mode = mode || state.prefs.mode || 'std'; guide.q = guide.build(s, guide.mode); guide.i = 0;
      if (fromSeg != null) { for (var k = 0; k < guide.q.length; k++) if (guide.q[k].seg === fromSeg) { guide.i = k; break; } }
      guide.playing = true; guide.paused = false; guide.played = false; guide.speak();
    },
    speak: function () {
      if (guide.i < 0 || guide.i >= guide.q.length) { guide.finish(); return; }
      var it = guide.q[guide.i], first = !(guide.i > 0 && guide.q[guide.i - 1].f === it.f);
      if (it.f && first && voice.st[it.f] !== 'miss') { guide.file(it, false); return; }
      /* 다음 부분이 선생님 목소리면, 첫 인사(이름 읽기)만 기기 음성으로 끼워 넣지 않는다 */
      if (it.skip && first) { var nx = guide.q[guide.unitEnd(guide.i)]; if (nx && voice.st[nx.f] === 'ok') { guide.i = guide.unitEnd(guide.i); guide.speak(); return; } }
      if (guide.audio) { try { guide.audio.pause(); } catch (e) { } } guide.fileAt = -1; guide.cur = null;
      if (!guide.ok) { guide.i = guide.unitEnd(guide.i); guide.speak(); return; }
      if (!guide.voice || (guide.voice.localService === false && !guide.netOk())) guide.pickVoice();
      var v = guide.voice, u = utter(it.x, v), started = false;
      var my = guide.token = Math.random();
      clearTimeout(guide.wait); clearTimeout(guide.dog);
      u.onstart = u.onboundary = function () { started = true; };
      u.onend = function () {
        if (guide.token !== my) return; clearTimeout(guide.dog);
        if (!guide.playing || guide.paused) return;
        guide.played = true; var g = guide.gapAfter(guide.i); guide.i++;
        if (g > 0) guide.wait = setTimeout(function () { if (guide.token === my && guide.playing && !guide.paused) guide.speak(); }, g); else guide.speak();
      };
      u.onerror = function (e) {
        if (guide.token !== my) return; clearTimeout(guide.dog);
        if (e.error === 'interrupted' || e.error === 'canceled') return;
        /* 인터넷으로 읽는 목소리가 끊기면(현장에서 데이터가 약할 때) 기기 안의 목소리로 바꿔 같은 부분을 다시 읽는다 */
        if (v && v.localService === false && guide.netOk()) { guide.goLocal(); if (guide.playing && !guide.paused) guide.speak(); return; }
        guide.i++; if (guide.playing) guide.speak();
      };
      /* 인터넷 목소리가 읽기를 시작하지 못하고 멈춰 있으면 같은 방법으로 바꾼다.
         6초 뒤에도 소리가 나지 않으면 바로, 소리가 나는지 알 수 없는 브라우저는 그 부분을 넉넉히 읽을 시간이 지나도 끝나지 않을 때 */
      if (v && v.localService === false) {
        var stuck = function () { return guide.token === my && !started && guide.playing && !guide.paused; }, swap = function () { guide.goLocal(); guide.speak(); };
        guide.dog = setTimeout(function () {
          if (!stuck()) return;
          if (!synth.speaking) { swap(); return; }
          guide.dog = setTimeout(function () { if (stuck()) swap(); }, Math.round((4000 + it.x.length * 300) / (state.prefs.rate || 1)));
        }, 6000);
      }
      guide.u = u; try { synth.cancel(); synth.speak(u); } catch (e) { guide.finish(); }
      guide.emit();
    },
    /* 선생님 목소리 파일 한 부분을 튼다. cont: 멈췄던 자리에서 이어 듣기 */
    file: function (it, cont) {
      var my = guide.token = Math.random(), at = guide.i;
      try { if (synth) synth.cancel(); } catch (e) { }
      if (!cont) { guide.fileAt = -1; if (guide.audio && guide.cur !== it.f) { try { guide.audio.pause(); } catch (e) { } } }
      voice.get(it.f).then(function (url) {
        if (guide.token !== my) return;
        if (!url) {
          var nx = guide.q[guide.unitEnd(at)];
          return (it.skip && nx && nx.f ? voice.get(nx.f) : Promise.resolve(null)).then(function () { if (guide.token === my) guide.speak(); });
        }
        var a = guide.audio || (guide.audio = new Audio());
        guide.cur = it.f; guide.fileAt = at;
        a.onended = function () { if (guide.token !== my) return; guide.fileAt = -1; guide.cur = null; guide.played = true; guide.i = guide.unitEnd(at); guide.speak(); };
        a.onerror = function () { if (guide.token !== my) return; voice.st[it.f] = 'miss'; guide.fileAt = -1; guide.cur = null; guide.speak(); };
        a.ontimeupdate = function () { if (guide.token === my && guide.onprogress && a.duration) guide.onprogress(at, guide.unitEnd(at), a.currentTime / a.duration); };
        if (a.src !== url) a.src = url; else if (!cont) a.currentTime = 0;
        a.defaultPlaybackRate = a.playbackRate = state.prefs.rate || 1;
        var p = a.play();
        if (p && p.catch) p.catch(function (e) {
          if (guide.token !== my) return;
          if (e && e.name === 'NotAllowedError') { guide.paused = true; guide.token = null; guide.emit(); toast('재생 버튼을 한 번 더 눌러 주세요.'); }
          else if (!e || e.name !== 'AbortError') { voice.st[it.f] = 'miss'; guide.fileAt = -1; guide.cur = null; guide.speak(); }
        });
        guide.emit();
        var n2 = guide.q[guide.unitEnd(at)]; if (n2 && n2.f && n2.f !== it.f) voice.get(n2.f);
      });
    },
    pause: function () { guide.paused = true; guide.token = null; clearTimeout(guide.wait); clearTimeout(guide.dog); try { synth.cancel(); } catch (e) { } if (guide.audio) { try { guide.audio.pause(); } catch (e) { } } guide.emit(); },
    resume: function () { if (!guide.site) return; guide.paused = false; guide.playing = true; var it = guide.q[guide.i];
      if (it && guide.fileAt === guide.i && guide.audio && guide.audio.currentTime > 0 && !guide.audio.ended) guide.file(it, true); else guide.speak(); },
    toggle: function () { if (!guide.playing) return; if (guide.paused) guide.resume(); else guide.pause(); },
    jump: function (d) { if (!guide.playing) return; var cur = guide.q[guide.i] ? guide.q[guide.i].seg : -1, k = guide.i;
      if (d > 0) { while (k < guide.q.length && guide.q[k].seg === cur) k++; } else { while (k > 0 && guide.q[k].seg === cur) k--; var c2 = guide.q[k].seg; while (k > 0 && guide.q[k - 1].seg === c2) k--; }
      guide.i = k; guide.paused = false; guide.speak(); },
    finish: function () { var none = guide.playing && !guide.played && !guide.ok; guide.playing = false; guide.paused = false; guide.i = -1; guide.token = null; guide.fileAt = -1; guide.cur = null; guide.emit();
      if (none) toast('이 기기(브라우저)는 음성 읽기를 지원하지 않아요. 글로 읽어 주세요.'); },
    stop: function (quiet) { guide.token = null; clearTimeout(guide.wait); clearTimeout(guide.dog); try { if (synth) synth.cancel(); } catch (e) { } if (guide.audio) { try { guide.audio.pause(); } catch (e) { } } guide.fileAt = -1; guide.cur = null; guide.playing = false; guide.paused = false; guide.i = -1; if (!quiet) { guide.site = null; guide.emit(); } },
    emit: function () { if (guide.onchange) guide.onchange(guide); }
  };
  if (guide.ok) {
    /* 목소리 목록은 늦게 도착하기도 한다. 도착하면 다시 고르고 화면(오디오 가이드의 목소리 고르기)에 알린다 */
    var vchg = function () { guide.pickVoice(); if (guide.onvoices) { try { guide.onvoices(); } catch (e) { } } };
    try { guide.pickVoice(); if (synth.addEventListener) synth.addEventListener('voiceschanged', vchg); else synth.onvoiceschanged = vchg; } catch (e) { }
    window.addEventListener('online', function () { guide.offline = false; guide.pickVoice(); });
    window.addEventListener('offline', function () { guide.pickVoice(); });
  }
  window.addEventListener('pagehide', function () { try { if (synth) synth.cancel(); } catch (e) { } });

  /* ---------- 호스팅 배지 ---------- */
  /* 무료 호스팅(Netlify)은 화면 오른쪽 아래에 배지를 붙입니다. 배지는 그대로 두고, 접힌 배지의 높이만큼
     아래쪽 메뉴와 버튼을 올립니다(CSS 변수 --host-b). 배지를 눌러 펼친 큰 창은 잠깐이므로 계산에서 뺍니다. */
  var hostB = -1, hostF = null;
  function hostBadge() {
    var f = document.getElementById('nl-badge-frame'), h = 0, vh = window.innerHeight;
    if (f !== hostF) { hostF = f; if (f && window.ResizeObserver) new ResizeObserver(hostBadge).observe(f); }
    if (f) {
      var r = f.getBoundingClientRect();
      if (r.height > 120) return;
      if (r.width > 0 && r.height > 0 && r.bottom >= vh - 8) h = Math.min(120, Math.ceil(vh - r.top));
    }
    if (h !== hostB) { hostB = h; document.documentElement.style.setProperty('--host-b', h + 'px'); }
  }
  hostBadge();
  if (window.MutationObserver) new MutationObserver(hostBadge).observe(document.body, { childList: true });
  window.addEventListener('resize', hostBadge);

  /* ---------- 글자를 골라 구글 AI 모드로 묻기 (v10) ---------- */
  /* 안드로이드 크롬이 띄우는 '탭하여 검색' 막대는 웹페이지가 바꿀 수 없습니다. 그래서 앱 화면이나 시트에서 글자를 고르면
     앱이 직접 'AI 모드로 묻기' 단추를 띄웁니다. google.com/search?udm=50 은 구글 검색을 AI 모드로 바로 여는 주소인데,
     구글이 공식 문서로 밝힌 주소가 아니라서 나중에 바뀔 수 있습니다. 단추는 크롬 막대(높이 약 70px)를 피해 아래 메뉴보다 조금 높게 둡니다. */
  var askBar = null, askT = 0, askHold = 0;
  function askText() {
    var sel = window.getSelection ? window.getSelection() : null; if (!sel || sel.isCollapsed || !sel.rangeCount) return '';
    var n = sel.anchorNode, el = n && (n.nodeType === 1 ? n : n.parentElement);
    if (!el || !el.closest || !el.closest('#main, .sheet') || el.closest('input, textarea, select, [contenteditable="true"], .askai')) return '';
    return String(sel).replace(/\s+/g, ' ').trim();
  }
  function askHide() { if (askBar) askBar.hidden = true; }
  function askShow() {
    var t = askText();
    if (!t || t.length > 500) { if (Date.now() > askHold) askHide(); return; }
    if (!askBar) {
      askBar = document.createElement('div'); askBar.className = 'askai'; askBar.setAttribute('role', 'region'); askBar.setAttribute('aria-label', '고른 글자로 검색하기');
      /* 데스크톱: 단추를 눌러도 고른 글자가 풀리지 않게. 휴대폰: 누르는 사이 고른 글자가 풀려도 바로 닫지 않게. */
      askBar.addEventListener('mousedown', function (e) { e.preventDefault(); });
      askBar.addEventListener('pointerdown', function () { askHold = Date.now() + 1500; });
      askBar.addEventListener('click', function (e) {
        if (e.target.closest('button')) { askHide(); try { window.getSelection().removeAllRanges(); } catch (er) { } }
        else if (e.target.closest('a')) setTimeout(askHide, 300);
      });
      document.body.appendChild(askBar);
    }
    askBar.innerHTML = '<span class="q">“' + esc(t.length > 40 ? t.slice(0, 40) + '…' : t) + '”</span><a class="go" href="https://www.google.com/search?udm=50&amp;q=' + encodeURIComponent(t) + '" target="_blank" rel="noopener">✦ 구글 AI 모드로 묻기</a><button type="button" class="x" aria-label="닫기">' + ic('x') + '</button>';
    askBar.hidden = false;
  }
  if (!GEO.env.artifact) document.addEventListener('selectionchange', function () { clearTimeout(askT); askT = setTimeout(askShow, 260); });

  var CAT = { fossil: '화석', sed: '퇴적', volcano: '화산', land: '지형' };
  var CATCOL = { fossil: '#c2570c', sed: '#8a6a12', volcano: '#b02a63', land: '#136f84' };

  GEO.app = { $: $, $$: $$, esc: esc, ic: ic, state: state, save: save, applyPrefs: applyPrefs, toast: toast, sheet: sheet, closeSheet: closeSheet, dist: dist, bearing: bearing, fmtDist: fmtDist, site: site, stamp: stamp, stampCount: stampCount, quizPerfect: quizPerfect, CAT: CAT, CATCOL: CATCOL, KEY: KEY };
  GEO.geo = geo; GEO.guide = guide; GEO.voice = voice; GEO.say = say;
  applyPrefs();
})();
