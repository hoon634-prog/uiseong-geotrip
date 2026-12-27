/* 의성 지오트립 — 현장 탐구 동기, 탐구 답 쓰기, 꼬리 질문 만들기, 나의 탐구 보고서
   명소에 도착하면 '가장 이상하다고 느낀 장면'을 고르고(또는 직접 쓰고) 내 짐작과 꼭 알고 싶은 것을 적습니다.
   이어서 '탐구 활동'에서 답을 적고, 더 궁금해진 것을 꼬리 질문 하나로 남깁니다.
   보고서는 탐구 동기 → 내 짐작 → 꼭 알고 싶은 것 → 알게 된 것 → 꼬리 질문이 한 줄로 이어지게 모아 줍니다.
   기록은 이 기기에만 저장됩니다. */
(function () {
  'use strict';
  var GEO = window.GEO, A = GEO.app, V = GEO.V, $ = A.$, esc = A.esc, ic = A.ic, S = A.state, ui = V.ui;
  if (!S.inq || typeof S.inq !== 'object') S.inq = {};
  if (!S.reflect || typeof S.reflect !== 'object') S.reflect = {};
  if (!S.motive || typeof S.motive !== 'object') S.motive = {};

  var INQ = GEO.inq = {};
  /* 꼬리 질문 아이콘(꺾인 화살표) */
  function tic() { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 4v7a4 4 0 004 4h9"/><path d="M15 11l4 4-4 4"/></svg>'; }
  INQ.icon = tic;

  /* 꼬리 질문 문장 틀: ___ 자리를 채우면 됩니다 */
  var STEMS = [
    '왜 ___일까?',
    '만약 ___면 어떻게 될까?',
    '___와(과) ___는 어떤 관계일까?',
    '다른 명소에서도 ___일까?',
    '___을(를) 어떻게 확인할 수 있을까?'
  ];
  var REFLECT = [
    ['gotit', '현장에서 한 짐작은 맞았나요? 꼭 알고 싶었던 것은 알게 되었나요?'],
    ['next', '★ 표시한 꼬리 질문은 어떻게 알아볼 수 있을까요? (집에서 할 탐구)'],
    ['changed', '답사하면서 처음 생각이 바뀐 순간은 언제였나요?'],
    ['choice', '내가 스스로 골라서 해 본 관찰이나 탐구는 무엇이었나요? 왜 그것을 골랐나요?']
  ];
  /* 꼭 알고 싶은 것 문장 틀 */
  var WSTEMS = ['정말 ___일까?', '어떻게 ___ 수 있었을까?', '___ 전과 후에 무엇이 달라졌을까?'];

  function rec(id, i) { return S.inq[id] && S.inq[id][i] || null; }
  function key(id, i) { return id + '-' + i; }
  function all() {
    var out = [];
    GEO.sites.forEach(function (s) { (s.inquiry || []).forEach(function (q, i) { var r = rec(s.id, i); if (r && (r.a || r.f)) out.push({ s: s, i: i, q: q, r: r }); }); });
    return out;
  }
  function counts() { var list = all(); return { list: list, ans: list.filter(function (x) { return x.r.a; }).length, tail: list.filter(function (x) { return x.r.f; }).length }; }
  INQ.counts = counts;
  function when(t) { var d = new Date(t); return d.toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' }); }
  function br(s) { return esc(s).replace(/\n/g, '<br>'); }
  function short(s, n) { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n) + '…' : s; }

  /* ---------- 명소 화면의 '탐구 활동' ---------- */
  INQ.section = function (s) {
    var id = s.id, done = 0, tails = 0;
    var items = s.inquiry.map(function (q, i) {
      var r = rec(id, i); if (r && r.a) done++; if (r && r.f) tails++;
      return '<button class="inq-item' + (r && r.a ? ' done' : '') + '" data-act="inq-edit" data-id="' + id + '" data-i="' + i + '">' +
        '<span class="inq-no">' + (r && r.a ? '✓' : i + 1) + '</span>' +
        '<span class="inq-body"><span class="inq-q">' + esc(q) + '</span>' +
        (r && r.a ? '<span class="inq-a"><span class="lab">나의 답</span>' + esc(short(r.a, 70)) + '</span>' : '<span class="inq-hint">눌러서 답 쓰기</span>') +
        (r && r.f ? '<span class="tailq sm">' + tic() + '<span><span class="lab">나의 꼬리 질문</span>' + esc(r.f) + '</span></span>' : '') +
        '</span></button>';
    }).join('');
    return ui.sec('탐구 활동',
      '<p class="small muted">해 보고 싶은 탐구를 골라 답을 적어 보세요. 답을 쓰고 나서 더 궁금해진 것이 있으면 <b>꼬리 질문</b>을 하나 남겨요. 모두 <a href="#report">나의 탐구 보고서</a>에 모입니다.</p>' +
      '<div class="stack">' + items + '</div>' +
      '<div class="row small muted" style="gap:10px"><span class="grow">답한 탐구 ' + done + ' / ' + s.inquiry.length + ' · 꼬리 질문 ' + tails + '개</span></div>' +
      '<div class="acts"><a class="btn" href="#report">' + ic('list') + '탐구 보고서 보기</a><button class="btn" data-act="inq-note" data-id="' + id + '">' + ic('cam') + '사진은 조사 노트에</button></div>');
  };

  /* ---------- 답과 꼬리 질문 쓰기 ---------- */
  V.acts['inq-edit'] = function (t) {
    var s = A.site(t.dataset.id), i = +t.dataset.i; if (!s) return;
    var r = rec(s.id, i) || {}, m = mot(s.id);
    A.sheet('<span class="eyebrow">' + ('0' + s.no).slice(-2) + ' · ' + esc(s.name) + ' · 탐구 ' + (i + 1) + '</span>' +
      (m ? '<div class="remind"><span class="lab">내가 꼭 알고 싶은 것 (탐구 동기)</span><b>' + br(m.w) + '</b><span class="small muted">내 짐작: ' + esc(m.g) + '</span></div>' : '') +
      '<p class="inq-q big">' + esc(s.inquiry[i]) + '</p>' +
      '<label class="field">나의 답<span class="small muted" style="font-weight:400">관찰한 것과, 그렇게 생각한 근거를 함께 적어요.' + (m ? ' 내 짐작이 맞았는지도 적어요.' : '') + '</span><textarea id="iq-a" rows="5" placeholder="관찰한 것: …&#10;그래서 나는 …라고 생각한다. 근거는 …">' + esc(r.a || '') + '</textarea></label>' +
      '<div class="tailbox"><div class="row" style="gap:8px">' + tic() + '<b class="grow">꼬리 질문 하나 만들기</b></div>' +
      '<p class="small muted">답을 쓰고 나니 더 궁금해진 것은 무엇인가요? 문장 틀을 눌러 ___ 자리만 채워도 돼요.</p>' +
      '<div class="chips stems">' + STEMS.map(function (x, k) { return '<button class="chip" data-act="inq-stem" data-k="' + k + '">' + esc(x) + '</button>'; }).join('') + '</div>' +
      '<textarea id="iq-f" rows="2" maxlength="200" placeholder="예: 금성산 화산이 없었다면 이 지층은 지금도 평평했을까?">' + esc(r.f || '') + '</textarea></div>' +
      '<button class="btn primary block" data-act="inq-save" data-id="' + s.id + '" data-i="' + i + '">저장</button>' +
      (r.a || r.f ? '<button class="btn block" data-act="inq-clear" data-id="' + s.id + '" data-i="' + i + '">' + ic('trash') + '이 탐구 기록 지우기</button>' : '') +
      '<button class="btn block" data-act="close-sheet">취소</button>');
  };
  V.acts['inq-stem'] = function (t) {
    var ta = $('#iq-f'); if (!ta) return; var x = STEMS[+t.dataset.k];
    ta.value = x; ta.focus(); var k = x.indexOf('___'); if (k >= 0) { try { ta.setSelectionRange(k, k + 3); } catch (e) { } }
  };
  V.acts['inq-save'] = function (t) {
    var id = t.dataset.id, i = +t.dataset.i, a = ($('#iq-a') || {}).value || '', f = ($('#iq-f') || {}).value || '';
    a = a.trim(); f = f.trim();
    if (/___/.test(f)) { A.toast('꼬리 질문의 ___ 자리를 채워 주세요.'); var ta = $('#iq-f'); if (ta) { ta.focus(); var k = ta.value.indexOf('___'); try { ta.setSelectionRange(k, k + 3); } catch (e) { } } return; }
    var old = rec(id, i) || {};
    S.inq[id] = S.inq[id] || {};
    if (!a && !f) { delete S.inq[id][i]; }
    else { S.inq[id][i] = { a: a, f: f, t: Date.now(), t0: old.t0 || Date.now(), n: (old.n || 0) + 1 }; }
    if (!A.save()) { A.toast('저장 공간이 부족해요. 조사 노트의 사진을 내보낸 뒤 지워 주세요.', 4500); return; }
    A.closeSheet();
    A.toast(a && !f ? '저장했어요. 더 궁금한 게 생기면 꼬리 질문도 남겨 보세요.' : f ? '저장했어요. 꼬리 질문이 탐구 보고서에 모였어요.' : '저장했어요.', 3200);
    V.render(true);
  };
  V.acts['inq-clear'] = function (t) {
    var id = t.dataset.id, i = +t.dataset.i;
    if (S.inq[id]) delete S.inq[id][i];
    if (S.reflect.pick === key(id, i)) delete S.reflect.pick;
    A.save(); A.closeSheet(); A.toast('이 탐구 기록을 지웠어요.'); V.render(true);
  };
  V.acts['inq-note'] = function (t) { if (GEO.tools && GEO.tools.editNote) GEO.tools.editNote({ site: t.dataset.id, text: '' }); };

  /* ---------- 현장 탐구 동기: 이상한 장면 고르기 → 내 짐작 → 꼭 알고 싶은 것 ----------
     명소마다 하나씩 남길 수 있고, 보고서 맨 앞에는 학생이 고른 하나(대표 동기)가 '나의 탐구 이야기'로 들어갑니다.
     처음 고른 장면과 처음 쓴 짐작·알고 싶은 것(o), 처음 쓴 때(t0)는 나중에 고쳐도 남겨 둡니다. */
  function scenes(id) { return (GEO.motive && GEO.motive[id]) || []; }
  function mot(id) { var m = S.motive[id]; return m && (m.c || (m.s >= 0 && scenes(id)[m.s])) && m.g && m.w ? m : null; }
  function sceneText(id, m) { return m.s >= 0 && scenes(id)[m.s] ? scenes(id)[m.s][0] : (m.c || ''); }
  /* 동기 문장: "의성 지질답사 중 ○○에 가서 ○○에 대한 의문을 느낌." (직접 쓴 장면은 따옴표로) */
  function motParts(s, m) {
    if (m.s >= 0 && scenes(s.id)[m.s]) return [scenes(s.id)[m.s][1], '에 대한 의문을 느낌'];
    var c = String(m.c || '').trim().replace(/[.。]+$/, '');
    return ['‘' + c + '’', /[?？]$/.test(c) ? '라는 의문을 느낌' : /다$/.test(c) ? '는 점에 대한 의문을 느낌' : '에 대한 의문을 느낌'];
  }
  function motSentence(s, m) { var x = motParts(s, m); return '의성 지질답사 중 ' + s.name + '에 가서 ' + x[0] + x[1] + '.'; }
  function motHtml(s, m) { var x = motParts(s, m); return '의성 지질답사 중 <mark>' + esc(s.name) + '</mark>에 가서 <mark>' + esc(x[0]) + '</mark>' + esc(x[1]) + '.'; }
  function motList() { var out = []; GEO.sites.forEach(function (s) { var m = mot(s.id); if (m) out.push({ s: s, m: m }); }); return out; }
  function mainMot() {
    var l = motList(); if (!l.length) return null;
    for (var k = 0; k < l.length; k++) if (l[k].s.id === S.reflect.main) return l[k];
    return l.slice().sort(function (a, b) { return (a.m.t0 || 0) - (b.m.t0 || 0); })[0];
  }
  /* 이야기에 이어 붙일 탐구: ★ 꼬리 질문이 있는 탐구 → 꼬리 질문이 있는 최근 탐구 → 최근에 답한 탐구 */
  function storyInq(id) {
    var s = A.site(id), best = null, score = function (x) { return (S.reflect.pick === key(id, x.i) ? 4e13 : 0) + (x.r.f ? 2e13 : 0) + (x.r.t || 0); };
    (s.inquiry || []).forEach(function (q, i) { var r = rec(id, i); if (!r || !r.a) return; var x = { s: s, i: i, q: q, r: r }; if (!best || score(x) > score(best)) best = x; });
    return best;
  }
  function pickedTail() { var k = S.reflect.pick; if (!k) return null; return all().filter(function (x) { return key(x.s.id, x.i) === k && x.r.f; })[0] || null; }
  INQ.motive = function (id) { return mot(id); };
  INQ.motiveSentence = function () { var mm = mainMot(); return mm ? motSentence(mm.s, mm.m) : ''; };

  /* 명소 화면 위쪽 카드 */
  INQ.motiveCard = function (s) {
    if (!scenes(s.id).length) return '';
    var m = mot(s.id), mm = mainMot(), n = motList().length, isMain = m && mm && mm.s.id === s.id;
    if (!m) return '<div class="card mot-card"><span class="eyebrow">현장에서 · 탐구 동기</span><b class="mot-title">여기서 가장 이상하다고 느낀 장면은?</b>' +
      '<p class="small muted">도착하면 해설을 듣기 전에 먼저 둘러보고 ‘어? 왜 그렇지?’ 싶은 장면을 골라요. 나의 탐구 보고서 맨 앞, 탐구 동기가 됩니다.</p>' +
      '<div><button class="btn primary" data-act="mot-start" data-id="' + s.id + '">' + ic('bulb') + '이상한 장면 고르기</button></div></div>';
    return '<div class="card mot-card"><div class="row"><span class="eyebrow grow">현장에서 · 탐구 동기</span>' + (isMain && n > 1 ? '<span class="chip ok">대표 동기</span>' : '') + '</div>' +
      '<div class="mot-sum"><div class="blk"><span class="lab">이상하다고 느낀 장면</span><b>' + esc(sceneText(s.id, m)) + '</b></div>' +
      '<div class="blk"><span class="lab">내 짐작</span>' + br(m.g) + '</div>' +
      '<div class="blk want"><span class="lab">꼭 알고 싶은 것</span><b>' + br(m.w) + '</b></div></div>' +
      '<p class="small muted">이제 해설을 듣고 아래 <b>탐구 활동</b>에서 확인해 보세요. 답을 쓸 때 꼭 알고 싶은 것을 위에 띄워 줘요.</p>' +
      '<div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn sm" data-act="mot-start" data-id="' + s.id + '">' + ic('note') + '고치기</button>' +
      (n > 1 && !isMain ? '<button class="btn sm" data-act="mot-main" data-id="' + s.id + '">' + ic('star') + '보고서 대표 동기로</button>' : '') + '</div></div>';
  };

  /* 3단계 쓰기 창 */
  var D = null;
  function stepBar(n) { return '<div class="mstep" aria-hidden="true">' + [1, 2, 3].map(function (k) { return '<span' + (k <= n ? ' class="on"' : '') + '></span>'; }).join('') + '</div>'; }
  function grab() { if (!D) return; var c = $('#mt-c'), g = $('#mt-g'), w = $('#mt-w'); if (c) D.c = c.value.trim(); if (g) D.g = g.value.trim(); if (w) D.w = w.value.trim(); }
  function picked(s) { return '<div class="picked"><span class="lab">' + esc(s.name) + '에서 고른 장면</span><b>' + esc(D.s >= 0 ? scenes(s.id)[D.s][0] : D.c) + '</b></div>'; }
  function motSheet() {
    var s = A.site(D.id), html = '<span class="eyebrow">' + ('0' + s.no).slice(-2) + ' ' + esc(s.name) + ' · 탐구 동기 ' + D.step + ' / 3</span>' + stepBar(D.step);
    if (D.step === 1) {
      html += '<h2 class="h2">여기서 가장 이상하다고 느낀 장면은?</h2><p class="small muted">주변을 둘러보고 ‘어? 왜 그렇지?’ 싶은 것을 고르거나, 목록에 없으면 직접 써요.</p>' +
        '<div class="pzl" role="radiogroup" aria-label="이상하다고 느낀 장면">' + scenes(s.id).map(function (x, k) { var on = D.s === k; return '<button class="pz' + (on ? ' on' : '') + '" role="radio" aria-checked="' + on + '" data-act="mot-pick" data-k="' + k + '">' + esc(x[0]) + '<small>찾아볼 곳: ' + esc(x[2]) + '</small></button>'; }).join('') +
        '<div class="pzfree' + (D.s < 0 && D.c ? ' on' : '') + '"><label for="mt-c"><b>✎ 목록에 없으면 직접 쓰기</b></label><textarea id="mt-c" rows="2" maxlength="200" placeholder="예: 이 바위만 색이 유난히 다르다">' + esc(D.s < 0 ? D.c : '') + '</textarea></div></div>' +
        '<button class="btn primary block" data-act="mot-next">다음</button><button class="btn block" data-act="close-sheet">취소</button>';
    } else if (D.step === 2) {
      html += picked(s) + '<h2 class="h2">왜 그럴까? 지금 내 짐작</h2><p class="small muted">해설을 듣기 전의 생각을 그대로 적어요. 틀려도 괜찮아요. 답사 뒤에 비교해 봐요.</p>' +
        '<label class="field"><span class="sr-only">내 짐작</span><textarea id="mt-g" rows="3" maxlength="300" placeholder="예: 내 생각에는 …해서 그런 것 같다.">' + esc(D.g) + '</textarea></label>' +
        '<div class="row2"><button class="btn" data-act="mot-prev">이전</button><button class="btn primary" data-act="mot-next">다음</button></div>';
    } else {
      html += picked(s) + '<div class="guess"><span class="lab">내 짐작</span>' + br(D.g) + '</div>' +
        '<h2 class="h2">그래서 꼭 알고 싶은 것</h2><p class="small muted">내 짐작이 맞는지 확인하려면 무엇을 알아야 할까요? 문장 틀을 눌러 ___ 자리만 채워도 돼요.</p>' +
        '<div class="chips stems">' + WSTEMS.map(function (x, k) { return '<button class="chip" data-act="mot-wstem" data-k="' + k + '">' + esc(x) + '</button>'; }).join('') + '</div>' +
        '<label class="field"><span class="sr-only">꼭 알고 싶은 것</span><textarea id="mt-w" rows="3" maxlength="300" placeholder="예: 정말 …일까?">' + esc(D.w) + '</textarea></label>' +
        '<div class="row2"><button class="btn" data-act="mot-prev">이전</button><button class="btn primary" data-act="mot-save">저장</button></div>' +
        (S.motive[D.id] ? '<button class="btn block" data-act="mot-clear">' + ic('trash') + '이 명소의 탐구 동기 지우기</button>' : '');
    }
    var sh = $('.sheet');
    if (sh && $('#mt-c, #mt-g, #mt-w')) { sh.innerHTML = '<div class="grab"></div>' + html; sh.scrollTop = 0; } else A.sheet(html);
  }
  V.acts['mot-start'] = function (t) {
    var id = t.dataset.id, m = S.motive[id] || {};
    D = { id: id, s: typeof m.s === 'number' ? m.s : -1, c: m.c || '', g: m.g || '', w: m.w || '', step: 1 };
    motSheet();
  };
  V.acts['mot-pick'] = function (t) {
    if (!D) return; D.s = +t.dataset.k; D.c = '';
    [].forEach.call(document.querySelectorAll('.pz'), function (b) { var on = b === t; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); });
    var c = $('#mt-c'); if (c) c.value = ''; var f = $('.pzfree'); if (f) f.classList.remove('on');
  };
  document.addEventListener('input', function (e) {
    if (!D || !e.target || e.target.id !== 'mt-c') return;
    var v = e.target.value.trim(); if (!v) return;
    D.s = -1; [].forEach.call(document.querySelectorAll('.pz'), function (b) { b.classList.remove('on'); b.setAttribute('aria-checked', 'false'); });
    var f = $('.pzfree'); if (f) f.classList.add('on');
  });
  V.acts['mot-next'] = function () {
    if (!D) return; grab();
    if (D.step === 1 && D.s < 0 && !D.c) { A.toast('장면을 하나 고르거나 직접 써 주세요.'); return; }
    if (D.step === 2 && !D.g) { A.toast('짐작을 한 줄 적어 주세요. 틀려도 괜찮아요.'); var g = $('#mt-g'); if (g) g.focus(); return; }
    D.step++; motSheet();
  };
  V.acts['mot-prev'] = function () { if (!D) return; grab(); D.step = Math.max(1, D.step - 1); motSheet(); };
  V.acts['mot-wstem'] = function (t) {
    var ta = $('#mt-w'); if (!ta) return; var x = WSTEMS[+t.dataset.k];
    ta.value = x; ta.focus(); var k = x.indexOf('___'); if (k >= 0) { try { ta.setSelectionRange(k, k + 3); } catch (e) { } }
  };
  V.acts['mot-save'] = function () {
    if (!D) return; grab();
    var ta = $('#mt-w');
    if (!D.w) { A.toast('꼭 알고 싶은 것을 한 줄 적어 주세요.'); if (ta) ta.focus(); return; }
    if (/___/.test(D.w)) { A.toast('___ 자리를 채워 주세요.'); if (ta) { ta.focus(); var k = ta.value.indexOf('___'); try { ta.setSelectionRange(k, k + 3); } catch (e) { } } return; }
    var old = S.motive[D.id] || {}, r = { s: D.s, c: D.s >= 0 ? '' : D.c, g: D.g, w: D.w, t0: old.t0 || Date.now(), t: Date.now(), n: (old.n || 0) + 1 };
    r.o = old.o || { s: r.s, c: r.c, g: r.g, w: r.w };
    S.motive[D.id] = r; if (!S.reflect.main || !mot(S.reflect.main)) S.reflect.main = D.id;
    if (!A.save()) { A.toast('저장 공간이 부족해요. 조사 노트의 사진을 내보낸 뒤 지워 주세요.', 4500); return; }
    D = null; A.closeSheet(); A.toast('저장했어요. 이제 해설을 듣고 탐구 활동에서 확인해 보세요.', 3400); V.render(true);
  };
  V.acts['mot-clear'] = function () {
    if (!D) return; var id = D.id; delete S.motive[id]; if (S.reflect.main === id) delete S.reflect.main;
    A.save(); D = null; A.closeSheet(); A.toast('이 명소의 탐구 동기를 지웠어요.'); V.render(true);
  };
  V.acts['mot-main'] = function (t) { S.reflect.main = t.dataset.id; A.save(); A.toast('보고서 맨 앞에 올릴 탐구 동기를 바꿨어요.'); V.render(true); };

  /* 보고서 맨 앞: 나의 탐구 이야기 */
  function storySec() {
    var mm = mainMot(), l = motList();
    if (!mm) return ui.sec('나의 탐구 이야기', '<div class="card flat"><p class="small">명소에 도착하면 화면 위쪽의 <b>‘이상한 장면 고르기’</b>부터 해 보세요. 고른 장면과 내 짐작, 꼭 알고 싶은 것이 여기 맨 앞에 탐구 동기로 들어가고, 탐구 답과 꼬리 질문까지 한 줄로 이어집니다.</p><a class="btn" href="#sites">' + ic('pin') + '명소 고르기</a></div>');
    var s = mm.s, m = mm.m, x = storyInq(s.id), dn = '<div class="dn" aria-hidden="true">▼</div>';
    var html = '<div class="card story-card"><div class="chain">' +
      '<div class="motive">' + motHtml(s, m) + '</div>' + dn +
      '<div class="blk"><span class="lab">내 짐작 (현장에서, 해설 듣기 전)</span>' + br(m.g) + (m.o && m.o.g && m.o.g !== m.g ? '<span class="small muted orig">처음 쓴 짐작: ' + esc(m.o.g) + '</span>' : '') + '</div>' + dn +
      '<div class="blk want"><span class="lab">꼭 알고 싶은 것</span><b>' + br(m.w) + '</b></div>' + dn +
      (x ? '<div class="blk learn"><span class="lab">탐구하며 알게 된 것 (탐구 ' + (x.i + 1) + ' · 나의 답)</span>' + br(x.r.a) + '</div>' + dn +
          (x.r.f ? '<div class="tailq">' + tic() + '<span><span class="lab">나의 꼬리 질문' + (S.reflect.pick === key(s.id, x.i) ? ' <span class="st">★</span>' : '') + '</span>' + esc(x.r.f) + '</span></div>'
                 : '<div class="blk empty small">이 탐구에 꼬리 질문을 남기면 여기에 이어져요.</div>')
         : '<div class="blk empty small">' + esc(s.name) + '의 탐구 활동에 답을 쓰면 ‘탐구하며 알게 된 것’과 꼬리 질문이 여기에 이어져요.</div>') +
      '</div><p class="small muted" style="margin:0">' + esc(s.name) + '에서 씀 · ' + when(m.t0) + '</p>' +
      '<div class="no-print"><a class="btn sm" href="#site-' + s.id + '">' + ic('note') + '고치기</a></div></div>';
    var others = l.filter(function (y) { return y.s.id !== s.id; });
    if (others.length) html += '<div class="card flat"><b class="small">다른 명소에서 쓴 탐구 동기</b><div class="stack" style="margin-top:8px">' + others.map(function (y) {
      return '<div class="row other-mot"><div class="grow" style="min-width:0"><span class="small muted">' + ('0' + y.s.no).slice(-2) + ' ' + esc(y.s.name) + '</span><p class="small" style="margin:0">' + esc(sceneText(y.s.id, y.m)) + '</p></div><button class="btn sm no-print" data-act="mot-main" data-id="' + y.s.id + '">대표로</button></div>';
    }).join('') + '</div><p class="small muted no-print">보고서 맨 앞에 올릴 동기 하나를 직접 골라요.</p></div>';
    return ui.sec('나의 탐구 이야기', html);
  }

  /* ---------- 나의 탐구 보고서 ---------- */
  V.acts['inq-star'] = function (t) { var k = t.dataset.k; S.reflect.pick = S.reflect.pick === k ? '' : k; A.save(); V.render(true); };
  V.acts['inq-reflect'] = function () {
    var mm = mainMot(), pk = pickedTail();
    A.sheet('<h2 class="h2">돌아보기</h2>' +
      (mm ? '<div class="mot-quote"><span class="lab">' + esc(mm.s.name) + '에서 한 내 짐작</span>' + br(mm.m.g) + '<span class="lab" style="margin-top:6px">꼭 알고 싶었던 것</span>' + br(mm.m.w) + '</div>' : '') +
      (pk ? '<div class="tailq" style="margin-bottom:4px">' + tic() + '<span><span class="lab"><span class="st">★</span> 나의 꼬리 질문</span>' + esc(pk.r.f) + '</span></div>' : '') +
      REFLECT.map(function (r) { return '<label class="field">' + esc(r[1]) + '<textarea id="rf-' + r[0] + '" rows="3">' + esc(S.reflect[r[0]] || '') + '</textarea></label>'; }).join('') +
      '<button class="btn primary block" data-act="inq-reflect-save">저장</button><button class="btn block" data-act="close-sheet">취소</button>');
  };
  V.acts['inq-reflect-save'] = function () { REFLECT.forEach(function (r) { var el = $('#rf-' + r[0]); if (el) S.reflect[r[0]] = el.value.trim(); }); A.save(); A.closeSheet(); A.toast('돌아보기를 저장했어요.'); V.render(true); };

  function photosOf(id) { return S.notes.filter(function (n) { return n.site === id && n.photo; }).slice(0, 3); }
  function bySite(list) { var g = [], m = {}; list.forEach(function (x) { if (!m[x.s.id]) { m[x.s.id] = { s: x.s, items: [] }; g.push(m[x.s.id]); } m[x.s.id].items.push(x); }); return g; }

  V.views.report = function () {
    var c = counts(), p = S.profile, tails = c.list.filter(function (x) { return x.r.f; }), pick = S.reflect.pick;
    var head = '<div class="card report-head"><span class="eyebrow">Field Inquiry Report</span><h2 class="h-display" style="font-size:1.5rem">나의 의성 지질 탐구 보고서</h2>' +
      '<p class="small">' + (p.name ? esc(p.name) + (p.cls ? ' · ' + esc(p.cls) : '') : '<a href="#pass">답사 패스에서 이름을 적어 주세요</a>') + '<br><span class="muted">' + when(Date.now()) + '</span></p>' +
      '<div class="chips"><span class="chip ok">탐구 ' + c.ans + '개</span><span class="chip tailchip">' + tic() + '꼬리 질문 ' + c.tail + '개</span><span class="chip">스탬프 ' + A.stampCount() + ' / ' + GEO.sites.length + '</span></div></div>';
    if (!c.list.length) {
      return { title: '탐구 보고서', back: true, html: head + storySec() + '<div class="card flat"><b>아직 적은 탐구가 없어요</b><p class="small">명소 화면 아래쪽의 <b>탐구 활동</b>에서 해 보고 싶은 탐구를 골라 답을 적어 보세요. 답을 쓴 뒤 더 궁금해진 것은 꼬리 질문으로 남기면, 여기에 탐구 질문 → 나의 답 → 꼬리 질문 순서로 모입니다.</p><a class="btn primary" href="#sites">' + ic('pin') + '명소 고르기</a></div>' };
    }
    var tailHtml = tails.length ? '<p class="small muted">정리 시간에 더 알아보고 싶은 질문 하나에 ★를 눌러 표시하세요.</p><div class="stack">' + tails.map(function (x) {
      var k = key(x.s.id, x.i), on = pick === k;
      return '<div class="tail-row' + (on ? ' on' : '') + '"><button class="star" data-act="inq-star" data-k="' + k + '" aria-pressed="' + on + '" aria-label="이 질문 더 알아보기로 표시">' + ic('star') + '</button><div class="grow" style="min-width:0"><span class="small muted">' + ('0' + x.s.no).slice(-2) + ' ' + esc(x.s.name) + ' · 탐구 ' + (x.i + 1) + '</span><p class="tail-text">' + esc(x.r.f) + '</p></div></div>';
    }).join('') + '</div>' : '<div class="card flat"><p class="small">아직 꼬리 질문이 없어요. 탐구에 답을 쓴 뒤 “왜 ___일까?” 같은 문장 틀로 하나 만들어 보세요.</p></div>';

    var siteHtml = bySite(c.list).map(function (g) {
      var ph = photosOf(g.s.id);
      var gm = mot(g.s.id);
      return '<article class="card rep-site"><div class="row"><span class="mono small muted">' + ('0' + g.s.no).slice(-2) + '</span>' + ui.chip(g.s.cat) + '<b class="grow">' + esc(g.s.name) + '</b><a class="btn sm" href="#site-' + g.s.id + '">고치기</a></div>' +
        (gm ? '<div class="mini-mot"><span class="lab">이 명소에서 느낀 의문</span>' + esc(sceneText(g.s.id, gm)) + '</div>' : '') +
        g.items.map(function (x) {
          return '<div class="flow"><div class="f-q"><span class="lab">탐구 ' + (x.i + 1) + '</span>' + esc(x.q) + '</div>' +
            (x.r.a ? '<div class="f-a"><span class="lab">나의 답</span>' + br(x.r.a) + '</div>' : '') +
            (x.r.f ? '<div class="tailq">' + tic() + '<span><span class="lab">나의 꼬리 질문' + (pick === key(x.s.id, x.i) ? ' <span class="st">★</span>' : '') + '</span>' + esc(x.r.f) + '</span></div>' : '') + '</div>';
        }).join('') +
        (ph.length ? '<div class="rep-ph">' + ph.map(function (n) { return '<img src="' + n.photo + '" alt="' + esc(g.s.name) + ' 관찰 사진">'; }).join('') + '</div><p class="small muted">조사 노트의 사진</p>' : '') +
        '</article>';
    }).join('');

    var rf = REFLECT.map(function (r) { var v = S.reflect[r[0]]; return '<div class="rf"><b class="small">' + esc(r[1]) + '</b><p class="small' + (v ? '' : ' muted') + '">' + (v ? br(v) : '아직 쓰지 않았어요.') + '</p></div>'; }).join('');

    return { title: '탐구 보고서', back: true, html: head + storySec() +
      ui.sec('꼬리 질문 모아 보기', tailHtml) +
      ui.sec('명소별 탐구', '<div class="stack">' + siteHtml + '</div>') +
      ui.sec('돌아보기', '<div class="card">' + rf + '<button class="btn" data-act="inq-reflect">' + ic('note') + '돌아보기 쓰기</button></div>') +
      '<div class="acts no-print"><button class="btn primary" data-act="report-copy">' + ic('copy') + '글 복사</button>' + (GEO.env.artifact ? '' : '<button class="btn" data-act="report-file">' + ic('note') + '파일로 저장</button><button class="btn" data-act="report-print">' + ic('list') + '인쇄 · PDF</button>') + '</div>' +
      '<p class="small muted no-print">보고서는 이 기기에만 저장돼요. 제출할 때는 파일로 저장하거나 글을 복사해 과제 문서에 붙여 넣으세요.</p>' };
  };

  /* ---------- 내보내기 ---------- */
  INQ.text = function () {
    var c = counts(), p = S.profile, pick = S.reflect.pick, out = '의성 지질답사 탐구 보고서\n' + (p.name ? p.name + (p.cls ? ' (' + p.cls + ')' : '') + '\n' : '') + when(Date.now()) + ' · 탐구 ' + c.ans + '개 · 꼬리 질문 ' + c.tail + '개 · 스탬프 ' + A.stampCount() + '/' + GEO.sites.length + '\n';
    var tails = c.list.filter(function (x) { return x.r.f; }), mm = mainMot();
    out += '\n[나의 탐구 이야기]\n';
    if (mm) {
      var sx = storyInq(mm.s.id);
      out += motSentence(mm.s, mm.m) + '\n- 내 짐작(현장에서, 해설 듣기 전): ' + mm.m.g + '\n' + (mm.m.o && mm.m.o.g && mm.m.o.g !== mm.m.g ? '  (처음 쓴 짐작: ' + mm.m.o.g + ')\n' : '') +
        '- 꼭 알고 싶은 것: ' + mm.m.w + '\n' +
        (sx ? '- 탐구하며 알게 된 것(탐구 ' + (sx.i + 1) + '): ' + sx.r.a.replace(/\n/g, ' ') + '\n' + (sx.r.f ? '- 꼬리 질문' + (pick === key(mm.s.id, sx.i) ? ' ★' : '') + ': ' + sx.r.f + '\n' : '') : '') +
        '  (' + mm.s.name + '에서 씀 · ' + when(mm.m.t0) + ')\n';
      motList().forEach(function (y) { if (y.s.id !== mm.s.id) out += '- 다른 명소의 탐구 동기: ' + motSentence(y.s, y.m) + ' / 짐작: ' + y.m.g + ' / 알고 싶은 것: ' + y.m.w + '\n'; });
    } else out += '(쓰지 않음)\n';
    out += '\n[꼬리 질문 모아 보기]\n' + (tails.length ? tails.map(function (x, k) { return (pick === key(x.s.id, x.i) ? '★ ' : '') + (k + 1) + '. ' + x.r.f + ' (' + x.s.name + ' · 탐구 ' + (x.i + 1) + ')'; }).join('\n') : '(없음)') + '\n';
    out += '\n[명소별 탐구]\n';
    bySite(c.list).forEach(function (g) {
      out += '\n■ ' + ('0' + g.s.no).slice(-2) + '. ' + g.s.name + '\n';
      g.items.forEach(function (x) { out += '탐구 ' + (x.i + 1) + '. ' + x.q + '\n' + (x.r.a ? '  나의 답: ' + x.r.a.replace(/\n/g, '\n  ') + '\n' : '') + (x.r.f ? '  ↳ 나의 꼬리 질문' + (pick === key(x.s.id, x.i) ? ' ★' : '') + ': ' + x.r.f + '\n' : ''); });
    });
    out += '\n[돌아보기]\n' + REFLECT.map(function (r) { return '- ' + r[1] + '\n  ' + (S.reflect[r[0]] || '(쓰지 않음)'); }).join('\n') + '\n';
    return out;
  };
  INQ.html = function () {
    var c = counts(), p = S.profile, pick = S.reflect.pick, tails = c.list.filter(function (x) { return x.r.f; });
    var css = 'body{font:15px/1.75 "Malgun Gothic","Apple SD Gothic Neo",sans-serif;max-width:760px;margin:24px auto;padding:0 18px;color:#17231f}h1{font-size:1.5rem;margin:0 0 4px}h2{font-size:1.1rem;margin:28px 0 10px;padding-bottom:4px;border-bottom:2px solid #1f6b45}.meta{color:#4c5c55}.site{border:1px solid #d6dcd1;border-radius:12px;padding:12px 14px;margin:12px 0;break-inside:avoid}.site h3{margin:0 0 8px;font-size:1.05rem}.q{background:#f6f8f3;border-radius:8px;padding:8px 10px}.a{padding:8px 10px;border-left:3px solid #1f6b45;margin:8px 0 0 10px}.t{margin:8px 0 0 26px;padding:8px 12px;border:2px solid #c2410c;background:#fbe6d8;border-radius:10px;font-weight:600}.lab{display:block;font-size:.75rem;font-weight:700;color:#7a8a83;letter-spacing:.04em}.t .lab{color:#c2410c}ol li{margin:4px 0}.star{color:#c2410c;font-weight:700}img{width:31%;margin:8px 1% 0 0;border-radius:8px;vertical-align:top}.rf p{margin:2px 0 12px;white-space:pre-wrap}.motive{padding:10px 14px;border:2px solid #1f6b45;border-radius:10px;font-weight:700}.motive mark{background:#dcebdf;color:inherit;padding:0 3px;border-radius:3px}.blk{padding:8px 12px;border-radius:8px;background:#f6f8f3;margin:6px 0}.blk.want{background:#dcebdf}.blk p{margin:2px 0 0;white-space:pre-wrap}.dn{text-align:center;color:#7a8a83;font-size:.8rem;line-height:1}.other{margin:4px 0;color:#4c5c55}@media print{body{margin:0}}';
    return '<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>의성 지질답사 탐구 보고서</title><style>' + css + '</style></head><body>' +
      '<h1>나의 의성 지질 탐구 보고서</h1><p class="meta">' + [esc(p.name), esc(p.cls), when(Date.now())].filter(function (x) { return x; }).join(' · ') + '<br>탐구 ' + c.ans + '개 · 꼬리 질문 ' + c.tail + '개 · 스탬프 ' + A.stampCount() + '/' + GEO.sites.length + '</p>' +
      '<h2>나의 탐구 이야기</h2>' + (function (mm) {
        if (!mm) return '<p class="meta">(쓰지 않음)</p>';
        var sx = storyInq(mm.s.id), dn = '<div class="dn">▼</div>';
        return '<div class="motive">' + motHtml(mm.s, mm.m) + '</div>' + dn +
          '<div class="blk"><span class="lab">내 짐작 (현장에서, 해설 듣기 전)</span><p>' + br(mm.m.g) + '</p>' + (mm.m.o && mm.m.o.g && mm.m.o.g !== mm.m.g ? '<p class="meta">처음 쓴 짐작: ' + esc(mm.m.o.g) + '</p>' : '') + '</div>' + dn +
          '<div class="blk want"><span class="lab">꼭 알고 싶은 것</span><p><b>' + br(mm.m.w) + '</b></p></div>' +
          (sx ? dn + '<div class="blk"><span class="lab">탐구하며 알게 된 것 (탐구 ' + (sx.i + 1) + ' · 나의 답)</span><p>' + br(sx.r.a) + '</p></div>' + (sx.r.f ? dn + '<div class="t" style="margin-left:0"><span class="lab">↳ 나의 꼬리 질문' + (pick === key(mm.s.id, sx.i) ? ' ★' : '') + '</span>' + esc(sx.r.f) + '</div>' : '') : '') +
          '<p class="meta">' + esc(mm.s.name) + '에서 씀 · ' + when(mm.m.t0) + '</p>' +
          motList().filter(function (y) { return y.s.id !== mm.s.id; }).map(function (y) { return '<p class="other">· 다른 명소의 탐구 동기: ' + esc(motSentence(y.s, y.m)) + '<br>&nbsp;&nbsp;짐작: ' + esc(y.m.g) + ' / 알고 싶은 것: ' + esc(y.m.w) + '</p>'; }).join('');
      })(mainMot()) +
      '<h2>꼬리 질문 모아 보기</h2>' + (tails.length ? '<ol>' + tails.map(function (x) { var on = pick === key(x.s.id, x.i); return '<li>' + (on ? '<span class="star">★ </span>' : '') + esc(x.r.f) + ' <small class="meta">(' + esc(x.s.name) + ' · 탐구 ' + (x.i + 1) + ')</small></li>'; }).join('') + '</ol>' : '<p class="meta">(없음)</p>') +
      '<h2>명소별 탐구</h2>' + bySite(c.list).map(function (g) {
        return '<div class="site"><h3>' + ('0' + g.s.no).slice(-2) + '. ' + esc(g.s.name) + '</h3>' + g.items.map(function (x) {
          return '<div class="q"><span class="lab">탐구 ' + (x.i + 1) + '</span>' + esc(x.q) + '</div>' + (x.r.a ? '<div class="a"><span class="lab">나의 답</span>' + br(x.r.a) + '</div>' : '') + (x.r.f ? '<div class="t"><span class="lab">↳ 나의 꼬리 질문' + (pick === key(x.s.id, x.i) ? ' ★' : '') + '</span>' + esc(x.r.f) + '</div>' : '');
        }).join('<div style="height:12px"></div>') + photosOf(g.s.id).map(function (n) { return '<img src="' + n.photo + '" alt="">'; }).join('') + '</div>';
      }).join('') +
      '<h2>돌아보기</h2><div class="rf">' + REFLECT.map(function (r) { return '<b>' + esc(r[1]) + '</b><p>' + esc(S.reflect[r[0]] || '(쓰지 않음)') + '</p>'; }).join('') + '</div></body></html>';
  };
  V.acts['report-copy'] = function () {
    var txt = INQ.text(); var fb = function () { A.sheet('<h2 class="h2">아래 글을 길게 눌러 복사하세요</h2><textarea rows="12" style="width:100%" readonly>' + esc(txt) + '</textarea><button class="btn block" data-act="close-sheet">닫기</button>'); };
    try { navigator.clipboard.writeText(txt).then(function () { A.toast('탐구 보고서 글을 복사했어요. 과제 문서에 붙여 넣으세요.'); }, fb); } catch (e) { fb(); }
  };
  V.acts['report-file'] = function () {
    var p = S.profile, name = '의성탐구보고서' + (p.name ? '_' + p.name.replace(/[\\/:*?"<>|\s]+/g, '') : '') + '.html';
    try { var url = URL.createObjectURL(new Blob([INQ.html()], { type: 'text/html' })), a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(url); }, 4000); A.toast('보고서를 파일로 저장했어요. 열어서 인쇄하면 PDF로도 만들 수 있어요.', 3600); } catch (e) { A.toast('이 환경에서는 파일 저장이 막혀 있어요. ‘글 복사’를 써 주세요.'); }
  };
  V.acts['report-print'] = function () { document.documentElement.classList.add('printing'); setTimeout(function () { try { window.print(); } catch (e) { } document.documentElement.classList.remove('printing'); }, 50); };
})();
