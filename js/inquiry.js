/* 의성 지오트립 — 탐구 답 쓰기, 꼬리 질문 만들기, 나의 탐구 보고서
   명소의 '탐구 활동'에서 학생이 탐구를 골라 답을 적고, 답을 쓴 뒤 더 궁금해진 것을 꼬리 질문 하나로 남깁니다.
   보고서는 탐구 질문 → 나의 답 → 꼬리 질문의 흐름이 보이도록 모아 줍니다. 기록은 이 기기에만 저장됩니다. */
(function () {
  'use strict';
  var GEO = window.GEO, A = GEO.app, V = GEO.V, $ = A.$, esc = A.esc, ic = A.ic, S = A.state, ui = V.ui;
  if (!S.inq || typeof S.inq !== 'object') S.inq = {};
  if (!S.reflect || typeof S.reflect !== 'object') S.reflect = {};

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
    ['changed', '답사하면서 처음 생각이 바뀐 순간은 언제였나요?'],
    ['choice', '내가 스스로 골라서 해 본 관찰이나 탐구는 무엇이었나요? 왜 그것을 골랐나요?'],
    ['next', '★ 표시한 꼬리 질문은 어떻게 알아볼 수 있을까요?']
  ];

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
    var r = rec(s.id, i) || {};
    A.sheet('<span class="eyebrow">' + ('0' + s.no).slice(-2) + ' · ' + esc(s.name) + ' · 탐구 ' + (i + 1) + '</span>' +
      '<p class="inq-q big">' + esc(s.inquiry[i]) + '</p>' +
      '<label class="field">나의 답<span class="small muted" style="font-weight:400">관찰한 것과, 그렇게 생각한 근거를 함께 적어요.</span><textarea id="iq-a" rows="5" placeholder="관찰한 것: …&#10;그래서 나는 …라고 생각한다. 근거는 …">' + esc(r.a || '') + '</textarea></label>' +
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

  /* ---------- 나의 탐구 보고서 ---------- */
  V.acts['inq-star'] = function (t) { var k = t.dataset.k; S.reflect.pick = S.reflect.pick === k ? '' : k; A.save(); V.render(true); };
  V.acts['inq-reflect'] = function () {
    A.sheet('<h2 class="h2">돌아보기</h2>' + REFLECT.map(function (r) { return '<label class="field">' + esc(r[1]) + '<textarea id="rf-' + r[0] + '" rows="3">' + esc(S.reflect[r[0]] || '') + '</textarea></label>'; }).join('') +
      '<button class="btn primary block" data-act="inq-reflect-save">저장</button><button class="btn block" data-act="close-sheet">취소</button>');
  };
  V.acts['inq-reflect-save'] = function () { REFLECT.forEach(function (r) { var el = $('#rf-' + r[0]); if (el) S.reflect[r[0]] = el.value.trim(); }); A.save(); A.closeSheet(); A.toast('돌아보기를 저장했어요.'); V.render(true); };

  function photosOf(id) { return S.notes.filter(function (n) { return n.site === id && n.photo; }).slice(0, 3); }
  function bySite(list) { var g = [], m = {}; list.forEach(function (x) { if (!m[x.s.id]) { m[x.s.id] = { s: x.s, items: [] }; g.push(m[x.s.id]); } m[x.s.id].items.push(x); }); return g; }

  V.views.report = function () {
    var c = counts(), p = S.profile, tails = c.list.filter(function (x) { return x.r.f; }), pick = S.reflect.pick;
    var head = '<div class="card report-head"><span class="eyebrow">Field Inquiry Report</span><h2 class="h-display" style="font-size:1.5rem">나의 의성 지질 탐구 보고서</h2>' +
      '<p class="small">' + (p.name ? esc(p.name) + (p.cls ? ' · ' + esc(p.cls) : '') : '<a href="#pass">답사 패스에서 이름을 적어 주세요</a>') + '<br><span class="muted">' + when(Date.now()) + '</span></p>' +
      '<div class="chips"><span class="chip ok">탐구 ' + c.ans + '개</span><span class="chip tailchip">' + tic() + '꼬리 질문 ' + c.tail + '개</span><span class="chip">스탬프 ' + A.stampCount() + ' / 12</span></div></div>';
    if (!c.list.length) {
      return { title: '탐구 보고서', back: true, html: head + '<div class="card flat"><b>아직 적은 탐구가 없어요</b><p class="small">명소 화면 아래쪽의 <b>탐구 활동</b>에서 해 보고 싶은 탐구를 골라 답을 적어 보세요. 답을 쓴 뒤 더 궁금해진 것은 꼬리 질문으로 남기면, 여기에 탐구 질문 → 나의 답 → 꼬리 질문 순서로 모입니다.</p><a class="btn primary" href="#sites">' + ic('pin') + '명소 고르기</a></div>' };
    }
    var tailHtml = tails.length ? '<p class="small muted">정리 시간에 더 알아보고 싶은 질문 하나에 ★를 눌러 표시하세요.</p><div class="stack">' + tails.map(function (x) {
      var k = key(x.s.id, x.i), on = pick === k;
      return '<div class="tail-row' + (on ? ' on' : '') + '"><button class="star" data-act="inq-star" data-k="' + k + '" aria-pressed="' + on + '" aria-label="이 질문 더 알아보기로 표시">' + ic('star') + '</button><div class="grow" style="min-width:0"><span class="small muted">' + ('0' + x.s.no).slice(-2) + ' ' + esc(x.s.name) + ' · 탐구 ' + (x.i + 1) + '</span><p class="tail-text">' + esc(x.r.f) + '</p></div></div>';
    }).join('') + '</div>' : '<div class="card flat"><p class="small">아직 꼬리 질문이 없어요. 탐구에 답을 쓴 뒤 “왜 ___일까?” 같은 문장 틀로 하나 만들어 보세요.</p></div>';

    var siteHtml = bySite(c.list).map(function (g) {
      var ph = photosOf(g.s.id);
      return '<article class="card rep-site"><div class="row"><span class="mono small muted">' + ('0' + g.s.no).slice(-2) + '</span>' + ui.chip(g.s.cat) + '<b class="grow">' + esc(g.s.name) + '</b><a class="btn sm" href="#site-' + g.s.id + '">고치기</a></div>' +
        g.items.map(function (x) {
          return '<div class="flow"><div class="f-q"><span class="lab">탐구 ' + (x.i + 1) + '</span>' + esc(x.q) + '</div>' +
            (x.r.a ? '<div class="f-a"><span class="lab">나의 답</span>' + br(x.r.a) + '</div>' : '') +
            (x.r.f ? '<div class="tailq">' + tic() + '<span><span class="lab">나의 꼬리 질문' + (pick === key(x.s.id, x.i) ? ' ★' : '') + '</span>' + esc(x.r.f) + '</span></div>' : '') + '</div>';
        }).join('') +
        (ph.length ? '<div class="rep-ph">' + ph.map(function (n) { return '<img src="' + n.photo + '" alt="' + esc(g.s.name) + ' 관찰 사진">'; }).join('') + '</div><p class="small muted">조사 노트의 사진</p>' : '') +
        '</article>';
    }).join('');

    var rf = REFLECT.map(function (r) { var v = S.reflect[r[0]]; return '<div class="rf"><b class="small">' + esc(r[1]) + '</b><p class="small' + (v ? '' : ' muted') + '">' + (v ? br(v) : '아직 쓰지 않았어요.') + '</p></div>'; }).join('');

    return { title: '탐구 보고서', back: true, html: head +
      ui.sec('꼬리 질문 모아 보기', tailHtml) +
      ui.sec('명소별 탐구', '<div class="stack">' + siteHtml + '</div>') +
      ui.sec('돌아보기', '<div class="card">' + rf + '<button class="btn" data-act="inq-reflect">' + ic('note') + '돌아보기 쓰기</button></div>') +
      '<div class="acts no-print"><button class="btn primary" data-act="report-copy">' + ic('copy') + '글 복사</button>' + (GEO.env.artifact ? '' : '<button class="btn" data-act="report-file">' + ic('note') + '파일로 저장</button><button class="btn" data-act="report-print">' + ic('list') + '인쇄 · PDF</button>') + '</div>' +
      '<p class="small muted no-print">보고서는 이 기기에만 저장돼요. 제출할 때는 파일로 저장하거나 글을 복사해 과제 문서에 붙여 넣으세요.</p>' };
  };

  /* ---------- 내보내기 ---------- */
  INQ.text = function () {
    var c = counts(), p = S.profile, pick = S.reflect.pick, out = '의성 지질답사 탐구 보고서\n' + (p.name ? p.name + (p.cls ? ' (' + p.cls + ')' : '') + '\n' : '') + when(Date.now()) + ' · 탐구 ' + c.ans + '개 · 꼬리 질문 ' + c.tail + '개 · 스탬프 ' + A.stampCount() + '/12\n';
    var tails = c.list.filter(function (x) { return x.r.f; });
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
    var css = 'body{font:15px/1.75 "Malgun Gothic","Apple SD Gothic Neo",sans-serif;max-width:760px;margin:24px auto;padding:0 18px;color:#17231f}h1{font-size:1.5rem;margin:0 0 4px}h2{font-size:1.1rem;margin:28px 0 10px;padding-bottom:4px;border-bottom:2px solid #1f6b45}.meta{color:#4c5c55}.site{border:1px solid #d6dcd1;border-radius:12px;padding:12px 14px;margin:12px 0;break-inside:avoid}.site h3{margin:0 0 8px;font-size:1.05rem}.q{background:#f6f8f3;border-radius:8px;padding:8px 10px}.a{padding:8px 10px;border-left:3px solid #1f6b45;margin:8px 0 0 10px}.t{margin:8px 0 0 26px;padding:8px 12px;border:2px solid #c2410c;background:#fbe6d8;border-radius:10px;font-weight:600}.lab{display:block;font-size:.75rem;font-weight:700;color:#7a8a83;letter-spacing:.04em}.t .lab{color:#c2410c}ol li{margin:4px 0}.star{color:#c2410c;font-weight:700}img{width:31%;margin:8px 1% 0 0;border-radius:8px;vertical-align:top}.rf p{margin:2px 0 12px;white-space:pre-wrap}@media print{body{margin:0}}';
    return '<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>의성 지질답사 탐구 보고서</title><style>' + css + '</style></head><body>' +
      '<h1>나의 의성 지질 탐구 보고서</h1><p class="meta">' + [esc(p.name), esc(p.cls), when(Date.now())].filter(function (x) { return x; }).join(' · ') + '<br>탐구 ' + c.ans + '개 · 꼬리 질문 ' + c.tail + '개 · 스탬프 ' + A.stampCount() + '/12</p>' +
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
