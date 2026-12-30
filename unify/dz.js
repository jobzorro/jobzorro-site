/* 조로의 JOB연구소 통합 화면 (2026-12-20 반영, 시안 twojob-lab-draft/live-a/draft.js 를 실제 사이트용으로 옮김).
   시안과 다른 점: 서비스워커를 지우지 않는다 · 가짜 로그인 없음(로그인은 1월 27일 오픈 때) · '(시안)' 안내 없음 ·
   질문&제보는 회사 판단 연구소 정정 요청 서버(/fix)로 받는다 · 오픈 알림은 이메일만 받는다(/notify). */
var DZ_API = 'https://company-api.jobzorro.workers.dev';
function dzToast(msg, ms) {
  var t = document.getElementById('dzToast');
  if (!t) { t = document.createElement('div'); t.id = 'dzToast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
  t.textContent = msg; t.className = 'show'; clearTimeout(t._h); t._h = setTimeout(function () { t.className = ''; }, ms || 2400);
}
function dzPost(path, body) {
  return fetch(DZ_API + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
    .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { j._ok = r.ok; return j; }); })
    .catch(function () { return { _ok: false }; });
}
// 맨 위 큰 제목(h1)을 85%로 (시안과 같음)
(function () {
  var RATIO = 0.85;
  var h = document.querySelector('main h1, .v2-hero h1, header.hero h1, .hb-hero h1, h1');
  if (!h) return;
  function apply() {
    h.style.fontSize = '';
    var px = parseFloat(getComputedStyle(h).fontSize);
    if (px) h.style.fontSize = (px * RATIO).toFixed(1) + 'px';
    window.dispatchEvent(new Event('resize'));
  }
  var busy = false;
  apply();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(apply);
  window.addEventListener('resize', function () { if (busy) return; busy = true; requestAnimationFrame(function () { busy = false; h.style.fontSize = ''; var px = parseFloat(getComputedStyle(h).fontSize); if (px) h.style.fontSize = (px * RATIO).toFixed(1) + 'px'; }); });
})();
// 폰 전체 메뉴 열고 닫기
(function () {
  var b = document.querySelector('.dz-mb'), d = document.getElementById('dzDr');
  if (!b || !d) return;
  b.addEventListener('click', function () { var o = d.hidden; d.hidden = !o; b.setAttribute('aria-expanded', String(o));
    var g = document.getElementById('dzGear'); if (o && g && g.getAttribute('aria-expanded') === 'true') g.click(); });   // ☰ 열면 ⚙ 칸은 닫기
  var g0 = document.getElementById('dzGear'); if (g0) g0.addEventListener('click', function () { if (!d.hidden) { d.hidden = true; b.setAttribute('aria-expanded', 'false'); } });
  document.addEventListener('click', function (e) { if (!d.hidden && !e.target.closest('.dz-mb, #dzDr')) { d.hidden = true; b.setAttribute('aria-expanded', 'false'); } });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !d.hidden) { d.hidden = true; b.setAttribute('aria-expanded', 'false'); b.focus(); } });
})();
// ⚙ 설정: 화면 색 + 로그인 안내 (로그인은 커뮤니티 오픈 때). 하위 탭 줄 고정
(function () {
  var gear = document.getElementById('dzGear'), set = document.getElementById('dzSet');
  if (!gear || !set) return;
  var TK = 'cb-theme';
  function theme() { var t = document.documentElement.getAttribute('data-theme'); return t === 'light' || t === 'dark' ? t : 'auto'; }
  function draw() {
    var t = theme();
    set.innerHTML = '<section><h4>내 아이디</h4><div class="dz-acc"><span class="av off">?</span><span><b>로그인은 1월 27일에 열려요</b><small>투잡 연구소·커뮤니티 오픈과 함께 아이디 로그인이 생겨요</small></span></div></section>' +
      '<section><h4>화면</h4><div class="dz-seg" role="group" aria-label="화면 색">' +
      [['auto', '자동'], ['light', '흰 화면'], ['dark', '어두운 화면']].map(function (x) { return '<button type="button" data-theme-set="' + x[0] + '" aria-pressed="' + (t === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div></section>';
  }
  function open(o) { set.hidden = !o; gear.setAttribute('aria-expanded', String(o)); }
  gear.addEventListener('click', function () { open(set.hidden); });
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-theme-set]');
    if (t && set.contains(t)) {
      var v = t.getAttribute('data-theme-set');
      if (v === 'auto') { document.documentElement.removeAttribute('data-theme'); try { localStorage.removeItem(TK); } catch (x) {} }
      else { document.documentElement.setAttribute('data-theme', v); try { localStorage.setItem(TK, v); } catch (x) {} }
      draw(); setTimeout(sticky, 50); return;
    }
    if (!set.hidden && !e.target.closest('#dzSet, #dzGear')) open(false);
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !set.hidden) { open(false); gear.focus(); } });
  draw();
  function sticky() {
    var h = document.querySelector('header.zn'), r = document.documentElement;
    if (h) r.style.setProperty('--dz-hh', h.offsetHeight + 'px');
    var sb0 = document.querySelector('.dz-sub'); r.style.setProperty('--dz-sh', (sb0 ? sb0.offsetHeight : 0) + 'px');
    var bg = h ? getComputedStyle(h).backgroundColor : '';
    if (!bg || bg === 'rgba(0, 0, 0, 0)' || bg === 'transparent') bg = getComputedStyle(document.body).backgroundColor;
    r.style.setProperty('--dz-bg', bg);
    var sub = document.querySelector('.dz-sub'), sh = sub ? sub.offsetHeight : 0, hh = h ? h.offsetHeight : 0;
    if (!sh) return;
    document.querySelectorAll('body *').forEach(function (el) {
      if (el === h || el === sub || (h && h.contains(el)) || el.closest('.dz-top, .dz-sub, nav.zb, dialog')) return;
      var c = getComputedStyle(el); if (c.position !== 'sticky') return;
      for (var p = el.parentElement; p && p !== document.body; p = p.parentElement) {   // 12-26 따로 스크롤되는 칸·떠 있는 창 안의 고정 줄은 밀지 않는다 (연봉 결과 창 위 빈 띠)
        var pc = getComputedStyle(p); if (pc.position === 'fixed' || /auto|scroll/.test(pc.overflowY)) return; }
      var base = el.dataset.dzTop != null ? +el.dataset.dzTop : parseFloat(c.top);
      if (isNaN(base) || base > hh + 12) return;
      el.dataset.dzTop = base; el.style.top = (base + sh) + 'px';
    });
  }
  sticky();
  window.addEventListener('resize', sticky);
  if (window.matchMedia) { var mq = matchMedia('(prefers-color-scheme: dark)'); if (mq.addEventListener) mq.addEventListener('change', function () { setTimeout(sticky, 50); }); }
})();
// 꼬리말: 사업자 정보 접기 · 질문&제보 창 / 폰 커뮤니티 제목 위치
(function () {
  var phone = window.matchMedia && window.matchMedia('(max-width:640px)');
  var bb = document.querySelector('footer.zf .dz-biz-btn'), box = document.getElementById('dzBiz');
  if (bb && box) bb.addEventListener('click', function () { box.hidden = !box.hidden; bb.setAttribute('aria-expanded', String(!box.hidden)); bb.classList.toggle('open', !box.hidden); });
  // 질문&제보: 어느 문제든 (회사 판단 연구소 정정 요청과 같은 서버·같은 관리 화면으로 들어간다)
  var KINDS = ['회사 정보', '연봉 정보', '직무 사전', '취업뉴스', '투잡·커뮤니티', '사이트 오류', '제안·질문', '기타'];
  function qna() {
    var d = document.getElementById('dzQna');
    if (!d) {
      d = document.createElement('dialog'); d.id = 'dzQna'; d.className = 'dz-qd'; d.setAttribute('aria-labelledby', 'dzQnaH');
      d.innerHTML = '<form method="dialog" class="dz-qf" novalidate>' +
        '<div class="dz-qh"><h3 id="dzQnaH">질문 &amp; 제보</h3><button type="button" class="dz-qx" aria-label="닫기">×</button></div>' +
        '<p class="dz-qp">틀린 정보, 화면 오류, 궁금한 점, 제안까지 <b>무엇이든</b> 보내 주세요. 확인한 뒤 고치거나 답해 드려요.</p>' +
        '<label class="dz-ql">분류<select id="dzQk">' + KINDS.map(function (k) { return '<option>' + k + '</option>'; }).join('') + '</select></label>' +
        '<label class="dz-ql">내용<textarea id="dzQm" maxlength="900" rows="5" placeholder="어떤 화면에서 무엇이 문제인지, 또는 궁금한 점을 적어 주세요 (5자 이상)"></textarea></label>' +
        '<label class="dz-ql">답변 받을 이메일 <small>(선택)</small><input id="dzQc" type="email" maxlength="100" placeholder="답이 필요하면 적어 주세요" autocomplete="email"></label>' +
        '<p class="dz-qs">이메일은 답변에만 쓰고 접수 후 1년이 지나면 자동으로 지워요. <a href="/privacy/">개인정보처리방침</a></p>' +
        '<p class="dz-qe" id="dzQe" role="alert" hidden></p>' +
        '<div class="dz-qb"><button type="submit" class="dz-qgo">보내기</button></div></form>';
      document.body.appendChild(d);
      d.querySelector('.dz-qx').addEventListener('click', function () { d.close(); });
      d.addEventListener('click', function (e) { if (e.target === d) d.close(); });
      var f = d.querySelector('form'), er = d.querySelector('#dzQe'), go = d.querySelector('.dz-qgo');
      f.addEventListener('submit', function (e) {
        e.preventDefault();
        var k = d.querySelector('#dzQk').value, m = d.querySelector('#dzQm').value.trim(), c = d.querySelector('#dzQc').value.trim();
        function bad(t) { er.textContent = t; er.hidden = false; }
        if (m.length < 5) return bad('내용을 5자 이상 적어 주세요.');
        if (c && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(c)) return bad('이메일 주소를 다시 확인해 주세요. (안 적어도 돼요)');
        er.hidden = true; go.disabled = true; go.textContent = '보내는 중…';
        dzPost('/fix', { n: '질문&제보 · ' + k, msg: '[' + decodeURIComponent(location.pathname) + '] ' + m, contact: c }).then(function (r) {
          go.disabled = false; go.textContent = '보내기';
          if (r && r.ok) { f.innerHTML = '<div class="dz-qh"><h3>잘 받았어요</h3><button type="button" class="dz-qx" aria-label="닫기">×</button></div><p class="dz-qp">확인한 뒤 고치거나 답해 드릴게요. 고맙습니다!</p>'; f.querySelector('.dz-qx').addEventListener('click', function () { d.close(); }); }
          else bad((r && r.error) || '보내지 못했어요. 잠시 후 다시 보내 주세요.');
        });
      });
    }
    if (d.showModal) d.showModal(); else d.setAttribute('open', '');
    setTimeout(function () { var t = d.querySelector('#dzQm'); if (t) t.focus(); }, 30);
  }
  document.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('.dz-qna'); if (!a) return; e.preventDefault(); qna(); });
  if (/[#&]qna\b/.test(location.hash)) setTimeout(qna, 300);
  function hero() {
    var h = document.querySelector('.dz-hero'), cm = document.querySelector('.sb-cm');
    if (!h || !cm) return;
    if (phone && phone.matches) { if (h.nextElementSibling !== cm) cm.parentNode.insertBefore(h, cm); }
    else if (h.parentNode === cm.parentNode) { var c = document.querySelector('.sb-cm-c'); if (c) c.insertBefore(h, c.firstChild); }
  }
  hero(); setTimeout(hero, 300);
  if (phone && phone.addEventListener) phone.addEventListener('change', hero);
})();
// 폰용 짧은 설명(두 줄) · 숫자 칸 한글 이름 · 회사 판단 '많이 본 회사' 화살표
(function () {
  var pk = document.documentElement.getAttribute('data-dzp') || '';
  function txt(id, d) { var e = document.getElementById(id); return (e && e.textContent.trim()) || d; }
  var SHORT = {
    salary: ['header.hero p.lead', function () { return '국민연금과 공시로 <b>회사 평균연봉</b>을 잡고, 사원부터 부장까지 <b>직급별 연봉</b>을 추정합니다. <b>실제 연봉 제보</b>를 토대로 검증합니다.'; }],
    play: ['header.hero p.lead', function (el) { return el.innerHTML.trim(); }],
    company: ['section.hero p.lead', function () { return '<b>평점·연봉·5년 재무</b>를 한 화면에 모았어요. <b>S부터 F까지 7단계</b>로 판정하고, 마지막 정리는 <b>Zorro</b>가 해드립니다.'; }],
    twojob: ['p.lede', function () { return '투잡에 대한 정보를 <b>충분히 찾고 도전</b>하셔야 합니다. <b>유형, 시간, 수익</b> 등 다양한 방법으로 내게 맞는 <b>최적의 투잡</b>을 찾아봅시다.'; }],
    jobs: ['p.lede', function () { return '현직자 인터뷰·자료 <b>' + txt('ledeSources', '1,049') + '건</b>으로 <b>하는 일·연봉·현실</b>까지 한 장에 정리했습니다.'; }],
    zorro: ['p.lede', function () { return '<b>13년의 현업</b>, 그리고 <b>16년의 컨설팅 경력</b>을 통해 합격의 길로 이끕니다. 스펙과 상황을 감안하여 최고의 성과를 만드는 <b>개인 맞춤식 컨설팅</b>입니다.'; }]
  };
  function shortLead() {
    var s = SHORT[pk]; if (!s) return;
    var el = document.querySelector(s[0]); if (!el) return;
    var p = el.nextElementSibling && el.nextElementSibling.classList.contains('dz-short') ? el.nextElementSibling : null;
    if (!p) { p = document.createElement('p'); p.className = 'dz-short'; el.parentNode.insertBefore(p, el.nextSibling); el.classList.add('dz-has-short'); }
    p.innerHTML = s[1](el);
  }
  // 두 줄 넘으면 글자를 조금씩 줄인다 (최소 10.5px)
  function fit2() {
    var p = document.querySelector('.dz-short'); if (!p || !p.offsetParent) return;
    var lh = 1.55, fs = 13.5; p.style.fontSize = '';
    while (fs > 10.5 && p.getBoundingClientRect().height > fs * lh * 2 + 2) { fs -= 0.5; p.style.fontSize = fs + 'px'; }
  }
  shortLead(); fit2(); setTimeout(function () { shortLead(); fit2(); }, 1200);
  window.addEventListener('resize', fit2);
  var KO = { Jobs: ['직무', '개'], Groups: ['직군', '개'], Sources: ['현직자 자료', ''], Updated: ['업데이트', ''] };
  document.querySelectorAll('dl.v2-stats > div').forEach(function (d) {
    var dt = d.querySelector('dt'), dd = d.querySelector('dd'); if (!dt) return;
    var k = KO[dt.textContent.trim()]; if (!k) return;
    dt.textContent = k[0]; if (k[1] && dd && !/[가-힣]$/.test(dd.textContent.trim())) dd.setAttribute('data-u', k[1]);
  });
  var picks = document.getElementById('picks');
  if (pk === 'company' && picks && !picks.parentNode.classList.contains('dz-pk')) {
    var w = document.createElement('div'); w.className = 'dz-pk'; picks.parentNode.insertBefore(w, picks); w.appendChild(picks);
    var pv = document.createElement('button'), nx = document.createElement('button');
    pv.type = nx.type = 'button'; pv.className = 'dz-pk-prev'; nx.className = 'dz-pk-next'; pv.textContent = '‹'; nx.textContent = '›';
    pv.setAttribute('aria-label', '많이 본 회사 앞으로'); nx.setAttribute('aria-label', '많이 본 회사 더 보기');
    w.appendChild(pv); w.appendChild(nx);
    var arr = function () { var m = picks.scrollWidth - picks.clientWidth; pv.hidden = picks.scrollLeft < 4; nx.hidden = m < 4 || picks.scrollLeft > m - 4; };
    nx.addEventListener('click', function () { picks.scrollBy({ left: picks.clientWidth * 0.7 }); });
    pv.addEventListener('click', function () { picks.scrollBy({ left: -picks.clientWidth * 0.7 }); });
    picks.addEventListener('scroll', arr, { passive: true }); window.addEventListener('resize', arr); arr(); setTimeout(arr, 800);
  }
})();
// 연봉 연구소: 위 하위 탭으로 화면 안 탭(연봉 추정·실수령액·내 위치)을 바꾼다
(function () {
  if (document.documentElement.getAttribute('data-dzp') !== 'salary' || !/^\/salary\/?$/.test(location.pathname)) return;
  var links = [].slice.call(document.querySelectorAll('.dz-sub a')).filter(function (a) { return /^\/salary\/(\?tab=\w+)?$/.test(a.getAttribute('href')); });
  function go(t, push) {
    var b = document.getElementById('tab-' + t); if (!b) return;
    if (b.getAttribute('aria-selected') !== 'true') b.click();
    links.forEach(function (a) { var m = /tab=(\w+)/.exec(a.getAttribute('href')); var on = (m ? m[1] : 'co') === t; if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    if (push) history.replaceState(null, '', '/salary/' + (t === 'co' ? '' : '?tab=' + t) + location.hash);
  }
  links.forEach(function (a) { a.addEventListener('click', function (e) { e.preventDefault(); var m = /tab=(\w+)/.exec(a.getAttribute('href')); go(m ? m[1] : 'co', true); window.scrollTo({ top: 0, behavior: 'smooth' }); }); });
  var m0 = /[?&]tab=(co|net|pos)\b/.exec(location.search);
  function init() { go(m0 ? m0[1] : 'co', false); }
  if (document.readyState === 'complete') init(); else window.addEventListener('load', init);
  setTimeout(init, 600);
})();
// 옆으로 넘기는 줄 ‹ › · 폰에서 숫자 칸을 설명 바로 아래로
(function () {
  var pk = document.documentElement.getAttribute('data-dzp') || '';
  var phone = window.matchMedia('(max-width:640px)');
  function arrows(wrap, sc) {
    if (!wrap || !sc || wrap.querySelector(':scope > .dz-an')) return;
    wrap.classList.add('dz-arw');
    var pv = document.createElement('button'), nx = document.createElement('button');
    pv.type = nx.type = 'button'; pv.className = 'dz-ap'; nx.className = 'dz-an'; pv.textContent = '‹'; nx.textContent = '›';
    pv.setAttribute('aria-label', '앞으로'); nx.setAttribute('aria-label', '더 보기');
    wrap.appendChild(pv); wrap.appendChild(nx);
    function upd() { var m = sc.scrollWidth - sc.clientWidth; pv.hidden = sc.scrollLeft < 4; nx.hidden = m < 4 || sc.scrollLeft > m - 4; }
    nx.addEventListener('click', function () { sc.scrollBy({ left: sc.clientWidth * 0.7 }); });
    pv.addEventListener('click', function () { sc.scrollBy({ left: -sc.clientWidth * 0.7 }); });
    sc.addEventListener('scroll', upd, { passive: true }); window.addEventListener('resize', upd); upd(); setTimeout(upd, 600);
  }
  window.dzArrows = arrows;
  if (['company', 'twojob', 'salary', 'jobs', 'zorro'].indexOf(pk) >= 0) {
    var dl = document.querySelector({ company: 'section.hero dl.stats', salary: 'header.hero dl.stats', twojob: 'dl.v2-stats', jobs: 'dl.v2-stats', zorro: 'dl.z-stats' }[pk]);
    if (dl) {
      var home = dl.parentNode, after = dl.nextSibling;
      var place = function () {
        var sh = document.querySelector('.dz-short') || document.querySelector('.dz-here');   // 설명 글을 뺀 화면은 .dz-here 자리 (12-30)
        if (phone.matches && sh) { if (sh.nextElementSibling !== dl) sh.parentNode.insertBefore(dl, sh.nextSibling); }
        else if (dl.parentNode !== home) home.insertBefore(dl, after && after.parentNode === home ? after : null);
      };
      place(); setTimeout(place, 1300);
      if (phone.addEventListener) phone.addEventListener('change', place);
    }
  }
})();
// 투잡 하위 탭(유형별 투잡·투잡기본기·After6PM): 누른 탭 바로 아래에 큰 안내 카드 (12-20 대표님: 밑에 뜨면 안 보임)
var DZ_POP = {
  '#dz-soon': ['유형별 투잡', '7가지 유형에서 내게 맞는 투잡을 골라 보는 곳이에요.', '1월 27일 투잡 연구소 오픈과 함께 열려요.'],
  '#dz-lecture': ['투잡기본기', '투잡을 시작하기 전에 꼭 알아야 할 기본기를 익히는 곳이에요.', '1월 27일 투잡 연구소 오픈과 함께 열려요.'],
  '#dz-a6': ['After6PM 게임하기', '낮에는 회사원, 퇴근 후엔 사장님! 파티룸·컨설팅·타로·웹소설 등 10개의 투잡을 직접 플레이해 볼 수 있는 게임이에요.', '1월 27일 플레이스토어·앱스토어에서 내려받을 수 있어요.']
};
function dzPopClose() { var p = document.getElementById('dzPop'); if (p) { p.className = ''; clearTimeout(p._h); } }
function dzPop(a, key) {
  var d = DZ_POP[key]; if (!d) return;
  var p = document.getElementById('dzPop');
  if (!p) {
    p = document.createElement('div'); p.id = 'dzPop'; p.setAttribute('role', 'dialog'); p.setAttribute('aria-live', 'polite'); document.body.appendChild(p);
    p.addEventListener('click', function (e) { if (e.target.closest('.dz-pop-x')) dzPopClose(); });
  }
  p.innerHTML = '<i class="dz-pop-arrow" aria-hidden="true"></i><button type="button" class="dz-pop-x" aria-label="닫기">×</button>'
    + '<p class="dz-pop-eb">COMING SOON</p><p class="dz-pop-t">' + d[0] + '</p><p class="dz-pop-d">' + d[1] + '</p><p class="dz-pop-w">' + d[2] + '</p>';
  p.className = 'show';
  var r = a.getBoundingClientRect(), W = document.documentElement.clientWidth, pw = p.offsetWidth;
  var left = Math.min(Math.max(12, r.left + r.width / 2 - pw / 2), W - pw - 12);
  p.style.top = Math.round(r.bottom + 10) + 'px'; p.style.left = Math.round(left) + 'px';
  p.querySelector('.dz-pop-arrow').style.left = Math.round(Math.min(Math.max(18, r.left + r.width / 2 - left), pw - 18)) + 'px';
  clearTimeout(p._h); p._h = setTimeout(dzPopClose, 8000);
}
document.addEventListener('click', function (e) {
  var a = e.target.closest && e.target.closest('a[href="#dz-lecture"], a[href="#dz-soon"], a[href="#dz-a6"]');
  if (!a) { if (!(e.target.closest && e.target.closest('#dzPop'))) dzPopClose(); return; }
  e.preventDefault(); e.stopPropagation(); dzPop(a, a.getAttribute('href'));
});
window.addEventListener('scroll', dzPopClose, { passive: true });
window.addEventListener('resize', dzPopClose);
document.addEventListener('keydown', function (e) { if (e.key === 'Escape') dzPopClose(); });
// '곧 만나요' 화면: D-day(하루마다 줄어듦) · 오픈 알림 받기(이메일만)
(function () {
  var box = document.getElementById('dzDday');
  if (box) {
    var dd = function () { var t = new Date(); t.setHours(0, 0, 0, 0); var d = Math.round((new Date(2027, 0, 27) - t) / 864e5);
      box.textContent = d > 0 ? 'D-' + d : (d === 0 ? 'D-DAY' : 'OPEN'); var n = new Date(t); n.setDate(n.getDate() + 1); setTimeout(dd, n - new Date() + 1000); };
    dd();
  }
  var q = document.getElementById('tjSoonQ');
  if (q) q.addEventListener('submit', function (e) { e.preventDefault(); dzToast('투잡 찾기는 1월 27일 오픈과 함께 열려요.'); });
  var f = document.getElementById('dzNotify');
  if (!f) return;
  var er = f.querySelector('.dz-nf-e'), go = f.querySelector('button');
  f.addEventListener('submit', function (e) {
    e.preventDefault();
    var em = f.querySelector('input[type=email]').value.trim(), ok = f.querySelector('input[type=checkbox]').checked;
    function bad(t) { er.textContent = t; er.hidden = false; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em)) return bad('이메일 주소를 다시 확인해 주세요.');
    if (!ok) return bad('이메일 수집에 동의해 주셔야 알림을 보낼 수 있어요.');
    er.hidden = true; go.disabled = true; go.textContent = '신청하는 중…';
    dzPost('/notify', { email: em, k: f.getAttribute('data-k') }).then(function (r) {
      go.disabled = false; go.textContent = '오픈 알림 받기';
      if (r && r.ok) { f.innerHTML = '<p class="dz-nf-ok"><b>신청했어요!</b> 1월 27일 오픈하면 <b>' + em.replace(/[<>&"]/g, '') + '</b>로 알려 드릴게요.</p>'; }
      else bad((r && r.error) || '신청하지 못했어요. 잠시 후 다시 해 주세요.');
    });
  });
})();
// 12-20 대표님: 합친 회사 목록 거르기 (전체 · 회사 판단 · 연봉 · 둘 다)
(function () {
  var ul = document.getElementById('dzCm'); if (!ul) return;
  var bs = [].slice.call(document.querySelectorAll('.dz-cf button'));
  bs.forEach(function (b) {
    b.addEventListener('click', function () {
      var f = b.getAttribute('data-f');
      if (f === 'all') ul.removeAttribute('data-f'); else ul.setAttribute('data-f', f);
      bs.forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
    });
  });
})();
// 기기 통계와 도감 페이지 집계에서 같은 수신 거부 설정을 확인한다.
(function () {
  var KEY = 'dz_stat', OFF = 'dz_stat_off';
  window.dzStatOff = function (v) { try { if (v === undefined) return localStorage.getItem(OFF) === '1'; if (v) { localStorage.setItem(OFF, '1'); localStorage.removeItem(KEY); } else localStorage.removeItem(OFF); } catch (x) {} return !!v; };
})();
// 12-26 대표님: 화면별 이용 횟수 (어느 화면을 열었는지만, 그날 같은 사람·같은 화면은 1번. 주소·검색어·회사 이름은 보내지 않는다)
(function () {
  if (location.hostname !== 'job.jobzorro.kr') return;
  var p = location.pathname, k = document.documentElement.getAttribute('data-dzp') || '', s = p.split('/').filter(Boolean);
  if (k === 'company') k = s[1] === 'list' ? 'company-list' : s[1] === 'c' ? 'company-co' : 'company';
  else if (k === 'salary') k = s[1] === 'co' ? 'salary-co' : s[1] === 'list' ? 'salary-list' : 'salary' + ((/[?&]tab=(net|pos)\b/.exec(location.search) || [])[1] ? '-' + /tab=(net|pos)/.exec(location.search)[1] : '');
  else if (k === 'jobs' && s.length > 1) k = 'job';
  else if ((k === 'news' || k === 'industry' || k === 'interview') && s.length > 1) k += '-sub';
  window.dzPage = function (n) { dzPost('/ev', { k: 'page', n: n }); };
  window.dzPageKey = k;
  // 기기 통계는 메뉴 단위를 유지한다. 도감 조회는 빌드가 정한 키로 한 번만 기록한다.
  // 주소창, 검색어, 계산기 입력을 키로 사용하지 않는다.
  var guide = k === 'twojob' && document.documentElement.getAttribute('data-tj-page');
  if (!guide || !(dzStatOff() || navigator.globalPrivacyControl)) dzPage(guide || k);
  document.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('.askz'); if (a) dzPage('ask-company'); });
})();
// 12-29 대표님: 실제로 온 사람 수(MAU) 세기. 이 브라우저에 임의 번호 하나를 두고 '사람인지·어디서 왔는지·어느 메뉴인지'만 보낸다
//   화면 주소는 밖에서 처음 들어온 화면만 보내고, 사이트 안에서 옮겨 다닌 화면은 메뉴 이름만 보낸다. 사이트 안에서 검색한 말·입력한 글은 안 보낸다. 개인정보처리방침의 '방문 통계 끄기'를 누르거나 브라우저가 추적 거부(GPC)를 켜 두면 아무것도 안 한다
(function () {
  if (location.hostname !== 'job.jobzorro.kr' || dzStatOff() || navigator.globalPrivacyControl) return;
  var KEY = 'dz_stat', S, isNew = 0, day = new Date(Date.now() + 324e5).toISOString().slice(0, 10);
  try { S = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (x) {}
  if (!S || !/^[a-z0-9]{16}$/.test(S.i) || !(Date.now() - S.t < 31536e6)) {   // 1년이 지나면 새 번호로 바꾼다
    var a = new Uint8Array(16); try { crypto.getRandomValues(a); } catch (x) { return; }
    S = { i: [].map.call(a, function (v) { return 'abcdefghijklmnopqrstuvwxyz012345'[v & 31]; }).join(''), t: Date.now() }; isNew = 1;
  }
  if (S.d !== day) { S.d = day; S.h = 0; S.l = []; }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); return true; } catch (x) { return false; } }
  if (!save()) return;   // 저장이 막힌 브라우저는 열 때마다 새 기기로 잡히므로 세지 않는다
  function send(o) { if (dzStatOff()) return; o.i = S.i; try { fetch(DZ_API + '/hit', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(o) }).catch(function () {}); } catch (x) {} }
  // 오늘 찾아본 회사·연봉·직무가 몇 곳인지 (0·1·2곳 이상). 이름은 이 브라우저에서만 비교하고 보내지 않는다
  function look() {
    var p = location.pathname, m = /^\/(company|salary|jobs)\//.exec(p); if (!m) return 0;
    var h = location.hash.slice(1), one = /^\/(company\/c|salary\/co|jobs)\/[^\/]+\/?$/.test(p) ? p : (h.length > 1 ? p + h : '');
    if (!one || S.l.length >= 2) return 0;
    for (var v = 5381, i = 0; i < one.length; i++) v = (v * 33 ^ one.charCodeAt(i)) >>> 0;
    if (S.l.indexOf(v) >= 0) return 0;
    S.l.push(v); save(); return 1;
  }
  function start() {
    var ref = null, z = '', q = '', u = new URLSearchParams(location.search);
    try { ref = document.referrer ? new URL(document.referrer) : null; } catch (x) {}
    if (ref && ref.hostname !== location.hostname && /(^|\.)(daum\.net|bing\.com|nate\.com|zum\.com)$/.test(ref.hostname)) q = (ref.searchParams.get('q') || ref.searchParams.get('query') || '').slice(0, 40);
    z = u.get('z') || (u.get('utm_source') ? u.get('utm_source').toLowerCase().replace(/[^a-z]/g, '').slice(0, 12) + (u.get('utm_campaign') ? '.' + u.get('utm_campaign').replace(/[^0-9a-zA-Z가-힣_-]/g, '-').slice(0, 30) : '') : '');
    look();
    var inside = ref && ref.hostname === location.hostname, path = inside ? '/' + (location.pathname.split('/')[1] ? location.pathname.split('/')[1] + '/' : '') : location.pathname;
    var app = false; try { app = matchMedia('(display-mode: standalone)').matches || /^android-app:\/\/kr\.jobzorro/.test(document.referrer); } catch (x) {}
    send({ n: isNew, k: window.dzPageKey || '', p: path, r: ref ? (ref.protocol === 'android-app:' ? 'android-app:' + ref.hostname : ref.hostname) : '', q: q, z: z, w: navigator.webdriver ? 1 : 0, h: S.h || 0, l: S.l.length, a2hs: app ? 1 : 0 });
    if (u.has('z')) { u.delete('z'); try { history.replaceState(history.state, '', location.pathname + (u.toString() ? '?' + u : '') + location.hash); } catch (x) {} }   // 꼬리표는 읽고 지운다 (이 주소를 다시 공유해도 섞이지 않게)
    // 사람 확인: 화면을 만지거나 누르거나 글자를 치거나 휠을 굴린 때, 또는 보이는 채로 10초
    if (!S.h) {
      var ev = ['pointerdown', 'keydown', 'wheel', 'touchstart'], sec = 0, tm;
      var ok = function (n) { if (S.h) return; S.h = n; save(); clearInterval(tm); ev.forEach(function (e) { removeEventListener(e, on, true); }); send({ h: n, l: S.l.length, w: navigator.webdriver ? 1 : 0 }); };
      var on = function (e) { if (e.isTrusted) ok(1); };
      ev.forEach(function (e) { addEventListener(e, on, { capture: true, passive: true }); });
      tm = setInterval(function () { if (document.visibilityState === 'visible' && ++sec >= 10) ok(2); }, 1000);
    }
    var again = function () { if (look()) send({ h: S.h || 0, l: S.l.length }); };
    addEventListener('hashchange', again);
    ['pushState', 'replaceState'].forEach(function (k) { var f = history[k]; history[k] = function () { var r = f.apply(this, arguments); setTimeout(again, 0); return r; }; });
    // 상담 신청 완료: 신청 화면의 '접수됐어요' 칸이 열리는 순간
    var dn = /^\/apply\//.test(location.pathname) && document.getElementById('done');
    if (dn && window.MutationObserver) { var mo = new MutationObserver(function () { if (!dn.hidden) { mo.disconnect(); send({ h: S.h || 1, a: 'done' }); } }); mo.observe(dn, { attributes: true, attributeFilter: ['hidden'] }); }
  }
  if (document.prerendering) document.addEventListener('prerenderingchange', start, { once: true }); else start();   // 미리 불러오기만 한 화면은 세지 않는다
})();
// 12-26 직무 상세: 칸 바로가기에서 지금 보는 칸 표시
(function () {
  var nav = document.querySelector('.jnav'); if (!nav || !('IntersectionObserver' in window)) return;
  var as = [].slice.call(nav.querySelectorAll('a'));
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (x) { if (!x.isIntersecting) return;
      as.forEach(function (a) { var on = a.getAttribute('href') === '#' + x.target.id; a.classList.toggle('on', on); if (on) nav.scrollTo({ left: a.offsetLeft - nav.clientWidth / 2 + a.offsetWidth / 2, behavior: 'smooth' }); }); });
  }, { rootMargin: '-30% 0px -60% 0px' });
  as.forEach(function (a) { var t = document.getElementById(a.getAttribute('href').slice(1)); if (t) io.observe(t); });
})();
