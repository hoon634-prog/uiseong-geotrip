/* 의성 지오트립 — 화면 (1) 홈, 명소, 지도, AR 고르기, 오디오 가이드 */
(function () {
  'use strict';
  var GEO = window.GEO, A = GEO.app, $ = A.$, $$ = A.$$, esc = A.esc, ic = A.ic, S = A.state, geo = GEO.geo, guide = GEO.guide;
  var V = GEO.V = { views: {}, acts: {}, ui: {} };
  var ui = V.ui;

  ui.chip = function (cat) { return '<span class="chip ' + cat + '">' + A.CAT[cat] + '</span>'; };
  ui.dot = function (s) { return '<span class="stamp-dot' + (S.stamps[s.id] ? ' on' : '') + '" title="' + (S.stamps[s.id] ? '스탬프 완료' : '스탬프 없음') + '">' + (S.stamps[s.id] ? '✓' : '') + '</span>'; };
  ui.distTxt = function (s) { var d = geo.toSite(s); return d == null ? '' : '<span class="mono small muted">' + A.fmtDist(d) + '</span>'; };
  ui.siteCard = function (s) { return '<a class="site-card" href="#site-' + s.id + '"><canvas data-scene="' + s.scene + '" aria-hidden="true"></canvas><div class="b"><span class="no">' + ('0' + s.no).slice(-2) + ' · ' + esc(s.fm) + '</span><span class="nm">' + esc(s.name) + '</span><span class="tg">' + esc(s.tag) + '</span><span class="row" style="margin-top:4px">' + ui.chip(s.cat) + ui.dot(s) + '</span></div></a>'; };
  ui.siteRow = function (s) { return '<a class="site-row" href="#site-' + s.id + '"><canvas data-scene="' + s.scene + '" aria-hidden="true"></canvas><div class="b"><span class="row" style="gap:6px"><span class="mono small muted">' + ('0' + s.no).slice(-2) + '</span>' + ui.chip(s.cat) + '<span class="grow"></span>' + ui.distTxt(s) + ui.dot(s) + '</span><b>' + esc(s.name) + '</b><span class="small muted">' + esc(s.tag) + '</span></div></a>'; };
  ui.sec = function (title, body, link) { return '<section class="sec"><div class="sec-head"><h2 class="h2">' + title + '</h2>' + (link || '') + '</div>' + body + '</section>'; };
  /* 개념 카드: 2022 개정 과목 이름, 기초 단계, 읽음 표시 */
  ui.subjects = function (c) { var seen = {}, out = []; c.cur.forEach(function (x) { if (!seen[x.s] && GEO.subjects[x.s]) { seen[x.s] = 1; out.push(GEO.subjects[x.s].name); } }); return out; };
  ui.conceptLink = function (c) { var rd = !!S.read[c.id]; return '<a class="concept-link" href="#concept-' + c.id + '"><span>' + esc(c.t) + '<small>' + esc(c.sum) + '</small><small class="cur">' + esc(ui.subjects(c).join(' · ')) + '</small></span>' + (c.lv === 'base' ? '<span class="chip' + (rd ? ' ok' : '') + '">' + (rd ? '✓ ' : '') + '기초 ' + c.n + '</span>' : (rd ? '<span class="chip ok">✓ 읽음</span>' : '')) + '</a>'; };
  ui.words = function (list) { return '<dl class="wd">' + list.map(function (w) { return '<div><dt>' + esc(w[0]) + '</dt><dd>' + esc(w[1]) + '</dd></div>'; }).join('') + '</dl>'; };
  /* 현장 사진: s.photos[0]은 맨 위 사진(img/sites/<id>.jpg), 1번부터는 <id>-2.jpg, <id>-3.jpg … */
  ui.photoSrc = function (s, i) { return 'img/sites/' + s.id + (i ? '-' + (i + 1) : '') + '.jpg'; };
  /* 명소 12곳과 '함께 들르는 곳'(GEO.pois)을 id 하나로 찾는다. 사진 출처는 장소마다 credit이 있으면 그것을 쓴다. */
  ui.place = function (id) { return A.site(id) || (GEO.pois || []).filter(function (p) { return p.id === id; })[0]; };
  ui.credit = function (s) { return (s && s.credit) || GEO.photoCredit || ''; };
  ui.poiMap = function (p) { return p.lat != null ? 'https://map.kakao.com/link/map/' + encodeURIComponent(p.name) + ',' + p.lat + ',' + p.lon : 'https://map.kakao.com/link/search/' + encodeURIComponent(p.q || p.name); };
  ui.gallery = function (s) {
    if (GEO.env.artifact || !s.photos || s.photos.length < 2) return '';
    var cr = ui.credit(s);
    return ui.sec('현장 사진', '<div class="gal">' + s.photos.map(function (p, i) {
      return '<button class="gal-i" data-act="photo" data-id="' + s.id + '" data-i="' + i + '" aria-label="' + esc(p.c) + ', 크게 보기"><img src="' + ui.photoSrc(s, i) + '" alt="" loading="lazy" decoding="async"><span>' + esc(p.c) + '</span></button>';
    }).join('') + '</div>' + (cr ? '<p class="small muted">' + esc(cr) + ' · 사진을 누르면 크게 볼 수 있어요.</p>' : ''));
  };
  /* 사진 파일이 없으면 그 칸만 뺀다. 모두 없으면 '현장 사진' 묶음을 통째로 숨긴다. */
  ui.galErr = function (el) { $$('.gal img', el).forEach(function (g) { g.addEventListener('error', function () { var b = g.closest('.gal-i'), box = g.closest('.gal'); if (b) b.remove(); if (box && !box.children.length) box.closest('.sec').remove(); }); }); };
  ui.poiRow = function (p) {
    if (!p.x) return '<a href="' + ui.poiMap(p) + '" target="_blank" rel="noopener"><span class="ic">' + ic('pin') + '</span><span class="tx">' + esc(p.name) + '<small>' + esc(p.d) + '</small></span></a>';
    var th = !GEO.env.artifact && p.photos ? '<span class="ic th"><img src="' + ui.photoSrc(p, 0) + '" alt="" loading="lazy" decoding="async" onerror="this.remove()"></span>' : '<span class="ic">' + ic('pin') + '</span>';
    return '<a href="#poi-' + p.id + '">' + th + '<span class="tx">' + esc(p.name) + '<small>' + esc(p.d) + '</small><small class="more">사진과 안내 보기 ›</small></span></a>';
  };
  ui.baseList = function () { return GEO.concepts.filter(function (c) { return c.lv === 'base'; }).sort(function (a, b) { return a.n - b.n; }); };
  ui.strat = function () {
    var U = [['g0', '바탕 암석', '변성암', []], ['g1', '낙동층', '역암·사암', ['angye']], ['g1', '하산동층', '역암·사암·자색 이암', ['ssangho', 'haemang']], ['g1', '진주층', '사암·검은 셰일', ['nuruk']], ['g2', '일직층', '사암·셰일', []], ['g2', '후평동층', '사암·역암', []], ['g2', '점곡층', '청회색 셰일·실트암', ['jeomgok', 'beteul']], ['g2', '사곡층', '붉은 사암·이암', ['jeori', 'mancheon']], ['g3', '구산동응회암', '화산재층(열쇠층)', ['gusandong']], ['g2', '춘산층', '셰일·실트암', []], ['g2', '신양동층', '검은 셰일', ['stromat']], ['g3', '유천층군', '화산암', ['geumseong', 'binggye']]];
    return '<div class="strat" role="list" aria-label="서쪽에서 동쪽으로, 오래된 지층에서 젊은 지층 순서">' + U.map(function (u) { return '<div class="u ' + u[0] + '" role="listitem"><span>' + u[1] + '<small>' + u[2] + '</small></span><span class="dots">' + u[3].map(function (id) { var s = A.site(id); return '<a href="#site-' + id + '" aria-label="' + esc(s.name) + '">' + s.no + '</a>'; }).join('') + '</span></div>'; }).join('') + '</div><p class="small muted">← 서쪽·오래됨 &nbsp;&nbsp; 동쪽·젊음 → &nbsp; 숫자를 누르면 그 지층의 명소로 이동합니다. (안계분지는 낙동층~하산동층 위의 지형)</p>';
  };

  var TIPS = ['사진을 찍을 때는 자나 동전을 옆에 두세요. 크기를 알 수 있어야 과학 자료가 됩니다.', '노두에서는 “멀리서 한 번, 가까이서 한 번”. 전체 모양을 먼저 보고 세부를 보세요.', '붉은 지층은 공기 중에 드러났던 땅, 검은 지층은 물속. 색만 봐도 환경이 보입니다.', '관찰한 사실과 내 해석을 구분해서 적는 것이 탐구 보고서의 기본입니다.', '암석과 화석은 눈으로만! 가져가도 되는 것은 사진과 기록뿐입니다.'];

  /* ---------- 홈 ---------- */
  V.views.home = function () {
    var n = A.stampCount(), near = geo.nearest(), base = ui.baseList(), bn = base.filter(function (c) { return S.read[c.id]; }).length;
    var nearHtml = near && near.d < 8000 ? '<a class="banner" href="#site-' + near.s.id + '">' + ic('pin') + '<span><b>가까운 명소: ' + esc(near.s.name) + '</b> · ' + A.fmtDist(near.d) + (geo.inside(near.s) ? '<br>도착했어요! 해설을 듣고 스탬프를 받아 보세요.' : '') + '</span></a>'
      : GEO.env.artifact ? '<div class="banner">' + ic('info') + '<span><b>미리보기 화면입니다</b><br>여기서는 카메라와 GPS를 쓸 수 없어요. AR은 ‘연습 장면’과 ‘사진’으로, 스탬프는 퀴즈로 체험해 보세요. 현장용은 앱 폴더를 https 주소에 올려 사용합니다.</span></div>'
      : (geo.pos ? '' : '<button class="banner" data-act="loc-on" style="border:0;text-align:left;width:100%">' + ic('nav') + '<span><b>내 위치 켜기</b><br>가까운 명소 안내와 도착 스탬프에 쓰입니다. 위치는 이 기기 안에서만 사용해요.</span></button>');
    return { title: '의성 지오트립', html:
      '<section class="hero"><canvas data-scene="slab" aria-hidden="true"></canvas><div class="hero-txt"><span class="eyebrow">Uiseong Geopark · Field Trip</span><h2 class="h-display">1억 년 전 호숫가로<br>떠나는 지질 답사</h2><p>공룡 발자국, 꺼져 내린 화산, 한여름의 얼음골. 의성 국가지질공원의 지질명소 12곳을 걷고, 비춰 보고, 재고, 풀어 보세요.</p><a class="btn primary" href="#sites">' + ic('pin') + '답사 시작하기</a></div></section>' +
      nearHtml +
      '<div class="quick"><a href="#prep">' + ic('bag') + '답사 준비</a><a href="#audio">' + ic('sound') + '오디오 가이드</a><a href="#courses">' + ic('route') + '추천 코스</a><a href="#tools">' + ic('tools') + '탐구 도구</a></div>' +
      '<a class="card" href="#study" style="text-decoration:none;color:inherit"><span class="eyebrow">지구과학이 처음이라면</span><div class="row"><b class="grow">기초 ' + base.length + '단계부터 시작하세요</b><span class="mono">' + bn + ' / ' + base.length + '</span></div><div class="progress"><i style="width:' + (bn / base.length * 100) + '%"></i></div><p class="small muted">암석, 지층, 화석, 화산. 배운 적이 없어도 괜찮아요. 읽거나 들으면 답사 준비가 끝납니다.</p></a>' +
      '<a class="card" href="#pass" style="text-decoration:none;color:inherit"><div class="row"><b class="grow">나의 답사 스탬프</b><span class="mono">' + n + ' / 12</span></div><div class="progress"><i style="width:' + (n / 12 * 100) + '%"></i></div></a>' +
      ui.sec('지질명소 12', '<div class="hscroll">' + GEO.sites.map(ui.siteCard).join('') + '</div>', '<a href="#sites">전체 보기</a>') +
      ui.sec('서쪽에서 동쪽으로, 지층의 순서', ui.strat()) +
      ui.sec('먼저 읽는 이야기', '<div class="list">' + GEO.stories.map(function (s) { return '<a href="#story-' + s.id + '"><span class="ic">' + ic('story') + '</span><span class="tx">' + esc(s.t) + '</span>' + ic('back').replace('<svg', '<svg style="width:18px;height:18px;transform:rotate(180deg);color:var(--ink-3)"') + '</a>'; }).join('') + '</div>') +
      '<div class="card flat"><span class="eyebrow">답사 한마디</span><p>' + TIPS[new Date().getDate() % TIPS.length] + '</p></div>' +
      '<p class="small muted">이 앱은 학교 수업을 위한 비공식 학습 도구이며, 의성군·의성 국가지질공원의 공식 앱이 아닙니다. <a href="#about">자료 출처와 안내</a></p>' };
  };

  /* ---------- 명소 목록 ---------- */
  var filter = 'all';
  V.views.sites = function () {
    var list = GEO.sites.filter(function (s) { return filter === 'all' || s.cat === filter; });
    if (geo.pos) list = list.slice().sort(function (a, b) { return geo.toSite(a) - geo.toSite(b); });
    var seg = [['all', '전체'], ['fossil', '화석'], ['sed', '퇴적'], ['volcano', '화산'], ['land', '지형']].map(function (f) { return '<button data-act="filter" data-cat="' + f[0] + '" aria-pressed="' + (filter === f[0]) + '">' + f[1] + '</button>'; }).join('');
    /* 위치를 모를 때는 「의성지질공원 자료집」의 여섯 장 순서로 제목을 붙여 보여 준다. */
    var byChap = !geo.pos && GEO.chapters, last = -1;
    var rows = list.map(function (s) { var h = ''; if (byChap && s.chap && s.chap !== last) { last = s.chap; h = '<h3 class="chap-h">' + esc(GEO.chapters[s.chap]) + '</h3>'; } return h + ui.siteRow(s); }).join('');
    return { title: '지질명소', back: true, html: '<div class="seg" role="group" aria-label="분류">' + seg + '</div>' + (geo.pos ? '<p class="small muted">내 위치에서 가까운 순서입니다.</p>' : '<p class="small muted">번호와 순서는 「의성지질공원 자료집」(2026)을 따랐습니다. 오래된 시대에서 오늘로 옵니다.</p>') + '<div class="stack">' + rows + '</div>' + ui.sec('함께 들르는 곳', '<div class="list">' + GEO.pois.map(ui.poiRow).join('') + '</div>') };
  };
  V.acts.filter = function (t) { filter = t.dataset.cat; V.render(true); };

  /* ---------- 명소 상세 ---------- */
  V.views.site = function (id) {
    var s = A.site(id); if (!s) return V.views.sites();
    var looks = S.looks[id] || {}, done = S.stamps[id];
    var qd = s.quiz.filter(function (q, i) { return S.quiz[id + '-' + i] === true; }).length;
    var d = geo.toSite(s);
    var kakao = 'https://map.kakao.com/link/to/' + encodeURIComponent(s.alt ? s.alt.name : s.name) + ',' + (s.alt ? s.alt.lat : s.lat) + ',' + (s.alt ? s.alt.lon : s.lon);
    var chap = s.chap && GEO.chapters ? GEO.chapters[s.chap] : '';
    var html =
      '<div class="site-hero"><canvas data-scene="' + s.scene + '" data-photo="' + s.id + '" aria-hidden="true"></canvas><span class="cap">장면 그림 (실제 모습과 다를 수 있음)</span></div>' +
      '<section class="sec">' + (chap ? '<span class="chap-tag">' + esc(chap) + '</span>' : '') + '<span class="eyebrow">' + ('0' + s.no).slice(-2) + ' / 12 · ' + esc(s.en) + '</span><h2 class="h-display" style="font-size:1.7rem">' + esc(s.name) + '</h2><p class="muted">' + esc(s.tag) + '</p><div class="chips">' + ui.chip(s.cat) + s.keywords.map(function (k) { return '<span class="chip">' + esc(k) + '</span>'; }).join('') + '</div></section>' +
      '<div class="acts"><button class="btn primary" data-act="play" data-id="' + id + '" data-mode="std">' + ic('sound') + '해설 듣기</button><a class="btn hot" href="#ar-' + id + '">' + ic('lens') + 'AR 렌즈</a><a class="btn" href="' + kakao + '" target="_blank" rel="noopener">' + ic('nav') + '길찾기</a><button class="btn" data-act="checkin" data-id="' + id + '">' + ic(done ? 'check' : 'pin') + (done ? '스탬프 완료' : '도착 인증') + '</button></div>' +
      (GEO.inq && GEO.inq.motiveCard ? GEO.inq.motiveCard(s) : '') +
      '<div class="card"><div class="row"><b class="grow">30초 요약</b><button class="btn sm" data-act="play" data-id="' + id + '" data-mode="exp">' + ic('play') + '듣기</button></div><p>' + esc(s.quick) + '</p></div>' +
      (s.words && s.words.length ? '<div class="card"><div class="row"><b class="grow">먼저 알아두기</b><span class="small muted">해설에 나오는 낱말</span></div>' + ui.words(s.words) + '<p class="small muted">처음 듣는 낱말이 많다면 <a href="#study">학습 탭의 기초 ' + ui.baseList().length + '단계</a>를 먼저 보세요.</p></div>' : '') +
      '<dl class="kv"><div><dt>지층</dt><dd>' + esc(s.fm) + '<br><span class="small muted">' + esc(s.group) + '</span></dd></div><div><dt>시대</dt><dd>' + esc(s.age) + '</dd></div><div><dt>암석</dt><dd>' + esc(s.rock) + '</dd></div><div><dt>관찰 시간</dt><dd>약 ' + s.minutes + '분' + (d != null ? '<br><span class="small muted">여기서 ' + A.fmtDist(d) + '</span>' : '') + '</dd></div><div><dt>위치</dt><dd>' + esc(s.addr) + '</dd></div><div><dt>접근</dt><dd>' + esc(s.access) + '</dd></div></dl>' +
      (s.tip ? '<div class="banner tip">' + ic('info') + '<span><b>탐방 팁</b> ' + esc(s.tip) + '</span></div>' : '') +
      '<div class="banner warn">' + ic('shield') + '<span>' + esc(s.caution) + '</span></div>' +
      (GEO.steps ? GEO.steps.section(s) : '') +
      ui.sec('해설', '<div class="stack" id="narr">' + s.narr.map(function (n, i) { return '<article class="narr-seg" data-seg="' + i + '"><div class="row"><h3 class="grow">' + esc(n.t) + '</h3><button class="icon-btn plain" data-act="play" data-id="' + id + '" data-mode="std" data-seg="' + i + '" aria-label="이 부분부터 듣기">' + ic('play') + '</button></div><p>' + esc(n.x) + '</p></article>'; }).join('') + '</div>') +
      ui.sec('현장에서 찾아볼 것', '<div class="card">' + s.look.map(function (l, i) { return '<div class="look"><button class="n' + (looks[i] ? ' done' : '') + '" data-act="look" data-id="' + id + '" data-i="' + i + '" aria-pressed="' + !!looks[i] + '" aria-label="' + esc(l.k) + ' 찾음 표시" style="border:0">' + (looks[i] ? '✓' : i + 1) + '</button><div><b>' + esc(l.k) + '</b><p class="small">' + esc(l.d) + '</p><p class="small" style="color:var(--hot)">미션: ' + esc(l.m) + '</p></div></div>'; }).join('') + '</div><a class="btn hot block" href="#ar-' + id + '">' + ic('lens') + 'AR 렌즈로 비춰 보기</a>') +
      ui.gallery(s) +
      '<section class="story"><span class="eyebrow">이야기</span><h2 class="h2">' + esc(s.story.t) + '</h2><p>' + esc(s.story.x) + '</p></section>' +
      ui.sec('교과와 연결하기', '<p class="small muted">2022 개정 교육과정의 과목 이름입니다. 카드를 누르면 쉬운 설명부터 볼 수 있어요.</p><div class="stack">' + s.links.map(function (cid) { var c = GEO.concepts.filter(function (x) { return x.id === cid; })[0]; return c ? ui.conceptLink(c) : ''; }).join('') + '</div>') +
      (GEO.inq ? GEO.inq.section(s) : ui.sec('탐구 활동', '<div class="card"><ol style="margin:0;padding-left:1.2em;display:flex;flex-direction:column;gap:8px">' + s.inquiry.map(function (q) { return '<li>' + esc(q) + '</li>'; }).join('') + '</ol><button class="btn" data-act="note-new" data-id="' + id + '">' + ic('note') + '조사 노트에 기록하기</button></div>')) +
      ui.sec('확인 퀴즈', '<a class="card" href="#quiz-' + id + '" style="text-decoration:none;color:inherit"><div class="row"><span class="grow"><b>' + s.quiz.length + '문제</b> · 맞힌 문제 ' + qd + '개</span><span class="btn sm primary">풀기</span></div><p class="small muted">모두 맞히면 위치 확인 없이도 스탬프를 받을 수 있어요.</p></a>') +
      ui.sec('가까이에', '<div class="card">' + s.near.map(function (n) { return '<div class="row"><b class="grow">' + (n.poi ? '<a href="#poi-' + n.poi + '">' + esc(n.name) + ' ›</a>' : esc(n.name)) + '</b><span class="small muted">' + esc(n.d) + '</span></div>'; }).join('') + '</div>');
    return { title: s.name, back: true, html: html, init: function (el) {
      if (!GEO.env.artifact) {
        var cv = $('canvas[data-photo]', el), p0 = s.photos && s.photos[0], im = new Image();
        im.onload = function () {
          if (!cv.isConnected) return; im.alt = p0 ? p0.c : s.name + ' 사진'; cv.replaceWith(im);
          var cap = $('.site-hero .cap', el);
          if (cap && p0) { cap.textContent = p0.c; cap.classList.add('photo'); } else if (cap) cap.remove();
          if (p0) { im.dataset.act = 'photo'; im.dataset.id = s.id; im.dataset.i = '0'; im.style.cursor = 'zoom-in'; }
        };
        im.src = ui.photoSrc(s, 0);
        ui.galErr(el);
      }
      if (GEO.steps) GEO.steps.init(el);
      V.markNarr();
    } };
  };
  V.markNarr = function () { var box = $('#narr'); if (!box) return; var cur = guide.playing && guide.site && location.hash === '#site-' + guide.site.id && guide.q[guide.i] ? guide.q[guide.i].seg : -2; $$('.narr-seg', box).forEach(function (a) { a.classList.toggle('on', +a.dataset.seg === cur); }); };
  V.acts.photo = function (t) {
    var s = ui.place(t.dataset.id), i = +t.dataset.i, n = s && s.photos ? s.photos.length : 0, p = n ? s.photos[i] : null, cr = ui.credit(s); if (!p) return;
    var step = function (j, label) { return '<button class="btn sm" data-act="photo" data-id="' + s.id + '" data-i="' + ((j + n) % n) + '">' + label + '</button>'; };
    A.sheet('<figure class="gal-big"><img src="' + ui.photoSrc(s, i) + '" alt="' + esc(p.c) + '"><figcaption>' + esc(p.c) + (cr ? '<br><span class="small muted">' + esc(cr) + '</span>' : '') + '</figcaption></figure>' +
      (n > 1 ? '<div class="row">' + step(i - 1, '이전 사진') + '<span class="grow small muted" style="text-align:center">' + (i + 1) + ' / ' + n + '</span>' + step(i + 1, '다음 사진') + '</div>' : '') +
      '<button class="btn block" data-act="close-sheet">닫기</button>');
  };

  /* ---------- 함께 들르는 곳 안내 (#poi-<id>) : 설명 문단(x)이 있는 곳만 ---------- */
  V.views.poi = function (id) {
    var p = ui.place(id); if (!p || !p.x) return V.views.sites();
    var ph = !GEO.env.artifact && p.photos && p.photos.length;
    var links = (p.links || []).map(function (sid) { var s = A.site(sid); return s ? '<a href="#site-' + sid + '"><span class="ic">' + ic('pin') + '</span><span class="tx">' + s.no + '. ' + esc(s.name) + '<small>' + esc(s.tag) + '</small></span></a>' : ''; }).join('');
    var html =
      (ph ? '<div class="site-hero"><img src="' + ui.photoSrc(p, 0) + '" alt="' + esc(p.photos[0].c) + '" data-act="photo" data-id="' + p.id + '" data-i="0" style="cursor:zoom-in"><span class="cap photo">' + esc(p.photos[0].c) + '</span></div>' : '') +
      '<section class="sec"><span class="chap-tag">함께 들르는 곳 · 지질명소 12곳 밖</span>' + (p.en ? '<span class="eyebrow">' + esc(p.en) + '</span>' : '') + '<h2 class="h-display" style="font-size:1.7rem">' + esc(p.name) + '</h2><p class="muted">' + esc(p.tag || p.d) + '</p></section>' +
      '<div class="acts"><a class="btn primary" href="' + ui.poiMap(p) + '" target="_blank" rel="noopener">' + ic('nav') + '지도에서 보기</a><button class="btn" data-act="poi-note" data-id="' + p.id + '">' + ic('note') + '조사 노트 쓰기</button></div>' +
      '<dl class="kv"><div><dt>지층</dt><dd>' + esc(p.fm || '') + '</dd></div><div><dt>시대</dt><dd>' + esc(p.age || '') + '</dd></div><div><dt>위치</dt><dd>' + esc(p.addr || p.q || '') + '</dd></div><div><dt>접근</dt><dd>' + esc(p.access || '') + '</dd></div></dl>' +
      (p.caution ? '<div class="banner warn">' + ic('shield') + '<span>' + esc(p.caution) + '</span></div>' : '') +
      ui.sec('알아보기', '<div class="card">' + p.x.map(function (t) { return '<p>' + esc(t) + '</p>'; }).join('') + '</div>') +
      ui.gallery(p) +
      (p.inquiry ? ui.sec('생각해 보기', '<div class="card"><ol style="margin:0;padding-left:1.2em;display:flex;flex-direction:column;gap:8px">' + p.inquiry.map(function (q) { return '<li>' + esc(q) + '</li>'; }).join('') + '</ol></div>') : '') +
      (links ? ui.sec('함께 보면 좋은 지질명소', '<div class="list">' + links + '</div>') : '') +
      (p.src ? '<p class="small muted">자료: ' + esc(p.src) + '</p>' : '');
    return { title: p.name, back: true, html: html, init: function (el) {
      var im = $('.site-hero img', el); if (im) im.addEventListener('error', function () { var h = im.closest('.site-hero'); if (h) h.remove(); });
      ui.galErr(el);
    } };
  };
  V.acts['poi-note'] = function (t) { var p = ui.place(t.dataset.id); if (!p || !GEO.tools) return; GEO.tools.editNote({ text: '[' + p.name + ']\n' + (p.inquiry || []).map(function (q, i) { return '[생각 ' + (i + 1) + '] ' + q + '\n→ '; }).join('\n\n') }); };
  V.acts.look = function (t) { var id = t.dataset.id, i = t.dataset.i; S.looks[id] = S.looks[id] || {}; S.looks[id][i] = !S.looks[id][i]; A.save(); t.classList.toggle('done', S.looks[id][i]); t.textContent = S.looks[id][i] ? '✓' : (+i + 1); t.setAttribute('aria-pressed', S.looks[id][i]); };
  V.acts.play = function (t) { var s = A.site(t.dataset.id); guide.play(s, t.dataset.mode, t.dataset.seg != null ? +t.dataset.seg : null); };
  V.acts.checkin = function (t) {
    var s = A.site(t.dataset.id); if (S.stamps[s.id]) { location.hash = '#pass'; return; }
    var tryNow = function () { if (geo.inside(s)) { A.stamp(s.id, 'gps'); A.toast('도착 인증 완료! ' + s.name + ' 스탬프를 받았어요.'); V.render(true); return true; } return false; };
    if (geo.pos && tryNow()) return;
    var fail = function (msg) { A.sheet('<h2 class="h2">아직 인증할 수 없어요</h2><p>' + msg + '</p><p class="muted small">위치를 확인하기 어려우면 이 명소의 퀴즈 ' + s.quiz.length + '문제를 모두 맞혀도 스탬프를 받을 수 있습니다.</p><a class="btn primary block" href="#quiz-' + s.id + '" data-act="close-sheet">퀴즈로 인증하기</a><button class="btn block" data-act="close-sheet">닫기</button>'); };
    if (geo.pos) { fail(esc(s.name) + '까지 약 ' + A.fmtDist(geo.toSite(s)) + ' 남았습니다. 명소에 도착한 뒤 다시 눌러 주세요.'); return; }
    if (GEO.env.artifact) { fail('이 미리보기 화면에서는 위치를 확인할 수 없습니다.'); return; }
    A.toast('위치를 확인하는 중…'); var done = false;
    geo.start(function (g) { if (done) return false; if (g.pos) { done = true; if (!tryNow()) fail(esc(s.name) + '까지 약 ' + A.fmtDist(geo.toSite(s)) + ' 남았습니다.'); return false; } if (g.err) { done = true; fail(g.err === 'denied' ? '위치 권한이 꺼져 있습니다. 브라우저 설정에서 이 사이트의 위치 권한을 허용해 주세요.' : '이 기기에서 위치를 확인할 수 없습니다.'); return false; } return true; });
  };
  V.acts['close-sheet'] = function () { A.closeSheet(); };
  V.acts['loc-on'] = function () { A.toast('위치를 확인하는 중…'); S.prefs.loc = true; A.save(); geo.start(function (g) { if (g.pos) { V.render(true); return false; } if (g.err) { A.toast(g.err === 'denied' ? '위치 권한이 거부되었어요. 브라우저 설정에서 허용할 수 있습니다.' : '위치를 확인할 수 없어요.'); return false; } return true; }); };

  /* ---------- 지도 ---------- */
  var mapMode = 'geo', mapCourse = '', leaf = null;
  var MB = { w: 400, minLon: 128.262, maxLon: 128.916, minLat: 36.175, maxLat: 36.545 };
  MB.h = Math.round(MB.w * (MB.maxLat - MB.minLat) / ((MB.maxLon - MB.minLon) * Math.cos(36.36 * Math.PI / 180)));
  function px(lon, lat) { return [((lon - MB.minLon) / (MB.maxLon - MB.minLon) * MB.w), ((MB.maxLat - lat) / (MB.maxLat - MB.minLat) * MB.h)]; }
  function mapSvg() {
    var o = '<svg viewBox="0 0 ' + MB.w + ' ' + MB.h + '" role="img" aria-label="의성군 지질명소 개요도">';
    for (var lon = 128.3; lon < 128.92; lon += 0.1) { var a = px(lon, 0)[0]; o += '<line class="map-grid" x1="' + a + '" y1="0" x2="' + a + '" y2="' + MB.h + '"/><text class="map-sub" x="' + (a + 3) + '" y="' + (MB.h - 5) + '">' + lon.toFixed(1) + '°E</text>'; }
    for (var lat = 36.2; lat < 36.55; lat += 0.1) { var b = px(0, lat)[1]; o += '<line class="map-grid" x1="0" y1="' + b + '" x2="' + MB.w + '" y2="' + b + '"/><text class="map-sub" x="4" y="' + (b - 3) + '">' + lat.toFixed(1) + '°N</text>'; }
    o += '<polygon class="map-county" points="' + GEO.outline.map(function (p) { return px(p[0], p[1]).map(function (v) { return v.toFixed(1); }).join(','); }).join(' ') + '"/>';
    [['안계면', 128.462, 36.412], ['의성읍', 128.7, 36.352], ['금성면', 128.672, 36.243], ['점곡면', 128.79, 36.405], ['춘산면', 128.83, 36.245], ['안평면', 128.585, 36.356], ['다인면', 128.37, 36.455], ['사곡면', 128.79, 36.31], ['봉양면', 128.62, 36.305]].forEach(function (t) { var p = px(t[1], t[2]); o += '<text class="map-sub" x="' + p[0] + '" y="' + p[1] + '" text-anchor="middle" style="font-size:9px;fill:var(--ink-2)">' + t[0] + '</text>'; });
    if (mapCourse) { var c = GEO.courses.filter(function (x) { return x.id === mapCourse; })[0]; if (c) o += '<polyline class="map-route" points="' + c.stops.map(function (id) { var s = A.site(id); return px(s.lon, s.lat).join(','); }).join(' ') + '"/>'; }
    GEO.pois.slice(0, 5).filter(function (p) { return p.lat != null; }).forEach(function (p) { var q = px(p.lon, p.lat); o += '<rect x="' + (q[0] - 3.5) + '" y="' + (q[1] - 3.5) + '" width="7" height="7" fill="var(--ink-3)" stroke="var(--card)" stroke-width="1.5"><title>' + esc(p.name) + '</title></rect>'; });
    var off = { jeori: [-17, 7], mancheon: [-15, -13], geumseong: [-2, 16], stromat: [10, -12], binggye: [8, 12] };
    GEO.sites.forEach(function (s) { var p = px(s.lon, s.lat), d = off[s.id] || [0, 0]; if (d[0] || d[1]) o += '<line x1="' + p[0] + '" y1="' + p[1] + '" x2="' + (p[0] + d[0]) + '" y2="' + (p[1] + d[1]) + '" stroke="' + A.CATCOL[s.cat] + '" stroke-width="1.5"/>'; o += '<g class="map-pin" data-act="map-pin" data-id="' + s.id + '" tabindex="0" role="button" aria-label="' + esc(s.name) + '"><circle class="o" cx="' + (p[0] + d[0]) + '" cy="' + (p[1] + d[1]) + '" r="10.5" fill="' + A.CATCOL[s.cat] + '"' + (S.stamps[s.id] ? ' stroke-dasharray="0"' : '') + '/><text x="' + (p[0] + d[0]) + '" y="' + (p[1] + d[1] + 0.5) + '">' + s.no + '</text></g>'; });
    if (geo.pos) { var m = px(geo.pos.lon, geo.pos.lat); if (m[0] > -20 && m[0] < MB.w + 20 && m[1] > -20 && m[1] < MB.h + 20) o += '<circle cx="' + m[0] + '" cy="' + m[1] + '" r="13" fill="#2563eb" opacity=".2"/><circle class="map-me" cx="' + m[0] + '" cy="' + m[1] + '" r="6"/>'; }
    var kmPx = MB.w / ((MB.maxLon - MB.minLon) * 111.32 * Math.cos(36.36 * Math.PI / 180));
    o += '<g transform="translate(' + (MB.w - 20 - kmPx * 10) + ',' + 18 + ')"><rect width="' + (kmPx * 10) + '" height="4" fill="var(--ink)"/><rect width="' + (kmPx * 5) + '" height="4" fill="var(--card)" stroke="var(--ink)" stroke-width="1"/><text class="map-sub" x="0" y="15">0</text><text class="map-sub" x="' + (kmPx * 10) + '" y="15" text-anchor="end">10km</text></g>';
    o += '<g transform="translate(22,26)"><path d="M0 -14L5 6L0 2L-5 6Z" fill="var(--ink)"/><text class="map-sub" x="0" y="17" text-anchor="middle">N</text></g></svg>';
    return o;
  }
  V.views.map = function () {
    var courseSel = '<label class="field">코스 따라가기<select id="map-course" data-change="map-course"><option value="">표시 안 함</option>' + GEO.courses.map(function (c) { return '<option value="' + c.id + '"' + (mapCourse === c.id ? ' selected' : '') + '>' + esc(c.name) + '</option>'; }).join('') + '</select></label>';
    var seg = GEO.env.artifact ? '' : '<div class="seg" role="group" aria-label="지도 종류"><button data-act="map-mode" data-mode="geo" aria-pressed="' + (mapMode === 'geo') + '">개요도 (오프라인)</button><button data-act="map-mode" data-mode="real" aria-pressed="' + (mapMode === 'real') + '">실제 지도</button></div>';
    var legend = '<div class="legend">' + Object.keys(A.CAT).map(function (k) { return '<span><i style="background:' + A.CATCOL[k] + '"></i>' + A.CAT[k] + '</span>'; }).join('') + '<span><i style="background:var(--ink-3);border-radius:0"></i>함께 들르는 곳</span>' + (geo.pos ? '<span><i style="background:#2563eb"></i>내 위치</span>' : '') + '</div>';
    return { title: '지도', html: seg + '<div class="mapbox">' + (mapMode === 'real' ? '<div id="leaf"></div>' : mapSvg() + legend) + '</div>' +
      (geo.pos || GEO.env.artifact ? '' : '<button class="btn block" data-act="loc-on">' + ic('nav') + '내 위치 표시하기</button>') + courseSel +
      ui.sec('명소 번호', '<div class="stack">' + GEO.sites.map(ui.siteRow).join('') + '</div>') +
      '<p class="small muted">개요도의 위치는 카카오맵에 등록된 지질명소 좌표이며, 군 경계는 © OpenStreetMap contributors 자료를 단순화했습니다.</p>',
      init: function () { leaf = null; if (mapMode === 'real') startLeaf(); } };
  };
  V.setMapCourse = function (id) { mapCourse = id; };
  V.acts['map-mode'] = function (t) { mapMode = t.dataset.mode; V.render(true); };
  V.acts['map-course'] = function (t) { mapCourse = t.value; V.render(true); };
  V.acts['map-pin'] = function (t) { var s = A.site(t.dataset.id), d = geo.toSite(s); A.sheet('<span class="eyebrow">' + ('0' + s.no).slice(-2) + ' · ' + esc(s.fm) + '</span><h2 class="h2">' + esc(s.name) + '</h2><p>' + esc(s.quick) + '</p>' + (d != null ? '<p class="mono small muted">여기서 ' + A.fmtDist(d) + '</p>' : '') + '<a class="btn primary block" href="#site-' + s.id + '" data-act="close-sheet">자세히 보기</a><a class="btn block" target="_blank" rel="noopener" href="https://map.kakao.com/link/to/' + encodeURIComponent(s.name) + ',' + s.lat + ',' + s.lon + '">' + ic('nav') + '카카오맵 길찾기</a>'); };
  function startLeaf() {
    var boot = function () { var el = $('#leaf'); if (!el || !window.L) return; var L = window.L; leaf = L.map(el, { attributionControl: true }).setView([36.33, 128.63], 10);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, attribution: '© OpenStreetMap contributors' }).on('tileerror', function () { if (!startLeaf.warned) { startLeaf.warned = true; A.toast('지도 타일을 불러오지 못했어요. 인터넷 연결을 확인하세요.'); } }).addTo(leaf);
      L.polygon(GEO.outline.map(function (p) { return [p[1], p[0]]; }), { color: '#1f6b45', weight: 2, fill: false }).addTo(leaf);
      GEO.sites.forEach(function (s) { L.circleMarker([s.lat, s.lon], { radius: 9, color: '#fff', weight: 2, fillColor: A.CATCOL[s.cat], fillOpacity: 1 }).addTo(leaf).bindTooltip(s.no + '. ' + s.name).on('click', function () { V.acts['map-pin']({ dataset: { id: s.id } }); }); });
      if (mapCourse) { var c = GEO.courses.filter(function (x) { return x.id === mapCourse; })[0]; if (c) L.polyline(c.stops.map(function (id) { var s = A.site(id); return [s.lat, s.lon]; }), { color: '#c2410c', dashArray: '6 6' }).addTo(leaf); }
      if (geo.pos) L.circleMarker([geo.pos.lat, geo.pos.lon], { radius: 7, color: '#fff', weight: 2, fillColor: '#2563eb', fillOpacity: 1 }).addTo(leaf); };
    if (window.L) return boot();
    var css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css'; document.head.appendChild(css);
    var js = document.createElement('script'); js.src = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js'; js.onload = boot; js.onerror = function () { A.toast('실제 지도는 인터넷 연결이 필요해요. 개요도로 돌아갑니다.'); mapMode = 'geo'; V.render(true); }; document.head.appendChild(js);
  }

  /* ---------- AR 고르기 ---------- */
  V.views.ar = function () {
    var near = geo.nearest(), here = near && geo.inside(near.s) ? near.s : null;
    return { title: 'AR 렌즈', html:
      '<div class="card"><span class="eyebrow">Geo Lens</span><h2 class="h2">노두를 비추면 설명이 겹쳐 보여요</h2><p>카메라로 지층을 비추고 관찰 포인트를 눌러 보세요. 발자국 틀로 공룡 종류를 가리고, 경사 가이드로 지층의 기울기를 재고, ‘시간 여행’으로 1억 년 전 풍경을 겹쳐 볼 수 있습니다.</p><p class="small muted">교실에서는 카메라 대신 ‘연습 장면’으로 미리 해 볼 수 있어요.</p></div>' +
      (here ? '<a class="btn hot block" href="#ar-' + here.id + '">' + ic('lens') + '지금 여기: ' + esc(here.name) + ' 비추기</a>' : '') +
      ui.sec('어느 노두 앞에 있나요?', '<div class="stack">' + (geo.pos ? GEO.sites.slice().sort(function (a, b) { return geo.toSite(a) - geo.toSite(b); }) : GEO.sites).map(function (s) { return '<a class="site-row" href="#ar-' + s.id + '"><canvas data-scene="' + s.scene + '" aria-hidden="true"></canvas><div class="b"><span class="row" style="gap:6px">' + ui.chip(s.cat) + '<span class="grow"></span>' + ui.distTxt(s) + '</span><b>' + esc(s.name) + '</b><span class="small muted">관찰 포인트 ' + s.look.length + '개 · ' + esc(s.fxCap[3]) + '</span></div></a>'; }).join('') + '</div>') };
  };

  /* ---------- 오디오 가이드 ---------- */
  /* 해설 음성 파일 미리 받기(답사 전에 와이파이에서) */
  var VSC = { busy: false, a: 0, b: 0, res: null };
  function voiceCard() {
    if (GEO.env.artifact) return '';
    var r = VSC.res, mb = r ? Math.max(0.1, Math.round(r.bytes / 104857.6) / 10) : 0;
    return '<div class="card"><div class="row" style="gap:8px"><span class="ic-round">' + ic('sound') + '</span><b class="grow">해설 음성 파일</b></div>' +
      (VSC.busy ? '<p class="small" id="vsc-msg">받는 중… ' + VSC.a + ' / ' + VSC.b + '</p>'
        : r ? (r.found ? '<p class="small">해설 음성 파일 <b>' + r.found + '개</b>(약 ' + mb + 'MB)를 이 기기에 받아 두었어요. 현장에서 인터넷이 없어도 같은 목소리로 들을 수 있어요. 파일이 없는 부분은 기기 음성이 읽습니다.</p>' : '<p class="small">아직 올라온 해설 음성 파일이 없어요. 지금은 기기 음성으로 읽어 줍니다.</p>')
        : '<p class="small muted">해설 음성 파일이 올라와 있으면 그 목소리로 들려줍니다. 답사 전에 와이파이에서 ‘미리 받기’를 누르면 현장에서 인터넷 없이도 들을 수 있어요.</p>') +
      (GEO.voice.any && GEO.voiceNote ? '<p class="small muted">' + esc(GEO.voiceNote) + '</p>' : '') +
      '<button class="btn block" data-act="voice-scan"' + (VSC.busy ? ' disabled' : '') + '>' + ic('check') + (VSC.busy ? '받는 중…' : r ? '다시 받기' : '해설 음성 미리 받기') + '</button></div>';
  }
  V.acts['voice-scan'] = function () {
    if (VSC.busy) return; VSC.busy = true; VSC.a = 0; VSC.b = guide.units().length; V.render(true);
    GEO.voice.scan(function (a, b) { VSC.a = a; VSC.b = b; var el = $('#vsc-msg'); if (el) el.textContent = '받는 중… ' + a + ' / ' + b; }).then(function (r) {
      VSC.busy = false; VSC.res = r; if (location.hash === '#audio') V.render(true);
      A.toast(r.found ? '해설 음성 파일 ' + r.found + '개를 받아 두었어요.' : '아직 올라온 해설 음성 파일이 없어요.');
    });
  };
  /* 목소리 고르기: 이 기기의 한국어 목소리를 자연스러운 순서로 보여 주고 들어 볼 수 있게 한다 */
  var VG = ['기계음에 가까움', '', '자연스러운 편', '사람 같은 목소리'];
  var HOW = '<div class="prose small">' +
    '<p><b>아이폰·아이패드</b>: 설정 → 손쉬운 사용 → 말하기 콘텐츠 → 음성 → 한국어로 들어가, ‘유나’처럼 이름 옆에 <b>고품질·향상된 음질·프리미엄</b>이 붙은 목소리를 내려받으세요(와이파이에서, 100MB가 넘을 수 있어요). 그다음 이 앱을 다시 열고 위의 ‘목소리’에서 고릅니다.</p>' +
    '<p><b>안드로이드(갤럭시 등)</b>: 설정 앱 맨 위 검색에서 <b>글자 읽어주기</b>(또는 ‘텍스트 음성 변환’)를 찾아 엽니다 → 기본 엔진을 <b>Google</b> 또는 <b>삼성 TTS</b>로 고르고 → 옆의 톱니바퀴 → <b>음성 데이터 설치</b> → 한국어(대한민국)에서 마음에 드는 목소리를 내려받아 고릅니다. 안드로이드에서는 여기서 고른 목소리로 읽어요. 절전 모드에서는 ‘음성 데이터 설치’가 안 보일 수 있어요.</p>' +
    '<p><b>컴퓨터</b>: 마이크로소프트 <b>엣지(Edge)</b>로 열면 SunHi, InJoon 같은 <b>Natural</b> 목소리를 고를 수 있어요. 가장 사람 같지만 인터넷이 필요합니다. 크롬에서는 ‘Google 한국의’가 가장 낫습니다.</p>' +
    '<p class="muted">인터넷으로 읽는 목소리는 현장에서 데이터가 끊기면 이 기기 안의 목소리로 저절로 바뀌어 이어 읽습니다. 해설 음성 파일이 올라와 있으면 그 파일이 먼저 나와요.</p></div>';
  function vname(v) { return ((v.name || '').replace(/^Microsoft\s+/i, '').replace(/\s+Online\b/i, '').replace(/\s*[-–]\s*(Korean|한국어).*$/i, '').replace(/\s*\((Korean|한국어).*$/i, '').trim()) || v.name || '이름 없는 목소리'; }
  function vlabel(v) { var t = [], g = guide.grade(v); if (VG[g]) t.push(VG[g]); if (v.localService === false) t.push('인터넷 필요'); return vname(v) + (t.length ? ' · ' + t.join(' · ') : ''); }
  function voicePick() {
    if (!guide.ok) return '';
    var vs = guide.voices(), want = S.prefs.voice, has = !!want && vs.some(function (v) { return v.voiceURI === want; }), cur = guide.voice || guide.pickVoice(), top = vs.length ? guide.grade(vs[0]) : -1;
    return '<label class="field">목소리<select data-change="pref-voice">' +
      '<option value=""' + (has ? '' : ' selected') + '>자동 (가장 자연스러운 목소리)</option>' +
      vs.map(function (v) { return '<option value="' + esc(v.voiceURI) + '"' + (has && v.voiceURI === want ? ' selected' : '') + '>' + esc(vlabel(v)) + '</option>'; }).join('') + '</select></label>' +
      '<div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn sm" data-act="voice-try">' + ic('play') + '들어 보기</button><span class="small muted grow">' +
        (cur ? '지금: ' + esc(vname(cur)) + (guide.grade(cur) === 3 ? ' (사람 같은 목소리)' : '') : '한국어 목소리를 찾지 못했어요(목록을 불러오는 중일 수 있어요).') + '</span></div>' +
      (top === 3 ? '' : '<p class="small vhint">' + ic('info') + '<span>' + (vs.length ? '목소리가 기계처럼 들리면 아래 방법으로 더 자연스러운 목소리를 내려받아 보세요.' : '이 기기에 한국어 목소리가 없으면 아래 방법으로 설치해 주세요.') + '</span></p>') +
      '<details class="vhow"><summary>더 사람 같은 목소리로 바꾸는 방법</summary>' + HOW + '</details>';
  }
  var TRY = '안녕하세요. 의성 국가지질공원 답사를 함께할 해설 목소리예요. 1억 년 전 호숫가로 함께 떠나 볼까요?';
  V.acts['voice-try'] = function () { guide.pickVoice(); guide.once(TRY); };
  V.acts['pref-voice'] = function (t) {
    S.prefs.voice = t.value; A.save(); guide.pickVoice();
    /* 해설을 듣는 중이면 지금 부분부터 새 목소리로, 아니면 짧게 들려준다 */
    if (guide.playing) { if (!guide.paused && guide.fileAt < 0) guide.speak(); } else guide.once(TRY);
    V.render(true);
  };
  /* 목소리 목록이 늦게 오면(특히 아이폰·크롬) 오디오 가이드 화면을 다시 그린다 */
  guide.onvoices = function () { if (location.hash === '#audio' && !(document.activeElement && document.activeElement.tagName === 'SELECT')) V.render(true); };
  V.views.audio = function () {
    var m = S.prefs.mode || 'std';
    return { title: '오디오 가이드', back: true, html:
      (guide.ok ? '' : '<div class="banner warn">' + ic('info') + '<span>이 브라우저는 기기 음성 읽기를 지원하지 않아요. 해설 음성 파일이 있는 부분만 소리로 나오고, 나머지는 각 명소의 해설을 글로 읽어 주세요.</span></div>') +
      '<div class="card"><h2 class="h2">해설 길이 고르기</h2><div class="seg" role="group"><button data-act="pref" data-k="mode" data-v="std" aria-pressed="' + (m === 'std') + '">표준 해설 (명소당 2~3분)</button><button data-act="pref" data-k="mode" data-v="exp" aria-pressed="' + (m === 'exp') + '">핵심만 (약 30초)</button></div><label class="field">읽는 속도<select data-change="pref-rate"><option value="0.85"' + (S.prefs.rate == 0.85 ? ' selected' : '') + '>천천히</option><option value="1"' + (S.prefs.rate == 1 ? ' selected' : '') + '>보통</option><option value="1.2"' + (S.prefs.rate == 1.2 ? ' selected' : '') + '>빠르게</option></select></label>' + voicePick() + '<b>낱말 풀이</b><div class="seg" role="group"><button data-act="pref" data-k="words" data-v="true" aria-pressed="' + (S.prefs.words !== false) + '">해설 전에 먼저 듣기</button><button data-act="pref" data-k="words" data-v="false" aria-pressed="' + (S.prefs.words === false) + '">건너뛰기</button></div><p class="small muted">해설 음성 파일이 있으면 그 목소리로, 없으면 이 기기에서 가장 자연스러운 한국어 목소리로 읽어 줍니다. 이어폰을 준비하면 현장에서 듣기 좋아요. 한 번 열어 둔 뒤에는 인터넷 없이도 작동합니다.</p></div>' +
      voiceCard() +
      ui.sec('답사 전에 듣는 기초 ' + ui.baseList().length + '단계', '<p class="small muted">지구과학을 배운 적이 없어도 괜찮아요. 버스에서 순서대로 들으면 현장 해설이 훨씬 잘 들립니다.</p><button class="btn primary block" data-act="play-base">' + ic('play') + '1단계부터 이어 듣기 (약 ' + Math.max(1, Math.round(ui.baseList().reduce(function (a, c) { return a + c.easy.join('').length; }, 0) / 330)) + '분)</button><div class="list">' + ui.baseList().map(function (c) { return '<button class="li" data-act="play-concept" data-id="' + c.id + '"><span class="ic">' + ic('play') + '</span><span class="tx">' + c.n + '. ' + esc(c.t) + '<small>' + esc(c.sum) + '</small></span></button>'; }).join('') + '</div>') +
      ui.sec('명소별 해설', '<div class="list">' + GEO.sites.map(function (s) { return '<button class="li" data-act="play" data-id="' + s.id + '" data-mode="' + m + '"><span class="ic">' + ic('play') + '</span><span class="tx">' + s.no + '. ' + esc(s.name) + '<small>' + esc(s.tag) + '</small></span><span class="mono small muted">' + (m === 'std' ? '약 ' + Math.max(2, Math.round(s.narr.reduce(function (a, n) { return a + n.x.length; }, 0) / 330)) + '분' : '30초') + '</span></button>'; }).join('') + '</div>') };
  };
  function rateNow() { if (guide.audio && guide.fileAt >= 0) { try { guide.audio.playbackRate = S.prefs.rate || 1; } catch (e) { } } }
  V.acts.pref = function (t) { var k = t.dataset.k, v = t.dataset.v; S.prefs[k] = v === 'true' ? true : v === 'false' ? false : (isNaN(+v) || v === '' ? v : (k === 'rate' ? +v : v)); A.save(); A.applyPrefs(); if (k === 'loc' && S.prefs.loc) geo.start(); if (k === 'rate') rateNow(); V.render(true); };
  V.acts['pref-rate'] = function (t) { S.prefs.rate = +t.value; A.save(); rateNow(); };

  /* ---------- 재생 막대 ---------- */
  var bar;
  V.player = function () {
    if (!bar) { bar = document.createElement('div'); bar.className = 'player'; bar.hidden = true; document.body.appendChild(bar); }
    if (!guide.playing || !guide.site) { bar.hidden = true; document.body.style.setProperty('--player', '0px'); V.markNarr(); return; }
    var q = guide.q[guide.i] || { t: '' }, pct = guide.q.length ? (guide.i + 1) / guide.q.length * 100 : 0;
    bar.hidden = false;
    bar.innerHTML = '<div class="player-in"><button data-act="player-toggle" aria-label="' + (guide.paused ? '이어 듣기' : '잠시 멈춤') + '">' + ic(guide.paused ? 'play' : 'pause') + '</button><a href="' + (guide.site.href || '#site-' + guide.site.id) + '" style="color:inherit;text-decoration:none;min-width:0"><div class="t">' + esc(guide.site.name) + '</div><div class="s">' + esc(q.t) + (guide.fileAt >= 0 && guide.fileAt === guide.i ? ' · AI 음성' : guide.mode === 'std' ? ' · 표준 해설' : '') + '</div></a><button data-act="player-next" aria-label="다음 부분">' + ic('next') + '</button><button data-act="player-close" aria-label="해설 끄기">' + ic('x') + '</button><div class="bar"><i style="width:' + pct + '%"></i></div></div>';
    V.markNarr();
  };
  guide.onchange = function () { V.player(); };
  /* 목소리 파일은 한 부분이 길어서, 재생 위치에 맞춰 막대를 조금씩 채운다 */
  guide.onprogress = function (at, end, f) { var i = bar && $('.bar i', bar); if (i && guide.q.length) i.style.width = Math.min(100, (at + (end - at) * f) / guide.q.length * 100) + '%'; };
  V.acts['player-toggle'] = function () { guide.toggle(); };
  V.acts['player-next'] = function () { guide.jump(1); };
  V.acts['player-close'] = function () { guide.stop(); };
})();
